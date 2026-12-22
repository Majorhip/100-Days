# The player's arm, from the fingertips to the shoulder, built in Blender. Run by make.sh, which packs what this writes.
#
# One right arm, stretched out with the palm down; the game mirrors it for the left. Unlike game 1's hand (tools/nature/hand.py,
# where the way of making skin comes from) it is one piece with a skeleton, so the elbow bends and every finger closes.
# Writes, in the folder given:  arm.json (points, faces, bones, weights), arm.webp (colours), armN.webp (fine shape).
#
# The arm is a list of joints and muscles. body() turns them into one smooth shape: how far any point is from the skin.
# Metres. Blender's axes here: x right, y away from the player, z up. The wrist is at 0. The game's are (x, z, -y).
import bpy, math, os, sys, json
import numpy as np, time
from concurrent.futures import ThreadPoolExecutor
T0 = time.time(); POOL = ThreadPoolExecutor(max(2, (os.cpu_count() or 4) - 2))
def spread_out(fn, P, size=12000): return np.concatenate(list(POOL.map(fn, [P[i:i + size] for i in range(0, len(P), size)])))   # numpy lets several threads work at once
def tell(what): print('MODEL', what, round(time.time() - T0, 1), 's', flush=True)
OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1]); os.makedirs(OUT, exist_ok=True)
S = 1.06; TEX = 512 if '--fast' in sys.argv else 1024; FORE = .262; UPPER = .300; CUT = -.050   # hand size; forearm and upper arm; behind CUT the picture is wrapped round the arm
bpy.ops.wm.read_factory_settings(use_empty=True)
V = lambda *a: np.array(a, float)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

# ---------- shapes ----------
def caps(P, a, b, ra, rb):
    d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
