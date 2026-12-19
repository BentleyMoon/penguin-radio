# Connect Pip, Dot and Miso

## Run the local rehearsal

Start the server from the [README](../README.md). Choose **Check agents → Run local agents**. The page asks three separate uAgents on this computer. No registration or account is needed. At the initial settings the three replies should match the first row of examples below for each role.

## Set up hosted copies

The hosted editor needs one script per identity. Follow the [Agentverse hosted chat example](https://docs.agentverse.ai/documentation/getting-started/enable-chat-protocol). The scripts already implement the chat protocol. Their calculations use no model or API key.

| Profile | Paste this whole file | First chat | Check the reply |
|---|---|---|---|
| Penguin Radio · Pip · Gentoo | [pip_hosted.py](../agents/pip_hosted.py) | `PLAN 80 20 10 fastest` | 10 Market, 0 Hill, 80 served, 20 excluded |
| Penguin Radio · Dot · African | [dot_hosted.py](../agents/dot_hosted.py) | `AUDIT 80 20 10 0` | 20 without service on Lantern Hill |
| Penguin Radio · Miso · Emperor | [miso_hosted.py](../agents/miso_hosted.py) | `CHECK once daily` | HOLD, executed false |

1. In a hosted agent's Build tab paste its script. Check that its profile and address differ from the other two. Starting the agent can register it. Only the account holder should take that step.
2. Test each running agent in chat. Pass Pip’s returned `dot_prompt` to Dot. Test Miso separately. Try a second case with `PLAN 20 80 10 fastest`. Dot should name Market instead of Lantern Hill. If the exact input is hard to pass through a chat client, `DEMO` runs the first example.
3. Check discovery in ASI:One and save a clean demo chat for each identity. Keep the public profile URLs with their matching addresses. Public addresses start with `agent1`. Keep keys, seeds, wallet data and personal details out of all files.
4. For the game connection, copy `addresses.example.json` to `addresses.local.json`. Enter just the public addresses. Start the server with the command below. On macOS or Linux use `.venv/bin/python`.

```
.venv\Scripts\python.exe bridge.py --live addresses.local.json
```

Opening the page does not send a test. **Check agents → Send to hosted agents** sends the three commands. This path needs a hosted endpoint that accepts the synchronous RadioRequest protocol. Chat support alone does not establish that capability. If a check fails, inspect the hosted logs and confirm the current generated script is running. **Use recorded agent replies** accepts the original JSON pasted from the three chats. It labels the replies Recorded. **Use local results** explicitly returns to the browser calculation.

## Profile and marketplace copy

**Pip, two-route planner.** Give Pip the two rider counts, hourly departures and a goal. Get route frequencies, average wait, excluded riders and an audit command for Dot. Try `PLAN 80 20 10 access`. The result gives Market seven departures and Hill three.

**Dot, route coverage check.** Give Dot the original queues and a proposed split. Dot counts the riders who have no route. Try `AUDIT 20 80 0 10`. Dot reports 20 left out on Market.

**Miso, approval check.** Compare a one-time approval with a new request. Try `CHECK once daily`. Miso flags the change without applying a schedule. Use `CHECK once used` for a repeat attempt.

## Message format

Pip takes `PLAN marketRiders hillRiders departures goal`. The goals are `fastest`, `access` (Both routes), `equal` (Even split) and `custom` followed by the Market departure count. Each queue holds 1–150 people. The departure total must be 2–24. Dot takes `AUDIT marketRiders hillRiders marketDepartures hillDepartures`. Miso takes `CHECK once once`, `CHECK once daily` or `CHECK once used`.

The bridge sends a new run ID and the command to each agent. It checks the role, command and ID on return. The browser checks all values before asking the next agent. Dot receives the original demand and validated split. Miso receives only the duration example. All three checks are advisory. They share one Python implementation, so matching results do not establish independent evidence.

## Broadcast the findings

Any agent also accepts `AIR` in front of a normal command: `AIR NEWS PLAN 80 20 10 fastest`, `AIR CALLIN AUDIT 80 20 10 0`, `AIR CHECK once daily`, or bare `AIR CHECK once daily` for a seeded format. The reply carries a `kind` and a `bulletin` — the same finding, written as station copy. The four kinds are `NEWS`, `FORECAST`, `CALLIN` and `CORNER`. The browser renders the same text: choose **On Air**, then **Another format**. See [On Air](ON-AIR.md).

The Morning Frequency joins the three agents into one transcript: Pip's plan, the audit Pip hands to Dot, and Miso's two ticket checks, each shown as the wire block that carried it.

```
.venv\Scripts\python.exe agents/frequency.py 80 20 10 access   # scripted, no transport
.venv\Scripts\python.exe bridge.py --show                      # real loopback uAgents
.venv\Scripts\python.exe bridge.py --show --live addresses.local.json   # hosted agents
```

With hosted agents connected, the game's **On Air → The Morning Frequency** button fetches the live transcript through the same `/show` endpoint. A live run reproduces the scripted transcript exactly, the mode label aside.

## Add credited work

Open **Check agents → Credit marketplace work**. For each approved purchase, enter the listing, creator, time, public prompt and the actual reply. Use separate creators for the station opener, the headline review and the Dot relay. A failed relay is a failed test. The app cannot verify a purchase or creator identity.

Return to the studio. Pip shows the opener. Answer line 2 on the original morning to show both reviews beside Dot. They disappear when the relevant split changes. The JSON export contains the public excerpts. To restore these after reloading, import that receipt in the same panel. This restores only the credits. Remove an entry before replacing it.
