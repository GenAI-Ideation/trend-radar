"""
Museum-grade parameterized 3D industrial design archetypes for Trend Radar.

Contains:
1. Pure-Python deterministic topic-to-archetype + surgical accent selector
   (importable outside Blender for unit tests and pre-planning).
2. Ten bespoke industrial 3D sculpture builders sharing `studio_rig.py`, matching
   the Apple M4 Keynote x Teenage Engineering x Linear x Dieter Rams craft bar.
"""

import hashlib
import math
import re

ARCHETYPE_IDS = (
    "dual_stack_breach",
    "optical_condenser",
    "crypto_lattice_vault",
    "silicon_wafer_stack",
    "neural_prism_array",
    "wasm_logic_engine",
    "cloud_monolith_cluster",
    "benchmark_balance_towers",
    "containment_sandbox",
    "protocol_bus_switch",
)

# Surgical high-contrast accent palette (validated #RRGGBB)
ACCENT_PALETTE = {
    "crimson": "#FF2A4B",
    "acid_lime": "#D4FF00",
    "sapphire": "#38BDF8",
    "amber": "#F59E0B",
    "violet": "#A78BFA",
    "emerald": "#34D399",
    "cyan": "#22D3EE",
    "coral": "#FB7185",
}

# Ordered keyword routing rules with strict ASCII word boundaries (?<![a-z0-9])...(?![a-z0-9])
# so short tokens like rce/ast/api/bus/ban never falsely match open-source/fast/resource/rapid/business.
TOPIC_ROUTING_RULES = [
    (
        re.compile(
            r"(?<![a-z0-9])(?:cve-\d{4}-\d+|rce|exploit|vulnerability|vulnerabilities|breach|zero[- ]?day|local[- ]?root|buffer[- ]?overflow|exfiltrat[a-z]*)(?![a-z0-9])|kernel.*(?:bug|panic|memory)|취약점|침해|원격.*손상|해킹|유출",
            re.IGNORECASE,
        ),
        "dual_stack_breach",
        ACCENT_PALETTE["crimson"],
    ),
    (
        re.compile(
            r"(?<![a-z0-9])(?:post[- ]?quantum|ml-dsa(?:-\d+)?|kyber|openssh|ecdsa|ssh|tls|cryptograph[a-z]*|sha-?[01]|md5|collision|signature|cipher)(?![a-z0-9])|양자내성|서명|암호|충돌",
            re.IGNORECASE,
        ),
        "crypto_lattice_vault",
        ACCENT_PALETTE["sapphire"],
    ),
    (
        re.compile(
            r"(?<![a-z0-9])(?:cost[- ]?efficiency|cost per task|cheaper|4x|1/4|token[- ]?compression)(?![a-z0-9])|token.*reduc|비용.*(?:절감|4분의|효율)|과제당 비용|추격",
            re.IGNORECASE,
        ),
        "optical_condenser",
        ACCENT_PALETTE["acid_lime"],
    ),
    (
        re.compile(
            r"(?<![a-z0-9])(?:gpu|cuda|vulkan|metal|fp8|gguf|quantiz[a-z]*|kv[- ]?cache|vram|tensor|silicon|wafer|npu|tok/s)(?![a-z0-9])|kv\s*메모리|양자화|커널.*최적화|칩",
            re.IGNORECASE,
        ),
        "silicon_wafer_stack",
        ACCENT_PALETTE["amber"],
    ),
    (
        re.compile(
            r"(?<![a-z0-9])(?:sandbox|guardrail|safety|policy|ban|privacy|audit|fraud|permission)(?![a-z0-9])|샌드박스|권한|가드레일|규제|감사|안전",
            re.IGNORECASE,
        ),
        "containment_sandbox",
        ACCENT_PALETTE["coral"],
    ),
    (
        re.compile(
            r"(?<![a-z0-9])(?:wasm|webassembly|compiler|formal[- ]?verif[a-z]*|rust|llvm|jit|ast|debugger)(?![a-z0-9])|컴파일러|정형.*검증",
            re.IGNORECASE,
        ),
        "wasm_logic_engine",
        ACCENT_PALETTE["cyan"],
    ),
    (
        re.compile(
            r"(?<![a-z0-9])(?:agent|agents|mcp|workflow|orchestrat[a-z]*|protocol|router|sdk|api|bus)(?![a-z0-9])|에이전트|워크플로|프로토콜|오케스트레이션",
            re.IGNORECASE,
        ),
        "protocol_bus_switch",
        ACCENT_PALETTE["violet"],
    ),
    (
        re.compile(
            r"(?<![a-z0-9])(?:benchmark|elo|leaderboard|vs|score|eval)(?![a-z0-9])|벤치마크|점수|비교|평가|순위",
            re.IGNORECASE,
        ),
        "benchmark_balance_towers",
        ACCENT_PALETTE["acid_lime"],
    ),
    (
        re.compile(
            r"(?<![a-z0-9])(?:freebsd|linux|kubernetes|docker|cluster|server|database|postgres|storage|network|800gbe)(?![a-z0-9])|클러스터|서버|인프라|네트워크",
            re.IGNORECASE,
        ),
        "cloud_monolith_cluster",
        ACCENT_PALETTE["emerald"],
    ),
    (
        re.compile(
            r"(?<![a-z0-9])(?:llm|gpt|claude|gemini|deepseek|qwen|llama|mistral|diffusion|multimodal|audio|video|model)(?![a-z0-9])|모델|추론|음원|비전",
            re.IGNORECASE,
        ),
        "neural_prism_array",
        ACCENT_PALETTE["sapphire"],
    ),
]

CATEGORY_FALLBACKS = {
    "ai-models": ("neural_prism_array", ACCENT_PALETTE["cyan"]),
    "agents": ("protocol_bus_switch", ACCENT_PALETTE["violet"]),
    "dev-tools": ("wasm_logic_engine", ACCENT_PALETTE["sapphire"]),
    "infra": ("cloud_monolith_cluster", ACCENT_PALETTE["emerald"]),
    "product": ("optical_condenser", ACCENT_PALETTE["coral"]),
    "open-source": ("protocol_bus_switch", ACCENT_PALETTE["emerald"]),
    "industry": ("benchmark_balance_towers", ACCENT_PALETTE["amber"]),
}


def deterministic_seed(slug):
    """Map a slug to a stable 32-bit unsigned integer seed."""
    digest = hashlib.sha256(str(slug or "trend-radar").encode("utf-8")).digest()
    return int.from_bytes(digest[:4], "big")


def select_archetype_and_accent(item, used_archetypes=None):
    """
    Choose the most topic-matched 3D archetype & surgical accent hex for a Trend item.
    Optionally avoids repeating an archetype already used in adjacent cards when possible.
    """
    slug = str(item.get("slug") or "")
    title = str(item.get("title") or "")
    original_title = str(item.get("originalTitle") or "")
    one_liner = str(item.get("oneLiner") or "")
    tags = " ".join(str(t) for t in (item.get("tags") or []))
    category = str(item.get("category") or "infra")
    haystack = f"{slug} {title} {original_title} {one_liner} {tags}"

    matched = []
    for regex, arch_id, accent_hex in TOPIC_ROUTING_RULES:
        if regex.search(haystack):
            matched.append((arch_id, accent_hex))

    used = set(used_archetypes or ())
    for arch_id, accent_hex in matched:
        if arch_id not in used:
            return arch_id, accent_hex
    if matched:
        return matched[0]

    cat_arch, cat_accent = CATEGORY_FALLBACKS.get(
        category, ("cloud_monolith_cluster", ACCENT_PALETTE["sapphire"])
    )
    if cat_arch not in used:
        return cat_arch, cat_accent

    seed = deterministic_seed(slug)
    candidates = [a for a in ARCHETYPE_IDS if a not in used] or list(ARCHETYPE_IDS)
    chosen = candidates[seed % len(candidates)]
    return chosen, cat_accent


