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
