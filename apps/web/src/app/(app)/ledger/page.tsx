import { redirect } from 'next/navigation';

export default function LedgerRedirectPage(): never {
  redirect('/profiles');
}
