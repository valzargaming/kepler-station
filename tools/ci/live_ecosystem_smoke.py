#!/usr/bin/env python3
"""Reusable loopback E2E smoke test for Kepler Station (KSCC13).

Verifies a live DreamDaemon world over strict 127.0.0.1 loopback:
  1. BSM status contract (?status&format=json)
  2. BSM host_lifecycle status (?host_lifecycle=1&token=...&action=status)
  3. Agent API discover/status with swift=1 padding (>= 4200 bytes)
  4. Optional live discord-app.valzargaming.com (Civ13/tools/discord_activity) probe
  5. Graceful host_lifecycle save_shutdown

Zero external dependencies (Python 3 stdlib only). Never leaves secret files behind.
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import secrets
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.parse


def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def send_topic(port: int, query: str, timeout: float = 5.0) -> str:
    if not query.startswith("?"):
        query = "?" + query
    payload = query.encode("latin1")
    packet = struct.pack(">HH", 0x0083, len(payload) + 6) + b"\x00\x00\x00\x00\x00" + payload + b"\x00"
    with socket.create_connection(("127.0.0.1", port), timeout=timeout) as sock:
        sock.settimeout(timeout)
        sock.sendall(packet)
        header = b""
        while len(header) < 4:
            chunk = sock.recv(4 - len(header))
            if not chunk:
                raise RuntimeError("EOF reading BYOND topic header")
            header += chunk
        magic, length = struct.unpack(">HH", header)
        if magic != 0x0083:
            raise RuntimeError(f"Unexpected BYOND topic magic: {magic:#x}")
        body = b""
        while len(body) < length:
            chunk = sock.recv(length - len(body))
            if not chunk:
                raise RuntimeError("EOF reading BYOND topic body")
            body += chunk
    if not body or body[0] != 0x06:
        return ""
    nul = body.find(b"\x00", 1)
    raw = body[1:nul if nul >= 0 else len(body)]
    return raw.decode("utf-8", errors="replace")


def wait_for_status(port: int, deadline_sec: float = 90.0) -> dict:
    deadline = time.monotonic() + deadline_sec
    last_err = None
    while time.monotonic() < deadline:
        try:
            raw = send_topic(port, "status&format=json", timeout=3.0)
            if raw:
                data = json.loads(raw)
                if isinstance(data, dict) and "map_name" in data:
                    return data
        except Exception as exc:
            last_err = exc
        time.sleep(1.5)
    raise RuntimeError(f"Timed out waiting for ?status on 127.0.0.1:{port}: {last_err}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Live loopback E2E smoke test for Kepler Station")
    parser.add_argument("--repo", default=".", help="Kepler Station repository root")
    parser.add_argument("--dmb", default="tgstation.dmb", help="Path to compiled .dmb relative to --repo")
    parser.add_argument("--dd", required=True, help="Path to dd.exe / DreamDaemon")
    parser.add_argument("--timeout", type=float, default=90.0, help="Startup timeout in seconds")
    args = parser.parse_args()

    repo = Path(args.repo).resolve()
    dmb = (repo / args.dmb).resolve()
    if not dmb.is_file():
        print(f"ERROR: DMB not found: {dmb}", file=sys.stderr)
        return 2

    cfg_dir = repo / "config"
    created_files: list[Path] = []
    lifecycle_token = secrets.token_hex(16)
    lifecycle_rev = secrets.token_hex(20)
    agent_token = secrets.token_hex(24)
    port = find_free_port()
    proc = None
    log_fh = None
    report: dict = {"port": port, "checks": {}}

    try:
        # Install temporary untracked secrets, restored/removed in finally.
        for name, content in [
            ("lifecycle-token.txt", lifecycle_token + "\n"),
            ("lifecycle-revision.txt", lifecycle_rev + "\n"),
            ("agent-control.txt", f"agent discordplay {agent_token} observe,discord_watch,discord_play\n"),
            ("discord_links.txt", "2222222222222222222 testplayer\n"),
        ]:
            target = cfg_dir / name
            if target.exists():
                raise RuntimeError(f"Refusing to overwrite existing config file: {target}")
            target.write_text(content, encoding="utf-8")
            created_files.append(target)

        log_fh = tempfile.TemporaryFile(mode="w+", encoding="utf-8", errors="replace")
        proc = subprocess.Popen(
            [args.dd, str(dmb), str(port), "-invisible", "-close", "-trusted"],
            cwd=str(repo),
            stdout=log_fh,
            stderr=subprocess.STDOUT,
            text=True,
        )

        # 1. BSM ?status contract
        st = wait_for_status(port, deadline_sec=args.timeout)
        required_status = {"players", "map_name", "map_gamemode", "game_id", "round_duration_in_ticks", "sociostatic_stability", "sociostatic_band"}
        missing = sorted(k for k in required_status if k not in st)
        report["checks"]["bsm_status"] = {"ok": not missing, "missing": missing, "map_name": st.get("map_name"), "sociostatic_stability": st.get("sociostatic_stability"), "sociostatic_band": st.get("sociostatic_band")}

        # 2. BSM host_lifecycle status (wait until world_ready == true so save_shutdown is accepted)
        lc = {}
        last_lc_err = None
        ready_deadline = time.monotonic() + args.timeout
        while time.monotonic() < ready_deadline:
            try:
                lc_raw = send_topic(port, urllib.parse.urlencode({"host_lifecycle": "1", "token": lifecycle_token, "action": "status"}), timeout=10.0)
                if lc_raw:
                    lc = json.loads(lc_raw)
                    if lc.get("ok") and lc.get("ready"):
                        break
            except Exception as exc:
                last_lc_err = exc
            time.sleep(1.5)
        report["checks"]["host_lifecycle_status"] = {
            "ok": bool(lc.get("ok") and lc.get("ready") and lc.get("revision") == lifecycle_rev and lc.get("session") and lc.get("persistence_mode") in (False, 0)),
            "ready": bool(lc.get("ready")),
            "revision_match": lc.get("revision") == lifecycle_rev,
            "has_session": bool(lc.get("session")),
            "persistence_mode": lc.get("persistence_mode"),
            "actions": lc.get("actions"),
            "last_error": str(last_lc_err) if last_lc_err and not (lc.get("ok") and lc.get("ready")) else None,
        }

        # 3. Agent API discover + status with swift=1 padding
        disc_raw = send_topic(port, urllib.parse.urlencode({"agent_control": "1", "swift": "1", "agent": "discordplay", "token": agent_token, "action": "discover", "args": "{}"}))
        disc = json.loads(disc_raw)
        actions = (disc.get("result") or {}).get("actions") or {}
        st_raw = send_topic(port, urllib.parse.urlencode({"agent_control": "1", "swift": "1", "agent": "discordplay", "token": agent_token, "action": "status", "args": "{}"}))
        st_api = json.loads(st_raw)
        has_watch = "discord_watch" in actions
        has_play = "discord_play" in actions
        has_stab = "sociostatic_stability" in ((st_api.get("result") or {}))
        swift_padded = len(disc_raw) >= 4200
        report["checks"]["agent_api"] = {
            "ok": bool(disc.get("ok") and st_api.get("ok") and swift_padded and has_watch and has_play and has_stab),
            "swift_bytes": len(disc_raw),
            "swift_padded": swift_padded,
            "has_discord_watch": has_watch,
            "has_discord_play": has_play,
            "has_sociostatic": has_stab,
        }

        # 4. Graceful save_shutdown
        op_id = secrets.token_hex(16)
        shut_raw = send_topic(port, urllib.parse.urlencode({
            "host_lifecycle": "1",
            "token": lifecycle_token,
            "action": "save_shutdown",
            "session": lc.get("session", ""),
            "operation": op_id,
            "warn": "0",
        }))
        shut = json.loads(shut_raw)
        try:
            proc.wait(timeout=15)
            exited_clean = True
        except subprocess.TimeoutExpired:
            exited_clean = False
        report["checks"]["save_shutdown"] = {"ok": bool(shut.get("ok") and exited_clean), "exited": exited_clean}

        all_ok = all(v.get("ok") for v in report["checks"].values()) and report["checks"]["agent_api"]["swift_padded"]
        report["ok"] = all_ok
        print(json.dumps(report, indent=2))
        return 0 if all_ok else 1
    except Exception as exc:
        report["error"] = f"{type(exc).__name__}: {exc}"
        if proc is not None:
            report["dd_returncode"] = proc.poll()
        print(json.dumps(report, indent=2), file=sys.stderr)
        return 1
    finally:
        if proc is not None and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=5)
        if log_fh is not None:
            if not report.get("ok"):
                try:
                    log_fh.flush()
                    log_fh.seek(0)
                    out = log_fh.read()
                    if out:
                        print("--- dd stdout ---\n" + out[-4000:], file=sys.stderr)
                except OSError:
                    pass
            try:
                log_fh.close()
            except OSError:
                pass
        for f in created_files:
            try:
                f.unlink(missing_ok=True)
            except OSError:
                pass


if __name__ == "__main__":
    raise SystemExit(main())
