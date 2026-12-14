/**
 * Figma "product photo" thumbnail (66:1735, 62:772): a dark tile with a simple bottle.
 * Drawn at 80px and scaled, so every size keeps the same proportions.
 */
export function ProductThumb({ size = 80, className = "" }: { size?: number; className?: string }) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#0c2519] ${className}`}
      style={{ width: size, height: size, borderRadius: size >= 72 ? 14 : 12 }}
      aria-hidden
    >
      <div className="absolute top-0 left-0 size-20 origin-top-left" style={{ transform: `scale(${size / 80})` }}>
        <div className="absolute top-[8.4px] left-[34.1px] h-[11px] w-[11.8px] rounded-[1.7px] bg-brand-accent" />
        <div className="absolute top-[19.4px] left-[35.8px] h-[4.2px] w-[8.4px] bg-border-strong" />
        <div className="absolute top-[23.6px] left-[26.5px] h-[46.3px] w-[27px] rounded-[5.9px] bg-bg-canvas" />
        <div className="absolute top-[37.9px] left-[30.7px] h-[16.8px] w-[18.5px] rounded-[1.3px] bg-brand-tint" />
        <div className="absolute top-[42.1px] left-[33.7px] h-[1.7px] w-[12.6px] bg-brand-primary" />
        <div className="absolute top-[46.3px] left-[35.4px] h-[1.3px] w-[9.3px] bg-text-tertiary" />
      </div>
    </div>
  );
}
