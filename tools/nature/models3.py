# The other tools (REALISM-PLAN.md, step 4), built in Blender.
#
#   downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P tools/nature/models3.py
#
# Writes assets/nature/game/nature3.glb. The hand, the sleeve and the cord come from models.py.
# As there, a tool's handle runs along Blender's Z (the game's Y) through the fist at the origin,
# +y is away from you (the game's -z), and each tool keeps the size of the original's in
# src/models/tools.js. A name's ending says what it is made of: W wood, M metal, P painted.
import bpy, bmesh, math, random, os, sys
from mathutils import Vector, Matrix, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'nature', 'game', 'nature3.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
from kit import Build, paint

def wood(path, sides=10, v=.9, oval=(1, 1)):
    """a wooden shaft along path = [(centre, radius, shade)], with the grain running along it"""
    b = Build(); b.tube(path, sides, 0, 1); b.uv = [(q * v, (u - 2) * .8) for u, q in b.uv]
    if oval != (1, 1): b.v = [Vector((p.x * oval[0], p.y * oval[1], p.z)) for p in b.v]
    return b
def ends(path):
    """close both ends of a shaft"""
    (p, r, s), (q, t, u) = path[0], path[-1]; a = (Vector(p) - Vector(path[1][0])).normalized(); b = (Vector(q) - Vector(path[-2][0])).normalized()
    return [(Vector(p) + a * .004, r * .02, s * .6), (Vector(p) + a * .003, r * .6, s * .7)] + path + [(Vector(q) + b * .003, t * .6, u * .7), (Vector(q) + b * .004, t * .02, u * .6)]
def tint(o, c):
    for d in o.data.color_attributes['Color'].data: k = d.color[0]; d.color = (c[0] * k, c[1] * k, c[2] * k, 1)
    return o
def rings(b, zs, r, thick, shades=(.95, .78), oval=(1, 1), at=(0, 0), tilt=.004, seed=1, sides=5, turns=10):
    """cord or leather wound round a handle"""
    rnd = random.Random(seed)
    for i, z in enumerate(zs):
        t = rnd.uniform(-tilt, tilt); ring = []
        for k in range(turns + 1): a = k / turns * math.tau; ring.append((Vector((at[0] + math.cos(a) * r * oval[0], at[1] + math.sin(a) * r * oval[1], z + t * math.cos(a))), thick, shades[i % 2]))
        b.tube(ring, sides, 0, 1)
