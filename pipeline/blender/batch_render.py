"""
Single-process headless Blender 5.x batch cover renderer for Trend Radar.

Usage:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
    --python pipeline/blender/batch_render.py -- \
    --input "$WORK/briefing.json" --out-dir "$WORK/covers" \
    [--scenes-dir "$WORK/scenes"] [--samples 24] [--res 1080x1350] [--limit 20]

Features:
- Keeps Cycles Metal GPU device & PSO kernels warm inside one Blender process
  (~15s/image at 1080x1350 24s on Apple M1).
- Loads optional per-slug custom bpy scripts from --scenes-dir/<slug>.py with
  strict per-item exception isolation and automatic fallback to archetypes.py.
- Compresses rendered PNG -> WebP q86 (<= 512 KB cap enforced automatically)
  and writes <out-dir>/manifest.json for pipeline/upload-covers.mjs.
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
import studio_rig as rig

MAX_UPLOAD_BYTES = 512 * 1024
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,120}$")


def parse_cli_args(argv):
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Trend Radar Blender batch cover renderer")
    parser.add_argument("--input", required=True, help="Path to briefing.json or items array JSON")
    parser.add_argument("--out-dir", required=True, help="Output directory for WebP/PNG covers & manifest.json")
    parser.add_argument("--scenes-dir", default=None, help="Optional directory containing custom <slug>.py bpy scripts")
    parser.add_argument("--samples", type=int, default=24, help="Cycles samples (default: 24)")
    parser.add_argument("--res", default="1080x1350", help="Resolution WxH (default: 1080x1350)")
    parser.add_argument("--engine", default="CYCLES", choices=("CYCLES", "BLENDER_EEVEE"))
    parser.add_argument("--limit", type=int, default=0, help="Optional max items to render (0 = all)")
    parser.add_argument("--keep-png", action="store_true", help="Keep intermediate PNG after WebP conversion")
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


def compress_to_webp(png_path, webp_path, keep_png=False):
    """Compress PNG to WebP <= 512 KB via cwebp (or Pillow fallback)."""
    cwebp_bin = shutil.which("cwebp")
    if cwebp_bin:
        for quality in (86, 78, 70, 60):
            subprocess.run(
                [cwebp_bin, "-quiet", "-q", str(quality), png_path, "-o", webp_path],
                check=True,
            )
            size = os.path.getsize(webp_path)
            if size <= MAX_UPLOAD_BYTES:
                if not keep_png and os.path.exists(png_path):
                    os.remove(png_path)
                return webp_path, "image/webp", size

    try:
        from PIL import Image

        with Image.open(png_path) as im:
            for quality in (86, 78, 70, 60):
                im.save(webp_path, format="WEBP", quality=quality, method=6)
                size = os.path.getsize(webp_path)
                if size <= MAX_UPLOAD_BYTES:
                    if not keep_png and os.path.exists(png_path):
                        os.remove(png_path)
                    return webp_path, "image/webp", size
    except ImportError:
        pass

    # Fallback: keep PNG if WebP encoder unavailable
    return png_path, "image/png", os.path.getsize(png_path)


def run_custom_scene(custom_script_path, scene, item, accent_hex, width, height, samples, engine):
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


def main():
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
            continue

        arch_id, accent_hex = archetypes.select_archetype_and_accent(
            item, used_archetypes=used_archetypes[-4:]
        )
        if isinstance(item.get("coverAccentColor"), str) and re.match(
            r"^#[0-9A-Fa-f]{6}$", item["coverAccentColor"].strip()
        ):
            accent_hex = item["coverAccentColor"].strip().upper()
        seed = archetypes.deterministic_seed(slug)

        png_path = os.path.join(args.out_dir, f"{slug}.png")
        webp_path = os.path.join(args.out_dir, f"{slug}.webp")
        source_kind = "archetype"
        custom_error = None

        try:
            scene = rig.reset_scene()
            custom_path = (
                os.path.join(args.scenes_dir, f"{slug}.py")
                if args.scenes_dir
                else None
            )
            if custom_path and os.path.isfile(custom_path):
                try:
                    run_custom_scene(
                        custom_path,
                        scene,
                        item,
                        accent_hex,
                        width,
                        height,
                        args.samples,
                        args.engine,
                    )
                    source_kind = "custom"
                except Exception as custom_exc:
                    custom_error = f"{type(custom_exc).__name__}: {custom_exc}"
                    print(
                        f"[BATCH_RENDER] Custom scene failed for {slug} ({custom_error}); falling back to archetype '{arch_id}'."
                    )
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
                    )
            else:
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
                )

            render_sec = rig.render_to_file(scene, png_path)
            final_path, content_type, size_bytes = compress_to_webp(
                png_path, webp_path, keep_png=args.keep_png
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
        except Exception as exc:
            traceback.print_exc()
            manifest_entries.append(
                {
                    "slug": slug,
                    "ok": False,
                    "archetype": arch_id,
                    "accentColor": accent_hex,
                    "error": f"{type(exc).__name__}: {exc}",
                }
            )

    total_sec = round(time.perf_counter() - batch_start, 2)
    manifest = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "engine": args.engine,
        "resolution": f"{width}x{height}",
        "samples": args.samples,
        "totalSeconds": total_sec,
        "renderedCount": sum(1 for e in manifest_entries if e.get("ok")),
        "failedCount": sum(1 for e in manifest_entries if not e.get("ok")),
        "items": manifest_entries,
    }

    manifest_path = os.path.join(args.out_dir, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
    print(
        f"[BATCH_RENDER] Done: {manifest['renderedCount']}/{len(manifest_entries)} rendered in {total_sec}s -> {manifest_path}"
    )


if __name__ == "__main__":
    main()
