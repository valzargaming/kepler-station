#!/usr/bin/env python3
"""Thin Kepler Station wrapper for core/tools/storage/unloaded_store_gateway.py."""
from __future__ import annotations

import importlib.util
from pathlib import Path
import sys
from types import ModuleType

_CORE_MODULE_PATH = (
    Path(__file__).resolve().parents[2]
    / "core"
    / "tools"
    / "storage"
    / "unloaded_store_gateway.py"
)


def _load_core_module() -> ModuleType:
    if not _CORE_MODULE_PATH.is_file():
        raise FileNotFoundError(
            f"Missing core unloaded_store_gateway module at {_CORE_MODULE_PATH}. "
            "Initialize the core submodule with: git submodule update --init"
        )
    mod_name = "_civ13_core_unloaded_store_gateway"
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

__doc__ = _core.__doc__
__all__ = [
    name
    for name in dir(_core)
    if not (name.startswith("__") and name.endswith("__"))
]
for _name in __all__:
    globals()[_name] = getattr(_core, _name)


if __name__ == "__main__":
    raise SystemExit(main())
