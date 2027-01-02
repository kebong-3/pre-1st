/** 무대 뒤 그림(종이로 오려 붙인 듯): 교실 칠판 · 급식실 · 신발장 · 보건실 · 도서관 · 빗길 · 운동장 · 숲 · 방송실 */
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
      {id === "tooth" && (
        <>
          <rect x="110" y="26" width="100" height="100" rx="26" fill="#fff" />
          <path d="M136 52q24-16 48 0 6 20-4 54-8 8-12-16-8-12-16 0-4 24-12 16-10-34-4-54z" fill="#e7f5ff" stroke="#a5d8ff" strokeWidth="4" />
          <path d="M146 72q14 10 28 0" fill="none" stroke="#495057" strokeWidth="4" strokeLinecap="round" />
          <rect x="18" y="92" width="70" height="96" rx="8" fill="#fff" />
          <path d="M44 116h18v18h18v18H62v18H44v-18H26v-18h18z" fill="#ff8787" />
          <rect x="226" y="128" width="88" height="16" rx="8" fill="#fff" />
          <rect x="226" y="144" width="88" height="48" rx="6" fill="#99e9f2" />
          <path d="M0 192h320v48H0z" fill="#f783ac" />
        </>
      )}
      {id === "shh" && (
        <>
          <rect x="24" y="18" width="272" height="172" rx="10" fill="#8a5730" />
          {[0, 1, 2].map((r) => (
            <g key={r}>
              <rect x="34" y={28 + r * 54} width="252" height="46" rx="4" fill="#5f3b1e" />
              {Array.from({ length: 13 }, (_, i) => (
                <rect key={i} x={38 + i * 19} y={34 + r * 54 + (i % 3) * 4} width="15" height={40 - (i % 3) * 4} rx="2" fill={["#ff8787", "#ffd43b", "#69db7c", "#74c0fc", "#f783ac"][(i + r * 2) % 5]} />
              ))}
            </g>
          ))}
          <path d="M0 192h320v48H0z" fill="#845ef7" />
        </>
      )}
      {id === "rain" && (
        <>
          {[[60, 50], [160, 34], [262, 54]].map(([x, y]) => (
            <path key={x} d={`M${x - 40} ${y + 22}a20 20 0 0 1 8-38 28 28 0 0 1 52-4 22 22 0 0 1 20 42z`} fill="#f1f3f5" />
          ))}
          <g stroke="#e7f5ff" strokeWidth="5" strokeLinecap="round">
            {Array.from({ length: 18 }, (_, i) => (
              <path key={i} d={`M${16 + i * 18} ${88 + (i % 4) * 22}l-6 20`} />
            ))}
          </g>
          <path d="M0 184h320v56H0z" fill="#868e96" />
          <ellipse cx="86" cy="206" rx="58" ry="10" fill="#a5d8ff" />
          <ellipse cx="236" cy="216" rx="66" ry="11" fill="#a5d8ff" />
        </>
      )}
      {id === "race" && (
        <>
          <path d="M0 34q160 50 320 0" fill="none" stroke="#868e96" strokeWidth="3" />
          {Array.from({ length: 9 }, (_, i) => {
            const x = 20 + i * 35;
            const y = 34 + 25 * (1 - ((x - 160) / 160) ** 2);
            return <path key={i} d={`M${x - 11} ${y}h22l-11 24z`} fill={["#ff6b6b", "#4dabf7", "#51cf66"][i % 3]} />;
          })}
          <path d="M0 150q160-34 320 0v90H0z" fill="#69db7c" />
          <path d="M0 184h320v56H0z" fill="#e8a765" />
          <g stroke="#fff" strokeWidth="5">
            <path d="M0 200h320M0 222h320" strokeDasharray="22 14" />
          </g>
        </>
      )}
      {id === "picnic" && (
        <>
          <circle cx="270" cy="46" r="24" fill="#ffd43b" />
          {[30, 96, 226, 292].map((x, i) => (
            <g key={x}>
              <rect x={x - 7} y="120" width="14" height="60" fill="#8a5730" />
              <circle cx={x} cy={104 - (i % 2) * 12} r="36" fill={i % 2 ? "#51cf66" : "#37b24d"} />
            </g>
          ))}
          <path d="M0 172q160-22 320 0v68H0z" fill="#82c91e" />
          <path d="M70 194h180l26 34H44z" fill="#ff8787" />
          <path d="M100 194l-14 34M145 194l-5 34M190 194l7 34M225 194l14 34M58 210h204" stroke="#fff" strokeWidth="6" />
        </>
      )}
      {id === "radio" && (
        <>
          <rect x="38" y="30" width="244" height="92" rx="12" fill="#495057" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect x={56 + i * 36} y="46" width="10" height="58" rx="5" fill="#212529" />
              <circle cx={61 + i * 36} cy={58 + ((i * 17) % 36)} r="9" fill={["#ffd43b", "#69db7c", "#74c0fc"][i % 3]} />
            </g>
          ))}
          <rect x="120" y="128" width="80" height="26" rx="8" fill="#ff6b6b" />
          <text x="160" y="147" fontSize="17" fontWeight="bold" textAnchor="middle" fill="#fff">
            방송 중
          </text>
          <path d="M0 176h320v64H0z" fill="#c92a2a" />
        </>
      )}
    </svg>
  );
}
