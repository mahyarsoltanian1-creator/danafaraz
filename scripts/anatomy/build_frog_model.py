import bpy
import math
from mathutils import Vector

# DanaFaraz virtual anatomy: calm, non-graphic educational frog model.
# Blender 5.x script. Output is a named GLB for Three.js interaction.

OUT = r"C:\Users\masou\Desktop\danafaraz\learning-platform\assets\models\anatomy\frog.glb"

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
    for block in list(datablocks):
        if block.users == 0:
            datablocks.remove(block)

def material(name, color, roughness=0.48, alpha=1.0, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, alpha)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, alpha)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Alpha"].default_value = alpha
    if alpha < 0.999:
        try:
            mat.surface_render_method = "DITHERED"
        except Exception:
            pass
    return mat

SKIN = material("Skin | translucent jade", (0.25, 0.72, 0.49), 0.34, 0.24)
LIMB = material("Skin | soft jade", (0.20, 0.61, 0.42), 0.5, 0.95)
EYE = material("Eye | deep forest", (0.055, 0.18, 0.16), 0.22)
IRIS = material("Eye | amber", (0.96, 0.68, 0.20), 0.28)
PUPIL = material("Eye | pupil", (0.012, 0.025, 0.035), 0.18)
BRAIN = material("Brain | lavender", (0.62, 0.56, 0.91), 0.36)
HEART = material("Heart | coral", (0.88, 0.24, 0.31), 0.32)
LUNG = material("Lung | rose", (0.95, 0.56, 0.62), 0.46)
LIVER = material("Liver | warm russet", (0.61, 0.27, 0.20), 0.43)
STOMACH = material("Stomach | apricot", (0.96, 0.61, 0.30), 0.42)
INTESTINE = material("Intestine | soft gold", (0.96, 0.79, 0.38), 0.4)
KIDNEY = material("Kidney | plum", (0.52, 0.33, 0.58), 0.42)
ESOPHAGUS = material("Esophagus | pale coral", (0.92, 0.43, 0.39), 0.45)
CLOACA = material("Cloaca | muted teal", (0.22, 0.60, 0.58), 0.45)

def group(name):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.empty_display_type = "PLAIN_AXES"
    obj.empty_display_size = 0.12
    return obj

def attach(obj, parent):
    obj.parent = parent
    return obj

