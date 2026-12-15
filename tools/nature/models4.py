# The buildings and the campfire (REALISM-PLAN.md, step 5), built in Blender.
#
#   downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P tools/nature/models4.py
#
# Writes assets/nature/game/nature4.glb. Every building keeps the size and the place of the original in
# src/models/structures.js, because bases in saved games must still line up: walls are 3 m wide and
# 3 m high, a floor's top is at 0.2, a roof starts at 3.
# Everything here is in the game's directions (y up, +z the front) and turned for Blender at the end.
# One picture covers it all (textures3.mjs): boards, thatch, cloth, plain. A name ending in Stone gets the
# rock material, one ending in Glow shines. Corners and cracks are darkened here, by shading().
import bpy, math, random, os, sys
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'nature', 'game', 'nature4.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
V = Vector; TAU = math.tau
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
# the columns of the picture, inside their edges
WOOD, STRAW, CLOTH, PLAIN = (.008, .367), (.383, .742), (.757, .899), (.916, .990)
OAK, DARK, POLE = (.80, .585, .40), (.50, .365, .26), (.66, .50, .36)
STONE, IRON, ROPE = (1.0, .985, .95), (.23, .24, .26), (.80, .66, .44)
tri = lambda t: 1 - abs((t % 2) - 1)
mul = lambda c, k: tuple(min(1, x * k) for x in c)
mix = lambda a, b, t: tuple(x + (y - x) * t for x, y in zip(a, b))