# ---------------------------------------------------------------------------
# Blender 3D Scene Builders (lazy-import bpy/bmesh so module is testable outside Blender)
# ---------------------------------------------------------------------------

def _builder_dual_stack_breach(scene, rig, mats, accent_rgb, seed):
    import bpy
    import bmesh
    from mathutils import Vector, Euler

    hero = bpy.data.objects.new("HeroDualStackBreach", None)
    scene.collection.objects.link(hero)
    yaw = -26.0 + ((seed % 7) - 3) * 1.8
    hero.location = Vector((0.0, 0.0, 0.45))
    hero.rotation_euler = Euler((math.radians(5.0), math.radians(-2.0), math.radians(yaw)), "XYZ")

    # Twin parallel dual-stack bus rails
    for label, y_off, is_front in (("BusA", -0.62, True), ("BusB", 0.62, False)):
        rail = bpy.data.objects.new(label, None)
        scene.collection.objects.link(rail)
        rail.parent = hero
        rail.location = Vector((0.0, y_off, 0.0))
        rail_len = 7.4
        rig.add_machined_box(scene, f"{label}_Base", (rail_len, 0.62, 0.16), (0, 0, -0.14), material=mats["titanium_dark"], parent=rail)
        rig.add_machined_box(scene, f"{label}_Plinth", (rail_len - 0.15, 0.46, 0.12), (0, 0, -0.27), material=mats["ceramic_charcoal"], bevel_width=0.010, bevel_segments=3, parent=rail)
        for side in (-0.27, 0.27):
            rig.add_machined_box(scene, f"{label}_Rail_{side:+.2f}", (rail_len + 0.08, 0.055, 0.09), (0, side, -0.02), material=mats["titanium_silver"], bevel_width=0.008, bevel_segments=3, parent=rail)
        rig.add_machined_box(scene, f"{label}_Glass", (rail_len - 0.10, 0.42, 0.075), (0, 0, -0.025), material=mats["glass_smoked"], bevel_width=0.009, bevel_segments=3, parent=rail)
        rig.add_machined_box(scene, f"{label}_LED", (rail_len - 0.4, 0.014, 0.014), (0, -0.315 if is_front else 0.315, -0.11), material=mats["emissive_white"], bevel_width=0.002, bevel_segments=2, parent=rail)

        for idx, px in enumerate((-2.95, -2.25, -1.58, -0.95, 0.92, 1.56, 2.24, 2.95)):
            pkt_len = 0.44 if idx % 2 == 0 else 0.36
            pkt_h = 0.22 if is_front else 0.26
            corrupted = abs(px) < 1.15
            sign = 1.0 if px > 0 else -1.0
            pkt = bpy.data.objects.new(f"{label}_Pkt_{idx}", None)
            scene.collection.objects.link(pkt)
            pkt.parent = rail
            pkt.location = Vector((px + (sign * 0.14 if corrupted else 0.0), (0.12 if is_front else -0.14) * sign if corrupted else 0.0, 0.28 if corrupted else 0.14))
            if corrupted:
                pkt.rotation_euler = Euler((math.radians(14 * sign), math.radians(22 * sign), math.radians(-16 if is_front else 19)), "XYZ")
            rig.add_machined_box(scene, f"{label}_PB_{idx}", (pkt_len, 0.34, pkt_h), material=mats["glass_accent"] if corrupted else mats["glass_frosted"], bevel_width=0.016, parent=pkt)
            rig.add_machined_box(scene, f"{label}_PH_{idx}", (0.065, 0.36, pkt_h + 0.02), (-pkt_len * 0.5 + 0.025, 0, 0), material=mats["titanium_silver"], bevel_width=0.008, bevel_segments=3, parent=pkt)
            rig.add_machined_box(scene, f"{label}_PL_{idx}", (pkt_len * 0.55, 0.022, 0.014), (0.03, 0, pkt_h * 0.5 + 0.006), material=mats["emissive_accent"] if corrupted else mats["emissive_white"], bevel_width=0.003, bevel_segments=2, parent=pkt)

    # Fractured two-half stacked titanium monolith
    for side_name, loc, rot_d, glow_x in (
        ("Left", (-0.82, 0.0, 0.36), (-3.0, -10.0, 4.0), 0.39),
        ("Right", (0.88, 0.08, 0.56), (6.0, 18.5, -8.0), -0.375),
    ):
        half = bpy.data.objects.new(f"Monolith_{side_name}", None)
        scene.collection.objects.link(half)
        half.parent = hero
        half.location = Vector(loc)
        half.rotation_euler = Euler(tuple(math.radians(a) for a in rot_d), "XYZ")
        for k in range(6):
            z = -0.34 + k * 0.145
            sx = (k - 2.5) * 0.025 if side_name == "Right" else 0.0
            rig.add_machined_box(scene, f"{side_name}_Fin_{k}", (0.76, 1.86, 0.082), (sx, 0, z), material=mats["titanium_dark"] if k % 2 == 0 else mats["titanium_silver"], parent=half)
        rig.add_machined_box(scene, f"{side_name}_TopGlass", (0.55, 1.54, 0.115), (0.0, 0, 0.48), material=mats["glass_smoked"], parent=half)
        rig.add_machined_box(scene, f"{side_name}_Seam", (0.032, 1.65, 0.64), (glow_x, 0, 0.04), material=mats["emissive_accent"], bevel_width=0.005, bevel_segments=2, parent=half)

    # Razor crystal breach blade
    bm = bmesh.new()
    verts = [
        bm.verts.new((-0.024, -1.25, -0.30)), bm.verts.new((0.024, -1.25, -0.30)),
        bm.verts.new((0.030, 1.25, -0.18)), bm.verts.new((-0.030, 1.25, -0.18)),
        bm.verts.new((-0.11, -1.42, 0.62)), bm.verts.new((0.11, -1.42, 0.62)),
        bm.verts.new((0.12, 1.38, 0.80)), bm.verts.new((-0.12, 1.38, 0.80)),
        bm.verts.new((-0.038, -1.05, 1.38)), bm.verts.new((0.038, -1.05, 1.38)),
        bm.verts.new((0.044, 1.05, 1.72)), bm.verts.new((-0.044, 1.05, 1.72)),
    ]
    for f in (
        (0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7),
        (4, 5, 9, 8), (5, 6, 10, 9), (6, 7, 11, 10), (7, 4, 8, 11), (8, 9, 10, 11),
    ):
        bm.faces.new(tuple(verts[i] for i in f))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("BreachWedge")
    bm.to_mesh(mesh)
    bm.free()
    wedge = bpy.data.objects.new("BreachWedge", mesh)
    scene.collection.objects.link(wedge)
    wedge.parent = hero
    wedge.location = Vector((0.04, -0.02, 0.34))
    wedge.rotation_euler = Euler((math.radians(3.0), math.radians(-11.0), math.radians(16.0)), "XYZ")
    rig.finalize_machined_mesh(wedge, mats["glass_accent"], bevel_width=0.014, bevel_segments=4)
    rig.add_machined_box(scene, "WedgeSpine", (0.018, 2.05, 0.032), (0, 0, 1.24), (math.radians(8.5), 0, 0), material=mats["emissive_core"], bevel_width=0.004, bevel_segments=2, parent=wedge)
    rig.add_machined_box(scene, "WedgeEdge", (0.022, 2.48, 0.042), (0, 0, -0.22), (math.radians(2.8), 0, 0), material=mats["emissive_core"], bevel_width=0.004, bevel_segments=2, parent=wedge)
    rig.add_machined_box(scene, "WedgeClamp", (0.12, 1.55, 0.12), (0, 0.05, 1.46), (math.radians(8.5), 0, 0), material=mats["titanium_dark"], parent=wedge)

    rig.setup_studio_lighting(scene, accent_rgb=accent_rgb, target=(0, 0, 0.55), key_energy=330, rim_energy=680, overhead_energy=260, accent_energy=210, fill_energy=45)
    rig.setup_camera(scene, location=(0.15, -11.8, 4.35), target=(0, 0, 0.50), lens_mm=68.0, shift_y=-0.185, fstop=3.8, focus_target=(0, -0.05, 0.60))


