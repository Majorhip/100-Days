# The trees and plants of the north Queensland coast, built in Blender.
#
#   ../../downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P tools/nature/trees.py [-- --nopics]
#
# Needs tools/nature/textures.mjs to have run first. Writes assets/nature/game/trees.glb, and tools/nature/pics/*.png:
# pictures of the whole trees, for the ones far away (then run textures.mjs --far).
#
# What grows where, and what it looks like, is in BUILD-NOTES.md. Real trees are taller: these are about half size, so that
# their crowns are still in view when you walk under them.
# Leaves are flat cards. Texture coordinates with u of 2 or more mean bark (src/gfx/nature.js).
# Blender is Z up; the glTF export turns it to the game's Y up (x, y, z) -> (x, z, -y).
import bpy, math, random, os, sys
from mathutils import Vector, Matrix
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); PICS = os.path.join(ROOT, 'tools', 'nature', 'pics')
OUT = os.path.join(ROOT, 'assets', 'nature', 'game', 'trees.glb')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
from kit import Build, picture
bpy.ops.wm.read_factory_settings(use_empty=True)
V = Vector; UP = V((0, 0, 1)); tau = math.tau

# where things are on leaves.webp, (u0, v0, u1, v1), v from the bottom
def box(x, y, w, h, i=5): return ((x + i) / 1024, 1 - (y + h - i) / 1024, (x + w - i) / 1024, 1 - (y + i) / 1024)
GUM = box(0, 0, 512, 430); NEEDLE = box(512, 0, 512, 455); BROAD = box(0, 512, 512, 512, 12); ROSE = box(512, 512, 256, 256, 8); FAN = box(768, 512, 256, 256, 4); FERN = box(512, 768, 512, 128, 3); STRAP = box(512, 896, 512, 128, 3)
PAPER, SMOOTH, STOCK, FURROW = 0, 1, 2, 3   # columns of bark3.webp

def limb(b, path, sides, col, vs=.4, tint=(1, 1, 1)):
    """a trunk, branch or root along path = [(centre, radius, shade)], with bark from column col"""
    P = [(V(p), r, s) for p, r, s in path]; n = len(P); up = None; L = 0; rings = []
    for k, (p, r, s) in enumerate(P):
        d = (P[min(k + 1, n - 1)][0] - P[max(k - 1, 0)][0]).normalized()
        if up is None: up = d.orthogonal().normalized() if abs(d.z) < .9 else V((1, 0, 0))
        up = (up - d * up.dot(d)).normalized(); e = d.cross(up); L += (p - P[k - 1][0]).length if k else 0; ring = []
        for i in range(sides + 1):
            t = i / sides * tau; q = up * math.cos(t) + e * math.sin(t); ring.append((p + q * r, (2 + (col + .02 + .96 * i / sides) / 4, L * vs), q, tuple(c * s for c in tint)))
        rings.append(ring)
    for k in range(n - 1):
        for i in range(sides):
            q = [rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i]]; b.quad([x[0] for x in q], [x[1] for x in q], [x[2] for x in q], [x[3] for x in q])

def curve(a, m, z, n):   # n + 1 points on the bend from a to z, by way of m
    a, m, z = V(a), V(m), V(z); return [a * (1 - t) ** 2 + m * 2 * t * (1 - t) + z * t * t for t in (i / n for i in range(n + 1))]
def taper(pts, r0, r1, s0=1, s1=1): n = len(pts) - 1; return [(p, r0 + (r1 - r0) * i / n, s0 + (s1 - s0) * i / n) for i, p in enumerate(pts)]

def leaves(b, P, uv, nors, shade, tint): b.quad(P, uv, nors, [tuple(c * shade(p) for c in tint) for p in P])
def hang(b, c, face, w, h, bx, centre, shade, tint, tilt=0):
    """a spray of leaves that hangs down from c, seen from face (a level direction). tilt: how far its foot swings out"""
    face = V((face.x, face.y, 0)).normalized(); s = V((-face.y, face.x, 0)) * w / 2; dn = V((0, 0, -h)) + face * h * tilt; u0, v0, u1, v1 = bx; up = V((0, 0, h * .06))
    P = [c + dn - s, c + dn + s, c + up + s, c + up - s]; leaves(b, P, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [(p - centre).normalized() + V((0, 0, .35)) for p in P], shade, tint)
