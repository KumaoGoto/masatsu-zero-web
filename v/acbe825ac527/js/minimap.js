const MM = 1e-3;
const SOUTH = 600;
const FLOOR = { oak: '#ecd6b0', hall: '#e6d0a8', tile: '#e3e7ea', doma: '#d6cfc4', tatami: '#dedbab' };
const C = {
  floor: '#eadcc2', lawn: 'rgba(120, 170, 90, .35)', wall: '#1e2742', furn: 'rgba(30, 39, 66, .34)', furnEdge: 'rgba(30, 39, 66, .5)',
  door: '#ffd23f', doorEdge: '#c99a00', pin: 'rgba(30, 39, 66, .55)', cat: '#c9772f', item: '#ffae2e', itemEdge: '#8a4d00',
  me: '#2f7fd0', meEdge: '#fff', cone: 'rgba(47, 127, 208, .26)', coneEdge: 'rgba(47, 127, 208, .55)',
};
export function createMinimap(canvas) {
  const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  const base = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let L = null, sc = 1, dpr = 1, cw = 0, ch = 0, baked = false;
  function fit() {
    if (!ctx || !L) return false;
    const w = canvas.clientWidth || 80;
    const h = Math.round(w * (L.h + SOUTH) / L.w);
    if (canvas.style.height !== h + 'px') canvas.style.height = h + 'px';
    const d = Math.min(3, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1));
    const W = Math.round(w * d), H = Math.round(h * d);
    if (W === cw && H === ch && d === dpr && baked) return true;
    dpr = d; cw = W; ch = H; canvas.width = W; canvas.height = H;
    sc = W / L.w;
    bake();
    return true;
  }
  function bake() {
    baked = false;
    if (!base || !L) return;
    base.width = cw; base.height = ch;
    const g = base.getContext('2d');
    const R = (x1, y1, x2, y2) => g.fillRect(x1 * sc, y1 * sc, (x2 - x1) * sc, (y2 - y1) * sc);
    g.clearRect(0, 0, cw, ch);
    g.fillStyle = C.lawn; R(0, L.h, L.w, L.h + SOUTH);
    g.fillStyle = C.floor; R(0, 0, L.w, L.h);
    for (const r of (L.rooms || [])) { g.fillStyle = FLOOR[r.floor] || C.floor; R(r.x1, r.y1, r.x2, r.y2); }
    g.fillStyle = C.furn; g.strokeStyle = C.furnEdge; g.lineWidth = Math.max(1, dpr * 0.6);
    for (const r of (L.rects || [])) { R(r.x1, r.y1, r.x2, r.y2); }
    for (const c of (L.circles || [])) { g.beginPath(); g.arc(c.x * sc, c.y * sc, c.r * sc, 0, Math.PI * 2); g.fill(); }
    const t = L.wallT, d = L.door;
    g.fillStyle = C.wall;
    R(0, 0, L.w, t); R(0, 0, t, L.h); R(L.w - t, 0, L.w, L.h);
    R(0, L.h - t, d.x1, L.h); R(d.x2, L.h - t, L.w, L.h);
    for (const r of (L.walls || [])) R(r.x1, r.y1, r.x2, r.y2);
    g.fillStyle = C.door; R(d.x1, L.h - t, d.x2, L.h);
    const mx = (d.x1 + d.x2) / 2 * sc, y0 = (L.h + 60) * sc, y1 = (L.h + SOUTH - 90) * sc, aw = Math.min((d.x2 - d.x1) * 0.28, 420) * sc;
    g.strokeStyle = C.doorEdge; g.lineWidth = Math.max(1.5, dpr * 1.6); g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(mx, y0); g.lineTo(mx, y1); g.moveTo(mx - aw / 2, y1 - aw / 2); g.lineTo(mx, y1); g.lineTo(mx + aw / 2, y1 - aw / 2); g.stroke();
    baked = true;
  }
  function setLayout(lay) { L = lay || null; cw = ch = 0; baked = false; fit(); }
  function draw(bodies, defs, head) {
    if (!fit() || !baked) return;
    const k = sc / MM;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(base, 0, 0);
    let me = -1;
    const n = Math.min(bodies ? bodies.length : 0, defs ? defs.length : 0);
    for (let i = 0; i < n; i++) {
      const b = bodies[i], df = defs[i];
      if (df.kind === 'player') { me = i; continue; }
      const thrown = df.item != null && df.item >= 0;
      const r = Math.max((thrown ? 2.1 : 1.1) * dpr, (df.r || 0.1) * k);
      ctx.fillStyle = thrown ? C.item : df.kind === 'cat' ? C.cat : C.pin;
      ctx.beginPath(); ctx.arc(b.x * k, b.y * k, r, 0, Math.PI * 2); ctx.fill();
      if (thrown) { ctx.strokeStyle = C.itemEdge; ctx.lineWidth = Math.max(1, dpr * 0.7); ctx.stroke(); }
    }
    if (me < 0) return;
    const p = bodies[me], px = p.x * k, py = p.y * k;
    if (head) {
      const a = Math.atan2(head.fz, head.fx), half = Math.min(1.2, Math.max(0.2, head.half)), len = 1.7 * k;
      ctx.fillStyle = C.cone; ctx.strokeStyle = C.coneEdge; ctx.lineWidth = Math.max(1, dpr * 0.7);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, len, a - half, a + half); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    const rr = Math.max(3.2 * dpr, (defs[me].r || 0.2) * k);
    ctx.fillStyle = C.me; ctx.strokeStyle = C.meEdge; ctx.lineWidth = Math.max(1.5, dpr * 1.2);
    ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  return { setLayout, draw };
}
