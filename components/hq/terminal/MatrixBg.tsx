"use client";

import { useEffect, useRef } from "react";

/** Faint code rain behind the terminal. Off when the user prefers reduced motion. */
export default function MatrixBg() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const chars = "01アイウエオカキクケコ</>{}#$₿Ξ";
    const size = 16;
    let cols: number[] = [];
    const resize = () => { c.width = innerWidth; c.height = innerHeight; cols = Array.from({ length: Math.ceil(c.width / size) }, () => Math.random() * -50); };
    resize();
    addEventListener("resize", resize);
    let last = 0, raf = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 70 || document.hidden) return;
      last = t;
      ctx.fillStyle = "rgba(5,6,10,0.18)";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.font = `${size}px monospace`;
      cols.forEach((y, i) => {
        ctx.fillStyle = Math.random() > 0.5 ? "#a855f7" : "#22d3ee";
        ctx.fillText(chars[(Math.random() * chars.length) | 0], i * size, y * size);
        cols[i] = y * size > c.height && Math.random() > 0.97 ? 0 : y + 1;
      });
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={ref} aria-hidden style={{ position: "fixed", inset: 0, zIndex: -1, opacity: 0.09, pointerEvents: "none" }} />;
}