def clump(b, c, nrm, size, bx, rnd, centre, shade, tint):
    """a flat clump of leaves at c, facing nrm. Its light comes from the whole crown's roundness"""
    nrm = nrm.normalized(); a = nrm.orthogonal().normalized(); a.rotate(Matrix.Rotation(rnd.uniform(0, tau), 3, nrm)); e = nrm.cross(a); u0, v0, u1, v1 = bx; s = size / 2
    P = [c - a * s - e * s, c + a * s - e * s, c + a * s + e * s, c - a * s + e * s]; leaves(b, P, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [(p - centre).normalized() + V((0, 0, .35)) for p in P], shade, tint)
def dome(b, c, r, n, size, bx, rnd, centre, shade, tint, flat=1.0, low=1.6):
    """a rounded mass of leaves. low: how far round underneath it goes (2: all the way)"""
    for i in range(n):
        k = (i + .5) / n; ph = math.acos(1 - low * k); th = i * 2.39996 + rnd.uniform(-.25, .25); d = V((math.sin(ph) * math.cos(th), math.sin(ph) * math.sin(th), math.cos(ph) * flat))
        clump(b, c + d * r * rnd.uniform(.66, .95), d + V((rnd.uniform(-.55, .55), rnd.uniform(-.55, .55), rnd.uniform(-.35, .5))), size * rnd.uniform(.85, 1.15), bx, rnd, centre, shade, tint)
def frond(b, base, d, rise, l, wide, sag, lit, segs, bx, tint=(1, 1, 1), fold=.3):
    """a long leaf: two halves in a shallow V along a drooping rib"""
    u0, v0, u1, v1 = bx; d = V((d.x, d.y, 0)).normalized(); s = V((-d.y, d.x, 0)); P = []
    for k in range(segs + 1): t = k / segs; P.append((base + d * (l * t * (1 - .10 * t * sag) + .03) + V((0, 0, rise * l * t - sag * l * t * t)), t))
    for (p, t), (q, g) in zip(P, P[1:]):
        um = lambda t: u0 + (u1 - u0) * t; vm = (v0 + v1) / 2; sh = lambda t: lit * (.55 + .5 * t)
        for side, vv in ((1, v1), (-1, v0)):
            o = s * side * wide * l + V((0, 0, fold * wide * l)); n = UP + d * .45 * t - s * side * .30
            b.quad([p, q, q + o, p + o], [(um(t), vm), (um(g), vm), (um(g), vv), (um(t), vv)], [n] * 4, [tuple(c * k for c in tint) for k in (sh(t), sh(g), sh(g), sh(t))])
polar = lambda a, r=1, z=0: V((math.cos(a) * r, math.sin(a) * r, z))

# ---------- Moreton Bay ash: a gum. Dark, cracked bark like a stocking at the bottom, smooth and white above; a high, open crown ----------
def ash():
    rnd = random.Random(21); b = Build(); C = V((.3, 0, 8.4)); H = [(0, 0, -.2), (0, 0, .15), (.05, .02, 1.3), (.10, .05, 2.5), (.10, .02, 3.9), (.22, -.05, 5.3), (.30, .02, 6.6)]
    limb(b, [(H[0], .42, .7), (H[1], .31, .95), (H[2], .27, 1), (H[3], .245, 1)], 9, STOCK, .42); limb(b, [(H[3], .235, 1.02), (H[4], .205, 1.08), (H[5], .175, 1.05), (H[6], .12, .95)], 8, SMOOTH, .22, (1.12, 1.11, 1.08))
    shade = lambda p: max(.50, min(1.10, .60 + .13 * (p - C).length + .06 * (p.z - 7)))
    for i in range(7):
        a = i * 2.39996 + .4; z0 = 4.3 + i * .36; o = V((.14 + .022 * i, 0, z0)); l = rnd.uniform(1.9, 2.7) * (1 - .06 * i); e = o + polar(a, l, l * rnd.uniform(.75, 1.15)); m = o + polar(a, l * .62, l * .28)
        path = curve(o, m, e, 4); limb(b, taper(path, .095, .035, .95, .9), 5, SMOOTH, .3, (1.1, 1.09, 1.05)); ends = [(path[4], a), (path[3], a + 1.1), (path[2] + V((0, 0, .1)), a - 1.0)]
        for q, w in ends[:3 if i < 5 else 2]:
            t = q + polar(w, rnd.uniform(.5, .8), rnd.uniform(.35, .75)); limb(b, [(q, .035, .9), (t, .012, .8)], 3, SMOOTH, .3, (1.05, 1, .95)); r0 = rnd.uniform(0, tau)
            for j in range(4): f = polar(r0 + j / 4 * tau + rnd.uniform(-.3, .3)); hang(b, t + f * rnd.uniform(.10, .42) + V((0, 0, rnd.uniform(-.1, .35))), f, rnd.uniform(1.25, 1.65), rnd.uniform(1.15, 1.5), GUM, C, shade, (.98, 1.02, .98), rnd.uniform(.0, .3))
            clump(b, t + V((0, 0, .1)), V((rnd.uniform(-.4, .4), rnd.uniform(-.4, .4), 1)), 1.3, GUM, rnd, C, shade, (.98, 1.02, .98))
    return b

