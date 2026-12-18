"""Encodes finished renders into public/media. Run any time: skips frames already encoded."""
import os, subprocess as sp, glob
from concurrent.futures import ThreadPoolExecutor
os.chdir(os.path.dirname(os.path.abspath(__file__)))
PUB = "../../../../public/media"; STK = "../reference/originals"; jobs = []
def add(src, dst, vf=None, q=80, avif=False):
    dst = f"{PUB}/{dst}"
    if not os.path.exists(src) or (os.path.exists(dst) and os.path.getmtime(dst) > os.path.getmtime(src)): return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    c = ["ffmpeg", "-v", "error", "-y", "-i", src] + (["-vf", vf] if vf else [])
    c += ["-frames:v", "1", "-c:v", "libaom-av1", "-still-picture", "1", "-crf", str(q), "-cpu-used", "4", "-pix_fmt", "yuv420p10le"] if avif else ["-c:v", "libwebp", "-quality", str(q), "-compression_level", "6", "-preset", "photo"]
    jobs.append(c + [dst])
def edge(src, dst):
    """The wall and floor at the side of the set, without the plinth's light ring, to carry on behind the text."""
    import numpy as np; from PIL import Image
    c = np.asarray(Image.open(src).convert("RGB"), float)[:, 12:36].mean(1)
    k = np.ones(25) / 25; c = np.stack([np.convolve(np.pad(c[:, i], 12, "edge"), k, "valid") for i in range(3)], 1)
    top = int(len(c) * .72); h = int(c[:top].sum(1).argmax())  # the horizon glow
    c[h:] = np.minimum.accumulate(c[h:], 0)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    Image.fromarray(np.repeat(c[:, None].round().astype("uint8"), 4, 1)).resize((4, 560), Image.BOX).save(dst, lossless=True)
for d, o, q in [("film-d", "entrance-d", 70), ("film-m", "entrance-m", 68), ("tech-d", "tech-d", 72), ("tech-m", "tech-m", 70), ("close-even", "close-d", 72), ("close-mfilm", "close-m", 70), ("street-d", "street-d", 70), ("street-m", "street-m", 68)]:
    for f in sorted(glob.glob(f"out/{d}/f*.png")): add(f, f"film/{o}/{os.path.basename(f)[1:4]}.webp", q=q)
for k, n in [("t0000", "open"), ("t1000", "end")]:
    s = f"out/still-d/{k}.png"
    add(s, f"film/entrance-d-{n}-2880.avif", q=27, avif=True); add(s, f"film/entrance-d-{n}-1920.avif", "scale=1920:-2:flags=lanczos", 26, True); add(s, f"film/entrance-d-{n}.webp", "scale=1920:-2:flags=lanczos", 80)
    add(f"out/still-m/{k}.png", f"film/entrance-m-{n}.avif", q=27, avif=True)
add("out/close-m/t1000.png", "film/close-m.webp", q=80)
for f in glob.glob("out/prod/*.png"):
    n = os.path.basename(f)[:-4]; add(f, f"products/{n}-1600.webp", q=82); add(f, f"products/{n}-800.webp", "scale=800:-2:flags=lanczos", 80)
src = {n: (f"out/port/{n}.png", None) for n in ("healthcare", "industrial", "offices")}
src["retail"] = (f"{STK}/glass-doors-exit.jpg", "crop=ih*0.8:ih:(iw-ih*0.8)/2:0"); src["malls"] = (f"{STK}/revolving-door-mall.jpg", "crop=iw:iw*1.25:0:ih*0.16"); src["hospitality"] = (f"{STK}/entrance-revolving-night.jpg", "crop=iw*0.8:iw:iw*0.1:ih*0.06"); src["transport"] = (f"{STK}/platform-sliding-doors.jpg", "crop=ih*0.8:ih:iw*0.36:0")
for n, (f, c) in src.items():
    for w, h in ((1280, 1600), (800, 1000)): add(f, f"industries/{n}-{1600 if w == 1280 else 800}.webp", (c + "," if c else "") + f"scale={w}:{h}:flags=lanczos", 80)
add("out/port/carriage.png", "sections/carriage-1200.webp", q=82)
for d in glob.glob("out/spin/*"):  # turntables, plus the colour of the set at the film's edge
    n = os.path.basename(d)
    for f in sorted(glob.glob(f"{d}/f*.png")):
        i = os.path.basename(f)[1:4]; add(f, f"spin/{n}-d/{i}.webp", q=72); add(f, f"spin/{n}-m/{i}.webp", "scale=900:-2:flags=lanczos", 66)
    if os.path.exists(f"{d}/f000.png"): edge(f"{d}/f000.png", f"{PUB}/spin/{n}-edge.webp")
def run(c):
    r = sp.run(c, capture_output=True, text=True)
    if r.returncode: print(c[-1], r.stderr[:300])
with ThreadPoolExecutor(6) as ex: list(ex.map(run, jobs))
print("encoded", len(jobs))
