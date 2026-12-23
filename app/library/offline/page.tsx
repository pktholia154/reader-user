import { redirect } from 'next/navigation';

export default function LegacyOfflineRedirect() {
  redirect('/offline');
}
