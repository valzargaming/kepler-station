# Rigmesh Integration (Opt-In)

Kepler Station (KSCC13) builds and runs completely standalone without Rigmesh. Nothing in `tgstation.dme`, `core/`, or default `config/*.txt` files connects to a mesh node or alters local build behavior.

See [config/rigmesh.example.json](../config/rigmesh.example.json) for a disabled template (`"enabled": false`). Never commit tokens, real addresses, hostnames, or local state paths.

## 1. Loopback Build Delegation & Artifact Sync

[tools/build/rigmesh_build_sync.py](../tools/build/rigmesh_build_sync.py) is a zero-dependency Python 3.12+ stdlib client for talking to a local Rigmesh node over literal loopback `127.0.0.1` using RM01 framing:

- Discovers `<state_dir>/ipc.json` (`rigmesh.ipc.v1`, `host` strictly `"127.0.0.1"`, valid integer `port` and `pid`, basename-only `token_file`) and its 64-hex `ipc-token` file.
- Refuses symlinks on the state directory, `ipc.json`, token file, artifact root, intermediate directories, and target files (plus `O_NOFOLLOW` and strict size bounds where supported).
- Never uses DNS, never logs raw tokens or artifact contents, and never executes arbitrary shell commands.
- Supports `--dry-run` before the subcommand to validate inputs, paths, and SHA-256 manifests without connecting or writing files.

### Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Success (or `--dry-run` validation passed) |
| `2` | Mesh node offline, unconfigured, or unreachable |
| `3` | Validation or security refusal |
| `4` | Protocol error, remote refusal, or failed/canceled/timed-out job |

### Usage

```bash
# Read-only sanitized node status (bsm.hello + bsm.metrics)
py -3 tools/build/rigmesh_build_sync.py --state-dir /path/to/rigmesh-state status

# Validate and dispatch an allowlisted workload from rigmesh/jobs.manifest.json
py -3 tools/build/rigmesh_build_sync.py --state-dir /path/to/rigmesh-state \
  jobs --manifest rigmesh/jobs.manifest.json --workload kepler.build.dm --target-peer laptop

# Plan/push/pull confined build artifacts (project: kepler-station, scope: builds)
py -3 tools/build/rigmesh_build_sync.py --state-dir /path/to/rigmesh-state \
  sync plan --root . --path tgstation.dmb --path tgstation.rsc --path _maps/romulusfacility.json
```

## 2. Verification Provenance

- Offline unit tests in [tools/build/test_rigmesh_build_sync.py](../tools/build/test_rigmesh_build_sync.py) use a **simulated** loopback `127.0.0.1` mock RM01 server (`py -3 -m unittest tools/build/test_rigmesh_build_sync.py -v`).
- End-to-end execution against a live Rigmesh node, real `bsm.build.delegate` / `bsm.storage.sync` handlers, and `rigmesh-byond` filming probes is **untested** until run on paired build/hosting machines.
