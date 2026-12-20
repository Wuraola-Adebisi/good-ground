import type { CSSProperties } from 'react';

/**
 * Line art only. Everything is drawn with currentColor strokes so it follows
 * the page colours, weighs almost nothing and never needs a network request.
 */

const draw = (i: number): CSSProperties => ({ ['--i' as string]: i });

/** A row of three houses that draws itself once on load. */
export function Blueprint({ className = '' }: { className?: string }) {
  return (
    <svg className={'blueprint ' + className} viewBox="0 0 560 360" role="img" aria-label="Line drawing of three houses on a street" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* colour washes in once the lines are down */}
      <circle className="bp-sun" cx="468" cy="72" r="38" fill="var(--sun)" stroke="none" />
      <g className="bp-fill" stroke="none">
        <path d="M214 120H346V316H214Z" fill="var(--tint-sky)" />
        <path d="M40 316V196L116 140L192 196V316Z" fill="var(--tint-peach)" />
        <path d="M368 316V184H520V316Z" fill="var(--tint-lilac)" />
        <path d="M62 218H88V244H62ZM144 218H170V244H144ZM388 208H414V236H388ZM474 208H500V236H474Z" fill="var(--sun)" />
        <path d="M234 144H262V176H234ZM298 144H326V176H298ZM234 196H262V228H234ZM298 196H326V228H298Z" fill="var(--sun)" className="bp-lights" />
        <path d="M96 316V252H136V316Z" fill="var(--clay)" />
        <path d="M258 316V252H302V316Z" fill="var(--cobalt)" />
        <path d="M420 316V256H460V316Z" fill="var(--ink)" />
      </g>
      <path className="bp-draw" style={draw(0)} pathLength={1} d="M12 316H548" />
      {/* left house */}
      <path className="bp-draw" style={draw(1)} pathLength={1} d="M40 316V196L116 140L192 196V316" />
      <path className="bp-draw" style={draw(2)} pathLength={1} d="M24 204L116 134L208 204" />
      <path className="bp-draw" style={draw(3)} pathLength={1} d="M96 316V252H136V316" />
      <path className="bp-draw" style={draw(3)} pathLength={1} d="M62 218H88V244H62ZM144 218H170V244H144Z" />
      {/* middle house, tallest */}
      <path className="bp-draw" style={draw(2)} pathLength={1} d="M214 316V120H346V316" />
      <path className="bp-draw" style={draw(3)} pathLength={1} d="M214 120L280 72L346 120" />
      <path className="bp-draw" style={draw(4)} pathLength={1} d="M258 316V252H302V316" />
      <path className="bp-draw" style={draw(4)} pathLength={1} d="M234 144H262V176H234ZM298 144H326V176H298ZM234 196H262V228H234ZM298 196H326V228H298Z" />
      {/* right house */}
      <path className="bp-draw" style={draw(3)} pathLength={1} d="M368 316V184H520V316" />
      <path className="bp-draw" style={draw(4)} pathLength={1} d="M356 184L444 128L532 184" />
      <path className="bp-draw" style={draw(5)} pathLength={1} d="M420 316V256H460V316" />
      <path className="bp-draw" style={draw(5)} pathLength={1} d="M388 208H414V236H388ZM474 208H500V236H474Z" />
      {/* survey marks */}
      <path className="bp-draw bp-mark" style={draw(6)} pathLength={1} d="M12 340H548M12 334V346M548 334V346M280 334V346" />
      {/* tick that lands on the middle house */}
      <circle className="bp-pop" cx="280" cy="40" r="16" fill="var(--ground)" stroke="var(--accent)" />
      <path className="bp-draw bp-tick" style={draw(8)} pathLength={1} d="M272 40L278 46L289 34" stroke="var(--accent)" strokeWidth="2" />
    </svg>
  );
}

/** Small line house for property cards. Four variants, chosen by index. */
export function HouseTile({ variant = 0, className = '' }: { variant?: number; className?: string }) {
  const v = variant % 4;
  return (
    <svg className={'house-glyph ' + className} viewBox="0 0 120 80" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 70H112" />
      {v === 0 && <><path d="M30 70V38L60 16L90 38V70" /><path d="M52 70V50H68V70" /><path d="M22 40L60 12L98 40" /></>}
      {v === 1 && <><path d="M24 70V30H96V70" /><path d="M24 30L60 12L96 30" /><path d="M36 42H50V56H36ZM70 42H84V56H70Z" /><path d="M54 70V58H66V70" /></>}
      {v === 2 && <><path d="M18 70V44H62V70M62 70V24H102V70" /><path d="M62 24L82 12L102 24" /><path d="M30 70V56H44V70" /><path d="M74 36H90V50H74Z" /></>}
      {v === 3 && <><path d="M26 70V34L60 18L94 34V70" /><path d="M44 46H58V60H44ZM64 46H78V60H64Z" /><path d="M18 36L60 14L102 36" /></>}
    </svg>
  );
}

/** The Good Ground mark: a roof over a ground line. Matches public/favicon.svg. */
export function Glyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="8 8 48 48" aria-hidden="true" focusable="false">
      <path d="M15 31 32 15l17 16" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="15" y="41" width="34" height="7" rx="3.5" fill="currentColor" />
      <circle cx="32" cy="31.5" r="3.6" fill="var(--accent)" />
    </svg>
  );
}

const dr = (i: number) => ({ '--i': i } as React.CSSProperties);

