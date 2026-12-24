#!/bin/bash
# inthelab: set up the hello server on first boot.
# User data runs once, as root, the first time the server starts.
set -e
mkdir -p /opt/hello
curl -fsSL https://inthelab.ie/files/hello-server.py -o /opt/hello/hello-server.py
echo "34e1df5c3e2a43126a4087a86602aa7487aa94f6c5eb89e2ba77d9e352dddcd9  /opt/hello/hello-server.py" | sha256sum --check
curl -fsSL https://inthelab.ie/files/hello.service -o /etc/systemd/system/hello.service
systemctl daemon-reload
systemctl enable --now hello
