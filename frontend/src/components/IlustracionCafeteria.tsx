/**
 * Ilustración de la cafetería (estilo anime, atardecer cálido). Decorativa:
 * se dibuja como SVG para escalar sin pérdida y no depender de archivos externos.
 */
export default function IlustracionCafeteria({ className = '' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 800 1000"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Ilustración de una cafetería acogedora al atardecer, con una taza de café humeante y un gato sobre el mostrador"
    >
      <defs>
        <linearGradient id="ic-pared" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b1a12" />
          <stop offset="1" stopColor="#4a2d1c" />
        </linearGradient>
        <linearGradient id="ic-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6c5a9e" />
          <stop offset="0.35" stopColor="#d9779b" />
          <stop offset="0.7" stopColor="#ffa56f" />
          <stop offset="1" stopColor="#ffd391" />
        </linearGradient>
        <radialGradient id="ic-sol" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff6d6" stopOpacity="1" />
          <stop offset="0.35" stopColor="#ffe3a0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffc27a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ic-luz" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffb84d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ic-madera" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8693a" />
          <stop offset="1" stopColor="#7a4626" />
        </linearGradient>
        <linearGradient id="ic-frente" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4d2d1b" />
          <stop offset="1" stopColor="#2a190e" />
        </linearGradient>
        <linearGradient id="ic-sombra" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d100a" stopOpacity="0" />
          <stop offset="1" stopColor="#1d100a" stopOpacity="0.92" />
        </linearGradient>
        <clipPath id="ic-ventana">
          <path d="M130 560V250a270 270 0 0 1 540 0v310z" />
        </clipPath>
      </defs>

      {/* Pared */}
      <rect width="800" height="1000" fill="url(#ic-pared)" />
      <g opacity="0.12" stroke="#f1dfc4" strokeWidth="2">
        {Array.from({ length: 10 }, (_, i) => (
          <line key={i} x1={i * 90 - 20} y1="0" x2={i * 90 - 20} y2="760" />
        ))}
      </g>

      {/* Ventanal con atardecer */}
      <g clipPath="url(#ic-ventana)">
        <rect x="130" y="0" width="540" height="560" fill="url(#ic-cielo)" />
        <circle cx="400" cy="430" r="190" fill="url(#ic-sol)" />
        <circle cx="400" cy="430" r="52" fill="#fff3cf" />
        {/* Nubes */}
        <g fill="#fff1e3" opacity="0.85">
          <ellipse cx="250" cy="200" rx="80" ry="16" />
          <ellipse cx="290" cy="188" rx="46" ry="14" />
          <ellipse cx="540" cy="270" rx="90" ry="15" />
          <ellipse cx="590" cy="258" rx="50" ry="13" />
          <ellipse cx="330" cy="330" rx="60" ry="10" opacity="0.7" />
        </g>
        {/* Montañas y pueblo */}
        <path d="M130 470 Q230 400 320 450 T520 440 T670 430V560H130z" fill="#8c4f6e" opacity="0.85" />
        <path d="M130 510 Q260 450 380 500 T670 490V560H130z" fill="#5b3253" />
        <g fill="#3a1f3b">
          <rect x="180" y="500" width="34" height="60" />
          <polygon points="176,500 197,478 218,500" />
          <rect x="226" y="515" width="28" height="45" />
          <polygon points="222,515 240,497 258,515" />
          <rect x="470" y="505" width="40" height="55" />
          <polygon points="466,505 490,481 514,505" />
          <rect x="525" y="520" width="26" height="40" />
          <polygon points="521,520 538,503 555,520" />
          <rect x="590" y="508" width="34" height="52" />
          <polygon points="586,508 607,486 628,508" />
        </g>
        <g fill="#ffd98a">
          <rect x="190" y="520" width="7" height="9" />
          <rect x="236" y="530" width="6" height="8" />
          <rect x="484" y="522" width="7" height="9" />
          <rect x="601" y="525" width="7" height="9" />
        </g>
        {/* Destellos */}
        <g fill="#fffbe9">
          <path d="M210 120l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" />
          <path d="M600 160l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" />
          <path d="M330 90l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
          <circle cx="520" cy="110" r="3" />
          <circle cx="260" cy="270" r="2.5" />
          <circle cx="640" cy="330" r="2.5" />
        </g>
      </g>

      {/* Marco y travesaños de la ventana */}
      <path d="M130 560V250a270 270 0 0 1 540 0v310" fill="none" stroke="#6b3e22" strokeWidth="18" strokeLinejoin="round" />
      <path d="M130 560V250a270 270 0 0 1 540 0v310" fill="none" stroke="#c98a4b" strokeWidth="3" opacity="0.7" />
      <g stroke="#6b3e22" strokeWidth="10">
        <line x1="400" y1="-20" x2="400" y2="560" />
        <line x1="130" y1="330" x2="670" y2="330" />
      </g>
      <rect x="100" y="556" width="600" height="26" rx="8" fill="url(#ic-madera)" />

      {/* Plantas en el alféizar */}
      <g>
        <path d="M168 556h46l-6 -44h-34z" fill="#c98a4b" />
        <path d="M191 512c-26 -10 -34 -38 -26 -56 18 8 30 28 26 56z" fill="#5d9b5a" />
        <path d="M191 512c4 -26 22 -46 42 -50 6 20 -8 42 -42 50z" fill="#7bb56c" />
        <path d="M191 512c-2 -30 4 -58 14 -76 10 22 4 52 -14 76z" fill="#4e8a50" />
        <path d="M596 556h42l-5 -36h-32z" fill="#f1dfc4" />
        <path d="M617 520c-18 -8 -26 -26 -22 -42 16 6 24 22 22 42z" fill="#6aa862" />
        <path d="M617 520c2 -20 16 -34 30 -36 4 16 -8 30 -30 36z" fill="#86c077" />
      </g>

      {/* Guirnalda de luces */}
      <path d="M0 40Q200 120 400 50T800 40" fill="none" stroke="#1d100a" strokeWidth="3" />
      <g>
        {[
          [50, 70], [120, 93], [195, 105], [270, 100], [345, 80], [420, 56],
          [495, 62], [570, 84], [645, 98], [720, 86], [780, 60],
        ].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y + 8} r="22" fill="url(#ic-luz)" />
            <circle cx={x} cy={y + 8} r="5" fill="#fff1b8" />
          </g>
        ))}
      </g>

      {/* Lámparas colgantes */}
      {[110, 690].map((x) => (
        <g key={x}>
          <line x1={x} y1="0" x2={x} y2="190" stroke="#1d100a" strokeWidth="3" />
          <circle cx={x} cy="262" r="86" fill="url(#ic-luz)" />
          <path d={`M${x - 38} 232a38 38 0 0 1 76 0z`} fill="#3a2315" />
          <path d={`M${x - 38} 232h76l-8 14h-60z`} fill="#c98a4b" />
          <ellipse cx={x} cy="250" rx="22" ry="8" fill="#ffe7a5" />
        </g>
      ))}

      {/* Repisa con tazas (pared izquierda y derecha, bajo las lámparas) */}
      <g>
        <rect x="24" y="640" width="150" height="12" rx="4" fill="url(#ic-madera)" />
        <g>
          <path d="M44 640v-28h26v28z" fill="#f1dfc4" />
          <path d="M70 620h8a7 7 0 0 1 0 14h-8" fill="none" stroke="#f1dfc4" strokeWidth="4" />
          <path d="M92 640v-34h22v34z" fill="#d9779b" />
          <path d="M114 616h7a6 6 0 0 1 0 12h-7" fill="none" stroke="#d9779b" strokeWidth="4" />
          <path d="M134 640v-24h24v24z" fill="#8fc4b2" />
        </g>
        <rect x="628" y="660" width="150" height="12" rx="4" fill="url(#ic-madera)" />
        <g>
          <rect x="646" y="618" width="34" height="42" rx="6" fill="#f1dfc4" />
          <rect x="652" y="626" width="22" height="10" rx="2" fill="#8a5230" />
          <rect x="690" y="632" width="30" height="28" rx="5" fill="#ffd391" />
          <rect x="732" y="610" width="28" height="50" rx="6" fill="#b5593c" />
        </g>
      </g>

      {/* Sombra inferior para que el texto sea legible */}
      <rect y="560" width="800" height="440" fill="url(#ic-sombra)" />

      {/* Mostrador */}
      <rect x="0" y="790" width="800" height="210" fill="url(#ic-frente)" />
      <g stroke="#6b3e22" strokeWidth="2" opacity="0.6">
        {Array.from({ length: 14 }, (_, i) => (
          <line key={i} x1={i * 62} y1="840" x2={i * 62} y2="1000" />
        ))}
      </g>
      <rect x="0" y="770" width="800" height="30" fill="url(#ic-madera)" />
      <rect x="0" y="770" width="800" height="4" fill="#d9a066" opacity="0.8" />

      {/* Máquina de espresso */}
      <g>
        <rect x="52" y="636" width="180" height="134" rx="14" fill="#c9553b" />
        <rect x="52" y="636" width="180" height="22" rx="10" fill="#e07a52" />
        <rect x="70" y="672" width="144" height="44" rx="8" fill="#2a190e" />
        <rect x="86" y="684" width="36" height="22" rx="3" fill="#ffd391" opacity="0.9" />
        <circle cx="150" cy="695" r="9" fill="#f1dfc4" />
        <circle cx="182" cy="695" r="9" fill="#f1dfc4" />
        <rect x="104" y="720" width="12" height="22" fill="#a8693a" />
        <rect x="90" y="738" width="44" height="32" rx="4" fill="#f1dfc4" />
        <rect x="150" y="730" width="40" height="40" rx="4" fill="#2a190e" />
        <path d="M60 636h164" stroke="#fff3cf" strokeWidth="2" opacity="0.5" />
      </g>

      {/* Gato sobre el mostrador */}
      <g>
        <ellipse cx="640" cy="762" rx="78" ry="12" fill="#1d100a" opacity="0.35" />
        <path d="M570 766c-6 -52 20 -88 66 -88s74 36 66 88z" fill="#f4a85e" />
        <path d="M606 700c-6 14 -2 36 6 52" fill="none" stroke="#c97b34" strokeWidth="7" strokeLinecap="round" />
        <path d="M636 690c-4 16 0 40 4 60" fill="none" stroke="#c97b34" strokeWidth="7" strokeLinecap="round" />
        <path d="M702 740c34 -2 52 -26 40 -50" fill="none" stroke="#f4a85e" strokeWidth="16" strokeLinecap="round" />
        <path d="M702 740c34 -2 52 -26 40 -50" fill="none" stroke="#c97b34" strokeWidth="5" strokeDasharray="6 12" strokeLinecap="round" />
        {/* Cabeza */}
        <g>
          <polygon points="574,628 586,584 618,612" fill="#f4a85e" />
          <polygon points="582,622 588,598 606,614" fill="#ffc9c0" />
          <polygon points="690,628 678,584 646,612" fill="#f4a85e" />
          <polygon points="682,622 676,598 658,614" fill="#ffc9c0" />
          <ellipse cx="632" cy="648" rx="62" ry="50" fill="#f4a85e" />
          <ellipse cx="632" cy="666" rx="30" ry="22" fill="#fff0d9" />
          {/* Ojos grandes estilo anime */}
          <g>
            <ellipse cx="606" cy="646" rx="14" ry="17" fill="#2a190e" />
            <ellipse cx="658" cy="646" rx="14" ry="17" fill="#2a190e" />
            <ellipse cx="606" cy="646" rx="9" ry="12" fill="#6b4a9e" />
            <ellipse cx="658" cy="646" rx="9" ry="12" fill="#6b4a9e" />
            <circle cx="601" cy="639" r="5" fill="#fff" />
            <circle cx="653" cy="639" r="5" fill="#fff" />
            <circle cx="611" cy="652" r="2.5" fill="#fff" />
            <circle cx="663" cy="652" r="2.5" fill="#fff" />
          </g>
          <ellipse cx="584" cy="668" rx="10" ry="6" fill="#ff8f8f" opacity="0.55" />
          <ellipse cx="680" cy="668" rx="10" ry="6" fill="#ff8f8f" opacity="0.55" />
          <path d="M628 664l4 5 4-5z" fill="#d9777f" />
          <path d="M620 672q6 7 12 0q6 7 12 0" fill="none" stroke="#7a3f28" strokeWidth="2.5" strokeLinecap="round" />
          <g stroke="#fff0d9" strokeWidth="2" strokeLinecap="round">
            <line x1="570" y1="662" x2="548" y2="656" />
            <line x1="570" y1="670" x2="548" y2="674" />
            <line x1="694" y1="662" x2="716" y2="656" />
            <line x1="694" y1="670" x2="716" y2="674" />
          </g>
        </g>
      </g>

      {/* Taza humeante en primer plano */}
      <g>
        <ellipse cx="360" cy="812" rx="150" ry="22" fill="#1d100a" opacity="0.4" />
        <ellipse cx="360" cy="796" rx="140" ry="20" fill="#f1dfc4" />
        <ellipse cx="360" cy="792" rx="140" ry="20" fill="#fff6e4" />
        <path d="M260 700h200v40a100 90 0 0 1 -200 0z" fill="#fff6e4" />
        <path d="M260 700h200v22H260z" fill="#fff6e4" />
        <path d="M440 724h34a38 38 0 0 1 0 76h-48" fill="none" stroke="#fff6e4" strokeWidth="18" strokeLinecap="round" />
        <path d="M282 740c10 56 44 82 78 82" fill="none" stroke="#e7d2b4" strokeWidth="10" strokeLinecap="round" opacity="0.7" />
        <ellipse cx="360" cy="702" rx="100" ry="15" fill="#5a3418" />
        <ellipse cx="360" cy="702" rx="86" ry="11" fill="#8a5230" />
        {/* Arte latte: corazón */}
        <path d="M360 710c-22 -8 -30 -20 -20 -28 8 -6 16 0 20 6 4 -6 12 -12 20 -6 10 8 2 20 -20 28z" fill="#fff0d9" opacity="0.95" />
        {/* Brillos */}
        <path d="M290 742c4 24 16 40 30 52" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
        {/* Vapor */}
        <g fill="none" stroke="#fff6e4" strokeWidth="10" strokeLinecap="round" opacity="0.55">
          <path d="M325 668c-22 -22 22 -40 0 -62s22 -38 4 -58" />
          <path d="M365 664c-20 -22 20 -42 0 -66s20 -42 2 -66" />
          <path d="M405 668c-22 -22 22 -38 0 -60s22 -38 4 -56" />
        </g>
      </g>

      {/* Croissant / concha en un plato */}
      <g>
        <ellipse cx="560" cy="804" rx="70" ry="12" fill="#f1dfc4" />
        <ellipse cx="560" cy="800" rx="70" ry="12" fill="#fff6e4" />
        <path d="M512 796c0 -34 26 -52 48 -52s48 18 48 52z" fill="#e8a45c" />
        <path d="M512 796c0 -34 26 -52 48 -52s48 18 48 52z" fill="none" stroke="#b86f2f" strokeWidth="3" />
        <g stroke="#fff0d9" strokeWidth="4" strokeLinecap="round" opacity="0.9">
          <path d="M528 784c14 -20 34 -30 48 -30" />
          <path d="M540 790c14 -16 30 -24 44 -24" />
          <path d="M552 794c10 -10 22 -16 34 -16" />
        </g>
      </g>

      {/* Partículas cálidas */}
      <g fill="#ffe3a0" opacity="0.8">
        <circle cx="70" cy="560" r="3" />
        <circle cx="740" cy="520" r="2.5" />
        <circle cx="330" cy="610" r="2" />
        <circle cx="480" cy="640" r="2.5" />
        <circle cx="720" cy="610" r="2" />
      </g>
    </svg>
  )
}
