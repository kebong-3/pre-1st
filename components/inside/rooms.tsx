"use client";

/**
 * 건물 7채의 실내 그림(SVG, 장면 좌표 400×520).
 * 누를 수 있는 물건은 SpotArt로 감싸 누르면 흔들리게 한다(누르는 곳 자체는 lib/inside.ts의 box).
 */
import type { ReactNode } from "react";
import type { InsideId } from "@/lib/inside";
import { Ambient, anim as s, ceilPt, floorPt, LightBeam, Plant, poly, Room, Shadow, SpotArt, Twinkle, Window, type Geom, type Poke, type Pt } from "./parts";

type Art = (p: { poke: Poke }) => ReactNode;
/** 사람(펫 그림)을 세울 자리: 가운데 x, 발 y, 크기(장면 단위) */
export type Stand = { x: number; y: number; size: number };
export type RoomArt = { Art: Art; host: Stand; pet?: Stand };

/* ---------- 작은 도우미 ---------- */

const rnd = (seed: number) => {
  let x = seed >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
};

const SPINES = ["#FF8787", "#FFA94D", "#FFD43B", "#69DB7C", "#4DABF7", "#9775FA", "#F783AC", "#38D9A9", "#FFFFFF"];

/** 책장: 칸마다 알록달록 책등 */
function Bookcase({ x, y, w, h, seed, rows = 5 }: { x: number; y: number; w: number; h: number; seed: number; rows?: number }) {
  const r = rnd(seed);
  const shelfH = (h - 14) / rows;
  const books: ReactNode[] = [];
  for (let i = 0; i < rows; i++) {
    const by = y + 10 + i * shelfH;
    let bx = x + 8;
    let k = 0;
    while (bx < x + w - 14) {
      const bw = 6 + Math.floor(r() * 7);
      const bh = shelfH - 8 - Math.floor(r() * 10);
      if (bx + bw > x + w - 8) break;
      const lean = r() < 0.08;
      const c = SPINES[Math.floor(r() * SPINES.length)];
      books.push(
        <g key={`${i}-${k}`} transform={lean ? `rotate(-12 ${bx} ${by + shelfH - 4})` : undefined}>
          <rect x={bx} y={by + shelfH - 4 - bh} width={bw} height={bh} rx={1.5} fill={c} stroke="#2B2140" strokeOpacity={0.15} />
          <rect x={bx + 1} y={by + shelfH - 4 - bh + 4} width={bw - 2} height={2} fill="#fff" opacity={0.5} />
        </g>,
      );
      bx += bw + (lean ? 6 : 1);
      k++;
    }
  }
  return (
    <g>
      <rect x={x - 3} y={y - 6} width={w + 6} height={10} rx={3} fill="#7A4B2E" />
      <rect x={x} y={y} width={w} height={h} fill="#A0673F" />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} fill="#6B4226" />
      {books}
      {Array.from({ length: rows + 1 }, (_, i) => (
        <rect key={i} x={x + 4} y={y + 6 + i * shelfH} width={w - 8} height={5} fill="#B9814F" />
      ))}
      <rect x={x} y={y} width={5} height={h} fill="#000" opacity={0.08} />
    </g>
  );
}

/** 원근 책상(윗면 사다리꼴 + 앞판 + 다리) */
function Desk({ g, x0, x1, y, depth, top = "#F1D3A6", front = "#D9A86C", h = 34 }: { g: Geom; x0: number; x1: number; y: number; depth: number; top?: string; front?: string; h?: number }) {
  // y: 앞 모서리 높이, depth: 윗면 깊이
  const k = (y - g.vp[1]) / (g.back.y1 - g.vp[1]);
  const kb = (y - depth - g.vp[1]) / (g.back.y1 - g.vp[1]);
  const xb0 = g.vp[0] + (x0 - g.vp[0]) / k;
  const xb1 = g.vp[0] + (x1 - g.vp[0]) / k;
  const b0: Pt = [g.vp[0] + (xb0 - g.vp[0]) * kb, y - depth];
  const b1: Pt = [g.vp[0] + (xb1 - g.vp[0]) * kb, y - depth];
  return (
    <g>
      <Shadow cx={(x0 + x1) / 2} cy={y + h + 2} rx={(x1 - x0) / 2 + 6} ry={7} />
      <rect x={x0 + 6} y={y} width={5} height={h} fill="#868E96" />
      <rect x={x1 - 11} y={y} width={5} height={h} fill="#868E96" />
      <polygon points={poly([b0, b1, [x1, y], [x0, y]])} fill={top} />
      <rect x={x0} y={y} width={x1 - x0} height={10} rx={2} fill={front} />
      <rect x={x0} y={y} width={x1 - x0} height={3} fill="#fff" opacity={0.3} />
    </g>
  );
}

/** 의자 등받이 */
function ChairBack({ x, y, w, color = "#74C0FC" }: { x: number; y: number; w: number; color?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={w * 0.55} rx={w * 0.14} fill={color} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={4} rx={2} fill="#fff" opacity={0.4} />
      <rect x={x + 4} y={y + w * 0.55} width={4} height={w * 0.4} fill="#868E96" />
      <rect x={x + w - 8} y={y + w * 0.55} width={4} height={w * 0.4} fill="#868E96" />
    </g>
  );
}

