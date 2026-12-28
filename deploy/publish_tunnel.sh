#!/usr/bin/env bash
# Keeps the stable Worker front door pointed at the live quick-tunnel URL and self-heals the tunnel.
# Reads REG_SECRET / WORKER_URL from ~/.config/kollama/publish.env
. "$HOME/.config/kollama/publish.env"
LOG=/tmp/cookollama_cloudflared.log
last=""; since=0; fails=0
while true; do
  url=$(grep -oE "https://[a-z0-9-]+\.trycloudflare\.com" "$LOG" 2>/dev/null | tail -1)
  now=$(date +%s)
  if [[ -n "$url" ]]; then
    if [[ "$url" != "$last" || $((now - since)) -gt 300 ]]; then
      if curl -fsS -m 15 -X POST -H "Authorization: Bearer $REG_SECRET" "$WORKER_URL/__register" -d "{\"url\":\"$url\"}" >/dev/null; then
        last="$url"; since=$now; echo "$(date '+%F %T') registered $url"
      fi
    fi
    # health: local app up but tunnel not serving -> restart tunnel
    if curl -s -m 5 -o /dev/null http://127.0.0.1:7861/; then
      code=$(curl -s -m 15 -o /dev/null -w '%{http_code}' "$url/")
      if [[ "$code" =~ ^(000|502|530|1033|404)$ ]]; then fails=$((fails+1)); else fails=0; fi
      if (( fails >= 3 )); then echo "$(date '+%F %T') tunnel unhealthy ($code); restarting"; systemctl --user restart cookollama-tunnel.service; fails=0; fi
    fi
  fi
  sleep 20
done
