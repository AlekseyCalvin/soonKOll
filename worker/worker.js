// KOllama stable front door. Proxies to the CURRENT Cloudflare quick-tunnel URL, which the
// home machine registers here whenever the tunnel (re)starts.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/__register" && req.method === "POST") {
      if (req.headers.get("Authorization") !== `Bearer ${env.REG_SECRET}`) return new Response("forbidden", { status: 403 });
      const { url: origin } = await req.json();
      if (!/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(origin || "")) return new Response("bad url", { status: 400 });
      await env.STATE.put("origin", origin);
      await env.STATE.put("registered_at", new Date().toISOString());
      return new Response("ok");
    }
    if (url.pathname === "/__status") {
      return Response.json({ origin: await env.STATE.get("origin"), registered_at: await env.STATE.get("registered_at") });
    }
    const origin = await env.STATE.get("origin");
    if (origin) {
      try {
        const target = new URL(url.pathname + url.search, origin);
        const headers = new Headers(req.headers);
        headers.delete("host");
        const r = await fetch(new Request(target, { method: req.method, headers, body: req.body, redirect: "manual" }));
        if (r.status !== 530 && r.status !== 502 && r.status !== 1033) return r;
      } catch (e) {}
    }
    return new Response(
      `<!doctype html><meta http-equiv="refresh" content="10"><title>KOllama</title>
<body style="font-family:sans-serif;background:#111;color:#ddd;text-align:center;padding-top:20vh">
<h2>KOllama is restarting&hellip;</h2><p>This page retries every 10 seconds.</p></body>`,
      { status: 503, headers: { "content-type": "text/html; charset=utf-8", "retry-after": "10" } });
  },
};
