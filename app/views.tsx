'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Download, MessageCircle, Plus, ReceiptText, Share2 } from 'lucide-react';
import { D, dayCount, kinds, money, shiftDay, today, type Customer, type Direction, type Owned, type Payment } from '@/lib/finance';
import { download, pdf, share } from '@/lib/documents';
import { Empty, ErrorText, EyeButton, Field, Select, errorMessage } from './components';
import { humanDate, type Account } from './dashboard';

type Toggle = (table: 'customers' | 'loans' | 'payments', record: Owned) => void;
type Open = (type: string, customer?: Customer, loan?: string) => void;
export type Removal = { table: 'customers' | 'loans' | 'payments'; id: string; label: string };
type Views = { accounts: Account[]; customers: Customer[]; payments: Payment[]; owner: string; toggle: Toggle; remove?: (record: Removal) => void };
type ReceiptAction = (payment: Payment) => void;

export function CustomerList({ customers, owner, toggle, select, add }: { customers: Customer[]; owner: string; toggle: Toggle; select: (id: string) => void; add: () => void }) {
  const [query, setQuery] = useState('');
  const matching = customers.filter(c => (c.name + ' ' + c.mobile).toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  return <section className="card"><div className="section-head">
    <input type="search" aria-label="Search customers" placeholder="Search name or mobile" value={query} onChange={e => setQuery(e.target.value)} />
    <button className="primary" onClick={add}><Plus size={17} /> Add customer</button></div>
    {matching.length ? <ul className="record-list">{matching.map(c => <li key={c.id}>
      <button className="record-link" onClick={() => select(c.id)}><span className="avatar">{c.name[0].toUpperCase()}</span><span><strong>{c.name}</strong><small>{c.mobile}</small></span></button>
      <EyeButton record={c} owner={owner} onToggle={() => toggle('customers', c)} />
    </li>)}</ul> : <Empty>{customers.length ? 'No customers match your search.' : 'Add your first customer to start recording loans.'}</Empty>}
  </section>;
}

export function CustomerProfile(props: Views & { customer: Customer; back: () => void; open: Open; receipt: ReceiptAction }) {
  const { customer, back, open, owner, toggle, receipt } = props;
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const accounts = props.accounts.filter(l => l.customer_id === customer.id);
  const payments = props.payments.filter(p => accounts.some(l => l.id === p.loan_id));
  const given = accounts.filter(l => l.direction === 'given');
  const taken = accounts.filter(l => l.direction === 'taken');
  const sum = (loans: Account[], key: 'amount' | 'total' | 'interest') =>
    money(loans.reduce((total, l) => total.plus(key === 'amount' ? l.amount : l.summary[key]), new D(0)));
  const active = accounts.filter(l => l.summary.total.gt(0)).map(l => l.due_date).sort();
  const next = active.find(date => date >= today());
  const overdue = active.filter(date => date < today()).length;
  async function statement(sharing: boolean) {
    setError(''); setBusy(true);
    try {
      const file = await pdf(customer, accounts, payments);
      if (sharing) await share(file); else download(file);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return <>
    <button className="text-button" onClick={back}><ArrowLeft size={17} /> All customers</button>
    <section className="card">
      <div className="section-head"><div><h2>{customer.name}</h2><p className="muted">{customer.mobile}</p></div><EyeButton record={customer} owner={owner} onToggle={() => toggle('customers', customer)} /></div>
      {customer.address && <p>{customer.address}</p>}{customer.notes && <p className="muted preserve">{customer.notes}</p>}
      <div className="buttons">
        <button className="primary" onClick={() => open('whatsapp', customer)}><MessageCircle size={17} /> WhatsApp</button>
        <button className="secondary" onClick={() => open('customer', customer)}>Edit profile</button>
        {props.remove && customer.owner_id === owner && <button className="secondary" onClick={() => props.remove?.({ table: 'customers', id: customer.id, label: customer.name })}>Delete customer</button>}
        <button className="secondary" disabled={busy} onClick={() => void statement(false)}><Download size={17} /> Download PDF</button>
        <button className="secondary" disabled={busy} onClick={() => void statement(true)}><Share2 size={17} /> Share statement</button>
      </div><ErrorText>{error}</ErrorText>
      <dl className="calculation">{[
        ['Total given', sum(given, 'amount')], ['Total taken', sum(taken, 'amount')],
        ['Balance to receive', sum(given, 'total')], ['Balance to pay', sum(taken, 'total')],
        ['Interest to receive', sum(given, 'interest')], ['Interest to pay', sum(taken, 'interest')],
        ['Next due date', next ? humanDate(next) : '—'], ['Overdue loans', String(overdue)],
      ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>
    <LoanList {...props} accounts={accounts} direction="given" customer={customer} open={open} />
    <LoanList {...props} accounts={accounts} direction="taken" customer={customer} open={open} />
    <Transactions key={customer.id} {...props} accounts={accounts} payments={payments} customers={[customer]} receipt={receipt} />
  </>;
}

export function LoanList({ accounts, owner, toggle, open, direction, customer, remove }: Views & { open: Open; direction: Direction; customer?: Customer }) {
  const given = direction === 'given';
  const items = accounts.filter(l => l.direction === direction).sort((a, b) => a.due_date.localeCompare(b.due_date));
  return <section className="card">
    <div className="section-head"><h2>{given ? 'Money given' : 'Money taken'}</h2><button className="primary" onClick={() => open(direction, customer)}><Plus size={17} /> {given ? 'Give money' : 'Take money'}</button></div>
    {!items.length ? <Empty>{given ? 'No lending records yet.' : 'No borrowing records yet.'}</Empty> : <div className="loan-grid">{items.map(l => <article className="loan" key={l.id}>
      <div className="section-head"><div><strong>{l.name}</strong><p className="muted">{l.rate}% {l.period} · {l.method}</p></div><EyeButton record={l} owner={owner} onToggle={() => toggle('loans', l)} /></div>
      <dl className="loan-details"><div><dt>Original amount</dt><dd>{money(l.amount)}</dd></div><div><dt>Remaining principal</dt><dd>{money(l.summary.principal)}</dd></div><div><dt>Remaining interest</dt><dd>{money(l.summary.interest)}</dd></div><div><dt>{l.summary.total.lt(0) ? 'Credit' : 'Outstanding'}</dt><dd>{money(l.summary.total.abs())}</dd></div></dl>
      <p className="muted">Started {humanDate(l.start_date)} · Due {humanDate(l.due_date)}</p>
      {l.notes && <p className="muted preserve">{l.notes}</p>}
      <div className="buttons"><button className="secondary" onClick={() => open(given ? 'received' : 'paid', customer, l.id)}>{given ? 'Receive payment' : 'Make payment'}</button>
        {remove && l.owner_id === owner && <button className="secondary" onClick={() => remove({ table: 'loans', id: l.id, label: `${l.name} · ${money(l.amount)}` })}>Delete loan</button>}
      </div>
    </article>)}</div>}
  </section>;
}

export function Transactions({ accounts, customers, payments, owner, toggle, receipt, remove }: Views & { receipt: ReceiptAction }) {
  const [customer, setCustomer] = useState('');
  const [kind, setKind] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const lookup = new Map(accounts.map(a => [a.id, a]));
  const items = payments.filter(p => {
    const l = lookup.get(p.loan_id);
    return l && (!customer || l.customer_id === customer) && (!kind || p.kind === kind) && (!from || p.paid_on >= from) && (!to || p.paid_on <= to);
  }).sort((a, b) => b.paid_on.localeCompare(a.paid_on) || b.created_at.localeCompare(a.created_at));
  return <section className="card"><h2>Transaction history</h2>
    <div className="filters">
      <Field label="Customer"><Select name="customer" value={customer} onChange={setCustomer} options={([['','All customers'], ...customers.map(c => [c.id,c.name])]) as [string,string][]} /></Field>
      <Field label="Type"><Select name="kind" value={kind} onChange={setKind} options={([['','All types'], ...Object.entries(kinds)]) as [string,string][]} /></Field>
      <Field label="From"><input type="date" value={from} onChange={e => setFrom(e.target.value)} /></Field>
      <Field label="To"><input type="date" value={to} onChange={e => setTo(e.target.value)} /></Field>
    </div>
    {!items.length ? <Empty>No transactions match these filters.</Empty> : <div className="table-wrap"><table><thead><tr>
      {['Date','Customer','Type','Amount','Method','Balance','Actions'].map(h => <th key={h} scope="col">{h}</th>)}
    </tr></thead><tbody>{items.map(p => {
      const l = lookup.get(p.loan_id)!;
      return <tr key={p.id}><td>{humanDate(p.paid_on)}</td><td>{l.name}</td><td>{kinds[p.kind]}</td><td>{money(p.amount)}</td><td>{p.method}</td><td>{money(l.summary.history.get(p.id) ?? 0)}</td>
      <td><div className="row-actions"><EyeButton record={p} owner={owner} onToggle={() => toggle('payments', p)} /><button className="icon-button" aria-label="Open receipt" title="Open receipt" onClick={() => receipt(p)}><ReceiptText size={18} /></button>
        {remove && p.owner_id === owner && <button className="secondary" onClick={() => remove({ table: 'payments', id: p.id.split(':')[0], label: `${l.name} · ${humanDate(p.paid_on)}` })}>Delete payment</button>}
      </div></td></tr>;
    })}</tbody></table></div>}
  </section>;
}

function Schedule({ accounts, empty }: { accounts: Account[]; empty: string }) {
  return accounts.length ? <ul className="record-list">{[...accounts].sort((a,b) => a.due_date.localeCompare(b.due_date)).map(l => {
    const incoming = l.direction === 'given';
    const Icon = incoming ? ArrowDownLeft : ArrowUpRight;
    return <li key={l.id}><div className="record-link"><span className={'metric-icon ' + (incoming ? 'green' : 'amber')}><Icon size={17} /></span>
      <span><strong>{l.name}</strong><small>{incoming ? 'Collection' : 'Payment to make'} · {humanDate(l.due_date)}</small></span></div><strong>{money(l.summary.total)}</strong></li>;
  })}</ul> : <Empty>{empty}</Empty>;
}

export function CalendarView({ accounts }: { accounts: Account[] }) {
  const current = today();
  const [month, setMonth] = useState(() => current.slice(0, 7) + '-01');
  const [selected, select] = useState(current);
  const active = accounts.filter(l => l.summary.total.gt(0));
  const offset = (new Date(month + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const monthLabel = new Date(month + 'T00:00:00Z').toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  function move(by: number) {
    const date = new Date(month + 'T00:00:00Z');
    date.setUTCMonth(date.getUTCMonth() + by);
    const next = date.toISOString().slice(0, 10);
    setMonth(next); select(next);
  }
  return <>
    <section className="card">
      <div className="section-head"><h2>{monthLabel}</h2><div className="row-actions"><button className="icon-button" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={20} /></button><button className="icon-button" aria-label="Next month" onClick={() => move(1)}><ChevronRight size={20} /></button></div></div>
      <p className="calendar-key"><span className="incoming">● Collections</span><span className="outgoing">● Payments to make</span></p>
      <div className="calendar-grid">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => <small key={d}>{d}</small>)}
        {Array.from({ length: 42 }, (_, index) => {
          const d = shiftDay(month, index - offset);
          const matches = active.filter(l => l.due_date === d);
          return <button key={d} className={(d === selected ? 'selected ' : '') + (d.slice(0,7) !== month.slice(0,7) ? 'dim' : '')} aria-label={humanDate(d) + ', ' + matches.length + ' due'} aria-pressed={d === selected} aria-current={d === current ? 'date' : undefined} onClick={() => select(d)}>
            {Number(d.slice(-2))}<span aria-hidden="true">{matches.some(l => l.direction === 'given') && <i className="incoming">●</i>}{matches.some(l => l.direction === 'taken') && <i className="outgoing">●</i>}</span>
          </button>;
        })}
      </div>
      <h3>{humanDate(selected)}</h3><Schedule accounts={active.filter(l => l.due_date === selected)} empty="No payments due on this date." />
    </section>
    <div className="dashboard-lower">
      <section className="card"><h2>Today’s collections</h2><Schedule accounts={active.filter(l => l.due_date === current && l.direction === 'given')} empty="No collections due today." /></section>
      <section className="card"><h2>Upcoming collections</h2><Schedule accounts={active.filter(l => l.due_date > current && l.direction === 'given')} empty="No upcoming collections." /></section>
      <section className="card"><h2>Payments to make</h2><Schedule accounts={active.filter(l => l.due_date >= current && l.direction === 'taken')} empty="No payments scheduled." /></section>
      <section className="card"><h2>Overdue payments</h2><Schedule accounts={active.filter(l => l.due_date < current)} empty="No overdue payments." /></section>
    </div>
  </>;
}

export function Reminders({ accounts, enabled }: { accounts: Account[]; enabled: boolean }) {
  const current = today();
  return enabled ? <>
    <h3>Due today</h3><Schedule accounts={accounts.filter(l => l.due_date === current)} empty="Nothing due today." />
    <h3>Due tomorrow</h3><Schedule accounts={accounts.filter(l => dayCount(current, l.due_date) === 1)} empty="Nothing due tomorrow." />
    <h3>Due yesterday</h3><Schedule accounts={accounts.filter(l => dayCount(current, l.due_date) === -1)} empty="No payments became overdue yesterday." />
  </> : <Empty>Reminders are turned off in Settings.</Empty>;
}
