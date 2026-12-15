# The landmarks and story props (REALISM-PLAN.md, step 6), built in Blender.
#
#   downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P tools/nature/models5.py
#
# Writes assets/nature/game/nature5.glb. Each model is drawn in place of one original prop (look() in
# src/story/props.js) and keeps that prop's middle, size and directions, because the collisions, the E
# prompts and the story's spots are set for them. The numbers here come from src/story/landmarks.js.
# Directions and the picture: see joinery.py. The end of a name says what it is made of:
#   ...Stone  the rock material     ...Glow   lit by itself, the colours as they are (embers; black holes)
#   ...In     like no ending, but no snow settles on it: rooms, and what has its own snow
#   ...Shine  glowing crystal       ...Own    keeps the original's own material (the balloon, the idols)
# Only some: python ... models5.py -- wreck cabin    (for trying things out; the rest are then missing)
import bpy, math, random, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'nature', 'game', 'nature5.glb')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
bpy.ops.wm.read_factory_settings(use_empty=True)
from joinery import *
from mathutils import Matrix

WHITE, RED, RUST, STEEL, BRASS, GOLD, PAPER, BONE, TAR, BARK = (.86, .85, .80), (.62, .13, .09), (.40, .20, .11), (.50, .52, .54), (.66, .47, .16), (.95, .70, .20), (.90, .86, .74), (.98, .93, .80), (.16, .14, .13), (.40, .29, .20)
GREY = (.56, .50, .43)   # wood that has been out in the weather for years
BLACK = (.012, .013, .015)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))
lerp = lambda a, b, t: a + (b - a) * t

# ---------- more shapes ----------
def turned(m, start, M):
    """turn everything made since start"""
    for i in range(start, len(m.q)): part, P, uv, C = m.q[i]; m.q[i] = (part, [M @ p for p in P], uv, C)
def rot(x=0, y=0, z=0, at=(0, 0, 0), about=(0, 0, 0)): return Matrix.Translation(V(at) + V(about)) @ Matrix.Rotation(y, 4, 'Y') @ Matrix.Rotation(x, 4, 'X') @ Matrix.Rotation(z, 4, 'Z') @ Matrix.Translation(-V(about))
def lathe(m, c, prof, n=16, tint=IRON, col=PLAIN, shade=None, wob=0, vs=.833, flip=False, squash=1):
    """a shape turned about the upright through c: prof = [(radius, height)] from the bottom up"""
    m.part += 1; c = V(c); tone = mul(tint, 1 + m.r.uniform(-.05, .05)); o = m.r.uniform(0, 50); L = 0; R = max(r for r, _ in prof); u0, ku = m.grain(col, TAU * R)
    def at(i, r, y): t = i % n / n * TAU; k = 1 + (wob * noise.noise(V((math.cos(t) * 1.6, y * 1.3, math.sin(t) * 1.6)) + V((o, 0, 0))) if wob else 0); return c + V((math.cos(t) * r * k, y, math.sin(t) * r * k * squash))
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        d = math.hypot(r1 - r0, y1 - y0)
        for i in range(n):
            P = [at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r1, y1), at(i, r1, y1)]; a = (i + .5) / n * TAU; out = V((math.cos(a) * (y1 - y0), -(r1 - r0), math.sin(a) * (y1 - y0))) * (-1 if flip else 1)
            if r0 < 1e-5: P = [P[0], P[2], P[3]]; UV = [(u0, L * vs), (u0 + R * TAU * ku * (i + 1) / n, (L + d) * vs), (u0 + R * TAU * ku * i / n, (L + d) * vs)]
            elif r1 < 1e-5: P = P[:3]; UV = [(u0 + R * TAU * ku * i / n, L * vs), (u0 + R * TAU * ku * (i + 1) / n, L * vs), (u0, (L + d) * vs)]
            else: UV = [(u0 + R * TAU * ku * (i + k) / n, (L + q * d) * vs) for k, q in ((0, 0), (1, 0), (1, 1), (0, 1))]
            m.face(P, UV, [mul(tone, shade(p) if shade else 1) for p in P], out)
        L += d
def bar(m, a, b, w, tint, col=PLAIN, t=None):
    """a straight iron bar from a to b"""
    a, b = V(a), V(b); L = (b - a).normalized(); W = L.cross(Y); W = X if W.length < .05 else W.normalized(); m.board((a + b) / 2, L, W, (b - a).length, w, t or w, tint, segs=1, cham=0, vary=.10, ends=False, col=col)
def crag(m, c, size, turn=0, seed=1, sub=4, tint=STONE, lean=0, keep=.70, rough=.05):
    """a rock: a ball cut by planes, then weathered. size: from the middle to its sides"""
    import bmesh; r = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); planes = []; m.part += 1; off = V((r.uniform(0, 50), r.uniform(0, 50), 0))
    for i in range(18): k = (i + .5) / 18; ph = math.acos(1 - 2 * k); th = i * 2.39996 + r.uniform(-.5, .5); planes.append((V((math.sin(ph) * math.cos(th), math.cos(ph) + r.uniform(-.2, .2), math.sin(ph) * math.sin(th))).normalized(), r.uniform(keep, .98)))
    M = Matrix.Translation(V(c)) @ Matrix.Rotation(turn, 4, 'Y') @ Matrix.Rotation(lean, 4, 'Z') @ Matrix.Diagonal((*size, 1))
    for v in bm.verts:
        d = v.co.normalized(); near = sorted(q / max(.15, d.dot(n)) for n, q in planes if d.dot(n) > .15); k = near[0] if near else 1
        if len(near) > 1: k -= .03 * max(0, 1 - (near[1] - near[0]) / .08)   # worn edges
        k += rough * noise.noise(d * 2.3 + off) + rough * .55 * noise.noise(d * 6 + off) + rough * .25 * noise.noise(d * 13 + off); v.co = d * min(k, 1.15)
    for f in bm.faces:
        P = [M @ v.co for v in f.verts]; C = [mul(tint, .80 + .24 * step(-.6, .7, v.co.y) + .07 * noise.noise(v.co * 5 + off)) for v in f.verts]; m.face(P, [(.95, .5)] * 3, C, (P[0] + P[1] + P[2]) / 3 - V(c))
    bm.free()
def slab(m, c, size, turn=0, seed=1, lean=(0, 0), taper=.16, n=9, tint=STONE):
    """a standing stone: flat faced, worn round at the edges, narrower and broken at the top. c: the middle of its foot"""
    r = random.Random(seed); off = V((r.uniform(0, 50), r.uniform(0, 50), 0)); w, h, d = size; M = Matrix.Translation(V(c)) @ Matrix.Rotation(turn, 4, 'Y') @ Matrix.Rotation(lean[0], 4, 'X') @ Matrix.Rotation(lean[1], 4, 'Z'); cut = r.uniform(-.28, .28); m.part += 1
    def pt(q):
        k = sum(abs(x) ** 9 for x in q) ** (1 / 9); x, y, z = (a / k for a in q); t = (y + 1) / 2; s = 1 - taper * t ** 1.7; p = V((x * w / 2 * s, t * h, z * d / 2 * (1 - .10 * t)))
        p.x += .06 * noise.noise(V((0, p.y * .9, z)) + off) * w; p.y += (cut * x * w * .5 + .16 * noise.noise(V((x * 2, 1, z * 2)) + off)) * step(.6, 1, t); g = V((p.x, p.y, p.z))
        big = noise.noise(g * 1.5 + off); p.x += x * .05 * big; p.z += z * (.022 * noise.noise(g * 2.6 + off) + .012 * noise.noise(g * 7 + off)); return p
    for ax in range(3):
        for sg in (-1, 1):
            if ax == 1 and sg < 0: continue
            for i in range(n):
                for j in range(n):
                    Q = []
                    for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)): q = [0, 0, 0]; q[ax] = sg; q[(ax + 1) % 3] = math.sin((a / n - .5) * math.pi * .94) / .9956; q[(ax + 2) % 3] = math.sin((b / n - .5) * math.pi * .94) / .9956; Q.append(pt(q))
                    mid = sum(Q, V((0, 0, 0))) / 4; out = [0, 0, 0]; out[ax] = sg; C = [mul(tint, (.72 + .28 * step(0, 1.3, p.y)) * (1 + .12 * noise.noise(p * 2.2 + off)) * (1 - .10 * max(0, noise.noise(V((p.x * 5, p.y * .6, p.z * 5)) + off)))) for p in Q]
                    m.face([M @ p for p in Q], [(.95, .5)] * 4, C, M.to_3x3() @ V(out))
def crate(m, c, size, tint=OAK, frame=DARK, lid=True):
    """a slatted box, its foot at c"""
    c = V(c); w, h, d = size; n = max(2, round(h / .19))
    for k in range(n):
        y = c.y + (k + .5) * h / n
        for e in (-1, 1): m.board((c.x, y, c.z + e * (d / 2 - .015)), X, Y, w - .02, h / n - .012, .03, tint, segs=2, cham=.005); m.board((c.x + e * (w / 2 - .015), y, c.z), Z, Y, d - .06, h / n - .012, .03, tint, segs=1, cham=.005)
    for ex in (-1, 1):
        for ez in (-1, 1): m.board((c.x + ex * (w / 2 - .04), c.y + h / 2, c.z + ez * (d / 2 + .010)), Y, X, h, .085, .028, frame, segs=1, cham=.005); [m.nail((c.x + ex * (w / 2 - .04), c.y + h * q, c.z + ez * (d / 2 + .025)), Z * ez, .010) for q in (.12, .5, .88)]
    if lid:
        q = max(3, round(d / .2))
        for k in range(q): m.board((c.x, c.y + h + .012, c.z + (k + .5 - q / 2) * d / q), X, Z, w + .03, d / q - .010, .03, tint, segs=2, cham=.005)
def paper(m, c, w, l, turn=0, tint=PAPER, curl=.012, lines=0):
    c = V(c); a = V((math.cos(turn), 0, math.sin(turn))); b = V((-math.sin(turn), 0, math.cos(turn))); m.sheet(lambda p, q: c + a * (p - .5) * w + b * (q - .5) * l + Y * (curl * (abs(p - .5) * 2) ** 3 + .002), 4, 2, lambda i, j: (.95, .5), tint, both=False)
    for k in range(lines): f = -.36 + .72 * k / max(1, lines - 1); s = m.r.uniform(.5, .78); m.part += 1; m.face([c + a * x + b * (f * l + z) + Y * (.0042 + curl * .12) for x, z in ((-w * .38, -.004), (-w * .38 + w * s, -.004), (-w * .38 + w * s, .004), (-w * .38, .004))], [(.95, .5)] * 4, (.30, .28, .30), Y)
