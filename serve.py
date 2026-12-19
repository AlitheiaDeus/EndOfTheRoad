"""Lightweight local HTTP server for MyLongDrive ES modules, atomic autosave, and --dev gallery."""

from __future__ import annotations

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import sys
from urllib.parse import urlencode
import webbrowser


class MyLongDriveHandler(SimpleHTTPRequestHandler):
    """Static file handler with no-store caching, atomic autosave API, and --dev scene config."""

    dev_mode: bool = False
    dev_scene: dict[str, object] = {}
    save_file: Path = Path(".save/autosave.json")

    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
    }

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def _send_json(self, status: int, payload: object) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        path_only = self.path.split("?", 1)[0]
        if path_only == "/api/config":
            self._send_json(200, {"dev": bool(self.dev_mode), "scene": self.dev_scene if self.dev_mode else {}})
            return
        if path_only == "/api/autosave":
            if self.save_file.exists():
                try:
                    data = self.save_file.read_bytes()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                    self.send_header("Content-Length", str(len(data)))
                    self.end_headers()
                    self.wfile.write(data)
                except OSError:
                    self.send_response(204)
                    self.end_headers()
            else:
                self.send_response(204)
                self.end_headers()
            return
        if path_only == "/dev_gallery.html" and not self.dev_mode:
            self._send_json(403, {"error": "Dev gallery requires starting serve.py with --dev."})
            return
        super().do_GET()

    def do_POST(self) -> None:
        path_only = self.path.split("?", 1)[0]
        if path_only == "/api/autosave":
            length = int(self.headers.get("Content-Length", "0") or "0")
            if length <= 0 or length > 2_000_000:
                self._send_json(400, {"ok": False, "error": "Invalid payload size."})
                return
            body = self.rfile.read(length)
            try:
                json.loads(body.decode("utf-8"))
                self.save_file.parent.mkdir(parents=True, exist_ok=True)
                tmp = self.save_file.with_suffix(".tmp")
                tmp.write_bytes(body)
                os.replace(tmp, self.save_file)
                self._send_json(200, {"ok": True})
            except (ValueError, OSError) as exc:
                self._send_json(400, {"ok": False, "error": str(exc)})
            return
        self._send_json(404, {"ok": False})

    def do_DELETE(self) -> None:
        path_only = self.path.split("?", 1)[0]
        if path_only == "/api/autosave":
            try:
                if self.save_file.exists():
                    self.save_file.unlink()
            except OSError:
                pass
            self._send_json(200, {"ok": True})
            return
        self._send_json(404, {"ok": False})

    def log_message(self, format: str, *args: object) -> None:
        sys.stderr.write(f"[serve] {self.address_string()} - {format % args}\n")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Serve MyLongDrive locally.")
    parser.add_argument(
        "--no-open",
        action="store_true",
        help="Do not open the default web browser on launch.",
    )
    parser.add_argument(
        "--dev",
        action="store_true",
        help="Enable in-game Dev Drawer, animated Asset Sheet, and CLI scene injection (autosave disabled).",
    )
    parser.add_argument("--zone", choices=["permafrost", "fungal", "dustbowl"], help="Dev scene zone.")
    parser.add_argument(
        "--mode",
        choices=["cruise", "stop", "encounter", "raid", "capture", "checkpoint", "ending"],
        help="Dev scene mode.",
    )
    parser.add_argument("--stop", help="Dev scene stop id, or traveller_camp / armored_convoy / city.")
    parser.add_argument("--vehicle", help="Dev scene vehicle id (or on_foot).")
    parser.add_argument("--bg", help="Dev scene background id.")
    parser.add_argument("--surge", choices=["calm", "warning"], help="Dev scene surge phase.")
    parser.add_argument("--time", help="Dev scene clock time (HH:MM, e.g. 22:00).")
    parser.add_argument("--hostile", action="store_true", help="Flag injected stop faction as hostile.")
    parser.add_argument("--hindrances", type=int, choices=[0, 1, 2, 3], help="Pre-populate rig hindrances (0-3).")
    parser.add_argument("--encounter", help="Dev scene encounter id.")
    parser.add_argument("--modal", choices=["gear", "rig", "save"], help="Auto-open modal on load.")
    parser.add_argument("--asset-sheet", action="store_true", help="Open directly on the animated Asset Sheet tab.")
    args = parser.parse_args(argv)

    scene_spec: dict[str, object] = {}
    if args.dev:
        for key in ("zone", "mode", "stop", "vehicle", "bg", "surge", "time", "encounter", "modal"):
            val = getattr(args, key, None)
            if val:
                scene_spec[key] = val
        if args.hostile:
            scene_spec["hostile"] = True
        if args.hindrances is not None:
            scene_spec["hindrances"] = int(args.hindrances)
        if args.asset_sheet:
            scene_spec["assetSheet"] = True

    root = Path(__file__).resolve().parent
    save_path = root / ".save" / "autosave.json"

    class BoundHandler(MyLongDriveHandler):
        dev_mode = bool(args.dev)
        dev_scene = scene_spec
        save_file = save_path

    handler_cls = partial(BoundHandler, directory=str(root))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler_cls)
    port = server.server_address[1]
    url = f"http://127.0.0.1:{port}/"
    launch_url = url
    if args.dev:
        qp: dict[str, str] = {"dev": "1"}
        for k, v in scene_spec.items():
            qp[k] = "1" if v is True else str(v)
        launch_url = f"{url}?{urlencode(qp)}"

    print(launch_url if args.dev else url, flush=True)
    if args.dev:
        sys.stderr.write(f"[serve] Dev Mode enabled (autosave disabled): {launch_url}\n")
    if not args.no_open:
        webbrowser.open(launch_url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