class Model:
    def __init__(s, seed=1): s.q = []; s.part = 0; s.r = random.Random(seed)
    def face(s, P, uv, C, out=None):
        """three or four corners. out: the side it should be seen from"""
        P = [V(p) for p in P]; C = C if isinstance(C[0], (tuple, list)) else [C] * len(P)
        if out is not None and (P[1] - P[0]).cross(P[2] - P[0]).dot(V(out)) < 0: P, uv, C = P[::-1], uv[::-1], C[::-1]
        s.q.append((s.part, P, uv, C))
    def grain(s, col, width):
        """a place in a column for something this wide: (start, scale)"""
        k = min(.4167, (col[1] - col[0] - .002) / max(width, .01)); return col[0] + s.r.uniform(0, max(0, col[1] - col[0] - width * k)), k
    def board(s, c, L, W, l, w, t, tint=OAK, segs=2, cham=.009, vary=.11, warp=.004, ends=True, col=WOOD):
        """a sawn board with its middle at c: L the way it runs, W across it"""
        s.part += 1; L, W = V(L), V(W); T = L.cross(W); c = V(c); r = s.r; h, k, q = w / 2, t / 2, cham
        ring = [(-h + q, -k), (h - q, -k), (h, -k + q), (h, k - q), (h - q, k), (-h + q, k), (-h, k - q), (-h, -k + q)] if q else [(-h, -k), (h, -k), (h, k), (-h, k)]
        n = len(ring); d = [math.dist(ring[i], ring[(i + 1) % n]) for i in range(n)]; u0, ku = s.grain(col, sum(d)); v0 = r.random(); tone = mul(mix(tint, (sum(tint) / 3,) * 3, r.uniform(0, .35)), 1 + r.uniform(-vary, vary))
        off = [(r.uniform(-warp, warp), r.uniform(-warp, warp)) if 0 < i < segs else (0, 0) for i in range(segs + 1)]; sh = [1 + r.uniform(-.07, .07) for _ in range(segs + 1)]
        at = lambda i, j: c + L * (l * (i / segs - .5)) + W * (ring[j % n][0] + off[i][0]) + T * (ring[j % n][1] + off[i][1])
        for i in range(segs):
            u = u0
            for j in range(n):
                worn = 1.16 if q and j % 2 else 1; C = [mul(tone, sh[i] * worn)] * 2 + [mul(tone, sh[i + 1] * worn)] * 2; a, b = v0 + l * .833 * i / segs, v0 + l * .833 * (i + 1) / segs
                s.face([at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], [(u, a), (u + d[j] * ku, a), (u + d[j] * ku, b), (u, b)], C, W * (ring[j][0] + ring[(j + 1) % n][0]) + T * (ring[j][1] + ring[(j + 1) % n][1])); u += d[j] * ku
        if ends:
            for i, e in ((0, -1), (segs, 1)):
                m = at(i, 0) * 0; m = sum((at(i, j) for j in range(n)), V((0, 0, 0))) / n + L * (e * .001)
                for j in range(n): s.face([m, at(i, j), at(i, j + 1)], [(u0 + .02, v0), (u0 + .02 + ring[j][1] * ku, v0 + ring[j][0] * .3), (u0 + .02 + ring[(j + 1) % n][1] * ku, v0 + ring[(j + 1) % n][0] * .3)], mul(tone, .74), L * e)
    def pole(s, path, sides=8, tint=POLE, col=WOOD, cap=True, rough=.0, shades=None, vscale=.833):
        """something round along path = [(middle, radius)]"""
        s.part += 1; r = s.r; R = max(q for _, q in path); u0, ku = s.grain(col, TAU * R); v = r.random(); rings = []; pa = None; tone = mul(tint, 1 + r.uniform(-.08, .08))
        for i, (p, q) in enumerate(path):
            p = V(p); d = (V(path[min(i + 1, len(path) - 1)][0]) - V(path[max(i - 1, 0)][0])).normalized(); a = d.orthogonal().normalized() if pa is None else (pa - d * pa.dot(d)).normalized(); pa = a; b = d.cross(a)
            if i: v += (p - V(path[i - 1][0])).length * vscale
            sd = shades[i] if shades else 1 + r.uniform(-.06, .06); rings.append((p, d, [p + (a * math.cos(j / sides * TAU) + b * math.sin(j / sides * TAU)) * q * (1 + (r.uniform(-rough, rough) if j else 0)) for j in range(sides)], v, sd))
        for (p, _, A, va, sa), (p2, _, B, vb, sb) in zip(rings, rings[1:]):
            for j in range(sides):
                k = (j + 1) % sides; u = lambda q: u0 + q / sides * TAU * R * ku
                s.face([A[j], A[k], B[k], B[j]], [(u(j), va), (u(j + 1), va), (u(j + 1), vb), (u(j), vb)], [mul(tone, sa)] * 2 + [mul(tone, sb)] * 2, (A[j] + A[k] + B[j] + B[k]) / 4 - (p + p2) / 2)
        if cap:
            for (p, d, A, va, sa), e in ((rings[0], -1), (rings[-1], 1)):
                for j in range(sides): s.face([p + d * e * .002, A[j], A[(j + 1) % sides]], [(u0 + .01, va), (u0 + .01, va + .02), (u0 + .03, va + .02)], mul(tone, sa * .8), d * e)
    def lump(s, c, size, power=5, n=4, tint=STONE, col=PLAIN, bumpy=0, skip=None, turn=0, shade=None, every=2):
        """a box with round edges: stones, cushions, embers. power: 2 is a ball, more is squarer"""
        s.part += 1; c = V(c); S = V(size) / 2; o = V((s.r.uniform(0, 50), s.r.uniform(0, 50), 0)); tone = mul(tint, 1 + s.r.uniform(-.13, .13) * (1 if bumpy else .2)); ct, st = math.cos(turn), math.sin(turn); v0 = s.r.random()
        def pt(q):
            k = sum(abs(x) ** power for x in q) ** (1 / power); p = V((q[0] / k * S.x, q[1] / k * S.y, q[2] / k * S.z)); p *= 1 + bumpy * noise.noise(V(q) * 1.3 + o); return c + V((p.x * ct + p.z * st, p.y, -p.x * st + p.z * ct))
        for ax in range(3):
            for sg in (-1, 1):
                if skip and (ax, sg) in skip: continue
                for i in range(n):
                    for j in range(n):
                        P = []; uv = []
                        for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                            q = [0, 0, 0]; q[ax] = sg; q[(ax + 1) % 3] = a / n * 2 - 1; q[(ax + 2) % 3] = b / n * 2 - 1; P.append(pt(q)); uv.append((col[0] + (col[1] - col[0]) * tri(a / every), v0 + b / n * S[(ax + 2) % 3] * 2 * (2.2 if col is CLOTH else .8)))
                        m = sum(P, V((0, 0, 0))) / 4; s.face(P, uv, [mul(tone, shade(p) if shade else 1) for p in P], m - c)
    def ring(s, c, axis, r, thick, tint=ROPE, n=12, flat=1, oval=(1, 1), col=PLAIN):
        """a hoop or a turn of rope round axis"""
        s.part += 1; c, d = V(c), V(axis).normalized(); a = d.orthogonal().normalized(); b = d.cross(a); m = 5 if flat == 1 else 4; tone = mul(tint, 1 + s.r.uniform(-.12, .12))
        def at(i, j): t, q = i / n * TAU, (j + (.5 if flat != 1 else 0)) / m * TAU; o = a * math.cos(t) * oval[0] + b * math.sin(t) * oval[1]; return c + o * (r + math.cos(q) * thick) + d * math.sin(q) * thick * flat
        for i in range(n):
            o = a * math.cos((i + .5) / n * TAU) * oval[0] + b * math.sin((i + .5) / n * TAU) * oval[1]
            for j in range(m): q = (j + .5 + (.5 if flat != 1 else 0)) / m * TAU; s.face([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], [(col[0] + .01, i * .05), (col[0] + .01, i * .05 + .05), (col[0] + .03, i * .05 + .05), (col[0] + .03, i * .05)], mul(tone, .86 + .2 * (i % 2)), o * math.cos(q) + d * math.sin(q))
    def lash(s, c, axis, r, turns=4, w=.011, oval=(1, 1)):
        d = V(axis).normalized()
        for i in range(turns): s.ring(V(c) + d * (i - (turns - 1) / 2) * w * 1.75, d + V((s.r.uniform(-.1, .1), s.r.uniform(-.1, .1), s.r.uniform(-.1, .1))), r, w, n=9, oval=oval)
    def nail(s, p, n, r=.011):
        p, n = V(p), V(n); a = n.orthogonal().normalized(); b = n.cross(a); s.part += 1; R = [p + a * r, p + b * r, p - a * r, p - b * r]
        for i in range(4): s.face([p + n * r * .6, R[i], R[(i + 1) % 4]], [(.95, .5), (.955, .5), (.95, .505)], mul(IRON, .75), n)
    def sheet(s, f, nu, nv, uv, tint, both=True, thick=.006, shade=None):
        """a bent surface f(a, b), a and b from 0 to 1, seen from both sides"""
        G = [[V(f(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
        def nor(i, j):   # the way the surface faces at a corner, so its two sides stay whole
            a, b = G[min(nu, i + 1)][j] - G[max(0, i - 1)][j], G[i][min(nv, j + 1)] - G[i][max(0, j - 1)]; return a.cross(b).normalized()
        K = [[nor(i, j) for j in range(nv + 1)] for i in range(nu + 1)]
        for side in ((1, -1) if both else (1,)):
            s.part += 1
            for i in range(nu):
                for j in range(nv):
                    P = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]; Q = [K[i][j], K[i + 1][j], K[i + 1][j + 1], K[i][j + 1]]; n = (P[1] - P[0]).cross(P[2] - P[0]).normalized() * side
                    if not both and n.y < 0: n = -n   # (soil and ash: seen from above)
                    s.face([p + q * side * thick / 2 for p, q in zip(P, Q)] if both else P, [uv(a, b) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))], [mul(tint, shade(a / nu, b / nv) if shade else 1) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))], n)
    # ---------- thatch ----------
    def thatch(s, at, half, length, courses, tint=(.98, .93, .80), over=.16, edge=.15, lift=.085, step=.22):
        """overlapping courses of straw. at(x, d, h): the place x across, d metres down the slope, h above it"""
        r = s.r; nx = round(half * 2 / step); pitch = length / courses; U = lambda i, o: STRAW[0] + (STRAW[1] - STRAW[0]) * tri(i / 4 + o)
        drop = lambda x: max(0, abs(x) - (half - edge - .08)) ** 2 * 1.6 if edge else 0
        for c in range(courses):
            s.part += 1; o = r.randrange(4) / 4; v0 = r.random(); d0, d1 = c * pitch - .02, (c + 1) * pitch + over; tone = mul(tint, r.uniform(.86, 1.02)); G = []
            for i in range(nx + 1):
                x = -half + i * step; w = noise.noise(V((x * 1.7, c * 3.1, 5))) * .018; e = r.uniform(-.045, .045); G.append([at(x, d0, .01 - drop(x)), at(x, (d0 + d1) / 2, lift * .62 + w - drop(x)), at(x, d1 - .05 + e, lift + w - drop(x)), at(x + r.uniform(-.02, .02), d1 + e, lift * .62 + w - drop(x)), at(x, d1 - .03 + e, .004 - drop(x))])
            H = [0, .5, .9, 1, 1.07]; shade = [.62, .95, 1.06, .92, .42]; up = at(0, 0, 1) - at(0, 0, 0); down = at(0, 1, 0) - at(0, 0, 0)
            for i in range(nx):
                for j in range(4):
                    va, vb = v0 + H[j] * (d1 - d0) * .833, v0 + H[j + 1] * (d1 - d0) * .833; out = up if j < 3 else down - up * .4
                    s.face([G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]], [(U(i, o), va), (U(i + 1, o), va), (U(i + 1, o), vb), (U(i, o), vb)], [mul(tone, shade[j])] * 2 + [mul(tone, shade[j + 1])] * 2, out)
            for i, e in ((0, -1), (nx, 1)):   # the straw at the two ends of the course
                x = at(1, 0, 0) - at(0, 0, 0)
                for j in range(3): B = [at(e * half, (d0, (d0 + d1) / 2, d1 - .05, d1)[q], -.035 - drop(half)) for q in (j, j + 1)]; s.face([G[i][j], G[i][j + 1], B[1], B[0]], [(U(0, o), v0 + H[j]), (U(0, o), v0 + H[j + 1]), (U(.4, o), v0 + H[j + 1]), (U(.4, o), v0 + H[j])], mul(tone, .7), x * e)
        s.part += 1; n = 4; o = r.randrange(4) / 4   # what you see from underneath
        for i in range(nx):
            for j in range(n):
                P = [at(-half + a * step, b / n * length, -.004 - drop(-half + a * step) - .016 * abs(noise.noise(V((a * 1.1, b * 2.3, 2))))) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]; s.face(P, [(U(a, o), b / n * length * .833) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))], mul(tint, .62), at(0, 0, 0) - at(0, 0, 1))

    # ---------- finishing ----------
    def obj(s, name, ao=.8, reach=.55, others=(), smooth=38):
        """make the Blender object: soft edges where faces meet gently, and darkness where things are close together"""
        P, N, T, C, F = [], [], [], [], []; near = {}; key = lambda part, p: (part, round(p.x * 5e3), round(p.y * 5e3), round(p.z * 5e3)); fn = []
        for part, ps, uv, cs in s.q:
            n = sum(((ps[i] - ps[0]).cross(ps[i + 1] - ps[0]) for i in range(1, len(ps) - 1)), V((0, 0, 0))); fn.append(n)
            for p in ps: near.setdefault(key(part, p), []).append(n)
        soup = [p for m in (s, *others) for q in m.q for p in q[1]]; polys = []; b = 0
        for m in (s, *others):
            for q in m.q: polys.append(tuple(range(b, b + len(q[1])))); b += len(q[1])
        tree = BVHTree.FromPolygons(soup, polys); rnd = random.Random(9); dirs = []
        while len(dirs) < 36:
            d = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
            if .05 < d.length < 1: dirs.append(d.normalized())
        seen, light, lim = {}, {}, math.cos(math.radians(smooth))
        def shading(p, n):
            k = (round(p.x * 500), round(p.y * 500), round(p.z * 500), round(n.x * 4), round(n.y * 4), round(n.z * 4))
            if k not in light:
                dark = tot = 0
                for d in dirs:
                    d = (d + n * 1.02).normalized(); hit = tree.ray_cast(p + n * .006 + d * .002, d, reach); tot += 1
                    if hit[0] is not None: dark += (1 - hit[3] / reach) ** .6
                light[k] = 1 - ao * dark / tot
            return light[k]
        for (part, ps, uv, cs), n in zip(s.q, fn):
            if n.length < 1e-9: continue
            u = n.normalized(); ids = []
            for p, t, c in zip(ps, uv, cs):
                a = sum((m for m in near[key(part, p)] if m.length > 1e-9 and m.normalized().dot(u) > lim), V((0, 0, 0))).normalized(); l = shading(p, a); c = tuple(x * l for x in c[:3])
                k = (key(0, p), round(a.x * 60), round(a.y * 60), round(a.z * 60), round(t[0] * 4e3), round(t[1] * 4e3), tuple(round(x * 90) for x in c)); i = seen.get(k)
                if i is None: i = seen[k] = len(P); P.append((p.x, -p.z, p.y)); N.append((a.x, -a.z, a.y)); T.append(t); C.append(c)
                ids.append(i)
            for i in range(1, len(ids) - 1):
                if len({ids[0], ids[i], ids[i + 1]}) == 3: F.append((ids[0], ids[i], ids[i + 1]))
        me = bpy.data.meshes.new(name); me.from_pydata(P, [], F); uv = me.uv_layers.new(name='UVMap'); col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        for lp in me.loops: t = T[lp.vertex_index]; uv.data[lp.index].uv = (t[0], 1 - t[1])
        for i, c in enumerate(C): col.data[i].color = (*[max(0, min(1, x)) for x in c], 1)
        me.color_attributes.active_color = col
        for p in me.polygons: p.use_smooth = True
        me.normals_split_custom_set_from_vertices(N); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); made.append(o); return o