def book(m, c, turn=0, tint=RED, s=1):
    k = len(m.q); m.lump((0, .022 * s, 0), (.26 * s, .030 * s, .34 * s), 14, 3, PAPER, PLAIN)
    for y in (.005, .040): m.board((0, y * s, 0), Z, X, .36 * s, .28 * s, .010 * s, tint, segs=1, cham=.002, col=PLAIN)
    m.board((-.137 * s, .022 * s, 0), Z, Y, .36 * s, .044 * s, .010 * s, mul(tint, .8), segs=1, cham=.002, col=PLAIN); turned(m, k, rot(y=turn, at=c))
def hull(m, L, W, H, strakes, tint, ribs=7, gone=(), bench=0, inner=True):
    """a clinker-built boat along z, its bow at +z, its middle at 0. gone: [(strake, side, from, to)] planks that are missing"""
    hw = lambda t: W / 2 * (.80 + .20 * step(0, .4, t)) * math.sqrt(max(0, 1 - max(0, (t - .52) / .48) ** 2.3)) + .02
    top = lambda t: H / 2 + H * .30 * t * t; low = lambda t: -H / 2 + H * .85 * max(0, (t - .72) / .28) ** 2.2
    def at(t, q, out=0): w = hw(t); return V((w * q ** .5 + out, lerp(low(t), top(t), q ** 1.35), (t - .5) * L))
    for s in (-1, 1):
        for k in range(strakes):
            a, b = k / strakes, (k + 1) / strakes; spans = [(0, 1)]
            for g in gone:
                if g[0] == k and g[1] == s: spans = [(x, y) for p, q in spans for x, y in ((p, min(q, g[2])), (max(p, g[3]), q)) if y - x > .02]
            for (p, q) in spans:
                tone = mul(tint, m.r.uniform(.86, 1.1)); n = max(2, round((q - p) * 12)); jag = [m.r.uniform(-.022, .022) if q < 1 else 0, m.r.uniform(-.022, .022) if p > 0 else 0]; v0 = m.r.random(); u0 = m.r.uniform(WOOD[0], WOOD[1] - .12)
                def f(i, j, p=p, q=q, a=a, b=b): z = lerp(p, q, i) + (jag[0] * j if i == 1 else jag[1] * j if i == 0 else 0); P = at(max(0, min(1, z)), max(.0004, lerp(a, b + .035 * (k < strakes - 1), j)), .022 * (1 - j)); return V((P.x * s, P.y, P.z))
                m.sheet(f, n, 1, lambda i, j, n=n, p=p, q=q: (u0 + j * .11, v0 + i / n * (q - p) * L * .4), tone, thick=.032, shade=lambda i, j: .80 + .24 * j)
    for k in range(ribs):
        t = .06 + k * .86 / (ribs - 1)
        for s in (-1, 1): m.pole([((lambda p: (p.x * s - s * .045, p.y + .02, p.z))(at(t, max(.001, q))), .035 * (H / 1.6) ** .5) for q in (.0, .12, .4, .7, .97)], 5, DARK, cap=False)
    m.pole([((lambda p: (0, p.y - .02, p.z))(at(t, .0004)), .05 * (H / 1.6) ** .5) for t in (0, .3, .6, .75, .88, 1)] + [((0, top(1) + .10 * H, L / 2 + .02), .05 * (H / 1.6) ** .5)], 6, DARK)   # keel and stem
    n = 5   # the flat stern
    for k in range(n):
        y0, y1 = (lerp(-H / 2, H / 2, q) for q in (k / n, (k + 1) / n)); ym = (y0 + y1) / 2; w = hw(0) * max(.05, ((ym + H / 2) / H)) ** (.5 / 1.35); m.board((0, ym, -L / 2 + .02), X, Y, w * 2 - .03, H / n - .01, .05, tint, segs=1, cham=.006)
    for s in (-1, 1): m.pole([((lambda p: (p.x * s, p.y + .02, p.z))(at(t, 1)), .042 * (H / 1.6) ** .5) for t in (0, .15, .3, .45, .6, .72, .82, .90, .96, 1)], 6, mul(OAK, .8))
    for k in range(bench): t = .22 + k * .28; p = at(t, .72); m.board((0, p.y, p.z), X, Z, p.x * 2 - .03, .24, .04, OAK)
    return at
def skull(m, c, L, tint=BONE):
    """a small animal's skull, its nose at +z"""
    c = V(c); m.lump(c + V((0, L * .22, -L * .12)), (L * .46, L * .42, L * .56), 2.6, 5, tint, PLAIN, bumpy=.12); m.lump(c + V((0, L * .12, L * .30)), (L * .24, L * .22, L * .50), 3, 4, tint, PLAIN, bumpy=.1)
    for e in (-1, 1): m.lump(c + V((e * L * .15, L * .24, L * .10)), (L * .12, L * .13, L * .10), 2, 3, (.05, .045, .04), PLAIN); m.lump(c + V((e * L * .22, L * .10, -L * .02)), (L * .07, L * .08, L * .34), 2.5, 3, tint, PLAIN)
    m.lump(c + V((0, L * .15, L * .545)), (L * .10, L * .09, L * .04), 2, 3, (.07, .06, .05), PLAIN)
def bone(m, a, b, r, tint=BONE):
    a, b = V(a), V(b); d = (b - a).normalized(); s = d.cross(Y); s = X if s.length < .1 else s.normalized(); m.pole([(a, r * 1.2), (a.lerp(b, .12), r * .85), (a.lerp(b, .5), r * .72), (a.lerp(b, .88), r * .85), (b, r * 1.2)], 7, tint, col=PLAIN)
    for e in (a, b):
        for k in (-1, 1): m.lump(e + s * k * r * .8, (r * 2.1, r * 2, r * 2.1), 2.2, 3, tint, PLAIN, bumpy=.1)
def log(m, a, b, r, tint=BARK, n=8, cut=(.78, .60, .40)):
    """a log with its bark on and pale sawn ends"""
    a, b = V(a), V(b); L = (b - a).length; k = max(3, round(L / .9)); off = m.r.uniform(0, 50); m.pole([(a.lerp(b, i / k) + V((0, 1, 1)) * .012 * noise.noise(V((i * .8, off, 0))), r * (1 + .05 * noise.noise(V((i * 1.1, off, 5))))) for i in range(k + 1)], n, tint, rough=.05, cap=False); d = (b - a).normalized(); p = d.orthogonal().normalized(); q = d.cross(p)
    for e, s in ((a, -1), (b, 1)):
        m.part += 1; ring = [e + d * s * .004 + (p * math.cos(i / n * TAU) + q * math.sin(i / n * TAU)) * r * .98 for i in range(n)]
        for rr, k0, k1 in ((.45, .74, 1.0), (1, 1.0, .82)):
            for i in range(n):
                j = (i + 1) % n; A = e + d * s * .004
                if rr < 1: m.face([A, A.lerp(ring[i], rr), A.lerp(ring[j], rr)], [(.95, .5)] * 3, [mul(cut, k0), mul(cut, k1), mul(cut, k1)], d * s)
                else: m.face([A.lerp(ring[i], .45), ring[i], ring[j], A.lerp(ring[j], .45)], [(.95, .5)] * 4, [mul(cut, k0), mul(cut, k1), mul(cut, k1), mul(cut, k0)], d * s)
def hole(name, w, h, c, seed=2):
    """the dark inside of a cave: black in the middle, the colour of shadowed rock at its edge"""
    m = Model(seed); c = V(c); n = 14
    for i in range(n):
        a, b = (q / n * TAU for q in (i, i + 1)); P = lambda t, k: c + V((math.cos(t) * w / 2 * k, math.sin(t) * h / 2 * k, 0)); m.face([c, P(a, .7), P(b, .7)], [(.95, .5)] * 3, BLACK, Z); m.face([P(a, .7), P(a, 1.06), P(b, 1.06), P(b, .7)], [(.95, .5)] * 4, [BLACK, (.035, .034, .034), (.035, .034, .034), BLACK], Z)
    m.obj(name, ao=0)

# ---------- Shipwreck Cove ----------
def wreck():
    m = Model(51); at = hull(m, 8, 3.2, 1.6, 7, GREY, 9, gone=[(4, -1, .50, .72), (5, -1, .46, .78), (3, -1, .55, .68), (6, -1, .55, .74), (5, 1, .20, .34), (6, 1, .16, .38)])
    for k in range(15):   # the deck, broken open towards the bow
        z = -3.75 + k * .36
        if k in (8, 11, 12): continue
        w = at(z / 8 + .5, .86).x * 2 - .1; a, b = -w / 2, w / 2
        if k in (7, 9): b -= w * .45
        if k in (10, 13): a += w * .5
        m.board(((a + b) / 2, .52, z), X, Z, b - a, .33, .05, mul(GREY, .95), segs=2)
    s = len(m.q)                                                                             # the wheelhouse, its glass long gone
    for y, h in ((.30, .58), (1.10, .16)):
        for e in (-1, 1): m.board((0, y, e * 1.02), X, Y, 1.7, h, .06, WHITE, segs=2); m.board((e * .84, y, 0), Z, Y, 2.0, h, .06, WHITE, segs=2)
    for x in (-.84, -.28, .28, .84):
        for z in (-1.02, 1.02): m.board((x, .8, z), Y, X, .5, .10, .07, WHITE, segs=1)
    for z in (-.35, .35):
        for x in (-.84, .84): m.board((x, .8, z), Y, Z, .5, .10, .07, WHITE, segs=1)
    for k in range(6): m.board((-.95 + k * .38, 1.22 + .02 * (k % 2), 0), Z, X, 2.35, .37, .045, mul(RED, 1.15), segs=2)
    turned(m, s, rot(at=(-.05, .56, -2.2)))
    m.pole([((.02, .4, .8), .13), ((.06, 2.6, .55), .115), ((.12, 4.3, .30), .10)], 9, GREY); m.lump((.13, 4.42, .28), (.16, .34, .16), 2, 4, OAK, WOOD, bumpy=.5)          # the mast has snapped
    m.pole([((.45, .62, 1.0), .085), ((1.3, 1.1, 2.0), .08), ((2.3, 1.5, 3.2), .055)], 7, GREY); m.pole([((-1.1, 3.3, .7), .05), ((.1, 3.45, .5), .06), ((1.35, 3.2, .3), .045)], 7, GREY)
    m.lash((.08, 3.43, .47), Y + X * .3, .13, 5)
    def sail(a, b): x = lerp(-1.0, 1.25, a); d = b * (1.75 - .9 * step(.35, .9, a) + .22 * math.sin(a * 19) * b); return V((x - b * .12, 3.36 - abs(a - .5) * .2 - d, .56 + .34 * math.sin(a * 5 + b * 2.6) * b + .10 * math.sin(a * 13)))
    m.sheet(sail, 12, 7, lambda i, j: (CLOTH[0] + .13 * tri(i / 5), j * .22), (.80, .76, .66), shade=lambda a, b: .80 + .2 * math.sin(a * 19 + 1) * b)
    for a, b in (((.1, 4.2, .3), (-1.35, .85, -.8)), ((.1, 4.2, .3), (1.4, .9, 2.4))): m.pole([(a, .013), (V(a).lerp(V(b), .5) + V((0, -.25, 0)), .013), (b, .013)], 4, ROPE, col=PLAIN, cap=False)
    turned(m, 0, rot(z=.5, at=(0, .3, 0))); m.obj('wreck', reach=.9)

