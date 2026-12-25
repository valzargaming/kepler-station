# Rigmesh Filming & QA Capture (`rigmesh-byond` + `rigmesh-capture`)

KSCC13 supports deterministic, off-screen QA verification and in-game propaganda filming through `Valgorithms/rigmesh-byond` and `Valgorithms/rigmesh-capture`.

## Contract

- **Probe file:** [tools/rigmesh/kepler_qa_probe.dm](../tools/rigmesh/kepler_qa_probe.dm) (compiled only when `-DKEPLER_RIGMESH_QA_PROBE` is injected by `HermeticBuilder`, never part of production builds).
- **DirectorHandshake artifacts:** `<run_dir>/phase.json`, `<run_dir>/request.txt`, `<run_dir>/takes/qa_<name>.started|done`, and `<run_dir>/result.json`.
- **Standard QA / Propaganda Takes:**
  1. `stability_bands` — exercises `ABSOLUTE CONTROL` (850), `STRAINED` (400), and `CRITICAL INSTABILITY` (180) transitions across HUD widgets and wall MILNET monitors.
  2. `reality_anchor` — toggles the Reality Stabilization Field Generator between 100% suppression and 0% unthrottled output.
  3. `bleach_protocol` — triggers Nuclear Strike (`0`, Bleach Protocol), non-Romulus recovery tick, and Nuclear Launch (`1000`, Total War).

## Verification Provenance

- Local compilation of the probe is **measured** on BYOND `516.1694`.
- End-to-end execution under a live `DreamSessionSupervisor` + `rigmesh-capture` host helper is **untested** until run on paired filming hardware.