made = []

# ---------- walls, doorway, floor, roof ----------
def uprights(m, x0, x1, y0, y1, n, t=.14):
    w = [m.r.uniform(.8, 1.25) for _ in range(n)]; k = (x1 - x0) / sum(w); x = x0; mid = []
    for q in w: q *= k; m.board((x + q / 2, (y0 + y1) / 2, m.r.uniform(-.007, .007)), Y, X, y1 - y0, q, t, segs=2); mid.append(x + q / 2); x += q
    return mid
def under(m, x0, x1):   # below the floor, for when the ground falls away
    for i in range(3): m.board(((x0 + x1) / 2, -.25 - i * .5, 0), X, Y, x1 - x0, .5, .15, DARK, segs=1, cham=0, ends=False)
def rail(m, y, x0, x1, nails, h=.12, t=.24):
    m.board(((x0 + x1) / 2, y, 0), X, Y, x1 - x0, h, t, DARK, segs=2, ends=False)
    for x in nails:
        for e in (-1, 1): m.nail((x + m.r.uniform(-.02, .02), y + m.r.uniform(-.015, .015), e * (t / 2 + .0005)), Z * e)
def wall():
    m = Model(3); mid = uprights(m, -1.38, 1.38, 0, 2.95, 9)
    for e in (-1, 1): m.board((e * 1.44, 1.5, 0), Y, X, 3, .12, .22, DARK, segs=3)
    rail(m, .9, -1.38, 1.38, mid); rail(m, 2.3, -1.38, 1.38, mid); m.board((0, 2.955, 0), X, Y, 2.76, .09, .21, DARK, segs=2, ends=False); under(m, -1.5, 1.5); m.obj('wall')
