export function SchoenenLogo({
  className = "h-9 w-9",
  inverted = true,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 select-none ${className}`}
    >
      <img
        src="/sd-logo.png"
        alt="SCHOENEN DIS LLP logo"
        className="w-full h-full object-contain"
        style={{
          transform: "scale(1.42)",
          filter: inverted ? "invert(1) contrast(1.2)" : "contrast(1.15)",
          mixBlendMode: inverted ? "screen" : "multiply",
        }}
        draggable={false}
      />
    </span>
  );
}
