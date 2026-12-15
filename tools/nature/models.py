# The trees, the bush, the axe and the hand (REALISM-PLAN.md, step 2), built in Blender.
#
#   downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P tools/nature/models.py
#
# Needs tools/nature/textures.mjs to have run first. Writes assets/nature/game/nature.glb, and
# downloads/far/pine.png and oak.png: pictures of the whole trees, for the ones far away.
#
# Trees keep the size of the original models in src/world/nodes.js, because the axe's reach and the
# trunk's collision circle are set for them. They are cards: flat pieces with a branch or a clump of
# leaves on them. Texture coordinates with u of 2 or more mean bark (src/gfx/nature.js).
# Blender is Z up; the glTF export turns it to the game's Y up (x, y, z) -> (x, z, -y).
import bpy, math, random, os, sys
from mathutils import Vector, Matrix, Euler
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FAR = os.path.join(ROOT, 'downloads', 'far'); OUT = os.path.join(ROOT, 'assets', 'nature', 'game', 'nature.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)

class Build:
    def __init__(s): s.v = []; s.n = []; s.uv = []; s.c = []; s.f = []
    def quad(s, pts, uvs, nors, cols, tri=False):
        b = len(s.v); s.v += pts; s.uv += uvs; s.n += nors; s.c += cols
        s.f.append((b, b + 1, b + 2)); 
        if not tri: s.f.append((b, b + 2, b + 3))
    def tube(s, path, sides, ucol, vscale=0.5, dark=1.0):
        """a tapering trunk or limb: path = [(centre, radius, shade)]; ucol 0 = pine bark, 1 = oak"""
        rings = []; L = 0; prev = None
        for k, (p, r, sh) in enumerate(path):
            p = Vector(p); d = (Vector(path[min(k + 1, len(path) - 1)][0]) - Vector(path[max(k - 1, 0)][0])).normalized()
            a = d.orthogonal().normalized() if abs(d.z) < 0.9 else Vector((1, 0, 0)); a = (a - d * a.dot(d)).normalized(); b = d.cross(a)
            if prev is not None: L += (p - prev).length
            prev = p; rings.append((p, r, sh, a, b, L))
        for k in range(len(rings) - 1):
            for i in range(sides):
                q = []; 
                for (kk, ii) in ((k, i), (k, i + 1), (k + 1, i + 1), (k + 1, i)):
                    p, r, sh, a, b, l = rings[kk]; t = ii / sides * math.tau; n = a * math.cos(t) + b * math.sin(t)
                    q.append((p + n * r, (2 + (ii / sides * 0.48 + 0.01 + 0.5 * ucol), l * vscale), n, (sh * dark,) * 3))
                s.quad([x[0] for x in q], [x[1] for x in q], [x[2] for x in q], [x[3] for x in q])
    def obj(s, name, smooth=True):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in s.v], [], s.f)
        uv = me.uv_layers.new(name='UVMap'); col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        for lp in me.loops: uv.data[lp.index].uv = s.uv[lp.vertex_index]
        for i, c in enumerate(s.c): col.data[i].color = (*c, 1)
        me.color_attributes.active_color = col
        for p in me.polygons: p.use_smooth = True
        me.normals_split_custom_set_from_vertices([tuple(Vector(n).normalized()) for n in s.n])
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

# where things are on foliage.webp (v from the bottom, as Blender has it)
PINE = [(0, .75, .5, 1), (0, .5, .5, .75)]; OAK = (.5, .5, 1, 1); BUSH = (0, 0, .5, .5)

