"""Answers in place of automatio.ai while GitHub Actions opens the real Zotero, and keeps what was sent."""

import json
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

RESULT = """The answer: standing for part of the day lowered back pain in both trials.

| Study | People | Result |
| --- | --- | --- |
| Standing at work | 120 | Less pain after 8 weeks |
| Sitting less | 300 | Less pain after 12 weeks |

## Sources

- [A page about the first trial](https://example.com/one)
"""
started = {}
sent = []


class Handler(BaseHTTPRequestHandler):
    def answer(self, body):
        data = json.dumps(body).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/api/v1/me":
            return self.answer({"balance": 1000})
        job = self.path.rsplit("/", 1)[-1]
        is_done = time.time() - started[job] > 8
        self.answer({"jobId": job, "status": "completed" if is_done else "running", "result": RESULT if is_done else None})

    def do_POST(self):
        sent.append(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
        with open("/tmp/zotero-e2e/sent.json", "w", encoding="utf-8") as file:
            json.dump(sent, file)
        job = f"job-{len(sent)}"
        started[job] = time.time()
        self.answer({"jobId": job, "status": "running"})


ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
