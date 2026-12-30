import json
import os
import py_compile
import re
import sys
import tempfile
import unittest

BLENDER_DIR = os.path.dirname(os.path.abspath(__file__))
if BLENDER_DIR not in sys.path:
    sys.path.insert(0, BLENDER_DIR)

import archetypes


class BlenderPipelineTest(unittest.TestCase):
    def test_all_python_modules_compile_cleanly(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            for fname in ("studio_rig.py", "archetypes.py", "batch_render.py"):
                fpath = os.path.join(BLENDER_DIR, fname)
                self.assertTrue(os.path.isfile(fpath), f"Missing {fpath}")
                py_compile.compile(
                    fpath,
                    cfile=os.path.join(tmpdir, f"{fname}c"),
                    doraise=True,
                )

    def test_all_ten_archetypes_have_builders(self):
        self.assertEqual(len(archetypes.ARCHETYPE_IDS), 10)
        for arch_id in archetypes.ARCHETYPE_IDS:
            self.assertIn(arch_id, archetypes.ARCHETYPE_BUILDERS)
            self.assertTrue(callable(archetypes.ARCHETYPE_BUILDERS[arch_id]))

    def test_topic_routing_matches_expected_sculptural_archetypes(self):
        cases = [
            (
                {
                    "slug": "2026-12-30-h20-confusedtcp-linux-kernel-rce",
                    "title": "Linux 커널 ConfusedTCP(CVE-2026-157840): 듀얼스택 원격 메모리 손상·RCE",
                    "category": "infra",
                },
                "dual_stack_breach",
                "#FF2A4B",
            ),
            (
                {
                    "slug": "2026-12-12-gpt-6-3-astra-cost-efficiency",
                    "title": "GPT-6.3 Astra, Claude Fable 5.2에 1점 차 추격…과제당 비용은 4분의 1",
                    "category": "ai-models",
                },
                "optical_condenser",
                "#D4FF00",
            ),
            (
                {
                    "slug": "2026-12-29-h00-openssh-10-7-pq-ai-fixes",
                    "title": "OpenSSH 10.7 정식 공개: ECDSA P-384와 양자내성 복합 서명 도입",
                    "category": "infra",
                },
                "crypto_lattice_vault",
                "#38BDF8",
            ),
            (
                {
                    "slug": "2026-12-30-h20-marlin-4b-recurrent-kv-memory",
                    "title": "Marlin-4B 공개: 2.6GB 반복 KV 메모리로 115 tok/s",
                    "category": "ai-models",
                },
                "silicon_wafer_stack",
                "#F59E0B",
            ),
            (
                {
                    "slug": "2026-12-30-h20-unute-verified-wasm-compiler",
                    "title": "정형 검증 Wasm 컴파일러 Unute",
                    "category": "dev-tools",
                },
                "wasm_logic_engine",
                "#22D3EE",
            ),
        ]
        hex_re = re.compile(r"^#[0-9A-Fa-f]{6}$")
        for item, expected_arch, expected_accent in cases:
            arch, accent = archetypes.select_archetype_and_accent(item)
            self.assertEqual(arch, expected_arch, f"Wrong archetype for {item['slug']}")
            self.assertEqual(accent, expected_accent, f"Wrong accent for {item['slug']}")
            self.assertRegex(accent, hex_re)

    def test_adjacent_deduplication_avoids_repeating_same_archetype(self):
        item = {
            "slug": "2026-12-30-h20-generic-infra-story",
            "title": "새로운 오픈소스 도구 공개",
            "category": "infra",
        }
        first_arch, first_accent = archetypes.select_archetype_and_accent(item, used_archetypes=[])
        second_arch, second_accent = archetypes.select_archetype_and_accent(
            item, used_archetypes=[first_arch]
        )
        self.assertNotEqual(first_arch, second_arch)
        self.assertRegex(first_accent, r"^#[0-9A-Fa-f]{6}$")
        self.assertRegex(second_accent, r"^#[0-9A-Fa-f]{6}$")

    def test_deterministic_seed_is_stable(self):
        s1 = archetypes.deterministic_seed("2026-12-30-h20-confusedtcp")
        s2 = archetypes.deterministic_seed("2026-12-30-h20-confusedtcp")
        s3 = archetypes.deterministic_seed("2026-12-29-h00-openssh-10-7")
        self.assertEqual(s1, s2)
        self.assertNotEqual(s1, s3)


if __name__ == "__main__":
    unittest.main()
