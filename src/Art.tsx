import { useState } from 'react';

const f = (value: string) => ({ fill: value });

export type Scene = 'room' | 'door' | 'coins' | 'notes' | 'compare' | 'street';

const photos: Record<Scene, string> = {
  room: 'https://images.pexels.com/photos/19239903/pexels-photo-19239903/free-photo-of-interior-of-a-modern-living-room.jpeg?auto=compress&dpr=1&h=750&w=1260',
  door: 'https://images.pexels.com/photos/31989061/pexels-photo-31989061/free-photo-of-hand-holding-keys-at-doorway-in-new-home.jpeg?auto=compress&dpr=1&h=750&w=1260',
  coins: 'https://images.pexels.com/photos/5466810/pexels-photo-5466810.jpeg?auto=compress&dpr=1&h=750&w=1260',
  notes: 'https://images.pexels.com/photos/8293680/pexels-photo-8293680.jpeg?auto=compress&dpr=1&h=750&w=1260',
  compare: 'https://images.pexels.com/photos/35818904/pexels-photo-35818904/free-photo-of-modern-apartment-building-exterior-view.jpeg?auto=compress&dpr=1&h=750&w=1260',
  street: 'https://images.pexels.com/photos/34819643/pexels-photo-34819643/free-photo-of-modern-residential-street-with-apartment-buildings.jpeg?auto=compress&dpr=1&h=750&w=1260',
};

function PhotoFallback({ className = '' }: { className?: string }) {
  return <div className={'art-panel art-photo-fallback ' + className} aria-hidden="true" />;
}

/** Pexels photography used as decorative editorial imagery throughout the site. */
export function Photo({ scene, className = '' }: { scene: Scene; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <PhotoFallback className={className} />;
  return (
    <img
      className={'art-panel photo ' + className}
      src={photos[scene]}
      alt=""
      width={1200}
      height={900}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

/** Wide residential photograph used in the homepage hero. */
export function HeroImage({ className = '' }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <PhotoFallback className={'art-hero ' + className} />;
  return (
    <img
      className={'art-hero art-hero-photo ' + className}
      src="https://images.pexels.com/photos/34819643/pexels-photo-34819643/free-photo-of-modern-residential-street-with-apartment-buildings.jpeg?auto=compress&dpr=1&h=1200&w=2200"
      alt=""
      width={1880}
      height={1000}
      decoding="async"
      fetchPriority="high"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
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
