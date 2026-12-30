"""
Trend Radar Production Blender 5.x Industrial Studio Engine.

Aesthetic: Apple M4 Keynote x Teenage Engineering x Linear x Dieter Rams.
Hardware target: Apple M1 Metal GPU headless Cycles + OpenImageDenoise CPU + AgX.
Framing: 4:5 (1080x1350) with hero 3D sculpture in upper-middle ~58% and pitch-dark
obsidian falloff in the lower ~35% for high-contrast Korean typography overlays.
"""

import math
import os
import time
import bpy
import bmesh
from mathutils import Vector, Euler


def hex_to_linear_rgb(hex_color):
    """Convert a #RRGGBB sRGB hex string to Blender scene-linear RGB tuple."""
    clean = str(hex_color or "#38BDF8").strip().lstrip("#")
    if len(clean) != 6:
        clean = "38BDF8"
    r = int(clean[0:2], 16) / 255.0
    g = int(clean[2:4], 16) / 255.0
    b = int(clean[4:6], 16) / 255.0

    def _srgb_to_linear(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (_srgb_to_linear(r), _srgb_to_linear(g), _srgb_to_linear(b))


def reset_scene():
    """Clear scene completely and return a fresh scene reference."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def configure_metal_cycles(
    scene,
    width=1080,
    height=1350,
    samples=24,
    exposure=0.10,
    engine="CYCLES",
    time_limit=45.0,
    use_bloom=True,
    bloom_threshold=1.45,
    bloom_strength=0.14,
    bloom_size=0.58,
):
    """Configure Cycles Metal GPU (with OIDN CPU) + AgX Medium High Contrast."""
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15

    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = exposure
    scene.view_settings.gamma = 1.0

    if engine == "CYCLES":
        scene.render.engine = "CYCLES"
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        gpu_found = False
        for dev in prefs.devices:
            if dev.type == "METAL":
                dev.use = True
                gpu_found = True
            else:
                dev.use = False
        scene.cycles.device = "GPU" if gpu_found else "CPU"

        scene.cycles.samples = samples
        scene.cycles.use_adaptive_sampling = True
        scene.cycles.adaptive_threshold = 0.025
        scene.cycles.adaptive_min_samples = max(12, samples // 3)
        if time_limit and float(time_limit) > 0.0 and hasattr(scene.cycles, "time_limit"):
            scene.cycles.time_limit = float(time_limit)

        # OpenImageDenoise CPU avoids per-launch Metal MPS graph overhead on M1
        scene.cycles.use_denoising = True
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
        scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        if hasattr(scene.cycles, "denoising_use_gpu"):
            scene.cycles.denoising_use_gpu = False

        # Crisp optical glass & metal light transport tuned for ~15s warm M1 renders
        scene.cycles.max_bounces = 6
        scene.cycles.diffuse_bounces = 2
        scene.cycles.glossy_bounces = 3
        scene.cycles.transmission_bounces = 5
        scene.cycles.volume_bounces = 0
        scene.cycles.transparent_max_bounces = 5
        scene.cycles.caustics_reflective = False
        scene.cycles.caustics_refractive = False
        scene.cycles.sample_clamp_direct = 16.0
        scene.cycles.sample_clamp_indirect = 6.0
        scene.cycles.blur_glossy = 0.40
    else:
        scene.render.engine = "BLENDER_EEVEE"
        if hasattr(scene.eevee, "taa_render_samples"):
            scene.eevee.taa_render_samples = samples

    if use_bloom:
        setup_compositor_bloom(
            scene,
            threshold=bloom_threshold,
            strength=bloom_strength,
            size=bloom_size,
        )


def setup_compositor_bloom(scene, threshold=1.45, strength=0.14, size=0.58):
    """Configure Blender 5.x compositor glare bloom (surgical highlights only)."""
    ng = bpy.data.node_groups.new("StudioCompositor", "CompositorNodeTree")
    ng.interface.new_socket(
        name="Image", in_out="OUTPUT", socket_type="NodeSocketColor"
    )
    scene.compositing_node_group = ng

    rl = ng.nodes.new("CompositorNodeRLayers")
    rl.location = (-400, 0)

    glare = ng.nodes.new("CompositorNodeGlare")
    glare.location = (-100, 0)
    glare.inputs["Type"].default_value = "Bloom"
    glare.inputs["Quality"].default_value = "High"
    glare.inputs["Threshold"].default_value = threshold
    glare.inputs["Strength"].default_value = strength
    glare.inputs["Size"].default_value = size
    if "Smoothness" in glare.inputs:
        glare.inputs["Smoothness"].default_value = 0.25

    out = ng.nodes.new("NodeGroupOutput")
    out.location = (220, 0)

    ng.links.new(rl.outputs["Image"], glare.inputs["Image"])
    ng.links.new(glare.outputs["Image"], out.inputs["Image"])


def setup_world_obsidian(scene, tint=(0.006, 0.009, 0.015), strength=0.09):
    """Deep museum obsidian studio environment."""
    world = bpy.data.worlds.new("ObsidianStudioWorld")
    scene.world = world
    nodes = world.node_tree.nodes
    links = world.node_tree.links
    nodes.clear()

    tex_coord = nodes.new("ShaderNodeTexCoord")
    sep_xyz = nodes.new("ShaderNodeSeparateXYZ")
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.002, 0.0025, 0.004, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (tint[0], tint[1], tint[2], 1.0)

    bg = nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    out = nodes.new("ShaderNodeOutputWorld")

    links.new(tex_coord.outputs["Generated"], sep_xyz.inputs["Vector"])
    links.new(sep_xyz.outputs["Z"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bg.inputs["Color"])
    links.new(bg.outputs["Background"], out.inputs["Surface"])


def make_material_library(accent_rgb=(0.04, 0.51, 0.96)):
    """Build museum-grade procedural PBR materials (never flat solid RGB)."""
    mats = {}

    def _new_mat(name):
        m = bpy.data.materials.new(name=name)
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        out.location = (600, 0)
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.location = (250, 0)
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        return m, nt, bsdf

    # 1. Dark Anodized Brushed Titanium
    m, nt, bsdf = _new_mat("AnodizedTitaniumDark")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (18.0, 2.2, 18.0)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 32.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.65
    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["From Min"].default_value = 0.3
    rmap.inputs["From Max"].default_value = 0.7
    rmap.inputs["To Min"].default_value = 0.17
    rmap.inputs["To Max"].default_value = 0.30
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.018
    bump.inputs["Distance"].default_value = 0.002

    bsdf.inputs["Base Color"].default_value = (0.042, 0.046, 0.056, 1.0)
    bsdf.inputs["Metallic"].default_value = 1.0
    bsdf.inputs["Anisotropic"].default_value = 0.55
    bsdf.inputs["Coat Weight"].default_value = 0.18
    bsdf.inputs["Coat Roughness"].default_value = 0.10

    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["titanium_dark"] = m

    # 2. Satin CNC-Machined Silver Titanium
    m, nt, bsdf = _new_mat("MachinedTitaniumSilver")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (24.0, 2.5, 24.0)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 40.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.6
    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["From Min"].default_value = 0.3
    rmap.inputs["From Max"].default_value = 0.7
    rmap.inputs["To Min"].default_value = 0.16
    rmap.inputs["To Max"].default_value = 0.27
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.015
    bump.inputs["Distance"].default_value = 0.0015

    bsdf.inputs["Base Color"].default_value = (0.56, 0.59, 0.64, 1.0)
    bsdf.inputs["Metallic"].default_value = 1.0
    bsdf.inputs["Anisotropic"].default_value = 0.62
    bsdf.inputs["Coat Weight"].default_value = 0.12
    bsdf.inputs["Coat Roughness"].default_value = 0.08

    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["titanium_silver"] = m

    # 3. Satin Matte Ceramic Charcoal
    m, nt, bsdf = _new_mat("CeramicCharcoal")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 180.0
    noise.inputs["Detail"].default_value = 6.0
    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["From Min"].default_value = 0.3
    rmap.inputs["From Max"].default_value = 0.7
    rmap.inputs["To Min"].default_value = 0.42
    rmap.inputs["To Max"].default_value = 0.54
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.012
    bump.inputs["Distance"].default_value = 0.001

    bsdf.inputs["Base Color"].default_value = (0.018, 0.020, 0.026, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Specular IOR Level"].default_value = 0.48
    bsdf.inputs["Coat Weight"].default_value = 0.06
    bsdf.inputs["Coat Roughness"].default_value = 0.32

    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["ceramic_charcoal"] = m

    # 4. Smoked Obsidian Optical Glass
    m, nt, bsdf = _new_mat("ObsidianGlassSmoked")
    bsdf.inputs["Base Color"].default_value = (0.24, 0.29, 0.38, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.04
    bsdf.inputs["IOR"].default_value = 1.52
    bsdf.inputs["Transmission Weight"].default_value = 0.94
    bsdf.inputs["Coat Weight"].default_value = 0.45
    bsdf.inputs["Coat Roughness"].default_value = 0.015
    mats["glass_smoked"] = m

    # 5. Frosted Quartz Architectural Glass
    m, nt, bsdf = _new_mat("FrostedQuartzGlass")
    bsdf.inputs["Base Color"].default_value = (0.68, 0.76, 0.88, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.14
    bsdf.inputs["IOR"].default_value = 1.49
    bsdf.inputs["Transmission Weight"].default_value = 0.90
    bsdf.inputs["Coat Weight"].default_value = 0.35
    bsdf.inputs["Coat Roughness"].default_value = 0.03
    mats["glass_frosted"] = m

    # 6. Clear Condenser Optical Lens Glass
    m, nt, bsdf = _new_mat("ClearOpticalLens")
    bsdf.inputs["Base Color"].default_value = (0.94, 0.97, 1.0, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.012
    bsdf.inputs["IOR"].default_value = 1.54
    bsdf.inputs["Transmission Weight"].default_value = 0.98
    bsdf.inputs["Coat Weight"].default_value = 0.6
    bsdf.inputs["Coat Roughness"].default_value = 0.008
    if "Thin Film Thickness" in bsdf.inputs:
        bsdf.inputs["Thin Film Thickness"].default_value = 340.0
        bsdf.inputs["Thin Film IOR"].default_value = 1.38
    mats["glass_lens"] = m

    # 7. Accent Crystal Glass
    m, nt, bsdf = _new_mat("AccentCrystalGlass")
    ar, ag, ab = accent_rgb
    bsdf.inputs["Base Color"].default_value = (
        max(0.01, ar * 0.74),
        max(0.01, ag * 0.74),
        max(0.01, ab * 0.74),
        1.0,
    )
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.024
    bsdf.inputs["IOR"].default_value = 1.54
    bsdf.inputs["Transmission Weight"].default_value = 0.95
    bsdf.inputs["Coat Weight"].default_value = 0.65
    bsdf.inputs["Coat Roughness"].default_value = 0.01
    bsdf.inputs["Emission Color"].default_value = (ar, ag, ab, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.10
    mats["glass_accent"] = m

    # 8. Surgical Accent Emissive
    m, nt, bsdf = _new_mat("SurgicalAccentEmissive")
    bsdf.inputs["Base Color"].default_value = (ar * 0.3, ag * 0.3, ab * 0.3, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.15
    bsdf.inputs["Emission Color"].default_value = (ar, ag, ab, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 5.5
    mats["emissive_accent"] = m

    # 9. Core Beam Emissive
    m, nt, bsdf = _new_mat("CoreBeamEmissive")
    bsdf.inputs["Base Color"].default_value = (ar * 0.4, ag * 0.4, ab * 0.4, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.08
    bsdf.inputs["Emission Color"].default_value = (ar, ag, ab, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 10.5
    mats["emissive_core"] = m

    # 10. Telemetry Cool-White Emissive
    m, nt, bsdf = _new_mat("TelemetryWhiteEmissive")
    bsdf.inputs["Base Color"].default_value = (0.85, 0.93, 1.0, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.15
    bsdf.inputs["Emission Color"].default_value = (0.84, 0.93, 1.0, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 4.2
    mats["emissive_white"] = m

    # 11. Precision Hardware Chrome
    m, nt, bsdf = _new_mat("PrecisionChrome")
    bsdf.inputs["Base Color"].default_value = (0.82, 0.85, 0.90, 1.0)
    bsdf.inputs["Metallic"].default_value = 1.0
    bsdf.inputs["Roughness"].default_value = 0.09
    mats["chrome"] = m

    # 12. Subtle Precision Gold Contact Accent
    m, nt, bsdf = _new_mat("PrecisionGoldPin")
    bsdf.inputs["Base Color"].default_value = (0.76, 0.60, 0.30, 1.0)
    bsdf.inputs["Metallic"].default_value = 1.0
    bsdf.inputs["Roughness"].default_value = 0.20
    mats["gold_pin"] = m

    # 13. Obsidian Studio Gallery Floor/Sweep
    m, nt, bsdf = _new_mat("ObsidianStudioSweep")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 95.0
    noise.inputs["Detail"].default_value = 5.0
    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["From Min"].default_value = 0.3
    rmap.inputs["From Max"].default_value = 0.7
    rmap.inputs["To Min"].default_value = 0.34
    rmap.inputs["To Max"].default_value = 0.46
    bsdf.inputs["Base Color"].default_value = (0.0010, 0.0012, 0.0020, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.08
    bsdf.inputs["Specular IOR Level"].default_value = 0.14
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])
    mats["studio_sweep"] = m

    return mats


def build_studio_sweep(scene, mat_sweep, z_floor=-1.80, width=32.0, height=16.0):
    """Build a seamless obsidian cyclorama behind and below the hero sculpture."""
    bm = bmesh.new()
    pts_yz = [(-12.0, z_floor), (3.5, z_floor)]
    radius = 5.5
    cy = 3.5
    cz = z_floor + radius
    segs = 20
    for i in range(1, segs + 1):
        ang = -math.pi / 2 + (math.pi / 2) * (i / segs)
        pts_yz.append((cy + radius * math.cos(ang), cz + radius * math.sin(ang)))
    pts_yz.append((cy + radius, z_floor + height))

    half_w = width / 2.0
    rows = []
    for y, z in pts_yz:
        v1 = bm.verts.new((-half_w, y, z))
        v2 = bm.verts.new((half_w, y, z))
        rows.append((v1, v2))

    for i in range(len(rows) - 1):
        bm.faces.new((rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]))

    mesh = bpy.data.meshes.new("ObsidianCyclorama")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("ObsidianCyclorama", mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat_sweep)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def _point_at(obj, target_vec):
    direction = Vector(target_vec) - obj.location
    rot_quat = direction.to_track_quat("-Z", "Y")
    obj.rotation_euler = rot_quat.to_euler()


def add_area_softbox(
    scene,
    name,
    location,
    target,
    energy,
    color=(1.0, 1.0, 1.0),
    size_x=3.0,
    size_y=3.0,
    spread_deg=70.0,
):
    """Create a rectangular studio softbox aimed at target."""
    ld = bpy.data.lights.new(name=name, type="AREA")
    ld.shape = "RECTANGLE"
    ld.size = size_x
    ld.size_y = size_y
    ld.energy = energy
    ld.color = color
    ld.spread = math.radians(spread_deg)
    obj = bpy.data.objects.new(name=name, object_data=ld)
    scene.collection.objects.link(obj)
    obj.location = Vector(location)
    _point_at(obj, Vector(target))
    return obj


def setup_studio_lighting(
    scene,
    accent_rgb=(0.04, 0.51, 0.96),
    target=(0.0, 0.0, 0.55),
    key_energy=340.0,
    rim_energy=660.0,
    overhead_energy=260.0,
    accent_energy=195.0,
    fill_energy=45.0,
):
    """4-point sculptural softbox rig tailored for dark titanium + optical glass."""
    add_area_softbox(
        scene,
        "KeySoftbox",
        location=(-4.8, -4.6, 4.4),
        target=target,
        energy=key_energy,
        color=(0.95, 0.97, 1.0),
        size_x=3.6,
        size_y=4.8,
        spread_deg=66.0,
    )
    add_area_softbox(
        scene,
        "HeroRimStrip",
        location=(4.8, 3.8, 4.4),
        target=target,
        energy=rim_energy,
        color=(0.82, 0.92, 1.0),
        size_x=1.4,
        size_y=5.4,
        spread_deg=44.0,
    )
    add_area_softbox(
        scene,
        "OverheadHairBar",
        location=(0.2, -0.4, 6.2),
        target=target,
        energy=overhead_energy,
        color=(0.92, 0.96, 1.0),
        size_x=5.0,
        size_y=0.70,
        spread_deg=46.0,
    )
    if accent_energy > 0.0:
        ar, ag, ab = accent_rgb
        add_area_softbox(
            scene,
            "AccentKicker",
            location=(4.2, -1.8, 1.6),
            target=target,
            energy=accent_energy,
            color=(ar, ag, ab),
            size_x=1.8,
            size_y=2.2,
            spread_deg=42.0,
        )
    if fill_energy > 0.0:
        add_area_softbox(
            scene,
            "SubtleCoolFill",
            location=(-5.8, -1.8, 0.6),
            target=target,
            energy=fill_energy,
            color=(0.68, 0.80, 1.0),
            size_x=3.2,
            size_y=2.4,
            spread_deg=85.0,
        )


def setup_camera(
    scene,
    location=(0.25, -11.6, 3.4),
    target=(0.0, 0.0, 0.65),
    lens_mm=70.0,
    shift_y=-0.18,
    fstop=3.8,
    focus_target=None,
):
    """Telephoto product studio camera with vertical lens shift for upper-60% framing."""
    cam_data = bpy.data.cameras.new("StudioCamera")
    cam_data.lens = lens_mm
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.sensor_width = 36.0
    cam_data.shift_y = shift_y
    cam_data.clip_start = 0.05
    cam_data.clip_end = 100.0

    cam_obj = bpy.data.objects.new("StudioCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = Vector(location)
    _point_at(cam_obj, Vector(target))

    focus_empty = bpy.data.objects.new("CameraFocus", None)
    scene.collection.objects.link(focus_empty)
    focus_empty.location = Vector(focus_target if focus_target is not None else target)

    cam_data.dof.use_dof = True
    cam_data.dof.focus_object = focus_empty
    cam_data.dof.aperture_fstop = fstop
    cam_data.dof.aperture_blades = 7

    scene.camera = cam_obj
    return cam_obj


def finalize_machined_mesh(
    obj,
    material,
    bevel_width=0.014,
    bevel_segments=4,
    angle_limit_deg=28.0,
    add_weighted_normal=True,
):
    """Apply crisp CNC bevels, smooth shading, and weighted normals."""
    if material is not None:
        if len(obj.data.materials) == 0:
            obj.data.materials.append(material)
        else:
            obj.data.materials[0] = material

    for poly in obj.data.polygons:
        poly.use_smooth = True

    if bevel_width and bevel_width > 0.0:
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width = bevel_width
        bev.segments = bevel_segments
        bev.limit_method = "ANGLE"
        bev.angle_limit = math.radians(angle_limit_deg)
        bev.miter_outer = "MITER_ARC"
        bev.use_clamp_overlap = True

    if add_weighted_normal:
        wn = obj.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
        wn.keep_sharp = True

    return obj


def add_machined_box(
    scene,
    name,
    size=(1.0, 1.0, 1.0),
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
    material=None,
    bevel_width=0.014,
    bevel_segments=4,
    parent=None,
):
    """Create a CNC-beveled precision rectangular block."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = size
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    if parent is not None:
        obj.parent = parent
    return finalize_machined_mesh(
        obj, material, bevel_width=bevel_width, bevel_segments=bevel_segments
    )


def add_chamfered_cylinder(
    scene,
    name,
    radius=0.5,
    depth=1.0,
    vertices=72,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
    material=None,
    bevel_width=0.012,
    bevel_segments=4,
    parent=None,
):
    """Create a high-segment CNC-turned cylinder with chamfered rims."""
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=vertices,
        radius1=radius,
        radius2=radius,
        depth=depth,
    )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    if parent is not None:
        obj.parent = parent
    return finalize_machined_mesh(
        obj, material, bevel_width=bevel_width, bevel_segments=bevel_segments
    )


