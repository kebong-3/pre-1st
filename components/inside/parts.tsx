"use client";

/**
 * 건물 안 장면 공통 부품(SVG, 장면 좌표 400×520).
 * 한 점 원근: 뒤 벽(사각형) + 왼·오른 벽 + 천장 + 바닥. 바닥 무늬는 소실점으로 모인다.
 */
import { createContext, useContext, useId, type ReactNode } from "react";
import { useDayPart } from "@/components/game/useDayPart";
import type { DayPart } from "@/lib/daypart";
import { SCENE_H, SCENE_W } from "@/lib/inside";
import s from "./inside.module.css";

export type Pt = [number, number];
export type Back = { x0: number; y0: number; x1: number; y1: number };

/** 방 모양: 뒤 벽과 소실점 */
export type Geom = { back: Back; vp: Pt };

/** 뒤 벽 아랫변의 x(xb)를 깊이 y에서의 바닥 점으로 옮긴다 */
export function floorPt(g: Geom, xb: number, y: number): Pt {
  const k = (y - g.vp[1]) / (g.back.y1 - g.vp[1]);
  return [g.vp[0] + (xb - g.vp[0]) * k, y];
}

/** 뒤 벽 윗변의 x(xb)를 높이 y에서의 천장 점으로 */
export function ceilPt(g: Geom, xb: number, y: number): Pt {
  const k = (g.vp[1] - y) / (g.vp[1] - g.back.y0);
  return [g.vp[0] + (xb - g.vp[0]) * k, y];
}

/** 소실점에서 p를 지나 x = edge 까지 늘인 점 */
function toEdge(vp: Pt, p: Pt, edge: number): Pt {
  const t = (edge - vp[0]) / (p[0] - vp[0]);
  return [edge, vp[1] + (p[1] - vp[1]) * t];
}

const pts = (a: Pt[]) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
export const poly = pts;

export function roomPolys(g: Geom) {
  const { back: b, vp } = g;
  const tl: Pt = [b.x0, b.y0];
  const tr: Pt = [b.x1, b.y0];
  const bl: Pt = [b.x0, b.y1];
  const br: Pt = [b.x1, b.y1];
  const tlE = toEdge(vp, tl, 0);
  const trE = toEdge(vp, tr, SCENE_W);
  const blE = toEdge(vp, bl, 0);
  const brE = toEdge(vp, br, SCENE_W);
  return {
    ceiling: [tlE, trE, tr, tl] as Pt[],
    left: [tlE, tl, bl, blE] as Pt[],
    right: [tr, trE, brE, br] as Pt[],
    floor: [bl, br, brE, [SCENE_W, SCENE_H], [0, SCENE_H], blE] as Pt[],
    blE,
    brE,
  };
}

export type FloorKind = "wood" | "tile" | "mat" | "carpet" | "grass" | "bus";

type Palette = { ceil: string; wall: string; side: string; floor: string; floor2: string; line: string; base?: string };

const GeomCtx = createContext<Geom>({ back: { x0: 40, y0: 40, x1: 360, y1: 290 }, vp: [200, 170] });
export const useGeom = () => useContext(GeomCtx);

