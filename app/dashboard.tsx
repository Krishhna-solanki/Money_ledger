'use client';

import { ArrowDownLeft, ArrowUpRight, Banknote, CalendarClock, CircleDollarSign, Coins, Percent, Wallet, TriangleAlert } from 'lucide-react';
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { D, money, today, type Loan, type Payment } from '@/lib/finance';

export type Account = Loan & { name: string; summary: ReturnType<typeof import('@/lib/finance').balance> };
export const humanDate = (date: string) => new Date(date + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const sum = <T,>(items: T[], value: (item: T) => import('decimal.js').Decimal.Value) => items.reduce((total, item) => total.plus(value(item)), new D(0));

export default function Dashboard({ accounts, payments, action }: { accounts: Account[]; payments: Payment[]; action: (id: string) => void }) {
  const date = today();
  const given = accounts.filter(l => l.direction === 'given');
  const taken = accounts.filter(l => l.direction === 'taken');
  const active = accounts.filter(l => l.summary.total.gt(0));
  const due = active.filter(l => l.due_date === date);
  const upcoming = active.filter(l => l.due_date > date);
  const overdue = active.filter(l => l.due_date < date);
  const metrics = [
    ['Total money given', money(sum(given, l => l.amount)), ArrowUpRight, 'violet'],
    ['Total money taken', money(sum(taken, l => l.amount)), ArrowDownLeft, 'blue'],
    ['Total money to receive', money(sum(given, l => D.max(0, l.summary.total))), Wallet, 'green'],
    ['Total money to pay', money(sum(taken, l => D.max(0, l.summary.total))), Banknote, 'amber'],
    ['Interest earned', money(sum(payments.filter(p => p.kind === 'interest_received'), p => p.amount)), Percent, 'violet'],
    ['Interest to pay', money(sum(taken, l => D.max(0, l.summary.interest))), Coins, 'blue'],
    ["Today's collection", money(sum(payments.filter(p => p.paid_on === date && p.kind.endsWith('received')), p => p.amount)), CircleDollarSign, 'green'],
    ['Upcoming payments', String(upcoming.length), CalendarClock, 'violet'],
    ['Overdue payments', String(overdue.length), TriangleAlert, 'red'],
  ] as const;
  const monthDate = new Date(date + 'T00:00:00Z');
  const series = Array.from({ length: 6 }, (_, index) => {
    const month = new Date(Date.UTC(monthDate.getUTCFullYear(), monthDate.getUTCMonth() - 5 + index, 1));
    const key = month.toISOString().slice(0, 7);
    const items = payments.filter(p => p.paid_on.startsWith(key));
    return {
      month: month.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' }),
      Income: sum(items.filter(p => p.kind === 'interest_received'), p => p.amount).toNumber(),
      Expenses: sum(items.filter(p => p.kind === 'interest_paid'), p => p.amount).toNumber(),
    };
  });
  return <>
    <div className="hero"><div><h2>Your money at a glance</h2><p>Track what you’ve lent, borrowed and collected.</p></div><span>{humanDate(date)}</span></div>
    <section><h2>Quick actions</h2><div className="quick-grid">{[
      ['given', 'Give money'], ['taken', 'Take money'], ['customer', 'Add customer'], ['received', 'Receive payment'], ['paid', 'Make payment'], ['calculator', 'Calculator'],
    ].map(([id, label]) => <button className={id === 'given' ? 'primary' : 'secondary'} key={id} onClick={() => action(id)}>{label}</button>)}</div></section>
    <section><h2>Overview</h2><div className="metric-grid">{metrics.map(([label, value, Icon, tone]) =>
      <div className="card metric" key={label}><span className={'metric-icon ' + tone}><Icon size={18} /></span><span className="muted">{label}</span><strong title={value}>{value}</strong></div>)}</div></section>
    <section className="dashboard-lower"><article className="card chart"><h2>Monthly income & expenses</h2><p className="muted">Interest received and paid over the last six months</p><div className="chart-area">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={series}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="month" tick={{ fill: 'var(--muted)' }} />
          <YAxis tick={{ fill: 'var(--muted)' }} tickFormatter={n => n >= 1000 ? (n / 1000) + 'k' : String(n)} width={44} />
          <Tooltip formatter={value => money(String(value ?? 0))} cursor={{ fill: 'var(--soft)' }}
            contentStyle={{ background: 'var(--card)', borderColor: 'var(--line)', color: 'var(--ink)' }}
            labelStyle={{ color: 'var(--ink)' }} />
          <Legend />
          <Bar dataKey="Income" fill="var(--chart-income)" radius={[5,5,0,0]} />
          <Bar dataKey="Expenses" fill="var(--chart-expenses)" radius={[5,5,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div></article><article className="card"><h2>Payment schedule</h2><p className="muted">{due.length} today · {upcoming.length} upcoming · {overdue.length} overdue</p><button className="secondary" onClick={() => action('calendar')}>Open calendar</button></article></section>
  </>;
}
