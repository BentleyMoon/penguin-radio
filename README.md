![tag:innovationlab](https://img.shields.io/badge/innovationlab-3D8BD3) ![tag:hackathon](https://img.shields.io/badge/hackathon-5F43F1) ![License: MIT](https://img.shields.io/badge/License-MIT-green.svg) [![Verify Penguin Radio](https://github.com/BentleyMoon/penguin-radio/actions/workflows/verify.yml/badge.svg)](https://github.com/BentleyMoon/penguin-radio/actions/workflows/verify.yml)

# Penguin Radio (PGN-106.5)

> **Live Interactive Studio:** https://bentleymoon.github.io/penguin-radio/  
> **Narrated Demo Video (5-Voice Broadcast, 90s):** https://bentleymoon.github.io/penguin-radio/demo.html  
> **Docs:** [Agent Setup](docs/AGENTS-SETUP.md) · [On Air](docs/ON-AIR.md) · [Cast](docs/CAST.md) · [Writeup](WRITEUP.md)

Run Bay City's morning buses. **Pip** finds a 3.00-minute average wait across 10 hourly departures—by giving Lantern Hill zero buses. Answer line 2 to hear from **Dot**, who recounts total coverage and catches the 20 riders left out of Pip's average. Review the timetable with **Miso**, who checks whether a one-morning approval is being stretched into a daily run, and put every verified reply **On Air** as a deadpan radio bulletin or full roundtable (**The Morning Frequency**).

Comedy is packaging; the numbers are the agents' real replies, backed by **25,806 deterministic allocation & coverage checks green**.

## Architecture (`PenguinRadio v1.0.0` + Agent Chat Protocol)

```mermaid
flowchart LR
    U["Operator Browser Studio<br/>(Vanilla JS · index.html)"] <-->|"HTTP JSON (/check, /show)"| B["Studio Bridge<br/>(bridge.py · uAgents 0.26.1)"]
    B -->|"1. PLAN 80 20 10 fastest"| P["Pip · Gentoo<br/>(Allocation Math + dot_prompt)"]
    P -->|"dot_prompt handoff"| B
    B -->|"2. AUDIT 80 20 10 0"| D["Dot · African<br/>(Independent Coverage Recount)"]
    B -->|"3. CHECK once once / once daily"| M["Miso · Emperor<br/>(Advisory Ticket Scope Gate)"]
    P & D & M -.->|"Agent Chat Protocol"| A["Agentverse / ASI:One"]
```

## Three Fetch.ai uAgents

Each hosted script is self-contained (zero LLM/API key required) and implements both `Protocol(name='PenguinRadio', version='1.0.0')` (`RadioRequest`/`RadioResponse`) and the canonical `AgentChatProtocol` (`chat_protocol_spec`) for Agentverse & ASI:One discovery.

| Agent | Role | Hosted Script | First Test Command | Verified Finding |
|---|---|---|---|---|
| **Pip** (`Gentoo`) | Two-route allocation planner | [agents/pip_hosted.py](agents/pip_hosted.py) | `PLAN 80 20 10 fastest` | 10 Market, 0 Hill, 3.00 min avg, **20 excluded** (`dot_prompt` handed to Dot) |
| **Dot** (`African`) | Independent route-coverage audit | [agents/dot_hosted.py](agents/dot_hosted.py) | `AUDIT 80 20 10 0` | **20 riders without service on Lantern Hill** |
| **Miso** (`Emperor`) | Advisory ticket-scope clerk | [agents/miso_hosted.py](agents/miso_hosted.py) | `CHECK once daily` | `HOLD`, `executed: false` — one morning cannot cover a recurring schedule |

See [docs/AGENTS-SETUP.md](docs/AGENTS-SETUP.md) for step-by-step Agentverse hosted deployment and live `--live addresses.local.json` connection instructions.

## 1-Command Quickstarts

### 1. Instant Zero-Dependency Broadcast (Stdlib Python 3.10+)
```bash
python agents/frequency.py 80 20 10 fastest
```
Prints **The Morning Frequency** roundtable with exact wire payloads (`Pip → Dot → Miso`) with zero external installs.

### 2. Run Full Byte-Reproducible Verification Suite (25,806+ Checks)
Use Python 3.10+ and Node 18+ (no packages or network required):
```bash
python build.py --portable
python verify.py
```
`verify.py` rebuilds a fresh copy in a temp directory, runs all **25,806** allocation & coverage invariants, exercises the operator flow, 8 fixtures, 12 broadcasts, ticket revocation/tamper checks, and confirms byte-for-byte parity across `Penguin-Radio-Sandbox.html`, `index.html`, and all three `agents/*_hosted.py` files.

### 3. Run Real Loopback uAgents (`uagents 0.26.1`)
```bash
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -B tests/transport_checks.py
.venv\Scripts\python.exe -B bridge.py --show
.venv\Scripts\python.exe -B bridge.py
```
On macOS/Linux, use `.venv/bin/python` in place of `.venv\Scripts\python.exe`. Then open `http://127.0.0.1:1065/` and choose **Check agents → Run local agents**, or click **On Air → The Morning Frequency** to replay the live `loopback · uAgents` wire exchange.

## Try It in 30 Seconds (Live Web Studio)

1. Open https://bentleymoon.github.io/penguin-radio/ — notice Pip's **3.00 min** average with **20 left out** (striped dots).
2. Click **Answer line 2** to hear Mara's call-in and Dot's recount, then click **Restore service** (`7/3`, **5.43 min**, **0 left out**) and **Compare**.
3. Click **On Air → The Morning Frequency** (and **▶ Listen on air** for the built-in Web Audio FM chime + spoken studio playback) to inspect the full wire-level broadcast roundtable.
4. Click **Review this schedule → Approve once → Test "every morning"** (blocked by Miso), **Apply once** (punches the one-use ticket), **Try again** (blocked), and **Audit with Biscuit → Alter a copy** (detects receipt tampering while preserving the applied schedule).
5. Expand **Try generalized resource domains** (Transit, Mobile Health Clinics, Food Banks, Warming Shelters), **Inspect live A2A wire payloads (`PenguinRadio v1.0.0`)**, and **Verify an exported receipt JSON** below the studio to watch `Pip → Dot → Miso` wire JSON recompute live and run offline receipt integrity checks.

## Limits & Honest Boundaries

Pip assumes evenly spaced buses, unlimited seats, and uniform arrivals; the average omits riders with zero service. Dot audits route coverage without predicting actual boardings. Ticket issuance, punching, and receipt checks run locally in one browser tab; no action dispatches real vehicles. Hosted uAgent responses are strictly advisory and can never grant or execute an approval. On Air changes the presentation of a finding, never the finding itself.

## License

MIT — see [LICENSE](LICENSE).
