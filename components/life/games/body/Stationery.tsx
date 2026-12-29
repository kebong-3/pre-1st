/** 학용품 그림(가운데가 0,0, 약 90×70) */
export type ThingId = "pencil" | "eraser" | "toy" | "glue" | "sharp" | "scissors" | "knife" | "white" | "tape";

export function ThingArt({ id }: { id: ThingId }) {
  switch (id) {
    case "pencil":
      return (
        <g transform="rotate(-24)">
          <rect x={-46} y={-10} width={66} height={20} fill="#FFD43B" stroke="#E8A200" strokeWidth={3} />
          <path d="M-46 -3H20M-46 4H20" stroke="#F59F00" strokeWidth={2.5} />
          <path d="M20 -10L46 0L20 10Z" fill="#FFE8CC" stroke="#E8A200" strokeWidth={3} strokeLinejoin="round" />
          <path d="M36 -4L46 0L36 4Z" fill="#343A40" />
          <rect x={-52} y={-10} width={10} height={20} rx={3} fill="#74C0FC" stroke="#1C7ED6" strokeWidth={3} />
        </g>
      );
    case "eraser":
      return (
        <g>
          <path d="M-36 -8L-22 -22H38L26 -8Z" fill="#fff" stroke="#ADB5BD" strokeWidth={3} strokeLinejoin="round" />
          <path d="M26 -8L38 -22V6L26 22Z" fill="#E9ECEF" stroke="#ADB5BD" strokeWidth={3} strokeLinejoin="round" />
          <rect x={-36} y={-8} width={62} height={30} rx={3} fill="#F8F9FA" stroke="#ADB5BD" strokeWidth={3} />
        </g>
      );
    case "toy":
      return (
        <g>
          <path d="M-42 12V-2L-26 -6L-14 -22H16L28 -6L42 -2V12Z" fill="#FF8787" stroke="#E03131" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M-18 -7L-10 -16H0V-7ZM6 -7V-16H12L20 -7Z" fill="#D0EBFF" />
          <circle cx={-22} cy={14} r={10} fill="#495057" />
          <circle cx={22} cy={14} r={10} fill="#495057" />
          <circle cx={-22} cy={14} r={4} fill="#fff" />
          <circle cx={22} cy={14} r={4} fill="#fff" />
        </g>
      );
    case "glue":
      return (
        <g transform="rotate(12)">
          <rect x={-13} y={-32} width={26} height={16} rx={5} fill="#fff" stroke="#ADB5BD" strokeWidth={3} />
          <rect x={-17} y={-18} width={34} height={46} rx={6} fill="#69DB7C" stroke="#2F9E44" strokeWidth={3.5} />
          <rect x={-17} y={-6} width={34} height={16} fill="#fff" />
          <text x={0} y={7} fontSize={14} textAnchor="middle" fill="#2F9E44" fontFamily="var(--font-display)">
            풀
          </text>
        </g>
      );
    case "sharp":
      return (
        <g transform="rotate(-24)">
          <rect x={-40} y={-8} width={64} height={16} rx={6} fill="#63E6BE" stroke="#0CA678" strokeWidth={3} />
          <rect x={-50} y={-5} width={12} height={10} rx={3} fill="#CED4DA" stroke="#868E96" strokeWidth={3} />
          <path d="M24 -7L38 -2V2L24 7Z" fill="#CED4DA" stroke="#868E96" strokeWidth={3} strokeLinejoin="round" />
          <path d="M38 0H48" stroke="#343A40" strokeWidth={2.5} strokeLinecap="round" />
          <path d="M-32 -9V-15H-8" stroke="#0CA678" strokeWidth={3.5} fill="none" strokeLinecap="round" />
        </g>
      );
    case "scissors":
      return (
        <g transform="rotate(30)">
          <path d="M-4 6L38 -10Q42 -4 34 0L0 10ZM-4 -6L38 10Q42 4 34 0L0 -10Z" fill="#DEE2E6" stroke="#868E96" strokeWidth={3} strokeLinejoin="round" />
          <circle cx={-22} cy={-16} r={13} fill="none" stroke="#FF922B" strokeWidth={7} />
          <circle cx={-22} cy={16} r={13} fill="none" stroke="#FF922B" strokeWidth={7} />
          <circle cx={2} cy={0} r={4} fill="#495057" />
        </g>
      );
    case "knife":
      return (
        <g transform="rotate(-20)">
          <path d="M10 -9H36L46 8H10Z" fill="#DEE2E6" stroke="#868E96" strokeWidth={3} strokeLinejoin="round" />
          <path d="M20 -9L26 8M29 -9L35 8" stroke="#ADB5BD" strokeWidth={2.5} />
          <rect x={-46} y={-12} width={60} height={24} rx={8} fill="#FFD43B" stroke="#F08C00" strokeWidth={3.5} />
          <rect x={-28} y={-5} width={24} height={10} rx={5} fill="#495057" />
        </g>
      );
    case "white":
      return (
        <g>
          <path d="M-36 12Q-38 -24 0 -24Q34 -24 34 0Q34 12 22 14L38 24L20 26L4 18Q-32 26 -36 12Z" fill="#91A7FF" stroke="#4263EB" strokeWidth={3.5} strokeLinejoin="round" />
          <circle cx={-4} cy={-3} r={13} fill="#fff" stroke="#4263EB" strokeWidth={3} />
          <circle cx={-4} cy={-3} r={4} fill="#4263EB" />
        </g>
      );
    case "tape":
      return (
        <g>
          <path d="M10 26H42L38 20L42 14H16Z" fill="#FFF3BF" stroke="#FAB005" strokeWidth={3} strokeLinejoin="round" />
          <circle cx={-4} cy={-1} r={28} fill="#FFE8A3" stroke="#FAB005" strokeWidth={4} />
          <circle cx={-4} cy={-1} r={14} fill="#fff" stroke="#FAB005" strokeWidth={4} />
        </g>
      );
  }
}
