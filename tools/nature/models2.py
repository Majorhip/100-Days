# The snow, the desert and the small finds (REALISM-PLAN.md, step 3), built in Blender.
#
#   downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P tools/nature/models2.py
#
# Needs tools/nature/textures2.mjs to have run first. Writes assets/nature/game/nature2.glb, and
# downloads/far/snowpine.png, the picture of a whole snowy pine for far away.
#
# As in models.py: everything keeps the size and place of the original models in
# src/world/nodes.js, because reach and collision are set for those; the fruit hangs where it did.
# Names ending in Far are the simple shapes for a distance. Blender's (x, y, z) is the game's (x, z, -y).
import bpy, math, random, os, sys
from mathutils import Vector, Matrix, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'nature', 'game', 'nature2.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
from kit import Build, conifer, apply, paint, picture

# where things are on foliage2.webp (v from the bottom)
SNOWY = [(0, .75, .5, 1), (0, .5, .5, .75)]; FROND = (.5, .75, 1, 1); DRY = (.5, .5, 1, .75); REED = (0, 0, .5, .5)

def limb(b, path, sides, u0, u1, vscale, ribs=0, cap=True, col=(1, 1, 1), reps=1):
    """a tube along path = [(centre, radius, shade)] that doesn't twist. Its texture goes from u0 to u1 round
    it; ribs: how many ridges it has (a cactus); cap: close the end with a point; reps: how often the texture goes round"""
    P = [(Vector(p), r, s) for p, r, s in path]; n = len(P); up = None; L = 0; rings = []
    for k, (p, r, s) in enumerate(P):
        d = (P[min(k + 1, n - 1)][0] - P[max(k - 1, 0)][0]).normalized()
        if up is None: up = d.orthogonal().normalized() if abs(d.z) < .9 else Vector((1, 0, 0))
        up = (up - d * up.dot(d)).normalized(); e = d.cross(up); L += (p - P[k - 1][0]).length if k else 0; ring = []
        for i in range(sides + 1):
            t = i / sides * math.tau; m = 1 - (.10 * math.cos(ribs * t) if ribs else 0); q = up * math.cos(t) + e * math.sin(t); side = up * -math.sin(t) + e * math.cos(t)
            slope = (P[min(k + 1, n - 1)][1] - P[max(k - 1, 0)][1]) / max(.001, (P[min(k + 1, n - 1)][0] - P[max(k - 1, 0)][0]).length)
            nor = q - side * (.10 * ribs * math.sin(ribs * t) if ribs else 0) * .8 - d * slope
            ring.append((p + q * r * m, (2 + u0 + (u1 - u0) * i / sides, L * vscale), nor, tuple(c * s * ((.80 - .20 * math.cos(ribs * t)) if ribs else 1) for c in col)))
        rings.append(ring)
    def uv(x, i, end): w = (i / sides * reps) % 1; return (2 + u0 + (u1 - u0) * (w + reps / sides if end else w), x[1][1])
    for k in range(n - 1):
        for i in range(sides):
            q = [rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i]]; b.quad([x[0] for x in q], [uv(q[0], i, 0), uv(q[1], i, 1), uv(q[2], i, 1), uv(q[3], i, 0)], [x[2] for x in q], [x[3] for x in q])
    if cap:
        d = (P[-1][0] - P[-2][0]).normalized(); tip = (P[-1][0] + d * P[-1][1] * .5, (2 + (u0 + u1) / 2, (L + P[-1][1]) * vscale), d, rings[-1][0][3])
        for i in range(sides): q = [rings[-1][i], rings[-1][i + 1], tip]; b.quad([x[0] for x in q], [x[1] for x in q], [x[2] for x in q], [x[3] for x in q], True)

