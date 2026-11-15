#!/bin/sh
set -eu

case "${COVE_EGRESS_ENABLED:-false}" in
  1|true|TRUE|yes|YES)
    ;;
  *)
    exec "$@"
    ;;
esac

: "${COVE_EGRESS_HOST:?COVE_EGRESS_HOST is required when shared egress is enabled}"
: "${COVE_EGRESS_PORT:?COVE_EGRESS_PORT is required when shared egress is enabled}"
: "${COVE_EGRESS_PASSWORD:?COVE_EGRESS_PASSWORD is required when shared egress is enabled}"

case "$COVE_EGRESS_PORT" in
  *[!0-9]*|'')
    echo "COVE_EGRESS_PORT must be an integer between 1 and 65535" >&2
    exit 64
    ;;
esac

if [ "$COVE_EGRESS_PORT" -lt 1 ] || [ "$COVE_EGRESS_PORT" -gt 65535 ]; then
  echo "COVE_EGRESS_PORT must be an integer between 1 and 65535" >&2
  exit 64
fi

umask 077
ss_config="$(mktemp /tmp/cove-egress-ss.XXXXXX)"
proxychains_config="$(mktemp /tmp/cove-egress-proxychains.XXXXXX)"
ss_pid=""

cleanup() {
  rm -f "$ss_config" "$proxychains_config"
  if [ -n "$ss_pid" ]; then
    kill "$ss_pid" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM HUP

node >"$ss_config" <<'NODE'
const config = {
  server: process.env.COVE_EGRESS_HOST,
  server_port: Number(process.env.COVE_EGRESS_PORT),
  local_address: "127.0.0.1",
  local_port: 1080,
  password: process.env.COVE_EGRESS_PASSWORD,
  method: process.env.COVE_EGRESS_METHOD || "chacha20-ietf-poly1305",
  mode: "tcp_only",
  timeout: 60,
};
process.stdout.write(JSON.stringify(config));
NODE

cat >"$proxychains_config" <<'EOF'
strict_chain
quiet_mode
proxy_dns
remote_dns_subnet 224
tcp_read_time_out 15000
tcp_connect_time_out 8000
localnet 127.0.0.0/255.0.0.0

[ProxyList]
socks5 127.0.0.1 1080
EOF

ss-local -c "$ss_config" &
ss_pid=$!

ready=false
attempt=0
while [ "$attempt" -lt 30 ]; do
  if ! kill -0 "$ss_pid" 2>/dev/null; then
    echo "Shared egress client stopped during startup" >&2
    exit 70
  fi
  if node -e 'const net=require("node:net");const s=net.connect(1080,"127.0.0.1",()=>{s.end();process.exit(0)});s.setTimeout(200,()=>process.exit(1));s.on("error",()=>process.exit(1))' >/dev/null 2>&1; then
    ready=true
    break
  fi
  attempt=$((attempt + 1))
  sleep 0.1
done

if [ "$ready" != true ]; then
  echo "Shared egress client did not become ready" >&2
  exit 70
fi

# ss-local has loaded the secret; do not leave it on disk for the app lifetime.
rm -f "$ss_config"
ss_config=""

echo "Shared egress is enabled" >&2
exec proxychains4 -q -f "$proxychains_config" "$@"
