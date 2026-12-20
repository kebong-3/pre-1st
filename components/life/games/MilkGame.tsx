"use client";

import { motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import LifeShell, { useLifeSteps } from "../LifeShell";
import { HoldButton, Meter, SvgHint, TargetGlow, inRect, useSvgDrag } from "../kit";
import { LIFE_BY_ID } from "@/lib/life";
import { playSfx } from "@/lib/sfx";
import { PetFace } from "./common";

const game = LIFE_BY_ID.get("milk")!;
const BASKET: [number, number, number, number] = [250, 330, 130, 90];

/**
 * 우유팩 열기(학교 200mL 지붕 모양 팩).
 * 0 여는 곳 찾기 → 1·2 날개 펴기 → 3 가운데 쏙(입 만들기) → 4 마시기 → 5 납작하게 → 6 바구니에
 */
export default function MilkGame({ onAgain }: { onAgain: () => void }) {
  const flow = useLifeSteps(game);
  const s = flow.step;
  const svg = useRef<SVGSVGElement>(null);
  /** "여는 곳"이 오른쪽(1) / 왼쪽(-1) 끝에 있음: 판마다 바뀜 */
  const [side] = useState(() => (Math.random() < 0.5 ? 1 : -1));
  const [wrongTap, setWrongTap] = useState(0);
  const [wingL, setWingL] = useState(0);
  const [wingR, setWingR] = useState(0);
  const [spout, setSpout] = useState(0);
  const [milk, setMilk] = useState(1);
  const [flat, setFlat] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [inBasket, setInBasket] = useState(false);

  const wingLDrag = useSvgDrag(svg, {
    disabled: s !== 1,
    tap: { dx: -70, dy: 0 },
    onMove: ({ dx }) => setWingL((w) => Math.max(w, Math.min(1, -dx / 70))),
    onEnd: ({ dx }) => {
      const t = Math.max(wingL, Math.min(1, -dx / 70));
      if (t > 0.7) {
        setWingL(1);
        playSfx("pop");
        flow.next();
      }
    },
  });
  const wingRDrag = useSvgDrag(svg, {
    disabled: s !== 2,
    tap: { dx: 70, dy: 0 },
    onMove: ({ dx }) => setWingR((w) => Math.max(w, Math.min(1, dx / 70))),
    onEnd: ({ dx }) => {
      const t = Math.max(wingR, Math.min(1, dx / 70));
      if (t > 0.7) {
        setWingR(1);
        playSfx("pop");
        flow.next();
      }
    },
  });
  const spoutDrag = useSvgDrag(svg, {
    disabled: s !== 3,
    tap: { dx: 0, dy: 60 },
    onMove: ({ dy }) => setSpout((v) => Math.max(v, Math.min(1, dy / 60))),
    onEnd: ({ dy }) => {
      const t = Math.max(spout, Math.min(1, dy / 60));
      if (t > 0.7) {
        setSpout(1);
        playSfx("jump");
        flow.next();
      }
    },
  });
  const cartonDrag = useSvgDrag(svg, {
    disabled: s !== 6 || inBasket,
    tap: "pick",
    onMove: ({ dx, dy }) => setPos({ x: dx, y: dy }),
    onEnd: (p) => {
      if (inRect(p, BASKET, 55)) {
        setInBasket(true);
        playSfx("drum");
        flow.next();
      } else {
        setPos({ x: 0, y: 0 });
        flow.miss("다 먹은 우유갑은 오른쪽 우유 바구니에 넣어 보자.");
      }
    },
  });

  const help = () => {
    if (s === 0) tapSide(side);
    else if (s === 1) {
      setWingL(1);
      flow.next();
    } else if (s === 2) {
      setWingR(1);
      flow.next();
    } else if (s === 3) {
      setSpout(1);
      flow.next();
    } else if (s === 4) {
      setMilk(0);
      flow.next();
    } else if (s === 5) {
      setFlat(3);
      flow.next();
    } else if (s === 6) {
      setInBasket(true);
      flow.next();
    }
  };

  function tapSide(which: number) {
    if (s !== 0) return;
    if (which === side) {
      playSfx("ding");
      flow.next(1300);
    } else {
      setWrongTap((n) => n + 1);
      flow.miss("이쪽은 꽁꽁 붙어 있네. 글자가 있는 쪽을 찾아볼까?");
    }
  }

  const endView = s >= 1;
  const squish = 1 - flat * 0.22;
  const hint = useMemo((): { from: [number, number]; to?: [number, number] } | null => {
    if (s === 0) return { from: [200 + side * 70, 150] };
    if (s === 1) return { from: [178, 190], to: [110, 190] };
    if (s === 2) return { from: [222, 190], to: [290, 190] };
    if (s === 3) return { from: [200, 200], to: [200, 260] };
    if (s === 5) return { from: [200, 300] };
    if (s === 6) return { from: [200, 300], to: [315, 370] };
    return null;
  }, [s, side]);

  return (
    <LifeShell game={game} flow={flow} onHelp={help} onAgain={onAgain} bg="from-amber-50 to-orange-100">
      <svg ref={svg} viewBox="0 0 400 470" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="책상 위 우유팩">
        {/* 교실 벽과 책상 */}
        <rect x={0} y={0} width={400} height={360} fill="#FFF8E7" />
        <rect x={20} y={30} width={140} height={90} rx={8} fill="#2F6B4F" stroke="#B5835A" strokeWidth={8} />
        <text x={90} y={85} textAnchor="middle" fontSize={22} fill="#fff" fontFamily="var(--font-display)">
          우유 시간
        </text>
        <rect x={0} y={360} width={400} height={110} fill="#E3B47B" />
        <rect x={0} y={360} width={400} height={10} fill="#C9935A" />

        {/* 우유 바구니 */}
        <g opacity={s >= 5 ? 1 : 0.35}>
          <rect x={BASKET[0]} y={BASKET[1] + 20} width={BASKET[2]} height={BASKET[3] - 20} rx={10} fill="#4DABF7" />
          {Array.from({ length: 5 }, (_, i) => (
            <rect key={i} x={BASKET[0] + 12 + i * 23} y={BASKET[1] + 30} width={10} height={BASKET[3] - 40} rx={4} fill="#339AF0" />
          ))}
          <text x={BASKET[0] + BASKET[2] / 2} y={BASKET[1] + 14} textAnchor="middle" fontSize={17} fill="#1C7ED6" fontFamily="var(--font-display)">
            우유 바구니
          </text>
          {inBasket && <rect x={BASKET[0] + 40} y={BASKET[1] + 22} width={50} height={18} rx={4} fill="#fff" stroke="#74C0FC" />}
        </g>

        {!inBasket && (
          <g transform={`translate(${pos.x} ${pos.y})`} {...(s === 6 ? cartonDrag : {})}>
            <motion.g
              key={endView ? "end" : "side"}
              initial={{ scaleX: 0.2, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1, scaleY: squish }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              style={{ originX: "200px", originY: "380px" }}
              onClick={() => {
                if (s !== 5) return;
                playSfx("crack");
                const n = flat + 1;
                setFlat(n);
                if (n >= 3) flow.next();
              }}
            >
              {endView ? <CartonEnd wingL={wingL} wingR={wingR} spout={spout} wingLDrag={wingLDrag} wingRDrag={wingRDrag} spoutDrag={spoutDrag} step={s} /> : <CartonSide side={side} wrong={wrongTap} onTap={tapSide} />}
            </motion.g>
          </g>
        )}

        {s === 6 && !inBasket && <TargetGlow rect={BASKET} />}
        {hint && <SvgHint from={hint.from} to={hint.to} resetKey={`${s}-${wrongTap}`} delay={s === 0 ? 7 : 5} />}
      </svg>

      {/* 마시기 */}
      {s === 4 && (
        <div className="absolute inset-x-4 bottom-2 z-30 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl" aria-hidden>
              🥛
            </span>
            <Meter t={milk} color="from-sky-100 to-white" label="남은 우유" />
          </div>
          <HoldButton
            seconds={2.4}
            label="꿀꺽꿀꺽 마시기, 꾹 누르고 있기"
            onProgress={(t) => {
              setMilk(1 - t);
              if (Math.round(t * 10) % 3 === 0) playSfx("nom");
            }}
            onDone={() => flow.next()}
            className="w-full"
          >
            꾹 누르고 꿀꺽꿀꺽 😋
          </HoldButton>
        </div>
      )}
      {s >= 4 && <PetFace className="absolute bottom-28 left-3 z-20" mood={s === 4 ? "happy" : "cheer"} mustache={s >= 5} />}
    </LifeShell>
  );
}

type DragH = ReturnType<typeof useSvgDrag>;

/** 옆에서 본 우유팩: 지붕 양 끝 중 '여는 곳' 쪽을 톡 */
function CartonSide({ side, wrong, onTap }: { side: number; wrong: number; onTap: (s: number) => void }) {
  return (
    <motion.g animate={wrong ? { rotate: [0, -3, 3, -2, 0] } : {}} key={wrong} transition={{ duration: 0.4 }} style={{ originX: "200px", originY: "380px" }}>
      {/* 몸통 */}
      <rect x={110} y={200} width={180} height={180} rx={6} fill="#fff" stroke="#CED4DA" strokeWidth={3} />
      <rect x={110} y={300} width={180} height={50} fill="#74C0FC" />
      <circle cx={150} cy={240} r={14} fill="#343A40" opacity={0.85} />
      <circle cx={250} cy={260} r={10} fill="#343A40" opacity={0.85} />
      <text x={200} y={333} textAnchor="middle" fontSize={26} fill="#fff" fontFamily="var(--font-display)">
        우유 200mL
      </text>
      {/* 지붕(비스듬한 면)과 위 날개 */}
      <polygon points="110,200 290,200 270,150 130,150" fill="#F1F3F5" stroke="#CED4DA" strokeWidth={3} />
      <rect x={124} y={132} width={152} height={20} rx={3} fill="#E9ECEF" stroke="#CED4DA" strokeWidth={3} />
      {/* 여는 곳 표시 */}
      <g transform={`translate(${200 + side * 48} 178)`}>
        <rect x={-38} y={-16} width={76} height={30} rx={8} fill="#FFE066" />
        <text x={0} y={6} textAnchor="middle" fontSize={17} fill="#E8590C" fontFamily="var(--font-display)">
          {side > 0 ? "여는 곳 ▶" : "◀ 여는 곳"}
        </text>
        <motion.text x={side * 48} y={-14} fontSize={20} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.4, repeat: Infinity }}>
          ✨
        </motion.text>
      </g>
      {/* 큰 터치 영역: 왼쪽 끝 / 오른쪽 끝 */}
      <rect x={70} y={110} width={130} height={110} fill="transparent" onClick={() => onTap(-1)} role="button" aria-label="왼쪽 끝" style={{ cursor: "pointer" }} />
      <rect x={200} y={110} width={130} height={110} fill="transparent" onClick={() => onTap(1)} role="button" aria-label="오른쪽 끝" style={{ cursor: "pointer" }} />
    </motion.g>
  );
}

