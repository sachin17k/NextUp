import { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  phase: number;
  speed: number;
  driftX: number;
  driftY: number;
  purpleTint: boolean;
}

export function StarfieldBackdrop({
  className = "fixed inset-0",
  showArc = true,
}: {
  className?: string;
  showArc?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const starCount = Math.min(140, Math.max(65, Math.floor((width * height) / 14000)));
    const stars: Star[] = Array.from({ length: starCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() < 0.14 ? 1.4 + Math.random() * 0.8 : 0.6 + Math.random() * 0.8,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.4,
      driftX: (Math.random() - 0.5) * 0.08,
      driftY: -0.04 - Math.random() * 0.08,
      purpleTint: i % 4 === 0,
    }));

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

      for (const s of stars) {
        if (!reducedMotion) {
          s.x += s.driftX;
          s.y += s.driftY;
          if (s.y < -4) s.y = height + 4;
          if (s.x < -4) s.x = width + 4;
          if (s.x > width + 4) s.x = -4;
        }

        const twinkle = reducedMotion ? 1 : 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        const a = Math.max(0.1, s.alpha * twinkle);

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.purpleTint
          ? `rgba(196, 181, 253, ${a})`
          : `rgba(245, 245, 255, ${a})`;
        ctx.fill();

        if (s.r > 1.55) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 2.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(139, 92, 246, ${a * 0.22})`;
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
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden ${className}`}
      style={{ backgroundColor: "#050505" }}
    >
      {/* Animated twinkling & drifting starfield */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Soft purple nebula glow behind center card */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(46% 48% at 50% 48%, rgba(113, 56, 255, 0.22) 0%, rgba(76, 29, 149, 0.08) 44%, transparent 74%)",
        }}
      />

      {/* Curved purple-lit horizon arc sweeping from top-left toward center */}
      {showArc && (
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
        >
          <defs>
            <linearGradient id="regArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.04" />
              <stop offset="55%" stopColor="#8B5CF6" stopOpacity="0.45" />
              <stop offset="85%" stopColor="#C4B5FD" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#7138FF" stopOpacity="0" />
            </linearGradient>
            <filter id="regArcGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            d="M -60 320 C 310 315, 620 190, 860 -30"
            stroke="url(#regArcGrad)"
            strokeWidth="2"
            filter="url(#regArcGlow)"
          />
        </svg>
      )}
    </div>
  );
}