# ---------- weeping paperbark: thick white bark in sheets, often two trunks, and leaves that hang like curtains ----------
def paperbark():
    rnd = random.Random(8); b = Build(); C = V((0, 0, 5.6)); W = (1.10, 1.09, 1.06)
    limb(b, [((0, 0, -.2), .40, .75), ((0, 0, .15), .31, .95), ((-.05, .05, 1.1), .27, 1)], 9, PAPER, .45, W)
    A = [(-.05, .05, 1.0), (-.32, .12, 2.5), (-.42, .0, 4.2), (-.25, -.10, 6.0), (-.30, 0, 7.4)]; B2 = [(.0, .02, 1.0), (.42, -.18, 2.4), (.72, -.22, 3.9), (.85, -.05, 5.4)]
    limb(b, taper(A, .21, .06, 1, .92), 8, PAPER, .45, W); limb(b, taper(B2, .17, .05, .98, .92), 7, PAPER, .45, W)
    shade = lambda p: max(.44, min(1.08, .52 + .15 * V((p.x, p.y, (p.z - C.z) * .55)).length + .05 * (p.z - 4)))
    for T, zs in ((A, (.42, .58, .72, .86, 1)), (B2, (.55, .78, 1))):
        for i, t in enumerate(zs):
            k = t * (len(T) - 1); j = min(int(k), len(T) - 2); o = V(T[j]).lerp(V(T[j + 1]), k - j)
            for s in range(2):
                a = i * 2.2 + s * 2.8 + (0 if T is A else 1.3) + rnd.uniform(-.4, .4); l = rnd.uniform(1.0, 1.6) * (1.1 - .35 * t); e = o + polar(a, l, l * .55); path = curve(o, o + polar(a, l * .5, l * .55), e, 3); limb(b, taper(path, .06, .02, .9, .8), 4, PAPER, .5, W); q0 = rnd.uniform(0, tau)
                for h in range(5): f = polar(q0 + h / 5 * tau); hang(b, e + f * rnd.uniform(.12, .5) + V((0, 0, rnd.uniform(-.15, .45))), f, rnd.uniform(1.15, 1.5), rnd.uniform(1.5, 2.1), GUM, C, shade, (.80, .92, .80), rnd.uniform(.0, .22))
    for i in range(5): f = polar(i / 5 * tau); hang(b, V((-.28, 0, 8.0)) + f * .3, f, 1.4, 1.5, GUM, C, shade, (.80, .92, .80), .3)
    return b

# ---------- casuarina: the beach she-oak. Dark, rough trunk and long soft needles that droop and sigh in the wind ----------
def casuarina():
    rnd = random.Random(31); b = Build(); C = V((.1, 0, 5.6)); T = [(0, 0, -.2), (0, 0, .15), (.08, .02, 1.6), (.02, .06, 3.4), (.16, .0, 5.2), (.20, .02, 7.2), (.28, 0, 9.0)]; R = (.40, .29, .24, .19, .14, .08, .03)
    limb(b, [(p, r, s) for p, r, s in zip(T, R, (.7, .95, 1, 1, .95, .85, .8))], 8, FURROW, .4, (1.0, .97, .93))
    shade = lambda p: max(.50, min(1.12, .58 + .19 * math.hypot(p.x - .1, p.y) + .035 * (p.z - 3)))
    for i in range(17):
        t = i / 16; z = 2.5 + t * 6.1; j = max(k for k in range(len(T)) if T[k][2] <= z); o = V(T[j]).lerp(V(T[min(j + 1, 6)]), (z - T[j][2]) / max(.1, T[min(j + 1, 6)][2] - T[j][2])); a = i * 2.39996; l = (2.2 * (1 - t) ** .7 + .55) * rnd.uniform(.82, 1.12)
        e = o + polar(a, l, l * .42); path = curve(o, o + polar(a, l * .5, l * .42), e, 3); limb(b, taper(path, .055 * (1.2 - t), .015, .9, .8), 3, FURROW, .5, (1, .97, .93)); side = V((-math.sin(a), math.cos(a), 0))
        for q, w in ((path[3], 1.0), (path[2], .95), (path[1], .8))[:3 if t < .7 else 2]:
            for f in (polar(a), side): hang(b, q + polar(a, rnd.uniform(-.1, .25), .12), f * rnd.choice((1, -1)) + polar(a) * .25, 1.55 * w, rnd.uniform(1.35, 1.8) * w, NEEDLE, C, shade, (.98, 1.0, .98), rnd.uniform(-.05, .2))
    for f in (0, 1.57, .8): hang(b, V((.28, 0, 9.35)), polar(f), .95, 1.3, NEEDLE, C, shade, (1, 1.02, 1), 0)
    return b

