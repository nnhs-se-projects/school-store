'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getStaffCollection, StaffDocument, withTransaction } from '@/app/lib/db';
import { requireRole } from '@/app/lib/session';

export type PermissionsState = {
  errors?: {
    volunteers?: string[];
    admins?: string[];
  };
  message?: string | null;
  saved?: boolean;
};

const Email = z.string().email();

// "a@x.org, B@x.org\nc@x.org" -> ['a@x.org', 'b@x.org', 'c@x.org']: split on
// commas, semicolons, spaces or new lines; lowercase; remove duplicates.
function parseEmails(text: string): string[] {
  return [...new Set(text.split(/[\s,;]+/).map((email) => email.trim().toLowerCase()).filter(Boolean))];
}

export async function savePermissions(prevState: PermissionsState, formData: FormData): Promise<PermissionsState> {
  // 1. Authorize
  const user = await requireRole('admin');

  // 2. Validate
  const volunteers = parseEmails(String(formData.get('volunteers') ?? ''));
  const admins = parseEmails(String(formData.get('admins') ?? ''));
  const errors: PermissionsState['errors'] = {};
  const badVolunteers = volunteers.filter((email) => !Email.safeParse(email).success);
  const badAdmins = admins.filter((email) => !Email.safeParse(email).success);
  if (badVolunteers.length > 0) errors.volunteers = [`Not email addresses: ${badVolunteers.join(', ')}`];
  if (badAdmins.length > 0) errors.admins = [`Not email addresses: ${badAdmins.join(', ')}`];
  if (admins.length === 0) {
    errors.admins = ['There must be at least one admin.'];
  } else if (!admins.includes(user.email)) {
    // Removing yourself by accident would lock you out; another admin can do it.
    errors.admins = [`Keep your own email (${user.email}) in the list. Another admin can remove you.`];
  }
  if (errors.volunteers || errors.admins) {
    return { errors, message: 'Nothing was saved. Please fix the highlighted lists.' };
  }

  // 3. Write: replace the whole staff list in one transaction, so there is
  // never a moment with no admins. Someone on both lists is an admin.
  const staff: StaffDocument[] = [
    ...admins.map((email) => ({ _id: email, role: 'admin' as const })),
    ...volunteers.filter((email) => !admins.includes(email)).map((email) => ({ _id: email, role: 'volunteer' as const })),
  ];
  try {
    const collection = await getStaffCollection();
    await withTransaction(async (session) => {
      await collection.deleteMany({}, { session });
      await collection.insertMany(staff, { session });
    });
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to save the permissions.' };
  }

  // 4. Refresh (navigation links depend on roles)
  revalidatePath('/', 'layout');
  const volunteerCount = staff.length - admins.length;
  return {
    saved: true,
    message: `Saved ${admins.length} admin${admins.length === 1 ? '' : 's'} and ${volunteerCount} volunteer${volunteerCount === 1 ? '' : 's'}.`,
  };
}