def door():
    m = Model(5)
    for e in (-1, 1):
        a, b = sorted((e * .80, e * 1.38)); mid = uprights(m, a, b, 0, 2.95, 2); rail(m, .9, a, b, mid); m.board((e * 1.44, 1.5, 0), Y, X, 3, .12, .22, DARK, segs=3); m.board((e * .755, 1.19, 0), Y, X, 2.38, .11, .25, OAK, segs=3)
    mid = uprights(m, -.80, .80, 2.38, 2.95, 5); m.board((0, 2.31, 0), X, Y, 2.76, .15, .262, OAK, segs=3)
    for x in (-1.2, -.98, -.755, .755, .98, 1.2):
        for e in (-1, 1): m.nail((x, 2.31, e * .132), Z * e, .014)
    m.board((0, 2.955, 0), X, Y, 2.76, .09, .21, DARK, segs=2, ends=False); m.board((0, .13, 0), X, Z, 1.42, .24, .12, DARK, segs=1); under(m, -1.5, 1.5); m.obj('door')
def floor():
    m = Model(7); w = [m.r.uniform(.85, 1.2) for _ in range(10)]; k = 3 / sum(w); z = -1.5
    for q in w:
        q *= k; m.board((0, .165 + m.r.uniform(-.003, .003), z + q / 2), X, Z, 3, q, .07, OAK, segs=2, cham=.007)
        for x in (-1.42, -.02, 1.42): m.nail((x + m.r.uniform(-.015, .015), .2005, z + q / 2), Y, .009)
        z += q
    for e in (-1, 1):
        for i in range(3): y = .03 - i * .48 - .14; m.board((e * 1.44, y, 0), Z, Y, 2.96, .48, .08, DARK, segs=1, cham=0, ends=False); m.board((0, y, e * 1.44), X, Y, 2.96, .48, .08, DARK, segs=1, cham=0, ends=False)
    m.obj('floor', reach=.3)
def roof():
    m = Model(9)
    for e in (-1, 1): m.board((e * 1.33, 2.91, 0), Z, X, 3.0, .12, .12, DARK, segs=2)
    for i in range(6): z = -1.25 + i * .5; m.pole([((x, 2.99 + m.r.uniform(-.008, .008), z + m.r.uniform(-.02, .02)), .034 + m.r.uniform(-.004, .004)) for x in (-1.5, -.5, .5, 1.5)], 7)
    m.thatch(lambda x, d, h: V((x, 3.025 + h, -1.5 + d)), 1.65, 3.0, 5); m.obj('roof', reach=.4)

# ---------- shelter ----------
def shelter():
    m = Model(11); top, foot = V((0, 1.86, .92)), V((0, -.17, -1.63)); d = (foot - top).normalized(); up = X.cross(d); up = up if up.y > 0 else -up; L = (foot - top).length
    for e in (-1, 1):
        m.pole([((e * 1.33, -.3, .95), .062), ((e * 1.30, .6, .92), .058), ((e * 1.30, 1.3, .9), .052), ((e * 1.30, 1.80, .9), .050)], 8, rough=.06); m.pole([((e * 1.30, 1.74, .9), .035), ((e * 1.31, 1.90, .99), .026), ((e * 1.31, 2.02, 1.04), .018)], 6); m.pole([((e * 1.30, 1.74, .9), .035), ((e * 1.29, 1.92, .82), .024)], 6)
        m.lash((e * 1.30, 1.845, .9), X, .066, 4)
    m.pole([((x, 1.855 + .02 * math.sin(x * 2), .9), .05 - abs(x) * .004) for x in (-1.55, -.8, 0, .8, 1.55)], 8, rough=.05)
    for i in range(6): x = -1.25 + i * .5; m.pole([(top + X * (x + m.r.uniform(-.03, .03)) + d * (t * (L + .12) - .12) - up * .035 * 1, .030 - .008 * t) for t in (0, .33, .66, 1)], 6, rough=.08)
    for t in (.3, .62): m.pole([(top + X * x + d * (L * t) + up * .012, .020) for x in (-1.35, 0, 1.35)], 5)
    m.thatch(lambda x, q, h: top + X * x + d * q + up * (h + .035), 1.425, L - .05, 5, edge=0, over=.14, step=.19)
    bump = lambda a, b: .012 + .085 * max(0, math.sin(math.pi * min(1, max(0, a)))) ** .8 * max(0, math.sin(math.pi * min(1, max(0, b)))) ** .8 * (.8 + .5 * noise.noise(V((a * 7, b * 5, 1)))); m.sheet(lambda a, b: (-1.15 + 2.3 * a, bump(a, b) - .02, -.95 + 1.6 * b), 16, 11, lambda i, j: (STRAW[0] + .35 * tri(j / 6), i * .12), (.62, .72, .36), both=False, shade=lambda a, b: .85 + .4 * noise.noise(V((a * 9, b * 9, 4))))
    for i in range(70):   # loose fern and straw
        a, b, t = m.r.uniform(.05, .95), m.r.uniform(.05, .95), m.r.uniform(0, TAU); p = V((-1.15 + 2.3 * a, bump(a, b) - .012, -.95 + 1.6 * b)); q = V((math.cos(t), 0, math.sin(t))); w = V((-q.z, 0, q.x)) * .02; l = m.r.uniform(.12, .28); m.part += 1; c = mul(m.r.choice([(.55, .68, .28), (.75, .72, .36), (.42, .55, .24)]), m.r.uniform(.8, 1.1)); e = p + q * l + Y * m.r.uniform(.0, .05); h = p + q * l * .5 + Y * m.r.uniform(.03, .07)
        m.face([p - w, p + w, h + w, h - w], [(.40, 0), (.42, 0), (.42, .1), (.40, .1)], c, Y); m.face([h - w, h + w, e], [(.40, .1), (.42, .1), (.41, .2)], c, Y)
    m.obj('shelter', ao=.75)

