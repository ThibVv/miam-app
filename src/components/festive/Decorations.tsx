"use client";

import { newYear, useFestive } from "@/lib/festive";

/** Un chiffre de l'année sur un médaillon bleu nuit cerclé d'or, qui se balance au bout de son fil. */
function Medallion({ left, length, digit, delay }: { left: string; length: number; digit: string; delay: number }) {
  return (
    <span className="absolute top-1.5 -ml-[15px] flex origin-top animate-[pendulum_3.2s_ease-in-out_infinite_alternate] flex-col items-center" style={{ left, animationDelay: `${delay}s` }}>
      <span className="w-px bg-[#c99a2e]" style={{ height: length }} />
      <span className="flex size-[30px] items-center justify-center rounded-full border-2 border-[#e0b040] bg-[radial-gradient(circle_at_32%_28%,#3a4b8f,#16204a_65%)] font-display text-[17px] leading-none font-bold text-[#ffe08a] shadow-[0_3px_6px_rgba(13,21,51,0.3)]">
        {digit}
      </span>
    </span>
  );
}

function Star({ size, className = "", style }: { size: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`absolute animate-[twinkle_1.6s_ease-in-out_infinite_alternate] ${className}`} style={style}>
      <path d="M12 0c1 7.5 4.5 11 12 12-7.5 1-11 4.5-12 12-1-7.5-4.5-11-12-12C7.5 11 11 7.5 12 0Z" fill="currentColor" />
    </svg>
  );
}

const SPARKLES = [
  { left: "4%", top: 22, size: 13, color: "#e0b040" },
  { left: "15%", top: 38, size: 9, color: "#16204a" },
  { left: "27%", top: 20, size: 8, color: "#e0b040" },
  { left: "70%", top: 22, size: 9, color: "#16204a" },
  { left: "82%", top: 36, size: 13, color: "#e0b040" },
  { left: "94%", top: 20, size: 9, color: "#a9b0c9" },
];

/** En haut des pages : un fil doré, l'année en médaillons et des étoiles. */
export function FestiveTop() {
  const festive = useFestive();
  if (!festive) return null;
  const digits = String(newYear()).split("");
  return (
    <div aria-hidden className="pointer-events-none relative -mx-5 -mt-6 mb-1 h-[58px]">
      <svg viewBox="0 0 400 20" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-5 w-full">
        <path d="M0 2 Q50 16 100 4 T200 6 T300 4 T400 2" fill="none" stroke="#c99a2e" strokeWidth="2.5" />
        <path d="M0 2 Q50 16 100 4 T200 6 T300 4 T400 2" fill="none" stroke="#ffe7a3" strokeWidth="2.5" strokeDasharray="1.5 6" />
      </svg>
      {SPARKLES.map((s, i) => (
        <Star key={s.left} size={s.size} style={{ left: s.left, top: s.top, color: s.color, animationDelay: `${(i % 3) * 0.5}s` }} />
      ))}
      {digits.map((d, i) => (
        <Medallion key={i} digit={d} left={`${35 + i * 10}%`} length={i % 2 ? 16 : 8} delay={i * -0.7} />
      ))}
    </div>
  );
}

/** Sur la barre du bas : un liseré doré et quelques étoiles qui scintillent. */
export function NavSparkles() {
  const festive = useFestive();
  if (!festive) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-[7px] h-3.5">
      <span className="absolute inset-x-0 top-[6px] h-[2px] bg-gradient-to-r from-[#c99a2e] via-[#ffe7a3] to-[#c99a2e]" />
      {Array.from({ length: 9 }, (_, i) => (
        <Star
          key={i}
          size={i % 2 ? 9 : 14}
          className="-translate-x-1/2"
          style={{ left: `${((i + 0.5) / 9) * 100}%`, top: i % 2 ? 2.5 : 0, color: i % 2 ? "#16204a" : "#e0b040", animationDelay: `${(i % 4) * 0.35}s` }}
        />
      ))}
    </div>
  );
}