/** 여는 쪽에서 본 우유팩: 날개 두 개, 가운데 세모(입) */
function CartonEnd({ wingL, wingR, spout, wingLDrag, wingRDrag, spoutDrag, step }: { wingL: number; wingR: number; spout: number; wingLDrag: DragH; wingRDrag: DragH; spoutDrag: DragH; step: number }) {
  return (
    <g>
      <rect x={135} y={220} width={130} height={160} rx={6} fill="#fff" stroke="#CED4DA" strokeWidth={3} />
      <rect x={135} y={300} width={130} height={44} fill="#74C0FC" />
      <text x={200} y={329} textAnchor="middle" fontSize={20} fill="#fff" fontFamily="var(--font-display)">
        우유
      </text>
      {/* 지붕 모양(뒤) */}
      <polygon points="135,220 265,220 200,150" fill="#E9ECEF" stroke="#CED4DA" strokeWidth={3} />
      <rect x={193} y={128} width={14} height={26} fill="#E9ECEF" stroke="#CED4DA" strokeWidth={3} />
      {/* 가운데 세모(접혀 들어간 면): 밀면 앞으로 나와 입이 된다 */}
      {spout < 1 ? (
        <g {...spoutDrag} transform={`translate(0 ${spout * 18})`}>
          <polygon points="152,220 248,220 200,165" fill="#FFF3BF" stroke="#FAB005" strokeWidth={3} />
          <text x={200} y={210} textAnchor="middle" fontSize={14} fill="#E8590C" fontFamily="var(--font-display)">
            여는 곳
          </text>
          {step === 3 && <rect x={140} y={150} width={120} height={110} fill="transparent" />}
        </g>
      ) : (
        <motion.g initial={{ scale: 0.4 }} animate={{ scale: 1 }} style={{ originX: "200px", originY: "220px" }}>
          <polygon points="160,220 240,220 200,262" fill="#FFF3BF" stroke="#FAB005" strokeWidth={3} />
          <ellipse cx={200} cy={222} rx={26} ry={7} fill="#495057" />
        </motion.g>
      )}
      {/* 왼쪽 날개 */}
      <g transform={`rotate(${-wingL * 55} 135 220)`} {...wingLDrag}>
        <polygon points="135,220 200,220 200,150" fill="#D0EBFF" stroke="#4DABF7" strokeWidth={3} />
        <line x1={150} y1={214} x2={196} y2={165} stroke="#74C0FC" strokeWidth={2} strokeDasharray="5 4" />
        {step === 1 && <rect x={110} y={140} width={95} height={95} fill="transparent" />}
      </g>
      {/* 오른쪽 날개 */}
      <g transform={`rotate(${wingR * 55} 265 220)`} {...wingRDrag}>
        <polygon points="265,220 200,220 200,150" fill="#D0EBFF" stroke="#4DABF7" strokeWidth={3} />
        <line x1={250} y1={214} x2={204} y2={165} stroke="#74C0FC" strokeWidth={2} strokeDasharray="5 4" />
        {step === 2 && <rect x={195} y={140} width={95} height={95} fill="transparent" />}
      </g>
      {/* 화살표 안내 */}
      {step === 1 && <Arrow x={95} y={200} dir={-1} />}
      {step === 2 && <Arrow x={305} y={200} dir={1} />}
      {step === 3 && (
        <g transform="translate(200 290)">
          <motion.text x={0} y={0} textAnchor="middle" fontSize={34} animate={{ y: [-8, 8, -8] }} transition={{ duration: 1, repeat: Infinity }}>
            ⬇️
          </motion.text>
        </g>
      )}
    </g>
  );
}

function Arrow({ x, y, dir }: { x: number; y: number; dir: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.text x={0} y={0} textAnchor="middle" fontSize={34} animate={{ x: [0, dir * 16, 0] }} transition={{ duration: 1, repeat: Infinity }}>
        {dir < 0 ? "⬅️" : "➡️"}
      </motion.text>
    </g>
  );
}
