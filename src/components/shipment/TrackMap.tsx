"use client";

import { MapPin, Minus, Plus, Ship, Warehouse } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MAP_H, MAP_W } from "@/lib/shipment/geo";
import type { MapData } from "@/lib/shipment/view";

export interface CountryLabel {
  x: number;
  y: number;
  rank: number;
  name: string;
}

/** Width : height of the map frame: wide on a computer, taller on a phone. */
const WIDE = 2;
const NARROW = 1.35;
const ZOOMS = [1, 1.8, 3.2, 5.5];

/**
 * The route, the ports and the ship's estimated position on a world map drawn
 * by the website itself (public/images/maps/world.svg): no outside map service.
 */
export function TrackMap({ data, labels, text }: { data: MapData; labels: CountryLabel[]; text: { zoomIn: string; zoomOut: string; ship: string } }) {
  const [zoom, setZoom] = useState(0);
  // Text and markers grow on narrow screens, so they stay readable on a phone.
  const frame = useRef<HTMLDivElement>(null);
  const [grow, setGrow] = useState(1);
  const [ratio, setRatio] = useState(WIDE);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const update = () => {
      setGrow(Math.min(1.9, Math.max(1, 640 / el.clientWidth)));
      setRatio(el.clientWidth < 520 ? NARROW : WIDE);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The whole route, with a margin, in the frame's proportions.
  const points = [...data.route, data.from.at, data.to.at];
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  // Room around the route for the port names written above the markers.
  let w = Math.max(Math.max(...xs) - Math.min(...xs), 80) * 1.5;
  let h = Math.max(Math.max(...ys) - Math.min(...ys), 40) * 1.6;
  if (w / h < ratio) w = h * ratio;
  else h = w / ratio;
  w = Math.min(w, MAP_W * 1.1);
  h = w / ratio;
  const center = data.ship ?? [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const routeCenter: [number, number] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const scale = ZOOMS[zoom]!;
  // Zoomed in: centred on the ship. Whole route: centred on the route.
  const focus = zoom ? center : routeCenter;
  const vw = w / scale;
  const vh = h / scale;
  const vx = focus[0] - vw / 2;
  const vy = Math.max(-vh * 0.1, Math.min(MAP_H - vh * 0.9, focus[1] - vh / 2));

  const u = (vw / 100) * grow; // 1% of the frame's width (more on a phone), in map units
  const maxRank = (vw > 500 ? 2 : vw > 250 ? 3 : vw > 120 ? 4 : 5) - (grow > 1.4 ? 1 : 0);
  // A port name near an edge of the frame is written inward, not cut off.
  const side = (x: number) => ((x - vx) / vw < 0.25 ? "start" : (x - vx) / vw > 0.75 ? "end" : "middle");
  // Country names are left out where they would sit under a port's marker or name.
  const taken = [data.from, data.to].flatMap(({ at, name }) => {
    const r = u * 1.9;
    const width = name.length * u * 1.9 * 0.6;
    const start = side(at[0]) === "start" ? at[0] - r : side(at[0]) === "end" ? at[0] + r - width : at[0] - width / 2;
    return [box(at[0] - r, at[1] - r, r * 2, r * 2), box(start, at[1] - r * 1.6 - u * 1.9, width, u * 2.4)];
  });
  // Bigger countries (lower rank) first; a name that would overlap one already written is left out.
  const shown: CountryLabel[] = [];
  for (const l of [...labels].sort((a, b) => a.rank - b.rank)) {
    if (l.rank > maxRank || l.x < vx || l.x > vx + vw || l.y < vy || l.y > vy + vh) continue;
    const width = l.name.length * u * 1.55 * 0.72;
    const label = box(l.x - width / 2, l.y - u * 1.55, width, u * 1.9);
    if (taken.some((t) => overlap(t, label))) continue;
    taken.push(label);
    shown.push(l);
  }
  const line = data.route.map((p) => p.join(",")).join(" ");
  const done = data.ship ? sailedPart(data.route, data.ship) : null;

  return (
    <div ref={frame} className="relative overflow-hidden rounded-b-sm bg-[#cfe2ee]">
      <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} className="block w-full" style={{ aspectRatio: ratio }} role="img" aria-label={`${data.from.name} → ${data.to.name}`}>
        <rect x={vx - vw} y={vy - vh} width={vw * 3} height={vh * 3} fill="#cfe2ee" />
        {[-1, 0, 1].map((k) => (
          <image key={k} href="/images/maps/world.svg" x={k * MAP_W} y={0} width={MAP_W} height={MAP_H} />
        ))}
        {shown.map((l) => (
          <text key={`${l.x},${l.y}`} x={l.x} y={l.y} textAnchor="middle" fontSize={u * 1.55} fill="#8a8170" letterSpacing={u * 0.12} style={{ fontFamily: "inherit" }}>
            {l.name}
          </text>
        ))}

        <polyline points={line} fill="none" stroke="#1f4f85" strokeOpacity={0.35} strokeWidth={2.5} strokeDasharray="7 6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {done && <polyline points={done.map((p) => p.join(",")).join(" ")} fill="none" stroke="#16a34a" strokeWidth={3} strokeDasharray="7 6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}

        <Marker at={data.from.at} u={u} label={data.from.name} tone="#1f4f85" side={side(data.from.at[0])}>
          <Warehouse color="#fff" strokeWidth={2.2} />
        </Marker>
        <Marker at={data.to.at} u={u} label={data.to.name} tone="#dc2626" side={side(data.to.at[0])}>
          <MapPin color="#fff" strokeWidth={2.2} />
        </Marker>
        {data.ship && (
          <g>
            <circle cx={data.ship[0]} cy={data.ship[1]} r={u * 3.2} fill="#16a34a" opacity={0.18}>
              <animate attributeName="r" values={`${u * 2.2};${u * 4.2};${u * 2.2}`} dur="2.4s" repeatCount="indefinite" />
            </circle>
            <circle cx={data.ship[0]} cy={data.ship[1]} r={u * 2.1} fill="#fff" stroke="#16a34a" strokeWidth={u * 0.35} />
            <Ship x={data.ship[0] - u * 1.3} y={data.ship[1] - u * 1.3} width={u * 2.6} height={u * 2.6} color="#15803d" strokeWidth={2.2} aria-label={text.ship} />
          </g>
        )}
      </svg>

      <div className="absolute bottom-3 start-3 flex flex-col overflow-hidden rounded-xs border border-black/10 bg-white shadow-sm print:hidden">
        <button type="button" onClick={() => setZoom((z) => Math.min(ZOOMS.length - 1, z + 1))} disabled={zoom === ZOOMS.length - 1} aria-label={text.zoomIn} className="flex size-9 items-center justify-center hover:bg-porcelain-100 disabled:opacity-40">
          <Plus aria-hidden="true" className="size-4" />
        </button>
        <button type="button" onClick={() => setZoom((z) => Math.max(0, z - 1))} disabled={zoom === 0} aria-label={text.zoomOut} className="flex size-9 items-center justify-center border-t border-black/10 hover:bg-porcelain-100 disabled:opacity-40">
          <Minus aria-hidden="true" className="size-4" />
        </button>
      </div>
      <p className="absolute bottom-0 end-0 bg-white/70 px-2 py-0.5 text-[10px] text-steel-500">Natural Earth</p>
    </div>
  );
}

function Marker({ at, u, label, tone, side, children }: { at: [number, number]; u: number; label: string; tone: string; side: "start" | "middle" | "end"; children: React.ReactElement }) {
  const r = u * 1.9;
  const x = side === "start" ? at[0] - r : side === "end" ? at[0] + r : at[0];
  return (
    <g>
      <circle cx={at[0]} cy={at[1]} r={r} fill={tone} stroke="#fff" strokeWidth={u * 0.35} />
      <svg x={at[0] - r * 0.6} y={at[1] - r * 0.6} width={r * 1.2} height={r * 1.2} viewBox="0 0 24 24" overflow="visible">
        <g transform="scale(1)">{children}</g>
      </svg>
      <text x={x} y={at[1] - r * 1.6} textAnchor={side} direction="ltr" fontSize={u * 1.9} fontWeight={600} fill="#0f172a" stroke="#fff" strokeWidth={u * 0.5} paintOrder="stroke" style={{ fontFamily: "inherit" }}>
        {label}
      </text>
    </g>
  );
}

type Box = { x: number; y: number; w: number; h: number };
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The part of the route already sailed: up to the ship's position. */
function sailedPart(route: [number, number][], ship: [number, number]): [number, number][] {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 1; i < route.length; i++) {
    const d = distanceToSegment(ship, route[i - 1]!, route[i]!);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  return [...route.slice(0, best), ship];
}

function distanceToSegment(p: [number, number], a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = dx || dy ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}
