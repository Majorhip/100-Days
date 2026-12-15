# Shared by models.py and models2.py: building card trees and tubes, and painting shapes.
import bpy, math, os, random
from mathutils import Vector, Matrix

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

def card(b, c, nrm, size, box, rnd, centre, shade, squash=1.0):
    """one clump of leaves at c, facing nrm. Its light comes from the whole crown's roundness, not the card's flatness"""
    nrm = nrm.normalized(); a = nrm.orthogonal().normalized(); a.rotate(Matrix.Rotation(rnd.uniform(0, math.tau), 3, nrm)); e = nrm.cross(a); u0, v0, u1, v1 = box; s = size / 2
    P = [c - a * s - e * s, c + a * s - e * s, c + a * s + e * s, c - a * s + e * s]
    b.quad(P, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [((p - centre).normalized() + Vector((0, 0, .35))) for p in P], [(shade(p),) * 3 for p in P])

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

def conifer(boxes, seed=5, sag=0.0, lit=1.0, gap=1.0, less=0):
    """a pine: whorls of crossed branch cards. boxes: the two branch pictures; sag: how far snow weighs the branches down;
    gap, less: how much further apart and how many fewer the branches are (full, snowy ones cover more, and each one costs time to draw)"""
    rnd = random.Random(seed); b = Build(); H = 6.3
    b.tube([((0, 0, -0.15), .34, .7), ((0, 0, .25), .25, 1.05), ((.02, 0, 2.2), .19, .9), ((.0, .02, 4.4), .10, .6), ((0, 0, H - .3), .025, .6)], 8, 0, .45)
    z = 1.95; w = 0
    while z < H - .45:
        t = (z - 1.95) / (H - 2.1); L = 1.95 * (1 - t) ** .8 + .28; n = (6 if t < .55 else 5 if t < .8 else 4) - less
        for i in range(n):
            a = (i + (w % 2) * .5 + rnd.uniform(-.18, .18)) / n * math.tau; l = L * rnd.uniform(.82, 1.1); up = -.08 + t * .55 + rnd.uniform(-.08, .08)
            d = Vector((math.cos(a), math.sin(a), 0)); side0 = Vector((-d.y, d.x, 0)); u0, v0, u1, v1 = boxes[rnd.randrange(2)]
            base = Vector((0, 0, z + rnd.uniform(-.1, .1))); mid = base + d * l * .55 + Vector((0, 0, up * l * .55)); tip = base + d * l + Vector((0, 0, up * l - (.2 + sag) * l * (1 - t)))
            for roll in (.5, -.5):
                r = roll + rnd.uniform(-.12, .12); s = side0 * math.cos(r) + Vector((0, 0, 1)) * math.sin(r); wd = l * (.30 + .05 * less)
                P = [(base, 0, .42 * lit), (mid, .55, .78 * lit), (tip, 1, 1.05)]
                for k in range(2):
                    (p, f, sh), (q, g, sg) = P[k], P[k + 1]; um = lambda f: u0 + (u1 - u0) * f
                    def nor(pt, sd): return (d * .75 + Vector((0, 0, .75)) + side0 * sd * .35)
                    b.quad([p - s * wd, q - s * wd, q + s * wd, p + s * wd], [(um(f), v0), (um(g), v0), (um(g), v1), (um(f), v1)], [nor(p, -1), nor(q, -1), nor(q, 1), nor(p, 1)], [(sh,) * 3, (sg,) * 3, (sg,) * 3, (sh,) * 3])
        z += (.30 - t * .07) * gap; w += 1
    for i in range(3):   # the top shoot
        a = i / 3 * math.pi; s = Vector((math.cos(a), math.sin(a), 0)) * .26; u0, v0, u1, v1 = boxes[0]; lo = Vector((0, 0, H - .95)); hi = Vector((0, 0, H + .1))
        b.quad([lo - s, hi - s, hi + s, lo + s], [(u0 + .1, v0), (u1, v0), (u1, v1), (u0 + .1, v1)], [Vector((0, 0, 1)) - s, Vector((0, 0, 1)) - s, Vector((0, 0, 1)) + s, Vector((0, 0, 1)) + s], [(.9,) * 3, (1.1,) * 3, (1.1,) * 3, (.9,) * 3])
    return b

def picture(o, w, h, sheet, skin, glb, to):
    """a picture of a whole tree, w by h metres, for far away: colours only, the game lights it"""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'
    sc.cycles.transparent_max_bounces = 64; sc.render.resolution_x = 256; sc.render.resolution_y = 512; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    def image(p): i = bpy.data.images.load(p); i.colorspace_settings.name = 'Non-Color'; return i
    fol, bark = image(os.path.join(os.path.dirname(glb), sheet)), image(os.path.join(os.path.dirname(glb), skin))
    mat = bpy.data.materials.new('tree'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    uv = N('ShaderNodeUVMap'); sep = N('ShaderNodeSeparateXYZ'); L(uv.outputs[0], sep.inputs[0]); isb = N('ShaderNodeMath'); isb.operation = 'GREATER_THAN'; isb.inputs[1].default_value = 1.5; L(sep.outputs[0], isb.inputs[0])
    def half(off): m = N('ShaderNodeMapping'); m.inputs['Scale'].default_value = (1, .5, 1); m.inputs['Location'].default_value = (0, off, 0); L(uv.outputs[0], m.inputs[0]); t = N('ShaderNodeTexImage'); t.image = fol; L(m.outputs[0], t.inputs[0]); return t
    tc, ta = half(.5), half(0); tb = N('ShaderNodeTexImage'); tb.image = bark; L(uv.outputs[0], tb.inputs[0])
    mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; L(isb.outputs[0], mx.inputs['Factor']); L(tc.outputs[0], mx.inputs[6]); L(tb.outputs[0], mx.inputs[7])
    vc = N('ShaderNodeVertexColor'); vc.layer_name = 'Color'; mu = N('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs['Factor'].default_value = 1; L(mx.outputs[2], mu.inputs[6]); L(vc.outputs[0], mu.inputs[7])
    em = N('ShaderNodeEmission'); L(mu.outputs[2], em.inputs[0]); tr = N('ShaderNodeBsdfTransparent'); al = N('ShaderNodeMath'); al.operation = 'MAXIMUM'; gt = N('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .5; L(ta.outputs[0], gt.inputs[0]); L(gt.outputs[0], al.inputs[0]); L(isb.outputs[0], al.inputs[1])
    ms = N('ShaderNodeMixShader'); L(al.outputs[0], ms.inputs[0]); L(tr.outputs[0], ms.inputs[1]); L(em.outputs[0], ms.inputs[2]); out = N('ShaderNodeOutputMaterial'); L(ms.outputs[0], out.inputs[0])
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_euler = (math.pi / 2, 0, 0)
    os.makedirs(os.path.dirname(to), exist_ok=True); o.data.materials.clear(); o.data.materials.append(mat)
    for q in bpy.data.objects: q.hide_render = q is not o and q.type == 'MESH'
    sc.render.pixel_aspect_x = (w / 256) / (h / 512) if w / 256 > h / 512 else 1; sc.render.pixel_aspect_y = 1 if w / 256 > h / 512 else (h / 512) / (w / 256)
    cam.data.sensor_fit = 'VERTICAL'; cam.data.ortho_scale = h; cam.location = (0, -20, h / 2); sc.render.filepath = to; bpy.ops.render.render(write_still=True)
    o.data.materials.clear(); bpy.data.objects.remove(cam)
