export function PwaMark({ size, padding = 0 }: { size: number; padding?: number }) {
  const inner = size - padding * 2;
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0C1C31",
      }}
    >
      <svg width={inner} height={inner} viewBox="0 0 64 64">
        <path fill="#FFFFFF" d="M32 10 16 24.5h5.2V50h8.4V36.2h4.8V50H42.8V24.5H48L32 10Z" />
        <rect x="25.2" y="38" width="6.4" height="6.4" rx="1.2" fill="#EFFFFC" />
        <path
          fill="#2EC4B6"
          d="M36.2 32.2h10.6c.7 0 1.35.38 1.7 1l3.3 5.8-3.3 5.8c-.35.62-1 .1-1.7 1H36.2c-.7 0-1.35-.38-1.7-1l-3.3-5.8 3.3-5.8c.35-.62 1-1 1.7-1Z"
        />
        <circle cx="41.2" cy="39" r="1.7" fill="#fff" />
      </svg>
    </div>
  );
}
