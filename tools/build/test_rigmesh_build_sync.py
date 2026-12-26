#!/usr/bin/env python3
"""Offline unit tests for tools/build/rigmesh_build_sync.py using a loopback mock RM01 server."""
from __future__ import annotations

import importlib.util
import os
from pathlib import Path
import sys
import unittest

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import rigmesh_build_sync as rbs  # noqa: E402

_CORE_TEST_PATH = (
    Path(__file__).resolve().parents[2]
    / "core"
    / "tools"
    / "build"
    / "test_rigmesh_build_sync.py"
)


def _load_core_tests():
    if not _CORE_TEST_PATH.is_file():
        raise FileNotFoundError(
            f"Missing core test_rigmesh_build_sync module at {_CORE_TEST_PATH}. "
            "Initialize the core submodule with: git submodule update --init"
        )
    mod_name = "_civ13_core_test_rigmesh_build_sync"
    existing = sys.modules.get(mod_name)
    if existing is not None:
        return existing
    spec = importlib.util.spec_from_file_location(mod_name, _CORE_TEST_PATH)
    if spec is None or spec.loader is None:
        raise ImportError(f"Unable to load test module spec from {_CORE_TEST_PATH}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[mod_name] = module
    spec.loader.exec_module(module)
    return module


_core_tests = _load_core_tests()

TEST_TOKEN = _core_tests.TEST_TOKEN
MockRm01Server = _core_tests.MockRm01Server
_write_ipc_state = _core_tests._write_ipc_state
_unused_loopback_port = _core_tests._unused_loopback_port
_run_cli = _core_tests._run_cli
_artifact_payload_entry = _core_tests._artifact_payload_entry


class TestRigmeshBuildSync(_core_tests.TestRigmeshBuildSync):
    RBS_MODULE = rbs
    TEMP_PREFIX = "kepler-rigmesh-test-"
    EXPECTED_PROJECT = "kepler-station"
    EXPECTED_STATUS_SCHEMA = "kepler.rigmesh.status.v1"
    DELEGATE_TARGET = "tgui_v1.2-rc"
    CHECKED_IN_MANIFEST_PATH = os.path.normpath(
        os.path.join(SCRIPT_DIR, "..", "..", "rigmesh", "jobs.manifest.json")
    )
    MANIFEST_WORKLOAD_DM = "kepler.build.dm"
    MANIFEST_WORKLOAD_DM_CI = "kepler.build.dm_ci"
    MANIFEST_WORKLOAD_ALT = "kepler.build.tgui_ci"
    MANIFEST_WORKLOAD_ALT_ARGV = ["node", "tools/build/build.js", "--ci", "tgui"]
    MANIFEST_EXPECTED_WORKLOADS = {
        "kepler.build.dm_all_maps": [
            "node",
            "tools/build/build.js",
            "dm",
            "-DCIBUILDING",
            "-DCITESTING",
            "-DALL_MAPS",
        ],
        "kepler.build.full": ["node", "tools/build/build.js", "build"],
    }


if __name__ == "__main__":
    unittest.main()
