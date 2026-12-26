#!/usr/bin/env python3
"""Thin Kepler Station wrapper for core/tools/build/rigmesh_build_sync.py."""
from __future__ import annotations

import importlib.util
from pathlib import Path
import sys
from types import ModuleType
from typing import Any

_CORE_MODULE_PATH = (
    Path(__file__).resolve().parents[2]
    / "core"
    / "tools"
    / "build"
    / "rigmesh_build_sync.py"
)


def _load_core_module() -> ModuleType:
    if not _CORE_MODULE_PATH.is_file():
        raise FileNotFoundError(
            f"Missing core rigmesh_build_sync module at {_CORE_MODULE_PATH}. "
            "Initialize the core submodule with: git submodule update --init"
        )
    mod_name = "_civ13_core_rigmesh_build_sync"
    existing = sys.modules.get(mod_name)
    if existing is not None:
        return existing
    spec = importlib.util.spec_from_file_location(mod_name, _CORE_MODULE_PATH)
    if spec is None or spec.loader is None:
        raise ImportError(f"Unable to load module spec from {_CORE_MODULE_PATH}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[mod_name] = module
    spec.loader.exec_module(module)
    return module


_core = _load_core_module()

_core.configure_project(
    default_project="kepler-station",
    allowed_projects=("kepler-station",),
    status_schema="kepler.rigmesh.status.v1",
    state_dir_env_var="RIGMESH_STATE_DIR",
    job_temp_prefix="kepler-rigmesh-job-",
    default_jobs_manifest_path="rigmesh/jobs.manifest.json",
    artifacts_scope="builds",
)

__doc__ = _core.__doc__


def _sync_exports() -> None:
    for name in dir(_core):
        if name.startswith("__") and name.endswith("__"):
            continue
        if name == "configure_project":
            continue
        globals()[name] = getattr(_core, name)


def configure_project(*args: Any, **kwargs: Any) -> Any:
    cfg = _core.configure_project(*args, **kwargs)
    _sync_exports()
    return cfg


_sync_exports()
__all__ = [
    name
    for name in dir(_core)
    if not (name.startswith("__") and name.endswith("__"))
]


if __name__ == "__main__":
    raise SystemExit(main())
