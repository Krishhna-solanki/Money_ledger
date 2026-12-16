'use client';

import { useRef, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import type { Data } from '@/lib/demo';
import { balance, D, kinds, methods, money, today, type Customer, type Kind, type Loan, type Method, type Payment, type Period, type Profile, type Visibility } from '@/lib/finance';
import { download, pdf, share } from '@/lib/documents';
import { amountProps, dateProps, Empty, ErrorText, errorMessage, Field, Form, interestMethods, rateProps, rates, Select, strings, Visibility as VisibilityField } from './components';
import type { Account } from './dashboard';

const loanNames = (customers: Customer[]): [string, string][] => customers.map(c => [c.id, c.name + ' · ' + c.mobile]);

export function CustomerForm({ owner, customer, saved }: { owner: string; customer?: Customer; saved: (record: Customer) => Promise<void> }) {
  return <Form submit={async data => {
    const fields = strings(data);
    if (!fields.name || !fields.mobile) throw new Error('Enter a name and mobile number.');
    await saved({ id: customer?.id ?? crypto.randomUUID(), owner_id: owner, name: fields.name,
      mobile: fields.mobile, address: fields.address, notes: fields.notes,
      visibility: (fields.visibility ?? customer?.visibility ?? 'shared') as Visibility });
  }}>
    <div className="fields">
      <Field label="Name"><input name="name" required maxLength={150} defaultValue={customer?.name} /></Field>
      <Field label="Mobile number"><input name="mobile" type="tel" required maxLength={30} defaultValue={customer?.mobile} /></Field>
      <Field label="Address"><input name="address" maxLength={1000} defaultValue={customer?.address} /></Field>
      {(!customer || customer.owner_id === owner) && <VisibilityField defaultValue={customer?.visibility} />}
    </div>
    <Field label="Notes"><textarea name="notes" maxLength={3000} defaultValue={customer?.notes} /></Field>
  </Form>;
}

export function LoanForm({ owner, type, customers, customer, add, saved }: { owner: string; type: 'given' | 'taken'; customers: Customer[]; customer?: Customer; add: () => void; saved: (record: Loan) => Promise<void> }) {
  const requestId = useRef<string | null>(null);
  const [customerId, setCustomerId] = useState(customer?.id ?? customers[0]?.id ?? '');
  const [preview, setPreview] = useState<{ interest: string; total: string }>();
  function update(form: HTMLFormElement) {
    if (!form.checkValidity()) { setPreview(undefined); return; }
    const f = strings(new FormData(form));
    if (f.due_date < f.start_date) { setPreview(undefined); return; }
    try {
      const l = { id: '', amount: f.amount, rate: f.rate, start_date: f.start_date, period: f.period as Period, method: f.method as Method } as Loan;
      const summary = balance(l, [], f.due_date);
      setPreview({ interest: money(summary.interest), total: money(summary.total) });
    } catch { setPreview(undefined); }
  }
  if (!customers.length) return <><Empty>Add a customer before recording a loan.</Empty><button className="primary" onClick={add}>Add customer</button></>;
  return <Form label={type === 'given' ? 'Save lending record' : 'Save borrowing record'} submit={async data => {
    const fields = strings(data);
    if (fields.due_date < fields.start_date) throw new Error('Due date must be on or after the loan date.');
    if (fields.start_date > today()) throw new Error('Loan date cannot be in the future.');
    requestId.current ??= crypto.randomUUID();
    await saved({ id: requestId.current, owner_id: owner, direction: type, customer_id: fields.customer_id,
      amount: fields.amount, rate: fields.rate, period: fields.period as Period, method: fields.method as Method,
      start_date: fields.start_date, due_date: fields.due_date, notes: fields.notes, visibility: fields.visibility as Visibility });
  }}>
    <div className="fields" onChange={e => { if (e.target instanceof HTMLElement) { const form = e.target.closest('form'); if (form) update(form); } }}>
      <Field label="Customer"><Select name="customer_id" options={loanNames(customers)} value={customerId} onChange={setCustomerId} /></Field>
      <Field label="Amount (₹)"><input name="amount" {...amountProps} /></Field>
      <Field label={type === 'taken' ? 'Borrowing date' : 'Given date'}><input name="start_date" {...dateProps} defaultValue={today()} max={today()} /></Field>
      <Field label="Due date"><input name="due_date" {...dateProps} /></Field>
      <Field label="Interest rate (%)"><input name="rate" {...rateProps} /></Field>
      <Field label="Rate period"><Select name="period" options={rates} defaultValue="monthly" /></Field>
      <Field label="Interest method"><Select name="method" options={interestMethods} /></Field>
      <VisibilityField defaultValue={customers.find(c => c.id === customerId)?.visibility} />
    </div>
    {customers.find(c => c.id === customerId)?.visibility === 'private' && <small>This loan stays visible only to you while its customer is private.</small>}
    <Field label="Notes"><textarea name="notes" maxLength={3000} /></Field>
    {preview && <dl className="calculation"><div><dt>Interest by due date</dt><dd>{preview.interest}</dd></div><div><dt>Total by due date</dt><dd>{preview.total}</dd></div></dl>}
  </Form>;
}

export function PaymentForm({ owner, type, accounts, payments, customer, loanId, saved }: { owner: string; type: 'received' | 'paid'; accounts: Account[]; payments: Payment[]; customer?: Customer; loanId?: string; saved: (payment: Payment) => Promise<void> }) {
  const requestId = useRef<string | null>(null);
  const items = accounts.filter(l => l.direction === (type === 'received' ? 'given' : 'taken') && (!customer || l.customer_id === customer.id));
  const [loan, setLoan] = useState(loanId ?? items[0]?.id ?? '');
  const [kind, setKind] = useState<Kind>(('interest_' + type) as Kind);
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState('');
  const account = items.find(l => l.id === loan);
  if (!items.length) return <Empty>{type === 'received' ? 'Record money given before receiving a payment.' : 'Record money taken before making a payment.'}</Empty>;
  const booked = account && date && date >= account.start_date ? balance(account, payments, date) : undefined;
  const after = booked && amount && Number.isFinite(Number(amount)) ? booked.total.minus(amount) : undefined;
  const component = booked?.[kind.startsWith('principal') ? 'principal' : 'interest'];

  return <Form label="Record payment" submit={async data => {
    if (!account) throw new Error('Choose a loan.');
    const fields = strings(data);
    if (fields.paid_on < account.start_date || fields.paid_on > today()) throw new Error('The payment date must be between the loan date and today.');
    requestId.current ??= crypto.randomUUID();
    await saved({ id: requestId.current, owner_id: owner, loan_id: account.id, kind: fields.kind as Kind,
      amount: fields.amount, paid_on: fields.paid_on, created_at: new Date().toISOString(), method: fields.method, visibility: fields.visibility as Visibility });
  }}>
    <div className="fields">
      <Field label="Loan"><Select name="loan_id" value={loan} onChange={setLoan} options={items.map(l => [l.id, l.name + ' · ' + money(l.amount) + ' · ' + l.start_date])} /></Field>
      <Field label="Transaction type"><Select name="kind" value={kind} onChange={value => setKind(value as Kind)} options={Object.entries(kinds).filter(([key]) => key.endsWith(type))} /></Field>
      <Field label="Amount (₹)"><input name="amount" {...amountProps} value={amount} onChange={e => setAmount(e.target.value)} /></Field>
      <Field label="Payment date"><input name="paid_on" {...dateProps} min={account?.start_date} max={today()} value={date} onChange={e => setDate(e.target.value)} /></Field>
      <Field label="Payment method"><Select name="method" options={methods.map(m => [m,m])} /></Field>
      <VisibilityField defaultValue={account?.visibility} />
    </div>
    {booked && <dl className="calculation"><div><dt>Balance on payment date</dt><dd>{money(booked.total)}</dd></div>{after && <div><dt>After payment</dt><dd>{money(after)}</dd></div>}</dl>}
    {component && amount && Number.isFinite(Number(amount)) && component.lt(amount) && <small>This amount exceeds the visible balance for this payment type and will create a credit.</small>}
  </Form>;
}

function message(customer: Customer, loan?: Account) {
  if (!loan) return 'Hello ' + customer.name + ',\n\nPlease contact me about your Money Khata account.';
  const due = loan.due_date === today() ? 'today' : 'on ' + loan.due_date;
  const wording = loan.direction === 'given' ? 'Your payment is due ' + due + '.' : 'My payment to you is due ' + due + '.';
  return 'Hello ' + customer.name + ',\n\n' + wording + '\n\nPrincipal amount: ' + money(loan.summary.principal) +
    '\nInterest rate: ' + loan.rate + '% ' + loan.period + '\nCurrent interest: ' + money(loan.summary.interest) +
    '\nTotal amount due: ' + money(loan.summary.total) + (loan.direction === 'given' ? '\n\nPlease clear your payment.' : '');
}
export function WhatsApp({ customer, accounts }: { customer: Customer; accounts: Account[] }) {
  const sorted = [...accounts].sort((a,b) => Number(b.summary.total.gt(0)) - Number(a.summary.total.gt(0)) || a.due_date.localeCompare(b.due_date));
  const [text, setText] = useState(() => message(customer, sorted[0]));
  return <Form label="Open WhatsApp" submit={async data => {
    let phone = customer.mobile.replace(/\D/g, '');
    if (phone.startsWith('00')) phone = phone.slice(2);
    if (phone.length === 10 && !customer.mobile.trim().startsWith('+')) phone = '91' + phone;
    if (!/^[1-9]\d{7,14}$/.test(phone)) throw new Error('Enter a valid mobile number in the customer profile.');
    window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(String(data.get('message'))), '_blank', 'noopener,noreferrer');
  }}>
    {sorted.length > 0 && <Field label="Loan"><Select name="loan" options={sorted.map(l => [l.id, (l.direction === 'given' ? 'Given' : 'Taken') + ' · ' + money(l.amount) + ' · ' + l.due_date])} onChange={id => setText(message(customer, sorted.find(l => l.id === id)))} /></Field>}
    <Field label="Message"><textarea name="message" rows={9} required value={text} onChange={e => setText(e.target.value)} /></Field>
    <small>Review or edit the message before opening WhatsApp.</small>
  </Form>;
}

