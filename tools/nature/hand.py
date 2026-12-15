# The player's hand and sleeve (REALISM-PLAN.md, "The hand"), built in Blender.
#
#   downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P tools/nature/hand.py
#
# Writes assets/nature/game/hand.glb with three parts, and their two pictures:
#   handGrip    a fist round a tool's handle          hand.webp    colours
#   handOpen    a relaxed, half open hand             handN.webp   which way the skin faces (its fine
#   handSleeve  from the wrist back to the elbow                   shape), in the model's own directions
# Needs nothing from downloads/ but Blender: all of it is worked out here.
#
# A hand is a list of finger joints. solid() turns them into one smooth shape: how far any point is
# from the skin (a "signed distance"). The model, the fine detail and the shade in the folds all come
# from it. Lengths are metres, a real hand's times S, so it reads well on the screen.
# Axes are Blender's: x right, y away from the player, z up along a tool's handle, which goes through
# x = y = 0. The game's are (x, z, -y).
import bpy, math, os
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); GAME = os.path.join(ROOT, 'assets', 'nature', 'game')
S = 1.15; HANDLE = .0215; TEX = 1024
WRIST = np.array((.040, -.066, -.048))   # the sleeve turns about this point (src/player/viewmodel.js)
bpy.ops.wm.read_factory_settings(use_empty=True)
V = lambda *a: np.array(a, float)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

# ---------- shapes ----------
def caps(P, a, b, ra, rb):
    d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
