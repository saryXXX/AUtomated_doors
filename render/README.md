# Render agent: Blender on your own PC

The dashboard doesn't render anything itself. When an editor presses **Render 3D door** or **Make photo clip**, the job is queued.
A PC with a graphics card picks the job up, renders it in Blender, and uploads the result.

- The PC only makes outgoing HTTPS requests, so you don't need to open a port or set up a VPN.
- Several PCs can run the agent. Each job goes to exactly one of them.

## What gets rendered

| Job | Comes from | Blender makes | The site gets |
|---|---|---|---|
| **3D door** | The product's door settings: type, width, height, frame finish, glass, safety dots | A studio turntable that matches the existing renders | 72 drag frames (desktop 1400×1120, phone 900×720), plus an 8 s loop of one full turn with the door opening and closing twice (MP4 and WebM, with a poster frame) |
| **Photo clip** | One product photo and its focal point and motion (push-in, drift, reveal, still) | A 6 s camera move toward the focal point, with motion blur and the photo's exact colours | MP4 and WebM, with a poster frame |

The photo is flat, so a clip is a camera move, not a 3D parallax shot.

The six door types are sliding, telescopic, hermetic, swing, revolving and industrial (high-speed roll-up). They are modelled from these settings.
They are product illustrations, not engineering drawings. Check every render before you publish it.

Rendered media is attached to the product straight away. It goes live with the next **Publish**.

## Setting up a PC (Windows, once)

1. **Blender 4.2 LTS or later** from https://www.blender.org/download/ (free).
   The agent finds it under `C:\Program Files\Blender Foundation\` by itself.
2. **ffmpeg**:
   ```
   winget install Gyan.FFmpeg
   ```
   Open a new terminal afterwards so it is on the PATH.
3. **Node.js 22** or later:
   ```
   winget install OpenJS.NodeJS.LTS
   ```
4. **Update the graphics driver.**
   - NVIDIA: the agent uses OptiX.
   - AMD: HIP.
   - Intel Arc: oneAPI.
   - Without a GPU, renders fall back to the CPU and take much longer.
5. Create the agent in the dashboard:
   1. Go to **Render agents** and choose **Add a PC** (admins only).
   2. Copy the token. It is shown once.
6. In this folder, copy `agent.config.example.json` to `agent.config.json`. Fill in:
   - `server`: the site's address, for example `https://gaap.tn`;
   - `token`: the token you copied.

   `agent.config.json` is ignored by git. Keep the token private. If it leaks, disable the agent in the dashboard and add a new one.
7. Check everything:
   ```
   node render/agent.mjs --check
   ```
   It prints the Blender version, the GPU it will use, the ffmpeg encoders, and whether the dashboard accepts the token.

## Running it

```
node render/agent.mjs
```

- It checks for jobs every 15 seconds and prints each frame with an estimate of the time left. The dashboard shows the same progress.
- **Ctrl+C** stops it:
  - the job is handed out again after about 10 minutes;
  - this PC resumes from the last finished frame.
- **Cancel** in the dashboard stops Blender within a few seconds.
- `--once` renders one job and exits.
- `--fast` renders small, low-sample previews, useful to check a door's look quickly. Don't publish those.

To start it with Windows:
1. Create a Task Scheduler task "At log on".
2. Set the program to `node` with the arguments `render\agent.mjs`.
3. Start it in this repository's folder.

### Settings

You can set these in `agent.config.json`, or with the environment variables in brackets:

| Setting | Default | |
|---|---|---|
| `server` (`GAAP_SERVER`) | | The site's address |
| `token` (`GAAP_AGENT_TOKEN`) | | From the dashboard |
| `blender` (`BLENDER`) | Newest install found | Full path to `blender.exe` |
| `ffmpeg` (`FFMPEG`) | `ffmpeg` | Full path, if it isn't on the PATH |
| `samples` (`GAAP_SAMPLES`) | 64 | Cycles samples per frame, with denoising. 128 is cleaner and slower |
| `workDir` | `render/.work` | Frames being rendered. Emptied after each job |

## How long it takes

A 3D door is 312 frames (72 drag frames and 240 film frames) at 1400×1120.
- On a current NVIDIA card with OptiX, at 64 samples, expect a few seconds per frame, so roughly 15 to 30 minutes per door.
- A photo clip is 180 simple frames and takes a few minutes.

These are estimates. The scene hasn't been timed on your PC yet, so the first render will tell you the real figure.

## What the files are

- `agent.mjs`: the agent. It claims a job, runs Blender, encodes with ffmpeg, uploads, and reports progress. It needs no npm packages.
- `blender/door.py`: builds the door and studio, then renders the drag frames and the film frames.
  - To try a door directly:
    ```
    blender -b --factory-startup -P render/blender/door.py -- --job job.json --out out --fast
    ```
    where `job.json` is `{"door": {"type": "sliding", "widthMm": 1800, "heightMm": 2200, "finish": "bronze-anodised", "glazing": "clear", "marking": true}}`.
- `blender/clip.py`: the photo camera move.
- `blender/probe.py`: reports the Blender version and the GPUs that Cycles can use.
