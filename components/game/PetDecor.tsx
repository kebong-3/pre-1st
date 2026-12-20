"use client";

import type { BgKind, GlassesKind, HatShape, NeckKind, PetLook } from "@/lib/decor";
import type { Stage } from "@/lib/pet";
import type { Paint } from "./Pet";

/* ---------------- 모자 ---------------- */

/** 키가 커서 새싹을 가리는 모자 */
export const TALL_HATS: HatShape[] = ["party", "chef", "nightcap"];

export function HatLayer({ look, stage, paint, goldFill }: { look?: PetLook; stage: Stage; paint: Paint; goldFill: string }) {
  const { flat, sil } = paint;
  const shape = look?.hat?.shape ?? "cap";
  const top = look?.hat?.top;
  const rim = look?.hat?.rim ?? "#FFB000";

  switch (shape) {
    case "beanie":
      return (
        <g>
          <path d="M66 100 C64 46 176 46 174 100Z" fill={flat(top ?? "#FF8FA3")} />
          <path d="M62 92 Q120 80 178 92 L178 106 Q120 94 62 106Z" fill={flat(rim)} />
          {!sil && (
            <g stroke="#fff" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round">
              {[74, 92, 110, 128, 146, 164].map((x) => (
                <path key={x} d={`M${x} ${92 - Math.abs(120 - x) * -0.02} l0 9`} />
              ))}
              <path d="M84 70 Q100 60 112 64" fill="none" />
            </g>
          )}
        </g>
      );
    case "flower":
      return (
        <g>
          <path d="M66 94 Q120 70 174 94" stroke={flat("#4CB85C")} strokeWidth="5" fill="none" strokeLinecap="round" />
          {[
            [70, 92, "#FF8FB1"],
            [94, 81, "#FFD43B"],
            [120, 77, top ?? "#FF6B8B"],
            [146, 81, "#B197FC"],
            [170, 92, "#FF8FB1"],
          ].map(([x, y, c]) => (
            <g key={x as number} transform={`translate(${x} ${y})`}>
              {[0, 72, 144, 216, 288].map((d) => (
                <ellipse key={d} cx="0" cy="-6" rx="4.6" ry="6.5" fill={flat(c as string)} transform={`rotate(${d})`} />
              ))}
              <circle r="3.6" fill={flat("#FFB000")} />
            </g>
          ))}
        </g>
      );
    case "party": {
      // 꼬깔모자: 고깔 + 줄무늬 두 줄 + 방울
      const band = (f0: number, f1: number) => `M${96 + 30 * f0} ${92 - 64 * f0} L${144 - 18 * f0} ${92 - 64 * f0} L${144 - 18 * f1} ${92 - 64 * f1} L${96 + 30 * f1} ${92 - 64 * f1}Z`;
      return (
        <g>
          <path d="M96 92 L126 28 L144 92 Q120 98 96 92Z" fill={flat(top ?? "#FF8FB1")} strokeLinejoin="round" />
          <path d={band(0.22, 0.36)} fill={flat(rim)} />
          <path d={band(0.55, 0.68)} fill={flat(rim)} />
          <circle cx="126" cy="26" r="9" fill={flat("#ffffff")} stroke={sil ? "none" : "#E9E2F2"} strokeWidth="1.5" />
          {!sil && <path d="M106 80 L118 52" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" />}
        </g>
      );
    }
    case "antlers":
      return (
        <g>
          <g stroke={flat("#A0703C")} strokeWidth="7" strokeLinecap="round" fill="none">
            <path d="M88 84 L76 46 M80 58 L64 50 M78 50 L88 36" />
            <path d="M152 84 L164 46 M160 58 L176 50 M162 50 L152 36" />
          </g>
          <path d="M70 94 Q120 70 170 94" stroke={flat("#E8505B")} strokeWidth="7" fill="none" strokeLinecap="round" />
          {!sil && <circle cx="150" cy="82" r="6" fill="#FFC93C" stroke="#E09B00" strokeWidth="1.5" />}
        </g>
      );
    case "ribbon":
      return (
        <g transform="translate(150 86) rotate(14)">
          <path d="M0 0 L-24 -14 Q-28 0 -24 14Z" fill={flat(top ?? "#FF6B8B")} />
          <path d="M0 0 L24 -14 Q28 0 24 14Z" fill={flat(top ?? "#FF6B8B")} />
          <circle r="7" fill={flat(rim)} />
          {!sil && <path d="M-18 -6 L-8 -2" stroke="#fff" strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" />}
        </g>
      );
    case "straw":
      return (
        <g>
          <ellipse cx="120" cy="94" rx="72" ry="15" fill={flat("#F5D78E")} />
          <path d="M80 94 C80 56 160 56 160 94Z" fill={flat(top ?? "#F2C76B")} />
          <path d="M81 86 Q120 78 159 86 L160 94 Q120 86 80 94Z" fill={flat(rim)} />
          {!sil && <path d="M62 96 Q120 106 178 96" stroke="#E0B85C" strokeWidth="2" fill="none" />}
        </g>
      );
    case "detective":
      // 탐정 모자: 체크무늬 둥근 모자 + 앞뒤 챙 + 꼭대기 리본
      return (
        <g>
          <path d="M70 94 C70 50 170 50 170 94Z" fill={flat(top ?? "#B07A4F")} />
          {!sil && (
            <g stroke={rim} strokeOpacity="0.55" strokeWidth="3" fill="none">
              <path d="M96 60 Q92 78 92 94" />
              <path d="M120 54 L120 94" />
              <path d="M144 60 Q148 78 148 94" />
              <path d="M76 76 Q120 66 164 76" />
            </g>
          )}
          <path d="M78 92 Q120 112 162 92 Q120 100 78 92Z" fill={flat(rim)} />
          <path d="M68 90 Q60 96 58 104 Q66 100 74 96Z" fill={flat(rim)} />
          <path d="M172 90 Q180 96 182 104 Q174 100 166 96Z" fill={flat(rim)} />
          <g transform="translate(120 54)">
            <ellipse cx="-8" cy="0" rx="8" ry="5" fill={flat(rim)} />
            <ellipse cx="8" cy="0" rx="8" ry="5" fill={flat(rim)} />
            <circle r="3.5" fill={flat(top ?? "#B07A4F")} />
          </g>
          {!sil && <ellipse cx="96" cy="68" rx="10" ry="5" fill="#fff" opacity="0.35" transform="rotate(-18 96 68)" />}
        </g>
      );
    case "chef":
      // 요리사 모자: 띠 + 몽실몽실 세 덩이
      return (
        <g>
          <circle cx="94" cy="62" r="22" fill={flat("#ffffff")} stroke={sil ? "none" : "#DDD5EA"} strokeWidth="2" />
          <circle cx="146" cy="62" r="22" fill={flat("#ffffff")} stroke={sil ? "none" : "#DDD5EA"} strokeWidth="2" />
          <circle cx="120" cy="46" r="27" fill={flat("#ffffff")} stroke={sil ? "none" : "#DDD5EA"} strokeWidth="2" />
          <rect x="80" y="70" width="80" height="26" rx="6" fill={flat("#ffffff")} stroke={sil ? "none" : "#DDD5EA"} strokeWidth="2" />
          {!sil && <path d="M84 84 L156 84" stroke="#F2E9FB" strokeWidth="3" />}
        </g>
      );
    case "nurse":
      // 보건실 모자: 작은 흰 모자 + 하트
      return (
        <g>
          <path d="M78 94 L88 62 Q120 54 152 62 L162 94 Q120 86 78 94Z" fill={flat("#ffffff")} stroke={sil ? "none" : "#DDD5EA"} strokeWidth="2" strokeLinejoin="round" />
          <path transform="translate(120 74) scale(0.9)" d="M0 9 C-14 -1 -10 -13 0 -5 C10 -13 14 -1 0 9Z" fill={flat(rim)} />
        </g>
      );
    case "nightcap":
      // 잠꼬깔: 옆으로 축 늘어진 고깔 + 털 방울
      return (
        <g>
          <path d="M72 94 C74 46 146 26 184 70 C190 80 192 92 188 100 C176 80 156 74 166 94Z" fill={flat(top ?? "#5C7CFA")} strokeLinejoin="round" />
          {!sil && (
            <g fill="#fff" opacity="0.8">
              <circle cx="100" cy="66" r="3" />
              <circle cx="132" cy="52" r="2.5" />
              <circle cx="158" cy="62" r="2.5" />
              <circle cx="118" cy="80" r="2" />
            </g>
          )}
          <path d="M66 94 Q120 82 172 94 L172 104 Q120 92 66 104Z" fill={flat("#ffffff")} />
          <circle cx="188" cy="104" r="10" fill={flat(rim)} />
        </g>
      );
    case "crown":
      return (
        <g>
          <path d="M86 94 L90 60 L106 78 L120 54 L134 78 L150 60 L154 94Z" fill={goldFill} stroke={flat("#E09B00")} strokeWidth="2" strokeLinejoin="round" />
          {!sil && (
            <g>
              <circle cx="120" cy="84" r="5.5" fill="#FF6B8B" />
              <circle cx="102" cy="86" r="4" fill="#4DABF7" />
              <circle cx="138" cy="86" r="4" fill="#69DB7C" />
              <circle cx="90" cy="60" r="3.4" fill="#FFF3B0" />
              <circle cx="120" cy="54" r="3.4" fill="#FFF3B0" />
              <circle cx="150" cy="60" r="3.4" fill="#FFF3B0" />
            </g>
          )}
        </g>
      );
    default:
      return (
        <g>
          <path d="M70 92 C70 52 170 52 170 92 C150 84 90 84 70 92Z" fill={top ? flat(top) : goldFill} />
          <path d="M62 94 C90 82 150 82 178 94 C178 100 172 104 166 102 C140 94 100 94 74 102 C68 104 62 100 62 94Z" fill={flat(rim)} />
          {!sil && <ellipse cx="100" cy="66" rx="14" ry="6" fill="#fff" opacity="0.55" transform="rotate(-15 100 66)" />}
          {stage === 4 && <circle cx="120" cy="70" r="9" fill={flat("#FF7A59")} />}
        </g>
      );
  }
}

/** 머리 꼭대기를 덮는 모자인지(덮으면 고양이·곰 귀를 옆으로 비킨다) */
export function hatCoversHead(look: PetLook | undefined, stage: Stage): boolean {
  const shape = look?.hat?.shape ?? (stage >= 3 ? "cap" : undefined);
  return shape === "cap" || shape === "beanie" || shape === "straw" || shape === "crown" || shape === "detective" || shape === "chef" || shape === "nurse" || shape === "nightcap";
}

/** 새싹이 돋는 높이 */
export function sproutBase(look: PetLook | undefined, stage: Stage): number {
  const shape = look?.hat?.shape ?? (stage >= 3 ? "cap" : undefined);
  if (shape === "cap" || shape === "straw") return 60;
  if (shape === "beanie") return 60;
  if (shape === "crown") return 58;
  if (shape === "detective" || shape === "nurse") return 56;
  return 76;
}

/* ---------------- 안경·목 ---------------- */

const STAR = "M0 -15 L4.4 -5 L15 -4.6 L7 2.6 L9.4 13.4 L0 7.6 L-9.4 13.4 L-7 2.6 L-15 -4.6 L-4.4 -5Z";
const HEART = "M0 13 C-22 -2 -14 -20 0 -9 C14 -20 22 -2 0 13Z";

export function Accessories({ look }: { look?: PetLook }) {
  return (
    <g>
      {look?.neck && <Neck kind={look.neck} />}
      {look?.glasses && <Glasses kind={look.glasses} />}
    </g>
  );
}

function Glasses({ kind }: { kind: GlassesKind }) {
  if (kind === "star")
    return (
      <g>
        {[95, 145].map((x) => (
          <path key={x} d={STAR} transform={`translate(${x} 139) scale(1.25)`} fill="#FFE066" fillOpacity="0.35" stroke="#F5A700" strokeWidth="2.6" strokeLinejoin="round" />
        ))}
        <path d="M112 134 Q120 129 128 134" stroke="#F5A700" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    );
  if (kind === "heart")
    return (
      <g>
        {[95, 145].map((x) => (
          <path key={x} d={HEART} transform={`translate(${x} 138) scale(1.05)`} fill="#FF8FB1" fillOpacity="0.3" stroke="#F0679A" strokeWidth="3" strokeLinejoin="round" />
        ))}
        <path d="M113 134 Q120 130 127 134" stroke="#F0679A" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    );
  return (
    <g fill="#fff" fillOpacity="0.15" stroke="#3B2F5C" strokeWidth="3.4">
      <circle cx="95" cy="138" r="17" />
      <circle cx="145" cy="138" r="17" />
      <path d="M112 136 Q120 130 128 136" fill="none" strokeLinecap="round" />
      <path d="M78 134 L66 128" strokeLinecap="round" />
      <path d="M162 134 L174 128" strokeLinecap="round" />
    </g>
  );
}

function Neck({ kind }: { kind: NeckKind }) {
  if (kind === "bowtie")
    return (
      <g transform="translate(120 180)">
        <path d="M0 0 L-18 -10 Q-22 0 -18 10Z" fill="#FF5C7A" stroke="#D93D5D" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M0 0 L18 -10 Q22 0 18 10Z" fill="#FF5C7A" stroke="#D93D5D" strokeWidth="1.8" strokeLinejoin="round" />
        <rect x="-5" y="-5" width="10" height="10" rx="3" fill="#D93D5D" />
        {[[-11, -2], [11, 2]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="2" fill="#fff" opacity="0.8" />
        ))}
      </g>
    );
  if (kind === "kerchief")
    return (
      <g>
        <path d="M86 172 Q120 182 154 172 L120 202Z" fill="#FFD43B" stroke="#E0A800" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="118" cy="184" r="3" fill="#fff" opacity="0.8" />
        <circle cx="130" cy="180" r="2.4" fill="#fff" opacity="0.8" />
      </g>
    );
  return (
    <g>
      <path d="M72 168 Q120 186 168 168 L170 180 Q120 198 70 180Z" fill="#FF6B6B" stroke="#D94848" strokeWidth="2" strokeLinejoin="round" />
      <path d="M84 178 L78 210 L94 208 L96 182Z" fill="#FF6B6B" stroke="#D94848" strokeWidth="2" strokeLinejoin="round" />
      <g stroke="#fff" strokeOpacity="0.6" strokeWidth="2.4">
        <path d="M100 178 L104 186" />
        <path d="M120 181 L120 190" />
        <path d="M140 178 L136 186" />
      </g>
    </g>
  );
}

/* ---------------- 배경 무대 ---------------- */

export function Backdrop({ kind, uid }: { kind?: BgKind; uid: string }) {
  const clip = `bdclip-${uid}`;
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <circle cx="120" cy="124" r="116" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`} opacity="0.95">
        <BackdropScene kind={kind ?? "meadow"} />
      </g>
      <circle cx="120" cy="124" r="116" fill="none" stroke="#fff" strokeWidth="5" opacity="0.9" />
    </g>
  );
}

function BackdropScene({ kind }: { kind: BgKind }) {
  switch (kind) {
    case "classroom":
      return (
        <g>
          <rect width="240" height="240" fill="#FFF4E0" />
          <rect x="34" y="34" width="120" height="70" rx="6" fill="#2F6B4F" stroke="#B98A60" strokeWidth="6" />
          <path d="M48 60 L70 60 M48 74 L88 74" stroke="#fff" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" />
          <text x="112" y="76" fontSize="20" fill="#fff" fillOpacity="0.8" fontFamily="sans-serif" fontWeight="700">
            가
          </text>
          <rect x="168" y="38" width="44" height="54" rx="6" fill="#BDE6FF" stroke="#fff" strokeWidth="5" />
          <path d="M190 38 L190 92 M168 65 L212 65" stroke="#fff" strokeWidth="3" />
          <rect y="176" width="240" height="64" fill="#E9C38F" />
          <path d="M0 176 L240 176" stroke="#D4A86A" strokeWidth="4" />
        </g>
      );
    case "playground":
      return (
        <g>
          <rect width="240" height="240" fill="#BFE8FF" />
          <circle cx="196" cy="46" r="18" fill="#FFE27A" />
          <path d="M20 70 C14 62 26 54 34 60 C40 50 56 54 54 64 C62 64 62 74 54 74 L24 74 C16 74 14 70 20 70Z" fill="#fff" />
          <path d="M30 172 L62 96 L74 96 L74 172" stroke="#FF8C5A" strokeWidth="6" fill="none" strokeLinejoin="round" />
          <path d="M74 100 C110 110 120 150 150 172" stroke="#FFC94D" strokeWidth="10" fill="none" strokeLinecap="round" />
          <rect y="168" width="240" height="72" fill="#8FD48E" />
          <path d="M0 168 C60 160 180 176 240 166 L240 176 L0 176Z" fill="#7CC87D" />
        </g>
      );
    case "night":
      return (
        <g>
          <rect width="240" height="240" fill="#2F2A6B" />
          <circle cx="182" cy="56" r="20" fill="#FFF3B0" />
          <circle cx="192" cy="50" r="17" fill="#2F2A6B" />
          {[
            [40, 40],
            [80, 70],
            [130, 34],
            [60, 110],
            [210, 110],
            [150, 90],
            [28, 150],
          ].map(([x, y]) => (
            <path key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(.45)`} d={STAR} fill="#FFF3B0" />
          ))}
          <rect y="180" width="240" height="60" fill="#3E3A86" />
        </g>
      );
    case "beach":
      return (
        <g>
          <rect width="240" height="240" fill="#C8ECFF" />
          <circle cx="54" cy="50" r="18" fill="#FFE27A" />
          <rect y="120" width="240" height="60" fill="#5EC2F0" />
          <path d="M0 132 Q20 126 40 132 T80 132 T120 132 T160 132 T200 132 T240 132" stroke="#fff" strokeOpacity="0.7" strokeWidth="3" fill="none" />
          <rect y="172" width="240" height="68" fill="#F7DDA4" />
          <path d="M196 180 L204 120" stroke="#B98A60" strokeWidth="5" />
          <path d="M204 120 C188 118 178 126 174 134 M204 120 C220 116 230 124 232 132 M204 120 C196 108 184 106 178 108 M204 120 C214 106 226 106 230 110" stroke="#4CB85C" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g>
          <rect width="240" height="240" fill="#DFF4FF" />
          <path d="M22 66 C16 58 28 50 36 56 C42 46 58 50 56 60 C64 60 64 70 56 70 L26 70 C18 70 16 66 22 66Z" fill="#fff" />
          <path d="M170 46 C166 40 174 34 180 38 C184 30 196 34 194 42 C200 42 200 50 194 50 L174 50 C168 50 166 46 170 46Z" fill="#fff" />
          <path d="M0 170 C60 150 180 160 240 150 L240 240 L0 240Z" fill="#A6E39A" />
          {[
            [36, 196, "#FF8FB1"],
            [200, 186, "#FFD43B"],
            [60, 220, "#B197FC"],
            [186, 222, "#FF8FB1"],
          ].map(([x, y, c]) => (
            <g key={`${x}`} transform={`translate(${x} ${y})`}>
              {[0, 72, 144, 216, 288].map((d) => (
                <ellipse key={d} cx="0" cy="-4" rx="2.8" ry="4" fill={c as string} transform={`rotate(${d})`} />
              ))}
              <circle r="2" fill="#FFB000" />
            </g>
          ))}
        </g>
      );
  }
}