def join(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def joinall(ds, k):
    d = ds[0]
    for e in ds[1:]: d = join(d, e, k)
    return d
def noise(P, f, seed=0):
    """smooth 3D noise, -1 to 1"""
    Q = P * f + seed * 17.3; i = np.floor(Q).astype(np.int64); t = Q - i; t = t * t * (3 - 2 * t); out = 0
    for c in range(8):
        o = np.array((c & 1, c >> 1 & 1, c >> 2 & 1)); n = i + o; h = np.sin(n @ np.array((127.1, 311.7, 74.7)) + seed) * 43758.5453; h = h - np.floor(h)
        out = out + h * np.prod(np.where(o, t, 1 - t), axis=1)
    return out * 2 - 1
bump = lambda x, w: np.exp(-(x / w) ** 2)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---------- the two poses ----------
# finger: joints (knuckle, two bends, tip), how thick at each, and the side its nail is on, bone by bone
R4 = [np.array(r) * S for r in ((.0092, .0086, .0077, .0068), (.0094, .0088, .0079, .0070), (.0089, .0083, .0074, .0066), (.0080, .0072, .0065, .0058))]
RT = np.array((.0125, .0108, .0105, .0086)) * S
def frame(f, a): f = unit(f); a = unit(a - f * (a @ f)); return f, a, np.cross(f, a)   # forward, towards the thumb, back of the hand

def grip():
    at = lambda deg, r, z: V(math.cos(math.radians(deg)) * r, math.sin(math.radians(deg)) * r, z)
    F = []
    for i, z in enumerate((.0365, .0130, -.0105, -.0315)):
        r = HANDLE + R4[i][1]; w = (1, 1.02, 1, .90)[i]
        p = [V(.0490 - .001 * i, .0215 + .003 * i, z), at(73, r + .0075, z + .001), at(133, r + .0025, z - .001), at(100 + 98 * w, r - .0015, z - .003)]
        F.append((p, R4[i], [unit(unit((p[j] + p[j + 1]) * V(1, 1, 0)) - 0) for j in range(3)]))
    t = [V(.030, -.054, -.016), V(.0150, -.0430, .0235), V(-.0130, -.0345, .0350), V(-.0345, -.0150, .0345)]
    T = (t, RT, [unit(V(.1, -.8, .6)), unit(V(-.25, -.85, .50)), unit(V(-.62, -.66, .42))])
    mid = (F[1][0][0] + F[2][0][0]) / 2; f, a, n = frame(mid - WRIST, V(0, -.25, 1))
    return dict(F=F, T=T, f=f, a=a, n=n, arm=unit(V(-.06, .78, .62)), handle=True)

def relaxed():
    f, a, n = frame(V(-.20, .84, .50), V(-.88, -.36, .10)); W = WRIST; F = []
    at = lambda x, y, z: W + (f * x + a * y + n * z) * S * .001
    for i, (base, l, bend, sp) in enumerate((((86, 25, 3), (43, 26, 19), (24, 34, 22), 5), ((90, 4, 5), (47, 30, 20), (30, 38, 24), 1), ((85, -16, 3), (43, 28, 20), (37, 40, 26), -4), ((76, -33, -1), (34, 21, 18), (43, 40, 26), -11))):
        p = [at(*base)]; D = []; ang = 0; s = math.radians(sp); g = f * math.cos(s) + a * math.sin(s)
        for q in range(3): ang += math.radians(bend[q]); p.append(p[-1] + (g * math.cos(ang) - n * math.sin(ang)) * l[q] * S * .001); D.append(g * math.sin(ang) + n * math.cos(ang))
        F.append((p, R4[i], D))
    t = [at(16, 20, -7), at(48, 43, -17), at(77, 52, -26), at(97, 50, -36)]
    T = (t, RT, [unit(a * .75 + n * .65)] * 3)
    return dict(F=F, T=T, f=f, a=a, n=n, arm=unit(V(.06, .72, .69)), handle=False)

def solid(P, H):
    W, f, a, n = WRIST, H['f'], H['a'], H['n']; k = S * .001; F = H['F']; T = H['T']; at = lambda x, y, z: W + (f * x + a * y + n * z) * k
    parts = []; palm = []
    for i, (p, r, D) in enumerate(F):
        c = at(8, 15 - 9.5 * i, 1); m = p[0] - n * 1.5 * k
        palm += [caps(P, c, m, .0125 * S, .0112 * S), caps(P, at(14, 12 - 8 * i, -9), m - n * 5 * k - f * 8 * k, .0105 * S, .0085 * S)]
    palm += [caps(P, at(14, -19, -9), F[3][0][0] - f * 16 * k - n * 8 * k, .0125 * S, .0105 * S)]                                     # the heel, below the little finger
    ball = [caps(P, at(10, 12, -7), T[0][0], .013 * S, .0135 * S), caps(P, T[0][0], T[0][1], .0145 * S, .0118 * S)]                  # the ball of the thumb
    web = caps(P, T[0][0] * .45 + T[0][1] * .55, F[0][0][0] * .75 + at(40, 14, -4) * .25, .0075 * S, .0080 * S)
    B = H['arm']; s = unit(np.cross(B, np.cross(a, B))); arm = [caps(P, W + f * 4 * k + s * y * k, W - B * .036 + s * y * .55 * k, .0160 * S, .0125 * S) for y in (-10.5, 0, 10.5)]
    body = join(joinall(palm, .010 * S), joinall(arm, .012), .024); body = join(body, joinall(ball, .010), .016); body = join(body, web, .016)
    for i, (p, r, D) in enumerate(F):                                                                                              # sinews and knuckles
        body = join(body, caps(P, at(22, 9 - 6 * i, 12), p[0] + n * 5.2 * k, .0022 * S, .0030 * S), .010)
        body = join(body, np.linalg.norm(P - (p[0] + n * 2.6 * k - f * 1 * k), axis=1) - .0098 * S * (1 if i < 3 else .88), .007)
    def digit(p, r, D, first):
        d = [caps(P, p[q], p[q + 1], r[q], r[q + 1]) for q in range(first, 3)]
        for q in (1, 2):
            if q > first or first == 0: d.append(np.linalg.norm(P - (p[q] + unit(D[q - 1] + D[min(q, 2)]) * .0009 * S), axis=1) - r[q] * 1.045)
        d.append(np.linalg.norm(P - (p[2] * .35 + p[3] * .65 - D[2] * .0012), axis=1) - r[3] * 1.10)                                  # the soft pad of the tip
        return joinall(d, .0042)
    fingers = [join(digit(p, r, D, 0), body, .0085) for p, r, D in F]; thumb = join(digit(T[0], T[1], T[2], 1), body, .012)
    return joinall(fingers + [thumb], .0011)

def detail(P, H):
    """what the skin has on top of the smooth shape: how far out it is (m), and what colours need to know"""
    out = np.zeros(len(P)); nail = np.zeros(len(P)); white = np.zeros(len(P)); moon = np.zeros(len(P)); fold = np.zeros(len(P)); red = np.zeros(len(P)); hard = np.full(len(P), 9.)
    for which, (p, r, D) in enumerate(H['F'] + [H['T']]):
        near = np.min([caps(P, p[q], p[q + 1], r[q], r[q + 1]) for q in range(1 if which == 4 else 0, 3)], axis=0); own = (near <= hard + 1e-9).astype(float); hard = np.minimum(hard, near)
        for m in (nail, white, moon, fold, red, out): m *= 1 - own * step(.004, .001, near)   # the nearest finger decides
        own = own * step(.005, .0015, near)
        # the bends: fine folds across the back, one or two deep ones across the front
        for q in ((1, 2) if which < 4 else (2,)):
            u = unit(p[q + 1] - p[q - 1]); d = unit(D[q - 1] + D[min(q, 2)]); d = unit(d - u * (d @ u)); w = np.cross(u, d); X = P - p[q]
            x, y, z = X @ u, X @ w, X @ d; back = step(.15, .75, z / r[q]) * step(1.15, .6, np.abs(y) / r[q])
            for j, (o, deep) in enumerate(((-.0036, .5), (-.0019, .85), (0, 1), (.0021, .8), (.0039, .45))):
                wav = .0006 * np.sin(y / r[q] * 5 + j * 1.9 + which) + y * y / r[q] * .10 * (1 if o > 0 else -1 if o < 0 else 0); g = bump(x - o * S - wav, .00052 * S) * back * deep * own * (.8 if q == 1 else .5); fold += g; out -= .00042 * g
            red += own * back * bump(x, .0065 * S) * (1 if q == 1 else .6)
            front = step(.1, -.5, z / r[q])
            for o in ((-.0011, .0011) if q == 1 else (0,)): g = bump(x - o * S, .0006 * S) * front * own; fold += g; out -= .0006 * g
        # the nail
        u = unit(p[3] - p[2]); d = unit(D[2] - u * (D[2] @ u)); w = np.cross(u, d); X = P - p[3]; x, y, z = X @ u, X @ w, X @ d; R = r[3]; L = R * 1.55; hw = R * .74
        mid = x - R * .18; e = ((np.abs(mid) / (L / 2)) ** 3.2 + (np.abs(y) / hw) ** 3.2) ** (1 / 3.2); top = own * step(.0, .25, z / R); N = step(1.03, .96, e) * top
        nail += N; out += N * .00022 - .00050 * bump(e - 1.06, .06) * top * step(L * .48, L * .30, mid); fold += .55 * bump(e - 1.06, .05) * top * step(L * .48, L * .30, mid)
        white += N * step(L * .36, L * .42, mid); moon += N * step(1.0, .7, np.hypot((mid + L * .5) / (L * .20), y / (hw * .62))); red += own * step(R * -.2, R * .9, x) * .45 * (1 - N)
    kn = np.zeros(len(P))
    for i, (p, r, D) in enumerate(H['F']): kn += bump(np.linalg.norm(P - p[0] - H['n'] * .008 * S, axis=1), .011 * S)
    red += kn * .8
    X = P - WRIST; ar = H['arm']; x = X @ ar; inner = step(0, -.012, X @ H['n'])
    for o in (.004, .0105): g = bump(x - o - .0012 * np.sin((X @ H['a']) * 120), .0008) * inner; fold += g * .7; out -= .0004 * g    # across the wrist
    pore = noise(P, 780, 1) * .6 + noise(P, 1500, 2) * .4; lines = np.abs(noise(P * V(1, 1, 1), 420, 3)); smooth = 1 - np.clip(nail, 0, 1)
    out += smooth * (pore * .000045 - .00008 * bump(lines, .10)) + noise(P, 130, 5) * .00010 * smooth
    out += np.clip(nail, 0, 1) * 0
    return out, dict(nail=np.clip(nail, 0, 1), white=np.clip(white, 0, 1), moon=np.clip(moon, 0, 1), fold=np.clip(fold, 0, 1.3), red=np.clip(red, 0, 1.2), pore=pore)

def slope(fn, P, h):
    g = np.stack([fn(P + o) - fn(P - o) for o in np.eye(3) * h], axis=1); return unit(g)

# ---------- shape -> model ----------
def skin_mesh(fn, lo, hi, h):
    """"surface nets": one point in each little box the surface goes through, joined up"""
    n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    D = np.concatenate([fn(G[i:i + 200000]) for i in range(0, len(G), 200000)]).reshape(n); pts = np.zeros((*(n - 1), 3)); cnt = np.zeros(n - 1)
    C = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; at = lambda c: D[c[0]:n[0] - 1 + c[0], c[1]:n[1] - 1 + c[1], c[2]:n[2] - 1 + c[2]]
    for c in C:
        for x in range(3):
            if c[x]: continue
            e = list(c); e[x] = 1; a, b = at(c), at(e); hit = (a < 0) != (b < 0); t = np.where(hit, a / np.where(hit, a - b, 1), 0); q = np.zeros((*a.shape, 3)) + np.array(c); q[..., x] += t; pts += q * hit[..., None]; cnt += hit
    use = cnt > 0; ident = -np.ones(n - 1, int); ident[use] = np.arange(use.sum()); I = np.stack(np.nonzero(use), 1); P = lo + (I + pts[use] / cnt[use][:, None]) * h; quads = []
    for x in range(3):
        y, z = (x + 1) % 3, (x + 2) % 3; a = D; b = np.roll(D, -1, x); hit = (a < 0) != (b < 0); sl = [slice(None)] * 3; sl[x] = n[x] - 1; hit[tuple(sl)] = False
        for q in (y, z): sl = [slice(None)] * 3; sl[q] = 0; hit[tuple(sl)] = False; sl[q] = n[q] - 1; hit[tuple(sl)] = False
        E = np.stack(np.nonzero(hit), 1); inside = a[hit] < 0; off = lambda dy, dz: ident[tuple((E - np.eye(3, dtype=int)[y] * dy - np.eye(3, dtype=int)[z] * dz).T)]
        Q = np.stack([off(1, 1), off(0, 1), off(0, 0), off(1, 0)], 1); Q[~inside] = Q[~inside][:, ::-1]; quads.append(Q)
    return P, np.concatenate(quads)

def hand(name, H, box, tris):
    fn = lambda P: solid(P, H); pts = np.array([q for p, r, D in H['F'] + [H['T']] for q in p] + [WRIST - H['arm'] * .040]); lo, hi = pts.min(0) - .03, pts.max(0) + .03
    P, Q = skin_mesh(fn, lo, hi, .0019)
    me = bpy.data.meshes.new(name); me.from_pydata(P.tolist(), [], Q.tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / (len(Q) * 2); m2 = o.modifiers.new('t', 'TRIANGULATE')
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me
    co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    for _ in range(3): co -= fn(co)[:, None] * slope(fn, co, .0006)
    me.vertices.foreach_set('co', co.ravel()); me.update()
    for p in me.polygons: p.use_smooth = True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.012); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    uv = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2) * (box[2], box[3]) + (box[0], box[1]); me.uv_layers[0].data.foreach_set('uv', uv.ravel())
    ix = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', ix); tri_v = ix.reshape(-1, 3); tri_uv = uv.reshape(-1, 3, 2) * TEX
    # every pixel of the picture: where it is on the skin
    where = np.zeros((TEX, TEX, 3)); got = np.zeros((TEX, TEX), bool)
    for T, C in zip(tri_v, tri_uv):
        a, b, c = C; x0, y0 = np.floor(C.min(0) - .5).astype(int).clip(0); x1, y1 = np.ceil(C.max(0) + .5).astype(int).clip(max=TEX); X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
        k = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(k) < 1e-9: continue
        u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / k; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / k; w = 1 - u - v; inn = (u > -.02) & (v > -.02) & (w > -.02)
        yy, xx = Y[inn].astype(int), X[inn].astype(int); where[yy, xx] = u[inn][:, None] * co[T[0]] + v[inn][:, None] * co[T[1]] + w[inn][:, None] * co[T[2]]; got[yy, xx] = True
    P = where[got]; col = np.zeros((len(P), 3)); nor = np.zeros((len(P), 3))
    for i in range(0, len(P), 60000):
        q = P[i:i + 60000].copy()
        for _ in range(3): q -= fn(q)[:, None] * slope(fn, q, .0006)
        base = slope(fn, q, .0007); fine = lambda p: detail(p, H)[0]; g = np.stack([(fine(q + o) - fine(q - o)) / .0005 for o in np.eye(3) * .00025], 1); g -= base * np.sum(g * base, 1)[:, None]
        nn = unit(base - g * 1.0); D = detail(q, H)[1]
        around = (lambda p: np.minimum(fn(p), caps(p, V(0, 0, -.3), V(0, 0, .3), HANDLE, HANDLE))) if H['handle'] else fn
        ao = 1 - np.clip(sum((s - around(q + base * s)) / s * w for s, w in ((.0025, .30), (.006, .26), (.012, .22), (.024, .16))), 0, .85)
        c = np.array((.850, .600, .462)) * (1 + .035 * noise(q, 95, 7) + .03 * noise(q, 260, 8) + .022 * D['pore'])[:, None]
        c = c * (1 - D['red'][:, None] * np.array((.005, .115, .115))); c = c * (1 - D['fold'][:, None] * np.array((.17, .30, .32)))
        palm = step(.2, -.6, base @ H['n'])[:, None]; c = c * (1 + palm * np.array((.03, -.005, .01)))
        N = D['nail'][:, None]; c = c * (1 - N) + N * np.array((.880, .655, .575)); c = c * (1 - D['moon'][:, None] * .5) + D['moon'][:, None] * .5 * np.array((.93, .80, .74)); c = c * (1 - D['white'][:, None] * .75) + D['white'][:, None] * .75 * np.array((.93, .87, .80))
        col[i:i + len(q)] = c * np.stack([ao ** .72, ao ** 1.0, ao ** 1.08], 1); nor[i:i + len(q)] = nn
    put(got, col, nor); return o

