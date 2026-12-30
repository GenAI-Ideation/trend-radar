"""
Single-process headless Blender 5.x batch cover renderer for Trend Radar.

Usage:
  node pipeline/blender/run-batch.mjs --timeout-sec 300 -- \
    --input "$WORK/briefing.json" --out-dir "$WORK/covers" \
    [--scenes-dir "$WORK/scenes"] [--samples 24] [--res 1080x1350] \
    [--format jpeg|webp] [--item-timeout 45] [--limit 20]

Features:
- Keeps Cycles Metal GPU device & PSO kernels warm inside one Blender process.
- Defaults to high-efficiency JPEG via Blender's native encoder (quality ladder
  84..46, guaranteed <= 512 KB, zero external cwebp/Pillow dependency, 100%
  compatible with browsers, HTML5 Canvas 2D, and next/og resvg!).
- Optional --format webp with 30s subprocess timeout & automatic JPEG fallback.
- Isolates both custom per-slug bpy scripts AND rendering under (Exception, SystemExit),
  re-fetches bpy.context.scene + validates scene.camera, and falls back to archetypes.py.
- Flushes manifest.json incrementally after every item and cleans up temp files.
"""

import argparse
import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
import time
import traceback

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import archetypes

MAX_UPLOAD_BYTES = 512 * 1024
# Aligned with src/lib/media-validation.mjs & src/lib/publish-schema.mjs (2..140 char kebab-case)
SLUG_RE = re.compile(r"^(?=.{2,140}$)[a-z0-9]+(?:-[a-z0-9]+)*$")
ACCENT_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")


def parse_cli_args(argv):
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Trend Radar Blender batch cover renderer")
    parser.add_argument("--input", required=True, help="Path to briefing.json or items array JSON")
    parser.add_argument("--out-dir", required=True, help="Output directory for covers & manifest.json")
    parser.add_argument("--scenes-dir", default=None, help="Optional directory containing custom <slug>.py bpy scripts")
    parser.add_argument("--samples", type=int, default=24, help="Cycles samples (default: 24)")
    parser.add_argument("--res", default="1080x1350", help="Resolution WxH (default: 1080x1350)")
    parser.add_argument("--engine", default="CYCLES", choices=("CYCLES", "BLENDER_EEVEE"))
    parser.add_argument("--format", default="jpeg", choices=("jpeg", "webp"), help="Output image format (default: jpeg for native next/og compatibility)")
    parser.add_argument("--item-timeout", type=float, default=45.0, help="Per-item Cycles time_limit in seconds (default: 45)")
    parser.add_argument("--limit", type=int, default=0, help="Optional max items to render (0 = all)")
    parser.add_argument("--keep-png", action="store_true", help="Keep intermediate PNG when --format webp is used")
    return parser.parse_args(argv)


def parse_resolution(res_str):
    parts = str(res_str).lower().split("x")
    if len(parts) != 2:
        raise ValueError(f"Invalid --res format: {res_str} (expected WxH e.g. 1080x1350)")
    w, h = int(parts[0]), int(parts[1])
    if w < 256 or h < 256 or w > 4096 or h > 4096:
        raise ValueError(f"Resolution out of bounds: {w}x{h}")
    return w, h


