"""Encodes the cycle films (out/cycle/<family>/f*.png) into public/media/cycle: an H.264 MP4
with no audio track, and a WebP poster of the first frame (the door shut, as the film ends)."""
import os, glob, subprocess as sp
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from_js = sp.run(["node", "-e", "import('./cycles.js').then(m=>console.log(m.FPS))"], capture_output=True, text=True).stdout.strip()
FPS = int(from_js or 25)
PUB = "../../../../public/media/cycle"
os.makedirs(PUB, exist_ok=True)
for d in sorted(glob.glob("out/cycle/*")):
    n = os.path.basename(d)
    frames = sorted(glob.glob(f"{d}/f*.png"))
    if not frames:
        continue
    sp.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{d}/f%03d.png", "-c:v", "libx264", "-preset", "slow", "-crf", "24",
            "-pix_fmt", "yuv420p", "-profile:v", "high", "-movflags", "+faststart", "-an", f"{PUB}/{n}.mp4"], check=True)
    sp.run(["ffmpeg", "-v", "error", "-y", "-i", frames[0], "-c:v", "libwebp", "-quality", "80", "-compression_level", "6", f"{PUB}/{n}.webp"], check=True)
    print(n, len(frames), "frames", round(os.path.getsize(f"{PUB}/{n}.mp4") / 1024), "KB mp4", round(os.path.getsize(f"{PUB}/{n}.webp") / 1024), "KB poster")
