/** 정각·30분을 읽기 쉬운 큰 아날로그 시계 */
export default function AnalogClock({ hour, minute, size = 200 }: { hour: number; minute: number; size?: number }) {
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const minuteAngle = minute * 6;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label="시계">
      <defs>
        <radialGradient id="clock-face" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#fdf2d0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="94" fill="#f59e0b" />
      <circle cx="100" cy="100" r="84" fill="url(#clock-face)" />
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const a = (n * 30 * Math.PI) / 180;
        return (
          <text key={n} x={100 + Math.sin(a) * 66} y={100 - Math.cos(a) * 66 + 8} textAnchor="middle" fontSize="22" fontWeight="700" fill="#475569">
            {n}
          </text>
        );
      })}
      {/* 짧은바늘 */}
      <line x1="100" y1="100" x2="100" y2="58" stroke="#e11d48" strokeWidth="9" strokeLinecap="round" transform={`rotate(${hourAngle} 100 100)`} />
      {/* 긴바늘 */}
      <line x1="100" y1="100" x2="100" y2="30" stroke="#2563eb" strokeWidth="6" strokeLinecap="round" transform={`rotate(${minuteAngle} 100 100)`} />
      <circle cx="100" cy="100" r="7" fill="#334155" />
    </svg>
  );
}
