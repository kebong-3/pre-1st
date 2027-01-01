/** 무대 뒤 그림(종이로 오려 붙인 듯): 교실 칠판 · 급식실 · 신발장 */
export default function Backdrop({ id }: { id: string }) {
  return (
    <svg aria-hidden viewBox="0 0 320 240" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 top-6 bottom-16 h-[calc(100%-5.5rem)] w-full">
      {id === "talk" && (
        <>
          <rect x="52" y="40" width="216" height="104" rx="8" fill="#a0693b" />
          <rect x="60" y="48" width="200" height="88" rx="4" fill="#2b8a5e" />
          <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85">
            <circle cx="92" cy="78" r="12" />
            <path d="M92 58v-7M92 105v-7M72 78h-7M119 78h-7M78 64l-5-5M106 64l5-5" />
            <path d="M140 112q14-22 28 0t28 0 28 0" />
            <path d="M160 72h66M160 86h44" strokeDasharray="1 9" />
          </g>
          <rect x="60" y="142" width="200" height="7" rx="3" fill="#8a5730" />
          <rect x="96" y="138" width="18" height="5" rx="2" fill="#ffd43b" />
          <rect x="120" y="138" width="14" height="5" rx="2" fill="#ff8787" />
          <path d="M0 200h320v40H0z" fill="#e8a765" />
        </>
      )}
      {id === "lunch" && (
        <>
          {[20, 120, 220].map((x) => (
            <g key={x}>
              <rect x={x} y="34" width="80" height="66" rx="10" fill="#fff" />
              <rect x={x + 6} y="40" width="68" height="54" rx="6" fill="#a5d8ff" />
              <path d={`M${x + 40} 40v54M${x + 6} 67h68`} stroke="#fff" strokeWidth="5" />
            </g>
          ))}
          <rect x="0" y="150" width="320" height="18" rx="6" fill="#f1f3f5" />
          <rect x="0" y="166" width="320" height="74" fill="#96d9a4" />
          <path d="M104 150h112l-10-44h-92z" fill="#adb5bd" />
          <ellipse cx="160" cy="106" rx="46" ry="9" fill="#ff922b" />
          {[132, 160, 188].map((x) => (
            <path key={x} d={`M${x} 92q-9-10 0-20t0-20`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".7" />
          ))}
        </>
      )}
      {id === "shoe" && (
        <>
          <rect x="34" y="30" width="252" height="160" rx="10" fill="#b0763f" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const x = 44 + c * 60;
              const y = 40 + r * 50;
              const gone = r === 1 && c === 2;
              return (
                <g key={`${r}${c}`}>
                  <rect x={x} y={y} width="52" height="42" rx="5" fill="#7a4d24" />
                  {[0, 1].map((k) =>
                    gone && k ? null : <path key={k} d={`M${x + 6 + k * 22} ${y + 38}v-12q0-7 6-7t6 6l5 5v8z`} fill={["#fff", "#ffc9c9", "#d0ebff", "#fff3bf"][(r * 3 + c) % 4]} stroke="#00000022" />,
                  )}
                  {gone && (
                    <text x={x + 38} y={y + 34} fontSize="22" fontWeight="bold" textAnchor="middle" fill="#ffd43b">
                      ?
                    </text>
                  )}
                </g>
              );
            }),
          )}
          <path d="M0 196h320v44H0z" fill="#5ea7e5" />
        </>
      )}
    </svg>
  );
}
