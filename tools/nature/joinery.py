# Boards, poles, stones, cloth and thatch, and the darkness in their corners: shared by models4.py (the
# buildings) and models5.py (the landmarks).
# Everything is in the game's directions (y up, +z the front) and turned for Blender at the end.
# One picture covers it all (textures3.mjs): boards, thatch, cloth, plain.
import bpy, math, random
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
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
