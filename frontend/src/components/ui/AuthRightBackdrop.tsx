const MINI_STARS = [
  { x: "14%", y: "18%", s: 2, o: 0.45, d: "0s" },
  { x: "82%", y: "16%", s: 1.5, o: 0.38, d: "1.2s" },
  { x: "26%", y: "32%", s: 1.5, o: 0.32, d: "2.4s" },
  { x: "88%", y: "38%", s: 2, o: 0.42, d: "0.8s" },
  { x: "12%", y: "62%", s: 1.5, o: 0.34, d: "1.7s" },
  { x: "78%", y: "68%", s: 2, o: 0.44, d: "2.9s" },
  { x: "20%", y: "84%", s: 1.5, o: 0.36, d: "0.5s" },
  { x: "66%", y: "88%", s: 2, o: 0.4, d: "1.9s" },
  { x: "48%", y: "12%", s: 1.5, o: 0.3, d: "3.1s" },
  { x: "92%", y: "78%", s: 1.5, o: 0.35, d: "2.1s" },
  { x: "38%", y: "91%", s: 1.5, o: 0.28, d: "1.4s" },
  { x: "62%", y: "22%", s: 1.5, o: 0.32, d: "0.3s" },
];

export function AuthRightBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Subtle purple radial glow behind the center glass card */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(62% 52% at 50% 50%, rgba(113, 56, 255, 0.16) 0%, rgba(76, 29, 149, 0.05) 48%, transparent 78%)",
        }}
      />

      {/* Minimal flowing wave lines */}
      <svg
        viewBox="0 0 800 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="animate-wave-drift absolute -inset-4 w-[calc(100%+2rem)] h-[calc(100%+2rem)] opacity-75"
      >
        <defs>
          <linearGradient id="authWaveA" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0" />
            <stop offset="42%" stopColor="#A78BFA" stopOpacity="0.34" />
            <stop offset="72%" stopColor="#7138FF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="authWaveB" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7138FF" stopOpacity="0" />
            <stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#A78BFA" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Upper sweeping wave ribbon */}
        <path
          d="M -80 260 C 120 190, 310 310, 520 225 C 670 165, 760 205, 880 175"
          stroke="url(#authWaveA)"
          strokeWidth="1.4"
        />
        <path
          d="M -80 284 C 130 218, 320 332, 535 248 C 680 192, 770 226, 880 198"
          stroke="url(#authWaveB)"
          strokeWidth="1"
        />
        <path
          d="M -80 308 C 140 246, 330 352, 550 272 C 690 218, 780 248, 880 224"
          stroke="url(#authWaveB)"
          strokeWidth="0.75"
        />

        {/* Lower sweeping wave ribbon */}
        <path
          d="M -80 650 C 150 710, 340 580, 540 655 C 685 710, 775 660, 880 680"
          stroke="url(#authWaveA)"
          strokeWidth="1.4"
        />
        <path
          d="M -80 676 C 155 732, 350 606, 550 680 C 690 732, 780 684, 880 704"
          stroke="url(#authWaveB)"
          strokeWidth="1"
        />
        <path
          d="M -80 702 C 160 754, 360 632, 560 705 C 695 754, 785 708, 880 728"
          stroke="url(#authWaveB)"
          strokeWidth="0.75"
        />
      </svg>

      {/* Minimal twinkling stars */}
      {MINI_STARS.map((st, idx) => (
        <span
          key={idx}
          className="absolute rounded-full animate-pulse"
          style={{
            left: st.x,
            top: st.y,
            width: `${st.s}px`,
            height: `${st.s}px`,
            opacity: st.o,
            animationDelay: st.d,
            animationDuration: "4.5s",
            backgroundColor: idx % 3 === 0 ? "#C4B5FD" : "#F5F5F5",
            boxShadow:
              st.s >= 2 ? "0 0 8px rgba(167, 139, 250, 0.55)" : "none",
          }}
        />
      ))}
    </div>
  );
}
