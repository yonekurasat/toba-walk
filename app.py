"""Serve the walk and its local assets. No framework or build step required."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
PUBLIC = {"assets", "vendor", "src", "data"}


class WalkHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        path = unquote(urlsplit(self.path).path)
        if path == "/":
            path = "/index.html"
        file = (ROOT / path.lstrip("/")).resolve()
        if (not file.is_relative_to(ROOT) or not file.is_file()
                or (file != ROOT / "index.html"
                    and file.relative_to(ROOT).parts[0] not in PUBLIC)):
            self.send_error(404, "Not found")
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    with ThreadingHTTPServer(("", 8009), WalkHandler) as server:
        print("Toba Walk  http://localhost:8009/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