/** 삼각 깃발 줄 */
function Bunting({ x0, x1, y, colors, letters }: { x0: number; x1: number; y: number; colors: string[]; letters?: string[] }) {
  const n = letters?.length ?? 9;
  const step = (x1 - x0) / n;
  return (
    <g>
      <path d={`M${x0} ${y} Q${(x0 + x1) / 2} ${y + 10} ${x1} ${y}`} stroke="#B08968" strokeWidth={1.5} fill="none" />
      {Array.from({ length: n }, (_, i) => {
        const cx = x0 + step * (i + 0.5);
        const sag = 10 * (1 - ((2 * (cx - x0)) / (x1 - x0) - 1) ** 2);
        return (
          <g key={i}>
            <path d={`M${cx - step * 0.42} ${y + sag} h${step * 0.84} l-${step * 0.42} ${step * 0.9} Z`} fill={colors[i % colors.length]} />
            {letters && (
              <text x={cx} y={y + sag + step * 0.42} textAnchor="middle" fontSize={step * 0.42} fill="#fff" fontFamily="var(--font-display)">
                {letters[i]}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** 천장 등(빛 번짐) */
function PendantLamp({ x, y, len, color = "#FFD43B" }: { x: number; y: number; len: number; color?: string }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y + len} stroke="#868E96" strokeWidth={1.5} />
      <circle cx={x} cy={y + len + 10} r={26} fill={color} opacity={0.18} />
      <path d={`M${x - 14} ${y + len + 10} Q${x} ${y + len - 6} ${x + 14} ${y + len + 10} Z`} fill={color} />
      <ellipse cx={x} cy={y + len + 11} rx={8} ry={3} fill="#FFF9DB" />
    </g>
  );
}

/* ---------- 학교: 1학년 교실 ---------- */

const G_SCHOOL: Geom = { back: { x0: 40, y0: 36, x1: 360, y1: 290 }, vp: [200, 165] };

function SchoolArt({ poke }: { poke: Poke }) {
  const g = G_SCHOOL;
  return (
    <>
      <Room
        geom={g}
        floor="wood"
        pal={{ ceil: "#FFFDF6", wall: "#FFF1D6", side: "#FBE3BD", floor: "#D9A86C", floor2: "#E9C79A", line: "#B07A45", base: "#C98F55" }}
        wallDeco={
          <>
            {/* 벽 아래 판넬 */}
            <rect x={40} y={226} width={320} height={64} fill="#FFE3B3" opacity={0.7} />
            <rect x={40} y={224} width={320} height={4} fill="#E3BE8C" />
            <Bunting x0={50} x1={350} y={42} colors={["#FF8FA3", "#FFD43B", "#74C0FC", "#8CE99A"]} />
            <Window x={52} y={74} w={64} h={92} curtain="#FFC9DE" />
            {/* 칠판 */}
            <SpotArt id="board" poke={poke}>
              <rect x={128} y={60} width={176} height={110} rx={8} fill="#B5835A" />
              <rect x={135} y={67} width={162} height={96} rx={4} fill="#2F6B4F" />
              <rect x={135} y={67} width={162} height={30} fill="#fff" opacity={0.05} />
              <text x={216} y={100} textAnchor="middle" fontSize={19} fill="#fff" fontFamily="var(--font-display)">
                안녕, 1학년!
              </text>
              <circle cx={160} cy={134} r={9} fill="none" stroke="#FFE066" strokeWidth={2.5} />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <line key={a} x1={160 + 12 * Math.cos((a * Math.PI) / 180)} y1={134 + 12 * Math.sin((a * Math.PI) / 180)} x2={160 + 16 * Math.cos((a * Math.PI) / 180)} y2={134 + 16 * Math.sin((a * Math.PI) / 180)} stroke="#FFE066" strokeWidth={2} />
              ))}
              <path d="M196 146 q8 -18 16 0 q8 -18 16 0" stroke="#FFC9DE" strokeWidth={2.5} fill="none" />
              <path d="M250 150 l8 -22 l8 22 l-20 -14 h24 Z" fill="none" stroke="#A5D8FF" strokeWidth={2} />
              <Twinkle x={286} y={80} r={5} />
              <Twinkle x={148} y={84} r={4} delay={1.2} />
              <rect x={136} y={163} width={160} height={7} rx={2} fill="#9C6B43" />
              <rect x={150} y={159} width={14} height={4} rx={2} fill="#fff" />
              <rect x={170} y={159} width={12} height={4} rx={2} fill="#FFD43B" />
              <rect x={260} y={159} width={20} height={5} rx={2} fill="#ADB5BD" />
            </SpotArt>
            {/* 시간표 */}
            <SpotArt id="timetable" poke={poke}>
              <rect x={312} y={68} width={42} height={84} rx={4} fill="#fff" stroke="#E9C79A" strokeWidth={2} />
              <circle cx={333} cy={70} r={3.5} fill="#FF6B6B" />
              <text x={333} y={84} textAnchor="middle" fontSize={8.5} fill="#5C4033" fontFamily="var(--font-display)">
                시간표
              </text>
              {["#FFC9DE", "#A5D8FF", "#B2F2BB", "#FFEC99", "#D0BFFF"].map((c, i) => (
                <rect key={c} x={317} y={90 + i * 11} width={32} height={8} rx={2} fill={c} />
              ))}
            </SpotArt>
            {/* 사물함 */}
            <SpotArt id="locker" poke={poke}>
              <rect x={258} y={196} width={96} height={94} rx={4} fill="#ADB5BD" />
              {Array.from({ length: 8 }, (_, i) => {
                const cx = 262 + (i % 4) * 23;
                const cy = 200 + Math.floor(i / 4) * 44;
                const c = ["#FFC9DE", "#A5D8FF", "#FFEC99", "#B2F2BB"][(i + Math.floor(i / 4)) % 4];
                return (
                  <g key={i}>
                    <rect x={cx} y={cy} width={20} height={40} rx={3} fill={c} />
                    <rect x={cx + 4} y={cy + 5} width={12} height={5} rx={1} fill="#fff" />
                    <circle cx={cx + 15} cy={cy + 24} r={2} fill="#495057" />
                  </g>
                );
              })}
              <path d="M266 196 q6 -16 18 -12 q8 3 4 12 Z" fill="#FF922B" />
              <rect x={318} y={186} width={22} height={10} rx={3} fill="#4DABF7" />
            </SpotArt>
          </>
        }
      >
        <LightBeam from={[[52, 166], [116, 166]]} to={[[70, 420], [200, 420]]} />
        <SpotArt id="plant" poke={poke}>
          <Plant x={80} y={292} k={0.95} />
        </SpotArt>
        {/* 뒷줄 책상 */}
        <ChairBack x={84} y={268} w={34} color="#FFA8A8" />
        <Desk g={g} x0={74} x1={138} y={300} depth={10} h={22} />
        <ChairBack x={272} y={270} w={34} color="#8CE99A" />
        <Desk g={g} x0={262} x1={326} y={300} depth={10} h={22} />
        {/* 신발장 */}
        <SpotArt id="shoes" poke={poke}>
          <Shadow cx={42} cy={388} rx={44} ry={7} />
          <polygon points={poly([[70, 300], [84, 292], [84, 376], [70, 386]])} fill="#C08552" />
          <rect x={4} y={300} width={66} height={86} rx={4} fill="#DDB88C" />
          {Array.from({ length: 6 }, (_, i) => {
            const cx = 8 + (i % 2) * 31;
            const cy = 306 + Math.floor(i / 2) * 26;
            const sole = ["#FF8787", "#4DABF7", "#FFD43B", "#69DB7C", "#F783AC", "#9775FA"][i];
            return (
              <g key={i}>
                <rect x={cx} y={cy} width={27} height={22} rx={2} fill="#A47148" />
                <path d={`M${cx + 4} ${cy + 18} q0 -10 9 -10 q5 0 7 4 l4 6 Z`} fill="#fff" />
                <rect x={cx + 4} y={cy + 17} width={20} height={3} rx={1} fill={sole} />
              </g>
            );
          })}
        </SpotArt>
        {/* 내 책상(앞) */}
        <SpotArt id="desk" poke={poke}>
          <ChairBack x={184} y={300} w={46} color="#74C0FC" />
          <Desk g={g} x0={140} x1={274} y={366} depth={26} h={44} />
          <rect x={160} y={350} width={34} height={14} rx={2} fill="#fff" stroke="#CED4DA" />
          <line x1={177} y1={350} x2={177} y2={364} stroke="#CED4DA" />
          <rect x={210} y={352} width={40} height={10} rx={4} fill="#FF8FA3" />
          <rect x={213} y={348} width={22} height={4} rx={2} fill="#FFD43B" transform="rotate(-8 224 350)" />
          <rect x={186} y={368} width={42} height={8} rx={2} fill="#fff" />
          <text x={207} y={375} textAnchor="middle" fontSize={6.5} fill="#5C4033">
            내 자리
          </text>
        </SpotArt>
      </Room>
      <PendantLamp x={130} y={0} len={14} color="#FFF3BF" />
      <PendantLamp x={270} y={0} len={14} color="#FFF3BF" />
      <Ambient lamp={[200, 200]} />
    </>
  );
}

/* ---------- 도서관: 그림책 방 ---------- */

const G_LIB: Geom = { back: { x0: 40, y0: 30, x1: 360, y1: 284 }, vp: [200, 160] };

function LibraryArt({ poke }: { poke: Poke }) {
  const g = G_LIB;
  return (
    <>
      <Room
        geom={g}
        floor="wood"
        pal={{ ceil: "#F3F0FF", wall: "#E7F1FF", side: "#D0E2FF", floor: "#B98258", floor2: "#D8B48C", line: "#8D5B3A", base: "#8D5B3A" }}
        wallDeco={
          <>
            <Window x={170} y={58} w={60} h={112} arch frame="#F8F9FA" />
            <SpotArt id="shelf" poke={poke}>
              <Bookcase x={44} y={42} w={106} h={242} seed={7} />
            </SpotArt>
            <Bookcase x={252} y={42} w={104} h={242} seed={21} />
            <SpotArt id="quiet" poke={poke}>
              <rect x={198} y={186} width={4} height={10} fill="#ADB5BD" />
              <rect x={166} y={196} width={68} height={50} rx={14} fill="#FFE066" stroke="#FAB005" strokeWidth={3} />
              <circle cx={184} cy={216} r={11} fill="#fff" />
              <circle cx={180} cy={213} r={1.6} fill="#2B2140" />
              <circle cx={188} cy={213} r={1.6} fill="#2B2140" />
              <rect x={183} y={216} width={2.6} height={10} rx={1.3} fill="#FF8787" />
              <text x={214} y={220} textAnchor="middle" fontSize={11} fill="#5C4033" fontFamily="var(--font-display)">
                쉿!
              </text>
              <text x={214} y={234} textAnchor="middle" fontSize={8} fill="#5C4033" fontFamily="var(--font-display)">
                조용조용
              </text>
            </SpotArt>
          </>
        }
      >
        <LightBeam from={[[170, 170], [230, 170]]} to={[[130, 470], [280, 470]]} o={0.26} />
        {/* 사다리(오른쪽 책장에 기대어) */}
        <SpotArt id="ladder" poke={poke}>
          <Shadow cx={328} cy={286} rx={26} ry={5} />
          <line x1={298} y1={124} x2={312} y2={284} stroke="#8D5B3A" strokeWidth={6} strokeLinecap="round" />
          <line x1={326} y1={124} x2={346} y2={284} stroke="#8D5B3A" strokeWidth={6} strokeLinecap="round" />
          {Array.from({ length: 7 }, (_, i) => {
            const t = (i + 0.5) / 7;
            return <line key={i} x1={298 + 14 * t} y1={124 + 160 * t} x2={326 + 20 * t} y2={124 + 160 * t} stroke="#C08552" strokeWidth={4} strokeLinecap="round" />;
          })}
          <circle cx={306} cy={286} r={4} fill="#495057" />
          <circle cx={346} cy={286} r={4} fill="#495057" />
        </SpotArt>
        {/* 둥근 러그 */}
        <ellipse cx={205} cy={400} rx={160} ry={48} fill="#FFC9DE" />
        <ellipse cx={205} cy={400} rx={146} ry={42} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="8 6" />
        <ellipse cx={205} cy={400} rx={110} ry={30} fill="#FFDEEB" />
        {/* 방석 */}
        <SpotArt id="cushion" poke={poke}>
          <Shadow cx={64} cy={396} rx={46} ry={8} />
          <ellipse cx={58} cy={384} rx={40} ry={14} fill="#9775FA" />
          <ellipse cx={58} cy={380} rx={36} ry={10} fill="#B197FC" />
          <ellipse cx={72} cy={364} rx={32} ry={12} fill="#FFD43B" />
          <ellipse cx={72} cy={360} rx={28} ry={8} fill="#FFE066" />
          <circle cx={72} cy={360} r={2.5} fill="#FAB005" />
          <circle cx={58} cy={380} r={2.5} fill="#7950F2" />
        </SpotArt>
        {/* 그림책 받침 */}
        <SpotArt id="book" poke={poke}>
          <Shadow cx={204} cy={424} rx={64} ry={9} o={0.25} />
          <rect x={160} y={384} width={88} height={36} rx={6} fill="#A0673F" />
          <rect x={160} y={384} width={88} height={8} rx={4} fill="#C08552" />
          <path d="M204 386 L150 376 Q148 348 152 330 Q178 324 204 340 Z" fill="#fff" stroke="#E9ECEF" />
          <path d="M204 386 L258 376 Q260 348 256 330 Q230 324 204 340 Z" fill="#FFF9DB" stroke="#E9ECEF" />
          <circle cx={176} cy={350} r={10} fill="#FFD43B" />
          <path d="M160 370 q14 -14 30 0" fill="#69DB7C" />
          <rect x={216} y={344} width={30} height={3} rx={1.5} fill="#ADB5BD" />
          <rect x={216} y={352} width={26} height={3} rx={1.5} fill="#ADB5BD" />
          <rect x={216} y={360} width={30} height={3} rx={1.5} fill="#ADB5BD" />
          <Twinkle x={262} y={330} r={6} />
          <Twinkle x={150} y={326} r={5} delay={0.8} />
        </SpotArt>
      </Room>
      <PendantLamp x={110} y={0} len={8} />
      <PendantLamp x={290} y={0} len={8} />
      <Ambient lamp={[205, 330]} />
    </>
  );
}

/* ---------- 방송국: 스튜디오 ---------- */

const G_RADIO: Geom = { back: { x0: 36, y0: 26, x1: 364, y1: 286 }, vp: [200, 170] };

function Speaker({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="#495057" />
      <rect x={x + 3} y={y + 3} width={w - 6} height={6} rx={3} fill="#fff" opacity={0.12} />
      <circle cx={x + w / 2} cy={y + h * 0.28} r={w * 0.17} fill="#343A40" />
      <circle cx={x + w / 2} cy={y + h * 0.28} r={w * 0.07} fill="#868E96" />
      <g className={s.bob} style={{ animationDuration: "0.6s" }}>
        <circle cx={x + w / 2} cy={y + h * 0.66} r={w * 0.32} fill="#343A40" />
        <circle cx={x + w / 2} cy={y + h * 0.66} r={w * 0.2} fill="#212529" />
        <circle cx={x + w / 2} cy={y + h * 0.66} r={w * 0.08} fill="#ADB5BD" />
      </g>
    </g>
  );
}

function RadioArt({ poke }: { poke: Poke }) {
  const g = G_RADIO;
  return (
    <>
      <Room
        geom={g}
        floor="carpet"
        pal={{ ceil: "#E5DBFF", wall: "#FFF0F6", side: "#F3D9FA", floor: "#9775FA", floor2: "#B197FC", line: "#7950F2", base: "#845EF7" }}
        wallDeco={
          <>
            {/* 흡음 판 */}
            {[36, 292].map((x0) =>
              Array.from({ length: 12 }, (_, i) => (
                <rect key={`${x0}-${i}`} x={x0 + 4 + (i % 3) * 22} y={40 + Math.floor(i / 3) * 60} width={20} height={56} rx={6} fill={(i + Math.floor(i / 3)) % 2 ? "#E599F7" : "#D0BFFF"} opacity={0.75} />
              )),
            )}
            <SpotArt id="onair" poke={poke}>
              <circle cx={200} cy={66} r={48} fill="#FF6B6B" opacity={0.18} className={s.blink} />
              <rect x={150} y={42} width={100} height={46} rx={12} fill="#343A40" />
              <rect x={156} y={48} width={88} height={34} rx={8} fill="#FA5252" className={s.blink} />
              <text x={200} y={72} textAnchor="middle" fontSize={20} fill="#fff" fontFamily="var(--font-display)">
                ON AIR
              </text>
            </SpotArt>
            <SpotArt id="booth" poke={poke}>
              <rect x={120} y={110} width={160} height={98} rx={10} fill="#ADB5BD" />
              <rect x={128} y={118} width={144} height={82} rx={6} fill="#4263EB" />
              <rect x={128} y={170} width={144} height={30} fill="#364FC7" />
              <line x1={176} y1={200} x2={176} y2={150} stroke="#DEE2E6" strokeWidth={3} />
              <rect x={168} y={134} width={16} height={22} rx={8} fill="#DEE2E6" />
              <path d="M226 140 q14 -18 28 0" stroke="#FFD43B" strokeWidth={4} fill="none" />
              <rect x={222} y={138} width={8} height={12} rx={3} fill="#FFD43B" />
              <rect x={250} y={138} width={8} height={12} rx={3} fill="#FFD43B" />
              <circle cx={262} cy={126} r={4} fill="#FA5252" className={s.blink} />
              <path d="M136 192 L168 122" stroke="#fff" strokeWidth={6} opacity={0.18} strokeLinecap="round" />
              <path d="M150 196 L176 140" stroke="#fff" strokeWidth={3} opacity={0.15} strokeLinecap="round" />
            </SpotArt>
            <SpotArt id="speaker" poke={poke}>
              <Speaker x={44} y={112} w={66} h={118} />
            </SpotArt>
            <Speaker x={290} y={112} w={66} h={118} />
          </>
        }
      >
        {/* 천장 조명 빛 */}
        <LightBeam from={[[150, 0], [170, 0]]} to={[[100, 420], [200, 420]]} o={0.18} />
        <LightBeam from={[[240, 0], [260, 0]]} to={[[220, 420], [330, 420]]} o={0.18} />
        {/* 책상 */}
        <Shadow cx={200} cy={396} rx={150} ry={12} o={0.25} />
        <polygon points={poly([[76, 304], [324, 304], [348, 350], [52, 350]])} fill="#F8F0FC" />
        <rect x={52} y={350} width={296} height={36} rx={6} fill="#CC5DE8" />
        <rect x={52} y={350} width={296} height={5} fill="#fff" opacity={0.3} />
        {/* 소리 버튼(믹서) */}
        <SpotArt id="mixer" poke={poke}>
          <polygon points={poly([[92, 310], [204, 310], [206, 344], [86, 344]])} fill="#343A40" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x={104 + i * 18} y={316} width={3} height={22} rx={1.5} fill="#868E96" />
              <rect x={99 + i * 18} y={318 + ((i * 7) % 14)} width={13} height={6} rx={2} fill={["#FF8787", "#FFD43B", "#69DB7C", "#4DABF7"][i]} />
            </g>
          ))}
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={182 + (i % 2) * 12} cy={320 + i * 8} r={4} fill="#ADB5BD" />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} className={s.blink} style={{ animationDelay: `${i * 0.15}s`, animationDuration: "0.9s" }} x={176 + i * 5} y={338 - i * 3} width={3} height={4 + i * 3} fill={i > 3 ? "#FA5252" : "#69DB7C"} />
          ))}
        </SpotArt>
        {/* 헤드폰 */}
        <path d="M216 336 q14 -20 28 0" stroke="#495057" strokeWidth={4} fill="none" />
        <rect x={211} y={332} width={10} height={14} rx={4} fill="#FF8FA3" />
        <rect x={239} y={332} width={10} height={14} rx={4} fill="#FF8FA3" />
        {/* 마이크 */}
        <SpotArt id="mic" poke={poke}>
          <Shadow cx={274} cy={336} rx={22} ry={5} />
          <rect x={258} y={328} width={32} height={8} rx={4} fill="#495057" />
          <line x1={274} y1={330} x2={274} y2={276} stroke="#868E96" strokeWidth={5} />
          <circle cx={274} cy={250} r={34} fill="#FFF3BF" opacity={0.35} />
          <rect x={256} y={222} width={36} height={58} rx={18} fill="#ADB5BD" />
          <rect x={256} y={222} width={36} height={58} rx={18} fill="url(#micGrid)" />
          <rect x={256} y={262} width={36} height={6} fill="#868E96" />
          <rect x={262} y={228} width={6} height={30} rx={3} fill="#fff" opacity={0.5} />
          <defs>
            <pattern id="micGrid" width="5" height="5" patternUnits="userSpaceOnUse">
              <circle cx={2.5} cy={2.5} r={1} fill="#495057" opacity={0.5} />
            </pattern>
          </defs>
          <Twinkle x={302} y={226} r={6} />
          <Twinkle x={246} y={240} r={4} delay={1} />
        </SpotArt>
      </Room>
      <Ambient warm="#FFC9DE" lamp={[200, 300]} />
    </>
  );
}

