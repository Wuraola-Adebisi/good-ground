import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Wallet } from 'lucide-react';
import { assessAffordability } from './finance';
import './affordability.css';

type Props = {
  monthlyCost: number;
  monthlyBudget?: number;
  onSave: (budget?: number) => Promise<void>;
};

const money = (amount: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));

export default function AffordabilityCard({ monthlyCost, monthlyBudget, onSave }: Props) {
  const [draft, setDraft] = useState(monthlyBudget ? String(monthlyBudget) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(monthlyBudget ? String(monthlyBudget) : '');
  }, [monthlyBudget]);

  const assessment = assessAffordability(monthlyCost, monthlyBudget);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = draft.trim() ? Number(draft) : undefined;
    if (value !== undefined && (!Number.isFinite(value) || value <= 0)) {
      setError('Enter a monthly budget greater than zero.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave(value);
    } catch {
      setError('Your budget could not be saved. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="affordability-card" aria-labelledby="affordability-title">
      <div className="affordability-heading">
        <span className="affordability-icon"><Wallet size={19} /></span>
        <div>
          <span className="affordability-eyebrow">MONTHLY HOUSING BUDGET</span>
          <h3 id="affordability-title">Does this place fit?</h3>
        </div>
      </div>

      <form className="affordability-form" onSubmit={submit}>
        <label htmlFor="monthly-housing-budget">Your monthly budget</label>
        <div className="affordability-input">
          <span aria-hidden="true">₦</span>
          <input
            id="monthly-housing-budget"
            type="number"
            min="1"
            step="1000"
            inputMode="numeric"
            value={draft}
            onChange={event => setDraft(event.target.value)}
            placeholder="e.g. 200000"
          />
        </div>
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save budget'}
        </button>
      </form>

      {assessment ? (
        <div className={`affordability-result affordability-${assessment.status}`} aria-live="polite">
          <span className="affordability-result-icon">
            {assessment.status === 'within_budget'
              ? <CheckCircle2 size={19} />
              : <AlertTriangle size={19} />}
          </span>
          <div className="affordability-result-copy">
            <strong>{assessment.status === 'within_budget' ? 'Within your budget' : 'Over your budget'}</strong>
            <p>
              {assessment.status === 'within_budget'
                ? `${money(assessment.remaining)} left each month`
                : `${money(assessment.remaining)} above your monthly budget`}
            </p>
            <small>{Math.round(assessment.ratio * 100)}% of your stated budget</small>
          </div>
        </div>
      ) : (
        <p className="affordability-empty">
          Set a monthly budget to see how this property’s rent and recurring charges compare.
        </p>
      )}

      {error && <p className="affordability-error" role="alert">{error}</p>}
      <p className="affordability-footnote">
        Based on monthly rent equivalent plus recorded recurring charges. One-off payments are excluded.
      </p>
    </section>
  );
}
