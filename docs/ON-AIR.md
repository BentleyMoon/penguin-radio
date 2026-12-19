# On Air: bulletins and The Morning Frequency

Penguin Radio's experts compute real findings and then publish them, loudly. The On Air layer is a publication format over the same numbers: every bulletin quotes the finding it was built from, and nothing else.

## The AIR command

Prefix any normal command with `AIR` and an optional kind:

```
AIR [NEWS|FORECAST|CALLIN|CORNER] <command>
```

- `AIR NEWS PLAN 80 20 10 fastest` — breaking news.
- `AIR FORECAST AUDIT 50 50 5 5` — a weather-adjacent transit report.
- `AIR CALLIN AUDIT 80 20 10 0` — a listener call-in segment.
- `AIR CORNER CHECK once daily` — corrections corner, where the station reads its own work back to itself.
- `AIR CHECK once daily` — no kind: the station seeds one from the role and command, deterministically.

The reply is JSON with a `kind` and a `bulletin`, alongside the ordinary finding. Invalid kinds and invalid commands get the same friendly correction as always. The command grammar, the read-only scope and the advisory rule are unchanged: AIR publishes a finding; it never creates one.

## The four formats

- **Breaking news** — jingle, cue, dispatch-desk framing, the finding, a reaction, a signoff.
- **Transit forecast** — MARKET and LANTERN HILL waits as an overnight outlook. Miso's forecast is a ticket outlook.
- **Listener call-in** — a flipper dials, a caller is live, the finding is read back to them.
- **Corrections corner** — Pip's corner re-checks yesterday's average against Dot's count and regrets the jingle when riders sit outside the arithmetic.

The cue and joke choices are seeded per role and command: the same command always produces the same broadcast.

## The Morning Frequency

The roundtable. One `PLAN` command drives four real wire exchanges: the proposal to Pip, the audit Pip hands over through `dot_prompt`, the ticket window check at Miso, and the wider daily ask. The transcript shows each `RadioRequest`/`RadioResponse` pair as a wire block, then the studio chatter quoting numbers from those replies.

Three ways to run it:

```
python agents/frequency.py 80 20 10 access     # offline script, deterministic
python bridge.py --show                       # real uAgents over loopback
python bridge.py --show --live addresses.local.json   # your hosted agents
```

In the game, **On Air → The Morning Frequency** renders the offline script instantly, or fetches the live transcript from the bridge's `/show` endpoint when agents are connected. A live run reproduces the scripted transcript byte for byte, the mode label aside. That is the demo: the communication form is the show.

## Parity, pinned from both sides

The renderer exists twice — Python in `agents/handlers.py` and `agents/frequency.py`, JavaScript in `src/radio.js`. `broadcasts.json` freezes twelve bulletins (three roles × four kinds) and one golden show. `tests/agent_checks.py` re-renders them from Python; `check-reference.cjs` runs the full sandbox; the browser port must match byte for byte. If a broadcast changes on one side, the tests fail.

## House rules

Comedy is packaging. The numbers stay exactly what the agents computed.

- Jokes are about the penguins, the station and the format — never about riders or the equity problem.
- The excluded riders are named plainly; the deadpan stays on the announcer's side of the mic.
- No misinformation framing: a bulletin may exaggerate its own jingle, never the finding.
- Everything stays advisory. Nobody approves anything on air; the operator alone approves what runs.