export function Receipt({ payment, accounts, customers, payments }: { payment: Payment; accounts: Account[]; customers: Customer[]; payments: Payment[] }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const loan = accounts.find(l => l.id === payment.loan_id);
  const customer = customers.find(c => c.id === loan?.customer_id);
  if (!loan || !customer) return <Empty>This receipt is unavailable.</Empty>;
  const ledger = payments.some(p => p.id === payment.id) ? payments : [...payments, payment];
  const remaining = balance(loan, ledger, payment.paid_on).history.get(payment.id);
  const create = async (sharing: boolean) => {
    setBusy(true); setError('');
    try {
      const file = await pdf(customer, [loan], ledger, payment);
      if (sharing) await share(file); else download(file);
    } catch (error) { setError(errorMessage(error)); }
    finally { setBusy(false); }
  };
  return <><p><strong>{customer.name}</strong> · {payment.paid_on}</p><p>{kinds[payment.kind]} · {money(payment.amount)} · {payment.method}</p>
    {remaining && <p>Remaining balance {money(remaining)}</p>}
    <div className="buttons"><button className="primary" disabled={busy} onClick={() => void create(false)}><Download size={17} /> Download receipt</button><button className="secondary" disabled={busy} onClick={() => void create(true)}><Share2 size={17} /> Share receipt</button></div>
    <ErrorText>{error}</ErrorText></>;
}

