"""Black-box acceptance & regression tests for tools/storage/unloaded_store_gateway.py."""

import importlib.util
from pathlib import Path
import sys
import unittest

GATEWAY = Path(__file__).resolve().parent / "unloaded_store_gateway.py"
_CORE_TEST_PATH = (
    Path(__file__).resolve().parents[2]
    / "core"
    / "tools"
    / "storage"
    / "test_unloaded_store_gateway.py"
)


def _load_core_tests():
    if not _CORE_TEST_PATH.is_file():
        raise FileNotFoundError(
            f"Missing core test_unloaded_store_gateway module at {_CORE_TEST_PATH}. "
            "Initialize the core submodule with: git submodule update --init"
        )
    mod_name = "_civ13_core_test_unloaded_store_gateway"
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
VALID_TOKEN = _core_tests.VALID_TOKEN


class GatewayProcess(_core_tests.GatewayProcess):
    def __init__(
        self,
        db_path,
        token=VALID_TOKEN,
        token_file=None,
        host="127.0.0.1",
        max_payload_bytes=131072,
        gateway_path=None,
    ):
        super().__init__(
            db_path,
            token=token,
            token_file=token_file,
            host=host,
            max_payload_bytes=max_payload_bytes,
            gateway_path=GATEWAY if gateway_path is None else gateway_path,
        )


class UnloadedStoreGatewayTests(_core_tests.UnloadedStoreGatewayTests):
    GATEWAY_PATH = GATEWAY


if __name__ == "__main__":
    unittest.main()
