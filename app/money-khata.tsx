'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Bell, CalendarDays, Calculator as CalculatorIcon, LayoutDashboard, List, Menu, Settings as SettingsIcon, Users, Wallet, X } from 'lucide-react';
import type { Data } from '@/lib/demo';
import { download } from '@/lib/documents';
import { createSupabaseClient } from '@/lib/supabase/client';
import { customerColumns, toCustomer } from '@/lib/supabase/customers';
import { toPaymentMethod } from '@/lib/supabase/workspace-ledger';
import { balance, D, today, type Customer, type Loan, type Owned, type Payment, type Profile } from '@/lib/finance';
import { Calculator, Dialog, Empty, ErrorText } from './components';
import Dashboard from './dashboard';
import { InstallApp } from './install-app';
import { ThemeToggle } from './theme';
import { CustomerList, CustomerProfile, LoanList, Transactions, CalendarView, Reminders, type Removal } from './views';
import { CustomerForm, LoanForm, PaymentForm, Settings, WhatsApp, Receipt } from './workflows';

const pages = [
  ['dashboard', 'Dashboard', LayoutDashboard], ['customers', 'Customers', Users],
  ['given', 'Money given', ArrowUpRight], ['taken', 'Money taken', ArrowDownLeft],
  ['transactions', 'Transactions', List], ['calendar', 'Calendar', CalendarDays],
  ['calculator', 'Calculator', CalculatorIcon], ['settings', 'Settings', SettingsIcon],
] as const;
type Page = typeof pages[number][0];
type Modal = { type: string; customer?: Customer; loan?: string; payment?: Payment };
const recordNames = { customers: 'customer', loans: 'loan', payments: 'payment' };
export default function MoneyKhata({ userId: owner, workspace, ledger: initialLedger, canWrite }: {
  userId: string;
  workspace: { id: string; name: string };
  ledger: Data;
  canWrite: boolean;
}) {
  const storageKey = 'money-khata-ledger:' + owner + ':' + workspace.id;
  const [profile, setProfile] = useState<Profile>({ id: owner, role: 'staff', name: 'My account', reminders: true });
  const [data, setData] = useState(initialLedger);
  const [workspaceBackup, setWorkspaceBackup] = useState<string>();
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState<Page>('dashboard');
  const [selected, select] = useState<string>();
  const [modal, setModal] = useState<Modal>();
  const [removal, setRemoval] = useState<Removal>();
  const [removing, setRemoving] = useState(false);
  const [removalError, setRemovalError] = useState('');
  const [notice, setNotice] = useState('');
  const [menu, setMenu] = useState(false);
  const [date, setDate] = useState(today);
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const { loans, payments } = JSON.parse(stored) as Pick<Data, 'loans' | 'payments'>;
        if (Array.isArray(loans) && Array.isArray(payments)) {
          if (loans.length || payments.length) setWorkspaceBackup(stored);
        }
      }
    } catch { setNotice('Could not read the browser ledger.'); }
    setReady(true);
    const timer = setInterval(() => setDate(today()), 30_000);
    return () => clearInterval(timer);
  }, [storageKey]);
  const accounts = useMemo(() => {
    const names = new Map(data.customers.map(c => [c.id, c.name]));
    const ledger = new Map<string, Payment[]>();
    data.payments.forEach(p => {
      const items = ledger.get(p.loan_id) ?? [];
      items.push(p);
      ledger.set(p.loan_id, items);
    });
    return data.loans.filter(l => names.has(l.customer_id)).map(l => ({ ...l, name: names.get(l.customer_id)!, summary: balance(l, ledger.get(l.id) ?? [], date) }));
  }, [data, date]);
  const visiblePayments = useMemo(() => {
    const ids = new Set(accounts.map(l => l.id));
    return data.payments.filter(p => ids.has(p.loan_id));
  }, [accounts, data.payments]);
  const customer = data.customers.find(c => c.id === selected);
  const reminders = accounts.filter(l => l.summary.total.gt(0) && Math.abs(Date.parse(l.due_date) - Date.parse(date)) <= 86_400_000);
  const nav = (next: Page) => { setPage(next); select(undefined); setMenu(false); };
  const open = (type: string, customer?: Customer, loan?: string) => {
    if (['customer', 'given', 'taken', 'received', 'paid'].includes(type) && !canWrite) {
      setNotice('Your workspace access is read-only.');
      return;
    }
    if (type === 'customer' && customer && customer.owner_id !== owner) {
      setNotice('Only the customer record author can make changes.');
      return;
    }
    setModal({ type, customer, loan });
  };
  const close = () => setModal(undefined);
  const saved = (message: string, next?: Modal) => { setModal(next); setNotice(message); };
  const updateCustomer = (record: Customer) => {
    setData(previous => ({ ...previous, customers: previous.customers.some(c => c.id === record.id)
      ? previous.customers.map(c => c.id === record.id ? record : c) : [...previous.customers, record] }));
  };
  const saveCustomer = async (record: Customer) => {
    const supabase = createSupabaseClient();
    const { name, mobile, address, notes, visibility } = record;
    const fields = { name, mobile, address, notes, visibility };
    const query = modal?.customer
      ? supabase.from('customers').update(fields).eq('workspace_id', workspace.id).eq('id', record.id)
      : supabase.from('customers').insert({ ...fields, id: record.id, workspace_id: workspace.id, created_by: owner });
    const { data: row, error } = await query.select(customerColumns).single();
    if (error || !row) throw new Error('Customer could not be saved. Check your workspace permissions and try again.');
    updateCustomer(toCustomer(row));
    saved('Customer saved.');
  };
  const saveLoan = async (record: Loan) => {
    const { error } = await createSupabaseClient().rpc('record_workspace_loan', {
      p_workspace: workspace.id, p_id: record.id, p_customer: record.customer_id,
      p_direction: record.direction, p_amount: new D(record.amount).toFixed(), p_rate: new D(record.rate).toFixed(),
      p_period: record.period, p_method: record.method, p_start: record.start_date, p_due: record.due_date,
      p_notes: record.notes, p_visibility: record.visibility,
    });
    if (error) throw new Error('Loan could not be saved. Check the details and your workspace permissions.');
    setData(previous => ({ ...previous, loans: [...previous.loans.filter(loan => loan.id !== record.id), record] }));
    saved(record.direction === 'given' ? 'Lending record saved.' : 'Borrowing record saved.');
  };
  const savePayment = async (record: Payment) => {
    const { data: createdAt, error } = await createSupabaseClient().rpc('record_workspace_payment', {
      p_workspace: workspace.id, p_id: record.id, p_loan: record.loan_id,
      p_component: record.kind.startsWith('principal_') ? 'principal' : 'interest',
      p_amount: new D(record.amount).toFixed(), p_paid_on: record.paid_on,
      p_method: toPaymentMethod(record.method), p_visibility: record.visibility,
    });
    if (error || !createdAt) throw new Error('Payment could not be saved. Check the details and your workspace permissions.');
    const payment = { ...record, created_at: createdAt };
    setData(previous => ({ ...previous, payments: [...previous.payments.filter(row => row.id !== payment.id), payment] }));
    saved('Payment recorded.', { type: 'receipt', payment });
  };
  const toggle = (table: keyof Data, record: Owned) => {
    if (!canWrite || record.owner_id !== owner) return;
    const visibility = record.visibility === 'shared' ? 'private' : 'shared';
    void (async () => {
      try {
        const supabase = createSupabaseClient();
        if (table === 'customers') {
          const { data: row, error } = await supabase.from('customers').update({ visibility })
            .eq('workspace_id', workspace.id).eq('id', record.id).select(customerColumns).single();
          if (error || !row) throw new Error('Customer visibility could not be saved.');
          updateCustomer(toCustomer(row));
          return;
        }
        const id = record.id.split(':')[0];
        const { data: row, error } = await supabase.from(table === 'loans' ? 'loans' : 'transactions')
          .update({ visibility }).eq('workspace_id', workspace.id).eq('id', id).select('id').single();
        if (error || !row) throw new Error('Record visibility could not be saved.');
        setData(previous => table === 'loans'
          ? { ...previous, loans: previous.loans.map(loan => loan.id === id ? { ...loan, visibility } : loan) }
          : { ...previous, payments: previous.payments.map(payment => payment.id.split(':')[0] === id ? { ...payment, visibility } : payment) });
      } catch { setNotice('Record visibility could not be saved.'); }
    })();
  };
  const act = (id: string) => id === 'calendar' || id === 'calculator' ? nav(id) : open(id);
  const removeRecord = async () => {
    if (!removal || !canWrite || removing) return;
    const { table, id } = removal;
    setRemoving(true);
    setRemovalError('');
    try {
      const { data: result, error } = await createSupabaseClient().rpc('remove_workspace_record', {
        p_workspace: workspace.id, p_table: table, p_id: id,
      });
      if (!error && result === 'linked_records') {
        setRemovalError(table === 'customers' ? 'This customer has linked loans. Resolve those loans before deleting the customer.' : 'This loan has linked activity. Resolve that activity before deleting the loan.');
        return;
      }
      if (error || result !== 'removed') throw new Error();
      setData(previous => ({ ...previous,
        customers: table === 'customers' ? previous.customers.filter(record => record.id !== id) : previous.customers,
        loans: table === 'loans' ? previous.loans.filter(record => record.id !== id) : previous.loans,
        payments: previous.payments.filter(record => !(table === 'payments' && record.id.split(':')[0] === id) && !(table === 'loans' && record.loan_id === id)),
      }));
      if (table === 'customers') select(undefined);
      setRemoval(undefined);
      setNotice(`Deleted ${recordNames[table]}.`);
    } catch { setRemovalError('Could not delete this record. Check your workspace permissions and try again.'); }
    finally { setRemoving(false); }
  };
  const viewProps = { accounts, customers: data.customers, payments: visiblePayments, owner, toggle,
    remove: canWrite ? (record: Removal) => { setRemovalError(''); setRemoval(record); } : undefined };
  const title = customer?.name ?? pages.find(([key]) => key === page)?.[1];

  if (!ready) return <main className="auth-shell"><Empty>Opening Money Khata…</Empty></main>;

  return <div className="shell">
    <aside className={menu ? 'sidebar sidebar-open' : 'sidebar'}>
      <div className="brand"><span><Wallet size={22} /></span>Money Khata</div>
      <nav aria-label="Main navigation">{pages.map(([id, label, Icon]) => <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => nav(id)}><Icon size={19} />{label}</button>)}</nav>
      <div className="identity"><span className="avatar">{profile.name[0].toUpperCase()}</span><div><strong>{profile.name}</strong><small>{workspace.name}</small></div></div>
    </aside>
    {menu && <button className="menu-scrim" aria-label="Close navigation" onClick={() => setMenu(false)} />}
    <main className="workspace">
      <header className="topbar"><div><button className="icon-button mobile-menu" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu(!menu)}>{menu ? <X size={22} /> : <Menu size={22} />}</button><h1>{title}</h1></div>
        <div className="topbar-actions"><ThemeToggle /><button className="icon-button bell" aria-label={'Reminders, ' + (profile.reminders ? reminders.length : 0)} onClick={() => open('reminders')}><Bell size={21} />{profile.reminders && reminders.length > 0 && <i />}</button></div></header>
      <div className="content">
        <div className="preview-banner"><strong>{workspace.name}</strong><span>Totals reflect the records you can access in this workspace.</span></div>
        {notice && <div className="notice" role="status">{notice}<button className="icon-button" aria-label="Dismiss message" onClick={() => setNotice('')}><X size={17} /></button></div>}
        {page === 'dashboard' && <Dashboard accounts={accounts} payments={visiblePayments} action={act} />}
        {page === 'customers' && (customer
          ? <CustomerProfile {...viewProps} customer={customer} back={() => select(undefined)} open={open} receipt={p => setModal({ type: 'receipt', payment: p })} />
          : <CustomerList customers={data.customers} owner={owner} toggle={toggle} select={select} add={() => open('customer')} />)}
        {(page === 'given' || page === 'taken') && <LoanList {...viewProps} direction={page} open={open} />}
        {page === 'transactions' && <Transactions {...viewProps} receipt={p => setModal({ type: 'receipt', payment: p })} />}
        {page === 'calendar' && <CalendarView accounts={accounts} />}
        {page === 'calculator' && <section className="card narrow"><Calculator /></section>}
        {page === 'settings' && <>
          <InstallApp />
          <section className="card"><h2>Workspace</h2><Link className="secondary" href="/workspace/settings">Workspace settings</Link></section>
          {workspaceBackup && <section className="card"><h2>Previous browser loans and payments</h2>
            <button className="secondary" type="button" onClick={() => download(new File([workspaceBackup], 'money-khata-previous-workspace-records.json', { type: 'application/json' }))}>Download previous workspace records</button>
          </section>}
          <Settings profile={profile} changeProfile={setProfile} data={data} saved={saved} />
        </>}
      </div>
    </main>
    <nav className="bottom-nav" aria-label="Mobile navigation">{pages.filter(([id]) => ['dashboard','customers','transactions','calendar'].includes(id)).map(([id, label, Icon]) =>
      <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => nav(id)}><Icon size={20} />{id === 'dashboard' ? 'Home' : id === 'transactions' ? 'Activity' : label}</button>)}<button onClick={() => setMenu(!menu)} aria-expanded={menu}><Menu size={20} />More</button></nav>
    {modal?.type === 'customer' && <Dialog title={modal.customer ? 'Edit customer' : 'Add customer'} close={close}><CustomerForm owner={owner} customer={modal.customer} saved={saveCustomer} /></Dialog>}
    {(modal?.type === 'given' || modal?.type === 'taken') && <Dialog title={modal.type === 'given' ? 'Give money' : 'Take money'} close={close}><LoanForm owner={owner} type={modal.type} customers={data.customers} customer={modal.customer} add={() => open('customer')} saved={saveLoan} /></Dialog>}
    {(modal?.type === 'received' || modal?.type === 'paid') && <Dialog title={modal.type === 'received' ? 'Receive payment' : 'Make payment'} close={close}><PaymentForm owner={owner} type={modal.type} accounts={accounts} payments={visiblePayments} customer={modal.customer} loanId={modal.loan} saved={savePayment} /></Dialog>}
    {modal?.type === 'reminders' && <Dialog title="Reminders" close={close}><Reminders accounts={profile.reminders ? reminders : []} enabled={profile.reminders} /></Dialog>}
    {modal?.type === 'whatsapp' && modal.customer && <Dialog title="WhatsApp reminder" close={close}><WhatsApp customer={modal.customer} accounts={accounts.filter(a => a.customer_id === modal.customer?.id)} /></Dialog>}
    {modal?.type === 'receipt' && modal.payment && <Dialog title="Payment receipt" close={close}><Receipt payment={modal.payment} accounts={accounts} customers={data.customers} payments={visiblePayments} /></Dialog>}
    {removal && <Dialog title={`Delete ${recordNames[removal.table]}?`} close={() => { if (!removing) setRemoval(undefined); }}>
      <p><strong>{removal.label}</strong></p>
      <p>Delete this {recordNames[removal.table]} from {workspace.name}? This action cannot be undone in the app.</p>
      <ErrorText>{removalError}</ErrorText>
      <div className="buttons"><button className="secondary" disabled={removing} onClick={() => setRemoval(undefined)}>Cancel</button>
        <button className="primary" disabled={removing} onClick={() => void removeRecord()}>{removing ? 'Deleting…' : `Delete ${recordNames[removal.table]}`}</button>
      </div>
    </Dialog>}
  </div>;
}
