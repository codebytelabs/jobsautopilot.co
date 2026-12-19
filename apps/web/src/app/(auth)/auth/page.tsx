import { redirect } from 'next/navigation';

export default function AuthRedirectPage(): never {
  redirect('/login');
}