def washed():   # planks, a barrel, a lifebelt and a bit of net
    m = Model(52); m.board((3, .05, -2), V((math.cos(.6), .03, -math.sin(.6))), V((math.sin(.6), 0, math.cos(.6))), 2.2, .34, .06, GREY); m.board((-4, .05, 1), V((math.cos(.4), -.02, math.sin(.4))), V((-math.sin(.4), 0, math.cos(.4))), 1.8, .30, .06, GREY); m.board((3.4, .10, -1.5), V((.5, .05, .86)), V((.86, 0, -.5)), 1.2, .22, .05, mul(RED, 1.2))
    s = len(m.q); lathe(m, (0, 0, 0), [(.26, -.42), (.33, -.22), (.35, 0), (.33, .22), (.26, .42)], 14, OAK, WOOD)
    for y in (-.36, -.14, .14, .36): lathe(m, (0, 0, 0), [(.285 + .05 * (abs(y) < .2), y - .025), (.292 + .05 * (abs(y) < .2), y + .025)], 14, RUST)
    for e in (-1, 1): m.lump((0, e * .40, 0), (.50, .04, .50), 2.6, 4, mul(OAK, .8), WOOD)
    turned(m, s, rot(x=math.pi / 2, y=.4, at=(5.5, .30, 2)))
    s = len(m.q); m.ring((0, 0, 0), Y, .36, .10, (1, .36, .10), n=20)
    for i in range(4): a = (i + .5) * math.pi / 2; m.ring((math.cos(a) * .36, 0, math.sin(a) * .36), (-math.sin(a), 0, math.cos(a)), .107, .016, WHITE, n=10, flat=3.4)
    turned(m, s, rot(x=.16, at=(-3, .12, -3))); m.obj('washed')

def supplies():
    m = Model(53); crate(m, (0, 0, 0), (1.3, .9, 1.0)); m.board((0, .55, .512), X, Y, .44, .30, .008, PAPER, segs=1, cham=0, col=PLAIN); m.board((0, .60, .5175), X, Y, .34, .035, .004, RED, segs=1, cham=0, col=PLAIN); m.board((0, .53, .5175), X, Y, .30, .02, .004, TAR, segs=1, cham=0, col=PLAIN); m.board((0, .48, .5175), X, Y, .24, .02, .004, TAR, segs=1, cham=0, col=PLAIN)
    for x in (-.42, .42): m.ring((x, .47, 0), X, .62, .016, ROPE, n=28, oval=(1, 1)) if False else None
    for z in (.3, -.3): m.pole([((-.66, .25, z), .013), ((-.665, .75, z), .013), ((-.6, .945, z), .013), ((0, .955, z), .013), ((.6, .945, z), .013), ((.665, .75, z), .013), ((.66, .25, z), .013)], 5, ROPE, col=PLAIN, cap=False)
    m.obj('supplies')

# ---------- Uncle Ray's camp ----------
def tent():
    m = Model(54); h, s = 2.2, 1.5; K = (.30, .40, .25); apex = V((0, h, 0)); C = [V((s, 0, s)), V((-s, 0, s)), V((-s, 0, -s)), V((s, 0, -s))]; cloth = lambda i, j: (CLOTH[0] + .13 * tri(i / 6), j * .34)
    def side(a, b, lo=0, hi=1): return lambda p, q: (lambda t: apex.lerp(a.lerp(b, t), q * .985 + .015) - (a + b).normalized() * (.16 * q * (1 - q) * 4 * (4 * t * (1 - t)) * .8) + Y * (.02 + .03 * math.sin(t * 17) * q * q * .5))(lerp(lo, hi, p))
    for a, b in ((C[1], C[2]), (C[2], C[3]), (C[3], C[0])): m.sheet(side(a, b), 10, 7, cloth, K, thick=.012, shade=lambda a, b: .88 + .12 * math.sin(a * 17) * b)
    m.sheet(side(C[0], C[1], 0, .34), 4, 7, cloth, K, thick=.012); m.sheet(side(C[0], C[1], .66, 1), 4, 7, cloth, K, thick=.012); m.sheet(lambda p, q: side(C[0], C[1], .34, .66)(p, q * .34), 3, 3, cloth, K, thick=.012)
    for e, t0 in ((1, .34), (-1, .66)):   # the door's two flaps, tied back
        def flap(p, q, e=e, t0=t0): a = side(C[0], C[1])(t0, .34 + q * .66); return a + V((e * (.30 * p) * math.sin(q * math.pi * .9 + .1), 0, (.10 + .09 * math.sin(p * 9)) * p * math.sin(q * math.pi)))
        m.sheet(flap, 4, 6, cloth, mul(K, .85), thick=.010)
    for a in C: m.pole([(apex, .016), (apex.lerp(a, .5) - (a * .5).normalized() * .03, .016), (a + Y * .03, .016)], 5, mul(K, .7), col=CLOTH, cap=False); d = V((a.x, 0, a.z)).normalized(); p = a + d * .75; m.pole([(apex.lerp(a, .62) , .009), (p + Y * .10, .009)], 4, ROPE, col=PLAIN, cap=False); m.pole([(p + Y * .16 + d * .03, .020), (p - Y * .10 - d * .02, .014)], 5, OAK)
    m.pole([((0, 0, 0), .035), ((0, h + .12, 0), .030)], 7, POLE); m.sheet(lambda a, b: V((lerp(-1.35, 1.35, a), .025 + .012 * math.sin(a * 9 + b * 7), lerp(-1.35, 1.35, b))), 6, 6, lambda i, j: (CLOTH[0] + .13 * tri(i / 3), j * .4), (.34, .30, .24), both=False)
    m.lump((-.62, .13, -.25), (.72, .18, 1.75), 3.4, 6, (.42, .20, .13), CLOTH, bumpy=.12); m.lump((-.62, .25, -.92), (.50, .14, .32), 2.8, 5, (.78, .74, .64), CLOTH, bumpy=.12); m.obj('tent', reach=.8)

def campdesk():
    m = Model(55); crate(m, (0, 0, 0), (1.1, .7, .8)); paper(m, (-.02, .728, 0), .50, .36, .3, lines=7); paper(m, (-.30, .730, .12), .22, .30, -.2, lines=6); book(m, (.12, .733, .03), -.3); lathe(m, (.38, .727, -.18), [(.0, .002), (.048, 0), (.050, .105), (.044, .105), (.043, .012), (0, .012)], 12, (.70, .72, .72)); m.ring((.435, .78, -.18), Z, .028, .006, (.70, .72, .72), n=8)
    m.pole([((-.12, .742, -.24), .006), ((.10, .742, -.29), .006)], 5, (.75, .55, .15), col=PLAIN); m.obj('campdesk')

