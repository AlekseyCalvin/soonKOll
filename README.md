# soonKOll – always-on KOllama deployment

- `worker/worker.js` – Cloudflare Worker (`kollama.soonkoll.workers.dev`): stable front door that proxies to the current quick-tunnel URL; shows a retrying "restarting" page when the origin is down.
- `deploy/publish_tunnel.sh` – registers the live `trycloudflare.com` URL with the Worker, and restarts the tunnel if it stops serving.
- `deploy/*.service` – systemd **user** units (start at boot via `loginctl enable-linger`, `Restart=always`).
- `docs/` – GitHub Pages landing page that redirects to the Worker (Pages is static-only; it cannot run inference).

Secrets live in `~/.config/kollama/publish.env` (never committed).