def solid(name, build, colour, sharp=35):
    """a shape made by build(bm), painted by colour(p, n)"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); build(bm); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); paint(o, colour); bpy.context.view_layer.objects.active = o; me.set_sharp_from_angle(angle=math.radians(sharp)); return o
def loft(bm, sections):
    """skin a row of outlines (each a list of points, the same number in all) and close both ends"""
    R = [[bm.verts.new(p) for p in s] for s in sections]; n = len(R[0])
    for a, b in zip(R, R[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(R[0]); bm.faces.new(R[-1])
steel = lambda edge: lambda p, n: (lambda k: (.50 * k, .53 * k, .57 * k))(1.5 if edge(p) else .86 + .16 * noise.noise(p * 26))
CORD = (.62, .50, .33)

# ---------- pickaxe: a curved head with two points ----------
def pick(stone):
    rnd = random.Random(8); N = 9 if stone else 15
    def build(bm):
        S = []
        for i in range(N):
            t = i / (N - 1) * 2 - 1; y = t * (.27 if stone else .37); z = .625 - (.050 if stone else .085) * t * t; w = (1 - abs(t)) ** (.42 if stone else .62); h = (.052 if stone else .032) * w + (.012 if stone else .004); d = (.042 if stone else .026) * w + (.010 if stone else .004)
            if abs(t) < .16: h *= 1.12; d *= 1.2
            q = []
            for k in range(6 if stone else 8):
                a = (k + .5) / (6 if stone else 8) * math.tau; j = rnd.uniform(.76, 1.20) if stone and 0 < i < N - 1 else 1; q.append((math.cos(a) * d * j, y + (rnd.uniform(-.008, .008) if stone else 0), z + math.sin(a) * h * j))
            S.append(q)
        loft(bm, S)
    if stone:
        o = solid('pickStoneP', build, lambda p, n: (lambda k: (.66 * k, .62 * k, .55 * k))(.85 + .22 * abs(p.y) / .27 + .30 * noise.noise(p * 34)), 10); return o
    return solid('pickIronM', build, steel(lambda p: abs(p.y) > .30), 40)
def pick_handle():
    path = [((0, .010 * math.sin(i / 10 * 4), -.16 + i / 10 * .82), .0205 + (.005 if i == 0 else 0) + .0035 * max(0, i / 10 - .75) / .25, .82 + .2 * math.sin(i / 10 * 3)) for i in range(11)]
    return wood(ends(path), 10, oval=(.80, 1.16)).obj('pickHandleW')
def pick_cord(): b = Build(); rings(b, [.545 + i * .0125 for i in range(4)], .026, .0062, oval=(.84, 1.15), tilt=.010); return tint(b.obj('pickCordP'), CORD)

# ---------- sword: a leaf-shaped blade with a groove, a brass guard, a leather grip ----------
def blade(bm):
    S = []
    for i in range(14):
        t = i / 13; z = .135 + t * .84; w = (.040 - .006 * t + .004 * math.sin(t * math.pi * 1.3)) * (1 if t < .86 else max(.02, (1 - t) / .14) ** .6); d = .0085 * (1 - .45 * t) * (1 if t < .9 else max(.1, (1 - t) / .1))
        g = .45 if .03 < t < .72 else 1   # the groove down the middle
        S.append([(0, -w, z), (d, -w * .38, z), (d * g, 0, z), (d, w * .38, z), (0, w, z), (-d, w * .38, z), (-d * g, 0, z), (-d, -w * .38, z)])
    loft(bm, S)
def guard(bm):
    S = []
    for i in range(11): t = i / 10 * 2 - 1; r = .017 - .004 * abs(t) + (.006 if abs(t) > .9 else 0); S.append([(math.cos(a) * r * .95, t * .118, .128 + .016 * t * t + math.sin(a) * r * .8) for a in (k / 8 * math.tau for k in range(8))])
    loft(bm, S); bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=7, radius=.027, matrix=Matrix.Translation((0, 0, -.135)) @ Matrix.Diagonal((.85, 1, .8, 1)))
def grip(): b = Build(); b.tube([((0, 0, -.115), .0175, .8), ((0, 0, 0), .0200, .9), ((0, 0, .12), .0180, .8)], 8, 0, 1); rings(b, [-.10 + i * .0145 for i in range(15)], .0185, .0060, (1, .84), seed=3, tilt=.005, sides=4, turns=9); return tint(b.obj('swordGripP'), (.30, .17, .10))

# ---------- spears ----------
def spear_shaft():
    rnd = random.Random(5); path = [((.006 * math.sin(i * 1.3), .006 * math.cos(i * 1.1), -.30 + i / 12 * 1.72), .0200 - .0035 * i / 12 + (.0025 if i in (4, 8) else 0), .85 + .25 * rnd.random()) for i in range(13)]
    return wood(ends(path), 9, .9).obj('spearShaftW')
def spear_cord(): b = Build(); rings(b, [1.335 + i * .0125 for i in range(8)], .0195, .0060, seed=6, tilt=.006); rings(b, [-.02 + i * .0135 for i in range(0)], .02, .005); return tint(b.obj('spearCordP'), CORD)
def tip(kind):
    rnd = random.Random(3); n = 8 if kind == 'stone' else 12
    def build(bm):
        S = []
        for i in range(n):
            t = i / (n - 1); z = 1.375 + t * .305; w = .052 * (math.sin(min(1, t * 1.9 + .28) * math.pi / 2) if t < .38 else (1 - ((t - .38) / .62) ** 1.6)) + .002; d = (.017 if kind == 'stone' else .011) * (1 - t * .7); j = (lambda: rnd.uniform(.82, 1.14)) if kind == 'stone' and 0 < i < n - 1 else (lambda: 1)
            S.append([(0, -w * j(), z), (d * j(), -w * .35, z), (d * j(), w * .35, z), (0, w * j(), z), (-d * j(), w * .35, z), (-d * j(), -w * .35, z)])
        loft(bm, S)
    if kind == 'stone': return solid('spearStoneP', build, lambda p, n: (lambda k: (.25 * k, .275 * k, .31 * k))(.75 + .55 * min(1, abs(p.y) / .05) + .3 * noise.noise(p * 40)), 8)
    return solid('spearIronM', build, steel(lambda p: abs(p.y) > .035 or p.z > 1.62), 30)
def crystal_tip(bm):
    for (x, y, l, r, ax, ay) in ((0, 0, .335, .036, 0, 0), (.024, .012, .20, .018, .16, .07), (-.022, .010, .16, .016, -.18, .09), (.004, -.026, .18, .016, .02, -.17)):
        M = Matrix.Translation((x, y, 1.36)) @ Matrix.Rotation(ax, 4, 'Y') @ Matrix.Rotation(-ay, 4, 'X'); v = []
        for z, k in ((0, .70), (l * .14, 1), (l * .70, .92)): v.append([bm.verts.new(M @ Vector((math.cos(a) * r * k, math.sin(a) * r * k, z + (.012 * math.cos(a * 2) if k == .92 else 0)))) for a in (q / 6 * math.tau for q in range(6))])
        top = bm.verts.new(M @ Vector((r * .12, 0, l)))
        for p, q in zip(v, v[1:]):
            for i in range(6): bm.faces.new((p[i], p[(i + 1) % 6], q[(i + 1) % 6], q[i]))
        for i in range(6): bm.faces.new((v[-1][i], v[-1][(i + 1) % 6], top))

# ---------- torch ----------
def torch_stick(): return wood(ends([((.004 * math.sin(i * 1.7), .004 * math.cos(i), -.12 + i / 8 * .60), .0235 + .0015 * math.sin(i * 2.1), .85 + .15 * math.sin(i * 1.3)) for i in range(9)]), 9).obj('torchStickW')
def torch_head():
    b = Build(); b.tube([((0, 0, .43), .026, .5), ((0, 0, .47), .037, .7), ((0, 0, .54), .041, .45), ((0, 0, .595), .034, .25), ((0, 0, .605), .004, .2)], 10, 0, 1)
    rings(b, [.448 + i * .0155 for i in range(10)], .0375, .0085, (.75, .55), seed=9, tilt=.016, sides=4, turns=10); rings(b, [.435, .443], .029, .0055, (1.2, 1.1), seed=2)
    o = b.obj('torchHeadP')
    for i, d in enumerate(o.data.color_attributes['Color'].data): z = o.data.vertices[i].co.z; k = d.color[0] * (1.05 - .85 * max(0, min(1, (z - .47) / .10))); d.color = (.46 * k, .36 * k, .25 * k, 1)
    return o

# ---------- lantern: an iron frame round a crystal ----------
def lantern(bm):
    def ring(z0, z1, r0, r1, n=12):
        loft(bm, [[(math.cos(k / n * math.tau) * r, math.sin(k / n * math.tau) * r, z) for k in range(n)] for z, r in ((z0, r0 * .96), (z0 + .004, r0), (z1 - .004, r1), (z1, r1 * .96))])
    ring(.255, .285, .100, .104); ring(.285, .300, .088, .080); ring(.560, .585, .100, .104); ring(.585, .650, .096, .040); ring(.650, .672, .030, .022)
    for i in range(6):   # the bars
        a = i / 6 * math.tau; c = Vector((math.cos(a) * .088, math.sin(a) * .088, 0)); loft(bm, [[c + Vector((math.cos(q) * .0065, math.sin(q) * .0065, z)) for q in (k / 5 * math.tau for k in range(5))] for z in (.295, .43, .562)])
    for i in range(12):  # a ring on top
        a, e = i / 12 * math.tau, (i + 1) / 12 * math.tau; p = lambda t, u: Vector(((.030 + .0055 * math.cos(u)) * math.cos(t), .0055 * math.sin(u), .698 + (.030 + .0055 * math.cos(u)) * math.sin(t)))
        for k in range(5): u, w = k / 5 * math.tau, (k + 1) / 5 * math.tau; bm.faces.new([bm.verts.new(v) for v in (p(a, u), p(e, u), p(e, w), p(a, w))])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004)
def lamp_crystal(bm):
    v = [[bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)) for a in (k / 6 * math.tau + .2 for k in range(6))] for z, r in ((.315, .030), (.36, .052), (.48, .046))]; t, u = bm.verts.new((.006, 0, .548)), bm.verts.new((0, 0, .298))
    for p, q in zip(v, v[1:]):
        for i in range(6): bm.faces.new((p[i], p[(i + 1) % 6], q[(i + 1) % 6], q[i]))
    for i in range(6): bm.faces.new((v[-1][i], v[-1][(i + 1) % 6], t)); bm.faces.new((v[0][(i + 1) % 6], v[0][i], u))
def lantern_grip(): return wood(ends([((0, 0, -.09 + i / 6 * .35), .0215 + (.004 if i in (0, 6) else 0), .9) for i in range(7)]), 10).obj('lanternGripW')

# ---------- fishing rod: a long tapering cane with a reel, rings and a line ----------
ROD = lambda t: Vector((0, .030 * t * t, -.20 + 1.90 * t))
def rod_cane():
    path = [(ROD(i / 16), .0155 * (1 - i / 16) ** .8 + .0032 + (.0016 if i % 3 == 0 and i else 0), .95 if i % 3 else .72) for i in range(17)]; return wood(ends(path), 8, .7).obj('rodCaneW')
def rod_grip(): b = Build(); b.tube([((0, 0, -.205), .004, .6), ((0, 0, -.20), .020, .8), ((0, 0, -.12), .0225, 1), ((0, 0, .02), .0205, .92), ((0, 0, .075), .0225, 1), ((0, 0, .10), .018, .8)], 10, 0, 1); return tint(b.obj('rodGripP'), (.66, .50, .33))
def rod_reel(bm):
    def disc(x0, x1, r, n=14): loft(bm, [[(x, -.052 + math.cos(k / n * math.tau) * r, .155 + math.sin(k / n * math.tau) * r) for k in range(n)] for x in (x0, x1)])
    disc(-.026, -.020, .038); disc(.020, .026, .038); disc(.026, .034, .010); loft(bm, [[(.034 + i * .004, -.052 + y + i * 0, .155 + z) for y, z in ((-.005, -.036), (.005, -.036), (.005, .030), (-.005, .030))] for i in (0, 1)])   # the crank
    loft(bm, [[(x, -.052 + math.cos(k / 8 * math.tau) * .008, .187 + math.sin(k / 8 * math.tau) * .008) for k in range(8)] for x in (.036, .062)])                                                                                  # its knob
    loft(bm, [[(sx * .007, y, .155 + sz * .020) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y in (-.040, -.012)])                                                                                                         # the foot
    for t in (.30, .47, .64, .80, .93, .995):   # the rings for the line
        c = ROD(t) + Vector((0, -.016 - .010 * (1 - t), 0)); r = .011 * (1.35 - t)
        for i in range(8):
            a, e = i / 8 * math.tau, (i + 1) / 8 * math.tau; p = lambda q, s: c + Vector((math.cos(q) * r, math.sin(q) * r, s * .0022)); bm.faces.new([bm.verts.new(v) for v in (p(a, -1), p(e, -1), p(e, 1), p(a, 1))])
def rod_spool(): b = Build(); b.tube([((-.020, -.052, .155), .024, .9), ((0, -.052, .155), .027, 1), ((.020, -.052, .155), .024, .9)], 12, 0, 1); P = [Vector((0, -.052, .182))] + [ROD(t) + Vector((0, -.016 - .010 * (1 - t), 0)) for t in (.30, .47, .64, .80, .93, .995)]; b.tube([(p, .0011, 1) for p in P], 3, 0, 1); return tint(b.obj('rodLineP'), (.82, .84, .80))

# ---------- bow: the fist holds it at the origin, the string is toward you ----------
STRING_Y = -.17; ARROW_Z = .082   # it rests on top of the fist
def bow_limbs():
    path = []
    for i in range(21):
        t = i / 20 * 2 - 1; a = abs(t); z = t * .62 * (1 - .05 * a); y = -.185 * a ** 1.9 + .035 * max(0, a - .82) / .18; path.append(((0, y, z), .0195 - .0115 * a ** .8, .78 + .25 * (1 - a)))
    return wood(ends(path), 8, .9, oval=(1.25, 1)).obj('bowLimbsW'), path
limbs, BP = bow_limbs()
def bow_grip(): b = Build(); b.tube([((0, 0, -.085), .022, .8), ((0, .002, 0), .0245, 1), ((0, 0, .085), .022, .8)], 10, 0, 1); rings(b, [-.078 + i * .013 for i in range(13)], .0225, .0058, (1, .82), seed=4, tilt=.004, sides=4, turns=9); rings(b, [.30, .312, .324], .0175, .0045, seed=5, at=(0, -.047)); rings(b, [-.30, -.312, -.324], .0175, .0045, seed=7, at=(0, -.047)); return tint(b.obj('bowGripP'), (.34, .20, .12))
def bow_string():
    a, c = Vector(BP[0][0]), Vector(BP[-1][0]); b = Build(); b.tube([(a, .0022, 1), (Vector((0, STRING_Y, 0)), .0026, 1), (c, .0022, 1)], 4, 0, 1); rings(b, [-.018 + i * .006 for i in range(7)], .0030, .0024, (.5, .45), at=(0, STRING_Y), tilt=0, sides=3, turns=5); return tint(b.obj('bowStringP'), (.88, .85, .76))
def arrow():
    """lies along +y, its nock on the string and its point beyond the bow"""
    b = Build(); Z = ARROW_Z; b.tube([((0, STRING_Y - .004, Z), .0065, .7), ((0, .30, Z), .0062, 1), ((0, .60, Z), .0058, .95)], 6, 0, 1); o = tint(b.obj('arrowP'), (.66, .52, .34)); return o
def arrow_bits(bm):
    Z = ARROW_Z; loft(bm, [[(s * w, y, Z + u * h) for s, u in ((-1, 0), (0, -1), (1, 0), (0, 1))] for y, w, h in ((.585, .006, .006), (.600, .021, .006), (.690, .0015, .001))])
    for k in range(3):
        a = k / 3 * math.tau + math.pi / 2; d = Vector((math.cos(a), 0, math.sin(a))); n = [Vector((0, STRING_Y + y, Z)) + d * r for y, r in ((.020, .004), (.028, .017), (.085, .013), (.110, .004))]; s = Vector((-d.z, 0, d.x)) * .0012; loft(bm, [[p - s for p in n], [p + s for p in n]])

made = [pick(True), pick(False), pick_handle(), pick_cord(), solid('swordBladeM', blade, steel(lambda p: abs(p.y) > .028 or p.z > .90), 12), solid('swordGuardM', guard, lambda p, n: (lambda k: (.62 * k, .45 * k, .17 * k))(.85 + .2 * noise.noise(p * 30)), 40), grip(),
    spear_shaft(), spear_cord(), tip('stone'), tip('iron'), solid('spearCrystalP', crystal_tip, lambda p, n: (lambda k: (k, k, k))(.62 + .38 * min(1, (p.z - 1.36) / .3) + .10 * n.x), 5), torch_stick(), torch_head(),
    solid('lanternFrameM', lantern, lambda p, n: (lambda k: (.21 * k, .225 * k, .24 * k))(.9 + .3 * noise.noise(p * 24)), 40), solid('lanternCrystalP', lamp_crystal, lambda p, n: (lambda k: (k, k, k))(.75 + .25 * n.x + .15 * n.z), 5), lantern_grip(),
    rod_cane(), rod_grip(), solid('rodReelM', rod_reel, lambda p, n: (lambda k: (.36 * k, .38 * k, .40 * k))(.9 + .2 * n.x), 35), rod_spool(), limbs, bow_grip(), bow_string(), arrow(), solid('arrowTipP', arrow_bits, lambda p, n: (.30, .33, .37) if p.y > .5 else (.78, .74, .68), 30)]
for o in made: print('MODEL', o.name, len(o.data.vertices), 'verts', sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles', [round(x, 2) for x in o.dimensions])
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_texcoords=True, export_yup=True, export_animations=False, use_visible=False)
print('WROTE', OUT, os.path.getsize(OUT))