# ---------- beauty leaf: a wide, dark, shady tree that leans out over the beach ----------
def beautyleaf():
    rnd = random.Random(5); b = Build(); C = V((.7, 0, 3.7)); limb(b, [((0, 0, -.2), .52, .7), ((0, 0, .15), .40, .95), ((.18, 0, .9), .34, 1), ((.42, .04, 1.7), .30, .9)], 9, FURROW, .35, (.95, .95, .95))
    shade = lambda p: max(.40, min(1.10, .40 + .17 * V((p.x - .7, p.y, p.z - 3.2)).length + .10 * (p.z - 3))); lobes = [(V((.8, 0, 5.0)), 1.7, 22)]
    for i in range(6):
        a = i / 6 * tau + .3; e = V((.6, 0, 0)) + polar(a, 2.35, 3.55 + (i % 2) * .5); limb(b, taper(curve((.42, .04, 1.6), V((.5, 0, 2.6)) + polar(a, 1.2), e, 4), .17, .05, .8, .6), 6, FURROW, .4, (.9, .9, .9)); lobes.append((e, 1.35, 15))
    for c, r, n in lobes: dome(b, c, r, n, 1.55, BROAD, rnd, C, shade, (.72, .84, .74), .75, 1.45)
    return b

# ---------- stilt mangrove: it stands up on arching roots, over the tide ----------
def arch(b, o, a, out, z1, r, rnd, sides=4, col=SMOOTH, tint=(.62, .52, .42)):
    """one prop root: out from the trunk at o, over, and down into the mud"""
    foot = V((o.x, o.y, 0)) + polar(a, out, z1); path = curve(o, V((o.x, o.y, 0)) + polar(a, out * .92, o.z + .22 * out), foot, 5); limb(b, [(p, r * (1 - .25 * i / 5), .95 if i < 4 else .66) for i, p in enumerate(path)], sides, col, .5, tint); return path
def mangrove():
    rnd = random.Random(12); b = Build(); C = V((0, 0, 4.2)); K = (.66, .56, .46); T = curve((0, 0, 1.25), (.05, .05, 2.4), (.18, 0, 3.6), 4)
    limb(b, [((0, 0, .95), .05, .7)] + taper(T, .15, .11, .95, .8), 7, SMOOTH, .4, K)
    for i in range(13):
        a = i * 2.39996; z = 1.15 + (i % 5) * .24; path = arch(b, V((.02, .02, z)), a + rnd.uniform(-.2, .2), rnd.uniform(.95, 1.45) + (z - 1.1) * 1.05, -.35, .052, rnd)
        if i % 2 == 0: q = path[3]; w = a + rnd.choice((-1, 1)) * .75; foot = q + polar(w, .55); limb(b, taper(curve(q, q + polar(w, .5, .05), V((foot.x, foot.y, -.35)), 3), .038, .028, .95, .66), 3, SMOOTH, .5, (.62, .52, .42))   # it forks
    shade = lambda p: max(.44, min(1.10, .46 + .20 * V((p.x, p.y, p.z - 3.6)).length + .10 * (p.z - 3.2))); lobes = [(V((.1, 0, 4.75)), 1.35, 20)]
    for i in range(6):
        a = i / 6 * tau + .5; e = polar(a, 1.75, 3.55 + (i % 2) * .55); path = curve((.08, 0, 2.2 + (i % 3) * .4), polar(a, 1.0, 2.75), e, 4); limb(b, taper(path, .075, .03, .9, .7), 5, SMOOTH, .5, K); lobes.append((e, 1.12, 14))
        if i % 2: q = path[3]; limb(b, taper([q, V((q.x * 1.08, q.y * 1.08, 1.4)), V((q.x * 1.12, q.y * 1.12, -.35))], .026, .024, .85, .66), 4, SMOOTH, .5, (.62, .52, .42))   # a root let down from the branch
    for c, r, n in lobes: dome(b, c, r, n, 1.18, ROSE, rnd, C, shade, (1.0, 1.02, 1.0), .72, 1.5)
    return b