def _builder_optical_condenser(scene, rig, mats, accent_rgb, seed):
    import bpy
    from mathutils import Vector, Euler

    hero = bpy.data.objects.new("HeroOpticalCondenser", None)
    scene.collection.objects.link(hero)
    hero.location = Vector((0.0, 0.0, 0.20))

    # Left heavy baseline tower + right sleek quarter-footprint tower
    t_left = bpy.data.objects.new("TowerBaseline", None)
    scene.collection.objects.link(t_left)
    t_left.parent = hero
    t_left.location = Vector((-1.15, 1.55, -0.42))
    t_left.rotation_euler = Euler((0, 0, math.radians(14.0)), "XYZ")
    rig.add_machined_box(scene, "TA_Core", (1.12, 1.12, 3.20), (0, 0, 1.60), material=mats["ceramic_charcoal"], bevel_width=0.024, parent=t_left)
    for i in range(13):
        rig.add_machined_box(scene, f"TA_Rib_{i}", (1.22, 1.22, 0.055), (0, 0, 0.28 + i * 0.23), material=mats["titanium_dark"] if i % 3 != 0 else mats["titanium_silver"], bevel_width=0.010, bevel_segments=3, parent=t_left)
    rig.add_machined_box(scene, "TA_Glass", (0.24, 0.14, 3.05), (0, -0.58, 1.62), material=mats["glass_frosted"], bevel_width=0.012, bevel_segments=3, parent=t_left)
    rig.add_machined_box(scene, "TA_Cap", (0.86, 0.03, 0.028), (0, -0.60, 3.16), material=mats["emissive_white"], bevel_width=0.004, bevel_segments=2, parent=t_left)

    t_right = bpy.data.objects.new("TowerLean", None)
    scene.collection.objects.link(t_right)
    t_right.parent = hero
    t_right.location = Vector((1.28, 1.15, -0.42))
    t_right.rotation_euler = Euler((0, 0, math.radians(-16.0)), "XYZ")
    rig.add_machined_box(scene, "TB_Core", (0.54, 0.54, 3.06), (0, 0, 1.53), material=mats["titanium_dark"], bevel_width=0.018, parent=t_right)
    rig.add_machined_box(scene, "TB_Sheath", (0.62, 0.62, 2.94), (0, 0, 1.52), material=mats["glass_smoked"], bevel_width=0.016, parent=t_right)
    for i in range(12):
        rig.add_machined_box(scene, f"TB_Col_{i}", (0.66, 0.66, 0.032), (0, 0, 0.28 + i * 0.23), material=mats["titanium_silver"], bevel_width=0.006, bevel_segments=3, parent=t_right)
    rig.add_machined_box(scene, "TB_Edge", (0.032, 0.032, 2.86), (-0.31, -0.31, 1.52), material=mats["emissive_accent"], bevel_width=0.005, bevel_segments=2, parent=t_right)
    rig.add_machined_box(scene, "TB_Crest", (0.50, 0.50, 0.042), (0, 0, 3.07), material=mats["emissive_core"], bevel_width=0.006, bevel_segments=2, parent=t_right)

    # Stepped optical condenser rail in foreground
    opt = bpy.data.objects.new("OpticalBench", None)
    scene.collection.objects.link(opt)
    opt.parent = hero
    opt.location = Vector((-0.05, -0.45, 0.52))
    opt.rotation_euler = Euler((math.radians(4.0), math.radians(-5.0), math.radians(16.0)), "XYZ")
    for yr in (-0.42, 0.42):
        rig.add_chamfered_cylinder(scene, f"OptRod_{yr:+.2f}", 0.042, 4.20, 32, (0, yr, -0.68), (0, math.radians(90), 0), material=mats["titanium_silver"], bevel_width=0.006, bevel_segments=3, parent=opt)
    rig.add_machined_box(scene, "OptBed", (4.35, 1.08, 0.14), (0, 0, -0.82), material=mats["titanium_dark"], parent=opt)

    stages = [
        (-1.32, 0.86, 0.70, 0.34, 0.69, 0.24, False),
        (-0.34, 0.68, 0.54, 0.32, 0.53, 0.22, False),
        (0.56, 0.48, 0.35, 0.30, 0.34, 0.18, True),
        (1.28, 0.34, 0.21, 0.38, 0.20, 0.13, True),
    ]
    rot90 = (0, math.radians(90), 0)
    for idx, (xp, out_r, in_r, blen, lr, lct, has_glow) in enumerate(stages):
        rig.add_machined_ring(scene, f"Barrel_{idx}", out_r, in_r, blen, 96, (xp, 0, 0), rot90, material=mats["titanium_dark"], stepped_inner=True, parent=opt)
        rig.add_machined_ring(scene, f"Collar_{idx}", out_r + 0.045, out_r - 0.02, 0.075, 96, (xp + blen * 0.18, 0, 0), rot90, material=mats["titanium_silver"], bevel_width=0.008, bevel_segments=3, parent=opt)
        rig.add_optical_lens(scene, f"Lens_{idx}", lr, lct, 0.05, location=(xp, 0, 0), rotation=rot90, material=mats["glass_lens"] if idx < 2 else mats["glass_accent"], parent=opt)
        if has_glow:
            rig.add_machined_ring(scene, f"Glow_{idx}", in_r + 0.032, in_r + 0.006, 0.024, 72, (xp + blen * 0.49, 0, 0), rot90, material=mats["emissive_accent"], bevel_width=0.003, bevel_segments=2, parent=opt)
        ch = max(0.14, 0.72 - out_r * 0.88)
        rig.add_machined_box(scene, f"Cradle_{idx}", (0.14, 0.90, ch), (xp, 0, -0.74 + ch * 0.5), material=mats["titanium_dark"], bevel_width=0.012, parent=opt)

    for wi in range(4):
        wx = -0.88 + wi * 0.095
        wr = 0.62 - wi * 0.032
        rig.add_machined_ring(scene, f"Wafer_{wi}", wr, wr - 0.055, 0.022, 84, (wx, 0, 0), rot90, material=mats["glass_frosted"] if wi % 2 == 0 else mats["titanium_silver"], bevel_width=0.004, bevel_segments=2, parent=opt)
    for ri, z_off in enumerate((-0.34, -0.17, 0.0, 0.17, 0.34)):
        rig.add_machined_box(scene, f"InRib_{ri}", (1.55, 0.06, 0.035), (-2.12, 0, z_off), material=mats["glass_frosted"], bevel_width=0.005, bevel_segments=2, parent=opt)
        rig.add_machined_box(scene, f"InFil_{ri}", (1.45, 0.016, 0.012), (-2.12, 0, z_off), material=mats["emissive_white"], bevel_width=0.002, bevel_segments=2, parent=opt)
    for ri, (z0, y0) in enumerate(((-0.34, 0), (0.34, 0), (0, -0.34), (0, 0.34))):
        rig.add_strut_rod(scene, f"Ray_{ri}", (-1.25, y0, z0), (1.25, y0 * 0.12, z0 * 0.12), 0.014, 16, material=mats["emissive_white"] if ri % 2 == 0 else mats["emissive_accent"], parent=opt)

    rig.add_chamfered_cylinder(scene, "CoreBeam", 0.026, 2.75, 36, (2.20, 0, 0), rot90, material=mats["emissive_core"], bevel_width=0.003, bevel_segments=2, parent=opt)
    rig.add_chamfered_cylinder(scene, "BeamSleeve", 0.072, 2.45, 48, (2.12, 0, 0), rot90, material=mats["glass_accent"], bevel_width=0.006, bevel_segments=3, parent=opt)

    rig.setup_studio_lighting(scene, accent_rgb=accent_rgb, target=(0, 0.2, 1.05), key_energy=360, rim_energy=640, overhead_energy=250, accent_energy=0.0, fill_energy=55)
    rig.add_area_softbox(scene, "TightAccentKicker", (3.8, -1.2, 1.8), (1.35, 0.6, 1.15), 145.0, accent_rgb, 1.2, 2.2, 34.0)
    rig.setup_camera(scene, location=(-0.45, -12.6, 3.35), target=(0, 0.2, 1.05), lens_mm=70.0, shift_y=-0.18, fstop=3.8, focus_target=(0.15, -0.35, 0.85))