/* ---------- 공부 놀이터 ---------- */

const G_QUEST: Geom = { back: { x0: 40, y0: 36, x1: 360, y1: 284 }, vp: [200, 160] };

function Cube({ x, y, w, c, ch }: { x: number; y: number; w: number; c: string; ch: string }) {
  const d = w * 0.3;
  return (
    <g>
      <polygon points={poly([[x, y], [x + d, y - d * 0.7], [x + w + d, y - d * 0.7], [x + w, y]])} fill={c} opacity={0.75} />
      <polygon points={poly([[x + w, y], [x + w + d, y - d * 0.7], [x + w + d, y + w - d * 0.7], [x + w, y + w]])} fill={c} opacity={0.6} />
      <rect x={x} y={y} width={w} height={w} rx={3} fill={c} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={w - 6} rx={3} fill="#fff" opacity={0.85} />
      <text x={x + w / 2} y={y + w * 0.72} textAnchor="middle" fontSize={w * 0.58} fill={c} fontFamily="var(--font-display)">
        {ch}
      </text>
    </g>
  );
}

function QuestArt({ poke }: { poke: Poke }) {
  const g = G_QUEST;
  return (
    <>
      <Room
        geom={g}
        floor="mat"
        pal={{ ceil: "#FFFBEA", wall: "#FFF9DB", side: "#FFEC99", floor: "#FFE066", floor2: "#FFF3BF", line: "#fff", base: "#FCC419" }}
        wallDeco={
          <>
            <Bunting x0={190} x1={356} y={40} colors={["#FF6B8B", "#4DABF7", "#51CF66", "#FAB005", "#9775FA"]} letters={["공", "부", "놀", "이", "터"]} />
            <SpotArt id="abc" poke={poke}>
              <rect x={48} y={62} width={122} height={98} rx={8} fill="#DEE2E6" />
              <rect x={54} y={68} width={110} height={86} rx={5} fill="#fff" />
              <text x={76} y={108} textAnchor="middle" fontSize={30} fill="#FF6B6B" fontFamily="var(--font-display)">
                A
              </text>
              <text x={110} y={108} textAnchor="middle" fontSize={30} fill="#4DABF7" fontFamily="var(--font-display)">
                B
              </text>
              <text x={144} y={108} textAnchor="middle" fontSize={30} fill="#51CF66" fontFamily="var(--font-display)">
                C
              </text>
              <circle cx={78} cy={134} r={9} fill="#FF8787" />
              <path d="M78 125 q3 -6 7 -6" stroke="#2F9E44" strokeWidth={2} fill="none" />
              <text x={124} y={140} textAnchor="middle" fontSize={11} fill="#868E96" fontFamily="var(--font-display)">
                apple
              </text>
              <rect x={70} y={156} width={80} height={6} rx={3} fill="#ADB5BD" />
              <rect x={80} y={152} width={14} height={4} rx={2} fill="#FF6B6B" />
              <rect x={100} y={152} width={14} height={4} rx={2} fill="#4DABF7" />
            </SpotArt>
            <Window x={194} y={74} w={60} h={80} curtain="#A5D8FF" />
            {/* 숫자 포스터 */}
            <rect x={282} y={70} width={66} height={84} rx={6} fill="#fff" stroke="#FFD43B" strokeWidth={3} />
            {["1", "2", "3"].map((n, i) => (
              <g key={n}>
                <text x={298} y={96 + i * 22} textAnchor="middle" fontSize={17} fill={["#FF6B8B", "#4DABF7", "#51CF66"][i]} fontFamily="var(--font-display)">
                  {n}
                </text>
                {Array.from({ length: i + 1 }, (_, k) => (
                  <circle key={k} cx={316 + k * 10} cy={91 + i * 22} r={3.5} fill={["#FF6B8B", "#4DABF7", "#51CF66"][i]} />
                ))}
              </g>
            ))}
            {/* 생활 바구니 선반 */}
            <SpotArt id="basket" poke={poke}>
              <rect x={180} y={240} width={76} height={44} rx={4} fill="#C08552" />
              <rect x={184} y={246} width={68} height={16} rx={3} fill="#A0673F" />
              <rect x={184} y={264} width={68} height={16} rx={3} fill="#A0673F" />
              <path d="M188 240 L194 206 h48 l6 34 Z" fill="#E8B04B" />
              <path d="M194 214 h48 M192 224 h52 M190 232 h56" stroke="#C98F2A" strokeWidth={2} />
              <path d="M200 206 q18 -24 36 0" stroke="#C98F2A" strokeWidth={3} fill="none" />
              <rect x={204} y={194} width={5} height={18} rx={2} fill="#4DABF7" />
              <rect x={202} y={190} width={9} height={6} rx={2} fill="#fff" />
              <path d="M216 208 q6 -14 18 -8 l-2 10 Z" fill="#FFC9DE" />
            </SpotArt>
          </>
        }
      >
        <LightBeam from={[[194, 154], [254, 154]]} to={[[160, 440], [300, 440]]} />
        {/* 한글 블록 */}
        <SpotArt id="blocks" poke={poke}>
          <Shadow cx={80} cy={340} rx={54} ry={8} />
          <Cube x={36} y={300} w={34} c="#FF6B8B" ch="가" />
          <Cube x={74} y={300} w={34} c="#4DABF7" ch="나" />
          <Cube x={56} y={264} w={34} c="#51CF66" ch="다" />
          <Cube x={112} y={312} w={22} c="#FAB005" ch="ㄱ" />
        </SpotArt>
        {/* 숫자 주판 */}
        <SpotArt id="abacus" poke={poke}>
          <Shadow cx={320} cy={292} rx={50} ry={7} />
          <rect x={276} y={186} width={88} height={82} rx={6} fill="none" stroke="#A0673F" strokeWidth={7} />
          <line x1={282} y1={268} x2={276} y2={292} stroke="#A0673F" strokeWidth={6} strokeLinecap="round" />
          <line x1={358} y1={268} x2={364} y2={292} stroke="#A0673F" strokeWidth={6} strokeLinecap="round" />
          {[0, 1, 2, 3, 4].map((r) => (
            <g key={r}>
              <line x1={280} y1={198 + r * 15} x2={360} y2={198 + r * 15} stroke="#868E96" strokeWidth={2} />
              {Array.from({ length: 5 }, (_, k) => (
                <ellipse key={k} cx={(r % 2 ? 290 : 300) + k * 11 + (k >= 5 - r ? 12 : 0)} cy={198 + r * 15} rx={5.5} ry={6} fill={["#FF6B6B", "#FFA94D", "#FFD43B", "#69DB7C", "#4DABF7"][r]} />
              ))}
            </g>
          ))}
        </SpotArt>
        {/* 놀이 책상(가운데) */}
        <SpotArt id="table" poke={poke}>
          <Shadow cx={204} cy={414} rx={74} ry={12} o={0.25} />
          <rect x={160} y={376} width={8} height={34} fill="#C08552" />
          <rect x={240} y={376} width={8} height={34} fill="#C08552" />
          <ellipse cx={204} cy={370} rx={70} ry={22} fill="#FF922B" />
          <ellipse cx={204} cy={366} rx={70} ry={22} fill="#FFC078" />
          <path d="M204 368 L168 362 Q166 346 170 334 Q188 332 204 340 Z" fill="#fff" stroke="#E9ECEF" />
          <path d="M204 368 L240 362 Q242 346 238 334 Q220 332 204 340 Z" fill="#fff" stroke="#E9ECEF" />
          <text x={186} y={356} textAnchor="middle" fontSize={12} fill="#FF6B8B" fontFamily="var(--font-display)">
            가
          </text>
          <text x={222} y={356} textAnchor="middle" fontSize={12} fill="#4DABF7" fontFamily="var(--font-display)">
            1+1
          </text>
          <rect x={236} y={372} width={26} height={5} rx={2.5} fill="#FFD43B" transform="rotate(-14 248 374)" />
          <rect x={150} y={370} width={20} height={5} rx={2.5} fill="#69DB7C" transform="rotate(10 160 372)" />
          <Twinkle x={204} y={322} r={7} />
          <Twinkle x={258} y={340} r={4} delay={0.9} />
        </SpotArt>
      </Room>
      <Ambient lamp={[200, 260]} />
    </>
  );
}

