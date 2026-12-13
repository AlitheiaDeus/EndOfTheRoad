# Patchwork Mile

A discrete-step road survival, weighted barter, vignette-stop, and ratio-locked 1v1 raid simulation built with native ES modules (`<script type="module">`), Canvas 2D, and inline SVG.

## Running Locally

```sh
uv run serve.py
```

Pass `--no-open` to print the ephemeral `http://127.0.0.1:{port}/` URL without launching a browser tab.

## Verification

```sh
node tests/verify.mjs
```

See `The_Initial_Idea.md` for the full design spec (and `.agents/manifest.md` if generated locally via `/build-manifest`).