# ---------- palm ----------
CROWN = Vector((.62, 0, 4.42))
def palm(far):
    rnd = random.Random(8); b = Build(); S = 5 if far else 9
    trunk = [((0, 0, -.2), .30, .7), ((0, 0, .05), .25, .95), ((.02, 0, .5), .19, 1), ((.07, 0, 1.4), .165, 1), ((.19, 0, 2.5), .15, 1), ((.38, 0, 3.5), .135, .95), ((.58, 0, 4.25), .14, .7), ((.64, 0, 4.48), .09, .6)]
    limb(b, trunk[::2] + trunk[-1:] if far else trunk, S, .01, .49, .36)
    def frond(a, rise, l, box, wide, sag, lit, segs):
        """one leaf: two halves in a shallow V along a drooping rib"""
        u0, v0, u1, v1 = box; d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); P = []
        for k in range(segs + 1):
            t = k / segs; P.append((CROWN + d * (l * t * (1 - .10 * t * sag) + .04) + Vector((0, 0, rise * l * t - sag * l * t * t)), t))
        for (p, t), (q, g) in zip(P, P[1:]):
            um = lambda t: u0 + (u1 - u0) * t; vm = (v0 + v1) / 2; sh = lambda t: lit * (.55 + .5 * t)
            for side, vv in ((1, v1), (-1, v0)):
                o = s * side * wide * l + Vector((0, 0, .30 * wide * l)); n = Vector((0, 0, 1)) + d * .45 * t - s * side * .30
                pts, uvs, cl = [p, q, q + o, p + o], [(um(t), vm), (um(g), vm), (um(g), vv), (um(t), vv)], [(sh(t),) * 3, (sh(g),) * 3, (sh(g) * 1.05,) * 3, (sh(t) * 1.05,) * 3]
                b.quad(pts, uvs, [n] * 4, cl)
    if far:
        for i in range(8): frond(i / 8 * math.tau, .55 if i % 2 else .18, 2.05, FROND, .28, 1.0 if i % 2 else .9, .95, 2)
        return b
    for i in range(8): frond(i / 8 * math.tau + rnd.uniform(-.15, .15), rnd.uniform(.16, .36), rnd.uniform(2.0, 2.3), FROND, .25, rnd.uniform(.80, 1.0), rnd.uniform(.85, 1.0), 4)    # the lower ones
    for i in range(6): frond((i + .5) / 6 * math.tau + rnd.uniform(-.2, .2), rnd.uniform(.75, 1.05), rnd.uniform(1.7, 2.0), FROND, .25, rnd.uniform(.85, 1.05), rnd.uniform(1.0, 1.15), 4)  # the upper ones
    for i in range(4): frond(i / 4 * math.tau + rnd.uniform(-.3, .9), -.75, rnd.uniform(1.0, 1.35), DRY, .22, .75, .85, 2)                                                                 # dead ones, hanging
    return b
def coconuts():
    b = bpy.data.meshes.new('c'); import bmesh; bm = bmesh.new()
    for (x, y, z, r) in ((.45, -.18, 4.20, .145), (.80, .10, 4.17, .15), (.60, .24, 4.14, .14)):
        g = bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=r)['verts']; bmesh.ops.scale(bm, vec=(1, 1, 1.18), verts=g); bmesh.ops.translate(bm, vec=(x, y, z), verts=g)
    bm.to_mesh(b); bm.free(); o = bpy.data.objects.new('coconuts', b); bpy.context.scene.collection.objects.link(o)
    paint(o, lambda p, n: (lambda k: (.42 * k, .29 * k, .17 * k))(.75 + .3 * n.z + .12 * math.sin(p.x * 90 + p.y * 70))); return o