/* ---------- 버스 정류장: 학교 가는 버스 안 ---------- */

const G_BUS: Geom = { back: { x0: 100, y0: 60, x1: 300, y1: 230 }, vp: [200, 150] };

/** 옆 창문(왼쪽 또는 오른쪽 벽) — 바깥 풍경이 흘러간다 */
function SideWindow({ side, xa, xb, f0, f1, uid }: { side: "L" | "R"; xa: number; xb: number; f0: number; f1: number; uid: string }) {
  const g = G_BUS;
  const yT = (x: number) => {
    const bx = side === "L" ? g.back.x0 : g.back.x1;
    return g.vp[1] + ((g.back.y0 - g.vp[1]) * (x - g.vp[0])) / (bx - g.vp[0]);
  };
  const yB = (x: number) => {
    const bx = side === "L" ? g.back.x0 : g.back.x1;
    return g.vp[1] + ((g.back.y1 - g.vp[1]) * (x - g.vp[0])) / (bx - g.vp[0]);
  };
  const at = (x: number, f: number): Pt => [x, yT(x) + (yB(x) - yT(x)) * f];
  const q: Pt[] = [at(xa, f0), at(xb, f0), at(xb, f1), at(xa, f1)];
  const minY = Math.min(...q.map((p) => p[1]));
  const maxY = Math.max(...q.map((p) => p[1]));
  return (
    <g>
      <defs>
        <clipPath id={`sw${uid}`}>
          <polygon points={poly(q)} />
        </clipPath>
      </defs>
      <polygon points={poly(q)} fill="#A5D8FF" />
      <g clipPath={`url(#sw${uid})`}>
        <rect x={Math.min(xa, xb) - 10} y={minY + (maxY - minY) * 0.55} width={Math.abs(xb - xa) + 20} height={maxY - minY} fill="#8CE99A" />
        <g className={s.scroll}>
          {Array.from({ length: 8 }, (_, i) => {
            const tx = Math.min(xa, xb) + i * 50 - 20;
            const ty = minY + (maxY - minY) * 0.55;
            return (
              <g key={i}>
                <rect x={tx + 6} y={ty - 6} width={4} height={12} fill="#8D5B3A" />
                <circle cx={tx + 8} cy={ty - 14} r={12} fill={i % 2 ? "#51CF66" : "#40C057"} />
                {i % 3 === 0 && <rect x={tx + 24} y={ty - 22} width={16} height={22} fill="#FFE8CC" />}
                {i % 3 === 0 && <path d={`M${tx + 22} ${ty - 22} l10 -10 l10 10 Z`} fill="#FF8787" />}
              </g>
            );
          })}
        </g>
      </g>
      <polygon points={poly(q)} fill="none" stroke="#F1F3F5" strokeWidth={5} strokeLinejoin="round" />
      <line x1={q[0][0]} y1={q[0][1]} x2={q[3][0]} y2={q[3][1]} stroke="#fff" strokeWidth={4} opacity={0.4} />
    </g>
  );
}