def add_machined_ring(
    scene,
    name,
    outer_radius=1.0,
    inner_radius=0.82,
    thickness=0.16,
    segments=112,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
    material=None,
    bevel_width=0.012,
    bevel_segments=4,
    stepped_inner=False,
    parent=None,
):
    """Create a precision machined hollow ring or gimbal bezel."""
    bm = bmesh.new()
    hz = thickness * 0.5
    if stepped_inner:
        mid_r = inner_radius + (outer_radius - inner_radius) * 0.35
        profile = [
            (inner_radius, -hz * 0.72),
            (mid_r, -hz * 0.72),
            (mid_r, -hz),
            (outer_radius, -hz),
            (outer_radius, hz),
            (mid_r, hz),
            (mid_r, hz * 0.72),
            (inner_radius, hz * 0.72),
        ]
    else:
        profile = [
            (inner_radius, -hz),
            (outer_radius, -hz),
            (outer_radius, hz),
            (inner_radius, hz),
        ]

    rings = []
    for s in range(segments):
        ang = (2.0 * math.pi * s) / segments
        ca, sa = math.cos(ang), math.sin(ang)
        rings.append([bm.verts.new((r * ca, r * sa, z)) for (r, z) in profile])

    n_prof = len(profile)
    for s in range(segments):
        r0 = rings[s]
        r1 = rings[(s + 1) % segments]
        for p in range(n_prof):
            p_next = (p + 1) % n_prof
            bm.faces.new((r0[p], r1[p], r1[p_next], r0[p_next]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    if parent is not None:
        obj.parent = parent
    return finalize_machined_mesh(
        obj, material, bevel_width=bevel_width, bevel_segments=bevel_segments
    )


def add_optical_lens(
    scene,
    name,
    radius=0.6,
    center_thickness=0.28,
    edge_thickness=0.07,
    radial_segs=72,
    ring_segs=14,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
    material=None,
    parent=None,
):
    """Create a spherical-profile biconvex optical glass lens with ground edge."""
    bm = bmesh.new()
    dome_h = (center_thickness - edge_thickness) * 0.5
    he = edge_thickness * 0.5

    top_pole = bm.verts.new((0.0, 0.0, he + dome_h))
    bot_pole = bm.verts.new((0.0, 0.0, -(he + dome_h)))

    top_rings = []
    bot_rings = []
    for j in range(1, ring_segs + 1):
        t = j / ring_segs
        r = radius * math.sin(t * math.pi * 0.5)
        z = he + dome_h * math.cos(t * math.pi * 0.5)
        tr = []
        br = []
        for s in range(radial_segs):
            ang = 2.0 * math.pi * s / radial_segs
            ca, sa = math.cos(ang), math.sin(ang)
            tr.append(bm.verts.new((r * ca, r * sa, z)))
            br.append(bm.verts.new((r * ca, r * sa, -z)))
        top_rings.append(tr)
        bot_rings.append(br)

    for s in range(radial_segs):
        sn = (s + 1) % radial_segs
        bm.faces.new((top_pole, top_rings[0][s], top_rings[0][sn]))
    for j in range(ring_segs - 1):
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            bm.faces.new(
                (top_rings[j][s], top_rings[j + 1][s], top_rings[j + 1][sn], top_rings[j][sn])
            )
    for s in range(radial_segs):
        sn = (s + 1) % radial_segs
        bm.faces.new((top_rings[-1][s], bot_rings[-1][s], bot_rings[-1][sn], top_rings[-1][sn]))
    for j in range(ring_segs - 1):
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            bm.faces.new(
                (bot_rings[j + 1][s], bot_rings[j][s], bot_rings[j][sn], bot_rings[j + 1][sn])
            )
    for s in range(radial_segs):
        sn = (s + 1) % radial_segs
        bm.faces.new((bot_pole, bot_rings[0][sn], bot_rings[0][s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    if parent is not None:
        obj.parent = parent
    return finalize_machined_mesh(
        obj, material, bevel_width=0.005, bevel_segments=3, angle_limit_deg=35.0
    )


def add_strut_rod(
    scene,
    name,
    p1,
    p2,
    radius=0.018,
    segments=16,
    material=None,
    parent=None,
):
    """Connect any two 3D points with a precision machined cylindrical strut."""
    v1 = Vector(p1)
    v2 = Vector(p2)
    diff = v2 - v1
    length = diff.length
    if length < 1e-5:
        return None
    mid = (v1 + v2) * 0.5
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segments,
        radius1=radius,
        radius2=radius,
        depth=length,
    )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = mid
    obj.rotation_euler = diff.to_track_quat("Z", "Y").to_euler()
    if parent is not None:
        obj.parent = parent
    return finalize_machined_mesh(
        obj, material, bevel_width=0.0, add_weighted_normal=False
    )


def add_precision_sphere(
    scene,
    name,
    radius=0.04,
    subdivisions=3,
    location=(0.0, 0.0, 0.0),
    material=None,
    parent=None,
):
    """Create a smooth precision machined vertex node sphere."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=radius)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = Vector(location)
    if parent is not None:
        obj.parent = parent
    return finalize_machined_mesh(
        obj, material, bevel_width=0.0, add_weighted_normal=False
    )


def render_to_file(scene, output_path):
    """Render current scene to PNG and return elapsed seconds."""
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    scene.render.filepath = output_path
    t0 = time.perf_counter()
    bpy.ops.render.render(write_still=True)
    elapsed = time.perf_counter() - t0
    size_kb = os.path.getsize(output_path) / 1024.0
    print(f"[STUDIO_RIG] Rendered {output_path} in {elapsed:.2f}s ({size_kb:.1f} KB)")
    return elapsed