def load_items(input_path):
    with open(input_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    if isinstance(data, list):
        return data
    if isinstance(data, dict) and isinstance(data.get("items"), list):
        return data["items"]
    raise ValueError("Input JSON must be an array of items or an object containing an 'items' array.")


def _safe_remove(path):
    try:
        if path and os.path.exists(path):
            os.remove(path)
    except OSError:
        pass


def save_render_as_jpeg_under_cap(scene, jpg_path, quality_ladder=(84, 76, 68, 58, 46)):
    """Save the already-rendered 'Render Result' image as JPEG <= 512 KB via Blender native encoder."""
    import bpy

    render_result = bpy.data.images.get("Render Result")
    if render_result is None:
        raise RuntimeError("Blender 'Render Result' image buffer is missing.")

    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.color_mode = "RGB"

    for quality in quality_ladder:
        scene.render.image_settings.quality = quality
        render_result.save_render(filepath=jpg_path, scene=scene)
        size = os.path.getsize(jpg_path)
        if 0 < size <= MAX_UPLOAD_BYTES:
            return jpg_path, "image/jpeg", size

    _safe_remove(jpg_path)
    raise RuntimeError(f"Rendered JPEG exceeded {MAX_UPLOAD_BYTES} bytes even at minimum quality.")


def encode_output_image(scene, out_dir, slug, fmt="jpeg", keep_png=False):
    """
    Encode the current rendered frame to JPEG (default) or WebP <= 512 KB.
    For --format webp, uses cwebp/Pillow with 30s timeout and falls back cleanly
    to native JPEG <= 512 KB (never multi-MB PNG).
    """
    import bpy

    jpg_path = os.path.join(out_dir, f"{slug}.jpg")
    webp_path = os.path.join(out_dir, f"{slug}.webp")
    png_path = os.path.join(out_dir, f"{slug}.png")

    if fmt == "jpeg":
        return save_render_as_jpeg_under_cap(scene, jpg_path)

    # WebP mode: save temporary PNG from Render Result, then compress with 30s timeout
    render_result = bpy.data.images.get("Render Result")
    if render_result is None:
        raise RuntimeError("Blender 'Render Result' image buffer is missing.")

    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    render_result.save_render(filepath=png_path, scene=scene)

    cwebp_bin = shutil.which("cwebp")
    if cwebp_bin:
        for quality in (86, 78, 70, 60, 48, 36):
            try:
                subprocess.run(
                    [cwebp_bin, "-quiet", "-q", str(quality), png_path, "-o", webp_path],
                    check=True,
                    timeout=30,
                )
                size = os.path.getsize(webp_path)
                if 0 < size <= MAX_UPLOAD_BYTES:
                    if not keep_png:
                        _safe_remove(png_path)
                    return webp_path, "image/webp", size
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired, OSError) as exc:
                print(f"[BATCH_RENDER] cwebp failed for {slug} (q={quality}): {exc}")
                _safe_remove(webp_path)
                break

    try:
        from PIL import Image

        with Image.open(png_path) as im:
            for quality in (86, 78, 70, 60, 48, 36):
                im.save(webp_path, format="WEBP", quality=quality, method=6)
                size = os.path.getsize(webp_path)
                if 0 < size <= MAX_UPLOAD_BYTES:
                    if not keep_png:
                        _safe_remove(png_path)
                    return webp_path, "image/webp", size
    except Exception:
        _safe_remove(webp_path)

    # Clean fallback: encode via native Blender JPEG <= 512 KB instead of leaving a multi-MB PNG
    if not keep_png:
        _safe_remove(png_path)
    _safe_remove(webp_path)
    return save_render_as_jpeg_under_cap(scene, jpg_path)


def run_custom_scene(custom_script_path, scene, rig, item, accent_hex, width, height, samples, engine, time_limit):
    """Execute a per-slug custom bpy scene script exposing build_scene(...)."""
    spec = importlib.util.spec_from_file_location("custom_trend_scene", custom_script_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Could not load custom scene module: {custom_script_path}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    if not hasattr(mod, "build_scene"):
        raise AttributeError(
            f"Custom scene {custom_script_path} must define build_scene(scene, rig, item, accent_hex, width, height, samples, engine)"
        )
    mod.build_scene(
        scene=scene,
        rig=rig,
        item=item,
        accent_hex=accent_hex,
        width=width,
        height=height,
        samples=samples,
        engine=engine,
    )
    import bpy

    active_scene = bpy.context.scene
    if active_scene.camera is None:
        raise RuntimeError(f"Custom scene {custom_script_path} did not configure scene.camera.")
    if active_scene.render.engine == "CYCLES" and time_limit > 0 and hasattr(active_scene.cycles, "time_limit"):
        if not active_scene.cycles.time_limit or active_scene.cycles.time_limit > time_limit:
            active_scene.cycles.time_limit = float(time_limit)
    return active_scene


def write_manifest(out_dir, args, width, height, batch_start, entries):
    """Flush manifest.json atomically after each item so partial batches remain usable."""
    manifest = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "engine": args.engine,
        "format": args.format,
        "resolution": f"{width}x{height}",
        "samples": args.samples,
        "itemTimeoutSeconds": args.item_timeout,
        "totalSeconds": round(time.perf_counter() - batch_start, 2),
        "renderedCount": sum(1 for e in entries if e.get("ok")),
        "failedCount": sum(1 for e in entries if not e.get("ok")),
        "items": entries,
    }
    manifest_path = os.path.join(out_dir, "manifest.json")
    tmp_path = f"{manifest_path}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
    os.replace(tmp_path, manifest_path)
    return manifest, manifest_path


def render_current_scene(scene):
    """Execute in-memory Cycles/EEVEE render and return elapsed seconds."""
    import bpy

    t0 = time.perf_counter()
    bpy.ops.render.render(write_still=False)
    return time.perf_counter() - t0