/** 버스 의자(뒤에서 본 등받이) */
function BusSeat({ x, y, w, color = "#4DABF7" }: { x: number; y: number; w: number; color?: string }) {
  const h = w * 0.9;
  return (
    <g>
      <Shadow cx={x + w / 2} cy={y + h + w * 0.15} rx={w * 0.55} ry={w * 0.08} />
      <rect x={x} y={y} width={w} height={h} rx={w * 0.2} fill={color} />
      <rect x={x + w * 0.1} y={y + w * 0.08} width={w * 0.8} height={h * 0.5} rx={w * 0.14} fill="#fff" opacity={0.18} />
      <rect x={x + w * 0.2} y={y - w * 0.08} width={w * 0.6} height={w * 0.14} rx={w * 0.07} fill="#ADB5BD" />
      <rect x={x + w * 0.1} y={y + h} width={w * 0.8} height={w * 0.12} fill="#1C7ED6" />
    </g>
  );
}

function BusArt({ poke }: { poke: Poke }) {
  const g = G_BUS;
  return (
    <>
      <Room
        geom={g}
        floor="bus"
        pal={{ ceil: "#F1F3F5", wall: "#495057", side: "#E6FCF5", floor: "#868E96", floor2: "#ADB5BD", line: "#495057", base: "#20C997" }}
        wallDeco={
          <>
            {/* 앞 유리: 길과 학교 */}
            <defs>
              <linearGradient id="busSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#74C0FC" />
                <stop offset="1" stopColor="#D0EBFF" />
              </linearGradient>
              <clipPath id="busWind">
                <rect x={108} y={66} width={184} height={100} rx={14} />
              </clipPath>
            </defs>
            <rect x={108} y={66} width={184} height={100} rx={14} fill="url(#busSky)" />
            <g clipPath="url(#busWind)">
              <g className={s.drift}>
                <ellipse cx={150} cy={86} rx={16} ry={6} fill="#fff" />
                <ellipse cx={250} cy={96} rx={12} ry={5} fill="#fff" />
              </g>
              <path d="M100 136 Q160 118 210 132 T300 128 V170 H100 Z" fill="#8CE99A" />
              <polygon points="186,132 214,132 270,170 130,170" fill="#868E96" />
              <line x1={200} y1={132} x2={200} y2={170} stroke="#FFE066" strokeWidth={3} strokeDasharray="6 6" className={s.dash} />
              {/* 멀리 학교 */}
              <rect x={226} y={112} width={30} height={20} fill="#FFF4E0" />
              <path d="M222 112 l19 -10 l19 10 Z" fill="#FF8C7A" />
              <rect x={237} y={122} width={8} height={10} fill="#C98F55" />
              <circle cx={142} cy={122} r={9} fill="#51CF66" />
              <rect x={140} y={128} width={4} height={8} fill="#8D5B3A" />
            </g>
            <rect x={108} y={66} width={184} height={100} rx={14} fill="none" stroke="#212529" strokeWidth={5} />
            <path d="M120 156 L160 76" stroke="#fff" strokeWidth={6} opacity={0.2} strokeLinecap="round" />
            {/* 계기판·운전대 */}
            <rect x={100} y={170} width={200} height={60} fill="#343A40" />
            <rect x={100} y={170} width={200} height={6} fill="#495057" />
            <circle cx={146} cy={206} r={20} fill="none" stroke="#212529" strokeWidth={6} />
            <circle cx={146} cy={206} r={5} fill="#212529" />
            <rect x={210} y={186} width={60} height={18} rx={4} fill="#20C997" />
            <text x={240} y={199} textAnchor="middle" fontSize={10} fill="#fff" fontFamily="var(--font-display)">
              새싹 초등학교
            </text>
          </>
        }
      >
        {/* 옆 창문 */}
        <SpotArt id="window" poke={poke}>
          <SideWindow side="L" xa={8} xb={92} f0={0.2} f1={0.52} uid="l1" />
        </SpotArt>
        <SideWindow side="R" xa={308} xb={392} f0={0.2} f1={0.52} uid="r1" />
        {/* 손잡이 봉과 손잡이 */}
        <SpotArt id="straps" poke={poke}>
          <rect x={96} y={14} width={208} height={6} rx={3} fill="#CED4DA" />
          {[124, 164, 204, 244, 284].map((x, i) => (
            <g key={x} className={s.swing} style={{ animationDelay: `${i * 0.2}s` }}>
              <line x1={x} y1={18} x2={x} y2={58} stroke="#FFD43B" strokeWidth={4} />
              <path d={`M${x - 10} ${58} a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0`} fill="none" stroke="#FFD43B" strokeWidth={5} />
            </g>
          ))}
        </SpotArt>
        {/* 뒤쪽 의자들 */}
        <BusSeat x={104} y={200} w={26} />
        <BusSeat x={270} y={200} w={26} />
        <BusSeat x={84} y={218} w={34} />
        <BusSeat x={282} y={218} w={34} color="#FF8787" />
        <BusSeat x={56} y={240} w={46} color="#FF8787" />
        <BusSeat x={298} y={240} w={46} />
        {/* 노란 기둥과 벨 */}
        <SpotArt id="bell" poke={poke}>
          <rect x={312} y={0} width={8} height={330} rx={4} fill="#FFD43B" />
          <rect x={313} y={0} width={3} height={330} fill="#fff" opacity={0.4} />
          <rect x={322} y={186} width={46} height={50} rx={10} fill="#F8F9FA" stroke="#CED4DA" strokeWidth={2} />
          <circle cx={345} cy={206} r={13} fill="#FA5252" />
          <circle cx={341} cy={202} r={4} fill="#fff" opacity={0.6} />
          <text x={345} y={231} textAnchor="middle" fontSize={8} fill="#495057" fontFamily="var(--font-display)">
            내려요
          </text>
        </SpotArt>
        {/* 앞 의자(왼쪽) */}
        <SpotArt id="seat" poke={poke}>
          <BusSeat x={14} y={272} w={96} />
        </SpotArt>
        {/* 통로 노란 선 */}
        <line x1={170} y1={230} x2={120} y2={520} stroke="#FFD43B" strokeWidth={3} opacity={0.6} />
        <line x1={230} y1={230} x2={280} y2={520} stroke="#FFD43B" strokeWidth={3} opacity={0.6} />
        {/* 책가방 */}
        <SpotArt id="bag" poke={poke}>
          <Shadow cx={206} cy={424} rx={50} ry={9} o={0.28} />
          <path d="M176 346 q30 -34 60 0" stroke="#E67700" strokeWidth={7} fill="none" />
          <rect x={164} y={344} width={84} height={78} rx={22} fill="#FFD43B" />
          <rect x={164} y={344} width={84} height={30} rx={18} fill="#FCC419" />
          <rect x={178} y={386} width={56} height={28} rx={10} fill="#FAB005" />
          <rect x={196} y={392} width={20} height={5} rx={2.5} fill="#E67700" />
          <circle cx={186} cy={362} r={5} fill="#FF8787" />
          <rect x={172} y={350} width={10} height={4} rx={2} fill="#fff" opacity={0.6} />
          <Twinkle x={256} y={340} r={7} />
          <Twinkle x={160} y={334} r={5} delay={0.7} />
        </SpotArt>
      </Room>
      <rect x={140} y={24} width={120} height={8} rx={4} fill="#FFF9DB" opacity={0.9} />
      <Ambient lamp={[200, 120]} />
    </>
  );
}