def pine():
    rnd = random.Random(5); b = Build(); H = 6.3
    b.tube([((0, 0, -0.15), .34, .7), ((0, 0, .25), .25, 1.05), ((.02, 0, 2.2), .19, .9), ((.0, .02, 4.4), .10, .6), ((0, 0, H - .3), .025, .6)], 8, 0, .45)
    z = 1.95; w = 0
    while z < H - .45:
        t = (z - 1.95) / (H - 2.1); L = 1.95 * (1 - t) ** .8 + .28; n = 6 if t < .55 else 5 if t < .8 else 4
        for i in range(n):
            a = (i + (w % 2) * .5 + rnd.uniform(-.18, .18)) / n * math.tau; l = L * rnd.uniform(.82, 1.1); up = -.08 + t * .55 + rnd.uniform(-.08, .08)
            d = Vector((math.cos(a), math.sin(a), 0)); side0 = Vector((-d.y, d.x, 0)); u0, v0, u1, v1 = PINE[rnd.randrange(2)]
            base = Vector((0, 0, z + rnd.uniform(-.1, .1))); mid = base + d * l * .55 + Vector((0, 0, up * l * .55)); tip = base + d * l + Vector((0, 0, up * l - .2 * l * (1 - t)))
            for roll in (.5, -.5):
                r = roll + rnd.uniform(-.12, .12); s = side0 * math.cos(r) + Vector((0, 0, 1)) * math.sin(r); wd = l * .30
                P = [(base, 0, .42), (mid, .55, .78), (tip, 1, 1.05)]
                for k in range(2):
                    (p, f, sh), (q, g, sg) = P[k], P[k + 1]; um = lambda f: u0 + (u1 - u0) * f
                    def nor(pt, sd): return (d * .75 + Vector((0, 0, .75)) + side0 * sd * .35)
                    b.quad([p - s * wd, q - s * wd, q + s * wd, p + s * wd], [(um(f), v0), (um(g), v0), (um(g), v1), (um(f), v1)], [nor(p, -1), nor(q, -1), nor(q, 1), nor(p, 1)], [(sh,) * 3, (sg,) * 3, (sg,) * 3, (sh,) * 3])
        z += .30 - t * .07; w += 1
    for i in range(3):   # the top shoot
        a = i / 3 * math.pi; s = Vector((math.cos(a), math.sin(a), 0)) * .26; u0, v0, u1, v1 = PINE[0]; lo = Vector((0, 0, H - .95)); hi = Vector((0, 0, H + .1))
        b.quad([lo - s, hi - s, hi + s, lo + s], [(u0 + .1, v0), (u1, v0), (u1, v1), (u0 + .1, v1)], [Vector((0, 0, 1)) - s, Vector((0, 0, 1)) - s, Vector((0, 0, 1)) + s, Vector((0, 0, 1)) + s], [(.9,) * 3, (1.1,) * 3, (1.1,) * 3, (.9,) * 3])
    return b

def card(b, c, nrm, size, box, rnd, centre, shade, squash=1.0):
    """one clump of leaves at c, facing nrm. Its light comes from the whole crown's roundness, not the card's flatness"""
    nrm = nrm.normalized(); a = nrm.orthogonal().normalized(); a.rotate(Matrix.Rotation(rnd.uniform(0, math.tau), 3, nrm)); e = nrm.cross(a); u0, v0, u1, v1 = box; s = size / 2
    P = [c - a * s - e * s, c + a * s - e * s, c + a * s + e * s, c - a * s + e * s]
    b.quad(P, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [((p - centre).normalized() + Vector((0, 0, .35))) for p in P], [(shade(p),) * 3 for p in P])

