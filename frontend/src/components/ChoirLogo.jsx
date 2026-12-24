export function ChoirLogo({ className = "w-10 h-10" }) {
  return (
    <div
      className={`${className} rounded-full bg-gradient-to-br from-[#c89b3c] to-[#9b711e] p-[2px] shadow-sm shrink-0`}
    >
      <div className="w-full h-full rounded-full bg-[#0f2544] flex items-center justify-center">
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none" aria-label="Catholic cross">
          <circle cx="16" cy="16" r="13" stroke="#faf8f4" strokeWidth="0.8" opacity="0.55" />
          <rect x="14" y="5" width="4" height="22" rx="0.8" fill="#e0b85a" />
          <rect x="7.5" y="10" width="17" height="4" rx="0.8" fill="#e0b85a" />
          <rect x="13.25" y="3.5" width="5.5" height="2" rx="0.6" fill="#faf8f4" />
          <text
            x="16"
            y="6.25"
            textAnchor="middle"
            fill="#0f2544"
            fontSize="2.2"
            fontWeight="700"
            fontFamily="serif"
          >
            INRI
          </text>
          <path
            d="M16 16v7M13.5 20.5l2.5 1 2.5-1"
            stroke="#faf8f4"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="15.8" r="1.15" fill="#faf8f4" />
        </svg>
      </div>
    </div>
  );
}
