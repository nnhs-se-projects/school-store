import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import { fetchStaff } from '@/app/lib/data/staff';
import PermissionsForm from '@/app/ui/permissions/permissions-form';

export const metadata: Metadata = {
  title: 'Permissions',
};

export default async function Page() {
  await requireRole('admin');
  const staff = await fetchStaff();

  return (
    <main className="flex flex-col gap-6">
      <h1 className={`${lusitana.className} text-2xl`}>Permissions</h1>
      <p className="text-sm text-gray-600">
        Students and teachers with district accounts can always order. List the people who run the store here.
      </p>
      <PermissionsForm
        volunteers={staff.filter((member) => member.role === 'volunteer').map((member) => member.email)}
        admins={staff.filter((member) => member.role === 'admin').map((member) => member.email)}
      />
    </main>
  );
}