# ---------- grey mangrove: pale and crooked, with roots like pencils sticking up out of the mud all round it ----------
def greymangrove():
    rnd = random.Random(44); b = Build(); C = V((.2, 0, 4.7)); G = (.92, .92, .88)
    limb(b, [((0, 0, -.3), .34, .6), ((0, 0, .1), .27, .85), ((.12, .05, .9), .23, 1), ((.05, .0, 1.7), .21, .95)], 8, SMOOTH, .35, G)
    shade = lambda p: max(.46, min(1.12, .48 + .18 * V((p.x - .2, p.y, p.z - 4)).length + .09 * (p.z - 3.6))); lobes = []
    for i in range(6):
        a = i / 6 * tau + .2; r = 1.25 + (i % 3) * .45; e = V((.15, 0, 0)) + polar(a, r, 3.7 + (i * 2 % 3) * .85); path = curve((.06, 0, 1.45 + (i % 2) * .2), polar(a, r * .35 + .3, 2.9), e, 4); path[2] += V((rnd.uniform(-.14, .14), rnd.uniform(-.14, .14), 0)); limb(b, taper(path, .125, .04, .95, .8), 6, SMOOTH, .4, G); lobes.append((e, 1.2, 14))
    for c, r, n in lobes + [(V((.2, 0, 5.75)), 1.15, 15)]: dome(b, c, r, n, 1.25, ROSE, rnd, C, shade, (.86, .92, 1.10), .8, 1.6)
    for i in range(64):   # the pencils
        a = i * 2.39996; r = .55 + 2.3 * math.sqrt((i + .5) / 64) + rnd.uniform(-.12, .12); p = polar(a, r, -.06); h = rnd.uniform(.13, .30); t = p + V((rnd.uniform(-.02, .02), rnd.uniform(-.02, .02), h))
        for k in range(3):
            n0, n1 = polar(k / 3 * tau + a), polar((k + 1) / 3 * tau + a); b.quad([p + n0 * .017, p + n1 * .017, t], [(2.27, 0), (2.29, 0), (2.28, .1)], [n0, n1, UP], [(.50, .46, .40)] * 2 + [(.80, .76, .68)], True)
    return b

# ---------- rainforest ----------
def buttress(b, a, out, high, r, tint, col=SMOOTH):
    """a wall of root: thick at the trunk, thin outside, with a curved top edge"""
    d = polar(a); s = V((-d.y, d.x, 0)); n = 5; E = [(r * .55 + (out - r * .55) * (i / n), high * (1 - i / n) ** 2.1 + .06) for i in range(n + 1)]
    for sd in (1, -1):
        for (x0, z0), (x1, z1) in zip(E, E[1:]):
            w0, w1 = (.13 * (1 - x / out) + .035 for x in (x0, x1)); q = [d * x0 + s * sd * w0 + V((0, 0, -.25)), d * x1 + s * sd * w1 + V((0, 0, -.25)), d * x1 + s * sd * w1 * .5 + V((0, 0, z1)), d * x0 + s * sd * w0 * .5 + V((0, 0, z0))]
            uv = [(2 + (col + .1 + .8 * min(1, p.xy.length / 2)) / 4, p.z * .3) for p in q]; nr = [s * sd + V((0, 0, .1))] * 2 + [s * sd + V((0, 0, .7))] * 2; k = [.55, .6, 1.0, .9]; b.quad(q, uv, nr, [tuple(c * h for c in tint) for h in k])
