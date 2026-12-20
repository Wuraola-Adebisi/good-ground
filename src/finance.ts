import type { PropertyCost, PropertyRecord } from './types';

const RENT_PERIOD_MONTHS: Record<Exclude<PropertyRecord['rentDuration'], 'custom'>, number> = { month: 1, quarter: 3, half_year: 6, year: 12 };
export function rentPeriodMonths(duration: PropertyRecord['rentDuration'], customMonths?: number): number {
  if (duration === 'custom') return Number.isInteger(customMonths) && Number(customMonths) >= 1 && Number(customMonths) <= 120 ? Number(customMonths) : 12;
  return RENT_PERIOD_MONTHS[duration] ?? 12;
}
export function rentPeriodLabel(duration: PropertyRecord['rentDuration'], customMonths?: number): string {
  if (duration === 'custom') return 'every ' + rentPeriodMonths(duration, customMonths) + ' months';
  const labels: Record<Exclude<PropertyRecord['rentDuration'], 'custom'>, string> = { month: 'per month', quarter: 'every 3 months', half_year: 'every 6 months', year: 'per year' };
  return labels[duration] ?? 'per year';
}
export function rentMonthlyEquivalent(amount: number, duration: PropertyRecord['rentDuration'], customMonths?: number): number {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return amount / rentPeriodMonths(duration, customMonths);
}
export function summarizeCosts(property: PropertyRecord | null, costs: PropertyCost[]) {
  if (!property) return null;
  const validCosts = costs.filter(cost => Number.isFinite(cost.amount) && cost.amount >= 0);
  const upfront = validCosts.filter(cost => cost.kind === 'upfront');
  const recurring = validCosts.filter(cost => cost.kind === 'recurring');
  const upfrontTotal = upfront.reduce((sum, cost) => sum + cost.amount, 0);
  const refundableUpfront = upfront.filter(cost => cost.refundable).reduce((sum, cost) => sum + cost.amount, 0);
  const nonRefundableUpfront = upfrontTotal - refundableUpfront;
  const recurringMonthly = recurring.reduce((sum, cost) => {
    if (cost.frequency === 'monthly') return sum + cost.amount;
    if (cost.frequency === 'yearly') return sum + cost.amount / 12;
    return sum;
  }, 0);
  const rentMonthly = rentMonthlyEquivalent(property.rentAmount, property.rentDuration, property.rentPeriodMonths);
  const rentDueNow = property.rentAmount;
  return { rentMonthly, rentDueNow, upfrontTotal, refundableUpfront, nonRefundableUpfront, recurringMonthly, cashDueAtStart: rentDueNow + upfrontTotal, monthlyEquivalentTotal: rentMonthly + recurringMonthly };
}

export type AffordabilityAssessment = {
  monthlyCost: number;
  monthlyBudget: number;
  remaining: number;
  ratio: number;
  status: 'within_budget' | 'over_budget';
};

export function assessAffordability(monthlyCost: number, monthlyBudget?: number): AffordabilityAssessment | null {
  if (!Number.isFinite(monthlyCost) || monthlyCost < 0 || !Number.isFinite(monthlyBudget) || Number(monthlyBudget) <= 0) return null;
  const budget = Number(monthlyBudget);
  const remaining = budget - monthlyCost;
  return {
    monthlyCost,
    monthlyBudget: budget,
    remaining,
    ratio: monthlyCost / budget,
    status: remaining >= 0 ? 'within_budget' : 'over_budget',
  };
}

/* ---------- Move-in estimate ----------
   Used by the public cost calculator and by the workspace when a property is
   started from it. Agency and legal fees are entered as a percentage of one
   year of rent, which is how they are usually quoted. Everything is routed
   through summarizeCosts so the estimate and the workspace never disagree. */

export type MoveInInputs = {
  rentAmount: number;
  rentDuration: PropertyRecord['rentDuration'];
  rentPeriodMonths?: number;
  agencyPercent: number;
  legalPercent: number;
  cautionDeposit: number;
  serviceChargeYearly: number;
};

