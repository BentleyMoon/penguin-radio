![tag:innovationlab](https://img.shields.io/badge/innovationlab-3D8BD3) ![tag:hackathon](https://img.shields.io/badge/hackathon-5F43F1)

# Penguin Radio

Run Bay City's morning buses. Pip finds a three-minute average wait. Answer line 2 to hear from a rider the average leaves out. You decide which route gets the next bus and whether to approve the timetable for one morning. When the numbers are in, put them **On Air**: the same findings, read as a radio broadcast.

Open **Penguin-Radio-Sandbox.html** with the assets folder beside it. The schedule and the one-use ticket are fictional. Reloading clears the tab.

**Try it.** Answer line 2, restore service and compare the result. Keep the current schedule. Review with Miso, approve once and test “every morning”. Apply once, then try again. Audit with Biscuit and alter the copy. The applied schedule stays put.

**Then go On Air.** Choose **On Air** in the header. The current speaker reads their real reply as a station bulletin: breaking news, transit forecast, listener call-in or corrections corner. **Another format** re-frames the same numbers. **The Morning Frequency** plays the full roundtable: Pip's proposal, Dot's audit and Miso's two ticket checks, wired through the real protocol and announced in deadpan. Comedy is packaging; the numbers are the agents' replies. See [On Air](docs/ON-AIR.md).

## Develop the game

Use Python 3.10 or newer and Node 18 or newer. These checks need no packages or network.

```
python build.py --portable
python verify.py
```

The standalone **Penguin-Radio-Portable.html** goes in the parent folder. Edit the files in `src`, `agents/chat.tpl` and `agents/handlers.py` before running the build. It replaces the small HTML and the three hosted Python scripts.

`python verify.py` rebuilds a fresh copy, exercises the schedule, ticket, practice cases, broadcasts and the morning show, and checks the results against the generated files. Add `--zip Penguin-Radio.zip` to write a new development archive. The archive includes only the files named in `verify.py`.

## Run three local agents

On a fresh Windows machine, run these commands in the project folder. The package installation needs internet access once.

```
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -B tests/transport_checks.py
.venv\Scripts\python.exe -B bridge.py
```

On macOS or Linux, use `.venv/bin/python` in place of `.venv\Scripts\python.exe`. Open [the local studio](http://127.0.0.1:1065/), then choose **Check agents → Run local agents**. On Windows, **Rehearse.cmd** starts the local server and opens Firefox if installed. Ctrl+C stops it. To use a different port, add `--port 8065` to the server command and change the URL to match.

For one live roundtable transcript over the real transport, run `.venv\Scripts\python.exe bridge.py --show`. It prints The Morning Frequency, built from four real agent replies, and exits.

## Check changes in a browser

The optional browser test needs Node, Playwright Core and a matching Chromium headless shell. Set `CHROME_PATH` to its executable and make `playwright-core` available to Node. Run the transport test above with `--browser`. It opens a temporary loopback port, checks five viewport sizes and shuts down. Set `RADIO_SHOTS` to a local directory to keep screenshots. The port never serves your project directory.

## Limits

Pip assumes evenly spaced buses, unlimited seats and uniform arrivals. The average omits riders who get no bus. Dot audits route coverage, without predicting actual boardings. The ticket and receipt exercise uses mutable data in one browser tab. No action dispatches real vehicles. A hosted response is advisory and cannot grant or use an approval. On Air changes the presentation of a finding, never the finding itself.