# ---------- workbench ----------
def bench():
    m = Model(13)
    for i in range(3): m.board((m.r.uniform(-.012, .012), .86, -.285 + i * .285), X, Z, 1.7, .279, .08, OAK, segs=4, cham=.011)
    for a in (-1, 1):
        for b in (-1, 1): m.board((a * .72, .41, b * .33), Y, X, .82, .10, .10, DARK, segs=2, cham=.012)
        m.board((a * .72, .76, 0), Z, Y, .60, .11, .05, DARK, segs=1); m.board((a * .72, .25, 0), Z, Y, .60, .08, .05, DARK, segs=1)
    for i in range(3): m.board((0, .305, -.21 + i * .21), X, Z, 1.50, .19, .03, OAK, segs=2)
    m.board((0, .755, .34), X, Y, 1.36, .11, .04, DARK, segs=2)
    for x in (-.72, .72):
        for z in (-.36, -.2, -.07, .07, .2, .36): m.nail((x, .9005, z), Y, .010)
    # a hammer, a saw, a lump of wood with a chisel in it, and shavings
    m.pole([((-.60, .922, .20), .015), ((-.45, .922, .10), .013), ((-.28, .922, -.01), .016)], 7, OAK); h = V((.17, 0, -.11)).normalized(); w = V((-h.z, 0, h.x)); m.board(V((-.615, .93, .21)), w, h, .15, .045, .045, IRON, segs=1, cham=.008, col=PLAIN)
    P = [(.10, .16), (.60, .10), (.60, .22), (.10, .30)]; m.part += 1
    for y, e in ((.912, 1), (.908, -1)): m.face([(a, y, b) for a, b in P], [(.93, .1), (.98, .1), (.98, .2), (.93, .2)], (.62, .65, .68), Y * e)
    for i in range(16): a = .10 + i / 16 * .5; b0 = .30 - i / 16 * .08; m.face([(a, .91, b0), (a + .031, .91, b0 - .005), (a + .015, .91, b0 + .014)], [(.93, .1), (.94, .1), (.935, .11)], (.5, .53, .56), Y)
    m.lump((.665, .922, .165), (.15, .035, .13), 4, 3, (.46, .28, .16)); m.lump((.28, .955, -.20), (.24, .11, .15), 9, 3, OAK, WOOD, turn=.3); m.pole([((.30, .99, -.20), .006), ((.315, 1.09, -.19), .006)], 5, IRON, PLAIN); m.pole([((.315, 1.085, -.19), .012), ((.325, 1.17, -.183), .014), ((.327, 1.185, -.182), .010)], 7, (.62, .40, .22))
    for i in range(12): t = m.r.uniform(0, TAU); c = V((.05 + m.r.uniform(-.2, .34), .912, -.16 + m.r.uniform(-.16, .16))); m.ring(c, (math.cos(t), .1, math.sin(t)), m.r.uniform(.008, .016), .0012, (.95, .82, .6), n=6, flat=6)
    m.obj('bench', reach=.45)

# ---------- chest ----------
def chest():
    m = Model(15); top = .455
    for i in range(3):
        y = .075 + i * .142
        for e in (-1, 1): m.board((0, y + .02, e * .275), X, Y, .95, .14, .05, OAK, segs=2); m.board((e * .45, y + .02, 0), Z, Y, .50, .14, .05, OAK, segs=1)
    m.board((0, .04, 0), X, Z, .88, .52, .04, DARK, segs=1, cham=0)
    for a in (-1, 1): m.board((a * .36, .02, 0), Z, X, .60, .09, .04, DARK, segs=1)
    arc = lambda t, r=0: V((0, top + (.195 + r) * math.sin(t), -(.308 + r) * math.cos(t))); n = 7
    for i in range(n): t = (i + .5) / n * math.pi; p = arc(t, -.018); a, b = arc(i / n * math.pi), arc((i + 1) / n * math.pi); m.board(p, X, (b - a).normalized(), .97, (b - a).length + .002, .036, OAK, segs=2, cham=.006)
    for e in (-1, 1):
        m.part += 1; x = e * .462
        for i in range(8): t, u = i / 8 * math.pi, (i + 1) / 8 * math.pi; A, B = arc(t, -.02), arc(u, -.02); m.face([(x, top, 0), (x, A.y, A.z), (x, B.y, B.z)], [(.1, 0), (.1 + A.z * .4, A.y), (.1 + B.z * .4, B.y)], mul(OAK, .85), X * e)
    def strap(x, w=.055):   # an iron band round it, up the back and over the lid
        path = [V((0, .03, -.303)), V((0, top - .01, -.303))] + [arc(i / 10 * math.pi, .004) for i in range(11)] + [V((0, top - .01, .303)), V((0, .03, .303))]; m.part += 1
        for a, b in zip(path, path[1:]):
            if (b - a).length < 1e-4: continue
            o = V((0, (b - a).z, -(b - a).y)); o = o if o.dot((a + b) / 2 - V((0, .3, 0))) > 0 else -o; o.normalize(); A, B = a + o * .007, b + o * .007; c = mul(IRON, m.r.uniform(.9, 1.15)); q = X * w / 2; C = X * x; m.face([C + A - q, C + A + q, C + B + q, C + B - q], [(.93, .1), (.97, .1), (.97, .2), (.93, .2)], c, o)
            for e in (-1, 1): m.face([C + A + q * e, C + B + q * e, C + b - o * .01 + q * e, C + a - o * .01 + q * e], [(.93, .1), (.97, .1), (.97, .2), (.93, .2)], mul(c, .8), X * e)
        for p, o in ((V((x, .12, .311)), Z), (V((x, .36, .311)), Z), (V((x, top + .205, 0)), Y), (V((x, .12, -.311)), -Z), (V((x, .36, -.311)), -Z)): m.nail(p, o, .013)
    strap(-.30); strap(.30); G = (.80, .58, .20); m.lump((0, .415, .312), (.13, .15, .022), 8, 2, G); m.lump((0, .50, .318), (.06, .09, .022), 6, 2, G); m.lump((0, .405, .325), (.022, .04, .006), 3, 2, (.05, .04, .03))
    for e in (-1, 1): m.ring((e * .486, .30, 0), X, .055, .010, ROPE, n=10, oval=(1, 1)); m.lump((e * .482, .352, 0), (.02, .035, .05), 5, 2, IRON)
    m.obj('chest', reach=.3)

