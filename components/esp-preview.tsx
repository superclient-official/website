export function EspPreview() {
  return (
    <div className="esp-frame" role="img" aria-label="Preview of SuperClient's ESP and Tracers overlay in a Minecraft-style scene">
      <svg
        viewBox="0 0 620 380"
        xmlns="http://www.w3.org/2000/svg"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        <defs>
          <linearGradient id="esp-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#060b24" />
            <stop offset="55%" stopColor="#111c4d" />
            <stop offset="100%" stopColor="#2a1c46" />
          </linearGradient>
          <linearGradient id="esp-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10281f" />
            <stop offset="100%" stopColor="#040c0b" />
          </linearGradient>
          <radialGradient id="esp-moon-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#a9dcff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#a9dcff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="esp-label" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#07122a" />
            <stop offset="100%" stopColor="#0b1e42" />
          </linearGradient>
          <linearGradient id="esp-label-red" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#260812" />
            <stop offset="100%" stopColor="#3d0c1c" />
          </linearGradient>
          <pattern id="esp-ground-grid" width="34" height="26" patternUnits="userSpaceOnUse">
            <path d="M 34 0 L 0 0 0 26" fill="none" stroke="#38d39f" strokeOpacity="0.13" strokeWidth="1" />
          </pattern>
        </defs>

        {/* sky */}
        <rect width="620" height="380" fill="url(#esp-sky)" />
        {[
          [40, 42, 1.2], [96, 78, 0.9], [148, 34, 1.1], [208, 66, 0.8], [262, 28, 1.0],
          [330, 72, 0.8], [392, 38, 1.2], [446, 84, 0.9], [566, 112, 1.0], [596, 46, 0.8],
          [72, 114, 0.8], [486, 28, 0.9], [182, 106, 0.7], [296, 104, 0.8], [540, 142, 0.7],
        ].map(([cx, cy, r], index) => (
          <circle key={index} cx={cx} cy={cy} r={r} fill="#cfe9ff" opacity="0.75" />
        ))}
        <circle cx="510" cy="72" r="58" fill="url(#esp-moon-glow)" />
        <circle cx="510" cy="72" r="21" fill="#cfe9ff" opacity="0.9" />
        <circle cx="502" cy="66" r="4" fill="#a9c9e8" opacity="0.55" />
        <circle cx="517" cy="80" r="2.6" fill="#a9c9e8" opacity="0.55" />

        {/* mountains */}
        <polygon points="0,196 70,128 138,168 214,108 296,182 372,138 460,188 548,144 620,190 620,210 0,210" fill="#0a1233" />
        <polygon points="0,200 90,158 180,190 264,152 356,196 448,164 542,198 620,176 620,214 0,214" fill="#0c1830" opacity="0.9" />

        {/* ground */}
        <rect x="0" y="196" width="620" height="184" fill="url(#esp-ground)" />
        <rect x="0" y="196" width="620" height="184" fill="url(#esp-ground-grid)" opacity="0.8" />
        <polygon points="0,196 620,196 620,206 0,206" fill="#1b4434" />
        {/* perspective paths */}
        {[
          "M310,196 L210,380", "M310,196 L270,380", "M310,196 L310,380", "M310,196 L350,380", "M310,196 L410,380",
          "M310,196 L60,380", "M310,196 L560,380",
        ].map((d, index) => (
          <path key={index} d={d} stroke="#67e8b6" strokeOpacity="0.12" strokeWidth="1" fill="none" />
        ))}
        {[222, 252, 290, 336].map((y) => (
          <line key={y} x1="0" y1={y} x2="620" y2={y} stroke="#67e8b6" strokeOpacity="0.11" strokeWidth="1" />
        ))}

        {/* blocky trees */}
        <g opacity="0.9">
          <rect x="56" y="182" width="14" height="52" fill="#1c130d" />
          <rect x="34" y="150" width="58" height="40" fill="#103b2a" />
          <rect x="42" y="136" width="42" height="18" fill="#155038" />
          <rect x="34" y="150" width="58" height="6" fill="#1f6a49" opacity="0.65" />
        </g>
        <g opacity="0.85">
          <rect x="548" y="180" width="14" height="52" fill="#1c130d" />
          <rect x="526" y="148" width="58" height="40" fill="#0e3527" />
          <rect x="534" y="134" width="42" height="18" fill="#154a34" />
          <rect x="526" y="148" width="58" height="6" fill="#1c6042" opacity="0.65" />
        </g>

        {/* tracers */}
        <line x1="310" y1="380" x2="413" y2="250" stroke="#4fc3f7" strokeWidth="1.4" strokeDasharray="5 5" opacity="0.9" />
        <line x1="310" y1="380" x2="184" y2="254" stroke="#ff4266" strokeWidth="1.4" strokeDasharray="5 5" opacity="0.9" />
        <circle cx="413" cy="250" r="2.6" fill="#4fc3f7" />
        <circle cx="184" cy="254" r="2.6" fill="#ff4266" />

        {/* target 1 — cyan */}
        <rect x="394" y="154" width="38" height="96" fill="#4fc3f7" fillOpacity="0.09" stroke="#4fc3f7" strokeWidth="1.4" />
        <path d="M388,160 L388,154 L394,154 M426,154 L432,154 L432,160 M432,244 L432,250 L426,250 M394,250 L388,250 L388,244" fill="none" stroke="#4fc3f7" strokeWidth="1.8" />
        <g>
          <rect x="405" y="160" width="16" height="16" fill="#c98d6b" />
          <rect x="405" y="160" width="16" height="5" fill="#2a1b14" />
          <rect x="403" y="176" width="20" height="30" fill="#1f8fbf" />
          <rect x="403" y="176" width="20" height="5" fill="#5fd1ff" />
          <rect x="405" y="206" width="7" height="26" fill="#1b2440" />
          <rect x="414" y="206" width="7" height="26" fill="#1b2440" />
          <rect x="401" y="178" width="4" height="24" fill="#c98d6b" />
          <rect x="421" y="178" width="4" height="24" fill="#c98d6b" />
        </g>
        <rect x="394" y="128" width="96" height="21" rx="3" fill="url(#esp-label)" stroke="#4fc3f7" strokeWidth="1" />
        <text x="402" y="142" fill="#e8f4ff" fontSize="10" fontWeight="600">Player 42</text>
        <text x="462" y="142" fill="#4fc3f7" fontSize="10" fontWeight="600">20 ♥</text>
        <rect x="404" y="252" width="38" height="4" rx="1" fill="#0a1a2e" />
        <rect x="404" y="252" width="38" height="4" rx="1" fill="#4fc3f7" />
        <rect x="404" y="258" width="38" height="4" rx="1" fill="#0a1a2e" />
        <rect x="404" y="258" width="26" height="4" rx="1" fill="#ff4266" />

        {/* target 2 — red */}
        <rect x="166" y="162" width="36" height="92" fill="#ff4266" fillOpacity="0.09" stroke="#ff4266" strokeWidth="1.4" />
        <path d="M160,168 L160,162 L166,162 M196,162 L202,162 L202,168 M202,248 L202,254 L196,254 M166,254 L160,254 L160,248" fill="none" stroke="#ff4266" strokeWidth="1.8" />
        <g>
          <rect x="177" y="168" width="15" height="15" fill="#d7a27f" />
          <rect x="177" y="168" width="15" height="6" fill="#5a1f1f" />
          <rect x="175" y="183" width="19" height="28" fill="#a62a45" />
          <rect x="175" y="183" width="19" height="5" fill="#ff6b85" />
          <rect x="177" y="211" width="6" height="25" fill="#22182e" />
          <rect x="186" y="211" width="6" height="25" fill="#22182e" />
          <rect x="173" y="185" width="3.5" height="22" fill="#d7a27f" />
          <rect x="192" y="185" width="3.5" height="22" fill="#d7a27f" />
        </g>
        <rect x="160" y="137" width="86" height="21" rx="3" fill="url(#esp-label-red)" stroke="#ff4266" strokeWidth="1" />
        <text x="168" y="151" fill="#ffe9ee" fontSize="10" fontWeight="600">Alex</text>
        <text x="216" y="151" fill="#ff7e96" fontSize="10" fontWeight="600">18 ♥</text>
        <rect x="166" y="256" width="36" height="4" rx="1" fill="#2a0a14" />
        <rect x="166" y="256" width="36" height="4" rx="1" fill="#ff4266" />
        <rect x="166" y="262" width="36" height="4" rx="1" fill="#2a0a14" />
        <rect x="166" y="262" width="20" height="4" rx="1" fill="#ffb347" />

        {/* HUD: compass */}
        <g>
          <rect x="216" y="16" width="188" height="24" rx="4" fill="#060b1c" fillOpacity="0.82" stroke="#4fc3f7" strokeOpacity="0.28" />
          <text x="228" y="32" fill="#8ea4c9" fontSize="10" letterSpacing="1">W</text>
          <text x="262" y="32" fill="#8ea4c9" fontSize="10" letterSpacing="1">NW</text>
          <text x="302" y="32" fill="#e8f4ff" fontSize="10" fontWeight="700" letterSpacing="1">N</text>
          <text x="336" y="32" fill="#8ea4c9" fontSize="10" letterSpacing="1">NE</text>
          <text x="374" y="32" fill="#8ea4c9" fontSize="10" letterSpacing="1">E</text>
          <polygon points="310,40 305,47 315,47" fill="#4fc3f7" />
        </g>

        {/* HUD: toggle pills */}
        <g>
          <rect x="16" y="16" width="72" height="24" rx="5" fill="#060b1c" fillOpacity="0.82" stroke="#4fc3f7" strokeOpacity="0.45" />
          <circle cx="29" cy="28" r="3.5" fill="#4fc3f7" />
          <text x="39" y="32" fill="#e8f4ff" fontSize="10" fontWeight="700" letterSpacing="1">ESP ON</text>
          <rect x="96" y="16" width="92" height="24" rx="5" fill="#060b1c" fillOpacity="0.82" stroke="#4fc3f7" strokeOpacity="0.3" />
          <circle cx="109" cy="28" r="3.5" fill="#4fc3f7" />
          <text x="119" y="32" fill="#e8f4ff" fontSize="10" fontWeight="700" letterSpacing="1">TRACERS ON</text>
        </g>

        {/* HUD: bottom bars */}
        <g>
          <rect x="16" y="332" width="222" height="32" rx="6" fill="#060b1c" fillOpacity="0.86" stroke="#4fc3f7" strokeOpacity="0.24" />
          <text x="28" y="352" fill="#8ea4c9" fontSize="10" letterSpacing="0.8">XYZ</text>
          <text x="60" y="352" fill="#e8f4ff" fontSize="10" fontWeight="600" letterSpacing="0.8">128 / 64 / -342</text>
          <text x="178" y="352" fill="#4fc3f7" fontSize="10" fontWeight="600" letterSpacing="0.8">PLAINS</text>
          <rect x="446" y="332" width="158" height="32" rx="6" fill="#060b1c" fillOpacity="0.86" stroke="#4fc3f7" strokeOpacity="0.24" />
          <text x="458" y="352" fill="#8ea4c9" fontSize="10" letterSpacing="0.8">2 entities tracked</text>
        </g>
      </svg>
    </div>
  );
}