# ---------- cactus ----------
def cactus(far):
    b = Build(); sd = lambda n: max(5, n // 3) if far else n; rb = 0 if far else 1
    def dome(top, r): return [(Vector(top) - Vector((0, 0, r * 1.0)), r, 1), (Vector(top) - Vector((0, 0, r * .45)), r * .88, 1.02), (Vector(top) - Vector((0, 0, r * .12)), r * .55, 1.05)]
    limb(b, [((0, 0, -.15), .25, .6), ((0, 0, .15), .27, .85), ((0, 0, 1.1), .295, 1)] + dome((0, 0, 2.62), .27), sd(24), .5, 1, .42, 12 * rb, col=(1.4, 1.4, 1.3), reps=2 if far else 4)
    for (x, z0, zt, r) in ((1, 1.22, 2.18, .155), (-1, .92, 1.70, .145)):
        tip = .76 if x > 0 else .68
        arm = [((x * .16, 0, z0), r * .85, .7), ((x * (tip - .28), 0, z0 + .02), r, .9), ((x * (tip - .07), 0, z0 + .13), r, 1), ((x * tip, 0, z0 + .34), r, 1)]
        limb(b, arm + dome((x * tip, 0, zt), r), sd(18), .5, 1, .42, 9 * rb, col=(1.4, 1.4, 1.3), reps=2 if far else 3)
    return b
def fruit():
    import bmesh; b = bpy.data.meshes.new('f'); bm = bmesh.new(); rnd = random.Random(6)
    for (x, y, z, r) in ((.02, .06, 2.70, .085), (-.10, -.08, 2.66, .075), (.10, -.07, 2.65, .07), (.76, 0, 2.25, .08), (.83, -.06, 2.20, .06), (-.68, 0, 1.77, .08), (-.62, .06, 1.73, .06)):
        g = bmesh.ops.create_uvsphere(bm, u_segments=6, v_segments=4, radius=r)['verts']; bmesh.ops.scale(bm, vec=(1, 1, 1.45), verts=g); bmesh.ops.translate(bm, vec=(x, y, z), verts=g)
        for k in range(4):   # the flower's petals on top
            a = k / 4 * math.tau; c = Vector((x, y, z + r * 1.3)); o = Vector((math.cos(a), math.sin(a), .55)) * r * 1.5; s = Vector((-math.sin(a), math.cos(a), 0)) * r * .55
            q = [bm.verts.new(v) for v in (c, c + o * .6 - s, c + o, c + o * .6 + s)]; bm.faces.new(q)
    bm.to_mesh(b); bm.free(); o = bpy.data.objects.new('cactusFruit', b); bpy.context.scene.collection.objects.link(o)
    paint(o, lambda p, n: (.80, .16, .36) if abs(n.z) < .95 else (.88, .30, .50)); return o

# ---------- dead tree ----------
def deadtree(far):
    rnd = random.Random(19); b = Build(); GREY = (.98, .90, .80)
    def grow(p, d, l, r, depth, sides):
        n = 2 if far else 4 if depth == 0 else 3; path = [(p, r, .8)]; q = Vector(p); v = Vector(d)
        for i in range(n):
            v = (v + Vector((rnd.uniform(-.28, .28), rnd.uniform(-.28, .28), rnd.uniform(-.05, .22)))).normalized(); q = q + v * l / n; path.append((q.copy(), r * (1 - (i + 1) / n * (.62 if depth < 2 else .9)), 1))
        limb(b, path, sides, .51, .99, .5, 0, not far, GREY)
        if depth >= (1 if far else 2): return
        for i in range(3 if depth == 0 else 2):
            k = rnd.randrange(1 if far else 1, len(path)); o = path[k][0]; a = rnd.uniform(0, math.tau); w = (v * .8 + Vector((math.cos(a), math.sin(a), rnd.uniform(.1, .7)))).normalized(); grow(o, w, l * rnd.uniform(.40, .55), max(.012, path[k][1] * .72), depth + 1, max(3, sides - 3))
    limb(b, [((0, 0, -.15), .34, .65), ((0, 0, .06), .25, .85), ((0, 0, .30), .205, 1), ((.01, 0, .8), .18, 1)], 5 if far else 8, .51, .99, .5, 0, False, GREY)
    grow((.01, 0, .78), (.05, 0, 1), 2.1, .18, 0, 5 if far else 8)
    for (z, a, l, r) in ((1.55, 0, 1.15, .075), (1.35, 2.8, 1.05, .07)): grow((.03, 0, z), (math.cos(a), math.sin(a), .75), l, r, 1, 4 if far else 5)
    return b

# ---------- reeds: five upright cards ----------
def reed():
    rnd = random.Random(4); b = Build(); u0, v0, u1, v1 = REED
    for i in range(5):
        a = i / 5 * math.pi + .2; s = Vector((math.cos(a), math.sin(a), 0)); o = Vector((-s.y, s.x, 0)) * rnd.uniform(-.14, .14); h = rnd.uniform(1.45, 1.85); w = h * .48; lean = Vector((rnd.uniform(-.1, .1), rnd.uniform(-.1, .1), 0)); f = i % 2
        for t0, t1 in ((0, .5), (.5, 1)):
            q = [(-1, t0), (1, t0), (1, t1), (-1, t1)]
            b.quad([o + s * x * w + lean * t + Vector((0, 0, h * t - .04)) for x, t in q], [((u0 if (x < 0) != bool(f) else u1), v0 + (v1 - v0) * t) for x, t in q], [s * x * .5 + Vector((0, 0, 1)) for x, t in q], [(.95 + .55 * t,) * 3 for x, t in q])
    return b

# ---------- rocks: cut by planes, weathered, then made light ----------
def rock(name, lumps, tris, seed, colour, sharp=38):
    """lumps: [(centre, (x, y, z sizes), turn)]"""
    import bmesh; rnd = random.Random(seed); parts = []
    for c, size, turn in lumps:
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); planes = []
        for i in range(16):
            k = (i + .5) / 16; ph = math.acos(1 - 2 * k); th = i * 2.39996 + rnd.uniform(-.5, .5); planes.append((Vector((math.sin(ph) * math.cos(th), math.sin(ph) * math.sin(th), math.cos(ph) + rnd.uniform(-.2, .2))).normalized(), rnd.uniform(.70, .98)))
        off = Vector((rnd.uniform(0, 50), rnd.uniform(0, 50), 0))
        for v in bm.verts:
            d = v.co.normalized(); near = sorted(dist / max(.15, d.dot(n)) for n, dist in planes if d.dot(n) > .15); r = near[0] if near else 1
            if len(near) > 1: r -= .03 * max(0, 1 - (near[1] - near[0]) / .08)   # worn edges
            r += .05 * noise.noise(d * 2.3 + off) + .025 * noise.noise(d * 6 + off); v.co = d * min(r, 1.15)
        M = Matrix.Translation(Vector(c)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Diagonal((*size, 1)); bmesh.ops.transform(bm, matrix=M, verts=bm.verts); parts.append(bm)
    me = bpy.data.meshes.new(name); full = bmesh.new()
    for bm in parts: t = bpy.data.meshes.new('t'); bm.to_mesh(t); full.from_mesh(t); bm.free()
    full.to_mesh(me); full.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    apply(o, ('DECIMATE', dict(ratio=tris / len(o.data.polygons))), ('TRIANGULATE', {}))
    paint(o, colour); bpy.context.view_layer.objects.active = o; o.data.set_sharp_from_angle(angle=math.radians(sharp)); return o
grey = lambda p, n: (lambda k: (k, k, k))((.62 + .38 * min(1, max(0, p.z) / .5)) * (.92 + .08 * n.z))
BOULDER = [((0, 0, .40), (1.18, 1.0, .84), .3), ((.85, -.40, .20), (.58, .56, .46), 1.1), ((-.78, .52, .10), (.36, .32, .26), 2)]
IRON = [((0, 0, .45), (1.10, 1.0, .92), 1.9), ((.62, .50, .16), (.42, .40, .34), .4)]
ORE = [((.60, -.36, .80), (.30, .25, .24), .5), ((-.52, -.52, .68), (.30, .22, .26), 1.2), ((.10, .42, 1.06), (.28, .24, .22), 2.2), ((-.30, .82, .42), (.25, .24, .22), .9), ((.86, .10, .40), (.22, .20, .24), 2)]
rust = lambda p, n: (lambda k: (1.0 * k, .46 * k, .17 * k))(.85 + .30 * noise.noise(p * 9) + .12 * n.z)
dark = lambda p, n: (lambda k: (.60 * k, .53 * k, .49 * k))(grey(p, n)[0])
def join(name, objs):
    for q in bpy.data.objects: q.select_set(False)
    for q in objs: q.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o
rocks = [rock('boulder', BOULDER, 520, 3, grey), rock('boulderFar', BOULDER, 80, 3, grey, 30), join('ironrock', [rock('a', IRON, 420, 7, dark), rock('b', ORE, 200, 9, rust)]), join('ironrockFar', [rock('a', IRON, 60, 7, dark, 30), rock('b', ORE, 60, 9, rust, 30)]),
    rock('stones', [((0, 0, .09), (.24, .20, .15), .4), ((.30, -.12, .07), (.17, .15, .11), 1.5), ((-.13, -.28, .06), (.145, .13, .10), 2.6)], 150, 5, lambda p, n: (lambda k: (1.65 * k, 1.65 * k, 1.60 * k))(.84 + .16 * n.z + .10 * noise.noise(p * 14))),
    rock('flintp', [((0, 0, .06), (.24, .10, .08), .5), ((.20, -.10, .05), (.16, .08, .06), 2.1), ((.02, .14, .04), (.08, .05, .04), 1.2)], 90, 12, lambda p, n: (lambda k: (.21 * k, .235 * k, .27 * k))(.75 + .5 * max(0, n.z) + .25 * noise.noise(p * 22)), 18)]

# ---------- sticks, mushrooms, the healing herb ----------
def sticks():
    rnd = random.Random(2); b = Build(); W = (1.65, 1.42, 1.12)
    for (c, a, l, r, z) in (((0, 0), .3, 1.02, .046, .050), ((.05, -.05), -.7, .94, .040, .095), ((-.05, .02), 1.4, .84, .038, .140)):
        d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); path = []
        for k in range(5): t = k / 4 - .5; path.append((Vector((*c, z)) + d * t * l + s * (rnd.uniform(-.025, .025)) + Vector((0, 0, rnd.uniform(-.008, .012))), r * (1.15 - .45 * (t + .5)), .85 + .2 * rnd.random()))
        limb(b, path, 5, .01, .49, 1.6, 0, True, W); o = path[3][0]
        limb(b, [(o, r * .6, .9), (o + (d * .6 + s * rnd.choice((-1, 1))).normalized() * .16 + Vector((0, 0, .05)), r * .25, 1)], 4, .01, .49, 1.6, 0, True, W)
    return b
