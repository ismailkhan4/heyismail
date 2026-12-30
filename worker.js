// Only the first page and the video come through here. heyismail.com goes to www; Safari asks for it in pieces, and plain static files can't be sent that way.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.hostname === 'heyismail.com') { url.hostname = 'www.heyismail.com'; return Response.redirect(url, 301); }
    if (!url.pathname.startsWith('/video/')) return env.ASSETS.fetch(req);
    const res = await env.ASSETS.fetch(new Request(req.url, { method: req.method })), range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
    const h = new Headers(res.headers); h.set('Accept-Ranges', 'bytes');
    if (res.status !== 200 || req.method !== 'GET' || !range || (!range[1] && !range[2])) return new Response(res.body, { status: res.status, headers: h });
    const all = await res.arrayBuffer(), n = all.byteLength, from = range[1] ? +range[1] : Math.max(0, n - +range[2]), to = range[1] && range[2] ? Math.min(+range[2], n - 1) : n - 1;
    if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
    h.set('Content-Range', `bytes ${from}-${to}/${n}`); h.set('Content-Length', String(to - from + 1));
    return new Response(all.slice(from, to + 1), { status: 206, headers: h });
  },
};
