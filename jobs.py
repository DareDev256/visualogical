"""Making now: what is being rendered or generated on this Mac at this moment.
Two sources. The feed (live-job writes it, see that file) and a look at the running programs, so a render started
without live-job still shows. Nothing here starts, stops or changes a job."""
import calendar, json, os, re, subprocess, threading, time

FEED = os.environ.get("LIVE_JOBS") or os.path.expanduser("~/.local/state/live-jobs")
VIDEO = (".mp4", ".mov", ".mkv", ".webm", ".m4v"); PICTURE = (".png", ".jpg", ".jpeg", ".webp", ".gif")
STALE, LINGER = 600, 600          # a job silent for 10 min is stalled; a finished one is news for 10 min
ID = re.compile(r"^[\w.-]{1,80}$")
NOT_WORK = re.compile(r"/(var/folders|private/tmp|tmp|cache|caches|proxies|node_modules|thumbs?)/|/\.", re.I)
JOBS = {}; SEEN = {}; LOCK = threading.Lock(); LOOKED = [0.0]; ME = os.getpid()


def when(s):
    try: return calendar.timegm(time.strptime(s[:19], "%Y-%m-%dT%H:%M:%S"))
    except (TypeError, ValueError): return 0


def feed():
    out = []
    try: names = [n for n in os.listdir(FEED) if n.endswith(".json") and not n.startswith(".")]
    except OSError: return out
    for n in names:
        try:
            p = os.path.join(FEED, n)
            if os.path.getsize(p) > 20000: continue
            with open(p) as f: d = json.load(f)
            if d.get("v") != 1 or not ID.match(str(d.get("id", ""))): continue
            g = d.get("progress")
            out.append({"id": d["id"], "tool": str(d.get("tool") or "")[:30], "label": str(d.get("label") or "")[:120], "project": str(d.get("project") or "")[:60],
                        "state": d.get("state"), "progress": g if isinstance(g, (int, float)) and 0 <= g <= 1 else None, "note": str(d.get("note") or "")[:200],
                        "preview": d.get("preview"), "output": d.get("output"), "started": when(d.get("started")), "updated": when(d.get("updated"))})
        except (OSError, ValueError, TypeError, AttributeError): pass
    return out


def programs():
    """pid: (parent, seconds running, command) for everything running now."""
    out = {}
    try: text = subprocess.run(["ps", "-axo", "pid=,ppid=,etime=,command="], capture_output=True, text=True, errors="replace", timeout=5).stdout
    except (OSError, subprocess.TimeoutExpired): return out
    for l in text.splitlines():
        p = l.split(None, 3)
        if len(p) < 4: continue
        t = [int(x) for x in re.split("[-:]", p[2])]; s = sum(a * b for a, b in zip(reversed(t), (1, 60, 3600, 86400)))
        out[int(p[0])] = (int(p[1]), s, p[3])
    return out


def output_of(pid, command):
    """The video a command line writes to: its last word (file names may hold spaces, ps does not quote)."""
    if not command.lower().endswith(VIDEO): return None
    words = command.split(" "); cwd = None
    for n in range(1, min(12, len(words)) + 1):
        tail = " ".join(words[-n:])
        if not tail.startswith("/"):
            if cwd is None:
                try: got = subprocess.run(["lsof", "-a", "-p", str(pid), "-d", "cwd", "-Fn"], capture_output=True, text=True, timeout=5).stdout
                except (OSError, subprocess.TimeoutExpired): got = ""
                cwd = next((l[1:] for l in got.splitlines() if l.startswith("n")), "")
            tail = os.path.join(cwd, tail) if cwd else ""
        if tail and os.path.isfile(tail): return tail
    return None


DRAFT = re.compile(r"[._-](partial|part|tmp|temp)(?=\.\w+$)", re.I)           # film.partial.mp4 becomes film.mp4 when it is finished


def ended(j):
    """The program is gone: what did it leave?"""
    final = DRAFT.sub("", j["output"])
    for _ in range(3):                                                        # the rename comes a moment after the program ends
        if final != j["output"] and os.path.isfile(final) and os.path.getmtime(final) >= j["started"]: j["output"] = final; break
        if final == j["output"]: break
        time.sleep(.2)
    good = whole(j["output"])
    j.update(state="done" if good else "failed", updated=int(time.time()), note="" if good else "Stopped before it was finished")