/* ---------- 마음 정원: 온실 ---------- */

const G_HEART: Geom = { back: { x0: 44, y0: 50, x1: 356, y1: 284 }, vp: [200, 170] };

function Tulip({ x, y, c, k = 1 }: { x: number; y: number; c: string; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M0 0 V-24" stroke="#2F9E44" strokeWidth={3} />
      <path d="M0 -8 q-10 -4 -12 -14 q8 2 12 10" fill="#51CF66" />
      <path d="M-8 -30 q0 -12 8 -12 q8 0 8 12 q0 8 -8 8 q-8 0 -8 -8Z" fill={c} />
      <path d="M-3 -40 l3 6 l3 -6" fill={c} stroke="#fff" strokeOpacity={0.4} />
    </g>
  );
}

const CARDS = [
  { c: "#FFD43B", f: "😊" },
  { c: "#74C0FC", f: "😢" },
  { c: "#FF8787", f: "😠" },
  { c: "#B197FC", f: "😮" },
  { c: "#8CE99A", f: "😌" },
  { c: "#FFA8C5", f: "🥰" },
];

function HeartArt({ poke }: { poke: Poke }) {
  const g = G_HEART;
  const P = (x: number, y: number) => floorPt(g, x, y);
  return (
    <>
      <Room
        geom={g}
        floor="grass"
        pal={{ ceil: "#E6FCF5", wall: "#D0EBFF", side: "#D3F9D8", floor: "#69DB7C", floor2: "#B2F2BB", line: "#2F9E44", base: "#FFFFFF" }}
        wallDeco={
          <>
            {/* 유리 너머 하늘·언덕 */}
            <Window x={50} y={58} w={300} h={220} frame="#FFFFFF" />
            {/* 유리 틀 */}
            {[125, 200, 275].map((x) => (
              <rect key={x} x={x - 2} y={56} width={4} height={228} fill="#fff" />
            ))}
            <rect x={44} y={150} width={312} height={4} fill="#fff" />
          </>
        }
      >
        {/* 천장 유리 틀 */}
        {[0.15, 0.4, 0.6, 0.85].map((t) => {
          const xb = 44 + 312 * t;
          const a = ceilPt(g, xb, 50);
          const b2 = ceilPt(g, xb, -10);
          return <line key={t} x1={a[0]} y1={a[1]} x2={b2[0]} y2={b2[1]} stroke="#fff" strokeWidth={4} />;
        })}
        {/* 매달린 화분 */}
        {[70, 330].map((x, i) => (
          <g key={x} className={s.swing} style={{ animationDuration: `${4 + i}s` }}>
            <line x1={x} y1={0} x2={x} y2={40} stroke="#ADB5BD" strokeWidth={1.5} />
            <path d={`M${x - 14} 40 h28 l-4 16 h-20 Z`} fill="#E8590C" />
            <path d={`M${x - 10} 52 q-8 20 -4 34 M${x + 8} 52 q8 18 4 30`} stroke="#40C057" strokeWidth={3} fill="none" />
            <circle cx={x - 14} cy={86} r={4} fill="#F783AC" />
            <circle cx={x + 12} cy={82} r={4} fill="#FFD43B" />
          </g>
        ))}
        <LightBeam from={[[90, 60], [180, 60]]} to={[[60, 470], [220, 470]]} o={0.2} />
        {/* 돌길 */}
        {[0.15, 0.4, 0.7, 1.05].map((t, i) => {
          const y = 284 + (520 - 284) * t * 0.9;
          const [x] = P(200 + (i % 2 ? 14 : -14), y);
          const w = 14 + t * 46;
          return <ellipse key={t} cx={x} cy={y} rx={w} ry={w * 0.32} fill="#E9ECEF" stroke="#CED4DA" strokeWidth={2} />;
        })}
        {/* 감정 카드 나무 */}
        <SpotArt id="tree" poke={poke}>
          <Shadow cx={200} cy={278} rx={56} ry={8} o={0.25} />
          <path d="M192 280 q-2 -60 -6 -100 h28 q-4 40 -6 100 Z" fill="#A0673F" />
          <path d="M200 200 q-26 -10 -40 -34 M204 190 q24 -8 34 -30" stroke="#A0673F" strokeWidth={6} fill="none" strokeLinecap="round" />
          <circle cx={200} cy={124} r={54} fill="#69DB7C" />
          <circle cx={160} cy={146} r={34} fill="#51CF66" />
          <circle cx={242} cy={146} r={34} fill="#51CF66" />
          <circle cx={186} cy={98} r={30} fill="#8CE99A" />
          <circle cx={226} cy={104} r={26} fill="#8CE99A" opacity={0.8} />
          {CARDS.map((card, i) => {
            const cx = [162, 198, 236, 176, 222, 252][i];
            const cy = [134, 150, 130, 102, 96, 160][i];
            return (
              <g key={i} className={s.swing} style={{ animationDelay: `${i * 0.35}s`, animationDuration: `${2.4 + (i % 3) * 0.5}s` }}>
                <line x1={cx} y1={cy - 10} x2={cx} y2={cy - 2} stroke="#fff" strokeWidth={1.2} />
                <rect x={cx - 10} y={cy - 2} width={20} height={24} rx={4} fill={card.c} stroke="#fff" strokeWidth={2} />
                <text x={cx} y={cy + 15} textAnchor="middle" fontSize={11}>
                  {card.f}
                </text>
              </g>
            );
          })}
          <Twinkle x={150} y={92} r={6} />
          <Twinkle x={258} y={118} r={5} delay={1.1} />
        </SpotArt>
        {/* 나비 */}
        <SpotArt id="butterfly" poke={poke}>
          <g className={s.flutter}>
            <ellipse cx={322} cy={116} rx={12} ry={9} fill="#F783AC" />
            <ellipse cx={342} cy={116} rx={12} ry={9} fill="#F783AC" />
            <ellipse cx={324} cy={130} rx={8} ry={6} fill="#FFA8C5" />
            <ellipse cx={340} cy={130} rx={8} ry={6} fill="#FFA8C5" />
            <rect x={330} y={108} width={4} height={28} rx={2} fill="#5C4033" />
            <path d="M331 108 q-4 -8 -8 -9 M333 108 q4 -8 8 -9" stroke="#5C4033" strokeWidth={1.5} fill="none" />
          </g>
        </SpotArt>
        {/* 꽃밭 */}
        <SpotArt id="flowers" poke={poke}>
          <ellipse cx={72} cy={326} rx={56} ry={14} fill="#8D5B3A" />
          <ellipse cx={72} cy={322} rx={52} ry={11} fill="#A0673F" />
          {["#FF6B6B", "#FFD43B", "#F783AC", "#9775FA", "#FF922B", "#74C0FC"].map((c, i) => (
            <Tulip key={c} x={30 + i * 17} y={322 - (i % 2) * 4} c={c} k={0.95 + (i % 3) * 0.1} />
          ))}
        </SpotArt>
        {/* 쉼 벤치 */}
        <SpotArt id="bench" poke={poke}>
          <Shadow cx={204} cy={370} rx={58} ry={8} />
          <rect x={150} y={312} width={108} height={12} rx={5} fill="#C08552" />
          <rect x={150} y={328} width={108} height={8} rx={4} fill="#C08552" />
          <rect x={146} y={340} width={116} height={12} rx={5} fill="#D9A86C" />
          <rect x={158} y={350} width={7} height={18} fill="#8D5B3A" />
          <rect x={244} y={350} width={7} height={18} fill="#8D5B3A" />
          <path d="M196 318 c-4 -6 -12 -2 -8 4 l8 7 l8 -7 c4 -6 -4 -10 -8 -4Z" fill="#FF8FA3" />
        </SpotArt>
        {/* 물뿌리개 */}
        <SpotArt id="can" poke={poke}>
          <Shadow cx={334} cy={374} rx={34} ry={6} />
          <path d="M310 330 h44 l-4 42 h-36 Z" fill="#4DABF7" />
          <path d="M354 340 l22 -16 l4 4 l-20 18 Z" fill="#4DABF7" />
          <ellipse cx={378} cy={325} rx={5} ry={7} fill="#339AF0" transform="rotate(-40 378 325)" />
          <path d="M316 330 q16 -24 32 0" stroke="#339AF0" strokeWidth={5} fill="none" />
          <rect x={314} y={344} width={36} height={6} fill="#fff" opacity={0.35} />
        </SpotArt>
      </Room>
      <Ambient warm="#FFF3BF" lamp={[200, 180]} />
    </>
  );
}

