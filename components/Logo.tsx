export function Logo({ className = '', size = 'normal' }: { className?: string, size?: 'small' | 'normal' }) {
  const isSmall = size === 'small';
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      {/* Swallow Bird Icon in dark red */}
      <svg
        width={isSmall ? "24" : "32"}
        height={isSmall ? "14" : "18"}
        viewBox="0 0 40 24"
        fill="#611314"
        xmlns="http://www.w3.org/2000/svg"
        className={isSmall ? "mb-[-2px]" : "mb-[-4px]"}
      >
        <path d="M12 2C16 3 19 7 20 10C24 6 30 5 35 7C32 9 27 12 25 15C29 16 32 17 33 20C28 19 23 18 19 20C17 18 14 17 10 17C14 15 17 13 18 11C15 10 12 9 8 10C10 7 11 5 12 2Z" />
      </svg>

      {/* Main text 'mirai' */}
      <span
        style={{ fontFamily: 'var(--font-serif)' }}
        className={`text-[#611314] tracking-tighter leading-none pr-1 ${isSmall ? 'text-2xl' : 'text-4xl'}`}
      >
        mirai
      </span>

      {/* Subtext 'SUPLEMENTOS' */}
      <span className={`text-[#611314] tracking-[0.3em] font-bold uppercase pl-1 ${isSmall ? 'text-[5px] mt-0.5' : 'text-[7px] mt-1'}`}>
        Suplementos
      </span>
    </div>
  );
}