def lathe(b, c, prof, sides, tilt=(0, 0)):
    """prof: [(radius, height, colour)] from the bottom up, turned round c"""
    c = Vector(c); up = Vector((tilt[0], tilt[1], 1)).normalized(); x = up.orthogonal().normalized(); y = up.cross(x)
    for (r0, z0, c0), (r1, z1, c1) in zip(prof, prof[1:]):
        for i in range(sides):
            q = []
            for r, z, cl, k in ((r0, z0, c0, i), (r0, z0, c0, i + 1), (r1, z1, c1, i + 1), (r1, z1, c1, i)): t = k / sides * math.tau; o = x * math.cos(t) + y * math.sin(t); q.append((c + o * r + up * z, (0, 0), o * (z1 - z0) + up * (r0 - r1) + up * .001, cl))
            b.quad([p[0] for p in q], [p[1] for p in q], [p[2] for p in q], [p[3] for p in q])
def mushroom():
    b = Build(); rnd = random.Random(1); ST, SD, GL, RD, RL = (.90, .85, .74), (.66, .60, .50), (.80, .72, .58), (.66, .13, .08), (.82, .22, .12)
    for (x, y, k, tl) in ((0, 0, 1, (.05, .06)), (.22, -.10, .64, (.22, -.12)), (-.10, -.13, .48, (-.2, -.2))):
        lathe(b, (x, y, 0), [(.060 * k, -.02, SD), (.050 * k, .06 * k, ST), (.042 * k, .25 * k, ST)], 8, tl)
        lathe(b, (x, y, 0), [(.04 * k, .250 * k, GL), (.185 * k, .235 * k, SD), (.200 * k, .250 * k, RD), (.180 * k, .315 * k, RL), (.115 * k, .375 * k, RL), (0.001, .398 * k, RD)], 10, tl)
        up = Vector((*tl, 1)).normalized(); e = up.orthogonal().normalized(); f = up.cross(e)
        for i in range(8 if k > .6 else 5):   # pale spots on the cap
            a = i * 2.4; r = (.05 + .016 * i) * k; h = (.398 - 1.95 * (r / k) ** 2 * 1.35) * k; o = e * math.cos(a) + f * math.sin(a); p = Vector((x, y, 0)) + o * r + up * (h + .006); n = (up + o * r / k * 4).normalized(); s1 = n.orthogonal().normalized() * .017 * k; s2 = n.cross(s1)
            b.quad([p - s1 - s2, p + s1 - s2, p + s1 + s2, p - s1 + s2], [(0, 0)] * 4, [n] * 4, [(.93, .89, .80)] * 4)
    return b
