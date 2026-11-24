import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getHomePathByRole } from '@/auth.config';

export default async function HomePage() {
  const session = await auth();
  if (session?.user) {
    redirect(getHomePathByRole(session.user.role));
  }
  redirect('/login');
}