def oak():
    rnd = random.Random(11); b = Build(); C = Vector((0, 0, 3.75))
    b.tube([((0, 0, -.2), .5, .65), ((0, 0, .2), .36, 1.05), ((.04, .02, 1.2), .28, 1.05), ((.0, .05, 2.2), .25, .85)], 9, 1, .4)
    limbs = []
    for i in range(6):
        a = i / 6 * math.tau + rnd.uniform(-.3, .3); up = rnd.uniform(.75, 1.5); l = rnd.uniform(1.3, 1.75); d = Vector((math.cos(a), math.sin(a), up)).normalized()
        s = Vector((0, .04, rnd.uniform(1.85, 2.3))); m = s + d * l * .5; e = m + (d + Vector((0, 0, -.15))).normalized() * l * .55; b.tube([(s, .14, .65), (m, .085, .55), (e, .03, .5)], 5, 1, .5); limbs.append(e)
    lob = [(Vector((0, 0, 4.3)), 1.25)] + [(Vector((math.cos(i / 6 * math.tau + .3) * 1.12, math.sin(i / 6 * math.tau + .3) * 1.12, 3.35 + (i % 2) * .55)), .95) for i in range(6)]
    shade = lambda p: max(.42, min(1.08, .48 + .20 * (p - C).length + .14 * (p.z - 2.6)))
    for c, r in lob:
        n = 18 if r > 1 else 13
        for i in range(n):
            k = (i + .5) / n; ph = math.acos(1 - 1.75 * k); th = i * 2.39996 + rnd.uniform(-.2, .2); d = Vector((math.sin(ph) * math.cos(th), math.sin(ph) * math.sin(th), math.cos(ph)))
            card(b, c + d * r * rnd.uniform(.62, .9), d + Vector((rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), rnd.uniform(-.5, .5))), rnd.uniform(1.05, 1.4), OAK, rnd, C, shade)
    return b

def bush():
    rnd = random.Random(3); b = Build(); C = Vector((.05, 0, .25)); shade = lambda p: max(.35, min(1.08, .34 + .62 * (p - Vector((.05, 0, .1))).length))
    for c, r, n in ((Vector((0, 0, .55)), .68, 17), (Vector((.55, -.22, .42)), .5, 11), (Vector((-.45, .25, .45)), .5, 11)):
        for i in range(n):
            k = (i + .5) / n; ph = math.acos(1 - 1.5 * k); th = i * 2.39996; d = Vector((math.sin(ph) * math.cos(th), math.sin(ph) * math.sin(th), math.cos(ph)))
            card(b, c + d * r * rnd.uniform(.6, .88), d + Vector((rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), rnd.uniform(-.2, .5))), rnd.uniform(.62, .85), BUSH, rnd, C, shade)
    for i in range(5):
        a = i / 5 * math.tau; b.tube([((0, 0, -.05), .035, .5), ((math.cos(a) * .4, math.sin(a) * .4, .55), .015, .45)], 4, 1, 1)
    return b

objs = [pine().obj('pine'), oak().obj('oak'), bush().obj('bush')]

# ---------- the axe and the hand: shaped with Blender's modifiers, then made light ----------
def metaball(name, balls, res=.012):
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.threshold = .3; o = bpy.data.objects.new(name, mb); bpy.context.scene.collection.objects.link(o)
    for (p, r) in balls: e = mb.elements.new(); e.co = p; e.radius = r
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    q = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(q); return q
def apply(o, *mods):
    bpy.context.view_layer.objects.active = o
    for kind, opts in mods:
        m = o.modifiers.new(kind, kind)
        for k, v in opts.items(): setattr(m, k, v)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o
def paint(o, fn):
    me = o.data
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices): c = fn(v.co, v.normal); col.data[i].color = (*c, 1)
    me.color_attributes.active_color = col
    for p in me.polygons: p.use_smooth = True
