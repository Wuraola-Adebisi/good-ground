import type { CSSProperties } from 'react';

const fill = (value: string): CSSProperties => ({ fill: value });

/** Large hero scene: a small street of houses under a soft sun. Decorative only. */
export function HeroScene({ className = '' }: { className?: string }) {
  return (
    <svg className={'art-scene ' + className} viewBox="0 0 600 480" role="img" aria-hidden="true" focusable="false">
      <circle cx="448" cy="124" r="96" fill="#FFF3C4" opacity=".55" />
      <circle cx="448" cy="124" r="62" fill="#FFE48F" />
      <g fill="#fff" opacity=".92">
        <rect x="58" y="86" width="132" height="34" rx="17" />
        <rect x="92" y="64" width="80" height="34" rx="17" />
        <rect x="360" y="212" width="116" height="28" rx="14" />
      </g>
      <path d="M-900 352 H0 C 110 292 210 300 300 336 C 400 372 500 300 600 330 H1500 V560 H-900Z" fill="#D9CFF4" />
      <path d="M-900 400 H0 C 120 352 240 372 330 392 C 440 416 520 372 600 384 H1500 V560 H-900Z" fill="#FFD3B5" />

      <g>
        <rect x="76" y="238" width="92" height="150" rx="46" ry="46" fill="#F8CEDA" />
        <rect x="76" y="300" width="92" height="88" fill="#F8CEDA" />
        <rect x="104" y="268" width="36" height="46" rx="18" fill="#FFF0A8" />
        <rect x="100" y="338" width="44" height="50" rx="22" ry="22" fill="#FFF8EE" />
        <rect x="100" y="364" width="44" height="24" fill="#FFF8EE" />
      </g>

      <g>
        <rect x="428" y="262" width="104" height="126" rx="14" fill="#BFE3FA" />
        <rect x="428" y="240" width="104" height="36" rx="18" fill="#9CCBF0" />
        <rect x="450" y="294" width="26" height="36" rx="13" fill="#FFF8EE" />
        <rect x="486" y="294" width="26" height="36" rx="13" fill="#FFF8EE" />
        <rect x="462" y="346" width="36" height="42" rx="18" ry="18" fill="#243B6B" />
        <rect x="462" y="366" width="36" height="22" fill="#243B6B" />
      </g>

      <g>
        <rect x="176" y="228" width="248" height="164" fill="#FFF8EE" />
        <path d="M156 236 L300 116 L444 236 Z" fill="#F4A98F" stroke="#F4A98F" strokeWidth="14" strokeLinejoin="round" />
        <circle cx="300" cy="190" r="22" fill="#BFE3FA" />
        <circle cx="300" cy="190" r="22" fill="none" stroke="#fff" strokeWidth="6" />
        <rect x="204" y="262" width="52" height="64" rx="26" ry="26" fill="#BFE3FA" />
        <rect x="204" y="262" width="52" height="64" rx="26" ry="26" fill="none" stroke="#fff" strokeWidth="6" />
        <rect x="344" y="262" width="52" height="64" rx="26" ry="26" fill="#BFE3FA" />
        <rect x="344" y="262" width="52" height="64" rx="26" ry="26" fill="none" stroke="#fff" strokeWidth="6" />
        <rect x="270" y="302" width="60" height="90" rx="30" ry="30" fill="#243B6B" />
        <rect x="270" y="342" width="60" height="50" fill="#243B6B" />
        <circle cx="318" cy="352" r="4" fill="#FFE48F" />
        <rect x="170" y="388" width="260" height="10" rx="5" fill="#EDE3D6" />
      </g>

      <g stroke="#243B6B" strokeWidth="4" strokeLinecap="round">
        <line x1="42" y1="396" x2="42" y2="338" />
        <line x1="560" y1="396" x2="560" y2="344" />
        <line x1="198" y1="440" x2="198" y2="410" />
        <line x1="404" y1="444" x2="404" y2="414" />
      </g>
      <circle cx="42" cy="324" r="22" fill="#F8CEDA" />
      <circle cx="560" cy="330" r="20" fill="#DDD4F7" />
      <circle cx="198" cy="402" r="14" fill="#FFEFA3" />
      <circle cx="404" cy="406" r="14" fill="#F8CEDA" />

      <g fill="#fff" opacity=".95">
        <path d="M520 150 l5 14 14 5 -14 5 -5 14 -5 -14 -14 -5 14 -5z" />
        <path d="M120 170 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3z" />
        <path d="M250 70 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3z" />
      </g>
    </svg>
  );
}