def fig():   # (its name in the game is Rainforest Tree) tall and straight, walls of root, a vine, and ferns living on the trunk
    rnd = random.Random(3); b = Build(); C = V((0, 0, 11.2)); G = (.80, .80, .72); limb(b, [((0, 0, -.2), .46, .55), ((0, 0, .6), .40, .75), ((0, 0, 2.2), .34, .92), ((.05, .04, 5), .29, .95), ((0, .06, 8), .25, .85), ((.08, 0, 10.4), .18, .7)], 10, SMOOTH, .22, G)
    for i in range(5): buttress(b, i / 5 * tau + rnd.uniform(-.2, .2), rnd.uniform(1.25, 1.85), rnd.uniform(1.9, 2.9), .4, G)
    shade = lambda p: max(.36, min(1.10, .38 + .125 * V((p.x, p.y, p.z - 10.2)).length + .075 * (p.z - 9.5))); lobes = [(V((.1, 0, 12.6)), 2.1, 22)]
    for i in range(7):
        a = i / 7 * tau; e = polar(a, 2.75, 10.2 + (i * 3 % 4) * .55); limb(b, taper(curve((.03, .03, 7.6 + (i % 3) * .7), polar(a, 1.4, 9.2), e, 3), .12, .04, .8, .6), 5, SMOOTH, .3, G); lobes.append((e, 1.65, 14))
    for c, r, n in lobes: dome(b, c, r, n, 1.95, BROAD, rnd, C, shade, (.80, .94, .80), .8, 1.6)
    pts = [V((.95 * math.cos(t * 5 + 1) * (.36 + .30 * abs(math.sin(t * 7))), .95 * math.sin(t * 5 + 1) * (.36 + .30 * abs(math.sin(t * 7))), t * 9.4 - .2)) for t in (i / 13 for i in range(14))]; limb(b, taper(pts, .055, .035, .7, .7), 5, FURROW, .5, (.75, .72, .6))   # the vine
    for z, a in ((3.4, .8), (5.6, 3.6)):   # basket ferns
        for i in range(7): w = a + (i - 3) * .55; frond(b, V((0, 0, z)) + polar(a, .26), polar(w), .75, rnd.uniform(.75, 1.05), .16, 1.0, 1.0, 2, FERN, (.95, 1.0, .85))
    return b
def strangler():   # a fig that grew down round another tree: a cage of roots, and a huge crown
    rnd = random.Random(9); b = Build(); C = V((0, 0, 8.6)); G = (.86, .82, .74); N = 11
    for i in range(N):
        a0 = i / N * tau; tw = rnd.uniform(.5, 1.0) * (1 if i % 2 else -1); foot = rnd.uniform(1.0, 1.7); path = []
        for k in range(9): t = k / 8; r = (.30 + .10 * math.sin(k * 1.9 + i)) * (1 - .25 * t) + (foot - .3) * (1 - t) ** 7; path.append((polar(a0 + tw * t * 1.5, r, -.25 + t * 6.9), (.105 + .03 * (i % 3)) * (1.15 - .4 * t), .62 + .38 * min(1, t * 4)))
        limb(b, path, 6, SMOOTH, .3, G)
    limb(b, [((0, 0, -.2), .20, .35), ((0, 0, 6.8), .20, .5)], 6, FURROW, .3, (.5, .5, .45))
    shade = lambda p: max(.36, min(1.10, .36 + .125 * V((p.x, p.y, p.z - 7.8)).length + .08 * (p.z - 7.4))); lobes = [(V((0, 0, 9.7)), 1.9, 20)]
    for i in range(8):
        a = i / 8 * tau + .2; e = polar(a, 3.1, 7.7 + (i % 2) * .7); path = curve(polar(a, .2, 5.6 + (i % 3) * .3), polar(a, 1.4, 6.9), e, 4); limb(b, taper(path, .15, .05, .85, .6), 6, SMOOTH, .3, G); lobes.append((e, 1.6, 13))
        if i % 2 == 0:   # roots on their way down
            for k in (2, 3): q = path[k]; low = rnd.uniform(-.2, 3.2) if k == 3 else -.2; limb(b, taper([q, V((q.x + rnd.uniform(-.1, .1), q.y, (q.z + low) / 2)), V((q.x, q.y + rnd.uniform(-.1, .1), low))], .022, .028, .8, .8), 4, SMOOTH, .4, (.75, .66, .55))
    for c, r, n in lobes: dome(b, c, r, n, 1.85, BROAD, rnd, C, shade, (.66, .84, .70), .72, 1.5)
    return b
def sapling():   # young trees in the shade: big leaves on thin stems
    rnd = random.Random(14); b = Build(); C = V((0, 0, .9)); shade = lambda p: max(.42, min(1.0, .40 + .34 * p.z))
    for x, y, h in ((0, 0, 2.3), (.55, .3, 1.5), (-.45, .4, 1.7), (.1, -.6, 1.2)):
        limb(b, [((x * .6, y * .6, -.05), .025, .7), ((x, y, h * .6), .016, .8), ((x * 1.1, y * 1.1, h), .008, .8)], 4, SMOOTH, .5, (.7, .62, .45))
        for k in range(5 if h > 1.6 else 4): a = k * 2.4 + x * 5; z = h * (.42 + .15 * k); clump(b, V((x, y, min(z, h))) + polar(a, .26), polar(a, .55, .8), rnd.uniform(.85, 1.1), BROAD, rnd, C, shade, (.92, 1.02, .82))
    return b
