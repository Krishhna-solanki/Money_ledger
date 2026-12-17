'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { calculate, money, today, type Method, type Owned, type Period } from '@/lib/finance';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}
export function Select({ name, options, value, onChange, defaultValue }: {
  name: string; options: [string, string][]; value?: string; defaultValue?: string; onChange?: (value: string) => void;
}) {
  return <select name={name} value={value} defaultValue={defaultValue} onChange={onChange && (e => onChange(e.target.value))}>{options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>;
}
export function Visibility({ defaultValue = 'shared' }: { defaultValue?: string }) {
  return <Field label="Visibility"><Select name="visibility" defaultValue={defaultValue} options={[['shared','Shared'],['private','Private']]} /></Field>;
}
export function EyeButton({ record, owner, onToggle }: { record: Owned; owner: string; onToggle: () => void }) {
  const own = record.owner_id === owner;
  const Icon = record.visibility === 'shared' ? Eye : EyeOff;
  const label = own ? (record.visibility === 'shared' ? 'Shared · Make private' : 'Private · Make shared') : 'Shared · Created by the other user';
  return <button className="icon-button" title={label} aria-label={label} type="button" disabled={!own} onClick={onToggle}><Icon size={18} /></button>;
}
export function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); close(); }}><div className="dialog-head"><h2>{title}</h2><button className="icon-button" aria-label="Close" onClick={close}><X size={20} /></button></div>{children}</dialog>;
}
export function ErrorText({ children }: { children: ReactNode }) { return children ? <p className="error" role="alert">{children}</p> : null; }
export function Empty({ children }: { children: ReactNode }) { return <p className="empty">{children}</p>; }
export function Form({ submit, children, label = 'Save' }: { submit: (data: FormData) => Promise<void>; children: ReactNode; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function handle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try { await submit(new FormData(event.currentTarget)); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return <form onSubmit={handle} className="form"><fieldset disabled={busy}>{children}<ErrorText>{error}</ErrorText><button className="primary" type="submit">{busy ? 'Please wait…' : label}</button></fieldset></form>;
}
export function errorMessage(error: unknown) {
  return error && typeof error === 'object' && 'message' in error ? String(error.message) : 'Something went wrong. Please try again.';
}
export const rates: [string, string][] = [['daily','Daily'],['monthly','Monthly'],['yearly','Yearly']];
export const interestMethods: [string, string][] = [['simple','Simple'],['compound','Compound']];
export const amountProps = { min: '0.01', max: '99999999999999.99', step: '0.01', required: true, type: 'number' } as const;
export const rateProps = { min: '0', max: '1000', step: '0.0001', required: true, type: 'number' } as const;
export const strings = (data: FormData) => Object.fromEntries([...data].map(([key, value]) => [key, String(value).trim()]));
export const dateProps = { type: 'date', required: true, min: '1900-01-01', max: '2200-01-01' } as const;

export function Calculator() {
  const [output, setOutput] = useState<ReturnType<typeof calculate>>();
  return <Form label="Calculate interest" submit={async (data) => {
    setOutput(undefined);
    const f = strings(data);
    setOutput(calculate(f.amount, f.rate, f.period as Period, f.method as Method, f.start, f.end));
  }}>
    <div className="fields">
      <Field label="Principal (₹)"><input name="amount" {...amountProps} /></Field>
      <Field label="Interest rate (%)"><input name="rate" {...rateProps} /></Field>
      <Field label="Rate period"><Select name="period" options={rates} defaultValue="monthly" /></Field>
      <Field label="Interest method"><Select name="method" options={interestMethods} /></Field>
      <Field label="Start date"><input name="start" {...dateProps} defaultValue={today()} /></Field>
      <Field label="End date"><input name="end" {...dateProps} defaultValue={today()} /></Field>
    </div>
    {output && <dl className="calculation" aria-live="polite"><div><dt>Total interest</dt><dd>{money(output.interest)}</dd></div><div><dt>Total amount</dt><dd>{money(output.total)}</dd></div><div><dt>Days</dt><dd>{output.days}</dd></div><div><dt>Calendar months</dt><dd>{output.months}</dd></div></dl>}
    <small>Monthly and yearly interest follow the loan start date. Partial periods are prorated by days between anniversaries. If the matching date does not exist, the last day of that month is used.</small>
  </Form>;
}
