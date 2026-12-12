import { shiftDay, today, type Customer, type Loan, type Payment } from './finance';

export const owner = 'local-preview';
export type Data = { customers: Customer[]; loans: Loan[]; payments: Payment[] };
export function demoData(): Data {
  const date = today();
  const customers: Customer[] = ['Raj Sharma','Meera Patel','Amit Jain'].map((name, i) => ({
    id: 'example-customer-' + i, name, mobile: '0000000000', address: '', notes: 'Sample customer',
    owner_id: owner, visibility: i === 2 ? 'private' : 'shared',
  }));
  const base = { owner_id: owner, rate: '2', period: 'monthly', method: 'simple', notes: '', visibility: 'shared' } as const;
  const loans: Loan[] = [
    { ...base, id: 'example-loan-1', customer_id: customers[0].id, direction: 'given', amount: '75000', start_date: shiftDay(date, -125), due_date: date },
    { ...base, id: 'example-loan-2', customer_id: customers[1].id, direction: 'taken', amount: '50000', rate: '1.5', start_date: shiftDay(date, -115), due_date: shiftDay(date, 8) },
    { ...base, id: 'example-loan-3', customer_id: customers[2].id, direction: 'given', amount: '25000', rate: '1.25', start_date: shiftDay(date, -45), due_date: shiftDay(date, -1), visibility: 'private' },
    { ...base, id: 'example-loan-4', customer_id: customers[1].id, direction: 'given', amount: '15000', start_date: shiftDay(date, -25), due_date: shiftDay(date, 1) },
  ];
  const payments: Payment[] = [
    [0, 'interest_received', '1300', -85], [1, 'interest_paid', '700', -70],
    [0, 'interest_received', '1600', -52], [1, 'interest_paid', '750', -41],
    [0, 'interest_received', '1500', -22], [1, 'interest_paid', '650', -10],
    [0, 'principal_received', '5000', 0],
  ].map(([index, kind, amount, offset], i) => {
    const paid_on = shiftDay(date, Number(offset));
    return { id: 'example-payment-' + i, loan_id: loans[Number(index)].id, kind: kind as Payment['kind'], amount: String(amount), paid_on,
      created_at: paid_on + 'T09:00:00.000Z', owner_id: owner, visibility: 'shared', method: 'UPI' };
  });
  return { customers, loans, payments };
}