def fern():
    rnd = random.Random(2); b = Build()
    for i in range(9): frond(b, V((0, 0, .02)), polar(i * 2.39996), rnd.uniform(.75, 1.25), rnd.uniform(.75, 1.05), .17, rnd.uniform(.75, 1.0), rnd.uniform(.85, 1.05), 3, FERN, (.98, 1.0, .9))
    return b
def treefern():
    rnd = random.Random(6); b = Build(); limb(b, [((0, 0, -.1), .17, .6), ((.02, 0, .3), .12, .85), ((.05, .02, 1.4), .095, .9), ((.03, .05, 2.5), .10, .8), ((.03, .05, 2.75), .05, .6)], 7, FURROW, .7, (.62, .52, .42)); c = V((.03, .05, 2.65))
    for i in range(12): frond(b, c, polar(i / 12 * tau + rnd.uniform(-.1, .1)), rnd.uniform(.45, .75) if i % 2 else rnd.uniform(.85, 1.1), rnd.uniform(1.75, 2.15), .15, rnd.uniform(.75, .95), rnd.uniform(.85, 1.08), 4, FERN, (1.0, 1.04, .9))
    for i in range(4): frond(b, c - V((0, 0, .1)), polar(i * 1.7 + .4), -1.3, rnd.uniform(.9, 1.2), .12, .3, .8, 2, FERN, (1.25, .85, .55))   # old ones, hanging down brown
    return b
def kingpalm(far=False):   # slim and straight, with a smooth green sleeve under the leaves. On game 1's palm pictures (foliage2.webp, bark2.webp)
    rnd = random.Random(18); b = Build(); FR = (.5, .75, 1, 1); H = 8.2; S = 5 if far else 8; pts = [((0, 0, -.2), .20, .7), ((0, 0, .1), .155, .9), ((.03, 0, 1.0), .115, 1), ((.06, .02, 4), .105, 1), ((.02, .04, H), .095, 1)]
    limb(b, pts[::2] if far else pts, S, 0, .30, (1.12, 1.18, 1.22)); limb(b, [((.02, .04, H), .125, 1), ((.02, .04, H + .45), .12, 1.05), ((.02, .04, H + 1.0), .07, 1)], S, 0, .02, (.75, 1.25, .62)); c = V((.02, .04, H + .95))
    for i in range(7 if far else 11): frond(b, c, polar(i / (7 if far else 11) * tau + rnd.uniform(-.12, .12)), (.35, .95, .6)[i % 3], rnd.uniform(2.3, 2.7), .21, rnd.uniform(.75, .95), rnd.uniform(.85, 1.05), 2 if far else 5, FR, (.92, 1.02, .92))
    b.uv = [((2 + (u - 2) * 1.9 + .01) if u >= 2 else u, v) for u, v in b.uv]   # the palm's trunk is the left half of bark2.webp
    return b
def kingpalmFar(): return kingpalm(True)
def fanpalm():
    rnd = random.Random(7); b = Build(); limb(b, [((0, 0, -.1), .085, .7), ((.02, 0, .5), .060, .95), ((.05, .03, 1.7), .052, .95), ((.02, .05, 2.75), .055, .85), ((.02, .05, 2.95), .03, .6)], 6, SMOOTH, .6, (.70, .64, .54)); c = V((.02, .05, 2.82)); u0, v0, u1, v1 = FAN; um, vm = (u0 + u1) / 2, (v0 + v1) / 2
    for i in range(12):
        a = i * 2.39996; up = .95 - i * .105; o = c + polar(a, math.cos(up) * .95, math.sin(up) * .95 - .06 * i * .3); limb(b, [(c, .014, .8), (o, .009, 1)], 3, SMOOTH, 1, (.62, .85, .38)); R = rnd.uniform(.70, .84); f = polar(a, 1, -.10 - .045 * i).normalized(); s = V((-math.sin(a), math.cos(a), 0)); n = s.cross(f) * -1; n = n if n.z > 0 else -n; k = rnd.uniform(.86, 1.08); M = 10; ring = []
        for j in range(M + 1): t = (j / M * 2 - 1) * math.pi; e = f * math.cos(t) + s * math.sin(t); ring.append((o + e * R - n * R * (.14 + .06 * (j % 2)), (um + math.sin(t) * (u1 - u0) / 2, vm - math.cos(t) * (v1 - v0) / 2), n + e * .3))
        for p, q in zip(ring, ring[1:]): b.quad([o, p[0], q[0]], [(um, vm), p[1], q[1]], [n, p[2], q[2]], [(1.15 * k,) * 3, (.98 * k,) * 3, (.98 * k,) * 3], True)
    return b