/** 방 껍데기: 천장·벽·바닥(무늬)·걸레받이. children은 가구(바닥 위에 그린다) */
export function Room({ geom, pal, floor, children, wallDeco }: { geom: Geom; pal: Palette; floor: FloorKind; children?: ReactNode; wallDeco?: ReactNode }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (n: string) => `${n}${uid}`;
  const P = roomPolys(geom);
  const { back: b } = geom;
  return (
    <GeomCtx.Provider value={geom}>
      <defs>
        <linearGradient id={id("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.wall} />
          <stop offset="1" stopColor={pal.wall} stopOpacity="0.86" />
        </linearGradient>
        <linearGradient id={id("sideL")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={pal.side} stopOpacity="0.78" />
          <stop offset="1" stopColor={pal.side} />
        </linearGradient>
        <linearGradient id={id("sideR")} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor={pal.side} stopOpacity="0.78" />
          <stop offset="1" stopColor={pal.side} />
        </linearGradient>
        <linearGradient id={id("floor")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.floor2} />
          <stop offset="1" stopColor={pal.floor} />
        </linearGradient>
        <clipPath id={id("fclip")}>
          <polygon points={pts(P.floor)} />
        </clipPath>
      </defs>
      {/* 바탕(벽 색이 화면 끝까지) */}
      <rect width={SCENE_W} height={SCENE_H} fill={pal.side} />
      <polygon points={pts(P.ceiling)} fill={pal.ceil} />
      <polygon points={pts(P.left)} fill={`url(#${id("sideL")})`} />
      <polygon points={pts(P.right)} fill={`url(#${id("sideR")})`} />
      <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} fill={`url(#${id("wall")})`} />
      {/* 천장 몰딩 */}
      <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={5} fill="#000" opacity={0.05} />
      {wallDeco}
      {/* 바닥 */}
      <polygon points={pts(P.floor)} fill={`url(#${id("floor")})`} />
      <g clipPath={`url(#${id("fclip")})`}>
        <FloorPattern geom={geom} kind={floor} pal={pal} />
        {/* 앞쪽이 살짝 밝게 */}
        <polygon points={pts(P.floor)} fill="#fff" opacity={0.06} />
      </g>
      {/* 걸레받이 */}
      <rect x={b.x0} y={b.y1 - 7} width={b.x1 - b.x0} height={7} fill={pal.base ?? pal.line} opacity={0.8} />
      <polygon points={pts([[b.x0, b.y1 - 7], [b.x0, b.y1], P.blE, [P.blE[0], P.blE[1] - 9]])} fill={pal.base ?? pal.line} opacity={0.7} />
      <polygon points={pts([[b.x1, b.y1 - 7], [b.x1, b.y1], P.brE, [P.brE[0], P.brE[1] - 9]])} fill={pal.base ?? pal.line} opacity={0.7} />
      {/* 모서리 그늘 */}
      <line x1={b.x0} y1={b.y0} x2={b.x0} y2={b.y1} stroke="#2B2140" strokeOpacity={0.12} strokeWidth={2} />
      <line x1={b.x1} y1={b.y0} x2={b.x1} y2={b.y1} stroke="#2B2140" strokeOpacity={0.12} strokeWidth={2} />
      {children}
    </GeomCtx.Provider>
  );
}

const DEPTHS = [0, 0.1, 0.23, 0.4, 0.62, 0.9, 1.25];

function FloorPattern({ geom, kind, pal }: { geom: Geom; kind: FloorKind; pal: Palette }) {
  const { back: b } = geom;
  const y = (t: number) => b.y1 + (SCENE_H - b.y1) * t;
  const lanes = Array.from({ length: 15 }, (_, i) => b.x0 - 140 + i * ((b.x1 - b.x0 + 280) / 14));
  if (kind === "mat" || kind === "carpet") {
    const cols = kind === "mat" ? ["#FFC9DE", "#B2F2BB", "#A5D8FF", "#FFE066"] : [pal.floor, pal.floor2];
    const rows = DEPTHS.map(y);
    const quads: ReactNode[] = [];
    for (let r = 0; r < rows.length - 1; r++) {
      for (let c = 0; c < lanes.length - 1; c++) {
        const q: Pt[] = [floorPt(geom, lanes[c], rows[r]), floorPt(geom, lanes[c + 1], rows[r]), floorPt(geom, lanes[c + 1], rows[r + 1]), floorPt(geom, lanes[c], rows[r + 1])];
        quads.push(<polygon key={`${r}-${c}`} points={pts(q)} fill={cols[(r + c) % cols.length]} opacity={kind === "mat" ? 0.9 : 0.5} stroke={kind === "mat" ? "#fff" : "none"} strokeWidth={1.5} strokeOpacity={0.6} />);
      }
    }
    return <g>{quads}</g>;
  }
  if (kind === "grass") {
    return (
      <g>
        {Array.from({ length: 70 }, (_, i) => {
          const t = ((i * 37) % 100) / 100;
          const yy = y(t * t * 1.1);
          const xb = b.x0 - 120 + ((i * 53) % 100) / 100 * (b.x1 - b.x0 + 240);
          const [x] = floorPt(geom, xb, yy);
          const h = 3 + t * 9;
          return <path key={i} d={`M${x} ${yy} l-${h * 0.4} -${h} M${x} ${yy} l${h * 0.4} -${h}`} stroke={pal.line} strokeWidth={1 + t} strokeLinecap="round" opacity={0.55} />;
        })}
      </g>
    );
  }
  const lines: ReactNode[] = [];
  const showLanes = kind !== "bus";
  if (showLanes)
    lanes.forEach((xb, i) => {
      const a = floorPt(geom, xb, b.y1);
      const z = floorPt(geom, xb, SCENE_H + 40);
      lines.push(<line key={`l${i}`} x1={a[0]} y1={a[1]} x2={z[0]} y2={z[1]} stroke={pal.line} strokeWidth={kind === "tile" ? 1.4 : 1.2} opacity={kind === "tile" ? 0.45 : 0.5} />);
    });
  const seams = kind === "tile" || kind === "bus" ? DEPTHS : DEPTHS.slice(1);
  seams.forEach((t, i) => {
    const yy = y(t);
    if (kind === "wood") {
      // 널빤지 이음매: 칸마다 엇갈리게 짧게
      lanes.forEach((xb, j) => {
        if ((i + j) % 2) return;
        const a = floorPt(geom, xb, yy);
        const c = floorPt(geom, lanes[Math.min(j + 1, lanes.length - 1)], yy);
        lines.push(<line key={`s${i}-${j}`} x1={a[0]} y1={yy} x2={c[0]} y2={yy} stroke={pal.line} strokeWidth={1.2} opacity={0.45} />);
      });
    } else {
      lines.push(<line key={`s${i}`} x1={0} y1={yy} x2={SCENE_W} y2={yy} stroke={pal.line} strokeWidth={1.3} opacity={0.4} />);
    }
  });
  return <g>{lines}</g>;
}

/** 바닥 그림자 */
export function Shadow({ cx, cy, rx, ry, o = 0.2 }: { cx: number; cy: number; rx: number; ry: number; o?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#3B2A5A" opacity={o} />;
}

const SKY: Record<DayPart, [string, string]> = {
  day: ["#8FD3FF", "#DDF4FF"],
  evening: ["#FFB38A", "#FFE3B8"],
  night: ["#3B4A8C", "#7B86C7"],
};

/** 창문: 하늘(기기 시계 따라 낮·저녁·밤)·구름·커튼 */
export function Window({ x, y, w, h, curtain, frame = "#FFFFFF", arch = false, children }: { x: number; y: number; w: number; h: number; curtain?: string; frame?: string; arch?: boolean; children?: ReactNode }) {
  const part = useDayPart();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [top, bottom] = SKY[part];
  const r = arch ? w / 2 : 6;
  const clip = arch ? `M${x} ${y + r} A${r} ${r} 0 0 1 ${x + w} ${y + r} L${x + w} ${y + h} L${x} ${y + h} Z` : `M${x} ${y} h${w} v${h} h-${w} Z`;
  return (
    <g>
      <defs>
        <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <clipPath id={`win${uid}`}>
          <path d={clip} />
        </clipPath>
      </defs>
      <path d={clip} fill={`url(#sky${uid})`} />
      <g clipPath={`url(#win${uid})`}>
        {part === "night" ? (
          <g>
            {[0.15, 0.4, 0.7, 0.85, 0.3].map((t, i) => (
              <circle key={i} className={s.twinkle} style={{ animationDelay: `${i * 0.5}s` }} cx={x + w * t} cy={y + h * (0.15 + ((i * 0.23) % 0.5))} r={1.6} fill="#FFF9DB" />
            ))}
            <circle cx={x + w * 0.78} cy={y + h * 0.25} r={7} fill="#FFF3BF" />
            <circle cx={x + w * 0.78 + 3} cy={y + h * 0.25 - 2} r={6} fill={top} />
          </g>
        ) : (
          <circle cx={x + w * 0.8} cy={y + h * 0.22} r={part === "evening" ? 9 : 7} fill={part === "evening" ? "#FF922B" : "#FFE066"} opacity={0.9} />
        )}
        <g className={s.drift} opacity={part === "night" ? 0.35 : 0.95}>
          <Cloud x={x + w * 0.2} y={y + h * 0.35} k={0.8} />
        </g>
        <g className={s.driftSlow} opacity={part === "night" ? 0.3 : 0.85}>
          <Cloud x={x + w * 0.65} y={y + h * 0.55} k={0.6} />
        </g>
        {/* 먼 언덕·나무 */}
        <path d={`M${x - 5} ${y + h} Q${x + w * 0.3} ${y + h * 0.7} ${x + w * 0.6} ${y + h * 0.86} T${x + w + 5} ${y + h * 0.8} V${y + h} Z`} fill={part === "night" ? "#3F6B57" : "#8CE99A"} />
        {children}
      </g>
      {/* 창틀 */}
      <path d={clip} fill="none" stroke={frame} strokeWidth={6} />
      <line x1={x + w / 2} y1={y + (arch ? 0 : 0)} x2={x + w / 2} y2={y + h} stroke={frame} strokeWidth={4} />
      {!arch && <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={frame} strokeWidth={4} />}
      {/* 유리 반사 */}
      <path d={`M${x + 8} ${y + h - 10} L${x + w * 0.35} ${y + 10}`} stroke="#fff" strokeWidth={5} opacity={0.35} strokeLinecap="round" />
      {/* 창턱 */}
      <rect x={x - 8} y={y + h} width={w + 16} height={7} rx={3} fill={frame} />
      <rect x={x - 8} y={y + h + 6} width={w + 16} height={3} fill="#000" opacity={0.08} />
      {curtain && (
        <>
          <rect x={x - 14} y={y - 12} width={w + 28} height={6} rx={3} fill="#B08968" />
          <path className={s.sway} d={`M${x - 12} ${y - 8} h${w * 0.3} q-6 ${h * 0.5} 4 ${h + 6} h-${w * 0.3 + 2} q-8 -${h * 0.5} -2 -${h + 6} Z`} fill={curtain} />
          <path className={s.swayR} d={`M${x + w + 12} ${y - 8} h-${w * 0.3} q6 ${h * 0.5} -4 ${h + 6} h${w * 0.3 + 2} q8 -${h * 0.5} 2 -${h + 6} Z`} fill={curtain} />
          <path d={`M${x - 4} ${y - 4} v${h}`} stroke="#fff" strokeOpacity={0.35} strokeWidth={2} />
        </>
      )}
    </g>
  );
}

export function Cloud({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <ellipse cx={0} cy={0} rx={16} ry={8} fill="#fff" />
      <ellipse cx={10} cy={-5} rx={11} ry={9} fill="#fff" />
      <ellipse cx={-9} cy={-3} rx={8} ry={7} fill="#fff" />
    </g>
  );
}

/** 창에서 바닥으로 내려오는 부드러운 빛 */
export function LightBeam({ from, to, o = 0.22 }: { from: [Pt, Pt]; to: [Pt, Pt]; o?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const part = useDayPart();
  if (part === "night") return null;
  return (
    <g className={s.beam} style={{ mixBlendMode: "screen" }}>
      <defs>
        <linearGradient id={`beam${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={part === "evening" ? "#FFD8A8" : "#FFFDE7"} stopOpacity={o * 1.6} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={pts([from[0], from[1], to[1], to[0]])} fill={`url(#beam${uid})`} />
    </g>
  );
}

/** 화분 */
export function Plant({ x, y, k = 1, pot = "#E8590C" }: { x: number; y: number; k?: number; pot?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <Shadow cx={0} cy={2} rx={22} ry={5} />
      <g className={s.sway} style={{ animationDuration: "6s" }}>
        <path d="M0 -30 C-22 -46 -26 -70 -12 -78 C-6 -62 -2 -48 0 -30Z" fill="#51CF66" />
        <path d="M0 -30 C20 -48 28 -66 16 -80 C8 -62 4 -48 0 -30Z" fill="#40C057" />
        <path d="M0 -30 C-4 -54 2 -76 8 -88 C12 -70 8 -50 0 -30Z" fill="#69DB7C" />
      </g>
      <path d="M-16 -30 h32 l-5 30 h-22 Z" fill={pot} />
      <rect x={-18} y={-34} width={36} height={7} rx={3} fill={pot} />
      <rect x={-18} y={-34} width={36} height={3} rx={1.5} fill="#fff" opacity={0.25} />
    </g>
  );
}

/** 반짝 별(작은 장식) */
export function Twinkle({ x, y, r = 5, delay = 0, color = "#FFF3BF" }: { x: number; y: number; r?: number; delay?: number; color?: string }) {
  return (
    <path
      className={s.twinkle}
      style={{ animationDelay: `${delay}s` }}
      d={`M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z`}
      fill={color}
    />
  );
}

/** 따뜻한 조명·가장자리 어둡게(맨 위에 얹는다) */
export function Ambient({ warm = "#FFE8A3", lamp }: { warm?: string; lamp?: Pt }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const part = useDayPart();
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={`vig${uid}`} cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.6" stopColor="#2B2140" stopOpacity={0} />
          <stop offset="1" stopColor="#2B2140" stopOpacity={part === "night" ? 0.32 : 0.18} />
        </radialGradient>
        <radialGradient id={`lamp${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={warm} stopOpacity={part === "night" ? 0.55 : 0.32} />
          <stop offset="1" stopColor={warm} stopOpacity={0} />
        </radialGradient>
      </defs>
      {lamp && <ellipse cx={lamp[0]} cy={lamp[1]} rx={190} ry={150} fill={`url(#lamp${uid})`} />}
      {part === "night" && <rect width={SCENE_W} height={SCENE_H} fill="#2B2F6B" opacity={0.12} />}
      {part === "evening" && <rect width={SCENE_W} height={SCENE_H} fill="#FF8A3D" opacity={0.06} />}
      <rect width={SCENE_W} height={SCENE_H} fill={`url(#vig${uid})`} />
    </g>
  );
}

/** 누를 수 있는 물건의 그림. 누르면(poke) 흔들린다 */
export function SpotArt({ id, poke, children }: { id: string; poke: { id: string; n: number } | null; children: ReactNode }) {
  const on = poke?.id === id;
  return (
    <g key={on ? poke.n : 0} className={on ? s.wiggle : undefined} data-spot={id}>
      {children}
    </g>
  );
}

export type Poke = { id: string; n: number } | null;
export const anim = s;