# ---------- bed ----------
def bed():
    m = Model(17); fur = (.46, .30, .19)
    for e in (-1, 1): m.board((e * .5, .41, -1.05), Y, X, .82, .09, .09, DARK, segs=2, cham=.012); m.board((e * .5, .24, 1.03), Y, X, .48, .09, .09, DARK, segs=1, cham=.012); m.board((e * .525, .25, 0), Z, Y, 2.06, .15, .045, OAK, segs=3)
    for i in range(3): m.board((0, .35 + i * .155, -1.06), X, Y, .94, .15, .045, OAK, segs=2)
    m.board((0, .30, 1.03), X, Y, .94, .20, .045, OAK, segs=2)
    for i in range(6): m.board((0, .31, -.85 + i * .34), X, Z, 1.0, .12, .03, OAK, segs=1, cham=0)
    m.lump((0, .405, -.02), (.99, .21, 2.0), 7, 8, (.90, .82, .64), CLOTH, bumpy=.02); m.lump((0, .56, -.74), (.70, .17, .40), 3.2, 8, (.97, .95, .89), CLOTH, bumpy=.05)
    m.lump((0, .435, .33), (1.085, .235, 1.34), 6, 14, fur, PLAIN, bumpy=.035, shade=lambda p: .78 + .5 * noise.noise(p * 13) + .25 * noise.noise(p * 47)); m.lump((0, .548, -.315), (1.07, .055, .22), 4, 8, (.86, .78, .62), PLAIN, bumpy=.06, shade=lambda p: .88 + .35 * noise.noise(p * 38))
    m.obj('bed', reach=.35)

# ---------- spikes, torch post, flag ----------
def spikes():
    m = Model(19); m.pole([((x, .31 + .012 * math.sin(x * 3), .012 * math.cos(x * 2)), .108 + m.r.uniform(-.008, .008)) for x in (-1.3, -.8, -.3, .3, .8, 1.3)], 10, DARK, rough=.05)
    for i in range(6):
        e = 1 if i % 2 else -1; x = -1.1 + i * .44; a = .6 * e; d = V((m.r.uniform(-.06, .06), math.cos(a), math.sin(a))).normalized(); c = V((x, .75, e * .32)); p = lambda t: c + d * t; w = m.r.uniform(.9, 1.1)
        m.pole([(p(-.80), .052 * w), (p(-.45), .056 * w), (p(0), .052 * w), (p(.42), .048 * w), (p(.44), .050 * w), (p(.62), .026 * w), (p(.78), .003)], 8, POLE, rough=.06, shades=[.8, .95, 1, .95, 1.25, 1.35, 1.4]); m.lash((x, .33, e * .02), (V((.5, .3, 0))).normalized(), .112, 4, .012)
    m.obj('spikes')
def cobble(m, c, r, n, size=.15):
    for i in range(n): a = i / n * TAU + m.r.uniform(-.2, .2); q = size * m.r.uniform(.8, 1.2); m.lump((c[0] + math.cos(a) * r, c[1] + q * .22, c[2] + math.sin(a) * r), (q * 1.15, q * .75, q), 2.6, 3, (.50, .49, .46), PLAIN, bumpy=.35, turn=a)
def torchpost():
    m = Model(21); m.pole([((0, -.3, 0), .052), ((.006, .6, 0), .048), ((-.005, 1.3, .004), .044), ((0, 1.84, 0), .042)], 8, rough=.07); cobble(m, (0, 0, 0), .13, 5, .15)
    m.lump((0, 1.95, 0), (.17, .24, .17), 3, 5, (.30, .22, .16), CLOTH, bumpy=.12, shade=lambda p: max(.25, 1.15 - (p.y - 1.86) * 5)); m.lash((0, 1.86, 0), Y, .066, 4, .012); m.lash((0, 1.96, 0), V((.2, 1, .1)), .078, 2, .010)
    m.obj('torchpost')
def flag():
    m = Model(23); m.pole([((0, -.3, 0), .050), ((.008, 1, 0), .045), ((-.006, 2.2, 0), .038), ((0, 3.40, 0), .032)], 8, rough=.05); m.lump((0, 3.45, 0), (.13, .13, .13), 2, 5, (.85, .63, .20)); cobble(m, (0, 0, 0), .15, 6, .17)
    m.lash((0, 2.66, 0), Y, .040, 3, .008); m.lash((0, 3.24, 0), Y, .038, 3, .008); m.obj('flag')
    c = Model(24); wave = lambda a: .055 * math.sin(a * 7.0 + .4) * a ** .6; edge = [c.r.uniform(-.035, .012) for _ in range(99)]
    def at(a, b): return V((a * (1.10 + (edge[round(b * 10)] if a > .99 else 0)) - .0, -.35 + .70 * b - .05 * a * (1 - a) * 2 - .03 * a, wave(a) + .02 * math.sin(b * 5 + a * 4) * a))
    c.sheet(at, 18, 10, lambda i, j: (CLOTH[0] + (CLOTH[1] - CLOTH[0]) * tri(j / 5), i * .10), (.86, .15, .12), shade=lambda a, b: .92 + .25 * math.cos(a * 7.0 + .4) * a ** .6); c.obj('flagCloth', ao=.0)