def pandanusFar(): return pandanus(True)
def pandanus(far=False):
    rnd = random.Random(16); b = Build(); K = (.95, .92, .84); limb(b, [((0, 0, .45), .10, .7), ((.03, 0, 1.3), .105, 1), ((.05, .03, 2.1), .10, .95)], 3 if far else 7, FURROW, .8, K); heads = []; bend = 1 if far else 3
    for i in range(0, 8, 2 if far else 1): a = i / 8 * tau + rnd.uniform(-.15, .15); limb(b, [((.02, .0, .75 + (i % 3) * .16), .035, .9), (polar(a, rnd.uniform(.5, .72), -.15), .030, .7)], 3 if far else 4, FURROW, .8, K)   # props
    for i in range(3): a = i / 3 * tau + .6; e = polar(a, 1.0, 2.95 + i * .35); limb(b, taper(curve((.05, .03, 1.95), polar(a, .75, 2.2), e, bend), .08, .065, .95, .9), 3 if far else 6, FURROW, .8, K); heads.append(e)
    heads.append(V((.05, .03, 3.75))); limb(b, [((.05, .03, 2.0), .085, .95), ((.05, .03, 3.75), .065, .9)], 3 if far else 6, FURROW, .8, K); N = 8 if far else 17
    for h in heads:
        for i in range(N): t = i / N; frond(b, h + V((0, 0, .16 * t - .04)), polar(i * 2.39996 + h.x), .35 + 1.55 * t, rnd.uniform(1.05, 1.35), .10 if far else .055, rnd.uniform(.95, 1.35), rnd.uniform(.80, 1.12), 2 if far else 3, STRAP, (1.0, 1.02, .95), .5)
    if far: return b
    q = heads[1] + V((.05, .16, -.28))   # its fruit: a knobbly orange ball
    for i in range(7):
        for j in range(4):
            c = [q + V((math.cos(u) * math.sin(w), math.sin(u) * math.sin(w), math.cos(w) * 1.15)) * .135 for u, w in ((i / 7 * tau, j / 4 * math.pi), ((i + 1) / 7 * tau, j / 4 * math.pi), ((i + 1) / 7 * tau, (j + 1) / 4 * math.pi), (i / 7 * tau, (j + 1) / 4 * math.pi))]; sh = .85 + .3 * ((i + j) % 2); b.quad(c, [(2.3, .1), (2.31, .1), (2.31, .11), (2.3, .11)], [(p - q).normalized() + V((0, 0, .01)) for p in c], [(1.15 * sh, .52 * sh, .16 * sh)] * 4)
    return b

ALL = [ash, paperbark, casuarina, beautyleaf, mangrove, greymangrove, fig, strangler, sapling, fern, treefern, fanpalm, kingpalm, kingpalmFar, pandanus, pandanusFar]
SIZE = dict(ash=(7.6, 9.4), paperbark=(6, 8.8), casuarina=(6.4, 9.8), beautyleaf=(8.8, 7), mangrove=(6.6, 6.6), greymangrove=(6.4, 7.4), fig=(10.4, 15.6), strangler=(10.8, 12.4))   # how much of the world each picture covers (the same numbers are in src/gfx/nature.js)
objs = [f().obj(f.__name__) for f in ALL]
for o in objs:
    vs = [v.co for v in o.data.vertices]; print('MODEL', o.name.ljust(13), len(vs), 'verts', len(o.data.polygons), 'triangles', 'x', round(min(v.x for v in vs), 1), round(max(v.x for v in vs), 1), 'y', round(min(v.y for v in vs), 1), round(max(v.y for v in vs), 1), 'top', round(max(v.z for v in vs), 2))
if '--nopics' not in sys.argv:
    os.makedirs(PICS, exist_ok=True)
    for n, (w, h) in SIZE.items(): picture(next(o for o in objs if o.name == n), w, h, 'leaves.webp', 'bark3.webp', OUT, os.path.join(PICS, n + '.png'))
for o in objs: o.data.materials.clear()
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_texcoords=True, export_yup=True, export_animations=False, use_visible=False)
print('WROTE', OUT, os.path.getsize(OUT))
