import { useEffect, useRef } from "react";
import { useTheme } from "../../context/ThemeContext";

interface Particle {
  x: number;
  y: number;
  r: number;
  alpha: number;
  phase: number;
  speed: number;
  vx: number;
  vy: number;
  tint: "white" | "purple" | "blue" | "gold" | "amber";
}

export function DashboardSpaceBackdrop() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const count = isDark
      ? Math.min(70, Math.max(36, Math.floor((width * height) / 28000)))
      : Math.min(34, Math.max(18, Math.floor((width * height) / 48000)));

    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      if (isDark) {
        const isLightMote = i % 6 === 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: isLightMote ? 1.8 + Math.random() * 0.9 : 0.65 + Math.random() * 0.8,
          alpha: isLightMote ? 0.22 + Math.random() * 0.28 : 0.16 + Math.random() * 0.48,
          phase: Math.random() * Math.PI * 2,
          speed: 0.45 + Math.random() * 1.0,
          vx: (Math.random() - 0.5) * (isLightMote ? 0.12 : 0.06),
          vy: -0.03 - Math.random() * (isLightMote ? 0.08 : 0.05),
          tint: i % 5 === 0 ? "purple" : i % 7 === 0 ? "blue" : "white",
        };
      }
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.1 + Math.random() * 1.35,
        alpha: 0.28 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 0.9,
        vx: (Math.random() - 0.45) * 0.1,
        vy: -0.04 - Math.random() * 0.07,
        tint: i % 3 === 0 ? "amber" : "gold",
      };
    });

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (!reducedMotion) {
          p.x += p.vx + Math.sin(t * 0.45 + p.phase) * 0.04;
          p.y += p.vy;
          if (p.y < -6) p.y = height + 6;
          if (p.x < -6) p.x = width + 6;
          if (p.x > width + 6) p.x = -6;
        }

        const twinkle = reducedMotion ? 1 : 0.55 + 0.45 * Math.sin(t * p.speed + p.phase);
        const a = Math.max(0.08, p.alpha * twinkle);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle =
          p.tint === "gold"
            ? `rgba(245, 158, 11, ${a})`
            : p.tint === "amber"
            ? `rgba(251, 191, 36, ${a * 0.95})`
            : p.tint === "purple"
            ? `rgba(168, 85, 247, ${a})`
            : p.tint === "blue"
            ? `rgba(96, 165, 250, ${a})`
            : `rgba(248, 250, 252, ${a})`;
        ctx.fill();

        if (p.r > 1.45) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2);
          ctx.fillStyle =
            p.tint === "gold" || p.tint === "amber"
              ? `rgba(251, 191, 36, ${a * 0.22})`
              : p.tint === "blue"
              ? `rgba(96, 165, 250, ${a * 0.2})`
              : p.tint === "purple"
              ? `rgba(168, 85, 247, ${a * 0.22})`
              : `rgba(248, 250, 252, ${a * 0.16})`;
          ctx.fill();
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", onResize);
      window.cancelAnimationFrame(rafId);
    };
  }, [isDark]);

  if (!isDark) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          background:
            "radial-gradient(52% 48% at 88% 6%, rgba(251, 191, 36, 0.24) 0%, rgba(245, 158, 11, 0.09) 34%, transparent 68%), radial-gradient(60% 45% at 78% 12%, rgba(139, 92, 246, 0.08) 0%, transparent 70%), radial-gradient(50% 45% at 15% 85%, rgba(96, 165, 250, 0.08) 0%, transparent 70%), #F7F7FA",
        }}
      >
        {/* Soft Sun Glare & Warm Lens Bloom */}
        <div
          className="absolute -top-28 -right-24 h-[420px] w-[420px] rounded-full blur-3xl animate-pulse"
          style={{
            animationDuration: "8s",
            background:
              "radial-gradient(circle, rgba(254, 240, 138, 0.55) 0%, rgba(251, 191, 36, 0.22) 45%, transparent 72%)",
          }}
        />
        <div
          className="absolute top-6 right-16 h-40 w-40 rounded-full blur-2xl"
          style={{
            background:
              "radial-gradient(circle, rgba(255, 255, 255, 0.85) 0%, rgba(253, 224, 71, 0.35) 50%, transparent 75%)",
          }}
        />
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          className="absolute inset-0 w-full h-full"
        >
          {/* Primary sweeping dark vein lines */}
          <path
            d="M-60 180 C 160 110, 290 290, 520 220 C 740 155, 890 340, 1130 250 C 1290 190, 1390 240, 1500 175"
            stroke="rgba(24, 21, 31, 0.14)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M-40 540 C 190 450, 340 620, 590 520 C 820 430, 990 610, 1230 500 C 1340 450, 1420 490, 1500 440"
            stroke="rgba(24, 21, 31, 0.13)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M120 -40 C 210 140, 140 310, 280 470 C 420 630, 330 780, 440 950"
            stroke="rgba(30, 27, 46, 0.12)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M1140 -30 C 1020 130, 1160 290, 1020 460 C 890 620, 990 770, 860 940"
            stroke="rgba(24, 21, 31, 0.13)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M-50 790 C 180 710, 380 860, 640 760 C 880 670, 1080 830, 1490 710"
            stroke="rgba(30, 27, 46, 0.12)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Secondary branching vein capillaries */}
          <path
            d="M270 198 C 360 120, 440 75, 570 30"
            stroke="rgba(24, 21, 31, 0.09)"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
          <path
            d="M520 220 C 610 300, 660 390, 790 455"
            stroke="rgba(55, 48, 107, 0.1)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            d="M860 250 C 930 175, 985 110, 1055 20"
            stroke="rgba(24, 21, 31, 0.09)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            d="M280 470 C 185 520, 110 610, 20 695"
            stroke="rgba(24, 21, 31, 0.085)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            d="M590 520 C 680 600, 710 700, 640 860"
            stroke="rgba(55, 48, 107, 0.095)"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
          <path
            d="M1020 460 C 1150 510, 1270 595, 1460 640"
            stroke="rgba(24, 21, 31, 0.095)"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
          <path
            d="M710 -20 C 650 110, 740 215, 675 340 C 610 465, 700 570, 610 690"
            stroke="rgba(24, 21, 31, 0.085)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            d="M1350 -20 C 1270 120, 1340 260, 1255 390 C 1185 495, 1245 640, 1190 890"
            stroke="rgba(24, 21, 31, 0.09)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            d="M390 615 C 470 560, 535 585, 615 535"
            stroke="rgba(24, 21, 31, 0.075)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <path
            d="M930 695 C 1020 640, 1110 670, 1210 600"
            stroke="rgba(55, 48, 107, 0.08)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </svg>
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{
        background:
          "radial-gradient(55% 45% at 78% 14%, rgba(168, 85, 247, 0.12) 0%, transparent 70%), radial-gradient(50% 45% at 16% 86%, rgba(96, 165, 250, 0.1) 0%, transparent 72%), linear-gradient(180deg, #080B14 0%, #05070E 100%)",
      }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Minimal decorative 4-point star sparkles */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="absolute right-[28%] top-[28%] h-4 w-4 opacity-45 animate-pulse"
        style={{ animationDuration: "5s" }}
      >
        <path
          d="M12 2C12.6 8.2 15.8 11.4 22 12C15.8 12.6 12.6 15.8 12 22C11.4 15.8 8.2 12.6 2 12C8.2 11.4 11.4 8.2 12 2Z"
          fill="#E2E8F0"
        />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="absolute left-[18%] bottom-[12%] h-3.5 w-3.5 opacity-35 animate-pulse"
        style={{ animationDuration: "6.5s", animationDelay: "1.5s" }}
      >
        <path
          d="M12 2C12.6 8.2 15.8 11.4 22 12C15.8 12.6 12.6 15.8 12 22C11.4 15.8 8.2 12.6 2 12C8.2 11.4 11.4 8.2 12 2Z"
          fill="#C4B5FD"
        />
      </svg>
    </div>
  );
}