# ---------- the sleeve: a tube along -y, from just behind the wrist, which is at y = 0 ----------
OPEN = .012   # the sleeve starts this far behind the wrist
def sleeve(box):
    def shape(t, s):   # t round it, s along it (m)
        cuff = step(.052, .046, s); r = .0375 * S + .0125 * step(.044, .085, s) + .030 * step(.05, .55, s)
        soft = 1 - cuff; a = t * math.tau
        fold = (.0042 * np.sin(s * 105 + 1.6 * np.sin(a + .6) + .9 * np.sin(2 * a)) * np.exp(-((s - .10) / .07) ** 2) + .0030 * np.sin(s * 48 + 2.2 * np.sin(a - .8)) * step(.12, .2, s) * np.exp(-((s - .30) / .22) ** 2) + .0016 * np.sin(3 * a + s * 22) - .0012 * np.abs(np.sin(s * 62 + 1.3 * np.sin(a * 2 + 1) + a)) ** .6 * np.exp(-((s - .14) / .10) ** 2) - .0014 * np.abs(np.sin(s * 150 + 2 * np.sin(a * 3))) ** .5 * np.exp(-((s - .09) / .05) ** 2)) * soft
        rib = .00075 * np.sin(a * 46) * cuff * step(.0, .006, s); hem = .0011 * bump(s - .0505, .0030) - .0012 * bump(s - .0545, .0018); edge = -.0030 * bump(s, .0032)
        weave = .00013 * (np.sin(a * 190) * np.sin(s * 3300)) * soft
        r = r + fold + rib + hem + edge + weave; return np.stack([np.cos(a) * r * 1.08, -s - OPEN, np.sin(a) * r * .96], -1), fold, rib, weave, cuff
    s_at = np.concatenate([[0, .004], np.linspace(.012, .046, 4), np.linspace(.052, .20, 13), np.linspace(.22, .42, 9), [.50, .62, .78]]); nt = 40; v = []; uv = []; f = []
    L = lambda s: (np.asarray(s) / .78) ** .62   # more of the picture for the end you see
    rings = [(0, .55, 0.0)] + [(s, 1, L(s)) for s in s_at]
    for s, k, vv in rings:
        for i in range(nt + 1): p = shape(np.array([i / nt]), np.array([s]))[0][0]; v.append((p[0] * k, p[1] if k == 1 else -.012 - OPEN, p[2] * k)); uv.append((box[0] + (.004 + .992 * i / nt) * box[2], box[1] + (.012 + .976 * vv) * box[3]))
    m = nt + 1
    for j in range(len(rings) - 1):
        for i in range(nt): f.append((j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i))
    me = bpy.data.meshes.new('handSleeve'); me.from_pydata(v, [], f); o = bpy.data.objects.new('handSleeve', me); bpy.context.scene.collection.objects.link(o); L0 = me.uv_layers.new(name='UVMap')
    for l in me.loops: L0.data[l.index].uv = uv[l.vertex_index]
    for p in me.polygons: p.use_smooth = True
    # its part of the picture
    x0, y0, w, h = (int(round(q * TEX)) for q in box); X, Y = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); t = ((X - .004) / .992).ravel(); vv = np.clip((Y - .012) / .976, 0, 1).ravel(); s = vv ** (1 / .62) * .78
    e = 2e-4; p, fold, rib, weave, cuff = shape(t, s); du = shape(t + e, s)[0] - shape(t - e, s)[0]; ds = shape(t, s + e)[0] - shape(t, np.maximum(s - e, 0))[0]; nn = unit(np.cross(ds, du)); nn *= np.sign(np.sum(nn * p * V(1, 0, 1), 1))[:, None]
    k = (1 + fold * 55 + rib * 260 * cuff + weave * 700) * (1 - .30 * bump(s - .0545, .004)) * (1 - .5 * step(.004, .0, s)) * (1 + .05 * noise(p, 60, 4) + .04 * noise(p, 420, 5)); k = np.clip(k, .25, 1.3)
    c = np.where(cuff[:, None] > .5, V(.40, .112, .090), V(.47, .138, .108)) * k[:, None]; got = np.zeros((TEX, TEX), bool); got[y0:y0 + h, x0:x0 + w] = True; put(got, c, nn); return o