def _builder_crypto_lattice_vault(scene, rig, mats, accent_rgb, seed):
    import bpy
    import bmesh
    from mathutils import Vector, Euler

    hero = bpy.data.objects.new("HeroCryptoLatticeVault", None)
    scene.collection.objects.link(hero)
    hero.location = Vector((0.0, 0.0, 1.05))

    # Central faceted hexagonal key crystal prism
    bm = bmesh.new()
    sides = 6
    top_tip = bm.verts.new((0, 0, 0.96))
    bot_tip = bm.verts.new((0, 0, -0.96))
    r_top, r_up, r_lo, r_bot = [], [], [], []
    for i in range(sides):
        ang = 2.0 * math.pi * i / sides
        ca, sa = math.cos(ang), math.sin(ang)
        r_top.append(bm.verts.new((0.36 * ca, 0.36 * sa, 0.68)))
        r_up.append(bm.verts.new((0.44 * ca, 0.44 * sa, 0.42)))
        r_lo.append(bm.verts.new((0.44 * ca, 0.44 * sa, -0.42)))
        r_bot.append(bm.verts.new((0.36 * ca, 0.36 * sa, -0.68)))
    for i in range(sides):
        inext = (i + 1) % sides
        bm.faces.new((top_tip, r_top[i], r_top[inext]))
        bm.faces.new((r_top[i], r_up[i], r_up[inext], r_top[inext]))
        bm.faces.new((r_up[i], r_lo[i], r_lo[inext], r_up[inext]))
        bm.faces.new((r_lo[i], r_bot[i], r_bot[inext], r_lo[inext]))
        bm.faces.new((bot_tip, r_bot[inext], r_bot[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("KeyPrism")
    bm.to_mesh(mesh)
    bm.free()
    prism = bpy.data.objects.new("KeyPrism", mesh)
    scene.collection.objects.link(prism)
    prism.parent = hero
    prism.rotation_euler = Euler((math.radians(10), math.radians(-12), math.radians(18 + (seed % 5) * 6)), "XYZ")
    rig.finalize_machined_mesh(prism, mats["glass_accent"], bevel_width=0.016, bevel_segments=4, angle_limit_deg=20.0)
    rig.add_chamfered_cylinder(scene, "PrismCore", 0.055, 1.18, 32, material=mats["emissive_core"], bevel_width=0.008, bevel_segments=3, parent=prism)

    # 3D Icosahedral post-quantum lattice cage
    cage = bpy.data.objects.new("LatticeCage", None)
    scene.collection.objects.link(cage)
    cage.parent = hero
    cage.rotation_euler = Euler((math.radians(18), math.radians(24), math.radians(-15)), "XYZ")
    phi = (1.0 + math.sqrt(5.0)) * 0.5
    raw = [
        (-1, phi, 0), (1, phi, 0), (-1, -phi, 0), (1, -phi, 0),
        (0, -1, phi), (0, 1, phi), (0, -1, -phi), (0, 1, -phi),
        (phi, 0, -1), (phi, 0, 1), (-phi, 0, -1), (-phi, 0, 1),
    ]
    scale = 1.05 / math.sqrt(1.0 + phi * phi)
    verts = [Vector(v) * scale for v in raw]
    edge_len = 2.0 * scale
    for i, v in enumerate(verts):
        rig.add_precision_sphere(scene, f"Node_{i}", 0.044, 3, v, material=mats["chrome"], parent=cage)
    e_idx = 0
    for i in range(len(verts)):
        for j in range(i + 1, len(verts)):
            if abs((verts[i] - verts[j]).length - edge_len) < 0.05:
                rig.add_strut_rod(scene, f"Strut_{e_idx}", verts[i], verts[j], 0.014, 14, material=mats["titanium_silver"], parent=cage)
                e_idx += 1

    # 3 interlocking machined titanium cryptographic rings
    r1 = bpy.data.objects.new("RingOuter", None)
    scene.collection.objects.link(r1)
    r1.parent = hero
    r1.rotation_euler = Euler((math.radians(66), math.radians(-18), math.radians(14)), "XYZ")
    rig.add_machined_ring(scene, "OuterBody", 1.84, 1.56, 0.22, 128, material=mats["titanium_dark"], stepped_inner=True, parent=r1)
    rig.add_machined_ring(scene, "OuterRace", 1.59, 1.535, 0.095, 128, material=mats["titanium_silver"], bevel_width=0.006, bevel_segments=3, parent=r1)
    for i in range(36):
        ang = 2.0 * math.pi * i / 36.0
        card = (i % 9 == 0)
        rig.add_machined_box(scene, f"Tick_{i}", (0.11 if card else 0.065, 0.024 if card else 0.014, 0.022), (1.70 * math.cos(ang), 1.70 * math.sin(ang), 0.112), (0, 0, ang), material=mats["emissive_accent"] if card else mats["titanium_silver"], bevel_width=0.003, bevel_segments=2, parent=r1)

    r2 = bpy.data.objects.new("RingMid", None)
    scene.collection.objects.link(r2)
    r2.parent = hero
    r2.rotation_euler = Euler((math.radians(-42), math.radians(36), math.radians(-22)), "XYZ")
    rig.add_machined_ring(scene, "MidBody", 1.50, 1.32, 0.16, 112, material=mats["titanium_silver"], stepped_inner=True, parent=r2)
    rig.add_machined_ring(scene, "MidBand", 1.515, 1.47, 0.055, 112, material=mats["ceramic_charcoal"], bevel_width=0.005, bevel_segments=2, parent=r2)

    r3 = bpy.data.objects.new("RingInner", None)
    scene.collection.objects.link(r3)
    r3.parent = hero
    r3.rotation_euler = Euler((math.radians(34), math.radians(58), math.radians(40)), "XYZ")
    rig.add_machined_ring(scene, "InnerBody", 1.24, 1.13, 0.11, 96, material=mats["ceramic_charcoal"], bevel_width=0.009, bevel_segments=3, parent=r3)
    rig.add_machined_ring(scene, "InnerGlow", 1.145, 1.120, 0.024, 96, material=mats["emissive_accent"], bevel_width=0.003, bevel_segments=2, parent=r3)

    # Levitation base plinth
    plinth = bpy.data.objects.new("LevPlinth", None)
    scene.collection.objects.link(plinth)
    plinth.parent = hero
    plinth.location = Vector((0, 0, -1.78))
    rig.add_machined_ring(scene, "PlinthBase", 1.55, 1.12, 0.10, 112, material=mats["titanium_dark"], parent=plinth)
    rig.add_machined_ring(scene, "PlinthHalo", 1.14, 1.105, 0.018, 112, (0, 0, 0.048), material=mats["emissive_accent"], bevel_width=0.003, bevel_segments=2, parent=plinth)

    rig.setup_studio_lighting(scene, accent_rgb=accent_rgb, target=(0, 0, 0.95), key_energy=340, rim_energy=660, overhead_energy=260, accent_energy=210, fill_energy=45)
    rig.setup_camera(scene, location=(0.35, -11.4, 3.25), target=(0, 0, 0.95), lens_mm=72.0, shift_y=-0.18, fstop=3.8, focus_target=(0, 0, 1.05))


def _builder_silicon_wafer_stack(scene, rig, mats, accent_rgb, seed):
    """Apple M4-inspired multi-die silicon package with HBM stacks & glowing optical traces."""
    import bpy
    from mathutils import Vector, Euler

    hero = bpy.data.objects.new("HeroSiliconWaferStack", None)
    scene.collection.objects.link(hero)
    hero.location = Vector((0.0, 0.0, 0.45))
    hero.rotation_euler = Euler((math.radians(14), math.radians(-8), math.radians(-32 + (seed % 5) * 4)), "XYZ")

    # Stepped multi-layer dark titanium substrate & ceramic interposer
    rig.add_machined_box(scene, "SubstrateBase", (3.6, 3.6, 0.22), (0, 0, -0.35), material=mats["ceramic_charcoal"], bevel_width=0.025, parent=hero)
    rig.add_machined_box(scene, "InterposerPlate", (3.1, 3.1, 0.14), (0, 0, -0.14), material=mats["titanium_dark"], bevel_width=0.018, parent=hero)
    rig.add_machined_box(scene, "SilverTrimFrame", (3.24, 3.24, 0.055), (0, 0, -0.22), material=mats["titanium_silver"], bevel_width=0.010, bevel_segments=3, parent=hero)

    # Perimeter gold/chrome micro-pin contact arrays
    for side in (-1, 1):
        for i in range(-5, 6):
            rig.add_machined_box(scene, f"PinX_{side}_{i}", (0.08, 0.20, 0.045), (i * 0.24, side * 1.66, -0.22), material=mats["gold_pin"], bevel_width=0.005, bevel_segments=2, parent=hero)
            rig.add_machined_box(scene, f"PinY_{side}_{i}", (0.20, 0.08, 0.045), (side * 1.66, i * 0.24, -0.22), material=mats["gold_pin"], bevel_width=0.005, bevel_segments=2, parent=hero)

    # 4 corner HBM stacked memory towers (precision alternating dark titanium + smoked glass wafers)
    for sx in (-1.02, 1.02):
        for sy in (-1.02, 1.02):
            for layer in range(5):
                z = 0.04 + layer * 0.115
                rig.add_machined_box(
                    scene,
                    f"HBM_{sx:+.0f}_{sy:+.0f}_{layer}",
                    (0.76, 0.76, 0.068),
                    (sx, sy, z),
                    material=mats["titanium_dark"] if layer % 2 == 0 else mats["glass_smoked"],
                    bevel_width=0.010,
                    bevel_segments=3,
                    parent=hero,
                )
            # Glowing optical interconnect bus from each HBM tower to central compute die
            rig.add_strut_rod(scene, f"Trace_{sx:+.0f}_{sy:+.0f}", (sx * 0.65, sy * 0.65, 0.12), (sx * 0.25, sy * 0.25, 0.30), 0.022, 16, material=mats["emissive_accent"], parent=hero)

    # Suspended central optical crystal compute die + precision silver heat-spreader collar
    rig.add_machined_box(scene, "DieCollar", (1.42, 1.42, 0.16), (0, 0, 0.34), material=mats["titanium_silver"], bevel_width=0.018, parent=hero)
    rig.add_machined_box(scene, "ComputeDieGlass", (1.22, 1.22, 0.36), (0, 0, 0.56), material=mats["glass_accent"], bevel_width=0.020, parent=hero)
    rig.add_machined_box(scene, "ComputeDieCore", (0.76, 0.76, 0.06), (0, 0, 0.48), material=mats["emissive_core"], bevel_width=0.008, bevel_segments=2, parent=hero)
    # Floating top smoked-glass heat-cap prism
    rig.add_machined_box(scene, "TopCapPlate", (1.56, 1.56, 0.09), (0, 0, 1.05), material=mats["glass_smoked"], bevel_width=0.016, parent=hero)

    rig.setup_studio_lighting(scene, accent_rgb=accent_rgb, target=(0, 0, 0.55), key_energy=350, rim_energy=660, overhead_energy=280, accent_energy=185, fill_energy=50)
    rig.setup_camera(scene, location=(0.2, -11.6, 4.45), target=(0, 0, 0.55), lens_mm=70.0, shift_y=-0.18, fstop=3.8, focus_target=(0, 0, 0.65))


def _builder_neural_prism_array(scene, rig, mats, accent_rgb, seed):
    """Layered radial optical tensor array converging on a crystalline core."""
    import bpy
    from mathutils import Vector, Euler

    hero = bpy.data.objects.new("HeroNeuralPrismArray", None)
    scene.collection.objects.link(hero)
    hero.location = Vector((0.0, 0.0, 0.90))
    hero.rotation_euler = Euler((math.radians(8), math.radians(-10), math.radians(15 + (seed % 5) * 5)), "XYZ")

    # Central glowing optical crystal lens sphere + precision dual equator rings
    rig.add_precision_sphere(scene, "CoreCrystal", 0.56, 4, (0, 0, 0), material=mats["glass_accent"], parent=hero)
    rig.add_precision_sphere(scene, "CoreEmitter", 0.24, 3, (0, 0, 0), material=mats["emissive_core"], parent=hero)
    rig.add_machined_ring(scene, "EquatorRing", 1.15, 1.00, 0.12, 96, rotation=(math.radians(78), math.radians(12), 0), material=mats["titanium_silver"], stepped_inner=True, parent=hero)

    # 3 layered concentric tiers of precision beveled smoked-glass attention blades
    for tier_idx, (n_blades, rad, z_off, h, tilt_deg) in enumerate((
        (10, 1.48, 0.42, 0.72, 22.0),
        (12, 1.72, -0.04, 0.88, -14.0),
        (8, 1.32, -0.52, 0.56, 28.0),
    )):
        for i in range(n_blades):
            ang = 2.0 * math.pi * i / n_blades + tier_idx * 0.28
            x, y = rad * math.cos(ang), rad * math.sin(ang)
            mat = mats["glass_smoked"] if i % 3 != 0 else mats["titanium_dark"]
            rig.add_machined_box(
                scene,
                f"Blade_{tier_idx}_{i}",
                (0.08, 0.34, h),
                (x, y, z_off),
                (math.radians(tilt_deg), 0, ang),
                material=mat,
                bevel_width=0.012,
                bevel_segments=3,
                parent=hero,
            )
            if i % 3 == 0:
                rig.add_strut_rod(scene, f"Synapse_{tier_idx}_{i}", (x * 0.92, y * 0.92, z_off), (x * 0.38, y * 0.38, z_off * 0.2), 0.014, 12, material=mats["emissive_accent"] if tier_idx == 1 else mats["chrome"], parent=hero)

    rig.setup_studio_lighting(scene, accent_rgb=accent_rgb, target=(0, 0, 0.90), key_energy=340, rim_energy=680, overhead_energy=260, accent_energy=195, fill_energy=45)
    rig.setup_camera(scene, location=(0.25, -11.4, 3.3), target=(0, 0, 0.85), lens_mm=72.0, shift_y=-0.18, fstop=3.6, focus_target=(0, 0, 0.90))


def _builder_wasm_logic_engine(scene, rig, mats, accent_rgb, seed):
    """Dieter Rams / Teenage Engineering modular compiler cartridge & verification stages."""
    import bpy
    from mathutils import Vector, Euler

    hero = bpy.data.objects.new("HeroWasmLogicEngine", None)
    scene.collection.objects.link(hero)
    hero.location = Vector((0.0, 0.0, 0.55))
    hero.rotation_euler = Euler((math.radians(10), math.radians(-6), math.radians(-22 + (seed % 5) * 4)), "XYZ")

    # Twin horizontal machined titanium bridge rails
    for y_r in (-0.72, 0.72):
        rig.add_machined_box(scene, f"BridgeRail_{y_r:+.2f}", (5.2, 0.14, 0.16), (0, y_r, -0.42), material=mats["titanium_silver"], bevel_width=0.014, parent=hero)
    rig.add_machined_box(scene, "ChassisPlate", (5.0, 1.64, 0.14), (0, 0, -0.56), material=mats["ceramic_charcoal"], bevel_width=0.018, parent=hero)

    # 5 stepped modular compiler stage cartridges (alternating dark titanium & frosted/accent optical glass)
    xs = (-1.75, -0.88, 0.0, 0.88, 1.75)
    heights = (0.95, 1.25, 1.55, 1.25, 0.95)
    for idx, (x, h) in enumerate(zip(xs, heights)):
        is_center = idx == 2
        rig.add_machined_box(scene, f"Cart_{idx}", (0.64, 1.28, h), (x, 0, -0.42 + h * 0.5), material=mats["glass_accent"] if is_center else (mats["titanium_dark"] if idx % 2 == 0 else mats["glass_frosted"]), bevel_width=0.020, parent=hero)
        # Precision top index cap + recessed status light bar
        rig.add_machined_box(scene, f"CartCap_{idx}", (0.68, 1.32, 0.09), (x, 0, -0.42 + h + 0.05), material=mats["titanium_silver"] if is_center else mats["titanium_dark"], bevel_width=0.010, bevel_segments=3, parent=hero)
        rig.add_machined_box(scene, f"CartLED_{idx}", (0.42, 0.03, 0.024), (x, -0.66, -0.42 + h - 0.14), material=mats["emissive_core"] if is_center else mats["emissive_accent"], bevel_width=0.004, bevel_segments=2, parent=hero)
        # Precision rotary calibration dial on front face
        rig.add_chamfered_cylinder(scene, f"Dial_{idx}", 0.16, 0.08, 48, (x, -0.68, 0.05), (math.radians(90), 0, 0), material=mats["chrome"] if is_center else mats["titanium_silver"], bevel_width=0.008, bevel_segments=3, parent=hero)

    # Central horizontal verification laser pipeline piercing all 5 stages
    rig.add_chamfered_cylinder(scene, "VerifyPipe", 0.042, 5.6, 32, (0, 0, 0.42), (0, math.radians(90), 0), material=mats["emissive_core"], bevel_width=0.004, bevel_segments=2, parent=hero)

    rig.setup_studio_lighting(scene, accent_rgb=accent_rgb, target=(0, 0, 0.65), key_energy=350, rim_energy=660, overhead_energy=260, accent_energy=185, fill_energy=50)
    rig.setup_camera(scene, location=(0.25, -11.8, 3.65), target=(0, 0, 0.60), lens_mm=70.0, shift_y=-0.18, fstop=3.8, focus_target=(0, 0, 0.65))


def _builder_cloud_monolith_cluster(scene, rig, mats, accent_rgb, seed):
    """Architectural cluster of fluted obsidian server blades with fiber-optic bus links."""
    import bpy
    from mathutils import Vector, Euler

    hero = bpy.data.objects.new("HeroCloudMonolithCluster", None)
    scene.collection.objects.link(hero)
    hero.location = Vector((0.0, 0.0, 0.15))
    hero.rotation_euler = Euler((0, 0, math.radians(-20 + (seed % 5) * 4)), "XYZ")

    # Stepped circular architectural plinth
    rig.add_chamfered_cylinder(scene, "ClusterPlinth", 2.25, 0.16, 96, (0, 0, -0.32), material=mats["ceramic_charcoal"], bevel_width=0.018, parent=hero)
    rig.add_machined_ring(scene, "ClusterRing", 2.30, 2.16, 0.06, 96, (0, 0, -0.22), material=mats["titanium_silver"], bevel_width=0.008, bevel_segments=3, parent=hero)

    # 7 staggered architectural blade monoliths of varying heights
    blade_specs = [
        (-1.35, 0.35, 1.85, False),
        (-0.88, -0.25, 2.35, False),
        (-0.40, 0.15, 2.75, True),
        (0.08, -0.10, 3.05, True),
        (0.56, 0.25, 2.55, False),
        (1.04, -0.20, 2.15, False),
        (1.48, 0.30, 1.70, False),
    ]
    for i, (bx, by, bh, is_hero) in enumerate(blade_specs):
        rig.add_machined_box(scene, f"Blade_{i}", (0.34, 1.18, bh), (bx, by, -0.24 + bh * 0.5), material=mats["titanium_dark"] if i % 2 == 0 else mats["ceramic_charcoal"], bevel_width=0.016, parent=hero)
        rig.add_machined_box(scene, f"BladeGlass_{i}", (0.09, 1.06, bh - 0.18), (bx + 0.18, by, -0.24 + bh * 0.5), material=mats["glass_accent"] if is_hero else mats["glass_smoked"], bevel_width=0.010, bevel_segments=3, parent=hero)
        rig.add_machined_box(scene, f"BladeLED_{i}", (0.024, 0.86, 0.028), (bx, by - 0.59, -0.24 + bh - 0.14), material=mats["emissive_core"] if is_hero else mats["emissive_white"], bevel_width=0.003, bevel_segments=2, parent=hero)

    # Precision horizontal chrome bus bars linking the cluster
    for z_bus in (0.65, 1.45):
        rig.add_chamfered_cylinder(scene, f"BusBar_{z_bus:.2f}", 0.036, 3.6, 32, (0.05, -0.55, z_bus), (0, math.radians(90), 0), material=mats["chrome"], bevel_width=0.005, bevel_segments=2, parent=hero)
    rig.add_chamfered_cylinder(scene, "FiberLink", 0.028, 3.8, 32, (0.05, -0.62, 1.05), (0, math.radians(90), 0), material=mats["emissive_accent"], bevel_width=0.003, bevel_segments=2, parent=hero)

    rig.setup_studio_lighting(scene, accent_rgb=accent_rgb, target=(0, 0, 1.05), key_energy=340, rim_energy=680, overhead_energy=250, accent_energy=190, fill_energy=50)
    rig.setup_camera(scene, location=(0.25, -12.2, 3.35), target=(0, 0, 1.05), lens_mm=70.0, shift_y=-0.18, fstop=3.8, focus_target=(0, 0, 1.10))


def _builder_benchmark_balance_towers(scene, rig, mats, accent_rgb, seed):
    """Architectural metrology balance beam with calibrated glass benchmark columns."""
    import bpy
    from mathutils import Vector, Euler

    hero = bpy.data.objects.new("HeroBenchmarkBalance", None)
    scene.collection.objects.link(hero)
    hero.location = Vector((0.0, 0.0, 0.35))
    hero.rotation_euler = Euler((0, 0, math.radians(10 - (seed % 5) * 3)), "XYZ")

    # Central precision fulcrum column + chamfered titanium balance beam
    rig.add_chamfered_cylinder(scene, "FulcrumBase", 0.85, 0.14, 72, (0, 0, -0.35), material=mats["titanium_dark"], parent=hero)
    rig.add_chamfered_cylinder(scene, "FulcrumPillar", 0.18, 1.55, 48, (0, 0, 0.45), material=mats["titanium_silver"], parent=hero)
    rig.add_machined_ring(scene, "FulcrumCollar", 0.34, 0.20, 0.18, 64, (0, 0, 1.22), (math.radians(90), 0, 0), material=mats["titanium_dark"], parent=hero)

    # Tilted precision horizontal metrology beam
    beam = bpy.data.objects.new("BalanceBeam", None)
    scene.collection.objects.link(beam)
    beam.parent = hero
    beam.location = Vector((0, 0, 1.22))
    beam.rotation_euler = Euler((0, math.radians(-6.5), 0), "XYZ")
    rig.add_machined_box(scene, "BeamBar", (4.4, 0.22, 0.14), material=mats["titanium_dark"], bevel_width=0.014, parent=beam)
    rig.add_machined_box(scene, "BeamDatum", (4.2, 0.025, 0.025), (0, -0.115, 0), material=mats["emissive_accent"], bevel_width=0.003, bevel_segments=2, parent=beam)

    # Left & Right stacked glass/titanium counterweight calibration stacks
    for side, count, is_accent in ((-1.75, 5, False), (1.75, 7, True)):
        rig.add_chamfered_cylinder(scene, f"Pan_{side:+.0f}", 0.72, 0.08, 64, (side, 0, 0.12), material=mats["titanium_silver"], bevel_width=0.008, bevel_segments=3, parent=beam)
        for k in range(count):
            r = 0.56 - k * 0.032
            z = 0.24 + k * 0.17
            mat = mats["glass_accent"] if (is_accent and k >= count - 2) else (mats["glass_smoked"] if k % 2 == 0 else mats["titanium_dark"])
            rig.add_chamfered_cylinder(scene, f"Disc_{side:+.0f}_{k}", r, 0.11, 64, (side, 0, z), material=mat, bevel_width=0.010, bevel_segments=3, parent=beam)
        if is_accent:
            rig.add_machined_ring(scene, "TopBeacon", 0.36, 0.28, 0.035, 64, (side, 0, 0.24 + count * 0.17), material=mats["emissive_core"], bevel_width=0.004, bevel_segments=2, parent=beam)

    rig.setup_studio_lighting(scene, accent_rgb=accent_rgb, target=(0, 0, 1.15), key_energy=350, rim_energy=660, overhead_energy=260, accent_energy=180, fill_energy=50)
    rig.setup_camera(scene, location=(0.20, -12.4, 3.25), target=(0, 0, 1.10), lens_mm=70.0, shift_y=-0.18, fstop=3.8, focus_target=(0, 0, 1.15))


def _builder_containment_sandbox(scene, rig, mats, accent_rgb, seed):
    """Multi-layered chamfered titanium & frosted quartz isolation containment vault."""
    import bpy
    from mathutils import Vector, Euler

    hero = bpy.data.objects.new("HeroContainmentSandbox", None)
    scene.collection.objects.link(hero)
    hero.location = Vector((0.0, 0.0, 0.90))
    hero.rotation_euler = Euler((math.radians(14), math.radians(-12), math.radians(28 + (seed % 5) * 5)), "XYZ")

    # Outer frosted glass isolation cube shell (open framed by 12 titanium chamfer struts)
    rig.add_machined_box(scene, "OuterGlassPod", (2.15, 2.15, 2.15), material=mats["glass_smoked"], bevel_width=0.06, bevel_segments=5, parent=hero)

    # 8 precision machined silver titanium corner bumpers clamping the isolation vault
    for sx in (-1.04, 1.04):
        for sy in (-1.04, 1.04):
            for sz in (-1.04, 1.04):
                rig.add_machined_box(scene, f"Corner_{sx:+.0f}_{sy:+.0f}_{sz:+.0f}", (0.38, 0.38, 0.38), (sx, sy, sz), material=mats["titanium_silver"], bevel_width=0.024, parent=hero)

    # Inner suspended dark titanium core monolith + glowing surgical containment belt
    rig.add_machined_box(scene, "InnerCore", (1.12, 1.12, 1.12), rotation=(math.radians(18), math.radians(24), math.radians(12)), material=mats["titanium_dark"], bevel_width=0.036, parent=hero)
    rig.add_machined_box(scene, "InnerCoreGlow", (1.18, 1.18, 0.06), rotation=(math.radians(18), math.radians(24), math.radians(12)), material=mats["emissive_core"], bevel_width=0.008, bevel_segments=2, parent=hero)

    # Horizontal safety containment halo ring orbiting outside the vault
    rig.add_machined_ring(scene, "SafetyCollar", 2.05, 1.88, 0.14, 112, rotation=(math.radians(18), math.radians(-12), 0), material=mats["ceramic_charcoal"], stepped_inner=True, parent=hero)
    rig.add_machined_ring(scene, "SafetyBeam", 1.90, 1.86, 0.026, 112, rotation=(math.radians(18), math.radians(-12), 0), material=mats["emissive_accent"], bevel_width=0.003, bevel_segments=2, parent=hero)

    rig.setup_studio_lighting(scene, accent_rgb=accent_rgb, target=(0, 0, 0.90), key_energy=340, rim_energy=680, overhead_energy=260, accent_energy=195, fill_energy=50)
    rig.setup_camera(scene, location=(0.25, -11.6, 3.35), target=(0, 0, 0.85), lens_mm=70.0, shift_y=-0.18, fstop=3.8, focus_target=(0, 0, 0.90))


def _builder_protocol_bus_switch(scene, rig, mats, accent_rgb, seed):
    """Multi-port precision optical crossbar switch matrix with routed light pipes."""
    import bpy
    from mathutils import Vector, Euler

    hero = bpy.data.objects.new("HeroProtocolBusSwitch", None)
    scene.collection.objects.link(hero)
    hero.location = Vector((0.0, 0.0, 0.65))
    hero.rotation_euler = Euler((math.radians(22), math.radians(-10), math.radians(-30 + (seed % 5) * 4)), "XYZ")

    # Main chamfered dark titanium switch matrix baseplate
    rig.add_machined_box(scene, "MatrixChassis", (3.8, 3.8, 0.24), (0, 0, -0.25), material=mats["titanium_dark"], bevel_width=0.024, parent=hero)
    rig.add_machined_box(scene, "MatrixTrim", (3.92, 3.92, 0.07), (0, 0, -0.34), material=mats["titanium_silver"], bevel_width=0.012, bevel_segments=3, parent=hero)

    # Orthogonal intersecting frosted glass waveguides (3x3 grid)
    for idx, pos in enumerate((-1.05, 0.0, 1.05)):
        is_mid = idx == 1
        rig.add_machined_box(scene, f"WaveX_{idx}", (4.5, 0.26, 0.14), (0, pos, 0.02), material=mats["glass_accent"] if is_mid else mats["glass_frosted"], bevel_width=0.014, parent=hero)
        rig.add_machined_box(scene, f"WaveY_{idx}", (0.26, 4.5, 0.14), (pos, 0, 0.06), material=mats["glass_accent"] if is_mid else mats["glass_smoked"], bevel_width=0.014, parent=hero)
        if is_mid:
            rig.add_machined_box(scene, "CorePipeX", (4.6, 0.036, 0.036), (0, 0, 0.04), material=mats["emissive_core"], bevel_width=0.005, bevel_segments=2, parent=hero)
            rig.add_machined_box(scene, "CorePipeY", (0.036, 4.6, 0.036), (0, 0, 0.08), material=mats["emissive_accent"], bevel_width=0.005, bevel_segments=2, parent=hero)

    # 9 machined optical junction cylinders at every crossbar intersection
    for ix, px in enumerate((-1.05, 0.0, 1.05)):
        for iy, py in enumerate((-1.05, 0.0, 1.05)):
            is_center = ix == 1 and iy == 1
            h = 0.68 if is_center else 0.34
            r = 0.36 if is_center else 0.22
            rig.add_chamfered_cylinder(scene, f"Junc_{ix}_{iy}", r, h, 48, (px, py, h * 0.5), material=mats["titanium_silver"] if is_center else mats["ceramic_charcoal"], bevel_width=0.014, parent=hero)
            if is_center:
                rig.add_machined_ring(scene, "CenterHalo", 0.44, 0.38, 0.05, 64, (0, 0, 0.68), material=mats["emissive_core"], bevel_width=0.005, bevel_segments=2, parent=hero)
                rig.add_optical_lens(scene, "CenterLens", 0.32, 0.22, 0.06, location=(0, 0, 0.72), material=mats["glass_accent"], parent=hero)
            else:
                rig.add_chamfered_cylinder(scene, f"Cap_{ix}_{iy}", 0.14, 0.05, 32, (px, py, h + 0.03), material=mats["chrome"], bevel_width=0.006, bevel_segments=2, parent=hero)

    rig.setup_studio_lighting(scene, accent_rgb=accent_rgb, target=(0, 0, 0.55), key_energy=350, rim_energy=680, overhead_energy=270, accent_energy=195, fill_energy=50)
    rig.setup_camera(scene, location=(0.25, -11.6, 4.55), target=(0, 0, 0.55), lens_mm=70.0, shift_y=-0.18, fstop=3.8, focus_target=(0, 0, 0.65))


ARCHETYPE_BUILDERS = {
    "dual_stack_breach": _builder_dual_stack_breach,
    "optical_condenser": _builder_optical_condenser,
    "crypto_lattice_vault": _builder_crypto_lattice_vault,
    "silicon_wafer_stack": _builder_silicon_wafer_stack,
    "neural_prism_array": _builder_neural_prism_array,
    "wasm_logic_engine": _builder_wasm_logic_engine,
    "cloud_monolith_cluster": _builder_cloud_monolith_cluster,
    "benchmark_balance_towers": _builder_benchmark_balance_towers,
    "containment_sandbox": _builder_containment_sandbox,
    "protocol_bus_switch": _builder_protocol_bus_switch,
}


def build_archetype_scene(
    scene,
    rig,
    archetype_id,
    accent_hex="#38BDF8",
    seed=0,
    width=1080,
    height=1350,
    samples=24,
    engine="CYCLES",
    time_limit=45.0,
):
    """Build a complete museum-grade Blender scene for the requested archetype."""
    arch = archetype_id if archetype_id in ARCHETYPE_BUILDERS else "cloud_monolith_cluster"
    accent_rgb = rig.hex_to_linear_rgb(accent_hex)

    rig.configure_metal_cycles(
        scene,
        width=width,
        height=height,
        samples=samples,
        exposure=0.10,
        engine=engine,
        time_limit=time_limit,
        use_bloom=True,
        bloom_threshold=1.45,
        bloom_strength=0.14,
        bloom_size=0.58,
    )
    tint = (
        max(0.004, accent_rgb[0] * 0.012),
        max(0.005, accent_rgb[1] * 0.012),
        max(0.008, accent_rgb[2] * 0.015),
    )
    rig.setup_world_obsidian(scene, tint=tint, strength=0.09)
    mats = rig.make_material_library(accent_rgb=accent_rgb)
    rig.build_studio_sweep(scene, mats["studio_sweep"], z_floor=-1.82)

    ARCHETYPE_BUILDERS[arch](scene, rig, mats, accent_rgb, seed)
    return arch
