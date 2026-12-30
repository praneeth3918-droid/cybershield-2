import { forwardRef, useId } from "react";

/**
 * CyberShield 2.0 Iconic Emblem:
 * Faceted armor shield + opposing Threat/Counter circuit wings + sleek
 * geometric cyber vault lock core (angled armored shackle & glowing aperture).
 */
const CyberShieldLogo = forwardRef(function CyberShieldLogo(
  {
    className = "h-8 w-8",
    showWordmark = false,
    isDark = true,
    idPrefix = "",
  },
  ref
) {
  const reactId = useId().replace(/:/g, "");
  const uid = idPrefix || `cs-sh-${reactId}`;

  const cyan = isDark ? "#22D3EE" : "#0284C7";
  const indigo = isDark ? "#6366F1" : "#3730A3";
  const violet = isDark ? "#A855F7" : "#6D28D9";
  const bright = isDark ? "#F0F9FF" : "#FFFFFF";
  const plateTop = isDark ? "#1E293B" : "#E2E8F0";
  const plateMid = isDark ? "#0F172A" : "#CBD5E1";
  const plateDark = isDark ? "#03050B" : "#94A3B8";

  const svg = (
    <svg
      ref={ref}
      viewBox="0 0 280 330"
      className={`${className} overflow-visible`}
      style={
        isDark
          ? undefined
          : { filter: "drop-shadow(0 0 8px rgba(109, 40, 217, 0.35))" }
      }
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={cyan} />
          <stop offset="50%" stopColor={indigo} />
          <stop offset="100%" stopColor={violet} />
        </linearGradient>
        <linearGradient id={`${uid}-plate-a`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={plateTop} />
          <stop offset="100%" stopColor={plateDark} />
        </linearGradient>
        <linearGradient id={`${uid}-plate-b`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={plateMid} />
          <stop offset="100%" stopColor={plateDark} />
        </linearGradient>
        <linearGradient id={`${uid}-lock`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={bright} />
          <stop offset="48%" stopColor={cyan} />
          <stop offset="100%" stopColor={violet} />
        </linearGradient>
        <radialGradient id={`${uid}-core-glow`} cx="50%" cy="52%" r="50%">
          <stop offset="0%" stopColor={cyan} stopOpacity={isDark ? "0.52" : "0.32"} />
          <stop offset="55%" stopColor={violet} stopOpacity={isDark ? "0.26" : "0.14"} />
          <stop offset="100%" stopColor={violet} stopOpacity="0" />
        </radialGradient>
        <filter id={`${uid}-glow`} x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="3.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Outer Faceted Shield Armor */}
      <g id="outer-shield" data-layer="outer-shield">
        <path
          d="M140 14 L248 58 L236 180 C229 238 188 284 140 316 C92 284 51 238 44 180 L32 58 Z"
          fill={`url(#${uid}-plate-a)`}
          stroke={`url(#${uid}-rim)`}
          strokeWidth={isDark ? "4" : "5"}
          strokeLinejoin="round"
          filter={`url(#${uid}-glow)`}
          className="cs-draw-path"
        />
        <path
          d="M140 14 L140 316 C92 284 51 238 44 180 L32 58 Z"
          fill={`url(#${uid}-plate-b)`}
          opacity="0.52"
        />
        <path
          d="M140 32 L228 68 L218 176 C212 224 179 264 140 292 C101 264 68 224 62 176 L52 68 Z"
          fill={isDark ? "rgba(4,7,16,0.88)" : "rgba(255,255,255,0.82)"}
          stroke={`url(#${uid}-rim)`}
          strokeWidth={isDark ? "1.5" : "2.1"}
          className="cs-draw-path"
        />
        <circle cx="140" cy="166" r="78" fill={`url(#${uid}-core-glow)`} />
      </g>

      {/* Precision Circuit Traces & Rotating Lock Ring */}
      <g id="circuit-traces" data-layer="circuit-traces">
        <circle
          cx="140"
          cy="166"
          r="66"
          stroke={cyan}
          strokeWidth={isDark ? "1.1" : "1.6"}
          strokeDasharray="8 6"
          opacity={isDark ? "0.62" : "0.78"}
          className="cs-draw-path"
        />
        <g
          stroke={`url(#${uid}-rim)`}
          strokeWidth={isDark ? "1.5" : "2.1"}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={isDark ? "0.86" : "0.95"}
        >
          <path d="M140 32 V86" className="cs-draw-path" />
          <path d="M140 238 V290" className="cs-draw-path" />
          <path d="M72 86 L98 112" className="cs-draw-path" />
          <path d="M208 86 L182 112" className="cs-draw-path" />
          <path d="M62 166 H82" className="cs-draw-path" />
          <path d="M218 166 H198" className="cs-draw-path" />
          <path d="M84 234 L106 212" className="cs-draw-path" />
          <path d="M196 234 L174 212" className="cs-draw-path" />
        </g>
        <g fill={cyan} filter={`url(#${uid}-glow)`}>
          <circle cx="72" cy="86" r="2.8" />
          <circle cx="208" cy="86" r="2.8" />
          <circle cx="62" cy="166" r="2.6" />
          <circle cx="218" cy="166" r="2.6" />
          <circle cx="84" cy="234" r="2.8" />
          <circle cx="196" cy="234" r="2.8" />
          <circle cx="140" cy="290" r="3.2" />
        </g>
      </g>

      {/* Opposing Locking Clamp Wings (Threat & Counter) */}
      <g id="core-left" data-layer="core-left" filter={`url(#${uid}-glow)`}>
        <path
          d="M100 132 L78 166 L100 200 L89 200 L67 166 L89 132 Z"
          fill={isDark ? "rgba(34,211,238,0.22)" : "rgba(2,132,199,0.2)"}
          stroke={cyan}
          strokeWidth="2"
          strokeLinejoin="round"
          className="cs-draw-path"
        />
      </g>
      <g id="core-right" data-layer="core-right" filter={`url(#${uid}-glow)`}>
        <path
          d="M180 132 L202 166 L180 200 L191 200 L213 166 L191 132 Z"
          fill={isDark ? "rgba(168,85,247,0.22)" : "rgba(124,58,237,0.2)"}
          stroke={violet}
          strokeWidth="2"
          strokeLinejoin="round"
          className="cs-draw-path"
        />
      </g>

      {/* Armored Cyber Vault Shackle (angled geometric arch) */}
      <g id="padlock-shackle" data-layer="padlock-shackle" filter={`url(#${uid}-glow)`}>
        <path
          d="M116 146 V120 L128 102 H152 L164 120 V146"
          stroke={`url(#${uid}-lock)`}
          strokeWidth="8.5"
          strokeLinecap="square"
          strokeLinejoin="miter"
          className="cs-draw-path"
        />
        <path
          d="M126 146 V123 L134 111 H146 L154 123 V146"
          stroke={bright}
          strokeWidth="1.4"
          opacity="0.7"
        />
      </g>

      {/* Chamfered Armored Lock Body + Glowing Security Aperture */}
      <g id="padlock-body" data-layer="padlock-body" filter={`url(#${uid}-glow)`}>
        <polygon
          points="108,144 172,144 182,154 182,208 172,218 108,218 98,208 98,154"
          fill={isDark ? "rgba(10,16,32,0.9)" : "rgba(255,255,255,0.88)"}
          stroke={`url(#${uid}-lock)`}
          strokeWidth="3.2"
          strokeLinejoin="round"
          className="cs-draw-path"
        />
        {/* Inner glowing diamond keyhole aperture */}
        <polygon
          points="140,160 153,176 140,188 127,176"
          fill={`url(#${uid}-lock)`}
        />
        <polygon points="136,186 144,186 146,204 134,204" fill={`url(#${uid}-lock)`} />
        <circle cx="140" cy="175" r="3.6" fill={bright} />
      </g>

      {/* Electric Cyan & Violet Plasma Filaments hugging facets */}
      <g id="energy-arcs" data-layer="energy-arcs" opacity={isDark ? "0.92" : "0.94"}>
        <path
          d="M30 78 L22 98 L34 116 L24 138 L37 156"
          stroke={cyan}
          strokeWidth={isDark ? "1.8" : "2.4"}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${uid}-glow)`}
          className="cs-draw-path"
        />
        <path
          d="M250 78 L258 98 L246 116 L256 138 L243 156"
          stroke={violet}
          strokeWidth={isDark ? "1.8" : "2.4"}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${uid}-glow)`}
          className="cs-draw-path"
        />
      </g>
    </svg>
  );

  if (!showWordmark) return svg;

  return (
    <div className="inline-flex items-center gap-3">
      {svg}
      <span
        className={`font-display text-lg font-semibold tracking-[0.06em] ${
          isDark ? "text-white" : "text-slate-900"
        }`}
      >
        CYBERSHIELD{" "}
        <span className={isDark ? "text-cyan-400" : "text-sky-600"}>2.0</span>
      </span>
    </div>
  );
});

export default CyberShieldLogo;
