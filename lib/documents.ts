import type { Customer, Loan, Payment } from './finance';
import { balance, kinds, money, today } from './finance';

export function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function share(file: File) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); }
    catch (error) { if (!(error instanceof DOMException && error.name === 'AbortError')) throw error; }
  } else download(file);
}

export async function pdf(customer: Customer, loans: Loan[], payments: Payment[], receipt?: Payment) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  let y = 25;
  const line = (value: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    for (const part of doc.splitTextToSize(value.replaceAll('₹', 'INR ').replaceAll('−', '-'), 174) as string[]) {
      if (y > 274) { doc.addPage(); y = 25; }
      doc.text(part, 18, y);
      y += 7;
    }
  };
  doc.setFontSize(23);
  doc.setTextColor('#5b35cf');
  line(receipt ? 'Payment receipt' : 'Account statement', true);
  doc.setTextColor('#17162c');
  doc.setFontSize(11);
  line('Money Khata  |  ' + (receipt?.paid_on ?? today()));
  line(customer.name + '  |  ' + customer.mobile, true);
  if (receipt) line('Receipt ID: ' + receipt.id);
  for (const loan of loans) {
    y += 5;
    const sameLoan = payments.filter(p => p.loan_id === loan.id);
    const account = balance(loan, sameLoan, receipt?.paid_on ?? today());
    line((loan.direction === 'given' ? 'Money given' : 'Money taken') + '  |  ' + money(loan.amount), true);
    line('Loan date: ' + loan.start_date + '  |  Due: ' + loan.due_date);
    line('Interest: ' + loan.rate + '% ' + loan.period + ' (' + loan.method + ')');
    if (receipt) {
      line(kinds[receipt.kind] + ': ' + money(receipt.amount) + '  |  ' + receipt.method, true);
      line('Balance after payment: ' + money(account.history.get(receipt.id) ?? 0));
    } else {
      line('Remaining principal: ' + money(account.principal));
      line('Remaining interest: ' + money(account.interest));
      line('Total outstanding: ' + money(account.total), true);
      line('Payments', true);
      if (!sameLoan.length) line('No payments recorded.');
      for (const p of [...sameLoan].sort((a, b) => a.paid_on.localeCompare(b.paid_on))) {
        line(p.paid_on + '  |  ' + kinds[p.kind] + '  |  ' + money(p.amount) + '  |  ' + p.method);
      }
    }
  }
  return new File([doc.output('blob')], receipt ? 'Money-Khata-receipt-' + receipt.id.slice(0, 8) + '.pdf' : 'Money-Khata-statement.pdf', { type: 'application/pdf' });
}
