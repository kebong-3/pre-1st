/** 게임 배경: 하늘·구름·언덕 위 학교. 화면 뒤에 고정 */
export default function GameScene({ variant = "day" }: { variant?: "day" | "sunset" }) {
  const sky = variant === "sunset" ? ["#FFD9B8", "#FFC4D6", "#C9B8FF"] : ["#9ED8FF", "#C8ECFF", "#FFF3DC"];
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={sky[0]} />
            <stop offset="55%" stopColor={sky[1]} />
            <stop offset="100%" stopColor={sky[2]} />
          </linearGradient>
          <radialGradient id="sun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF8D6" />
            <stop offset="45%" stopColor="#FFE78A" />
            <stop offset="100%" stopColor="#FFE78A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B9E8A8" />
            <stop offset="100%" stopColor="#8FD48E" />
          </linearGradient>
          <linearGradient id="hillNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9BE07F" />
            <stop offset="100%" stopColor="#5DBB63" />
          </linearGradient>
          <linearGradient id="path" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE9BF" />
            <stop offset="100%" stopColor="#F5CF8E" />
          </linearGradient>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF9F0" />
            <stop offset="100%" stopColor="#FFE6C9" />
          </linearGradient>
        </defs>
        <rect width="400" height="800" fill="url(#sky)" />
        <circle cx="318" cy="130" r="90" fill="url(#sun)" />
        <circle cx="318" cy="130" r="30" fill="#FFF3B0" />

        {/* 먼 언덕 */}
        <path d="M0 520 C70 470 140 480 200 505 C270 535 330 470 400 485 L400 800 L0 800Z" fill="url(#hillFar)" />

        {/* 학교 */}
        <g transform="translate(232 402)">
          <rect x="0" y="40" width="120" height="72" rx="6" fill="url(#wall)" />
          <path d="M-8 44 L60 4 L128 44Z" fill="#FF8C7A" />
          <rect x="44" y="20" width="32" height="40" rx="4" fill="url(#wall)" />
          <path d="M40 24 L60 6 L80 24Z" fill="#FF7A66" />
          <circle cx="60" cy="38" r="9" fill="#fff" stroke="#FFB4A8" strokeWidth="3" />
          <path d="M60 33 L60 38 L64 40" stroke="#FF7A66" strokeWidth="2" strokeLinecap="round" fill="none" />
          {[10, 32, 70, 92].map((x) => (
            <rect key={x} x={x} y="56" width="16" height="14" rx="3" fill="#9FD7FF" />
          ))}
          {[10, 92].map((x) => (
            <rect key={x} x={x} y="80" width="16" height="14" rx="3" fill="#9FD7FF" />
          ))}
          <rect x="48" y="78" width="24" height="34" rx="10" fill="#FFB65C" />
          <line x1="60" y1="-26" x2="60" y2="6" stroke="#B8A08A" strokeWidth="2.5" />
          <path d="M60 -26 L80 -20 L60 -14Z" fill="#FF6B8B" />
        </g>

        {/* 나무 */}
        {[
          [40, 500, 1],
          [178, 488, 0.8],
          [372, 478, 0.9],
        ].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <rect x="-4" y="0" width="8" height="26" rx="3" fill="#B98A60" />
            <circle cx="0" cy="-8" r="22" fill="#6BCB77" />
            <circle cx="-10" cy="-2" r="14" fill="#5DBB63" />
            <circle cx="8" cy="-18" r="9" fill="#9BE07F" opacity="0.9" />
          </g>
        ))}

        {/* 가까운 언덕과 길 */}
        <path d="M0 600 C90 560 180 590 240 600 C310 612 360 570 400 575 L400 800 L0 800Z" fill="url(#hillNear)" />
        <path d="M258 520 C240 580 200 640 150 800 L250 800 C260 690 270 600 276 520Z" fill="url(#path)" opacity="0.9" />

        {/* 꽃 */}
        {[
          [30, 650, "#FF8FB1"],
          [80, 700, "#FFD43B"],
          [340, 660, "#FF8FB1"],
          [370, 720, "#B197FC"],
          [60, 760, "#FFFFFF"],
          [320, 760, "#FFD43B"],
        ].map(([x, y, c]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((d) => (
              <ellipse key={d} cx="0" cy="-5" rx="3.4" ry="5" fill={c as string} transform={`rotate(${d})`} />
            ))}
            <circle r="2.6" fill="#FFB000" />
          </g>
        ))}
      </svg>

      {/* 떠다니는 구름 */}
      {[
        { top: "8%", dur: "70s", delay: "-10s", scale: 1 },
        { top: "18%", dur: "95s", delay: "-50s", scale: 0.7 },
        { top: "30%", dur: "80s", delay: "-30s", scale: 0.85 },
      ].map((c, i) => (
        <div key={i} className="cloud-drift absolute left-0 w-full" style={{ top: c.top, animationDuration: c.dur, animationDelay: c.delay }}>
          <svg width={140 * c.scale} height={60 * c.scale} viewBox="0 0 140 60" className="-translate-x-full">
            <path d="M24 52 C6 52 4 30 22 28 C22 12 44 6 54 18 C62 2 92 2 98 22 C116 16 132 30 124 44 C134 52 124 58 112 52Z" fill="#fff" opacity="0.92" />
          </svg>
        </div>
      ))}
    </div>
  );
}
