#!/bin/sh
set -eu
docker run --rm --network=none --read-only \
  --tmpfs /tmp:rw,noexec,nosuid \
  -e PYTHONDONTWRITEBYTECODE=1 \
  ja-rendercv-sandbox python3 -c '
from app.guards import CompileRejected, compile_resume
import socket
try:
    compile_resume("#read(\"/etc/passwd\")", "us", lambda s, p: None)
    print("INJECT_FAIL")
except CompileRejected as exc:
    print("INJECT", exc.status, exc.code)
try:
    socket.getaddrinfo("example.com", 443)
    print("NET_OPEN")
except OSError:
    print("NET_CLOSED")
'
