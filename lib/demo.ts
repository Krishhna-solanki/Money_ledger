import type { Customer, Loan, Payment } from './finance';

export const owner = 'local-preview';
export type Data = { customers: Customer[]; loans: Loan[]; payments: Payment[] };
export const emptyLedger: Data = { customers: [], loans: [], payments: [] };

const sampleCustomers = new Set(['example-customer-0', 'example-customer-1', 'example-customer-2']);
const sampleLoans = new Set(['example-loan-1', 'example-loan-2', 'example-loan-3', 'example-loan-4']);
const samplePayments = new Set(Array.from({ length: 7 }, (_, index) => 'example-payment-' + index));

export function removeSampleRecords(data: Data): Data {
  const payments = data.payments.filter(payment => !samplePayments.has(payment.id));
  // Retain parent records needed by payments and loans the user entered.
  const paidLoanIds = new Set(payments.map(payment => payment.loan_id));
  const loans = data.loans.filter(loan => !sampleLoans.has(loan.id) || paidLoanIds.has(loan.id));
  const loanCustomerIds = new Set(loans.map(loan => loan.customer_id));
  const customers = data.customers.filter(customer => !sampleCustomers.has(customer.id) || loanCustomerIds.has(customer.id));
  return { customers, loans, payments };
}