def balloon():   # round the original's middle, so it sits where the story says; it keeps its glowing orange
    m = Model(56); n = 24; prof = [(0, -3.95), (.55, -3.88), (1.35, -3.45), (2.15, -2.75), (2.85, -1.75), (3.28, -.6), (3.40, .5), (3.22, 1.6), (2.72, 2.6), (1.9, 3.35), (.95, 3.78), (0, 3.92)]
    m.part += 1
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        for i in range(n):
            P = []
            for k, r, y in ((i, r0, y0), (i + 1, r0, y0), (i + 1, r1, y1), (i, r1, y1)): a = k / n * TAU; s = r * (1.018 if k % 2 else .985); P.append(V((math.cos(a) * s, y, math.sin(a) * s)))
            a = (i + .5) / n * TAU; tone = (1, .46, .13) if (i // 2) % 2 else (1, .62, .20)
            if r0 < .01: P = [P[0], P[2], P[3]]
            elif r1 < .01: P = P[:3]
            m.face(P, [(.95, .5)] * len(P), [mul(tone, .80 + .20 * step(-4, 2, p.y)) for p in P], V((math.cos(a), (r0 - r1) / (y1 - y0), math.sin(a))))
    lathe(m, (0, -4.25, 0), [(.16, 0), (.22, .12), (.40, .34)], 12, (.8, .36, .10)); m.ring((0, -4.22, 0), Y, .18, .035, ROPE, n=14)
    for i in range(6): a = i / 6 * TAU; m.pole([((math.cos(a) * .18, -4.24, math.sin(a) * .18), .012), ((math.cos(a) * .24, -5.36, math.sin(a) * .20), .012)], 4, ROPE, col=PLAIN, cap=False)
    m.lump((0, -5.6, 0), (.52, .50, .44), 9, 5, WHITE); m.lump((0, -5.6, .225), (.30, .24, .02), 6, 3, RED); m.obj('balloonOwn', ao=.25)
def mooring():
    m = Model(57); m.pole([((0, -.3, 0), .11), ((.01, .5, 0), .105), ((0, 1.02, .01), .10)], 8, BARK); m.lash((0, .78, 0), Y, .112, 5, .016); m.ring((0, .80, .125), X, .05, .012, STEEL, n=10); m.obj('mooring')
def arrow():
    m = Model(58); log(m, (0, -.3, 0), (0, 2.2, 0), .095, BARK); L = 1.28; out = [(-.64, -.19), (.42, -.19), (.42, -.33), (.86, 0), (.42, .33), (.42, .19), (-.64, .19), (-.56, 0)]   # (along z, up)
    for e in (-1, 1):
        m.part += 1; F = [V((.095 + e * .022, 1.8 + y, z + .12)) for z, y in out]; m.face([F[0], F[1], F[5], F[6]][:4], [(.02 + y * .3 + .08, z * .8) for z, y in (out[0], out[1], out[5], out[6])], (.86, .74, .52), X * e); m.face([F[0], F[6], F[7]], [(.06, .1), (.16, .1), (.11, .14)], (.86, .74, .52), X * e); m.face([F[2], F[3], F[4]], [(.02, .36), (.11, .72), (.20, .36)], (.86, .74, .52), X * e)
        s = .0235 * e; m.part += 1; R = [(-.46, -.045), (.40, -.045), (.40, -.15), (.68, 0), (.40, .15), (.40, .045), (-.46, .045)]; G = [V((.095 + s, 1.8 + y, z + .12)) for z, y in R]; m.face([G[0], G[1], G[5], G[6]], [(.95, .5)] * 4, RED, X * e); m.face([G[2], G[3], G[4]], [(.95, .5)] * 3, RED, X * e)
    m.part += 1
    for a, b in zip(out, out[1:] + out[:1]): P = [V((.095 + x, 1.8 + q[1], q[0] + .12)) for x, q in ((-.022, a), (.022, a), (.022, b), (-.022, b))]; d = V((0, b[1] - a[1], b[0] - a[0])); m.face(P, [(.02, 0), (.04, 0), (.04, .2), (.02, .2)], (.60, .48, .32), V((0, -d.z, d.y)) * -1)
    for y in (1.66, 1.94): m.lash((0, y, 0), Y, .115, 3, .012)
    m.lump((0, 2.22, 0), (.22, .10, .22), 2.5, 4, (.80, .66, .46), WOOD); m.obj('arrowpost')

# ---------- the radio tower ----------
def mast(m, h, n, w0, dw, bend=None, ladder=True, first=0):
    """a steel lattice: n sections h high. Old red and white paint, rusty at the joints"""
    w = w0; J = lambda x, y, z: V((x, y, z)) if not bend else bend(V((x, y, z)))
    for i in range(first, n):
        a, b = w0 - dw * i, w0 - dw * (i + 1); y0, y1 = i * h, (i + 1) * h; T = (.70, .20, .14) if i % 2 else (.80, .79, .75); A = [(a, a), (-a, a), (-a, -a), (a, -a)]; B = [(b, b), (-b, b), (-b, -b), (b, -b)]
        for k in range(4):
            p, q = A[k], A[(k + 1) % 4]; r, s = B[k], B[(k + 1) % 4]; bar(m, J(p[0], y0, p[1]), J(r[0], y1 + .02, r[1]), .13, T); bar(m, J(r[0], y1, r[1]), J(s[0], y1, s[1]), .085, T); bar(m, J(p[0], y0, p[1]), J(s[0], y1, s[1]), .055, mul(T, .92)); bar(m, J(q[0], y0, q[1]), J(r[0], y1, r[1]), .055, mul(T, .92)); m.lump(J(r[0], y1, r[1]), (.22, .20, .22), 8, 2, RUST)
        bar(m, J(b, y1, b), J(-b, y1, -b), .05, T)
    if ladder:
        top = n * h; x = lambda y: w0 - dw * y / h + .10
        for e in (-.2, .2): bar(m, J(x(0), 0, e), J(x(top), top, e), .04, STEEL)
        for k in range(int(top / .42)): y = .3 + k * .42; m.pole([(J(x(y), y, -.2), .014), (J(x(y), y, .2), .014)], 4, STEEL, col=PLAIN, cap=False)
def tower():
    m = Model(61); mast(m, 3.6, 6, 1.7, .22)
    for x in (-1.7, 1.7):
        for z in (-1.7, 1.7): m.lump((x, .02, z), (.72, .44, .72), 7, 4, (.60, .59, .56)); m.lump((x, .26, z), (.34, .05, .34), 9, 2, RUST)
    for k in range(5): m.board((0, 21.64, -.40 + k * .2), X, Z, 1.0, .18, .04, GREY, segs=1)
    m.pole([((0, 21.4, 0), .085), ((0, 24.2, 0), .06), ((0, 26.5, 0), .045)], 8, (.84, .84, .81), col=PLAIN)
    for y, l in ((22.6, .9), (23.3, .75), (24.0, .6), (24.7, .45)): bar(m, (-l, y, 0), (l, y, 0), .035, STEEL); [bar(m, (e * l, y - .16, 0), (e * l, y + .16, 0), .03, STEEL) for e in (-1, 1)]
    m.pole([((.35, 21.6, .3), .025), ((1.2, 10, .95), .025), ((1.75, .2, 1.2), .025), ((3.2, .03, 1.1), .025)], 5, TAR, col=PLAIN, cap=False); m.obj('tower', reach=.4)
def radio():
    m = Model(62); P = (.34, .42, .34); m.lump((0, .66, 0), (1.2, 1.22, .68), 16, 8, P); m.lump((0, .04, 0), (1.24, .12, .72), 14, 3, mul(P, .55)); m.lump((-.12, .93, .335), (.74, .42, .03), 12, 4, (.05, .065, .055))
    for x, t in ((-.34, 2.2), (.10, 1.1)):   # two dials
        m.lump((x, .95, .352), (.26, .26, .012), 2, 5, (.86, .80, .58)); m.board((x + .04 * math.cos(t), .95 + .04 * math.sin(t), .362), V((math.cos(t), math.sin(t), 0)), V((-math.sin(t), math.cos(t), 0)), .12, .010, .004, RED, segs=1, cham=0, col=PLAIN); m.ring((x, .95, .352), Z, .13, .010, STEEL, n=14)
    for i, c in enumerate(((.8, .2, .1), (.95, .7, .2), (.25, .6, .25))): m.lump((.42, 1.06 - i * .12, .345), (.045, .045, .03), 2, 3, c)
    for i in range(4): s = len(m.q); lathe(m, (0, 0, 0), [(.045, 0), (.045, .03), (.032, .045), (0, .045)], 9, TAR); turned(m, s, rot(x=math.pi / 2, at=(-.40 + i * .2, .60, .338)))
    for i in range(6): m.board((.0, .20 + i * .045, .345), X, Y, .70, .016, .012, mul(P, .45), segs=1, cham=0, col=PLAIN)
    for e in (-1, 1): m.ring((e * .612, 1.02, 0), X, .07, .012, STEEL, n=10)
    paper(m, (0, 1.275, .02), .50, .36, .2, lines=7); m.obj('radio')
def dish():
    m = Model(63); s = len(m.q); pr = [(0, 0), (.30, .030), (.60, .12), (.88, .26), (1.10, .42)]; lathe(m, (0, 0, 0), pr, 22, (.84, .85, .84), flip=True); lathe(m, (0, -.02, 0), [(r, y - .015) for r, y in pr], 22, (.62, .64, .64)); m.ring((0, .42, 0), Y, 1.10, .022, STEEL, n=22)
    for i in range(3): a = i / 3 * TAU + .3; bar(m, (math.cos(a) * .95, .34, math.sin(a) * .95), (0, .98, 0), .025, STEEL)
    m.lump((0, 1.0, 0), (.16, .22, .16), 4, 4, TAR); turned(m, s, rot(x=math.pi / 2, at=(0, 0, .05))); m.pole([((0, 0, -.2), .07), ((0, 1.7, -.2), .06), ((0, 3.4, -.2), .05)], 8, STEEL, col=PLAIN); bar(m, (0, 0, .05), (0, 0, -.22), .12, STEEL); m.obj('dish')

# ---------- caves, dens, the stump ----------
def crags():   # rocks one unit big: src/gfx/nature.js sizes them, turns them and joins a whole heap into one
    for i in range(4): m = Model(70 + i); crag(m, (0, 0, 0), (1, 1, 1), 0, 40 + i * 3, 4, keep=.72, rough=.07); m.obj('crag%dStone' % i, ao=0, smooth=32)
def den():
    m = Model(71); bone(m, (1.45, .06, 3.65), (2.65, .07, 4.35), .055); bone(m, (-3.35, .05, 4.65), (-2.62, .05, 5.35), .05); bone(m, (.4, .05, 6.6), (.62, .06, 7.45), .045); skull(m, (-1.5, .02, 6.5), .55); bone(m, (2.2, .05, 5.3), (2.7, .13, 5.6), .035)
    for i in range(5): t = i * .17; m.pole([((.9 + t, .02, 5.0), .022), ((.95 + t, .26 - i * .02, 5.1), .020), ((1.02 + t, .34 - i * .02, 5.32), .012)], 5, BONE, col=PLAIN)
    for i in range(16): a = m.r.uniform(0, TAU); q = m.r.uniform(.4, 2.6); m.pole([((math.cos(a) * q, .02, 1.5 + math.sin(a) * q * .7), .012), ((math.cos(a) * q + m.r.uniform(-.3, .3), .05, 1.5 + math.sin(a) * q * .7 + m.r.uniform(-.3, .3)), .008)], 4, BARK)
    m.obj('den'); hole('denGlow', 5.4, 5.6, (0, 1.9, -6.2))
def wolfden():
    m = Model(72)
    for i, (x, z, r, h) in enumerate(((-5, -2, 1.3, 4.5), (-2.5, -5, 1.1, 5.6), (2, -5.5, 1.5, 4), (5, -2, 1.2, 5))):
        crag(m, (x, h * .34, z), (r * .98, h * .66, r * .86), i * 1.7, 60 + i, 4, lean=.08 * (-1) ** i, keep=.66, rough=.09); crag(m, (x + r * .8 * math.cos(i * 2.1), .25, z + r * .8 * math.sin(i * 2.1)), (r * .55, r * .5, r * .5), i, 66 + i, 3)
    m.obj('wolfdenStone', ao=.6, reach=.9, smooth=32)
def stump():
    m = Model(73); n = 22; rr = m.r; J = [rr.uniform(-.16, .20) + .22 * math.sin(i / n * TAU * 2 + 1) for i in range(n)]; B = (.36, .27, .19); m.part += 1; H = [(-.3, 2.05), (.0, 1.72), (.22, 1.50), (.6, 1.34), (1.0, 1.27), (1.4, 1.25)]
    flare = [.5 + .5 * math.sin(i / n * TAU * 5 + .7) for i in range(n)]
    def P(i, k, inner=0):
        a = i % n / n * TAU; y, r = H[k]; r = r * (1 + .05 * noise.noise(V((math.cos(a) * 3, y * 1.4, math.sin(a) * 3)))) + (.34 * flare[i % n] * max(0, 1 - max(0, y) / .7) ** 1.8) + .05 * ((i % n) % 2); y = y + J[i % n] * (k == len(H) - 1) + (.0)
        return V((math.cos(a) * (r - inner), y, math.sin(a) * (r - inner)))
    for k in range(len(H) - 1):
        for i in range(n): m.face([P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], [(WOOD[0] + .35 * tri((i + q) / 11), y * .8) for q, y in ((0, H[k][0]), (1, H[k][0]), (1, H[k + 1][0]), (0, H[k + 1][0]))], [mul(B, (.70 if (i + q) % 2 else 1.08) * (.75 + .25 * step(-.1, .5, H[kk][0]))) for q, kk in ((0, k), (1, k), (1, k + 1), (0, k + 1))], V((math.cos((i + .5) / n * TAU), .2, math.sin((i + .5) / n * TAU))))
    k = len(H) - 1; m.part += 1
    for i in range(n): m.face([P(i, k), P(i + 1, k), P(i + 1, k, .26) - Y * .06, P(i, k, .26) - Y * .06], [(.1 + q * .02, w) for q, w in ((0, 0), (1, 0), (1, .2), (0, .2))], (.64, .48, .32), Y)
    m.part += 1; D = lambda i, y, r: V((math.cos(i % n / n * TAU) * r, y, math.sin(i % n / n * TAU) * r))
    for i in range(n):
        a, b = P(i, k, .26) - Y * .06, P(i + 1, k, .26) - Y * .06; c, d = D(i + 1, .55, .80), D(i, .55, .80); m.face([a, b, c, d], [(.2 + q * .02, w) for q, w in ((0, 0), (1, 0), (1, .6), (0, .6))], [mul(B, .62)] * 2 + [mul(B, .20)] * 2, -V((math.cos((i + .5) / n * TAU), 0, math.sin((i + .5) / n * TAU)))); m.face([d, c, V((0, .52, 0))], [(.95, .5)] * 3, (.05, .04, .03), Y)
    log(m, (1.15, .18, .25), (1.95, .34, 1.62), .24, B, 9); M = (.24, .33, .12)
    for i in range(9): a = rr.uniform(0, TAU); q = P(int(a / TAU * n), rr.choice((1, 2, 2, 3))); m.lump(q, (rr.uniform(.22, .42), rr.uniform(.08, .16), rr.uniform(.22, .42)), 2.2, 4, M, CLOTH, bumpy=.5, turn=a)
    m.lump((-1.35, .22, .62), (.85, .55, .80), 2.2, 6, M, CLOTH, bumpy=.35)
    for i in range(6): a = .5 + i * .13; s = len(m.q); lathe(m, (0, 0, 0), [(.02, 0), (.018, .09), (.0, .09)], 6, (.86, .80, .68)); lathe(m, (0, .07, 0), [(.0, 0), (.075, .0), (.06, .035), (0, .055)], 8, (.62, .24, .12)); turned(m, s, rot(at=V((math.cos(a) * 1.78, .05 + .05 * (i % 2), math.sin(a) * 1.78))))
    m.obj('stump', reach=.6)

# ---------- the Stone Circle ----------
def circle():
    m = Model(74)
    for i in range(8): a = i / 8 * TAU; h = 3.6 + (i % 3) * .5; slab(m, (math.cos(a) * 8, 1.7 - h / 2, math.sin(a) * 8), (1.34, h, .80), -a + math.pi / 2, 80 + i, ((i % 3 - 1) * .06, (.07 if i % 2 else -.05)), tint=mul(STONE, .90 if i % 2 else 1))
    # the altar: two courses of cut stone, and a top with ten hollows
    for r, y, h, n in ((1.52, .20, .46, 9), (1.36, .60, .34, 8)):
        for i in range(n): a = (i + (n % 2) * .5) / n * TAU; m.lump((math.cos(a) * r * .72, y, math.sin(a) * r * .72), (r * .62, h, TAU * r / n * .97), 9, 4, mul(STONE, m.r.uniform(.78, .98)), bumpy=.05, turn=-a)
    n = 30; top = .95; m.part += 1; hollow = [V((math.cos(i / 10 * TAU) * .75, 0, math.sin(i / 10 * TAU) * .75)) for i in range(10)]; R = [0, .2, .4, .54, .62, .69, .75, .81, .88, .98, 1.10, 1.22, 1.28]; n = 50
    def P(i, r): p = V((math.cos(i / n * TAU) * r, 0, math.sin(i / n * TAU) * r)); d = min((p - q).length for q in hollow); p.y = top - .05 * step(.125, .085, d) - .05 * step(1.2, 1.29, r) - .018 * (1 if abs(r - .4) < .01 else 0); return p
    for r0, r1 in zip(R, R[1:]):
        for i in range(n): Q = [P(i, r0), P(i + 1, r0), P(i + 1, r1), P(i, r1)]; Q = Q if r0 else [Q[0], Q[2], Q[3]]; m.face(Q, [(.95, .5)] * len(Q), [mul(STONE, 1.05 - 5.5 * (top - p.y)) for p in Q], Y)
    for i in range(n): a = (i + .5) / n * TAU; Q = [P(i, 1.28), P(i + 1, 1.28)]; m.face(Q + [Q[1] - Y * .16, Q[0] - Y * .16], [(.95, .5)] * 4, mul(STONE, .86), V((math.cos(a), 0, math.sin(a))))
    m.obj('circleStone', ao=.75, reach=.7, smooth=34)
def idol():   # a little golden figure, .4 high about its middle, as the original's cone was
    m = Model(75); y = -.2; m.lump((0, y + .03, 0), (.17, .06, .15), 7, 4, (1, 1, 1)); m.lump((0, y + .135, 0), (.13, .17, .10), 2.8, 6, (1, 1, 1)); m.lump((0, y + .285, .004), (.135, .15, .115), 2.6, 6, (1, 1, 1)); m.lump((0, y + .375, 0), (.16, .045, .09), 4, 4, (1, 1, 1)); m.lump((0, y + .268, .060), (.030, .045, .03), 2.4, 3, (1, 1, 1)); m.lump((0, y + .235, .055), (.06, .012, .02), 3, 3, (1, 1, 1))
    for e in (-1, 1): m.lump((e * .062, y + .15, .035), (.035, .13, .05), 2.6, 4, (1, 1, 1)); m.lump((e * .032, y + .298, .054), (.034, .030, .022), 2, 3, (1, 1, 1)); m.ring((e * .070, y + .275, 0), X, .022, .008, (1, 1, 1), n=8); m.lump((e * .03, y + .165, .058), (.05, .03, .03), 2.4, 3, (1, 1, 1))
    m.obj('idolOwn', ao=0)

# ---------- the Dust Flats ----------
def outpost():
    m = Model(76); T = (.66, .50, .34)
    for k in range(14): m.board((0, .06, -2.04 + k * .314), X, Z, 4.4, .30, .10, mul(GREY, 1.05), segs=3, vary=.16)
    def wall(c, along, l, n):
        for k in range(n):
            if m.r.random() < .06: continue
            p = V(c) + V(along) * ((k + .5) / n - .5) * l; m.board(p + Y * m.r.uniform(-.03, .03), Y, along, 2.42, l / n - .014, .045, mul(GREY, m.r.uniform(.85, 1.15)), segs=3, vary=.18)
    wall((0, 1.32, -2.15), X, 4.3, 15); wall((-2.15, 1.32, 0), Z, 4.3, 15); wall((2.15, 1.32, 0), Z, 4.3, 15)
    for x in (-2.12, 2.12):
        for z in (-2.12, 2.12): m.board((x, 1.28, z), Y, X, 2.62, .15, .15, DARK)
        for y in (.75, 1.95): m.board((x * .965, y, 0), Z, Y, 4.2, .10, .06, DARK)
    for y in (.75, 1.95): m.board((0, y, -2.07), X, Y, 4.2, .10, .06, DARK)
    for z in (-2.12, 0, 2.2): m.board((0, 2.56, z), X, Y, 4.7, .13, .09, DARK)
    for k in range(5):   # sheets of wavy iron, rusting
        x0 = -2.5 + k * 1.0; m.sheet(lambda a, b, x0=x0, k=k: V((x0 + a * 1.06, 2.68 - .10 * (b - .5) + .022 * math.sin(a * TAU * 6) + .008 * (k % 2), lerp(-2.5, 2.5, b))), 24, 3, lambda i, j: (.95, .5), mix((.52, .50, .47), RUST, m.r.uniform(.25, .75)), thick=.008, shade=lambda a, b: .86 + .16 * math.sin(a * TAU * 6))
    m.board((-1.2, .80, -1.62), X, Z, 1.4, .70, .05, OAK)
    for x in (-1.82, -.58):
        for z in (-1.90, -1.34): m.board((x, .44, z), Y, X, .72, .07, .07, DARK, segs=1)
    paper(m, (-1.2, .828, -1.6), .40, .30, .2, lines=7); paper(m, (-1.62, .828, -1.7), .26, .34, -.3, lines=6); m.pole([((-.82, .835, -1.5), .006), ((-.68, .835, -1.42), .006)], 5, (.75, .55, .15), col=PLAIN); lathe(m, (-.70, .826, -1.78), [(0, 0), (.055, 0), (.055, .13), (.048, .13), (.045, .01), (0, .01)], 10, (.62, .64, .62))
    S = (.30, .37, .42); m.lump((1.5, 1.06, -1.78), (.80, 1.88, .50), 16, 7, S); m.lump((1.5, 1.06, -1.535), (.70, 1.76, .02), 18, 4, mul(S, 1.12))                                # Ray's locker
    for i in range(4): m.board((1.5, 1.72 - i * .05, -1.520), X, Y, .30, .014, .008, mul(S, .4), segs=1, cham=0, col=PLAIN)
    m.lump((1.25, 1.03, -1.515), (.11, .18, .05), 8, 3, BRASS); [m.lump((1.25, 1.07 - i * .07, -1.487), (.07, .045, .02), 3, 3, (.86, .82, .70)) for i in range(2)]; m.board((1.19, 1.22, -1.515), Y, X, .16, .03, .03, STEEL, segs=1, col=PLAIN)
    for e in (1.85,):
        s = len(m.q); lathe(m, (0, 0, 0), [(.0, 0), (.25, 0), (.26, .25), (.25, .27), (.26, .29), (.26, .56), (.25, .58), (.26, .60), (.25, .86), (.0, .85)], 16, (.28, .36, .42)); turned(m, s, rot(at=(e, .11, 1.15)))
    m.obj('outpost', ao=.6, reach=.7)
def mine():
    m = Model(77); W = (.46, .35, .26)
    for x in (-1.6, 1.6): log(m, (x, -.3, 0), (x * .96, 3.1, 0), .17, W, 9)
    log(m, (-2.1, 3.2, 0), (2.1, 3.22, 0), .18, W, 9)
    for e in (-1, 1): log(m, (e * 1.55, 2.35, .06), (e * .85, 3.06, .06), .09, W, 7); m.lash((e * 1.58, 3.05, 0), Y, .19, 4, .016)
    for k in range(8): m.board((-1.75 + k * .5, 3.45 + .03 * (k % 2), -.35), Z, X, 1.0, .46, .05, GREY)
    for k in range(6): m.board((0, .04, -.2 + k * .55), X, Z, 1.25, .16, .08, GREY, segs=1)                                                                                    # rails for the ore carts
    for e in (-.42, .42): bar(m, (e, .115, -.6), (e, .115, 2.9), .06, RUST)
    m.pole([((1.6, 2.55, .19), .010), ((1.6, 2.35, .30), .010)], 4, TAR, col=PLAIN, cap=False); lathe(m, (1.6, 2.0, .30), [(0, 0), (.08, 0), (.085, .04), (.06, .06), (.07, .14), (.07, .22), (.05, .28), (.07, .29), (.02, .35), (0, .35)], 10, RUST)
    log(m, (3, -.2, 2), (3, 1.62, 2), .065, W, 7); m.board((3, 1.3, 2.075), X, Y, .92, .60, .035, (.80, .66, .46), segs=2); m.board((3.0, 1.31, 2.096), X, Y, .70, .44, .006, PAPER, segs=1, cham=0, col=PLAIN)
    for i in range(6): m.board((3.0 - .04 * (i % 3), 1.46 - i * .055, 2.1), X, Y, .52 - .08 * (i % 3), .012, .004, (.28, .26, .28), segs=1, cham=0, col=PLAIN)
    m.obj('mine', reach=.8); hole('mineGlow', 3.5, 3.9, (0, 1.4, -.55))
def bottle():
    m = Model(78); G = (.30, .62, .48); s = len(m.q); lathe(m, (0, 0, 0), [(0, -.19), (.10, -.19), (.125, -.17), (.13, .02), (.12, .08), (.055, .15), (.045, .22), (.055, .225), (.055, .245), (0, .245)], 14, G); lathe(m, (0, .24, 0), [(.040, 0), (.044, .05), (0, .05)], 10, (.60, .44, .28), WOOD); m.lump((0, -.02, .0), (.14, .22, .14), 3, 4, (.70, .64, .48)); turned(m, s, rot(x=1.3, z=.4, at=(0, .12, 0))); m.obj('bottleShine', ao=.2)
def giant():   # something enormous, long ago: you can walk in between its ribs
    m = Model(79); K = mul(BONE, 1.0); sp = lambda z: 6.15 - .012 * z * z * (z > 0) - .020 * z * z * (z < 0)
    for i in range(-3, 4):
        for s in (1, -1):
            z = i * 2.6; k = 1 - .012 * i * i; j = m.r.uniform(-.1, .1); broken = (i, s) in ((-2, 1), (3, -1)); y = sp(z); P = [((s * .22, y - .05, z), .24), ((s * 1.5 * k, y - .02, z + .05), .25), ((s * 2.75 * k, y - .75, z + .12 + j), .24), ((s * 3.6, 3.9, z + .16 + j), .225), ((s * 3.95, 2.1, z + .12 + j), .21), ((s * 3.86, .5, z + j), .18), ((s * 3.62, -.6, z - .1 + j), .13)]
            if broken: P = P[:3] + [((s * 3.25, 4.45, z + .15 + j), .23)]; m.pole([((s * 3.95, 1.75, z + .12), .20), ((s * 3.88, .5, z), .18), ((s * 3.62, -.6, z - .1), .13)], 8, K, col=PLAIN, rough=.07)
            m.pole(P, 8, K, col=PLAIN, rough=.06)
    for i in range(23):   # the backbone, sinking into the sand at the tail
        z = 8.6 - i * .92; y = sp(z); q = 1 - max(0, i - 15) * .07; tail = max(0, -z - 8.2); y -= tail * 1.15; m.lump((0, y, z), (.62 * q, .58 * q, .74 * q), 3.2, 3, K, PLAIN, bumpy=.10); m.lump((0, y + .52 * q, z - .10), (.14 * q, .80 * q, .42 * q), 3, 2, mul(K, .95), PLAIN, bumpy=.12)
        for e in (-1, 1): m.lump((e * .42 * q, y + .06, z), (.50 * q, .14 * q, .28 * q), 2.8, 2, mul(K, .95), PLAIN)
    for i in range(6): t = (i + .5) / 6; p = V((0, 5.2, 9.3)).lerp(V((0, 1.9, 10.35)), t) + V((0, .25 * math.sin(t * 3.1), .35 * math.sin(t * 3.1))); m.lump(p, (.56, .56, .62), 3, 3, K, PLAIN, bumpy=.10); m.lump(p + V((0, .16, -.36)), (.14, .26, .50), 2.8, 3, K, PLAIN)
    m.lump((0, 1.30, 11.5), (2.7, 1.75, 2.9), 2.7, 12, K, PLAIN, bumpy=.10); m.lump((0, .95, 13.5), (1.75, 1.25, 3.1), 3.0, 10, K, PLAIN, bumpy=.09); m.lump((0, .95, 14.75), (1.55, .85, 1.2), 2.8, 7, K, PLAIN, bumpy=.08)     # the skull
    for e in (-1, 1):
        m.lump((e * .92, 1.62, 12.45), (.72, .74, .62), 2.1, 7, (.07, .06, .05), PLAIN); m.lump((e * .90, 2.06, 12.35), (1.0, .30, .86), 2.6, 5, K, PLAIN, bumpy=.12); m.lump((e * .30, 1.36, 15.12), (.26, .20, .22), 2.1, 4, (.08, .07, .06), PLAIN); m.lump((e * 1.22, .75, 12.3), (.42, .40, 2.1), 2.6, 6, K, PLAIN, bumpy=.10)
        m.pole([((e * 1.0, 2.0, 10.9), .36), ((e * 1.55, 2.75, 10.55), .30), ((e * 2.1, 3.15, 10.75), .21), ((e * 2.45, 3.30, 11.4), .12), ((e * 2.5, 3.28, 12.0), .03)], 9, mul(K, .82), col=PLAIN, rough=.04)
        m.lump((e * .62, .22, 13.6), (.30, .42, 3.2), 3, 7, mul(K, .94), PLAIN, bumpy=.10)
        for i in range(7): z = 12.9 + i * .34; x = e * (.80 - .035 * i); m.pole([((x, .62, z), .085), ((x * 1.02, .40, z + .02), .065), ((x, .16, z + .05), .012)], 6, (.92, .88, .76), col=PLAIN)
    m.obj('giant', ao=.7, reach=1.0)

# ---------- Frostpeak ----------
def cabin():
    m = Model(81); L = (.47, .34, .235)
    for k in range(17): m.board((0, .06, -2.56 + k * .32), X, Z, 5.3, .31, .11, OAK, segs=3)
    for i in range(6):
        y = .24 + i * .46; o = .14 * (i % 2)
        log(m, (-2.98 + o, y, -2.6), (2.98 - o, y, -2.6), .238, L, 9)
        for x in (-2.6, 2.6): log(m, (x, y + .012, -2.98 + .14 - o), (x, y + .012, 2.98 - .14 + o), .238, L, 9)
        for e in (-1, 1): log(m, (e * 1.1, y, 2.6), (e * (2.98 - o), y, 2.6), .238, L, 9)
    roof = lambda z: 4.40 - .55 * abs(z)
    for x in (-2.6, 2.6):
        for i in range(4): y = 3.0 + i * .42; w = (4.16 - y) / .55; log(m, (x, y, -w), (x, y, w), .225, L, 8)
    for x in (-2.6, 2.6):   # boards behind the logs, up to the roof
        for k in range(16): z = -2.35 + k * .3133; h = 4.32 - .55 * abs(z) - 2.7; m.board((x * .965, 2.7 + h / 2, z), Y, Z, h, .31, .03, mul(OAK, .7), segs=1, cham=0)
    for e in (-1, 1): m.board((e * 1.07, 1.28, 2.6), Y, Z, 2.56, .46, .10, DARK)
    log(m, (-1.3, 2.66, 2.6), (1.3, 2.66, 2.6), .20, L, 9); log(m, (-3.15, 4.14, 0), (3.15, 4.14, 0), .15, L, 8)
    for s in (-1, 1):
        log(m, (-3.15, 3.22, s * 1.65), (3.15, 3.22, s * 1.65), .13, L, 8); D = V((0, -.55 * 1, s)).normalized(); N = V((0, 1, s * .55)).normalized()
        for k in range(13): m.board(V((-3.02 + k * .503, 0, 0)) + V((0, 4.40, 0)) + D * 1.86 + N * (.02 + .035 * (k % 2)), D, X, 3.78, .52, .045, GREY, segs=2)
        # snow lies thick on it, and hangs over the edge
        def snow(a, b, s=s): x = lerp(-3.28, 3.28, a); q = lerp(-.02, 3.86, b); lip = step(.90, 1, b); side = step(.04, 0, a) + step(.96, 1, a); t = (.24 + .07 * noise.noise(V((x * .7, q * .9, s * 4)))) * (1 - .75 * lip * lip) * (1 - .8 * side); return V((x, 4.40, 0)) + D * q + N * (.075 + t) - Y * (.10 * lip) + V((0, 0, 0))
        m.sheet(snow, 18, 9, lambda i, j: (.95, .5), (.93, .955, 1), thick=.02)
        for k in range(22): x = -3.15 + k * .3 + m.r.uniform(-.1, .1); p = V((x, 4.40, 0)) + D * 3.84 + N * .05; m.pole([(p, .028), (p - Y * m.r.uniform(.12, .42), .003)], 5, (.80, .90, .98), col=PLAIN, cap=False)
    # the stove: its fire is cabinGlow
    m.lump((1.7, .60, -1.82), (.88, .86, .74), 9, 6, TAR); m.lump((1.7, 1.06, -1.82), (.98, .07, .84), 12, 4, mul(TAR, 1.3)); m.ring((1.7, 1.10, -1.82), Y, .18, .014, mul(TAR, 1.5), n=14)
    for x in (1.36, 2.04):
        for z in (-2.1, -1.54): m.pole([((x, .10, z), .04), ((x, .24, z), .05)], 6, TAR, col=PLAIN)
    for x in (1.52, 1.64, 1.76, 1.88): bar(m, (x, .30, -1.418), (x, .62, -1.418), .026, mul(TAR, 1.2))
    for a, b in (((1.40, .28, -1.42), (2.0, .28, -1.42)), ((1.40, .64, -1.42), (2.0, .64, -1.42)), ((1.40, .28, -1.42), (1.40, .64, -1.42)), ((2.0, .28, -1.42), (2.0, .64, -1.42))): bar(m, a, b, .05, mul(TAR, 1.3))
    m.lump((2.06, .48, -1.40), (.04, .10, .05), 4, 3, BRASS); m.pole([((1.7, 1.08, -1.95), .12), ((1.7, 2.9, -1.95), .12), ((1.7, 4.55, -1.95), .12)], 10, mul(TAR, 1.2), col=PLAIN); lathe(m, (1.7, 4.55, -1.95), [(.20, 0), (.02, .16), (0, .16)], 10, mul(TAR, 1.2)); lathe(m, (1.45, 1.10, -1.75), [(0, 0), (.12, 0), (.13, .10), (.09, .15), (.03, .16), (.03, .19), (0, .19)], 12, (.40, .20, .12))
    m.board((-1.6, .81, -1.92), X, Z, 1.34, .74, .06, OAK); [m.board((x, .44, z), Y, X, .72, .08, .08, DARK, segs=1) for x in (-2.16, -1.04) for z in (-2.2, -1.64)]
    book(m, (-1.55, .842, -1.85), -.2); paper(m, (-1.95, .842, -1.95), .24, .32, .35, lines=6); lathe(m, (-1.18, .84, -2.08), [(0, 0), (.04, 0), (.042, .10), (.036, .13), (.0, .13)], 9, (.88, .84, .70))
    s = len(m.q); crate(m, (0, 0, 0), (.92, .42, .62), mul(OAK, .95)); turned(m, s, rot(at=(-2.0, .11, .6))); m.lump((-2.0, .60, .6), (.80, .10, .54), 2.8, 5, (.46, .36, .27), CLOTH, bumpy=.25)                                  # the chest, with a fur on it
    m.sheet(lambda a, b: V((.25 + (a - .5) * 1.9 * (1 + .10 * math.sin(b * 9)), .135 + .018 * noise.noise(V((a * 6, b * 6, 2))), .35 + (b - .5) * 1.45 * (1 + .12 * math.sin(a * 8 + 1)))), 12, 9, lambda i, j: (STRAW[0] + .3 * tri(i / 6), j * .2), (.52, .40, .30), both=False)
    m.board((-1.5, 1.75, -2.26), X, Z, 1.5, .26, .04, OAK)                                                                                                                                                         # a shelf of jars
    for i in range(5): lathe(m, (-2.05 + i * .27, 1.77, -2.26), [(0, 0), (.07, 0), (.075, .16), (.05, .19), (.055, .20), (.055, .235), (0, .235)], 10, m.r.choice(((.50, .30, .18), (.62, .56, .42), (.34, .42, .34), (.60, .22, .14))))
    m.pole([((2.28, 2.1, -.2), .02), ((2.28, 2.1, .9), .02)], 6, OAK); m.sheet(lambda a, b: V((2.22 + .05 * math.sin(a * 8) * b, 2.1 - b * (1.05 + .12 * math.sin(a * 7)), -.12 + a * .95)), 8, 6, lambda i, j: (STRAW[0] + .25 * tri(i / 4), j * .25), (.40, .31, .24))                                                                                # a fur hung up to dry
    m.obj('cabinIn', ao=.55, reach=.8)
    g = Model(82); g.lump((1.7, .46, -1.44), (.56, .32, .03), 6, 6, (1, .46, .10), shade=lambda p: .75 + .5 * noise.noise(p * 14)); g.obj('cabinGlow', ao=0)
def hut():
    m = Model(83)
    def wall(c, along, l, n):
        for k in range(n): p = V(c) + V(along) * ((k + .5) / n - .5) * l; m.board(p + Y * m.r.uniform(-.02, .03), Y, along, 2.2, l / n - .010, .05, GREY, segs=2, vary=.16)
    wall((0, 1.1, -1.3), X, 2.6, 10); wall((-1.3, 1.1, 0), Z, 2.6, 10); wall((1.3, 1.1, 0), Z, 2.6, 10)
    for x in (-1.26, 1.26): [m.board((x, 1.1, z), Y, X, 2.24, .11, .11, DARK) for z in (-1.26, 1.26)]; [m.board((x * .97, y, 0), Z, Y, 2.5, .09, .05, DARK) for y in (.6, 1.7)]
    m.board((0, 2.16, 1.28), X, Y, 2.7, .12, .08, DARK); [m.board((-1.4 + k * .35, 2.26, 0), Z, X, 3.1, .34, .045, GREY) for k in range(9)]
    def snow(a, b): e = min(1, 8 * min(a, 1 - a, b, 1 - b)); x, z = lerp(-1.62, 1.62, a), lerp(-1.62, 1.62, b); return V((x, 2.28 + (.26 + .10 * noise.noise(V((x, z, 3)))) * e ** .5, z))
    m.sheet(snow, 14, 14, lambda i, j: (.95, .5), (.93, .955, 1), thick=.02)
    for k in range(9): x = -1.45 + k * .36; m.pole([((x, 2.26, 1.58), .022), ((x, 2.26 - m.r.uniform(.1, .34), 1.58), .003)], 5, (.80, .90, .98), col=PLAIN, cap=False)
    m.lump((-.35, .22, -.55), (.62, .42, .42), 8, 4, OAK, WOOD); s = len(m.q); paper(m, (0, 0, 0), .50, .36, 0, lines=7); turned(m, s, rot(x=1.2, at=(-.7, .95, -1.2))); m.board((-.7, .80, -1.2), X, Z, .62, .12, .03, OAK, segs=1); [m.pole([((.9, .05, -1.1 + i * .05), .016), ((1.15, 1.7, -1.2 + i * .05), .009)], 5, OAK) for i in range(2)]
    lathe(m, (.72, .0, .75), [(0, .01), (.15, .01), (.19, .32), (.178, .32), (.145, .03)], 12, STEEL); m.ring((.72, .34, .75), X, .18, .007, TAR, n=14); m.obj('hutIn', reach=.8)
def icehole():
    m = Model(84); n = 26; rr = [1.0 + .05 * math.sin(i * 1.9) + .04 * math.sin(i * 4.7 + 1) for i in range(n)]; m.part += 1; D = lambda i, r, y: V((math.cos(i % n / n * TAU) * r, y, math.sin(i % n / n * TAU) * r)); I = (.80, .92, 1)
    for i in range(n):
        a, b = rr[i], rr[(i + 1) % n]; m.face([V((0, .035, 0)), D(i, a, .035), D(i + 1, b, .035)], [(.95, .5)] * 3, [(.020, .075, .115), (.05, .17, .23), (.05, .17, .23)], Y); m.face([D(i, a, .035), D(i + 1, b, .035), D(i + 1, b + .03, .085), D(i, a + .03, .085)], [(.95, .5)] * 4, (.45, .70, .82), -D(i, 1, 0)); m.face([D(i, a + .03, .085), D(i + 1, b + .03, .085), D(i + 1, b + .32, .012), D(i, a + .32, .012)], [(.95, .5)] * 4, [I, I, (.88, .94, 1), (.88, .94, 1)], Y)
    for i in range(9): a = i * .72 + .4; q = 1.32 + .1 * (i % 3); m.lump((math.cos(a) * q, .06, math.sin(a) * q), (m.r.uniform(.12, .30), m.r.uniform(.10, .2), m.r.uniform(.12, .26)), 7, 2, I, bumpy=.5, turn=a)
    m.obj('iceholeIn', ao=.4)
def crystal(m, p, d, l, r, tint):
    """a six-sided crystal growing from p towards d"""
    p, d = V(p), V(d).normalized(); a = d.orthogonal().normalized(); b = d.cross(a); m.part += 1; o = m.r.uniform(0, 1); R = [(0, .80), (.70, 1), (1, 0)]; pt = lambda i, k: p + d * l * R[k][0] * (1 + .06 * math.sin(i * 2 + o * 9) * (k == 1)) + (a * math.cos((i + o) / 6 * TAU) + b * math.sin((i + o) / 6 * TAU)) * r * R[k][1]
    for i in range(6):
        w = m.r.uniform(.80, 1.12); out = a * math.cos((i + .5 + o) / 6 * TAU) + b * math.sin((i + .5 + o) / 6 * TAU); m.face([pt(i, 0), pt(i + 1, 0), pt(i + 1, 1), pt(i, 1)], [(.95, .5)] * 4, [mul(tint, .42 * w)] * 2 + [mul(tint, w)] * 2, out); m.face([pt(i, 1), pt(i + 1, 1), p + d * l], [(.95, .5)] * 3, [mul(tint, w)] * 2 + [mul(tint, 1.25 * w)], out + d * .5)
def crystals():   # seen between the rocks of the cave-in: they point out of the dark, along +x
    m = Model(85); C = ((.42, .86, 1), (.52, .92, 1), (.34, .76, .96))
    for y, z, k in ((1.2, -1.4, 1.1), (2.3, 1.2, 1.0), (.6, .5, .85), (3.1, -.5, .8)):
        for i in range(7): a = i * 2.4; s = .25 + .07 * (i % 3); crystal(m, (.10, y + math.sin(a) * .22 * k, z + math.cos(a) * .22 * k), (1, math.sin(a) * .75, math.cos(a) * .75) if i else (1, .25, 0), (1.15 if not i else .55 + .2 * (i % 3)) * k, (.15 if not i else .06 + .02 * (i % 3)) * k, C[i % 3])
    m.obj('crystalsShine', ao=.2, smooth=8); s = Model(86); n = len(s.q); hole_ = None
    for i in range(14):
        a, b = (q / 14 * TAU for q in (i, i + 1)); P = lambda t, k: V((.16, 2.2 + math.sin(t) * 2.4 * k, math.cos(t) * 2.4 * k)); s.face([V((.16, 2.2, 0)), P(a, .6), P(b, .6)], [(.95, .5)] * 3, (.012, .05, .075), X); s.face([P(a, .6), P(a, 1.05), P(b, 1.05), P(b, .6)], [(.95, .5)] * 4, [(.012, .05, .075), BLACK, BLACK, (.012, .05, .075)], X)
    s.obj('cavernGlow', ao=0)
def fallen():   # a mast like the radio tower's, blown down, and what is left of a camp
    m = Model(87); s = len(m.q); mast(m, 1.34, 4, .26, .02, ladder=False); turned(m, s, rot(z=-1.149, at=(-2.4, .12, 0))); s = len(m.q); mast(m, 1.2, 2, .36, .03, ladder=False); turned(m, s, rot(z=-.10, at=(2.85, -.1, 0)))
    s = len(m.q); pr = [(0, 0), (.35, .04), (.70, .16), (1.0, .34), (1.2, .52)]; lathe(m, (0, 0, 0), pr, 18, (.84, .85, .84), flip=True, wob=.06); lathe(m, (0, -.02, 0), [(r, y - .015) for r, y in pr], 18, (.60, .62, .62), wob=.06); turned(m, s, rot(x=.35, z=-.75, at=(4.1, .42, 1.5)))
    for i in range(8): a = i * .8; c = V((math.cos(a) * 2.2 - 4, .16 + (i % 2) * .16, math.sin(a) * 2.2 + 3)); d = V((math.cos(a + 1.5), .05 * (i % 3 - 1), -math.sin(a + 1.5))); log(m, c - d * 1.3, c + d * 1.3, .115, (.42, .32, .24), 7)
    for a, b in (((1.2, 1.75, .2), (2.2, .05, 2.4)), ((.2, 1.3, -.1), (-1.0, .04, -1.8))): m.pole([(a, .014), (V(a).lerp(V(b), .5) - Y * .22, .014), (b, .014)], 4, TAR, col=PLAIN, cap=False)
    m.obj('fallen')

# ---------- things that stand about ----------
def rowboat():
    m = Model(88); hull(m, 3.6, 1.5, .62, 5, (.50, .37, .28), 7, gone=[(3, -1, .30, .47), (4, -1, .34, .52)], bench=3); turned(m, 0, rot(z=.5, at=(0, .15, 0)))
    for x, y, t in ((1.6, .09, .4), (1.95, .05, .1)):
        s = len(m.q); m.pole([((0, 0, -1.25), .022), ((0, 0, .75), .026)], 6, (.72, .58, .42)); m.board((0, 0, 1.08), Z, X, .72, .16, .022, (.66, .20, .14), segs=2); turned(m, s, rot(x=.03, y=t, at=(x, y, .5)))
    m.obj('rowboat')
def treasure():
    """the chest's box stands on 0; its lid turns about the back edge, at 0 of its own"""
    m = Model(89); G = (.80, .58, .20); W = (.56, .36, .22); w, d = .50, .325
    for k in range(3):
        y = .09 + k * .155
        for e in (-1, 1): m.board((0, y, e * (d - .02)), X, Y, w * 2, .15, .04, W); m.board((e * (w - .02), y, 0), Z, Y, d * 2 - .08, .15, .04, W)
    m.board((0, .03, 0), X, Z, w * 2 - .06, d * 2 - .06, .03, mul(W, .5), segs=1); m.part += 1; m.face([V((x, .40, z)) for x, z in ((-.46, -.285), (.46, -.285), (.46, .285), (-.46, .285))], [(.95, .5)] * 4, (.10, .07, .04), Y)
    for i in range(46): a = m.r.uniform(0, TAU); x, z = m.r.uniform(-.34, .34), m.r.uniform(-.19, .19); m.pole([((x, .405, z), .006), ((x + math.cos(a) * .10, .405 + m.r.uniform(.01, .045), z + math.sin(a) * .08), .004)], 3, (.86, .72, .42), col=STRAW, cap=False)
    def straps(y0, y1, z, out):
        for x in (-.36, .36): m.board((x, (y0 + y1) / 2, z), Y, X, y1 - y0, .085, .016, G, segs=1, cham=.003, col=PLAIN); [m.nail((x, lerp(y0, y1, q), z + out * .008), Z * out, .014) for q in (.15, .5, .85)]
    straps(0, .485, d + .006, 1); straps(0, .485, -d - .006, -1)
    for e in (-1, 1):
        for y in (.03, .455): m.board((0, y, e * (d + .006)), X, Y, w * 2 + .02, .055, .014, G, segs=1, cham=.003, col=PLAIN); m.board((e * (w + .006), y, 0), Z, Y, d * 2 + .02, .055, .014, G, segs=1, cham=.003, col=PLAIN)
        m.ring((e * (w + .022), .27, 0), X, .075, .013, G, n=12)
    m.lump((0, .40, d + .014), (.17, .17, .03), 5, 4, G); m.lump((0, .395, d + .031), (.026, .05, .01), 3, 3, (.05, .04, .03)); m.obj('chestBox')
    m = Model(90); n = 6; A = [(lambda t: V((0, .02 + math.sin(t) * .20, d - math.cos(t) * d)))(math.pi * i / n) for i in range(n + 1)]
    for i in range(n): a, b = A[i], A[i + 1]; t = (b - a).normalized(); m.board((a + b) / 2, X, t, w * 2, (b - a).length + .012, .035, W)
    for x in (-.36, .36):
        for i in range(n): a, b = A[i], A[i + 1]; N = V((0, -(b - a).z, (b - a).y)).normalized() * -1; N = N if N.y > 0 else -N; m.board((a + b) / 2 + N * .024 + X * x, (b - a).normalized(), X, (b - a).length + .02, .085, .014, G, segs=1, cham=.002, col=PLAIN)
    for e in (-1, 1):
        m.part += 1
        for i in range(n): m.face([V((e * (w - .03), .02, d)), A[i] + X * e * (w - .03), A[i + 1] + X * e * (w - .03)], [(.1, 0), (.1 + A[i].z * .3, .2), (.1 + A[i + 1].z * .3, .2)], mul(W, .9), X * e)
    m.part += 1; m.face([V((x, .022, z)) for x, z in ((-.46, .03), (.46, .03), (.46, d * 2 - .03), (-.46, d * 2 - .03))], [(.95, .5)] * 4, (.10, .07, .05), -Y); m.lump((0, -.005, d * 2 + .020), (.11, .15, .025), 5, 4, G); m.obj('chestLid')
def pack(name, C, torn):
    m = Model(91); m.lump((0, .34, 0), (.58, .66, .34), 4.5, 8, C, CLOTH, bumpy=.10); m.lump((0, .56, .03), (.56, .24, .40), 3.2, 6, mul(C, .82), CLOTH, bumpy=.08); m.lump((0, .27, .20), (.40, .30, .14), 4.5, 5, mul(C, .92), CLOTH, bumpy=.08); m.lump((0, .37, .225), (.42, .10, .14), 3.5, 4, mul(C, .75), CLOTH)
    s = len(m.q); m.pole([((-.36, 0, 0), .10), ((0, 0, 0), .105), ((.36, 0, 0), .10)], 12, (.60, .54, .40), col=CLOTH); m.lash((-.2, 0, 0), X, .108, 2); m.lash((.2, 0, 0), X, .108, 2); turned(m, s, rot(at=(0, .78, -.02)))
    for x in (-.15, .15): m.board((x, .46, .265), Y, X, .34, .045, .012, (.30, .22, .15), segs=2, col=PLAIN); m.lump((x, .42, .275), (.06, .05, .02), 6, 3, BRASS); m.pole([((x * 1.1, .62, -.16), .022), ((x * 1.35, .42, -.28), .022), ((x * 1.2, .12, -.20), .020)], 5, mul(C, .6), col=CLOTH)
    if torn: turned(m, 0, rot(x=-1.25, y=.3, z=.15, at=(0, .20, .1))); paper(m, (.5, .03, .3), .4, .3, .5, lines=6); paper(m, (.15, .03, .62), .22, .3, -.4, lines=5)
    m.obj(name)
def strongbox():   # Tomas's box and its lid, then his whistle box
    W = (.46, .30, .19); I = (.30, .31, .33); m = Model(92)
    for k in range(3):
        y = .075 + k * .15
        for e in (-1, 1): m.board((0, y, e * .255), X, Y, .80, .145, .04, W); m.board((e * .38, y, 0), Z, Y, .47, .145, .04, W)
    for y in (.10, .36):
        for e in (-1, 1): m.board((0, y, e * .281), X, Y, .84, .06, .014, I, segs=1, cham=.003, col=PLAIN); m.board((e * .406, y, 0), Z, Y, .58, .06, .014, I, segs=1, cham=.003, col=PLAIN); [m.nail((x, y, e * .288), Z * e, .012) for x in (-.36, -.12, .12, .36)]
    m.part += 1; m.face([V((x, .36, z)) for x, z in ((-.36, -.235), (.36, -.235), (.36, .235), (-.36, .235))], [(.95, .5)] * 4, (.07, .05, .04), Y)
    for x in (-.22, 0, .22):
        m.lump((x, .25, .298), (.155, .155, .04), 2.2, 6, BRASS); m.ring((x, .25, .312), Z, .058, .007, mul(BRASS, 1.35), n=12); m.board((x, .28, .320), Y, X, .05, .012, .006, TAR, segs=1, cham=0, col=PLAIN)
        for i in range(8): a = i / 8 * TAU; m.lump((x + math.cos(a) * .070, .25 + math.sin(a) * .070, .306), (.014, .014, .02), 3, 2, mul(BRASS, .7))
    m.obj('tomasBox'); m = Model(93); [m.board((0, 0, -.20 + k * .2), X, Z, .84, .195, .07, W) for k in range(3)]; [m.board((x, .038, 0), Z, X, .60, .06, .012, I, segs=1, cham=.003, col=PLAIN) for x in (-.3, .3)]; m.board((0, .046, 0), X, Z, .86, .10, .014, I, segs=1, cham=.003, col=PLAIN); m.obj('tomasLid')
    m = Model(94); [m.board((0, .06 + k * .118, e * .137), X, Y, .42, .115, .022, OAK, segs=1) for k in range(2) for e in (-1, 1)]; [m.board((e * .198, .12, 0), Z, Y, .25, .235, .022, OAK, segs=1) for e in (-1, 1)]; m.part += 1; m.face([V((x, .17, z)) for x, z in ((-.19, -.13), (.19, -.13), (.19, .13), (-.19, .13))], [(.95, .5)] * 4, (.08, .06, .05), Y); m.lump((0, .125, .155), (.11, .11, .025), 2.2, 5, BRASS); [m.board((x, .12, .151), Y, X, .235, .03, .008, BRASS, segs=1, cham=0, col=PLAIN) for x in (-.15, .15)]; m.obj('whistleBox')
    m = Model(95); [m.board((0, 0, -.08 + k * .16), X, Z, .44, .158, .045, OAK, segs=1) for k in range(2)]; [m.board((x, .026, 0), Z, X, .32, .03, .008, BRASS, segs=1, cham=0, col=PLAIN) for x in (-.15, .15)]; m.obj('whistleLid')
def cairn():
    m = Model(96)
    for i, (p, s) in enumerate((((0, .16, 0), (.46, .20, .42)), ((-.30, .12, .24), (.20, .13, .18)), ((.34, .11, -.2), (.18, .12, .20)), ((.12, .44, -.04), (.32, .15, .28)), ((-.06, .68, .03), (.22, .13, .20)), ((.02, .86, .0), (.12, .08, .11)))): crag(m, p, s, i * 1.3, 90 + i, 3)
    m.obj('cairnStone', ao=.8, reach=.3, smooth=32); g = Model(97); crystal(g, (.28, .24, .22), (0, 1, .1), .20, .075, (.50, .86, 1)); crystal(g, (.33, .24, .20), (.4, 1, 0), .13, .05, (.42, .80, 1)); g.obj('blueShine', ao=0, smooth=8)
def dug():   # where Scout dug: a hole and the heap beside it
    m = Model(98); D = (.30, .205, .13); n = 18; m.part += 1; H = [(0, .012), (.26, .016), (.44, .05), (.56, .11), (.72, .065), (.90, .0)]; at = lambda i, r, y: V((math.cos(i % n / n * TAU) * r * (1 + .10 * math.sin(i % n * 1.7)), y + .035 * noise.noise(V((i % n, r * 7, 1))) * (.1 < r < .85), math.sin(i % n / n * TAU) * r * (1 + .10 * math.sin(i % n * 1.7))))
    for (r0, y0), (r1, y1) in zip(H, H[1:]):
        for i in range(n): Q = [at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r1, y1), at(i, r1, y1)]; Q = Q if r0 else [Q[0], Q[2], Q[3]]; m.face(Q, [(STRAW[0] + .2 + p.x * .1, p.z * .3) for p in Q], [mul(D, .30 + .85 * step(.1, .55, math.hypot(p.x, p.z))) for p in Q], Y)
    m.lump((.98, .06, .22), (.95, .42, .80), 2.2, 8, D, STRAW, bumpy=.35); [m.lump((.98 + m.r.uniform(-.5, .5), .10 + m.r.uniform(0, .12), .22 + m.r.uniform(-.42, .42)), (.12, .09, .11), 2.4, 3, mul(D, m.r.uniform(.7, 1.2)), STRAW, bumpy=.6) for i in range(12)]; m.obj('dug', reach=.3)

ALL = dict(wreck=wreck, washed=washed, supplies=supplies, tent=tent, campdesk=campdesk, balloon=balloon, mooring=mooring, arrow=arrow, tower=tower, radio=radio, dish=dish, crags=crags, den=den, wolfden=wolfden, stump=stump, circle=circle, idol=idol, outpost=outpost, mine=mine, bottle=bottle, giant=giant, cabin=cabin, hut=hut, icehole=icehole, crystals=crystals, fallen=fallen, rowboat=rowboat, treasure=treasure, pack=lambda: pack('pack', (.62, .16, .11), 0), raypack=lambda: pack('raypack', (.27, .38, .21), 1), strongbox=strongbox, cairn=cairn, dug=dug)
only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else list(ALL)
for k in only: ALL[k]()
for o in made: print('MODEL', o.name, len(o.data.vertices), 'verts', len(o.data.polygons), 'triangles', [round(x, 2) for x in o.dimensions])
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_texcoords=True, export_yup=True, export_animations=False, use_visible=False)
print('WROTE', OUT, os.path.getsize(OUT))