export type MoveInLine = Pick<PropertyCost, 'label' | 'amount' | 'kind' | 'refundable' | 'frequency'> & { key: 'agency' | 'legal' | 'caution' | 'service' };

const RENT_DURATIONS: PropertyRecord['rentDuration'][] = ['month', 'quarter', 'half_year', 'year', 'custom'];
const cleanAmount = (value: number, max = 10_000_000_000) => (Number.isFinite(value) && value > 0 ? Math.min(Math.round(value), max) : 0);
const cleanPercent = (value: number) => (Number.isFinite(value) && value > 0 ? Math.min(value, 100) : 0);

export function moveInLines(input: MoveInInputs): MoveInLine[] {
  const yearlyRent = rentMonthlyEquivalent(cleanAmount(input.rentAmount), input.rentDuration, input.rentPeriodMonths) * 12;
  const lines: MoveInLine[] = [
    { key: 'agency', label: 'Agency fee', amount: Math.round((yearlyRent * cleanPercent(input.agencyPercent)) / 100), kind: 'upfront', refundable: false, frequency: 'once' },
    { key: 'legal', label: 'Legal fee', amount: Math.round((yearlyRent * cleanPercent(input.legalPercent)) / 100), kind: 'upfront', refundable: false, frequency: 'once' },
    { key: 'caution', label: 'Caution deposit', amount: cleanAmount(input.cautionDeposit), kind: 'upfront', refundable: true, frequency: 'once' },
    { key: 'service', label: 'Service charge', amount: cleanAmount(input.serviceChargeYearly), kind: 'recurring', refundable: false, frequency: 'yearly' },
  ];
  return lines.filter(line => line.amount > 0);
}

export function estimateMoveIn(input: MoveInInputs) {
  const rentAmount = cleanAmount(input.rentAmount);
  const lines = moveInLines(input);
  const property = { rentAmount, rentDuration: input.rentDuration, rentPeriodMonths: input.rentPeriodMonths } as PropertyRecord;
  const costs = lines.map((line, i) => ({ ...line, id: String(i), propertyId: 'estimate', note: '' }));
  const summary = summarizeCosts(property, costs)!;
  return { rentAmount, lines, ...summary };
}

/** Reads estimator values from a URL query. Returns null when there is no valid rent to start from. */
export function parseMoveInQuery(params: URLSearchParams): MoveInInputs | null {
  const rentAmount = cleanAmount(Number(params.get('rent')));
  if (!rentAmount) return null;
  const period = params.get('period') as PropertyRecord['rentDuration'] | null;
  const rentDuration = period && RENT_DURATIONS.includes(period) ? period : 'year';
  const months = Number(params.get('months'));
  return {
    rentAmount,
    rentDuration,
    rentPeriodMonths: rentDuration === 'custom' && Number.isInteger(months) && months >= 1 && months <= 120 ? months : undefined,
    agencyPercent: cleanPercent(Number(params.get('agency'))),
    legalPercent: cleanPercent(Number(params.get('legal'))),
    cautionDeposit: cleanAmount(Number(params.get('caution'))),
    serviceChargeYearly: cleanAmount(Number(params.get('service'))),
  };
}

export function moveInQuery(input: MoveInInputs): string {
  const params = new URLSearchParams({ start: 'property', rent: String(cleanAmount(input.rentAmount)), period: input.rentDuration });
  if (input.rentDuration === 'custom' && input.rentPeriodMonths) params.set('months', String(input.rentPeriodMonths));
  if (cleanPercent(input.agencyPercent)) params.set('agency', String(cleanPercent(input.agencyPercent)));
  if (cleanPercent(input.legalPercent)) params.set('legal', String(cleanPercent(input.legalPercent)));
  if (cleanAmount(input.cautionDeposit)) params.set('caution', String(cleanAmount(input.cautionDeposit)));
  if (cleanAmount(input.serviceChargeYearly)) params.set('service', String(cleanAmount(input.serviceChargeYearly)));
  return '/app?' + params.toString();
}
