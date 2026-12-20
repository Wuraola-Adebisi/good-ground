import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateMoveIn, moveInLines, parseMoveInQuery, moveInQuery } from '../src/finance.ts';

const base = { rentAmount: 1800000, rentDuration: 'year', agencyPercent: 10, legalPercent: 10, cautionDeposit: 200000, serviceChargeYearly: 0 };

test('agency and legal fees are a percentage of one year of rent', () => {
  const est = estimateMoveIn(base);
  assert.equal(est.lines.find(l => l.key === 'agency').amount, 180000);
  assert.equal(est.lines.find(l => l.key === 'legal').amount, 180000);
  assert.equal(est.cashDueAtStart, 1800000 + 180000 + 180000 + 200000);
  assert.equal(est.refundableUpfront, 200000);
  assert.equal(est.nonRefundableUpfront, 360000);
});

test('monthly rent still bases fees on a full year', () => {
  const est = estimateMoveIn({ ...base, rentAmount: 150000, rentDuration: 'month', cautionDeposit: 0 });
  assert.equal(est.lines.find(l => l.key === 'agency').amount, 180000);
  assert.equal(est.cashDueAtStart, 150000 + 360000);
  assert.equal(est.monthlyEquivalentTotal, 150000);
});

test('service charge is recurring and not counted as cash due at start', () => {
  const est = estimateMoveIn({ ...base, agencyPercent: 0, legalPercent: 0, cautionDeposit: 0, serviceChargeYearly: 120000 });
  assert.equal(est.cashDueAtStart, 1800000);
  assert.equal(est.recurringMonthly, 10000);
  assert.equal(est.monthlyEquivalentTotal, 160000);
});

test('zero and invalid lines are left out', () => {
  assert.deepEqual(moveInLines({ ...base, agencyPercent: -5, legalPercent: Number.NaN, cautionDeposit: 0 }), []);
  assert.equal(moveInLines({ ...base, agencyPercent: 500 })[0].amount, 1800000);
});

test('query round trip keeps valid values and rejects bad ones', () => {
  const url = moveInQuery({ ...base, serviceChargeYearly: 50000 });
  const parsed = parseMoveInQuery(new URL('https://x.test' + url).searchParams);
  assert.deepEqual(parsed, { ...base, rentPeriodMonths: undefined, serviceChargeYearly: 50000 });
  assert.equal(parseMoveInQuery(new URLSearchParams('rent=abc')), null);
  assert.equal(parseMoveInQuery(new URLSearchParams('rent=1000&period=weekly')).rentDuration, 'year');
  assert.equal(parseMoveInQuery(new URLSearchParams('rent=1000&period=custom&months=500')).rentPeriodMonths, undefined);
});