/** Line skyline that draws itself when its parent block scrolls into view. Uses currentColor. */
export function Skyline({ className = '' }: { className?: string }) {
  return (
    <svg className={'skyline ' + className} viewBox="0 0 480 230" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path className="dr" style={dr(0)} pathLength={1} d="M0 210H480" />
      <path className="dr" style={dr(1)} pathLength={1} d="M24 210V130L72 94L120 130V210" />
      <path className="dr" style={dr(2)} pathLength={1} d="M54 210V168H90V210M48 138H68V156H48ZM80 138H100V156H80Z" />
      <path className="dr" style={dr(2)} pathLength={1} d="M148 210V56H252V210" />
      <path className="dr" style={dr(3)} pathLength={1} d="M148 56L200 20L252 56" />
      <path className="dr" style={dr(4)} pathLength={1} d="M168 82H190V108H168ZM210 82H232V108H210ZM168 128H190V154H168ZM210 128H232V154H210Z" />
      <path className="dr" style={dr(4)} pathLength={1} d="M186 210V176H214V210" />
      <path className="dr" style={dr(3)} pathLength={1} d="M280 210V120H408V210" />
      <path className="dr" style={dr(4)} pathLength={1} d="M268 120L344 72L420 120" />
      <path className="dr" style={dr(5)} pathLength={1} d="M326 210V168H362V210M296 140H318V162H296ZM370 140H392V162H370Z" />
      <circle className="sky-pop" cx="200" cy="-4" r="13" stroke="var(--accent)" />
      <path className="dr" style={dr(7)} pathLength={1} d="M194 -4L199 1L208 -10" stroke="var(--accent)" strokeWidth="2" />
    </svg>
  );
}

/** A survey rule with end ticks. Draws across when it scrolls into view. */
export function SurveyRule() {
  return (
    <svg className="survey-rule" viewBox="0 0 1000 14" preserveAspectRatio="none" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
      <path className="dr" style={dr(0)} pathLength={1} d="M0 7H1000M0 1V13M500 3V11M1000 1V13" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const fp = (i: number) => ({ '--i': i } as React.CSSProperties);
const pin = (ms: number) => ({ animationDelay: ms + 'ms' } as React.CSSProperties);

/** Line floor plan with three inspection pins: one okay, one concern, one not checked. */
export function FloorPlan({ className = '' }: { className?: string }) {
  return (
    <svg className={'blueprint floorplan ' + className} viewBox="0 0 560 360" role="img" aria-label="Floor plan of a flat with three inspection pins: one okay, one concern and one not checked" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <g className="bp-fill" stroke="none">
        <path d="M60 40H260V320H60Z" fill="var(--tint-sky)" />
        <path d="M260 40H500V200H260Z" fill="var(--tint-peach)" />
        <path d="M260 200H380V320H260Z" fill="var(--tint-butter)" />
        <path d="M380 200H500V320H380Z" fill="var(--tint-lilac)" />
      </g>
      <path className="bp-draw" style={fp(0)} pathLength={1} d="M60 40H500V320H60Z" strokeWidth="2.5" />
      <path className="bp-draw" style={fp(1)} pathLength={1} d="M260 40V118M260 168V320M260 200H350M410 200H500M380 200V320" />
      <path className="bp-draw" style={fp(2)} pathLength={1} d="M260 118L305 140A50 50 0 0 1 260 168M350 200L366 246" />
      <path className="bp-draw" style={fp(2)} pathLength={1} d="M110 34H210V46H110ZM330 34H430V46H330ZM494 90H506V160H494Z" fill="var(--ground)" />
      <path className="bp-draw" style={fp(3)} pathLength={1} d="M82 66H166V136H82ZM82 82H166M82 238H168V296H82ZM82 238V296" />
      <path className="bp-draw" style={fp(4)} pathLength={1} d="M392 62H472V96H392ZM206 262m-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0M436 236H468V300H436Z" />
      <path className="bp-draw bp-mark" style={fp(5)} pathLength={1} d="M60 346H500M60 340V352M500 340V352" />
      <g className="bp-pop" style={pin(1300)}>
        <circle cx="212" cy="150" r="15" fill="var(--ground)" stroke="var(--accent)" strokeWidth="1.75" />
        <path d="M205 150L210 155L219 144" stroke="var(--accent)" strokeWidth="2" />
        <text x="212" y="184" textAnchor="middle" fill="var(--ink)" stroke="none" fontFamily="var(--mono)" fontSize="13">Water: okay</text>
      </g>
      <g className="bp-pop" style={pin(1650)}>
        <circle cx="440" cy="140" r="15" fill="var(--ground)" stroke="var(--danger)" strokeWidth="1.75" />
        <path d="M440 133V143M440 148V148.5" stroke="var(--danger)" strokeWidth="2" />
        <text x="440" y="174" textAnchor="middle" fill="var(--ink)" stroke="none" fontFamily="var(--mono)" fontSize="13">Damp: concern</text>
      </g>
      <g className="bp-pop" style={pin(2000)}>
        <circle cx="320" cy="262" r="15" fill="var(--ground)" stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="3 4" />
        <path d="M316 258Q316 253 320 253Q324 253 324 257Q324 260 320 262V265M320 270V270.5" stroke="var(--muted)" strokeWidth="1.75" />
        <text x="320" y="296" textAnchor="middle" fill="var(--muted)" stroke="none" fontFamily="var(--mono)" fontSize="13">Meter: not checked</text>
      </g>
    </svg>
  );
}