def herb():
    b = Build(); rnd = random.Random(3); G0, G1 = (.20, .31, .11), (.38, .52, .19)
    def leaf(p, d, l, w, c0, c1, lift):
        d = Vector(d).normalized(); s = d.cross(Vector((0, 0, 1))).normalized(); m = p + d * l * .5 + Vector((0, 0, lift * l)); t = p + d * l; n = (d.cross(s) * -1) if d.cross(s).z < 0 else d.cross(s)
        b.quad([p, m - s * w, t, m + s * w], [(0, 0)] * 4, [n - s * .4, n - s * .5, n, n + s * .5], [c0, c1, c1, c1])
    for i, (x, y, h) in enumerate(((0, 0, .46), (.07, .05, .34), (-.07, .03, .30))):
        top = Vector((x * 1.8, y * 1.8, h)); limb(b, [((x * .4, y * .4, -.02), .012, 1), ((x, y, h * .5), .010, 1), (top, .007, 1)], 4, 0, 0, 1, 0, False, G1)
        for k in range(6): a = k * 2.4 + i; t = .15 + k * .12; p = Vector((x * (.4 + t), y * (.4 + t), h * t)); leaf(p, (math.cos(a), math.sin(a), .45), .17 - k * .012, .035, G0, G1, .12)
        PK, PL = (1.0, .26, .58), (1.0, .58, .80); R = .115 if i == 0 else .085
        for ring, (n, tilt, r) in enumerate(((7, .35, 1.0), (5, 1.1, .7))):
            for k in range(n): a = k / n * math.tau + ring * .5; leaf(top, (math.cos(a), math.sin(a), tilt), R * r * 1.5, R * .45, PK, PL, .10)
        lathe(b, top, [(R * .30, .0, (.75, .55, .15)), (R * .22, R * .35, (.92, .74, .25)), (.001, R * .45, (.92, .74, .25))], 6)
    return b

snow = conifer(SNOWY, seed=9, sag=.10, lit=1.12, gap=1.35, less=1).obj('snowpine')
plants = [snow, palm(False).obj('palm'), palm(True).obj('palmFar'), coconuts(), cactus(False).obj('cactus'), cactus(True).obj('cactusFar'), fruit(), deadtree(False).obj('deadtree'), deadtree(True).obj('deadtreeFar'), reed().obj('reed'), sticks().obj('sticks'), mushroom().obj('mushroom'), herb().obj('herb')]
for o in plants + rocks: print('MODEL', o.name, len(o.data.vertices), 'verts', sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles', [round(x, 2) for x in o.dimensions])
picture(snow, 4.6, 6.6, 'foliage2.webp', 'bark.webp', OUT, os.path.join(ROOT, 'downloads', 'far', 'snowpine.png'))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_texcoords=True, export_yup=True, export_animations=False, use_visible=False)
print('WROTE', OUT, os.path.getsize(OUT))