/* ---------- 우리 집: 내 방 ---------- */

const G_HOME: Geom = { back: { x0: 40, y0: 30, x1: 360, y1: 284 }, vp: [200, 165] };

function HomeArt({ poke }: { poke: Poke }) {
  const g = G_HOME;
  return (
    <>
      <Room
        geom={g}
        floor="wood"
        pal={{ ceil: "#FFF8F0", wall: "#FFE8CC", side: "#FFD8A8", floor: "#C99561", floor2: "#E6BE8A", line: "#A47148", base: "#FFFFFF" }}
        wallDeco={
          <>
            {/* 벽지 별무늬 */}
            {Array.from({ length: 24 }, (_, i) => (
              <circle key={i} cx={52 + (i % 8) * 42 + (Math.floor(i / 8) % 2) * 21} cy={46 + Math.floor(i / 8) * 76} r={3} fill="#FFC078" opacity={0.6} />
            ))}
            <SpotArt id="curtain" poke={poke}>
              <Window x={98} y={104} w={84} h={88} curtain="#74C0FC" />
            </SpotArt>
            <SpotArt id="clock" poke={poke}>
              <circle cx={212} cy={76} r={26} fill="#FF8FA3" />
              <circle cx={212} cy={76} r={20} fill="#fff" />
              {[0, 1, 2, 3].map((i) => (
                <rect key={i} x={211} y={58} width={2} height={5} fill="#868E96" transform={`rotate(${i * 90} 212 76)`} />
              ))}
              <line x1={212} y1={76} x2={212} y2={64} stroke="#2B2140" strokeWidth={3} strokeLinecap="round" />
              <line x1={212} y1={76} x2={222} y2={80} stroke="#2B2140" strokeWidth={2.5} strokeLinecap="round" />
              <line className={s.spin} style={{ transformOrigin: "212px 76px" }} x1={212} y1={78} x2={212} y2={60} stroke="#FA5252" strokeWidth={1.2} />
              <circle cx={212} cy={76} r={2.5} fill="#2B2140" />
            </SpotArt>
            {/* 선반: 액자·트로피 */}
            <rect x={206} y={148} width={60} height={6} rx={3} fill="#C08552" />
            <rect x={212} y={124} width={22} height={24} rx={3} fill="#fff" stroke="#FFC078" strokeWidth={3} />
            <circle cx={223} cy={137} r={5} fill="#FFA8C5" />
            <path d="M244 132 h14 v6 q0 8 -7 8 q-7 0 -7 -8 Z" fill="#FFD43B" />
            <rect x={249} y={146} width={4} height={3} fill="#FAB005" />
          </>
        }
      >
        <LightBeam from={[[98, 192], [182, 192]]} to={[[120, 470], [270, 470]]} />
        {/* 러그 */}
        <ellipse cx={210} cy={410} rx={150} ry={46} fill="#B2F2BB" />
        <ellipse cx={210} cy={410} rx={134} ry={38} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="10 7" />
        {/* 침대 */}
        <SpotArt id="bed" poke={poke}>
          <Shadow cx={92} cy={352} rx={82} ry={10} o={0.25} />
          <rect x={30} y={214} width={122} height={70} rx={18} fill="#B197FC" />
          <rect x={38} y={222} width={106} height={14} rx={7} fill="#fff" opacity={0.3} />
          <polygon points={poly([[34, 268], [150, 268], [166, 330], [18, 330]])} fill="#fff" />
          <polygon points={poly([[30, 290], [154, 290], [170, 340], [14, 340]])} fill="#FFA8C5" />
          {Array.from({ length: 6 }, (_, i) => (
            <circle key={i} cx={40 + i * 22} cy={312 + (i % 2) * 8} r={4} fill="#fff" opacity={0.7} />
          ))}
          <rect x={14} y={338} width={156} height={12} rx={4} fill="#9775FA" />
          <ellipse cx={92} cy={270} rx={34} ry={10} fill="#FFF9DB" stroke="#FFE066" strokeWidth={2} />
          <Twinkle x={160} y={240} r={7} />
          <Twinkle x={26} y={258} r={5} delay={0.9} />
        </SpotArt>
        {/* 옷장 */}
        <SpotArt id="closet" poke={poke}>
          <Shadow cx={330} cy={288} rx={56} ry={8} o={0.25} />
          <rect x={282} y={100} width={92} height={186} rx={8} fill="#F08C5A" />
          <rect x={288} y={108} width={39} height={170} rx={5} fill="#FFA94D" />
          <rect x={329} y={108} width={39} height={170} rx={5} fill="#FFA94D" />
          <circle cx={322} cy={196} r={4} fill="#FFE066" />
          <circle cx={334} cy={196} r={4} fill="#FFE066" />
          <path d="M298 132 h20 M298 140 h20" stroke="#fff" strokeOpacity={0.4} strokeWidth={3} strokeLinecap="round" />
          {/* 문틈으로 보이는 모자·목도리 */}
          <path d="M340 104 q8 -16 22 -8 l-2 10 Z" fill="#FF6B8B" />
          <rect x={326} y={240} width={5} height={32} rx={2} fill="#4DABF7" />
          <Twinkle x={376} y={110} r={7} />
          <Twinkle x={286} y={150} r={5} delay={1.1} />
        </SpotArt>
        {/* 장난감 상자 */}
        <SpotArt id="toys" poke={poke}>
          <Shadow cx={218} cy={428} rx={50} ry={8} />
          <circle cx={196} cy={370} r={13} fill="#FF6B6B" />
          <path d="M184 368 q12 6 24 0" stroke="#fff" strokeWidth={3} fill="none" />
          <circle cx={236} cy={366} r={12} fill="#C08552" />
          <circle cx={228} cy={356} r={5} fill="#C08552" />
          <circle cx={244} cy={356} r={5} fill="#C08552" />
          <circle cx={232} cy={364} r={1.6} fill="#2B2140" />
          <circle cx={240} cy={364} r={1.6} fill="#2B2140" />
          <rect x={210} y={360} width={14} height={14} rx={2} fill="#69DB7C" />
          <rect x={178} y={378} width={80} height={46} rx={6} fill="#4DABF7" />
          <rect x={178} y={378} width={80} height={10} rx={5} fill="#74C0FC" />
          <path d="M206 398 l6 6 l12 -12" stroke="#fff" strokeWidth={3} fill="none" opacity={0.6} />
        </SpotArt>
      </Room>
      <PendantLamp x={200} y={0} len={6} color="#FFE066" />
      <Ambient lamp={[210, 300]} />
    </>
  );
}

export const ROOM_ART: Record<InsideId, RoomArt> = {
  school: { Art: SchoolArt, host: { x: 345, y: 506, size: 124 }, pet: { x: 58, y: 514, size: 104 } },
  library: { Art: LibraryArt, host: { x: 340, y: 506, size: 124 }, pet: { x: 60, y: 514, size: 104 } },
  radio: { Art: RadioArt, host: { x: 346, y: 510, size: 118 }, pet: { x: 58, y: 514, size: 104 } },
  quest: { Art: QuestArt, host: { x: 342, y: 508, size: 122 }, pet: { x: 58, y: 514, size: 104 } },
  bus: { Art: BusArt, host: { x: 344, y: 510, size: 122 }, pet: { x: 60, y: 514, size: 104 } },
  heart: { Art: HeartArt, host: { x: 344, y: 506, size: 118 }, pet: { x: 60, y: 514, size: 104 } },
  home: { Art: HomeArt, host: { x: 336, y: 510, size: 132 } },
};
