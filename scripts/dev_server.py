#!/usr/bin/env python3
"""Local static dev server that honors vercel.json rewrites and redirects."""

from __future__ import annotations

import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
PORT = int(os.environ.get("PORT", "4173"))


def load_vercel_routes() -> tuple[dict[str, str], dict[str, tuple[str, int]]]:
    config_path = ROOT / "vercel.json"
    if not config_path.is_file():
        return {}, {}
    data = json.loads(config_path.read_text(encoding="utf-8"))
    rewrites = {
        rule["source"]: rule["destination"]
        for rule in data.get("rewrites", [])
        if isinstance(rule.get("source"), str) and isinstance(rule.get("destination"), str)
    }
    redirects = {
        rule["source"]: (rule["destination"], 308 if rule.get("permanent") else 307)
        for rule in data.get("redirects", [])
        if isinstance(rule.get("source"), str) and isinstance(rule.get("destination"), str)
    }
    return rewrites, redirects


REWRITES, REDIRECTS = load_vercel_routes()


class VercelStaticHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _apply_routing(self) -> bool:
        parts = urlsplit(self.path)
        path = parts.path
        query = f"?{parts.query}" if parts.query else ""

        if path in REDIRECTS:
            dest, code = REDIRECTS[path]
            self.send_response(code)
            self.send_header("Location", dest + query)
            self.end_headers()
            return True

        if path in REWRITES:
            self.path = REWRITES[path] + query
            return False

        # Fallback: serve /foo -> /foo.html if file exists
        if path != "/" and not Path(ROOT / path.lstrip("/")).exists():
            candidate = ROOT / f"{path.lstrip('/')}.html"
            if candidate.is_file():
                self.path = f"{path}.html{query}"
        return False

    def do_GET(self):
        if not self._apply_routing():
            super().do_GET()

    def do_HEAD(self):
        if not self._apply_routing():
            super().do_HEAD()


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", PORT), VercelStaticHandler)
    print(f"Serving {ROOT} at http://localhost:{PORT} (with vercel.json rewrites)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
