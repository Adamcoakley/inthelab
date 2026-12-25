#!/usr/bin/env python3
"""
inthelab shop.

A page with one box: type an order, and it's saved in a MySQL database.
The app keeps nothing itself. It has no password in it either: when it needs
one, it asks AWS Secrets Manager, using the server's role.

SECRET_ID says which secret to ask for. The secret holds the database's
address (host), a username and a password.
"""
import html
import json
import os
import ssl
import subprocess
import time
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from socket import gethostname

import pymysql

SECRET_ID = os.environ["SECRET_ID"]
REGION = os.environ.get("AWS_DEFAULT_REGION", "eu-west-1")
CA_FILE = os.environ.get("CA_FILE", "/opt/shop/rds-ca.pem")
IMDS = "http://169.254.169.254/latest"

REMEMBER_FOR = 60  # seconds to keep a copy of the secret before asking again

secret = {}
read_at = 0.0


class Problem(Exception):
    """Something the person looking at the page can fix."""


def read_secret():
    """The same command you can run yourself in a terminal."""
    global read_at
    got = subprocess.run(
        ["aws", "secretsmanager", "get-secret-value", "--secret-id", SECRET_ID,
         "--region", REGION, "--query", "SecretString", "--output", "text"],
        capture_output=True, text=True, timeout=20)
    if got.returncode != 0:
        print(got.stderr.strip(), flush=True)  # the whole message goes in the log
        if "AccessDenied" in got.stderr:
            raise Problem("AccessDenied: this server's role isn't allowed to read the secret")
        if "ResourceNotFound" in got.stderr:
            raise Problem(f"There's no secret called {SECRET_ID}")
        raise Problem("Couldn't read the secret. The app's log says why")
    secret.clear()
    secret.update(json.loads(got.stdout))
    read_at = time.monotonic()


def connect():
    """Open a connection, encrypted, and only to a server AWS says is a real RDS database."""
    return pymysql.connect(
        host=secret["host"], user=secret["username"], password=secret["password"],
        database="shop", connect_timeout=5, autocommit=True,
        ssl=ssl.create_default_context(cafile=CA_FILE))


def query(sql, values=()):
    """Run one command. If it can't connect, read the secret again and retry
    once, in case the address or the password has changed."""
    if not secret or time.monotonic() - read_at > REMEMBER_FOR:
        read_secret()
    for attempt in (1, 2):
        try:
            db = connect()
        except pymysql.MySQLError as error:
            print(f"database: {error}", flush=True)
            if attempt == 1:
                read_secret()
                continue
            if error.args and error.args[0] == 1045:
                raise Problem("The database refused the username or password")
            raise Problem(f"Can't reach the database at {secret['host']}")
        try:
            with db.cursor() as cursor:
                cursor.execute(sql, values)  # values are sent separately, never pasted into the SQL
                return cursor.fetchall()
        except pymysql.MySQLError as error:
            print(f"database: {error}", flush=True)
            raise Problem(f"The database said no: {error.args[-1]}")
        finally:
            db.close()


def zone():
    """Which Availability Zone this server is in."""
    try:
        ask = urllib.request.Request(f"{IMDS}/api/token", method="PUT",
                                     headers={"X-aws-ec2-metadata-token-ttl-seconds": "60"})
        token = urllib.request.urlopen(ask, timeout=1).read().decode()
        ask = urllib.request.Request(f"{IMDS}/meta-data/placement/availability-zone",
                                     headers={"X-aws-ec2-metadata-token": token})
        return urllib.request.urlopen(ask, timeout=1).read().decode()
    except Exception:
        return "not on EC2"


SERVER = f"{gethostname().split('.')[0]} ({zone()})"

STYLE = """
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0C1220;
         color: #E6EBF5; font: 15px/1.5 ui-monospace, Menlo, Consolas, monospace; }
  main { border: 1.5px solid #22C7B8; border-radius: 14px; padding: 28px 32px; max-width: 560px;
         width: calc(100% - 48px); box-sizing: border-box; background: #141E2C; }
  h1 { margin: 0 0 18px; font-size: 26px; font-weight: 600; color: #22C7B8; }
  form { display: flex; gap: 8px; margin: 0 0 22px; }
  input { flex: 1; min-width: 0; padding: 10px 12px; border: 1px solid #5B7290; border-radius: 8px;
          background: #0C1220; color: inherit; font: inherit; }
  button { padding: 10px 16px; border: 0; border-radius: 8px; background: #22C7B8; color: #0C1220;
           font: inherit; font-weight: 600; cursor: pointer; }
  table { width: 100%; border-collapse: collapse; }
  td, th { padding: 7px 0; border-top: 1px solid #2A3A52; text-align: left; font-weight: 400; overflow-wrap: anywhere; }
  th, footer { color: #9AA7BD; font-size: 13px; }
  .problem { padding: 12px 14px; border: 1px solid #FF7FA3; border-radius: 8px; color: #FFB3C9; }
  footer { margin-top: 22px; }
"""


def page(rows, problem):
    if problem:
        middle = f'<p class="problem">{html.escape(problem)}</p>'
    elif rows:
        cells = "".join(f"<tr><td>{n}</td><td>{html.escape(item)}</td><td>{when:%H:%M:%S}</td></tr>"
                        for n, item, when in rows)
        middle = f"<table><tr><th>order</th><th>item</th><th>time (UTC)</th></tr>{cells}</table>"
    else:
        middle = "<p>No orders yet.</p>"
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The shop</title><style>{STYLE}</style></head>
<body><main>
  <h1>The shop</h1>
  <form method="post" action="/order">
    <input name="item" maxlength="50" required aria-label="What would you like?" placeholder="What would you like?">
    <button>Order</button>
  </form>
  {middle}
  <footer>served by {html.escape(SERVER)}</footer>
</main></body></html>"""


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, body, kind="text/html"):
        data = body.encode()
        self.send_response(status)
        self.send_header("Content-Type", f"{kind}; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        rows, problem = [], None
        try:
            rows = query("SELECT id, item, ordered_at FROM orders ORDER BY id DESC LIMIT 10")
        except Problem as p:
            problem = str(p)
        status = 503 if problem else 200
        if "curl" in self.headers.get("User-Agent", ""):
            lines = [problem] if problem else [f"{n} {item}" for n, item, _ in rows] or ["No orders yet."]
            self.reply(status, "\n".join(lines) + f"\nserved by {SERVER}\n", "text/plain")
        else:
            self.reply(status, page(rows, problem))

    def do_POST(self):
        length = min(int(self.headers.get("Content-Length") or 0), 1000)
        form = urllib.parse.parse_qs(self.rfile.read(length).decode("utf-8", "replace"))
        item = form.get("item", [""])[0].strip()[:50]
        try:
            if item:
                query("INSERT INTO orders (item) VALUES (%s)", (item,))
        except Problem as p:
            return self.reply(503, page([], str(p)))
        self.send_response(303)  # go back to the list, so a refresh doesn't order twice
        self.send_header("Location", "/")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, fmt, *args):
        print(f"{self.client_address[0]} {self.command} {self.path}", flush=True)


if __name__ == "__main__":
    print("shop-server listening on port 80", flush=True)
    ThreadingHTTPServer(("0.0.0.0", 80), Handler).serve_forever()
