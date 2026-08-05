# Live-Steerable Music System (with lyrics)

Instructions for an AI agent to build a locally-hosted, real-time steerable music generator that sings
lyrics, streams for hours, and reacts to the listener's mood commands ("hype it up", "sadder",
"bring vocals forward"). All builds and runtime happen **in Docker** — do not install anything on the host
beyond Docker + NVIDIA Container Toolkit.

## Chosen stack (research already done — don't re-litigate)

- **Engine: [DEMON](https://github.com/daydreamlive/DEMON)** (AGPL-3.0) — streaming diffusion runtime,
  per-frame hot-mutable knobs at 25 Hz, TensorRT-accelerated, ships a web UI + Session API + MCP server.
- **Model: [ACE-Step v1.5](https://github.com/ace-step/ACE-Step-1.5)** (MIT weights, ~18 GB) — the only
  strong open model that sings real lyrics (50+ languages). Two brains: a "5Hz LM" planner
  (Qwen3-based, 0.6B/1.7B/4B) that writes captions/lyrics/metadata/semantic-codes, and a DiT that renders audio.
- Rejected: Magenta RT2 / Lyria RealTime (instrumental only), YuE / DiffRhythm2 (no streaming runtime),
  Suno/Udio (closed, batch-mode).

## Target hardware

- **Now:** local RTX 3090 (24 GB) — officially benchmarked by the DEMON team; use the 2B turbo checkpoint,
  60 s TRT engine profile. No FP8 on Ampere (the 5B XL FP8 path is for the H100 phase).
- **Later:** single H100 node (cluster is <10 ms away; run the backend there, browser locally).
  Rebuild TRT engines on the H100 — engines are GPU-arch/driver/TRT-version specific.

## Build steps (Phase 1 — stock DEMON running)

1. Base image: NVIDIA CUDA 12.x + TensorRT **10.16.x** devel image (match DEMON's pin; check their
   `docs/INSTALL.md` / `docs/TRT.md` at build time). Install `uv` and Node.js 20+ in the image.
2. Clone DEMON, `uv sync`, then `uv run demon-setup` (downloads ~18 GB checkpoints, LoRA starter pack,
   builds the minimal TRT engine set — idempotent, safe to re-run). ~40 GB free disk needed.
3. Persist `~/.daydream-scope/models/demon/` as a **named volume** (checkpoints + TRT engines survive
   container rebuilds; override path with `ACESTEP_MODELS_DIR` if desired).
4. Run with `--gpus all`, expose ports **6660** (web UI) and **1318** (backend). Audio reaches the user
   through the browser — no host audio device passthrough needed.
5. Launch: `uv run python -u -m demos.realtime_motion_graph_web.run -- --accel tensorrt`.
   Verify: open `http://localhost:6660`, press Play, sweep sliders in the control drawer, hear changes.

## Phase 2 — lyrics + the orchestrator loop (the part we build)

Stock DEMON streams with static conditioning (its demo helper passes `lyrics="[Instrumental]"`).
The Session API already accepts lyrics: `session.encode_text(tags=..., lyrics=..., bpm=..., key=..., duration=...)`.
Build a Python orchestrator that runs alongside the stream:

- While window *N* plays, call the ACE-Step **5Hz LM** with: tail audio codes of window *N*
  (audio→codes API exists), current caption, and the user's live mood state → it writes the next
  verse/chorus (with structure tags like `[Chorus - anthemic]` and vocal tags like `[whispered]`)
  plus metadata. Commit new conditioning at **window boundaries** via `encode_text` hot-swap.
- Use ACE-Step's LRC (timestamped-lyrics) output to know when the current verse ends.
- Planning budget is huge: full pipeline is ~10 s/song on a 3090, LM is small — generate ahead of playback.
- Keep caption and lyrics tags consistent (the model handles conflicts poorly).

Latency model to respect: per-frame curves (guidance, source-blend, velocity, channel gain) = ~1 tick
(40–80 ms); per-request changes (prompt/lyrics/denoise) = ring-buffer drain, ~0.5–0.7 s.

## Phase 3 — natural-language mood control

Map user phrases to both timescales: instant (DEMON per-frame curves + prompt-blend slider) and
structural (bias the LM's caption/lyric writing for the next window). DEMON exposes **every UI control
as an MCP tool** — wire an LLM to that MCP server rather than inventing a control protocol.

## Gotchas

- TRT engine build happens **inside the same container image** that runs inference (version coupling).
- Build only the 60 s engine profile on the 3090 (240 s profiles cost ~9 GB extra VRAM and higher tick latency).
- DEMON is a *continuously regenerated song window* (60 s, sliding window beyond), not an infinite
  left-to-right scroll — long-horizon structure comes from the orchestrator rotating conditioning.
- Mid-window lyric swaps morph the whole window; commit lyrics at boundaries only.
- AGPL-3.0: fine for personal use; source-sharing obligations only trigger if serving it publicly.