def uv(name, loc, scale, mat, parent, segments=40, rings=28, rotation=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    if rotation:
        obj.rotation_euler = rotation
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return attach(obj, parent)

def tube(name, points, radius, mat, parent, resolution=16):
    curve = bpy.data.curves.new(name + "Geometry", "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 18
    curve.bevel_depth = radius
    curve.bevel_resolution = 5
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for point, co in zip(spline.bezier_points, points):
        point.co = co
        point.handle_left_type = "AUTO"
        point.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return attach(obj, parent)

def segment(name, a, b, radius, mat, parent):
    a, b = Vector(a), Vector(b)
    mid = (a + b) * 0.5
    direction = b - a
    obj = uv(name, mid, (radius, radius, direction.length * 0.57), mat, parent, 28, 18)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    return obj

# External body shell. Alpha is deliberately low so the organs remain readable.
body = group("Skin_Body")
uv("Skin_Torso", (0, 0.08, 0.12), (1.03, 0.49, 1.26), SKIN, body, 56, 40)
uv("Skin_Head", (0, 0.04, 1.25), (0.83, 0.47, 0.56), SKIN, body, 56, 40)
uv("Skin_Jaw", (0, -0.02, 0.96), (0.63, 0.40, 0.25), LIMB, body, 40, 28)

# Eyes are separate so they remain visible through the translucent head.
for side, label in [(-1, "L"), (1, "R")]:
    x = side * 0.52
    uv("Skin_EyeSocket_" + label, (x, -0.30, 1.64), (0.23, 0.22, 0.24), LIMB, body)
    uv("Skin_Eyeball_" + label, (x, -0.48, 1.66), (0.16, 0.12, 0.17), EYE, body)
    uv("Skin_Iris_" + label, (x, -0.585, 1.66), (0.095, 0.045, 0.105), IRIS, body, 32, 20)
    uv("Skin_Pupil_" + label, (x, -0.622, 1.66), (0.045, 0.025, 0.073), PUPIL, body, 28, 18)
    uv("Skin_EyeGlint_" + label, (x - 0.025, -0.646, 1.70), (0.018, 0.012, 0.022), material("Eye glint " + label, (1.0, 0.98, 0.88), 0.15), body, 20, 12)

# Forelimbs and hindlimbs, kept behind the organ layer.
for side, label in [(-1, "L"), (1, "R")]:
    shoulder = (side * 0.78, 0.05, 0.55)
    elbow = (side * 1.10, -0.02, -0.12)
    wrist = (side * 1.22, -0.10, -0.66)
    segment("Skin_Forearm_Upper_" + label, shoulder, elbow, 0.145, LIMB, body)
    segment("Skin_Forearm_Lower_" + label, elbow, wrist, 0.115, LIMB, body)
    uv("Skin_Elbow_" + label, elbow, (0.15, 0.14, 0.16), LIMB, body)
    for digit in range(3):
        spread = (digit - 1) * 0.13
        tube("Skin_Finger_" + label + "_" + str(digit+1),
             [wrist, (wrist[0] + side*0.10 + spread, -0.12, wrist[2] - 0.10),
              (wrist[0] + side*0.16 + spread, -0.14, wrist[2] - 0.17)],
             0.035, LIMB, body, 12)

    hip = (side * 0.72, 0.10, -0.55)
    knee = (side * 1.35, 0.06, -1.12)
    ankle = (side * 1.16, -0.04, -1.66)
    segment("Skin_Hindleg_Upper_" + label, hip, knee, 0.22, LIMB, body)
    segment("Skin_Hindleg_Lower_" + label, knee, ankle, 0.155, LIMB, body)
    uv("Skin_Knee_" + label, knee, (0.20, 0.18, 0.19), LIMB, body)
    uv("Skin_Foot_" + label, (side * 1.35, -0.11, -1.72), (0.31, 0.13, 0.10), LIMB, body)
    for digit in range(4):
        spread = (digit - 1.5) * 0.105
        tube("Skin_Toe_" + label + "_" + str(digit+1),
             [(side * 1.35 + spread, -0.12, -1.71),
              (side * 1.47 + spread, -0.14, -1.78),
              (side * 1.57 + spread, -0.15, -1.79)],
             0.028, LIMB, body, 12)

# Internal organs are separate named groups for hit-testing and layer control.
brain = group("Organ_Brain")
uv("Brain_Main", (0, -0.43, 1.27), (0.36, 0.14, 0.22), BRAIN, brain, 40, 28)
uv("Brain_LeftLobe", (-0.15, -0.53, 1.30), (0.19, 0.07, 0.17), BRAIN, brain, 32, 20)
uv("Brain_RightLobe", (0.15, -0.53, 1.30), (0.19, 0.07, 0.17), BRAIN, brain, 32, 20)

heart = group("Organ_Heart")
uv("Heart_LeftAtrium", (-0.075, -0.63, 0.62), (0.16, 0.13, 0.17), HEART, heart)
uv("Heart_RightAtrium", (0.075, -0.63, 0.62), (0.16, 0.13, 0.17), HEART, heart)
uv("Heart_Ventricle", (0, -0.65, 0.40), (0.19, 0.15, 0.25), HEART, heart)

lungs = group("Organ_Lungs")
uv("Lung_Left", (-0.48, -0.52, 0.48), (0.23, 0.15, 0.48), LUNG, lungs, 40, 28, (0, -0.12, -0.08))
uv("Lung_Right", (0.48, -0.52, 0.48), (0.23, 0.15, 0.48), LUNG, lungs, 40, 28, (0, 0.12, 0.08))

liver = group("Organ_Liver")
uv("Liver_LeftLobe", (-0.30, -0.56, 0.03), (0.43, 0.16, 0.28), LIVER, liver, 44, 30, (0, -0.10, -0.04))
uv("Liver_RightLobe", (0.29, -0.56, 0.04), (0.43, 0.16, 0.30), LIVER, liver, 44, 30, (0, 0.10, 0.04))

esophagus = group("Organ_Esophagus")
tube("Esophagus_Tube", [(0, -0.57, 1.02), (0.02, -0.62, 0.83), (0.14, -0.63, 0.62),
                        (0.24, -0.65, 0.34), (0.28, -0.65, 0.08)],
     0.065, ESOPHAGUS, esophagus)

stomach = group("Organ_Stomach")
uv("Stomach_Sac", (0.38, -0.64, -0.40), (0.27, 0.18, 0.43), STOMACH, stomach, 44, 30, (0, -0.30, -0.18))
uv("Stomach_Outlet", (0.21, -0.69, -0.68), (0.16, 0.12, 0.16), STOMACH, stomach)

kidneys = group("Organ_Kidneys")
uv("Kidney_Left", (-0.69, -0.43, -0.46), (0.14, 0.12, 0.34), KIDNEY, kidneys, 36, 24, (0, -0.10, -0.08))
uv("Kidney_Right", (0.69, -0.43, -0.46), (0.14, 0.12, 0.34), KIDNEY, kidneys, 36, 24, (0, 0.10, 0.08))

intestine = group("Organ_Intestines")
tube("SmallIntestine_Coil_A",
     [(-0.15, -0.76, -0.62), (0.18, -0.76, -0.72), (-0.17, -0.77, -0.85),
      (0.19, -0.77, -0.94), (-0.14, -0.77, -1.02), (0.12, -0.76, -1.10)],
     0.060, INTESTINE, intestine)
tube("SmallIntestine_Coil_B",
     [(0.12, -0.78, -0.63), (-0.12, -0.78, -0.75), (0.15, -0.78, -0.84),
      (-0.10, -0.78, -0.94), (0.12, -0.77, -1.02)],
     0.047, INTESTINE, intestine)
tube("LargeIntestine_Arch",
     [(-0.48, -0.70, -0.62), (-0.53, -0.71, -0.88), (-0.34, -0.72, -1.10),
      (0, -0.72, -1.15), (0.34, -0.72, -1.10), (0.53, -0.71, -0.88),
      (0.48, -0.70, -0.62)],
     0.085, CLOACA, intestine)

cloaca = group("Organ_Cloaca")
uv("Cloaca_Chamber", (0, -0.61, -1.22), (0.18, 0.13, 0.13), CLOACA, cloaca, 32, 20)

# A small neutral display plinth helps ground the model without distracting from it.
plinth_mat = material("Display plinth | midnight blue", (0.035, 0.12, 0.18), 0.72, 1.0, 0.08)
plinth = group("Display_Base")
bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1.55, depth=0.10, location=(0, 0.12, -1.91))
base = bpy.context.object
base.name = "Display_Base_Disc"
base.scale.x = 1.0
base.scale.y = 0.65
base.data.materials.append(plinth_mat)
for poly in base.data.polygons:
    poly.use_smooth = True
attach(base, plinth)

# Set an organized scene and export only the model and its named parts.
bpy.ops.object.select_all(action="SELECT")
bpy.context.view_layer.objects.active = None
import os
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    export_apply=True,
    export_yup=True,
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False
)
print("Created GLB:", OUT)
print("Objects:", len(bpy.context.scene.objects))

