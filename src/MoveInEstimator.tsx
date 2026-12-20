import { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { estimateMoveIn, moveInQuery, rentPeriodLabel, type MoveInInputs } from './finance';

const naira = (n: number) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);
const DEFAULTS: MoveInInputs = { rentAmount: 1800000, rentDuration: 'year', agencyPercent: 10, legalPercent: 10, cautionDeposit: 200000, serviceChargeYearly: 0 };

/** Eases a displayed number towards its target so totals glide instead of jumping. */
function useTween(target: number, ms = 450) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { from.current = target; setValue(target); return; }
    const start = performance.now();
    const origin = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      const v = origin + (target - origin) * (1 - Math.pow(1 - p, 3));
      from.current = v;
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return Math.round(value);
}

function MoneyField({ label, value, onChange, hint }: { label: string; value: number; onChange: (n: number) => void; hint?: string }) {
  return (
    <label className="est-field">
      <span>{label}</span>
      <div className="money-input">
        <span>₦</span>
        <input inputMode="numeric" value={value ? value.toLocaleString('en-NG') : ''} placeholder="0" onChange={e => { const n = Number(e.target.value.replace(/[^\d]/g, '')); onChange(Number.isFinite(n) ? Math.min(n, 10_000_000_000) : 0); }} />
      </div>
      {hint && <small>{hint}</small>}
    </label>
  );
}

function PercentField({ label, value, onChange, amount }: { label: string; value: number; onChange: (n: number) => void; amount: number }) {
  return (
    <label className="est-field est-range">
      <span>{label} <b>{value}%</b></span>
      <input type="range" min={0} max={15} step={0.5} value={value} onChange={e => onChange(Number(e.target.value))} style={{ ['--fill' as string]: (value / 15) * 100 + '%' }} />
      <small>{amount ? naira(amount) + ' at this rent' : 'Not included'}</small>
    </label>
  );
}

export default function MoveInEstimator() {
  const [input, setInput] = useState<MoveInInputs>(DEFAULTS);
  const set = <K extends keyof MoveInInputs>(key: K, value: MoveInInputs[K]) => setInput(old => ({ ...old, [key]: value }));
  const est = estimateMoveIn(input);
  const cash = useTween(est.cashDueAtStart);
  const monthly = useTween(est.monthlyEquivalentTotal);
  const amountOf = (key: string) => est.lines.find(l => l.key === key)?.amount ?? 0;
  const total = est.cashDueAtStart || 1;
  const segments = [
    { key: 'rent', label: 'Rent', value: est.rentDueNow },
    { key: 'fees', label: 'Agency and legal fees', value: est.nonRefundableUpfront },
    { key: 'deposit', label: 'Caution deposit', value: est.refundableUpfront },
  ];
  const changed = JSON.stringify(input) !== JSON.stringify(DEFAULTS);
  return (
    <section className="estimator" id="move-in-cost" aria-labelledby="estimator-title">
      <div className="estimator-head">
        <span className="kicker kicker-clay">Move-in calculator</span>
        <h2 id="estimator-title" className="section-title">The rent is never <em>the whole bill.</em></h2>
        <p>Type the rent you were quoted. See the cash you would need on day one once the usual fees and deposit are added.</p>
      </div>
      <div className="estimator-body">
        <div className="estimator-inputs">
          <div className="est-row">
            <MoneyField label="Rent you were quoted" value={input.rentAmount} onChange={n => set('rentAmount', n)} />
            <label className="est-field">
              <span>Paid</span>
              <select value={input.rentDuration} onChange={e => set('rentDuration', e.target.value as MoveInInputs['rentDuration'])}>
                <option value="year">Per year</option>
                <option value="half_year">Every 6 months</option>
                <option value="quarter">Every 3 months</option>
                <option value="month">Per month</option>
              </select>
            </label>
          </div>
          <PercentField label="Agency fee" value={input.agencyPercent} onChange={n => set('agencyPercent', n)} amount={amountOf('agency')} />
          <PercentField label="Legal fee" value={input.legalPercent} onChange={n => set('legalPercent', n)} amount={amountOf('legal')} />
          <div className="est-row">
            <MoneyField label="Caution deposit" value={input.cautionDeposit} onChange={n => set('cautionDeposit', n)} hint="Refundable on terms" />
            <MoneyField label="Service charge" value={input.serviceChargeYearly} onChange={n => set('serviceChargeYearly', n)} hint="Per year, if any" />
          </div>
          <p className="est-footnote">Fees are worked out on one year of rent, the way they are usually quoted. Agents vary, so ask for a written breakdown.</p>
        </div>
        <div className="estimator-result" aria-live="polite">
          <span className="est-label">Cash due at the start</span>
          <strong className="est-total">{naira(cash)}</strong>
          <div className="cash-bar" aria-hidden="true">
            {segments.map(s => s.value > 0 && <span key={s.key} className={'seg seg-' + s.key} style={{ flexGrow: s.value / total }} />)}
          </div>
          <ul className="cash-legend">
            {segments.map(s => <li key={s.key}><i className={'seg-' + s.key} /><span>{s.label}</span><b>{naira(s.value)}</b></li>)}
          </ul>
          <div className="est-monthly">
            <span>Monthly, once you are in</span>
            <b>{naira(monthly)}</b>
            <small>Rent {rentPeriodLabel(input.rentDuration)} spread monthly{input.serviceChargeYearly ? ', plus service charge' : ''}.</small>
          </div>
          <div className="est-actions">
            <a className="pill-button pill-light" href={est.rentAmount ? moveInQuery(input) : '/app?start=property'}>
              Save as a property <span className="pill-arrow"><ArrowRight size={16} /></span>
            </a>
            {changed && <button type="button" className="est-reset" onClick={() => setInput(DEFAULTS)}><RotateCcw size={14} /> Reset</button>}
          </div>
        </div>
      </div>
    </section>
  );
}
