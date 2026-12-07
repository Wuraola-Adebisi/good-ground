import { useState, type CSSProperties } from 'react';

/*
  Image panels. The two references are photo led. These illustrated scenes sit in
  the same rounded frames, so a real photograph can replace any of them: swap
  <ScenePanel scene="room" /> for <img className="photo" src="/images/room.jpg" alt="" />.
*/

const f = (value: string): CSSProperties => ({ fill: value });
const s = (value: string, w = 6): CSSProperties => ({ fill: 'none', stroke: value, strokeWidth: w, strokeLinecap: 'round', strokeLinejoin: 'round' });

/** Hero scene: a quiet street at dusk on a navy ground. Decorative only. */
export function HeroScene({ className = '' }: { className?: string }) {
  return (
    <svg className={'art-hero ' + className} viewBox="0 0 1200 640" preserveAspectRatio="xMidYMax slice" role="img" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="gg-dusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a4274" />
          <stop offset=".55" stopColor="#4a6fa8" />
          <stop offset="1" stopColor="#9db9dc" />
        </linearGradient>
        <radialGradient id="gg-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff3c9" stopOpacity=".9" />
          <stop offset="1" stopColor="#fff3c9" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="640" style={f('url(#gg-dusk)')} />
      <circle cx="930" cy="190" r="190" style={f('url(#gg-glow)')} />
      <circle cx="930" cy="190" r="64" style={f('#fff0c0')} />
      <g style={f('#fff')} opacity=".16">
        <rect x="120" y="120" width="260" height="46" rx="23" />
        <rect x="190" y="84" width="150" height="46" rx="23" />
        <rect x="640" y="250" width="220" height="38" rx="19" />
      </g>
      <path d="M0 470 C 180 430 320 450 480 470 C 650 492 800 440 1000 456 C 1100 464 1160 456 1200 448 V640 H0Z" style={f('#2b4170')} />
      {/* row of houses */}
      <g transform="translate(40 0)">
      <g>
        <rect x="560" y="296" width="190" height="196" rx="14" style={f('#fbf3e8')} />
        <path d="M542 306 L655 214 L768 306Z" style={{ fill: '#f2a98a', stroke: '#f2a98a', strokeWidth: 16, strokeLinejoin: 'round' }} />
        <rect x="592" y="338" width="44" height="58" rx="22" style={f('#ffe9a3')} />
        <rect x="674" y="338" width="44" height="58" rx="22" style={f('#ffe9a3')} />
        <rect x="628" y="410" width="54" height="82" rx="27" style={f('#2f4b80')} />
        <rect x="628" y="440" width="54" height="52" style={f('#2f4b80')} />
        <circle cx="655" cy="262" r="17" style={f('#bfe2f6')} />
      </g>
      <g>
        <rect x="780" y="352" width="150" height="140" rx="12" style={f('#bfe2f6')} />
        <rect x="780" y="330" width="150" height="36" rx="18" style={f('#8fc3e8')} />
        <rect x="806" y="384" width="34" height="46" rx="17" style={f('#fff')} />
        <rect x="870" y="384" width="34" height="46" rx="17" style={f('#ffe9a3')} />
        <rect x="838" y="440" width="34" height="52" rx="17" style={f('#2f4b80')} />
      </g>
      <g>
        <rect x="960" y="372" width="120" height="120" rx="60" ry="60" style={f('#f4cddd')} />
        <rect x="960" y="430" width="120" height="62" style={f('#f4cddd')} />
        <rect x="992" y="404" width="30" height="40" rx="15" style={f('#ffe9a3')} />
        <rect x="1030" y="440" width="26" height="52" rx="13" style={f('#fbf3e8')} />
      </g>
      </g>
      <path d="M0 520 C 200 496 380 520 560 528 C 760 538 980 506 1200 520 V640 H0Z" style={f('#f8c9a2')} />
      <path d="M0 580 C 260 554 520 584 760 580 C 960 576 1100 560 1200 566 V640 H0Z" style={f('#fcf2e9')} />
      <g stroke="#2f4b80" strokeWidth="5" strokeLinecap="round">
                <line x1="1160" y1="526" x2="1160" y2="462" />
        <line x1="860" y1="540" x2="860" y2="506" />
      </g>
            <circle cx="1160" cy="448" r="28" style={f('#f4cddd')} />
      <circle cx="860" cy="494" r="18" style={f('#bfe2f6')} />
    </svg>
  );
}

export type Scene = 'room' | 'door' | 'coins' | 'notes' | 'compare' | 'street';