def whole(path):
    """Did that file end properly? A render that was stopped has no index and cannot be read."""
    try: return subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path], capture_output=True, timeout=10).stdout.strip() not in (b"", b"N/A")
    except (OSError, subprocess.TimeoutExpired): return False


def is_program(command, name):
    """The program itself (or an interpreter running it), not a shell whose text happens to mention it."""
    return any(os.path.basename(w) == name for w in command.split(" ", 4)[:3]) and " -c " not in command[:40]


def look():
    """Renders nobody announced. Those under live-job are in the feed already; this server's own thumbnails are not work."""
    ps = programs()
    if not ps: return
    for pid, (parent, age, cmd) in ps.items():
        if pid in SEEN or age < 2: continue
        words = cmd.split(" ", 4); base = os.path.basename(words[0]); remotion = is_program(cmd, "remotion") and " render " in cmd
        if base != "ffmpeg" and not remotion: continue
        chain = []; up = parent
        while up in ps and up > 1 and len(chain) < 12: chain.append((up, ps[up][2])); up = ps[up][0]
        if any(p == ME or is_program(c, "live-job") or (is_program(c, "remotion") and " render " in c) for p, c in chain): SEEN[pid] = None; continue
        out = output_of(pid, cmd)
        if not out:
            if age > 60: SEEN[pid] = None                                     # a minute in and still no file to speak of
            continue
        if NOT_WORK.search(out): SEEN[pid] = None; continue
        tool = "tcpro" if any(os.path.basename(c.split(" ")[0]) == "tcpro" for _, c in chain[:2]) else "remotion" if remotion else "ffmpeg"
        home = os.path.dirname(out)
        SEEN[pid] = {"id": f"pid-{pid}-{int(time.time() - age)}", "tool": tool, "label": DRAFT.sub("", os.path.basename(out)), "project": os.path.basename(home), "state": "running",
                     "progress": None, "note": "", "preview": None, "output": out, "started": int(time.time() - age), "updated": int(time.time())}
    for pid, j in list(SEEN.items()):
        if pid in ps:
            if j and j["state"] == "running":
                j["updated"] = int(time.time())
                try: j["note"] = f"{os.path.getsize(j['output']) / 1e6:.0f} MB"
                except OSError: pass
        elif not j: del SEEN[pid]
        elif j["state"] == "running": ended(j)
        elif time.time() - j["updated"] > LINGER: del SEEN[pid]


def now():
    """What the page draws, oldest first. File paths stay here; the page gets ids."""
    with LOCK:
        if time.time() - LOOKED[0] > 2.5: LOOKED[0] = time.time(); look()
        rows = feed() + [dict(j) for j in SEEN.values() if j]; t = time.time(); out = []; keep = {}
        for j in sorted(rows, key=lambda j: j["started"]):
            if j["state"] == "running" and t - j["updated"] > STALE:
                if t - j["updated"] > 6 * STALE: continue
                j["state"] = "stalled"
            elif j["state"] in ("done", "failed"):
                if t - j["updated"] > LINGER: continue
            elif j["state"] != "running": continue
            keep[j["id"]] = j; o = j["output"] if isinstance(j["output"], str) else ""; shot = 0
            if isinstance(j["preview"], str) and j["preview"].lower().endswith(PICTURE):
                try: shot = int(os.stat(j["preview"]).st_mtime * 1000)
                except OSError: pass
            ready = j["state"] == "done" and o.lower().endswith(VIDEO + PICTURE) and os.path.isfile(o)
            row = {k: j[k] for k in ("id", "tool", "label", "project", "state", "progress", "note", "started", "updated")}
            out.append(dict(row, shot=shot, out=os.path.basename(o) if ready else "", v=o.lower().endswith(VIDEO)))
        JOBS.clear(); JOBS.update(keep)
        return out


def known(i):
    """job-<id>: the finished file. shot-<id>: its newest frame."""
    kind, _, i = str(i).partition("-"); j = JOBS.get(i)
    if not j or kind not in ("job", "shot"): return None
    p = j["output"] if kind == "job" else j["preview"]
    return p if isinstance(p, str) and p.lower().endswith(VIDEO + PICTURE) else None


def allowed(real): return any(real == os.path.realpath(p) for i in list(JOBS) for p in (known("job-" + i), known("shot-" + i)) if p)
