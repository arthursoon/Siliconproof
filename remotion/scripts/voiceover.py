"""Narration -> per-scene speech, word timings, mixed WAV, captions. Needs edge-tts, numpy and ffmpeg. Run: npm run voice"""
import asyncio, json, re, subprocess
from pathlib import Path
import edge_tts, numpy as np

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "src/narration.json").read_text())
OUT = ROOT / "public"; SITE = ROOT.parent / "public/videos"; FPS = 30; SR = 48000; LEAD, TAIL = 0.35, 0.55
FILES = {"overview": "overview", "walkthrough": "poc-walkthrough"}
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())

async def speak(text):
    for attempt in range(4):
        try:
            audio, words = b"", []
            async for c in edge_tts.Communicate(text, CFG["voice"], rate=CFG["rate"], pitch=CFG["pitch"], boundary="WordBoundary").stream():
                if c["type"] == "audio": audio += c["data"]
                elif c["type"] == "WordBoundary": words.append((c["text"], c["offset"] / 1e7, c["duration"] / 1e7))
            pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-ar", str(SR), "-ac", "1", "-f", "f32le", "pipe:1"], input=audio, capture_output=True, check=True).stdout
            return np.frombuffer(pcm, np.float32), words
        except Exception as e:
            if attempt == 3: raise
            await asyncio.sleep(2)

def cue(words, phrase):
    joined, starts = "", []
    for w, t, _ in words:
        starts.append((len(joined), t)); joined += norm(w)
    i = joined.find(norm(phrase))
    if i < 0: raise SystemExit(f"cue not spoken: {phrase!r} in {[w[0] for w in words]}")
    return max(t for p, t in starts if p <= i and t <= max(t for q, t in starts if q <= i))

def index(words):
    out, n = [], 0
    for w, t, d in words: out.append((n, t, d)); n += len(norm(w))
    return out

def pad(n):
    """Quiet synthesized chord bed. No third-party music."""
    t = np.arange(n) / SR; bed = np.zeros(n)
    chords = [(55, 110, 164.8, 220), (43.65, 87.3, 130.8, 220), (65.4, 98, 164.8, 196), (49, 98, 146.8, 246.9)]
    seg = 8.0
    for k in range(int(n / SR / seg) + 2):
        env = np.clip(1 - np.abs(t - k * seg) / seg, 0, 1); env = np.sin(env * np.pi / 2) ** 2
        for j, f in enumerate(chords[k % 4]):
            bed += env * np.sin(2 * np.pi * f * t + 0.6 * np.sin(2 * np.pi * 0.11 * t + j)) / (j + 1.5)
    bed *= 0.022 / np.sqrt(np.mean(bed ** 2)) * 0.6
    fade = np.minimum(1, np.minimum(t / 2, (n / SR - t) / 2.5))
    return bed * fade

def vtt(scenes):
    """Captions break at punctuation and use the spoken word times."""
    ts = lambda s: f"{int(s//3600):02}:{int(s%3600//60):02}:{s%60:06.3f}"
    out = ["WEBVTT", ""]
    for s in scenes:
        caps, cur = [], ""
        for p in re.findall(r"[^.,]+(?:[.,](?=\s|$)|$)", s["text"]):
            if cur and (len(cur + p) > 76 or cur.endswith(".")): caps.append(cur.strip()); cur = ""
            cur += p
        caps.append(cur.strip())
        starts, at = [], 0
        for c in caps:
            starts.append(max((t for pos, t, _ in s["words"] if pos <= at), default=0)); at += len(norm(c))
        base = s["start"] + LEAD; end = max(t + d for _, t, d in s["words"])
        for k, c in enumerate(caps):
            stop = starts[k + 1] - 0.04 if k + 1 < len(caps) else end + 0.25
            out += [f"{ts(base + starts[k])} --> {ts(base + stop)}", c, ""]
    return "\n".join(out)

async def build(name):
    takes = await asyncio.gather(*(speak(s["text"]) for s in CFG[name]))
    chunks, scenes, frame = [], [], 0
    for s, (pcm, words) in zip(CFG[name], takes):
        frames = int(np.ceil((LEAD + len(pcm) / SR + TAIL + s.get("hold", 0)) * FPS))
        if s["id"] == "close": frames += 45
        buf = np.zeros(frames * SR // FPS); a = int(LEAD * SR); buf[a:a + len(pcm)] = pcm; chunks.append(buf)
        scenes.append({"id": s["id"], "from": frame, "frames": frames, "start": frame / FPS, "text": s["text"], "words": index(words),
                       "cues": {k: round((LEAD + cue(words, p)) * FPS) for k, p in s["cues"].items()}})
        frame += frames
    voice = np.concatenate(chunks)
    def enc(x, path, af): subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-af", af, "-ar", str(SR), "-ac", "2", str(path)], input=x.astype(np.float32).tobytes(), check=True)
    voiced = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-af", "highpass=f=70,acompressor=threshold=0.1:ratio=2.5:attack=8:release=120:makeup=1.6", "-f", "f32le", "pipe:1"], input=voice.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    v = np.frombuffer(voiced, np.float32)[:len(voice)]; v = np.pad(v, (0, len(voice) - len(v)))
    enc(v + pad(len(v)), OUT / f"{name}.wav", "loudnorm=I=-16:TP=-1.5:LRA=11")
    SITE.mkdir(parents=True, exist_ok=True)
    (SITE / f"siliconproof-{FILES[name]}.vtt").write_text(vtt(scenes))
    slim = [{k: v for k, v in s.items() if k in ("id", "from", "frames", "cues")} for s in scenes]
    (ROOT / f"src/{name}-timing.json").write_text(json.dumps({"frames": frame, "scenes": slim}, indent=2) + "\n")
    print(name, round(frame / FPS, 1), "s", [(s["id"], round(s["frames"] / FPS, 1)) for s in scenes])

async def main(): await asyncio.gather(build("overview"), build("walkthrough"))
asyncio.run(main())