/** Real photograph from /public/images, with the illustration as the fallback if the file is missing. */
export function Photo({ scene, className = '' }: { scene: Scene; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <ScenePanel scene={scene} className={className} />;
  return (
    <img
      className={'art-panel photo ' + className}
      src={`/images/${scene}.jpg`}
      alt=""
      width={1200}
      height={900}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

/** Hero background: /public/images/hero.jpg, or the illustrated street if it is missing. */
export function HeroImage({ className = '' }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <HeroScene className={className} />;
  return <img className={'art-hero art-hero-photo ' + className} src="/images/hero.jpg" alt="" width={1880} height={1000} decoding="async" fetchPriority="high" onError={() => setFailed(true)} />;
}

/** A rounded image panel that takes its colours from the surrounding tone class. */
export function ScenePanel({ scene, className = '' }: { scene: Scene; className?: string }) {
  const wall = 'var(--tile-wall)';
  const ground = 'var(--tile-ground)';
  const accent = 'var(--tile-accent)';
  const roof = 'var(--tile-roof)';
  const sun = 'var(--tile-sun)';
  return (
    <svg className={'art-panel ' + className} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true" focusable="false">
      <rect width="400" height="300" style={f(ground)} />
      {scene === 'room' && (
        <g>
          <rect x="0" y="0" width="400" height="214" style={f(wall)} />
          <rect x="0" y="214" width="400" height="86" style={f('rgba(255,255,255,.35)')} />
          <rect x="226" y="40" width="124" height="112" rx="14" style={f(accent)} />
          <path d="M288 40 V152 M226 96 H350" style={s('#fff', 6)} />
          <circle cx="262" cy="70" r="14" style={f(sun)} />
          <rect x="52" y="52" width="86" height="64" rx="10" style={f(accent)} />
          <rect x="62" y="62" width="66" height="44" rx="6" style={f(wall)} />
          <path d="M72 96 L90 78 L104 92 L114 82 L122 96Z" style={f(roof)} />
          <rect x="48" y="160" width="230" height="78" rx="26" style={f(roof)} />
          <rect x="40" y="186" width="44" height="58" rx="20" style={f(roof)} />
          <rect x="246" y="186" width="44" height="58" rx="20" style={f(roof)} />
          <rect x="82" y="172" width="64" height="40" rx="16" style={f('rgba(255,255,255,.4)')} />
          <rect x="156" y="172" width="64" height="40" rx="16" style={f('rgba(255,255,255,.4)')} />
          <rect x="330" y="180" width="38" height="62" rx="8" style={f('#fff')} />
          <path d="M349 180 C 330 150 326 130 340 112 C 346 136 360 148 349 180Z M349 180 C 368 152 376 134 366 116 C 354 134 348 150 349 180Z" style={f(roof)} />
          <ellipse cx="170" cy="262" rx="150" ry="16" style={f('rgba(255,255,255,.5)')} />
        </g>
      )}
      {scene === 'door' && (
        <g>
          <rect x="0" y="0" width="400" height="236" style={f(wall)} />
          <rect x="0" y="236" width="400" height="64" style={f('rgba(255,255,255,.35)')} />
          <rect x="130" y="46" width="140" height="196" rx="70" ry="70" style={f('#2f4b80')} />
          <rect x="130" y="110" width="140" height="132" style={f('#2f4b80')} />
          <rect x="150" y="66" width="100" height="176" rx="50" ry="50" style={f('#3d5f98')} />
          <rect x="150" y="116" width="100" height="126" style={f('#3d5f98')} />
          <circle cx="232" cy="160" r="7" style={f(sun)} />
          <rect x="176" y="86" width="48" height="26" rx="8" style={f(sun)} />
          <rect x="296" y="96" width="56" height="56" rx="12" style={f('#fff')} />
          <path d="M324 104 V138 M310 118 H338" style={s('#2f4b80', 5)} />
          <circle cx="324" cy="170" r="10" style={f(sun)} />
          <path d="M324 180 V204" style={s('#2f4b80', 5)} />
          <rect x="108" y="244" width="184" height="26" rx="13" style={f(roof)} />
          <rect x="44" y="190" width="42" height="56" rx="8" style={f('#fff')} />
          <path d="M65 190 C 46 160 44 140 58 120 C 64 144 78 156 65 190Z M65 190 C 84 162 92 144 82 126 C 70 144 64 160 65 190Z" style={f(accent)} />
        </g>
      )}
      {scene === 'coins' && (
        <g>
          <rect x="0" y="0" width="400" height="300" style={f(ground)} />
          <rect x="40" y="46" width="170" height="214" rx="16" style={f(wall)} />
          <path d="M64 92 H186 M64 124 H186 M64 156 H150" style={s(accent, 8)} />
          <path d="M64 196 H120" style={s(roof, 8)} />
          <ellipse cx="290" cy="238" rx="64" ry="16" style={f('rgba(255,255,255,.55)')} />
          <rect x="228" y="208" width="124" height="30" rx="15" style={f(sun)} />
          <rect x="236" y="178" width="108" height="30" rx="15" style={f('#fff')} />
          <rect x="228" y="148" width="124" height="30" rx="15" style={f(sun)} />
          <rect x="240" y="118" width="100" height="30" rx="15" style={f('#fff')} />
          <rect x="248" y="68" width="48" height="58" rx="10" style={f(roof)} />
          <rect x="256" y="76" width="32" height="14" rx="4" style={f(wall)} />
          <path d="M60 232 L124 214" style={s(roof, 9)} />
        </g>
      )}
      {scene === 'notes' && (
        <g>
          <rect x="0" y="0" width="400" height="300" style={f(ground)} />
          <rect x="82" y="32" width="236" height="244" rx="22" style={f(wall)} />
          <rect x="152" y="18" width="96" height="34" rx="14" style={f(roof)} />
          <g>
            <rect x="110" y="84" width="30" height="30" rx="9" style={f(accent)} />
            <path d="M117 99 L124 106 L134 92" style={s('#2f4b80', 5)} />
            <path d="M156 99 H288" style={s(accent, 9)} />
            <rect x="110" y="136" width="30" height="30" rx="9" style={f(accent)} />
            <path d="M117 151 L124 158 L134 144" style={s('#2f4b80', 5)} />
            <path d="M156 151 H266" style={s(accent, 9)} />
            <rect x="110" y="188" width="30" height="30" rx="9" style={f(sun)} />
            <path d="M156 203 H278" style={s(accent, 9)} />
            <path d="M110 244 H210" style={s(sun, 9)} />
          </g>
          <circle cx="314" cy="208" r="40" style={f('rgba(255,255,255,.55)')} />
          <circle cx="314" cy="208" r="28" style={{ fill: '#fff', stroke: '#2f4b80', strokeWidth: 8 }} />
          <path d="M336 232 L366 262" style={s('#2f4b80', 12)} />
        </g>
      )}
      {scene === 'compare' && (
        <g>
          <rect x="0" y="0" width="400" height="300" style={f(ground)} />
          <rect x="0" y="236" width="400" height="64" style={f('rgba(255,255,255,.4)')} />
          <rect x="40" y="108" width="124" height="130" rx="12" style={f(wall)} />
          <path d="M28 118 L102 54 L176 118Z" style={{ fill: roof, stroke: roof, strokeWidth: 12, strokeLinejoin: 'round' }} />
          <rect x="66" y="140" width="30" height="40" rx="15" style={f(accent)} />
          <rect x="108" y="140" width="30" height="40" rx="15" style={f(accent)} />
          <rect x="82" y="194" width="40" height="44" rx="20" style={f('#2f4b80')} />
          <rect x="236" y="130" width="124" height="108" rx="12" style={f('#fff')} />
          <rect x="236" y="108" width="124" height="34" rx="17" style={f(roof)} />
          <rect x="260" y="158" width="30" height="40" rx="15" style={f(accent)} />
          <rect x="306" y="158" width="30" height="40" rx="15" style={f(sun)} />
          <rect x="278" y="200" width="40" height="38" rx="19" style={f('#2f4b80')} />
          <circle cx="200" cy="170" r="26" style={f('#2f4b80')} />
          <path d="M188 170 H212 M200 158 V182" style={s('#fff', 5)} transform="rotate(45 200 170)" />
        </g>
      )}
      {scene === 'street' && (
        <g>
          <rect x="0" y="0" width="400" height="300" style={f(accent)} />
          <circle cx="320" cy="64" r="34" style={f(sun)} />
          <path d="M0 214 C 90 188 170 200 240 214 C 300 226 350 204 400 208 V300 H0Z" style={f(ground)} />
          <rect x="120" y="116" width="160" height="112" style={f(wall)} />
          <path d="M104 124 L200 48 L296 124Z" style={{ fill: roof, stroke: roof, strokeWidth: 12, strokeLinejoin: 'round' }} />
          <rect x="150" y="146" width="36" height="46" rx="18" style={f(accent)} />
          <rect x="214" y="146" width="36" height="46" rx="18" style={f(accent)} />
          <rect x="182" y="184" width="36" height="44" rx="18" style={f('#2f4b80')} />
        </g>
      )}
    </svg>
  );
}

/** Kept for the property cards: four house variants that follow the card tone. */
export function HouseTile({ variant = 0, className = '' }: { variant?: number; className?: string }) {
  const scenes: Scene[] = ['street', 'room', 'door', 'compare'];
  return <Photo scene={scenes[variant % scenes.length]} className={className} />;
}

export function Sparkle({ size = 18, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 1 L14.4 9.6 L23 12 L14.4 14.4 L12 23 L9.6 14.4 L1 12 L9.6 9.6Z" style={f(color)} />
    </svg>
  );
}

/** Thin flat text strip, as between sections on the Uniqum reference. */
export function Marquee({ items, dark = false }: { items: string[]; dark?: boolean }) {
  const row = (
    <div className="marquee-row" aria-hidden="true">
      {items.map((text, i) => (
        <span key={i}>
          <Sparkle size={12} /> {text}
        </span>
      ))}
    </div>
  );
  return (
    <div className={'marquee' + (dark ? ' marquee-dark' : '')} role="presentation">
      <div className="marquee-track">
        {row}
        {row}
        {row}
        {row}
      </div>
    </div>
  );
}