export function Settings({ profile, changeProfile, dark, theme, data, saved }: {
  profile: Profile; changeProfile: (profile: Profile) => void; dark: boolean; theme: () => void;
  data: Data; saved: (message: string) => void;
}) {
  function backup() {
    download(new File([JSON.stringify(data, null, 2)], 'Money-Khata-preview-' + today() + '.json', { type: 'application/json' }));
  }
  return <div className="settings-grid">
    <section className="card"><h2>Profile preview</h2><Form label="Save display name" submit={async data => {
      const name = strings(data).name;
      if (!name) throw new Error('Enter a display name.');
      changeProfile({ ...profile, name }); saved('Display name updated for this session.');
    }}><Field label="Display name"><input name="name" required maxLength={100} defaultValue={profile.name} /></Field></Form></section>
    <section className="card"><h2>Reminders</h2><Form label="Save reminders" submit={async data => {
      changeProfile({ ...profile, reminders: data.has('reminders') }); saved('Reminder preference updated for this session.');
    }}><label className="check"><input type="checkbox" name="reminders" defaultChecked={profile.reminders} /> Show due-date reminders</label></Form></section>
    <section className="card"><h2>Appearance</h2><p className="muted">Choose a theme for this browser.</p><button className="secondary" onClick={theme}>{dark ? 'Use light mode' : 'Use dark mode'}</button></section>
    <section className="card"><h2>Export</h2><p className="muted">Download this workspace’s visible customers, loans and payments as JSON.</p><button className="secondary" onClick={backup}><Download size={17} /> Export records</button></section>
  </div>;
}
