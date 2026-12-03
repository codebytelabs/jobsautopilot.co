import { redirect } from 'next/navigation';

export default function QueueRedirectPage(): never {
  redirect('/jobs');
}
