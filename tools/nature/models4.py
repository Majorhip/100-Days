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
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
bpy.ops.wm.read_factory_settings(use_empty=True)
from joinery import *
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