# ---------- the pictures ----------
COL = np.zeros((TEX, TEX, 3)); NOR = np.zeros((TEX, TEX, 3)); DONE = np.zeros((TEX, TEX), bool)
def put(got, c, n): COL[got] = np.clip(c, 0, 1); NOR[got] = np.stack([n[:, 0], n[:, 2], -n[:, 1]], 1) * .5 + .5; DONE[got] = True   # (the game's axes)
def spread(times):   # over the edges of each piece, so no seam shows
    for _ in range(times):
        near = np.zeros((TEX, TEX)); c = np.zeros((TEX, TEX, 3)); n = np.zeros((TEX, TEX, 3))
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): q = np.roll(DONE, (dy, dx), (0, 1)); near += q; c += np.roll(COL, (dy, dx), (0, 1)) * q[..., None]; n += np.roll(NOR, (dy, dx), (0, 1)) * q[..., None]
        new = ~DONE & (near > 0); COL[new] = (c / np.maximum(near, 1)[..., None])[new]; NOR[new] = (n / np.maximum(near, 1)[..., None])[new]; DONE[new] = True
def save(A, name, q):
    im = bpy.data.images.new(name, TEX, TEX, alpha=False); im.colorspace_settings.name = 'Non-Color'; px = np.ones((TEX, TEX, 4), np.float32); px[..., :3] = A; im.pixels.foreach_set(px.ravel()); path = os.path.join(GAME, name)
    im.filepath_raw = path; im.file_format = 'WEBP'; im.save(filepath=path, quality=q); print('WROTE', path, os.path.getsize(path))

objs = [hand('handGrip', grip(), (0, .5, .5, .5), 3000), hand('handOpen', relaxed(), (.5, .5, .5, .5), 3000), sleeve((0, 0, 1, .5))]
for o in objs: print('MODEL', o.name, len(o.data.vertices), 'verts', sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles', [round(x, 3) for x in o.dimensions])
spread(8); save(COL, 'hand.webp', 90); save(NOR, 'handN.webp', 92)
OUT = os.path.join(GAME, 'hand.glb')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_materials='NONE', export_normals=True, export_texcoords=True, export_yup=True, export_animations=False, export_vertex_color='NONE')
print('WROTE', OUT, os.path.getsize(OUT))
for name, p in (('grip', grip()), ('open', relaxed())): print('MODEL', name, 'arm, in the game\'s axes:', [round(float(x), 3) for x in (p['arm'][0], p['arm'][2], -p['arm'][1])])