def along(a, b, n, r0, r1): return [(Vector(a).lerp(Vector(b), i / (n - 1)), r0 + (r1 - r0) * i / (n - 1)) for i in range(n)]
# the game holds the handle along its Y (Blender Z) at x = z = 0; the fist is round it at about y = -.05.
# The camera sees the back of the hand and the thumb, from behind (+z in the game is -y here).
def hand():
    B = []; R = 1.78
    B += along((.052, -.012, -.085), (.046, -.010, .015), 4, .030 * R, .032 * R)                    # palm, to the right of the handle
    B += along((.040, -.045, -.075), (.036, -.043, .012), 4, .024 * R, .026 * R)                    # heel of the hand
    for i in range(4):                                                                               # fingers curl round the far side and back to the left
        z = .022 - i * .0275; r = (.0165, .0175, .0168, .0150)[i] * R
        pts = [(.046, .026, z), (.022, .046, z - .002), (-.008, .046, z - .003), (-.034, .026, z - .004), (-.038, -.002, z - .004), (-.022, -.020, z - .004)]
        for p, q in zip(pts, pts[1:]): B += along(p, q, 3, r, r * .96)
    pts = [(.040, -.040, .012), (.018, -.052, .034), (-.012, -.046, .046), (-.034, -.030, .050)]      # the thumb lies across the front
    for p, q in zip(pts, pts[1:]): B += along(p, q, 3, .0185 * R, .0170 * R)
    B += along((.048, -.030, -.085), (.052, -.048, -.17), 4, .030 * R, .027 * R)                     # wrist
    o = metaball('hand', B, .007); apply(o, ('DECIMATE', dict(ratio=1100 / max(1, len(o.data.polygons)))), ('TRIANGULATE', {}))
    def skin(p, n):
        groove = 1.0
        if p.z > -.085 and p.y > -.03: k = ((.022 - p.z) / .0275) % 1; groove = .80 + .20 * min(1, min(abs(k - .5), .28) / .28 * -1 + 1 + .35) if False else 1 - .16 * max(0, 1 - abs(k - .5) / .16)
        warm = 1 - .10 * max(0, -n.z); return (.80 * groove * warm, .565 * groove * warm * .985, .435 * groove * warm * .97)
    paint(o, skin); return o
def sleeve():
    b = Build(); P = []
    for (p, r, s) in (((.050, -.044, -.135), .046, .62), ((.050, -.046, -.140), .056, .95), ((.052, -.052, -.165), .058, 1.0), ((.053, -.054, -.172), .053, .74), ((.056, -.075, -.26), .058, .98), ((.062, -.105, -.37), .062, .88), ((.070, -.15, -.55), .070, 1), ((.080, -.21, -.80), .078, .9)): P.append((p, r, s))
    b.tube(P, 14, 0, 1); o = b.obj('sleeve'); me = o.data; col = me.color_attributes['Color']
    for d in col.data: k = d.color[0]; d.color = (.62 * k, .19 * k, .13 * k, 1)
    return o
def axe_handle():
    b = Build(); path = []
    for i in range(13):
        t = i / 12; z = -.16 + t * .80; y = .014 * math.sin(t * 5.2) - .010; r = .0215 - .003 * math.sin(t * math.pi) + (.006 if i == 0 else 0) + (.002 if t > .8 else 0); path.append(((0, y, z), r, .8 + .25 * math.sin(t * math.pi)))
    path.insert(0, ((0, path[0][0][1], -.168), .012, .6)); path.append(((0, path[-1][0][1], .648), .010, .7)); b.tube(path, 10, 0, 1)
    for i, v in enumerate(b.v): b.v[i] = Vector((v.x * .78, v.y * 1.18, v.z))   # an oval grip
    b.uv = [(v * .9, (u - 2) * .8) for u, v in b.uv]; return b.obj('axeHandle')
