import { useEffect, useRef, useState } from 'react';
import { geoOrthographic, geoNaturalEarth1, geoMercator, geoPath, geoGraticule10, geoDistance, GeoProjection } from 'd3-geo';
import { loadGeo, pickAt, centerOf, GeoData } from '../lib/geo';
import { BY_ID, CONT, ContinentId } from '../lib/countries';

export type Mark = 'good' | 'bad' | 'target' | 'hint';
interface Props {
  mode: 'globe' | 'flat';
  region?: ContinentId | null;
  colorOf?: (id: string) => string | null | undefined;
  selected?: string | null;
  marks?: Record<string, Mark>;
  focus?: string | null;
  focusKey?: number;
  onPick?: (id: string | null) => void;
  hover?: boolean;
  /** всплывающая подсказка с флагом и названием при наведении (в тестах выключена) */
  tooltip?: boolean;
  autoRotate?: boolean;
  restrictTo?: Set<string> | null;
  controls?: boolean;
  labels?: boolean;
  className?: string;
  /** сместить центр вида вверх (доля высоты), например когда снизу открыта панель */
  shiftY?: number;
}

const PAL = {
  dark: { oceanIn: '#0b2b4f', oceanOut: '#030a18', flatOcean: '#071630', land: '#2a4b78', land2: '#2f5383', border: 'rgba(150,190,240,.28)', grat: 'rgba(120,170,230,.07)', dim: '#121f35', hover: '#38d6f5', sel: '#8b5cf6', good: '#34d399', bad: '#f87171', target: '#fbbf24', hint: 'rgba(56,214,245,.35)', glow: 'rgba(56,214,245,', label: '#ffffff', dotStroke: 'rgba(255,255,255,.85)' },
  light: { oceanIn: '#cfe6fb', oceanOut: '#a9cdee', flatOcean: '#d6e9fa', land: '#f4f7fb', land2: '#e9eff7', border: 'rgba(60,90,140,.35)', grat: 'rgba(60,90,140,.08)', dim: '#e2e8f0', hover: '#0891b2', sel: '#7c3aed', good: '#059669', bad: '#dc2626', target: '#d97706', hint: 'rgba(8,145,178,.3)', glow: 'rgba(8,145,178,', label: '#0f172a', dotStroke: 'rgba(15,23,42,.7)' },
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function GeoMap(props: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const P = useRef(props); P.current = props;
  const st = useRef({
    data: null as GeoData | null, w: 0, h: 0, dpr: 1,
    rot: [-20, -25] as [number, number], k: 1, s: 1, T: [0, 0] as [number, number], baseS: 1, baseT: [0, 0] as [number, number],
    hover: null as string | null, raf: 0, scheduled: false, lastInteract: 0, anim: null as null | { t0: number; dur: number; from: number[]; to: number[] },
    pointers: new Map<number, { x: number; y: number }>(), down: null as null | { x: number; y: number; moved: boolean }, pinch: 0, fitKey: '',
  });
  const [ready, setReady] = useState(false);
  const [tip, setTip] = useState<{ x: number; y: number; id: string } | null>(null);

  const projection = (): GeoProjection => {
    const s = st.current; const { mode, region } = P.current;
    if (mode === 'globe') {
      const R = Math.min(s.w, s.h) * 0.43;
      return geoOrthographic().rotate([s.rot[0], s.rot[1], 0]).scale(R * s.k).translate([s.w / 2, s.h / 2 - (P.current.shiftY || 0) * s.h]).clipAngle(90).precision(0.6);
    }
    const p = region ? geoMercator().rotate([-CONT[region].rotate, 0]) : geoNaturalEarth1();
    return p.scale(s.s).translate(s.T).precision(0.6);
  };
  const fitFlat = () => {
    const s = st.current; const { region } = P.current;
    const pad = Math.min(s.w, s.h) * 0.06;
    let p: GeoProjection;
    if (region) {
      const [[w, so], [e, n]] = CONT[region].bbox; const pts: [number, number][] = [];
      for (let i = 0; i <= 6; i++) { const lon = w + ((e - w) * i) / 6; pts.push([lon, so], [lon, n]); }
      p = geoMercator().rotate([-CONT[region].rotate, 0]).fitExtent([[pad, pad], [s.w - pad, s.h - pad]], { type: 'MultiPoint', coordinates: pts });
    } else p = geoNaturalEarth1().fitExtent([[pad, pad], [s.w - pad, s.h - pad]], { type: 'Sphere' });
    s.s = s.baseS = p.scale(); s.T = [...p.translate()] as [number, number]; s.baseT = [...s.T] as [number, number];
  };

  const draw = () => {
    const s = st.current; const c = cv.current; if (!c || !s.data || !s.w) return;
    const ctx = c.getContext('2d')!; const pr = P.current;
    const pal = PAL[(document.documentElement.dataset.theme as 'dark' | 'light') || 'dark'];
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    ctx.clearRect(0, 0, s.w, s.h);
    const proj = projection(); const path = geoPath(proj, ctx);
    const globe = pr.mode === 'globe';
    const R = proj.scale(); const [cx, cy] = proj.translate();
    if (globe) {
      const g = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.25);
      g.addColorStop(0, pal.glow + '.35)'); g.addColorStop(0.35, pal.glow + '.10)'); g.addColorStop(1, pal.glow + '0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2); ctx.fill();
      const o = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      o.addColorStop(0, pal.oceanIn); o.addColorStop(1, pal.oceanOut);
      ctx.fillStyle = o; ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
    } else {
      ctx.fillStyle = pal.flatOcean;
      if (pr.region) ctx.fillRect(0, 0, s.w, s.h); else { ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill(); }
    }
    ctx.beginPath(); path(geoGraticule10()); ctx.strokeStyle = pal.grat; ctx.lineWidth = 1; ctx.stroke();

    const fillFor = (id: string | null) => {
      if (!id) return pal.dim;
      const m = pr.marks?.[id];
      if (m) return pal[m];
      if (pr.selected === id) return pal.sel;
      if (s.hover === id && pr.hover !== false) return pal.hover;
      if (pr.restrictTo && !pr.restrictTo.has(id)) return pal.dim;
      const cc = pr.colorOf?.(id); if (cc) return cc;
      return BY_ID[id] && BY_ID[id].iso2.charCodeAt(0) % 2 ? pal.land : pal.land2;
    };
    ctx.lineJoin = 'round';
    for (const g of s.data.list) {
      ctx.beginPath(); path(g.f);
      ctx.fillStyle = fillFor(g.id); ctx.fill();
    }
    ctx.beginPath(); for (const g of s.data.list) path(g.f);
    ctx.strokeStyle = pal.border; ctx.lineWidth = 0.6; ctx.stroke();
    // выделенные контуры поверх
    for (const id of [pr.selected, s.hover, ...Object.keys(pr.marks || {})]) {
      const g = id && s.data.byId[id]; if (!g) continue;
      ctx.beginPath(); path(g.f); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.3; ctx.stroke();
    }
    if (globe) { // объём: свет сверху-слева, тень справа-снизу
      const sh = ctx.createRadialGradient(cx - R * 0.45, cy - R * 0.5, R * 0.05, cx, cy, R * 1.02);
      sh.addColorStop(0, 'rgba(255,255,255,.10)'); sh.addColorStop(0.55, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.38)');
      ctx.fillStyle = sh; ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
    }
    // точки для микрогосударств
    const center = proj.invert!([cx, cy]);
    for (const d of s.data.dots) {
      if (pr.restrictTo && !pr.restrictTo.has(d.id) && !pr.marks?.[d.id]) continue;
      if (globe && center && geoDistance(d.lnglat, center) > Math.PI / 2 - 0.02) continue;
      const p = proj(d.lnglat); if (!p) continue;
      const active = pr.selected === d.id || s.hover === d.id || pr.marks?.[d.id];
      ctx.beginPath(); ctx.arc(p[0], p[1], active ? 6 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = fillFor(d.id) === pal.land || fillFor(d.id) === pal.land2 ? pal.hover + '' : fillFor(d.id);
      ctx.globalAlpha = active ? 1 : 0.75; ctx.fill(); ctx.globalAlpha = 1;
      ctx.lineWidth = 1.2; ctx.strokeStyle = pal.dotStroke; ctx.stroke();
    }
    // подпись выбранной страны
    const lab = pr.labels !== false ? pr.selected : null;
    if (lab && BY_ID[lab]) {
      const ll = centerOf(s.data, lab);
      if (!globe || !center || geoDistance(ll, center) < Math.PI / 2 - 0.1) {
        const p = proj(ll);
        if (p) {
          ctx.font = '600 13px Inter, sans-serif'; ctx.textAlign = 'center';
          const t = BY_ID[lab].name; const tw = ctx.measureText(t).width;
          ctx.fillStyle = 'rgba(7,11,22,.78)'; roundRect(ctx, p[0] - tw / 2 - 8, p[1] - 30, tw + 16, 22, 8); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillText(t, p[0], p[1] - 15);
        }
      }
    }
  };

  const loop = (t: number) => {
    const s = st.current; s.scheduled = false;
    let again = false;
    if (s.anim) {
      const a = s.anim; const q = Math.min(1, (t - a.t0) / a.dur); const e = ease(q);
      const v = a.from.map((f, i) => f + (a.to[i] - f) * e);
      if (P.current.mode === 'globe') { s.rot = [v[0], v[1]]; s.k = v[2]; } else { s.s = Math.exp(v[0]); s.T = [v[1], v[2]]; }
      if (q >= 1) s.anim = null; else again = true;
    } else if (P.current.mode === 'globe' && P.current.autoRotate && !s.down && Date.now() - s.lastInteract > 4000 && !P.current.selected) {
      s.rot = [s.rot[0] + 0.06, s.rot[1]]; again = true;
    }
    draw();
    if (again) request();
  };
  const request = () => { const s = st.current; if (!s.scheduled) { s.scheduled = true; s.raf = requestAnimationFrame(loop); } };

  const focusTo = (id: string, dur = 1100) => {
    const s = st.current; if (!s.data || !s.w) return;
    const [lon, lat] = centerOf(s.data, id);
    const g = s.data.byId[id];
    let span = 4;
    if (g) { const [[w, so], [e, n]] = g.bounds; span = Math.max(((e - w + 360) % 360) || 1, (n - so) * 1.3); }
    if (P.current.mode === 'globe') {
      const k = Math.max(1, Math.min(8, 48 / (span + 10)));
      let from0 = s.rot[0]; const to0 = -lon; while (from0 - to0 > 180) from0 -= 360; while (to0 - from0 > 180) from0 += 360;
      s.anim = { t0: performance.now(), dur, from: [from0, s.rot[1], s.k], to: [to0, Math.max(-70, Math.min(70, -lat)), k] };
    } else {
      const proj = projection(); const p = proj([lon, lat]); if (!p) return;
      const f = Math.max(0.6, Math.min(12, Math.min(s.w, s.h) / 2.6 / Math.max(span * (s.s / 57.3), 8)));
      const s2 = Math.max(s.baseS * 0.8, Math.min(s.baseS * 30, s.s * f));
      const u = [(p[0] - s.T[0]) / s.s, (p[1] - s.T[1]) / s.s];
      const T2 = [s.w / 2 - s2 * u[0], s.h / 2 - (P.current.shiftY || 0) * s.h - s2 * u[1]];
      s.anim = { t0: performance.now(), dur, from: [Math.log(s.s), s.T[0], s.T[1]], to: [Math.log(s2), T2[0], T2[1]] };
    }
    request();
  };

  const pick = (x: number, y: number): string | null => {
    const s = st.current; if (!s.data) return null;
    const proj = projection(); const pr = P.current;
    const ok = (id: string | null) => (id && (!pr.restrictTo || pr.restrictTo.has(id)) ? id : null);
    const [cx, cy] = proj.translate(); const center = proj.invert!([cx, cy]);
    let best: string | null = null, bd = 11;
    for (const d of s.data.dots) {
      if (pr.mode === 'globe' && center && geoDistance(d.lnglat, center) > Math.PI / 2) continue;
      const p = proj(d.lnglat); if (!p) continue;
      const dist = Math.hypot(p[0] - x, p[1] - y); if (dist < bd && ok(d.id)) { bd = dist; best = d.id; }
    }
    if (best) return best;
    if (pr.mode === 'globe' && Math.hypot(x - cx, y - cy) > proj.scale()) return null;
    const ll = proj.invert!([x, y]); if (!ll || Number.isNaN(ll[0])) return null;
    return ok(pickAt(s.data, ll as [number, number]));
  };

  const zoomBy = (f: number, x?: number, y?: number) => {
    const s = st.current; s.anim = null; s.lastInteract = Date.now();
    if (P.current.mode === 'globe') s.k = Math.max(0.7, Math.min(12, s.k * f));
    else {
      const ns = Math.max(s.baseS * 0.8, Math.min(s.baseS * 40, s.s * f)); const r = ns / s.s;
      const px = x ?? s.w / 2, py = y ?? s.h / 2;
      s.T = [px - (px - s.T[0]) * r, py - (py - s.T[1]) * r]; s.s = ns;
    }
    request();
  };
  const reset = () => {
    const s = st.current; s.lastInteract = Date.now();
    if (P.current.mode === 'globe') s.anim = { t0: performance.now(), dur: 800, from: [s.rot[0], s.rot[1], s.k], to: [s.rot[0], -20, 1] };
    else { s.anim = { t0: performance.now(), dur: 700, from: [Math.log(s.s), s.T[0], s.T[1]], to: [Math.log(s.baseS), s.baseT[0], s.baseT[1]] }; }
    request();
  };

  // размер холста
  useEffect(() => {
    const el = wrap.current!; const s = st.current;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height || (r.width === s.w && r.height === s.h)) return;
      s.w = r.width; s.h = r.height; s.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const c = cv.current!; c.width = Math.round(s.w * s.dpr); c.height = Math.round(s.h * s.dpr);
      fitFlat(); if (s.data && P.current.focus) focusTo(P.current.focus, 10); draw(); request();
    });
    ro.observe(el);
    let alive = true;
    loadGeo().then((d) => { if (!alive) return; s.data = d; setReady(true); if (P.current.focus) focusTo(P.current.focus, 10); draw(); request(); });
    const mo = new MutationObserver(() => request()); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { alive = false; ro.disconnect(); mo.disconnect(); cancelAnimationFrame(s.raf); s.scheduled = false; };
  }, []);
  // смена режима / региона
  useEffect(() => {
    const s = st.current; s.anim = null; fitFlat();
    if (props.mode === 'globe' && props.region) { const c = CONT[props.region]; const [[w, so], [e, n]] = c.bbox; s.rot = [-(w + e) / 2, -(so + n) / 2]; s.k = 1.5; }
    if (props.focus && s.data) focusTo(props.focus, 600); else request();
  }, [props.mode, props.region]);
  useEffect(() => { if (props.focus && st.current.data) focusTo(props.focus); }, [props.focus, props.focusKey]);
  useEffect(() => { draw(); request(); }, [props.shiftY, props.selected, props.marks, props.colorOf, props.restrictTo, props.autoRotate]);

  // ввод
  useEffect(() => {
    const c = cv.current!; const s = st.current;
    const pos = (e: PointerEvent | WheelEvent) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e: PointerEvent) => {
      c.setPointerCapture(e.pointerId); const p = pos(e); s.pointers.set(e.pointerId, p);
      s.anim = null; s.lastInteract = Date.now();
      if (s.pointers.size === 1) s.down = { ...p, moved: false };
      else if (s.pointers.size === 2) { const [a, b] = [...s.pointers.values()]; s.pinch = Math.hypot(a.x - b.x, a.y - b.y); if (s.down) s.down.moved = true; }
    };
    const move = (e: PointerEvent) => {
      const p = pos(e);
      if (!s.pointers.has(e.pointerId)) { // наведение
        if (e.pointerType === 'mouse' && P.current.hover !== false) {
          const id = pick(p.x, p.y);
          if (id !== s.hover) { s.hover = id; c.style.cursor = id ? 'pointer' : 'grab'; request(); }
          setTip(id ? { x: p.x, y: p.y, id } : null);
        }
        return;
      }
      const prev = s.pointers.get(e.pointerId)!; s.pointers.set(e.pointerId, p); s.lastInteract = Date.now();
      if (s.pointers.size === 2) {
        const [a, b] = [...s.pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (s.pinch) zoomBy(d / s.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); s.pinch = d; return;
      }
      const dx = p.x - prev.x, dy = p.y - prev.y;
      if (s.down && Math.hypot(p.x - s.down.x, p.y - s.down.y) > 5) s.down.moved = true;
      if (!s.down?.moved) return;
      if (P.current.mode === 'globe') {
        const R = Math.min(s.w, s.h) * 0.43 * s.k; const f = 180 / Math.PI / R;
        s.rot = [s.rot[0] + dx * f, Math.max(-85, Math.min(85, s.rot[1] - dy * f))];
      } else s.T = [s.T[0] + dx, s.T[1] + dy];
      c.style.cursor = 'grabbing'; setTip(null); request();
    };
    const up = (e: PointerEvent) => {
      const p = pos(e); const wasClick = s.down && !s.down.moved && s.pointers.size === 1;
      s.pointers.delete(e.pointerId); if (s.pointers.size < 2) s.pinch = 0;
      if (s.pointers.size === 0) { if (wasClick) P.current.onPick?.(pick(p.x, p.y)); s.down = null; c.style.cursor = 'grab'; }
    };
    const leave = () => { if (s.hover) { s.hover = null; request(); } setTip(null); };
    const wheel = (e: WheelEvent) => { e.preventDefault(); const p = pos(e); zoomBy(Math.exp(-e.deltaY * 0.0016), p.x, p.y); };
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('pointerleave', leave); c.addEventListener('wheel', wheel, { passive: false });
    return () => { c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up); c.removeEventListener('pointerleave', leave); c.removeEventListener('wheel', wheel); };
  }, []);

  return (
    <div ref={wrap} className={`${props.className?.includes('absolute') ? '' : 'relative'} select-none overflow-hidden ${props.className || ''}`}>
      <canvas ref={cv} className="absolute inset-0 h-full w-full touch-none" style={{ cursor: 'grab' }} />
      {!ready && <div className="absolute inset-0 grid place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-2 border-cyan/30 border-t-cyan" /></div>}
      {tip && props.hover !== false && props.tooltip !== false && BY_ID[tip.id] && (
        <div className="pointer-events-none absolute z-10 flex items-center gap-2 rounded-lg border border-line/70 bg-panel/95 px-2.5 py-1.5 text-xs font-semibold shadow-card backdrop-blur" style={{ left: tip.x + 14, top: tip.y + 14 }}>
          <img src={`flags/${BY_ID[tip.id].iso2}.svg`} className="h-3.5 w-5 rounded-[3px] object-cover" alt="" />{BY_ID[tip.id].name}
        </div>
      )}
      {props.controls !== false && (
        <div className="absolute bottom-3 right-3 z-10 flex flex-col overflow-hidden rounded-xl border border-line/70 bg-panel/80 backdrop-blur">
          <button className="grid h-9 w-9 place-items-center text-lg text-ink hover:bg-panel2" onClick={() => zoomBy(1.5)} aria-label="Приблизить">+</button>
          <button className="grid h-9 w-9 place-items-center border-y border-line/70 text-lg text-ink hover:bg-panel2" onClick={() => zoomBy(1 / 1.5)} aria-label="Отдалить">−</button>
          <button className="grid h-9 w-9 place-items-center text-xs text-mute hover:bg-panel2 hover:text-ink" onClick={reset} aria-label="Сбросить вид">⟲</button>
        </div>
      )}
    </div>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