# ---------- furnace ----------
def furnace():
    m = Model(25); core = Model(26); dark = (.20, .18, .17); box = lambda c, sz: core.lump(c, sz, 30, 1, dark)
    # the mortar behind the stones, with a tunnel at the front for the fire
    box((0, .95, 0), (1.22, .62, 1.12)); box((-.42, .34, 0), (.38, .68, 1.12)); box((.42, .34, 0), (.38, .68, 1.12)); box((0, .34, -.30), (.6, .68, .52)); box((0, .06, .2), (.6, .12, .62)); box((0, 1.5, 0), (.92, .40, .87)); box((0, 2.10, -.15), (.36, .85, .36))
    def course(y0, y1, wx, wz, cz, n, odd, gap=None):
        """one layer of stones round a block wx by wz"""
        h = y1 - y0
        for side in range(4):
            along, deep, full = (wx, wz, not odd) if side % 2 == 0 else (wz, wx, odd); D = .16; L = along - (0 if full else D * 1.6); k = max(2, round(L / n)); w = [m.r.uniform(.75, 1.3) for _ in range(k)]; f = L / sum(w); p = -L / 2
            for q in w:
                q *= f; a = p + q / 2; p += q; y = (y0 + y1) / 2
                if gap and side == 0 and abs(a) - q / 2 < gap[0] and y0 < gap[1]:   # beside the opening: cut the stone back to its edge
                    lo, hi = a - q / 2, a + q / 2
                    if lo < -gap[0] - .05: hi = -gap[0]
                    elif hi > gap[0] + .05: lo = gap[0]
                    else: continue
                    a, q = (lo + hi) / 2, hi - lo
                t = [0, math.pi / 2, math.pi, -math.pi / 2][side]; o = deep / 2 - D / 2 + .02 + m.r.uniform(-.014, .014); c = V((a * math.cos(t) + o * math.sin(t), y, -a * math.sin(t) + o * math.cos(t) + cz)); m.lump(c, (q * 1.0, h * 1.0, D + .03), 5, 2, STONE, bumpy=.10, turn=t, skip=[(2, -1)])
    ys = [0, .23, .45, .66, .87, 1.08, 1.29]
    for i in range(6): course(ys[i], ys[i + 1], 1.3, 1.2, 0, .31, i % 2 == 0, (.23, .62))
    m.lump((0, .735, .56), (.74, .19, .20), 6, 4, STONE, bumpy=.08); m.lump((0, .06, .62), (.62, .13, .22), 6, 4, STONE, bumpy=.08)
    for i in range(4):
        for j in range(4):
            if abs(-.48 + i * .32) > .4 or abs(-.43 + j * .29) > .4: m.lump((-.48 + i * .32, 1.30, -.43 + j * .29), (.34, .08, .31), 5, 2, STONE, bumpy=.12)
    for i in range(2): course(1.31 + i * .2, 1.51 + i * .2, 1.0, .95, 0, .28, i % 2 == 0)
    for i in range(4):
        for j in range(4): m.lump((-.36 + i * .24, 1.71, -.34 + j * .227), (.26, .07, .25), 5, 2, STONE, bumpy=.12)
    for i in range(5): course(1.72 + i * .175, 1.895 + i * .175, .44, .44, -.15, .2, i % 2 == 0)
    m.lump((0, 2.597, -.15), (.22, .012, .22), 8, 1, (.05, .045, .04)); m.q += [(p + 9000, a, b, c) for p, a, b, c in core.q]
    m.obj('furnaceStone', ao=.85, reach=.4)
    g = Model(27)
    for i in range(22): a, b = g.r.uniform(-.21, .21), g.r.uniform(.02, .5); q = g.r.uniform(.06, .12); g.lump((a, .14 + g.r.uniform(0, .09) * (1 - abs(a) * 3), b), (q, q * .8, q), 3, 2, mul(g.r.choice([(1, .42, .10), (1, .62, .20), (.75, .20, .05), (.30, .08, .04)]), g.r.uniform(.8, 1)), bumpy=.4, turn=g.r.uniform(0, 3))
    g.obj('furnaceGlow', ao=.3, reach=.15)

# ---------- rain collector ----------
def collector():
    m = Model(29); n = 14; R = lambda y: .36 + .062 * math.sin(min(1, y / .8) * math.pi * .62 + .12)
    for i in range(n):
        a, b = i / n * TAU, (i + 1) / n * TAU; u0, k = m.grain(WOOD, .2); v0 = m.r.random(); c = mul(OAK, m.r.uniform(.82, 1.08)); ys = [0, .2, .4, .6, .8]
        P = lambda t, y, r: V((math.cos(t) * r, y, math.sin(t) * r)); mid = V((math.cos((a + b) / 2), 0, math.sin((a + b) / 2)))
        for lo, hi, e, rr in ((0, 4, 1, 0), (2, 4, -1, -.035)):
            m.part += 1; a1, b1 = a + .006, b - .006
            for j in range(lo, hi): m.face([P(a1, ys[j], R(ys[j]) + rr), P(b1, ys[j], R(ys[j]) + rr), P(b1, ys[j + 1], R(ys[j + 1]) + rr), P(a1, ys[j + 1], R(ys[j + 1]) + rr)], [(u0, v0 + ys[j]), (u0 + .18 * k, v0 + ys[j]), (u0 + .18 * k, v0 + ys[j + 1]), (u0, v0 + ys[j + 1])], mul(c, 1 if e > 0 else .6), mid * e)
        m.face([P(a, .8, R(.8)), P(b, .8, R(.8)), P(b, .8, R(.8) - .035), P(a, .8, R(.8) - .035)], [(u0, 0), (u0 + .06, 0), (u0 + .06, .03), (u0, .03)], mul(c, 1.1), Y)
    for y in (.13, .62): m.ring((0, y, 0), Y, R(y) + .004, .008, IRON, n=20, flat=3.2)
    for i in range(16): a, b = i / 16 * TAU, (i + 1) / 16 * TAU; m.face([(0, .735, 0), (math.cos(a) * .385, .735, math.sin(a) * .385), (math.cos(b) * .385, .735, math.sin(b) * .385)], [(.95, .5), (.96, .5), (.96, .51)], [(.22, .47, .58), (.12, .30, .40), (.12, .30, .40)], Y)
    for a in (-1, 1):
        for b in (-1, 1): m.pole([((a * .72, -.3, b * .72), .040), ((a * .70, .7, b * .70), .037), ((a * .69, 1.72, b * .69), .032), ((a * .69, 1.80, b * .69), .026)], 7, rough=.07); m.lash((a * .69, 1.66, b * .69), Y, .038, 4, .010)
    def hide(a, b):   # a hide hung by its corners, sagging to a spout over the barrel
        x, z = a * 2 - 1, b * 2 - 1; r = min(1, math.hypot(x, z)); e = max(abs(x), abs(z)); y = 1.20 + .46 * r ** .8 * (1 if r < 1 else 1) - .10 * e ** 3 * (1 - min(abs(x), abs(z)) ** 2) + .012 * noise.noise(V((x * 4, z * 4, 2))); k = .70 * (1 - .07 * (1 - min(abs(x), abs(z)) ** 2) * e ** 4); return V((x * k, y, z * k))
    m.sheet(hide, 14, 14, lambda i, j: (PLAIN[0] + .07 * tri(i / 7), j * .09), (.66, .46, .30), thick=.012, shade=lambda a, b: .9 + .30 * noise.noise(V((a * 6, b * 6, 7))) + .15 * noise.noise(V((a * 25, b * 25, 7)))); m.obj('collector', reach=.5)

