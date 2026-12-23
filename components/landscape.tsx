/** Decorative vector illustration. It does not depict any real railway route. */
export function RailLandscape() {
  return (
    <div className="rounded-[28px] overflow-hidden relative h-[260px] sm:h-[330px] lg:h-[375px] bg-[#E3EDE4] border border-[#D9E7D9] shadow-soft">
      <svg
        viewBox="0 0 600 400"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Ілюстрація поїзда серед зелених пагорбів"
        role="img"
      >
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#DBEBDD" />
            <stop offset="1" stopColor="#F8F4E8" />
          </linearGradient>
          <linearGradient id="body" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#DFE8DF" />
          </linearGradient>
        </defs>
        <rect width="600" height="400" fill="url(#sky)" />
        <circle cx="475" cy="89" r="49" fill="#FAE7B9" opacity=".88" />
        <path d="M0 235 Q95 162 188 227 T392 219 T600 204 L600 400 L0 400Z" fill="#B2CAB1" />
        <path d="M0 287 Q120 220 265 275 T600 232 L600 400 L0 400Z" fill="#8EAD94" />
        <path d="M0 322 Q108 283 238 313 T600 282 L600 400 L0 400Z" fill="#638B6C" />
        <path d="M-20 370 Q260 299 620 342" stroke="#5A6C5B" strokeWidth="45" fill="none" />
        <path
          d="M-20 356 Q260 287 620 330 M-20 383 Q260 314 620 357"
          stroke="#C8C2AA"
          strokeWidth="5"
          fill="none"
        />
        <g transform="translate(79 190)">
          <rect
            x="10"
            y="20"
            width="425"
            height="119"
            rx="25"
            fill="url(#body)"
            stroke="#71907A"
            strokeWidth="2"
          />
          <path d="M318 21H411Q435 21 435 44V119H318Z" fill="#E1EBE4" />
          <rect x="28" y="39" width="122" height="50" rx="12" fill="#527D6B" />
          <rect x="162" y="39" width="108" height="50" rx="10" fill="#527D6B" />
          <rect x="284" y="39" width="113" height="50" rx="10" fill="#527D6B" />
          <path d="M27 104H434" stroke="#BBAE87" strokeWidth="9" />
          <path d="M27 114H434" stroke="#476D56" strokeWidth="12" />
          <circle cx="83" cy="140" r="18" fill="#283E31" />
          <circle cx="345" cy="140" r="18" fill="#283E31" />
          <circle cx="83" cy="140" r="8" fill="#8DA694" />
          <circle cx="345" cy="140" r="8" fill="#8DA694" />
          <rect x="406" y="97" width="19" height="10" rx="5" fill="#E5B970" />
        </g>
        <path
          d="M15 350 l20 -90 l25 90M552 347l19 -115l25 115"
          stroke="#375D41"
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="30" cy="258" r="43" fill="#5A8162" />
        <circle cx="566" cy="239" r="45" fill="#557B5E" />
      </svg>
      <div className="absolute right-4 top-4 bg-white/75 backdrop-blur-sm px-3 py-2 rounded-xl text-[11px] font-bold text-forest">
        Дорога починається тут
      </div>
    </div>
  );
}
