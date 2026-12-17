import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { customerColumns, toCustomer } from './customers';
import type { Data } from '../demo';
import type { Loan, Payment } from '../finance';

const methodLabels = {
  cash: 'Cash',
  upi: 'UPI',
  bank_transfer: 'Bank transfer',
  cheque: 'Cheque',
  other: 'Other',
} satisfies Record<Database['public']['Enums']['payment_method'], string>;
type PaymentMethod = keyof typeof methodLabels;

export function toPaymentMethod(label: string): PaymentMethod {
  const match = (Object.keys(methodLabels) as PaymentMethod[]).find(key => methodLabels[key] === label);
  if (!match) throw new Error('Select a valid payment method.');
  return match;
}

const pageSize = 500;

async function readPages<Row extends { id: string }>(
  fetchPage: (after?: string) => PromiseLike<{ data: Row[] | null; error: unknown }>,
) {
  const result: Row[] = [];
  let after: string | undefined;
  for (;;) {
    const { data, error } = await fetchPage(after);
    if (error || !data) throw new Error('Could not load workspace records.');
    result.push(...data);
    const last = data.at(-1);
    if (data.length < pageSize || !last) return result;
    after = last.id;
  }
}

export async function loadWorkspaceLedger(supabase: SupabaseClient<Database>, workspace: string): Promise<Data> {
  const [customers, loans, payments] = await Promise.all([
    readPages(after => {
      const query = supabase.from('customers').select(customerColumns)
        .eq('workspace_id', workspace).is('archived_at', null).order('id').limit(pageSize);
      return after ? query.gt('id', after) : query;
    }),
    readPages(after => {
      const query = supabase.from('loans')
        .select('id,customer_id,created_by,direction,principal::text,start_date,due_date,notes,visibility,loan_terms!inner(rate::text,period,method)')
        .eq('workspace_id', workspace).neq('status', 'cancelled').eq('loan_terms.version', 1).order('id').limit(pageSize);
      return after ? query.gt('id', after) : query;
    }),
    readPages(after => {
      const query = supabase.from('transactions')
        .select('id,created_by,loan_id,kind,effective_on,created_at,method,visibility,payment_allocations!inner(component,amount::text)')
        .eq('workspace_id', workspace).in('kind', ['repayment_received', 'repayment_paid']).is('voided_at', null).order('id').limit(pageSize);
      return after ? query.gt('id', after) : query;
    }),
  ]);

  return {
    customers: customers.map(toCustomer),
    loans: loans.flatMap(({ created_by, principal, loan_terms, ...loan }): Loan[] => {
      const [terms] = loan_terms;
      return terms ? [{ ...loan, ...terms, owner_id: created_by, amount: principal }] : [];
    }),
    payments: payments.flatMap((payment): Payment[] => {
      const suffix = payment.kind === 'repayment_received' ? 'received' : 'paid';
      return payment.payment_allocations.flatMap(({ component, amount }) =>
        component === 'principal' || component === 'interest' ? [{
          id: payment.payment_allocations.length === 1 ? payment.id : payment.id + ':' + component,
          owner_id: payment.created_by, loan_id: payment.loan_id, kind: `${component}_${suffix}`,
          amount, paid_on: payment.effective_on, created_at: payment.created_at,
          method: payment.method ? methodLabels[payment.method] : 'Other', visibility: payment.visibility,
        }] : []);
    }),
  };
}