def ball(P, c, r): return np.linalg.norm(P - c, axis=1) - r
def join(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def joinall(ds, k):
    d = ds[0]
    for e in ds[1:]: d = join(d, e, k)
    return d
def noise(P, f, seed=0):
    Q = P * f + seed * 17.3; i = np.floor(Q).astype(np.int64); t = Q - i; t = t * t * (3 - 2 * t); out = 0
    for c in range(8):
        o = np.array((c & 1, c >> 1 & 1, c >> 2 & 1)); n = i + o; h = np.sin(n @ np.array((127.1, 311.7, 74.7)) + seed) * 43758.5453; h = h - np.floor(h)
        out = out + h * np.prod(np.where(o, t, 1 - t), axis=1)
    return out * 2 - 1
bump = lambda x, w: np.exp(-(x / w) ** 2)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---------- the joints ----------
k = S * .001; at = lambda x, y, z: V(-y, x, z) * k   # millimetres: towards the fingers, towards the thumb, towards the back of the hand
f, a, n = V(0, 1, 0), V(-1, 0, 0), V(0, 0, 1)
R4 = [np.array(r) * S * .95 for r in ((.0094, .0086, .0079, .0069), (.0096, .0088, .0081, .0071), (.0091, .0083, .0076, .0067), (.0082, .0073, .0067, .0059))]; RT = np.array((.0125, .0106, .0102, .0082)) * S * .97
def joints():
    F = []
    for i, (base, l, sp) in enumerate((((86, 25, 2), (44, 27, 20), 6), ((91, 4, 4), (48, 31, 21), 1.5), ((86, -16.5, 2), (44, 29, 21), -3.5), ((77, -35, -2), (35, 22, 19), -10))):
        p = [at(*base)]; D = []; ang = math.radians(3); s = math.radians(sp); g = f * math.cos(s) + a * math.sin(s)
        for q in range(3): p.append(p[-1] + (g * math.cos(ang) - n * math.sin(ang)) * l[q] * k); D.append(g * math.sin(ang) + n * math.cos(ang)); ang += math.radians(3)
        F.append((p, R4[i], D))
    t = [at(14, 19, -8), at(47, 43, -17), at(78, 60, -23), at(101, 71, -27)]
    return F, (t, RT, [unit(a * -.45 + f * .45 + n * .80 - unit(t[3] - t[1]) * (unit(t[3] - t[1]) @ (a * -.45 + f * .45 + n * .80)))] * 3)
F, T = joints(); ELBOW = V(0, -FORE, 0); SHOULDER = V(0, -FORE - UPPER, 0)

# the arm behind the hand, slice by slice: how far back, the middle (x, z), half as wide (x) and half as thick (z), all in mm
SLICES = np.array([(-58, 0, 0, 5, 3), (-40, 0, 0, 16, 8), (-20, 0, 0, 24, 14.5), (0, 0, 0, 26.0, 18.0), (25, 0, 0, 25.2, 18.6), (60, 0, 0, 27.0, 21.0), (100, -.5, .5, 31.0, 26.0), (145, -1.5, 1, 36.5, 31.5), (185, -2.5, 1.5, 39.5, 34.5), (220, -2.5, 1.5, 39.8, 34.8),
                   (262, 0, -1.5, 37.0, 33.5), (300, 0, 0, 35.0, 35.0), (350, 0, 2, 36.5, 39.5), (420, 0, 3, 39.5, 43.0), (500, 0, 2, 42.5, 45.0), (640, 0, 0, 45.0, 46.0)]) * .001
def limb(P):
    """the forearm, the elbow and the upper arm. The elbow bends up (z), so its point is underneath"""
    y = -P[:, 1]; Y = SLICES[:, 0]; H = np.diff(Y); i = np.clip(np.searchsorted(Y, y) - 1, 0, len(Y) - 2); t = np.clip((y - Y[i]) / H[i], 0, 1)[:, None]; A = SLICES[:, 1:]; M = np.gradient(A, Y, axis=0)
    c = (2 * t ** 3 - 3 * t ** 2 + 1) * A[i] + (t ** 3 - 2 * t ** 2 + t) * H[i][:, None] * M[i] + (-2 * t ** 3 + 3 * t ** 2) * A[i + 1] + (t ** 3 - t ** 2) * H[i][:, None] * M[i + 1]
    X, Z = P[:, 0] - c[:, 0], P[:, 2] - c[:, 1]; rx, rz = c[:, 2], c[:, 3]; g = np.sqrt((X / rx) ** 2 + (Z / rz) ** 2) + 1e-9; d = g * (g - 1) / np.maximum(np.sqrt((X / rx ** 2) ** 2 + (Z / rz ** 2) ** 2), 1e-6)
    d = np.where(y < -.055, np.maximum(d, -.055 - y), d)
    return join(d, ball(P, V(.003, -FORE + .001, -.0225), .0145), .016)                                                        # the point of the elbow
def body(P):
    out = np.zeros(len(P)); far = P[:, 1] < -.075; out[far] = limb(P[far]); Q = P[~far]
    if len(Q): out[~far] = hand(Q)
    return out
def hand(P):
    palm = []
    for i, (p, r, D) in enumerate(F):
        c = at(8, 15 - 9.5 * i, 1); m = p[0] - n * 1.5 * k
        palm += [caps(P, c, m, .0120 * S, .0106 * S), caps(P, at(14, 12 - 8 * i, -8), m - n * 4.5 * k - f * 8 * k, .0102 * S, .0082 * S)]
    palm += [caps(P, at(14, -19, -8), F[3][0][0] - f * 16 * k - n * 6 * k, .0120 * S, .0100 * S)]                              # the heel, below the little finger
    thumb0 = [caps(P, at(8, 12, -6), T[0][0], .012 * S, .0128 * S), caps(P, T[0][0], T[0][1], .0138 * S, .0114 * S)]           # the ball of the thumb
    web = caps(P, T[0][0] * .45 + T[0][1] * .55, F[0][0][0] * .75 + at(40, 14, -4) * .25, .0070 * S, .0072 * S)
    d = join(joinall(palm, .010 * S), limb(P), .020); d = join(d, ball(P, V(.0205, -.013, .0085), .0085), .012)                 # the knob on the little finger's side of the wrist
    d = join(d, joinall(thumb0, .010), .016); d = join(d, web, .015)
    for i, (p, r, D) in enumerate(F):                                                                                          # sinews and knuckles
        d = join(d, caps(P, at(24, 9 - 6 * i, 10), p[0] + n * 3.4 * k, .0018 * S, .0024 * S), .010); d = join(d, ball(P, p[0] + n * 1.2 * k - f * 1 * k, .0088 * S * (1 if i < 3 else .88)), .008)
    def digit(p, r, D, first):   # one smooth finger: no lumps at the joints, a little fuller between them, a soft pad at the tip
        q0 = caps(P, p[first], p[first + 1], r[first], r[first + 1])
        for q in range(first + 1, 3): q0 = np.minimum(q0, caps(P, p[q], p[q + 1], r[q], r[q + 1]))
        for q in range(first, 2): m = p[q] * .5 + p[q + 1] * .5 - D[q] * .0016 * S; q0 = join(q0, caps(P, m - (p[q + 1] - p[q]) * .16, m + (p[q + 1] - p[q]) * .16, (r[q] + r[q + 1]) * .485, (r[q] + r[q + 1]) * .485), .003)
        return join(q0, ball(P, p[2] * .36 + p[3] * .64 - D[2] * .0014, r[3] * 1.04), .003)
    fingers = [join(digit(p, r, D, 0), d, .0085) for p, r, D in F]; thumb = join(digit(T[0], T[1], T[2], 1), d, .012)
    return np.minimum.reduce(fingers + [thumb])

def detail(P):
    """what the skin has on top of the smooth shape: how far out it is (m), and what the colours need to know"""
    N0 = len(P); out = np.zeros(N0); nail, white, moon, fold, red = (np.zeros(N0) for _ in range(5)); hard = np.full(N0, 9.)
    for which, (p, r, D) in enumerate(F + [T]):
        near = np.min([caps(P, p[q], p[q + 1], r[q], r[q + 1]) for q in range(1 if which == 4 else 0, 3)], axis=0); own = (near <= hard + 1e-9).astype(float); hard = np.minimum(hard, near)
        for m in (nail, white, moon, fold, red, out): m *= 1 - own * step(.004, .001, near)
        own = own * step(.005, .0015, near)
        for q in ((1, 2) if which < 4 else (2,)):   # the bends: fine folds across the back, one or two deeper ones across the front
            u = unit(p[q + 1] - p[q - 1]); d = unit(D[q - 1] + D[min(q, 2)]); d = unit(d - u * (d @ u)); w = np.cross(u, d); X = P - p[q]
            x, y, z = X @ u, X @ w, X @ d; back = step(.15, .75, z / r[q]) * step(1.15, .6, np.abs(y) / r[q])
            for j, (o, deep) in enumerate(((-.0036, .5), (-.0019, .85), (0, 1), (.0021, .8), (.0039, .45))):
                wav = .0006 * np.sin(y / r[q] * 5 + j * 1.9 + which) + y * y / r[q] * .10 * (1 if o > 0 else -1 if o < 0 else 0); g = bump(x - o * S - wav, .00060 * S) * back * deep * own * (.6 if q == 1 else .4); fold += g; out -= .00036 * g
            red += own * back * bump(x, .0065 * S) * (.8 if q == 1 else .5); front = step(.1, -.5, z / r[q])
            for o in ((-.0011, .0011) if q == 1 else (0,)): g = bump(x - o * S, .0007 * S) * front * own * .8; fold += g; out -= .0005 * g
        u = unit(p[3] - p[2]); d = unit(D[2] - u * (D[2] @ u)); w = np.cross(u, d); X = P - p[3]; x, y, z = X @ u, X @ w, X @ d; R = r[3]; L = R * 1.55; hw = R * .74   # the nail
        mid = x - R * .18; e = ((np.abs(mid) / (L / 2)) ** 3.2 + (np.abs(y) / hw) ** 3.2) ** (1 / 3.2); top = own * step(.0, .25, z / R); N = step(1.03, .96, e) * top
        nail += N; out += N * .00022 - .00045 * bump(e - 1.06, .06) * top * step(L * .48, L * .30, mid); fold += .45 * bump(e - 1.06, .05) * top * step(L * .48, L * .30, mid)
        white += N * step(L * .38, L * .43, mid); moon += N * step(1.0, .7, np.hypot((mid + L * .5) / (L * .20), y / (hw * .62))); red += own * step(R * -.2, R * .9, x) * .40 * (1 - N)
    kn = np.zeros(N0)
    for p, r, D in F: kn += bump(np.linalg.norm(P - p[0] - n * .008 * S, axis=1), .011 * S)
    red += kn * .6; inner = step(0, -.010, P[:, 2])
    for o in (.004, .0105): g = bump(P[:, 1] + o + .0012 * np.sin(P[:, 0] * 120), .0009) * inner * .7; fold += g; out -= .0003 * g     # across the wrist
    for path in ((at(74, 26, 0), at(62, 6, 0), at(66, -30, 0)), (at(60, 27, 0), at(48, 2, 0), at(46, -26, 0)), (at(60, 26, 0), at(38, 8, 0), at(12, 4, 0))):   # the lines of the palm
        q = np.linspace(0, 1, 24)[:, None]; c = path[0] * (1 - q) ** 2 + 2 * path[1] * q * (1 - q) + path[2] * q ** 2; dd = np.min(np.hypot(P[:, None, 0] - c[None, :, 0], P[:, None, 1] - c[None, :, 1]), 1); g = bump(dd, .0011) * step(-.002, -.008, P[:, 2]) * step(.012, .02, hard + .012) * .8; fold += g; out -= .0004 * g
    y = P[:, 1] + FORE
    for o in (.002, .011): g = bump(y - o - 6 * P[:, 0] ** 2, .0012) * step(.012, .024, P[:, 2]) * .6; fold += g; out -= .0004 * g          # inside the elbow
    pore = noise(P, 780, 1) * .6 + noise(P, 1500, 2) * .4; lines = np.abs(noise(P, 420, 3)); smooth = 1 - np.clip(nail, 0, 1)
    vein = np.zeros(N0)                                                                                                       # faint veins on the back of the hand and down the arm
    for j, (x0, w0) in enumerate(((-.010, .006), (.006, .005), (.016, .004))): vein += bump(P[:, 0] - x0 - w0 * np.sin(P[:, 1] * (38 + 9 * j) + j * 2), .0022) * step(.006, .014, P[:, 2]) * step(.062, .040, P[:, 1]) * step(-.17, -.09, P[:, 1])
    out += smooth * (pore * .000040 - .00006 * bump(lines, .10)) + noise(P, 130, 5) * .00008 * smooth + vein * .00022
    c01 = lambda m, h=1: np.clip(m, 0, h); return out, dict(nail=c01(nail), white=c01(white), moon=c01(moon), fold=c01(fold, 1.3), red=c01(red, 1.2), pore=pore, vein=c01(vein))

TET = np.array(((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)), float)
def rise(fn, P, h): return sum(fn(P + t * h)[:, None] * t for t in TET) / (4 * h)   # which way, and how steeply, fn grows
def slope(fn, P, h): return spread_out(lambda q: unit(rise(fn, q, h)), P)

# ---------- shape -> net ----------
def skin_mesh(fn, lo, hi, h):
    """"surface nets": one point in each little box the surface goes through, joined up"""
    m = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(m[i]) * h for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    D = np.full(len(G), 1.); cg = G.reshape(*m, 3)[2::4, 2::4, 2::4]; cs = cg.shape[:3]; near = np.abs(spread_out(fn, cg.reshape(-1, 3)).reshape(cs)) < h * 6   # first every fourth, then only what is near the skin
    pick = lambda c, q: np.minimum(np.arange(m[c]) // 4, cs[c] - 1); mask = near[np.ix_(pick(0, 0), pick(1, 0), pick(2, 0))].ravel(); far = ~mask; D[far] = np.repeat(np.repeat(np.repeat(np.where(spread_out(fn, cg.reshape(-1, 3)).reshape(cs) < 0, -1., 1.), 4, 0), 4, 1), 4, 2)[np.ix_(*[np.minimum(np.arange(m[c]), cs[c] * 4 - 1) for c in range(3)])].ravel()[far]; D[mask] = spread_out(fn, G[mask]); D = D.reshape(m); pts = np.zeros((*(m - 1), 3)); cnt = np.zeros(m - 1)
    C = [(i, j, q) for i in (0, 1) for j in (0, 1) for q in (0, 1)]; cor = lambda c: D[c[0]:m[0] - 1 + c[0], c[1]:m[1] - 1 + c[1], c[2]:m[2] - 1 + c[2]]
    for c in C:
        for x in range(3):
            if c[x]: continue
            e = list(c); e[x] = 1; p, b = cor(c), cor(e); hit = (p < 0) != (b < 0); t = np.where(hit, p / np.where(hit, p - b, 1), 0); q = np.zeros((*p.shape, 3)) + np.array(c); q[..., x] += t; pts += q * hit[..., None]; cnt += hit
    use = cnt > 0; ident = -np.ones(m - 1, int); ident[use] = np.arange(use.sum()); I = np.stack(np.nonzero(use), 1); P = lo + (I + pts[use] / cnt[use][:, None]) * h; quads = []
    for x in range(3):
        y, z = (x + 1) % 3, (x + 2) % 3; p = D; b = np.roll(D, -1, x); hit = (p < 0) != (b < 0); sl = [slice(None)] * 3; sl[x] = m[x] - 1; hit[tuple(sl)] = False
        for q in (y, z): sl = [slice(None)] * 3; sl[q] = 0; hit[tuple(sl)] = False; sl[q] = m[q] - 1; hit[tuple(sl)] = False
        E = np.stack(np.nonzero(hit), 1); inside = p[hit] < 0; off = lambda dy, dz: ident[tuple((E - np.eye(3, dtype=int)[y] * dy - np.eye(3, dtype=int)[z] * dz).T)]
        Q = np.stack([off(1, 1), off(0, 1), off(0, 0), off(1, 0)], 1); Q[~inside] = Q[~inside][:, ::-1]; quads.append(Q)
    return P, np.concatenate(quads)

# ---------- the bones, and how much each moves a point ----------
BONES = [('Upper', None, SHOULDER), ('Fore', 'Upper', ELBOW), ('Fore2', 'Fore', ELBOW * .5), ('Fore3', 'Fore', ELBOW * .06), ('Hand', 'Fore', V(0, 0, 0))]
for i, name in enumerate(('Index', 'Middle', 'Ring', 'Little')): BONES += [(name + str(q + 1), 'Hand' if q == 0 else name + str(q), F[i][0][q]) for q in range(3)]
BONES += [('Thumb' + str(q + 1), 'Hand' if q == 0 else 'Thumb' + str(q), T[0][q]) for q in range(3)]; IX = {b[0]: i for i, b in enumerate(BONES)}
def weights(P):
    W = np.zeros((len(P), len(BONES))); y = P[:, 1]
    up = step(-FORE + .034, -FORE - .034, y); W[:, 0] = up; fore = 1 - up                                                       # the elbow
    h = step(-.020, .010, y); fore = fore * (1 - h); W[:, IX['Hand']] = h * (1 - up); t = np.clip((-y - .015) / (FORE - .045), 0, 1) * 2   # the wrist; and the twist, spread along the forearm
    a3 = np.clip(1 - t, 0, 1); a1 = np.clip(t - 1, 0, 1); W[:, IX['Fore3']] = fore * a3; W[:, IX['Fore']] = fore * a1; W[:, IX['Fore2']] = fore * (1 - a3 - a1)
    digits = F + [T]; names = ('Index', 'Middle', 'Ring', 'Little', 'Thumb'); d = np.stack([np.min([caps(P, p[q], p[q + 1], r[q], r[q + 1]) for q in range(3)], axis=0) for p, r, D in digits], 1)
    palmd = np.min([caps(P, at(8, 15 - 9.5 * i, -2), F[i][0][0] - n * 2 * k - f * 4 * k, .013 * S, .012 * S) for i in range(4)], axis=0); fd = np.exp(-(d[:, :4] - d[:, :4].min(1)[:, None]) / .0016); fd /= fd.sum(1)[:, None]
    for i, (p, r, D) in enumerate(digits):
        chain = []
        for q in range(3):   # how far past each joint
            u = unit((p[q + 1] - p[q]) + ((p[q] - p[q - 1]) if q else (p[q + 1] - p[q]))); w = r[q] * (.95 if q else 1.15); chain.append(step(-w, w, (P - p[q]) @ u))
        if i < 4: own = fd[:, i] * step(.012, .004, d[:, i]) * step(-.016 * S, .004, (P - p[0]) @ unit(p[1] - p[0]))
        else: own = 1 / (1 + np.exp(np.clip((d[:, 4] - palmd) / .0035, -40, 40))) * step(.014, .005, d[:, 4]); own = np.maximum(own * chain[0] ** .5, chain[1] * step(.010, .003, d[:, 4])); own *= 1 - fd[:, 0] * step(.004, 0, d[:, 0]) * step(-.004, .012, (P - F[0][0][0]) @ f)
        c1, c2, c3 = (chain if i < 4 else (np.ones(len(P)), chain[1], chain[2])); own = own * c1; w3 = own * c2 * c3; w2 = own * c2 * (1 - c3); w1 = own * (1 - c2)
        W *= (1 - own)[:, None]
        for q, w in enumerate((w1, w2, w3)): W[:, IX[names[i] + str(q + 1)]] += w
    W = np.clip(W, 0, None); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w[w < .01] = 0; return o, w / w.sum(1)[:, None]

# ---------- the arm's net, and where each bit is in the picture ----------
lo, hi = V(-.092, -FORE - UPPER * .92, -.062), V(.062, .205 * S + .01, .062); P, Q = skin_mesh(body, lo, hi, .0026)
tell('shape ' + str(len(Q))); me = bpy.data.meshes.new('arm'); me.from_pydata(P.tolist(), [], Q.tolist()); o = bpy.data.objects.new('arm', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .17; o.modifiers.new('t', 'TRIANGULATE')
me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me
co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
for _ in range(2): co -= spread_out(body, co)[:, None] * slope(body, co, .0006)
me.vertices.foreach_set('co', co.ravel()); me.update()
HANDBOX, ARMBOX, CLOTHBOX = (0, .42, 1, .58), (0, 0, 1, .28), (0, .29, 1, .12)
ix = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', ix); tri = ix.reshape(-1, 3); front = co[tri][:, :, 1].mean(1) > CUT
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT'); me.polygons.foreach_set('select', front); me.update()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=.010); bpy.ops.object.mode_set(mode='OBJECT')
uv = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2)
q = uv[front]; q = (q - q.reshape(-1, 2).min(0)) / np.ptp(q.reshape(-1, 2), axis=0); uv[front] = q * (HANDBOX[2] - .01, HANDBOX[3] - .01) + (HANDBOX[0] + .005, HANDBOX[1] + .005)
c = co[tri[~front]]
def armuv(c):
    ang = (np.arctan2(c[..., 0], -c[..., 2]) / math.tau + .5); ang = (ang + .5) % 1; far = ang.max(1) - ang.min(1) > .5; ang[far] = np.where(ang[far] < .5, ang[far] + 1, ang[far]); return np.stack([ARMBOX[0] + .004 + (CUT + .012 - c[..., 1]) / (UPPER + FORE + .02) * .992, ARMBOX[1] + (.02 + .90 * ang) * ARMBOX[3]], -1)
uv[~front] = armuv(c)
base_v = slope(body, co, .0009)

# ---------- the pictures ----------
COL = np.zeros((TEX, TEX, 3)); NOR = np.zeros((TEX, TEX, 3)); DONE = np.zeros((TEX, TEX), bool)
def raster(co, no, tri, uv):
    """every pixel: where it is on the skin, the way the net faces there, and which ways the picture runs"""
    W, Nn, Tu, Tv = (np.zeros((TEX, TEX, 3)) for _ in range(4)); got = np.zeros((TEX, TEX), bool)
    for t, C in zip(tri, uv * TEX):
        p, b, c = C; x0, y0 = np.floor(C.min(0) - .5).astype(int).clip(0, TEX - 1); x1, y1 = np.ceil(C.max(0) + .5).astype(int).clip(1, TEX); X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); K = (b[1] - c[1]) * (p[0] - c[0]) + (c[0] - b[0]) * (p[1] - c[1])
        if abs(K) < 1e-9: continue
        u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / K; v = ((c[1] - p[1]) * (X - c[0]) + (p[0] - c[0]) * (Y - c[1])) / K; w = 1 - u - v; inn = (u > -.02) & (v > -.02) & (w > -.02); yy, xx = Y[inn].astype(int), X[inn].astype(int)
        L = np.stack([u[inn], v[inn], w[inn]], 1); W[yy, xx] = L @ co[t]; Nn[yy, xx] = L @ no[t]; e1, e2 = co[t[1]] - co[t[0]], co[t[2]] - co[t[0]]; d1, d2 = b - p, c - p; det = d1[0] * d2[1] - d2[0] * d1[1]
        Tu[yy, xx] = (e1 * d2[1] - e2 * d1[1]) / det; Tv[yy, xx] = (e2 * d1[0] - e1 * d2[0]) / det; got[yy, xx] = True
    return W[got], unit(Nn[got]), unit(Tu[got]), unit(Tv[got]), got
def tangent(nn, N, Tu, Tv):
    M = np.stack([Tu, Tv, N], 2); return unit(np.linalg.solve(M, nn[..., None])[..., 0])
def put(got, c, t): COL[got] = np.clip(c, 0, 1); NOR[got] = t * .5 + .5; DONE[got] = True
tell('net'); SP, SN, SU, SV, got = raster(co, base_v, tri, uv); tell('pixels ' + str(len(SP)))
def paint(z):
    q, sn, su, sv = z; q = q - body(q)[:, None] * sn; base = unit(rise(body, q, .0007)); g = rise(lambda p: detail(p)[0], q, .00025); g -= base * np.sum(g * base, 1)[:, None]
    nn = unit(base - g); D = detail(q)[1]; ao = 1 - np.clip(sum((z - body(q + base * z)) / z * w for z, w in ((.0025, .26), (.006, .20), (.012, .14))), 0, .7)
    c = np.array((.835, .588, .450)) * (1 + .035 * noise(q, 95, 7) + .03 * noise(q, 260, 8) + .020 * D['pore'] + .04 * noise(q, 22, 9))[:, None]
    c = c * (1 - D['red'][:, None] * np.array((.005, .105, .105))) * (1 - D['fold'][:, None] * np.array((.15, .26, .28))) * (1 - D['vein'][:, None] * np.array((.05, .02, -.01)))
    under = step(.2, -.6, base[:, 2])[:, None]; c = c * (1 + under * np.array((.055, .045, .055)))                                 # the sun has not been underneath
    N = D['nail'][:, None]; c = c * (1 - N) + N * np.array((.875, .650, .570)); c = c * (1 - D['moon'][:, None] * .5) + D['moon'][:, None] * .5 * np.array((.93, .80, .74)); c = c * (1 - D['white'][:, None] * .7) + D['white'][:, None] * .7 * np.array((.93, .87, .80))
    return c * np.stack([ao ** .70, ao ** .95, ao ** 1.02], 1), tangent(nn, sn, su, sv)
done = list(POOL.map(paint, [(SP[i:i + 9000], SN[i:i + 9000], SU[i:i + 9000], SV[i:i + 9000]) for i in range(0, len(SP), 9000)])); col = np.concatenate([d[0] for d in done]); tan = np.concatenate([d[1] for d in done]); tell('painted')
put(got, col, tan)

# ---------- the sleeve: a loose short one, on the upper arm ----------
Y0, Y1 = -FORE - .072, -FORE - UPPER - .03; nt, ns = 36, 15
def cloth(t, s):   # t round it, s from the hem to the shoulder (0 to 1)
    ang = t * math.tau; r = .0560 + .010 * s + .0035 * np.sin(2 * ang + 1) + (.0030 * np.sin(3 * ang + s * 9) + .0024 * np.sin(5 * ang - s * 15 + 2)) * step(0, .25, s) + .0022 * np.sin(s * 34 + 1.7 * np.sin(ang + .5)) * step(.12, .4, s)
    hem = .0009 * step(.085, .075, s) - .0010 * bump(s - .080, .006); return np.stack([np.sin(ang) * (r + hem), Y0 + (Y1 - Y0) * s, np.cos(ang) * (r * .96 + hem) - .002], -1)
ring = np.concatenate([[0], np.linspace(.03, 1, ns - 1)]); sv = []; suv = []; sf = []
for j, (s, kk) in enumerate([(.05, .90), (.004, .945)] + [(s, 1) for s in ring]):   # the first two go back inside, so the cloth has an edge
    for i in range(nt + 1): p = cloth(np.array(i / nt), np.array(s)); sv.append(p * (kk, 1, kk)); suv.append((CLOTHBOX[0] + .004 + .992 * i / nt, CLOTHBOX[1] + (.03 + .94 * (s if kk == 1 else .002)) * CLOTHBOX[3]))
w = nt + 1
for j in range(ns + 1):
    for i in range(nt): p, b, c, d = j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i; sf += [(p, b, c), (p, c, d)]
sv, suv, sf = np.array(sv), np.array(suv), np.array(sf); fn = np.cross(sv[sf[:, 1]] - sv[sf[:, 0]], sv[sf[:, 2]] - sv[sf[:, 0]])
if np.sum(np.sum(fn[-nt:] * (sv[sf[-nt:, 0]] * (1, 0, 1)), 1)) < 0: sf = sf[:, ::-1]; fn = -fn
sn = np.zeros_like(sv)
for i in range(3): np.add.at(sn, sf[:, i], fn)
seam = np.arange(0, len(sv), w); sn[seam] += sn[seam + nt]; sn[seam + nt] = sn[seam]; sn = unit(sn)
SP, SN, SU, SV, got = raster(sv, sn, sf, suv[sf]); s = (SP[:, 1] - Y0) / (Y1 - Y0); ang = np.arctan2(SP[:, 0], SP[:, 2]); weave = np.sin(ang * 260) * np.sin(SP[:, 1] * 3600); crease = noise(SP * V(1, .5, 1), 70, 3)
c = V(.115, .330, .420) * (1 + .10 * crease + .05 * weave + .05 * noise(SP, 300, 4))[:, None] * (1 - .35 * bump(s - .080, .005) - .18 * bump(s - .066, .004) * (np.sin(ang * 90) > 0))[:, None]
tn = np.stack([.10 * weave + .16 * noise(SP, 75, 11), .10 * np.cos(ang * 260) + .16 * noise(SP, 75, 12) + .5 * (bump(s - .086, .005) - bump(s - .074, .005)), np.ones(len(SP))], 1); put(got, c, unit(tn))

for _ in range(8):   # spread over the edges of each piece, so no seam shows
    near = np.zeros((TEX, TEX)); cc = np.zeros((TEX, TEX, 3)); nn = np.zeros((TEX, TEX, 3))
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): q = np.roll(DONE, (dy, dx), (0, 1)); near += q; cc += np.roll(COL, (dy, dx), (0, 1)) * q[..., None]; nn += np.roll(NOR, (dy, dx), (0, 1)) * q[..., None]
    new = ~DONE & (near > 0); COL[new] = (cc / np.maximum(near, 1)[..., None])[new]; NOR[new] = (nn / np.maximum(near, 1)[..., None])[new]; DONE[new] = True