def main():
    import bpy
    import studio_rig as rig

    args = parse_cli_args(sys.argv)
    width, height = parse_resolution(args.res)
    items = load_items(args.input)
    if args.limit > 0:
        items = items[: args.limit]

    os.makedirs(args.out_dir, exist_ok=True)
    used_archetypes = []
    manifest_entries = []
    batch_start = time.perf_counter()

    for idx, item in enumerate(items):
        slug = str(item.get("slug") or "").strip()
        if not SLUG_RE.match(slug):
            print(f"[BATCH_RENDER] Skipping invalid slug at index {idx}: {slug!r}")
            manifest_entries.append(
                {"slug": slug, "ok": False, "error": "Invalid slug format"}
            )
            write_manifest(args.out_dir, args, width, height, batch_start, manifest_entries)
            continue

        arch_id, accent_hex = archetypes.select_archetype_and_accent(
            item, used_archetypes=used_archetypes[-4:]
        )
        if isinstance(item.get("coverAccentColor"), str) and ACCENT_RE.match(
            item["coverAccentColor"].strip()
        ):
            accent_hex = item["coverAccentColor"].strip().upper()
        seed = archetypes.deterministic_seed(slug)

        source_kind = "archetype"
        custom_error = None

        try:
            custom_path = (
                os.path.join(args.scenes_dir, f"{slug}.py")
                if args.scenes_dir
                else None
            )
            rendered = False
            render_sec = 0.0
            final_path = None
            content_type = None
            size_bytes = 0

            if custom_path and os.path.isfile(custom_path):
                try:
                    scene = rig.reset_scene()
                    active_scene = run_custom_scene(
                        custom_path,
                        scene,
                        rig,
                        item,
                        accent_hex,
                        width,
                        height,
                        args.samples,
                        args.engine,
                        args.item_timeout,
                    )
                    render_sec = render_current_scene(active_scene)
                    final_path, content_type, size_bytes = encode_output_image(
                        active_scene,
                        args.out_dir,
                        slug,
                        fmt=args.format,
                        keep_png=args.keep_png,
                    )
                    source_kind = "custom"
                    rendered = True
                except (Exception, SystemExit) as custom_exc:
                    custom_error = f"{type(custom_exc).__name__}: {custom_exc}"
                    print(
                        f"[BATCH_RENDER] Custom scene failed for {slug} ({custom_error}); falling back to archetype '{arch_id}'."
                    )
                    for ext in (".png", ".jpg", ".webp"):
                        _safe_remove(os.path.join(args.out_dir, f"{slug}{ext}"))

            if not rendered:
                scene = rig.reset_scene()
                archetypes.build_archetype_scene(
                    scene,
                    rig,
                    arch_id,
                    accent_hex=accent_hex,
                    seed=seed,
                    width=width,
                    height=height,
                    samples=args.samples,
                    engine=args.engine,
                    time_limit=args.item_timeout,
                )
                active_scene = bpy.context.scene
                render_sec = render_current_scene(active_scene)
                final_path, content_type, size_bytes = encode_output_image(
                    active_scene,
                    args.out_dir,
                    slug,
                    fmt=args.format,
                    keep_png=args.keep_png,
                )

            used_archetypes.append(arch_id)
            manifest_entries.append(
                {
                    "slug": slug,
                    "ok": True,
                    "imagePath": os.path.abspath(final_path),
                    "contentType": content_type,
                    "sizeBytes": size_bytes,
                    "width": width,
                    "height": height,
                    "samples": args.samples,
                    "renderSeconds": round(render_sec, 2),
                    "archetype": arch_id,
                    "accentColor": accent_hex,
                    "source": source_kind,
                    **({"customFallbackReason": custom_error} if custom_error else {}),
                }
            )
            print(
                f"[BATCH_RENDER] {slug} ({source_kind}/{arch_id}) -> {content_type} {size_bytes/1024:.1f} KB in {render_sec:.2f}s"
            )
        except (Exception, SystemExit) as exc:
            traceback.print_exc()
            for ext in (".png", ".jpg", ".webp"):
                _safe_remove(os.path.join(args.out_dir, f"{slug}{ext}"))
            manifest_entries.append(
                {
                    "slug": slug,
                    "ok": False,
                    "archetype": arch_id,
                    "accentColor": accent_hex,
                    "error": f"{type(exc).__name__}: {exc}",
                }
            )

        write_manifest(args.out_dir, args, width, height, batch_start, manifest_entries)

    manifest, manifest_path = write_manifest(
        args.out_dir, args, width, height, batch_start, manifest_entries
    )
    print(
        f"[BATCH_RENDER] Done: {manifest['renderedCount']}/{len(manifest_entries)} rendered in {manifest['totalSeconds']}s -> {manifest_path}"
    )


if __name__ == "__main__":
    main()
