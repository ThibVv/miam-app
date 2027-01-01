"use client";

import { useEffect, useRef, useState } from "react";
import { newYear, useFestive } from "@/lib/festive";

const COLORS = ["#ffd66b", "#f2b632", "#fff3c9", "#ff7a90", "#7fd4ff", "#b9a1ff", "#8ff0c0"];
const GRAVITY = 70;

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
  size: number;
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Des bouquets qui éclatent, dessinés sur un canvas transparent : rien à toucher, rien qui gêne. */
export function Fireworks({ className }: { className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || calm()) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = canvas.clientWidth * scale;
      canvas.height = canvas.clientHeight * scale;
    };
    resize();
    window.addEventListener("resize", resize);

    let sparks: Spark[] = [];
    let last = performance.now();
    let next = 0;
    let frame = 0;

    const burst = (w: number, h: number) => {
      const x = w * (0.12 + Math.random() * 0.76);
      const y = h * (0.1 + Math.random() * 0.4);
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const count = 46;
      const power = 90 + Math.random() * 70;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const speed = power * (0.55 + Math.random() * 0.45);
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: 1.1 + Math.random() * 0.7,
          color: i % 4 === 0 ? "#fff3c9" : color,
          size: 1.4 + Math.random() * 1.3,
        });
      }
    };

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      next -= dt;
      if (next <= 0) {
        burst(w, h);
        next = 0.35 + Math.random() * 0.45;
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      sparks = sparks.filter((s) => s.age < s.life);
      for (const s of sparks) {
        s.age += dt;
        s.vx *= 1 - 1.3 * dt;
        s.vy = s.vy * (1 - 1.3 * dt) + GRAVITY * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        ctx.globalAlpha = Math.max(0, 1 - s.age / s.life);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.beginPath();
        // Une courte traînée, dans le sens de la course
        ctx.moveTo(s.x - s.vx * 0.07, s.y - s.vy * 0.07);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none h-full w-full ${className}`} />;
}

const SESSION_KEY = "voeux-ouverture";
const DURATION = 6000;

/** À l'ouverture de l'app : la nuit tombe, le feu d'artifice éclate, puis la page revient. Une fois par ouverture. */
export function NewYearOpening() {
  const festive = useFestive();
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!festive || calm()) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      seen = false;
    }
    if (seen) return;
    const start = setTimeout(() => {
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        // stockage indisponible : les vœux reviendront à la page suivante, sans gravité
      }
      setPlaying(true);
    }, 0);
    const stop = setTimeout(() => setPlaying(false), DURATION);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, [festive]);

  if (!playing) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[45] animate-[new-year-night_6s_ease-in-out_forwards] bg-gradient-to-b from-[#0d1533]/90 via-[#16204a]/80 to-[#16204a]/45">
      <Fireworks className="absolute inset-0" />
      <p className="absolute inset-x-0 top-[34%] flex flex-col items-center font-display font-bold text-[#ffe08a] [text-shadow:0_2px_18px_rgba(255,190,60,0.55)]">
        <span className="text-3xl">Bonne année</span>
        <span className="text-7xl tracking-[2px]">{newYear()}</span>
      </p>
    </div>
  );
}