COL[~DONE] = (.8, .56, .43); NOR[~DONE] = (.5, .5, 1)
def save(A, name, q):
    im = bpy.data.images.new(name, TEX, TEX, alpha=False); im.colorspace_settings.name = 'Non-Color'; px = np.ones((TEX, TEX, 4), np.float32); px[..., :3] = A; im.pixels.foreach_set(px.ravel()); path = os.path.join(OUT, name); im.filepath_raw = path; im.file_format = 'WEBP'; im.save(filepath=path, quality=q); print('WROTE', name, os.path.getsize(path))
save(COL, 'arm.webp', 90); save(NOR, 'armN.webp', 93)

# ---------- write it down, in the game's axes ----------
game = lambda p: np.round(np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1), 6).ravel().tolist()
def part(co, no, tri, uv, J, W):   # one corner for each point and place in the picture
    key = {}; order = []; index = []
    for t, c in zip(tri, uv):
        for i, q in zip(t, c):
            h = (int(i), round(float(q[0]), 5), round(float(q[1]), 5))
            if h not in key: key[h] = len(order); order.append(h)
            index.append(key[h])
    i = np.array([h[0] for h in order]); return dict(position=game(co[i]), normal=game(no[i]), uv=[v for h in order for v in (h[1], round(1 - h[2], 5))], joints=J[i].ravel().tolist(), weights=np.round(W[i], 4).ravel().tolist(), index=index)
tell('pictures'); J, W = weights(co); sj = np.zeros((len(sv), 4), int); sw = np.zeros((len(sv), 4)); sw[:, 0] = 1
skin = part(co, base_v, tri, uv, J, W); slv = part(sv, sn, sf, suv[sf], sj, sw)
json.dump(dict(bones=[dict(name=b[0], parent=b[1], at=game(b[2][None])) for b in BONES], tips={nm: game(d[0][3][None]) for nm, d in zip(('Index', 'Middle', 'Ring', 'Little', 'Thumb'), F + [T])}, radii={nm: [round(float(x), 5) for x in d[1]] for nm, d in zip(('Index', 'Middle', 'Ring', 'Little', 'Thumb'), F + [T])}, skin=skin, sleeve=slv), open(os.path.join(OUT, 'arm.json'), 'w'))
print('MODEL skin', len(skin['position']) // 3, 'corners', len(skin['index']) // 3, 'faces; sleeve', len(slv['index']) // 3, 'faces')
