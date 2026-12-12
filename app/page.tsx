import { redirect } from 'next/navigation';
import MoneyKhata from './money-khata';

export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  const { code } = await searchParams;
  if (typeof code === 'string' && code) redirect('/auth/confirm?' + new URLSearchParams({ code }));
  return <MoneyKhata />;
}