/** Small house tile for property cards. Colours come from the parent's tone class. */
export function HouseTile({ variant = 0, className = '' }: { variant?: number; className?: string }) {
  const v = ((variant % 4) + 4) % 4;
  return (
    <svg className={'art-tile ' + className} viewBox="0 0 280 170" role="img" aria-hidden="true" focusable="false">
      <circle cx="214" cy="48" r="26" style={fill('var(--tile-sun)')} />
      <ellipse cx="140" cy="168" rx="190" ry="44" style={fill('var(--tile-ground)')} />
      {v === 0 && (
        <g>
          <rect x="82" y="78" width="116" height="80" style={fill('var(--tile-wall)')} />
          <path d="M70 84 L140 28 L210 84Z" style={{ fill: 'var(--tile-roof)', stroke: 'var(--tile-roof)', strokeWidth: 10, strokeLinejoin: 'round' }} />
          <rect x="98" y="100" width="26" height="32" rx="13" style={fill('var(--tile-accent)')} />
          <rect x="156" y="100" width="26" height="32" rx="13" style={fill('var(--tile-accent)')} />
          <rect x="124" y="118" width="32" height="40" rx="16" ry="16" fill="#243B6B" />
          <rect x="124" y="136" width="32" height="22" fill="#243B6B" />
        </g>
      )}
      {v === 1 && (
        <g>
          <rect x="104" y="30" width="72" height="128" rx="36" ry="36" style={fill('var(--tile-wall)')} />
          <rect x="104" y="80" width="72" height="78" style={fill('var(--tile-wall)')} />
          <rect x="126" y="52" width="28" height="34" rx="14" style={fill('var(--tile-accent)')} />
          <rect x="126" y="100" width="28" height="20" rx="4" style={fill('var(--tile-roof)')} />
          <rect x="124" y="126" width="32" height="32" rx="16" ry="16" fill="#243B6B" />
          <rect x="124" y="140" width="32" height="18" fill="#243B6B" />
          <rect x="62" y="104" width="38" height="54" rx="19" style={fill('var(--tile-roof)')} />
          <rect x="180" y="116" width="40" height="42" rx="8" style={fill('var(--tile-roof)')} />
        </g>
      )}
      {v === 2 && (
        <g>
          <rect x="60" y="72" width="94" height="86" rx="8" style={fill('var(--tile-wall)')} />
          <rect x="146" y="50" width="76" height="108" rx="8" style={fill('var(--tile-roof)')} />
          <rect x="74" y="88" width="24" height="26" rx="12" style={fill('var(--tile-accent)')} />
          <rect x="112" y="88" width="24" height="26" rx="12" style={fill('var(--tile-accent)')} />
          <rect x="162" y="68" width="18" height="22" rx="9" style={fill('var(--tile-wall)')} />
          <rect x="188" y="68" width="18" height="22" rx="9" style={fill('var(--tile-wall)')} />
          <rect x="162" y="104" width="18" height="22" rx="9" style={fill('var(--tile-wall)')} />
          <rect x="188" y="104" width="18" height="22" rx="9" style={fill('var(--tile-wall)')} />
          <rect x="88" y="124" width="30" height="34" rx="15" ry="15" fill="#243B6B" />
          <rect x="88" y="140" width="30" height="18" fill="#243B6B" />
        </g>
      )}
      {v === 3 && (
        <g>
          <rect x="70" y="84" width="140" height="74" rx="10" style={fill('var(--tile-wall)')} />
          <path d="M58 92 Q140 14 222 92Z" style={fill('var(--tile-roof)')} />
          <circle cx="140" cy="76" r="14" style={fill('var(--tile-accent)')} />
          <rect x="86" y="104" width="28" height="30" rx="14" style={fill('var(--tile-accent)')} />
          <rect x="166" y="104" width="28" height="30" rx="14" style={fill('var(--tile-accent)')} />
          <rect x="123" y="116" width="34" height="42" rx="17" ry="17" fill="#243B6B" />
          <rect x="123" y="138" width="34" height="20" fill="#243B6B" />
        </g>
      )}
      <g stroke="#243B6B" strokeWidth="3" strokeLinecap="round">
        <line x1="34" y1="158" x2="34" y2="126" />
        <line x1="248" y1="158" x2="248" y2="134" />
      </g>
      <circle cx="34" cy="116" r="14" style={fill('var(--tile-sun)')} />
      <circle cx="248" cy="124" r="12" style={fill('var(--tile-accent)')} />
    </svg>
  );
}

/** A simple sticker-style badge used in a few places. */
export function Sparkle({ size = 22, color = '#FFE48F' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4Z" fill={color} />
    </svg>
  );
}

export function Marquee({ items }: { items: string[] }) {
  const row = items.map((item, index) => (
    <span key={item + index}>
      {item}
      <Sparkle size={14} color="#243B6B" />
    </span>
  ));
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        <div className="marquee-row">{row}</div>
        <div className="marquee-row">{row}</div>
      </div>
    </div>
  );
}