def axe_head(stone):
    # outline from the side: the edge faces away from you (+y here, -z in the game)
    import bmesh
    rnd = random.Random(4); me = bpy.data.meshes.new('h'); bm = bmesh.new()
    if stone: side = [(-.062, .505), (-.070, .560), (-.050, .603), (.03, .612), (.12, .628), (.195, .640), (.232, .575), (.222, .500), (.185, .455), (.10, .492), (.02, .498)]
    else: side = [(-.060, .515), (-.062, .595), (.02, .600), (.07, .606), (.14, .640), (.205, .668), (.232, .600), (.232, .520), (.205, .440), (.14, .478), (.07, .512), (.02, .516)]
    th = lambda y: (.036 if stone else .030) * max(.05, min(1, (.235 - y) / .17)) ** .8
    n = 6 if stone else 11; ys = [-.066 + i * (.236 + .066) / (n - 1) for i in range(n)]
    def span(y):
        zs = []
        for (y0, z0), (y1, z1) in zip(side, side[1:] + side[:1]):
            if (y0 - y) * (y1 - y) <= 0 and y0 != y1: zs.append(z0 + (z1 - z0) * (y - y0) / (y1 - y0))
        return (min(zs), max(zs)) if zs else None
    ok = [(y, span(min(max(y, side[0][0] - .0 if False else -.0655 if stone else -.0605), .2315))) for y in ys]; ok = [(y, s) for y, s in ok if s]; m = 4 if stone else 7; grid = {}
    for i, (y, (lo, hi)) in enumerate(ok):
        for j in range(m):
            f = j / (m - 1); z = lo + (hi - lo) * f; bulge = (1 - abs(2 * f - 1) ** 2.4) * .75 + .25; t = th(y) * bulge
            for sgn in (1, -1): grid[i, j, sgn] = bm.verts.new((sgn * (t + (rnd.uniform(-.006, .006) if stone else 0)), y + (rnd.uniform(-.011, .011) if stone else 0), z + (rnd.uniform(-.009, .009) if stone else 0)))
    N = len(ok)
    for i in range(N - 1):
        for j in range(m - 1):
            bm.faces.new((grid[i, j, 1], grid[i + 1, j, 1], grid[i + 1, j + 1, 1], grid[i, j + 1, 1])); bm.faces.new((grid[i, j, -1], grid[i, j + 1, -1], grid[i + 1, j + 1, -1], grid[i + 1, j, -1]))
        bm.faces.new((grid[i, 0, 1], grid[i, 0, -1], grid[i + 1, 0, -1], grid[i + 1, 0, 1])); bm.faces.new((grid[i, m - 1, 1], grid[i + 1, m - 1, 1], grid[i + 1, m - 1, -1], grid[i, m - 1, -1]))
    for j in range(m - 1): bm.faces.new((grid[0, j, 1], grid[0, j + 1, 1], grid[0, j + 1, -1], grid[0, j, -1])); bm.faces.new((grid[N - 1, j, 1], grid[N - 1, j, -1], grid[N - 1, j + 1, -1], grid[N - 1, j + 1, 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('axeStone' if stone else 'axeIron', me); bpy.context.scene.collection.objects.link(o)
    if stone: paint(o, lambda p, n: (lambda k: (.46 * k, .47 * k, .47 * k))((.82 + .35 * max(0, p.y / .23) + .10 * math.sin(p.z * 140 + p.y * 90)) * rnd.uniform(.94, 1.05)))
    else: paint(o, lambda p, n: (lambda k: (.50 * k, .53 * k, .57 * k))(1.55 if p.y > .205 else .88 + .12 * math.sin(p.z * 60)))
    if stone:
        for p in o.data.polygons: p.use_smooth = False   # chipped
    else:
        bpy.context.view_layer.objects.active = o; o.data.set_sharp_from_angle(angle=math.radians(38))
    return o
def binding():
    b = Build(); rnd = random.Random(2)
    for i in range(5):   # cord wound round the head and the handle
        z = .470 + i * .0125; tilt = rnd.uniform(-.012, .012); ring = []
        for k in range(13): t = k / 12 * math.tau; ring.append((Vector((math.cos(t) * .0225, math.sin(t) * .0320 + .000, z + tilt * math.cos(t) * .6)), .0058, .95 if i % 2 else .8))
        b.tube(ring, 5, 0, 1)
    o = b.obj('axeBinding')
    for d in o.data.color_attributes['Color'].data: k = d.color[0]; d.color = (.62 * k, .50 * k, .33 * k, 1)
    return o
tools = [hand(), sleeve(), axe_handle(), axe_head(True), axe_head(False), binding()]
for o in objs + tools: print('MODEL', o.name, len(o.data.vertices), 'verts', sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles', [round(x, 2) for x in o.dimensions])

# ---------- pictures of the whole trees, for far away: colours only, the game lights them ----------
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'
sc.cycles.transparent_max_bounces = 64; sc.render.resolution_x = 256; sc.render.resolution_y = 512; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
def image(p): i = bpy.data.images.load(p); i.colorspace_settings.name = 'Non-Color'; return i
fol, bark = image(os.path.join(ROOT, 'assets', 'nature', 'game', 'foliage.webp')), image(os.path.join(ROOT, 'assets', 'nature', 'game', 'bark.webp'))
mat = bpy.data.materials.new('tree'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
uv = N('ShaderNodeUVMap'); sep = N('ShaderNodeSeparateXYZ'); L(uv.outputs[0], sep.inputs[0]); isb = N('ShaderNodeMath'); isb.operation = 'GREATER_THAN'; isb.inputs[1].default_value = 1.5; L(sep.outputs[0], isb.inputs[0])
def half(off): m = N('ShaderNodeMapping'); m.inputs['Scale'].default_value = (1, .5, 1); m.inputs['Location'].default_value = (0, off, 0); L(uv.outputs[0], m.inputs[0]); t = N('ShaderNodeTexImage'); t.image = fol; L(m.outputs[0], t.inputs[0]); return t
tc, ta = half(.5), half(0); tb = N('ShaderNodeTexImage'); tb.image = bark; L(uv.outputs[0], tb.inputs[0])
mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; L(isb.outputs[0], mx.inputs['Factor']); L(tc.outputs[0], mx.inputs[6]); L(tb.outputs[0], mx.inputs[7])
vc = N('ShaderNodeVertexColor'); vc.layer_name = 'Color'; mu = N('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs['Factor'].default_value = 1; L(mx.outputs[2], mu.inputs[6]); L(vc.outputs[0], mu.inputs[7])
em = N('ShaderNodeEmission'); L(mu.outputs[2], em.inputs[0]); tr = N('ShaderNodeBsdfTransparent'); al = N('ShaderNodeMath'); al.operation = 'MAXIMUM'; gt = N('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .5; L(ta.outputs[0], gt.inputs[0]); L(gt.outputs[0], al.inputs[0]); L(isb.outputs[0], al.inputs[1])
ms = N('ShaderNodeMixShader'); L(al.outputs[0], ms.inputs[0]); L(tr.outputs[0], ms.inputs[1]); L(em.outputs[0], ms.inputs[2]); out = N('ShaderNodeOutputMaterial'); L(ms.outputs[0], out.inputs[0])
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_euler = (math.pi / 2, 0, 0)
os.makedirs(FAR, exist_ok=True)
for o in objs: o.data.materials.clear(); o.data.materials.append(mat)
for name, h in (('pine', 6.6), ('oak', 6.6)):   # each picture covers 3.3 m wide for the pine... see FAR_BOX in src/gfx/nature.js
    W = {'pine': 4.6, 'oak': 5.0}[name]
    for o in objs + tools: o.hide_render = o.name != name
    sc.render.pixel_aspect_x = (W / 256) / (h / 512) if W / 256 > h / 512 else 1; sc.render.pixel_aspect_y = 1 if W / 256 > h / 512 else (h / 512) / (W / 256)
    cam.data.sensor_fit = 'VERTICAL'; cam.data.ortho_scale = h; cam.location = (0, -20, h / 2); sc.render.filepath = os.path.join(FAR, name + '.png'); bpy.ops.render.render(write_still=True)

for o in objs: o.data.materials.clear()
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_texcoords=True, export_yup=True, export_animations=False, use_visible=False)
print('WROTE', OUT, os.path.getsize(OUT))
