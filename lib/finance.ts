import Decimal from 'decimal.js';

export const D = Decimal.clone({ precision: 45, rounding: Decimal.ROUND_HALF_UP });
export type Visibility = 'shared' | 'private';
export type Period = 'daily' | 'monthly' | 'yearly';
export type Method = 'simple' | 'compound';
export type Direction = 'given' | 'taken';
export type Kind = 'interest_received' | 'interest_paid' | 'principal_received' | 'principal_paid';
export type Owned = { id: string; owner_id: string; visibility: Visibility };
export type Customer = Owned & { name: string; mobile: string; address: string; notes: string };
export type Loan = Owned & {
  customer_id: string; direction: Direction; amount: string | number; rate: string | number;
  period: Period; method: Method; start_date: string; due_date: string; notes: string;
};
export type Payment = Owned & {
  loan_id: string; kind: Kind; amount: string | number; paid_on: string; created_at: string; method: string;
};
export type Profile = { id: string; name: string; role: 'admin' | 'staff'; reminders: boolean };
export const kinds: Record<Kind, string> = {
  interest_received: 'Interest received', interest_paid: 'Interest paid',
  principal_received: 'Principal received', principal_paid: 'Principal paid',
};
export const methods = ['Cash', 'UPI', 'Bank transfer', 'Cheque', 'Other'];
export const dayCount = (start: string, end: string) => (Date.parse(end) - Date.parse(start)) / 86_400_000;
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const shiftDay = (date: string, offset: number) => new Date(Date.parse(date) + offset * 86_400_000).toISOString().slice(0, 10);
export const round = (amount: Decimal) => amount.toDecimalPlaces(2);

export function money(value: Decimal.Value) {
  const d = new D(value);
  if (d.abs().gte('1e21')) return '₹' + d.toExponential(2);
  const [integer, cents] = d.abs().toFixed(2).split('.');
  const head = integer.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (d.isNegative() ? '−' : '') + '₹' + (head ? head + ',' : '') + integer.slice(-3) + '.' + cents;
}

export function growth(rate: Decimal.Value, period: Period, method: Method, days: number) {
  const periods = new D(Math.max(0, days)).div({ daily: 1, monthly: 30, yearly: 365 }[period]);
  const fraction = new D(rate).div(100);
  return method === 'simple' ? fraction.times(periods) : new D(1).plus(fraction).pow(periods).minus(1);
}

export function calculate(principal: Decimal.Value, rate: Decimal.Value, period: Period, method: Method, start: string, end: string) {
  const days = dayCount(start, end);
  if (!Number.isFinite(days) || days < 0) throw new Error('End date must be on or after the start date.');
  const interest = round(new D(principal).times(growth(rate, period, method, days)));
  return { interest, total: round(new D(principal).plus(interest)), days, months: new D(days).div(30).toFixed(2) };
}

export function balance(loan: Loan, payments: Payment[], date: string) {
  let principal = new D(loan.amount);
  let interest = new D(0);
  let previous = loan.start_date;
  const history = new Map<string, Decimal>();
  if (date < previous) return { principal: new D(0), interest, total: new D(0), history };
  const sorted = payments.filter(p => p.loan_id === loan.id && p.paid_on <= date).sort((a, b) =>
    a.paid_on.localeCompare(b.paid_on) || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const accrue = (end: string) => {
    const base = D.max(0, principal.plus(loan.method === 'compound' ? D.max(0, interest) : 0));
    interest = interest.plus(base.times(growth(loan.rate, loan.period, loan.method, dayCount(previous, end))));
    previous = end;
  };
  for (const payment of sorted) {
    accrue(payment.paid_on);
    if (payment.kind.startsWith('principal')) principal = principal.minus(payment.amount);
    else interest = interest.minus(payment.amount);
    history.set(payment.id, round(principal.plus(interest)));
  }
  accrue(date);
  return { principal: round(principal), interest: round(interest), total: round(principal.plus(interest)), history };
}

export function visibilityText(visibility: Visibility) {
  return visibility === 'shared' ? 'Shared' : 'Private';
}