# ---------- berry garden ----------
def garden():
    m = Model(31)
    for i in range(2):
        for e in (-1, 1): m.board((0, .075 + i * .15, e * .675), X, Y, 2.2, .148, .055, OAK if i else DARK, segs=3); m.board((e * 1.07, .075 + i * .15, 0), Z, Y, 1.30, .148, .055, OAK if i else DARK, segs=2)
    for a in (-1, 1):
        for b in (-1, 1): m.board((a * 1.02, .17, b * .625), Y, X, .42, .07, .07, DARK, segs=1)
    soil = lambda x, z: .275 + .03 * noise.noise(V((x * 5, z * 5, 1))) + .02 * noise.noise(V((x * 14, z * 14, 3))) + .035 * math.cos(z * TAU / .42)
    m.sheet(lambda a, b: (-1.05 + 2.1 * a, soil(-1.05 + 2.1 * a, -.66 + 1.32 * b), -.66 + 1.32 * b), 26, 18, lambda i, j: (PLAIN[0] + .07 * tri(i / 6), j * .05), (.27, .185, .125), both=False, shade=lambda a, b: .85 + .7 * noise.noise(V((a * 28, b * 18, 4))))
    spots = [(-.75 + i * .5, .2 if i % 2 else -.2) for i in range(4)]; b = Model(32)
    for px, pz in spots:
        for k in range(30):   # leaves in threes on thin stalks
            t = k * 2.4 + m.r.uniform(-.3, .3); r = .07 + .20 * (k / 30) ** .7; h = .27 + .28 * (1 - (k / 30) ** 1.6) + m.r.uniform(-.03, .03); d = V((math.cos(t), 0, math.sin(t))); p = V((px, .27, pz)) + d * r + Y * h * .8; c = mul(m.r.choice([(.26, .50, .16), (.34, .58, .20), (.20, .42, .14)]), m.r.uniform(.85, 1.15))
            for q in (-.9, 0, .9):
                u = V((math.cos(t + q), 0, math.sin(t + q))); s = V((-u.z, 0, u.x)); l = .115 * (1 if q else 1.15); w = l * .42; A, B, T = p, p + u * l * .5 + Y * .012, p + u * l - Y * .03; m.part += 1
                for e in (1, -1):
                    for g in (-1, 1): m.face([A, B + s * w * g + Y * .016, T, B - Y * .004], [(.95, .1), (.96, .1), (.96, .12), (.95, .12)], [mul(c, .7), mul(c, 1.1), mul(c, 1), mul(c, .82)], (Y + s * g * -.3) * e)
        m.pole([((px, .22, pz), .014), ((px + .01, .45, pz), .009), ((px, .60, pz + .01), .004)], 5, (.35, .42, .18), PLAIN)
        for j in range(5): a = j * 1.31 + px * 3; p = V((px + math.cos(a) * .20, .47 + (j % 3) * .055, pz + math.sin(a) * .20)); b.lump(p, (.068, .078, .068), 2, 2, (.86, .12, .16), shade=lambda q: .72 + .4 * (q.y - p.y + .04) / .08); b.lump(p + Y * .038, (.05, .012, .05), 2, 1, (.30, .52, .18))
    m.obj('garden', reach=.25, ao=.75); b.obj('gardenBerries', ao=.2, reach=.1)

# ---------- campfire ----------
def campfire():
    s = Model(33); n = 10
    for i in range(n): a = i / n * TAU + s.r.uniform(-.09, .09); q = s.r.uniform(.30, .40); s.lump((math.cos(a) * .60, .075, math.sin(a) * .60), (q * .86, q * .72, q * 1.02), 3, 5, STONE, bumpy=.30, turn=-a, shade=lambda p: max(.42, min(1, (math.hypot(p.x, p.z) - .40) * 5 + .45)))   # black with soot inside
    s.obj('campfireStone', reach=.3)
    m = Model(34)
    def ash(a, b): r, t = a * .56, b * TAU; x, z = math.cos(t) * r, math.sin(t) * r; return V((x, .035 + .05 * (1 - a) ** .7 + .022 * noise.noise(V((x * 9, z * 9, 2))) * (1 - a * .6) - .03 * a ** 4, z))
    m.sheet(ash, 8, 22, lambda i, j: (PLAIN[0] + .07 * tri(i / 4), j * .06), (.42, .40, .38), both=False, shade=lambda a, b: .5 + .55 * max(0, noise.noise(V((math.cos(b * TAU) * a * 5, math.sin(b * TAU) * a * 5, 8))) + .35))
    for i in range(16): a, r, q = m.r.uniform(0, TAU), m.r.uniform(.05, .45), m.r.uniform(.04, .09); m.lump((math.cos(a) * r, .075 - r * .05, math.sin(a) * r), (q * 1.6, q * .7, q * .8), 3.5, 2, (.10, .09, .085), bumpy=.3, turn=a)
    m.obj('campfire', ao=.6, reach=.2)
    l = Model(35)
    def log(p, q, r, burnt):   # burnt: how far the fire has eaten it, from its upper end
        p, q = V(p), V(q); w = l.r.uniform(.9, 1.1); ts = (0, .12, .3, .5, .7, .86, 1); l.pole([(p.lerp(q, t), r * w * (1 - .22 * t)) for t in ts], 8, (.52, .39, .28), rough=.10, shades=[1.25, 1, .95, .9 - burnt * .4, .62 - burnt * .4, .22, .16])
    for i in range(6): a = i / 6 * TAU + .3 + l.r.uniform(-.15, .15); e = l.r.uniform(-.07, .07); log((math.cos(a) * .44, .075, math.sin(a) * .44), (math.cos(a + 2.6) * .07, .40 + l.r.uniform(-.04, .07), math.sin(a + 2.6) * .07), .056, .2 + e)
    log((-.36, .085, .12), (.34, .10, -.05), .058, .4); log((.10, .10, .38), (-.08, .13, -.34), .052, .5); l.obj('campfireLogs', reach=.3)
    g = Model(36)
    for i in range(34): a, r, q = g.r.uniform(0, TAU), .36 * g.r.random() ** .6, g.r.uniform(.045, .10); g.lump((math.cos(a) * r, .085 + .05 * (1 - r / .36) + g.r.uniform(-.01, .015), math.sin(a) * r), (q * 1.3, q * .7, q), 3, 2, mul(g.r.choice([(1, .40, .08), (1, .58, .18), (.80, .18, .04), (.26, .07, .04)]), g.r.uniform(.8, 1)), bumpy=.4, turn=a)
    g.obj('campfireGlow', ao=.3, reach=.12)

for f in (wall, door, floor, roof, shelter, bench, chest, bed, spikes, torchpost, flag, furnace, collector, garden, campfire): f()
for o in made: print('MODEL', o.name, len(o.data.vertices), 'verts', len(o.data.polygons), 'triangles', [round(x, 2) for x in o.dimensions])
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_texcoords=True, export_yup=True, export_animations=False, use_visible=False)
print('WROTE', OUT, os.path.getsize(OUT))
