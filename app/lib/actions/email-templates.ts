'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getEmailTemplatesCollection } from '@/app/lib/db';
import { EMAIL_TEMPLATE_IDS, EmailTemplateId } from '@/app/lib/definitions';
import { requireRole } from '@/app/lib/session';

export type EmailTemplatesState = {
  errors?: Partial<Record<EmailTemplateId, string[]>>;
  message?: string | null;
  saved?: boolean;
};

const Body = z
  .string({ invalid_type_error: 'This email can’t be empty.' })
  .trim()
  .min(1, 'This email can’t be empty.')
  .max(5000, 'Keep this email under 5000 characters.');

export async function saveEmailTemplates(prevState: EmailTemplatesState, formData: FormData): Promise<EmailTemplatesState> {
  // 1. Authorize
  await requireRole('admin');

  // 2. Validate each of the four templates.
  const errors: EmailTemplatesState['errors'] = {};
  const bodies: Partial<Record<EmailTemplateId, string>> = {};
  for (const id of EMAIL_TEMPLATE_IDS) {
    const body = Body.safeParse(formData.get(id));
    if (body.success) bodies[id] = body.data;
    else errors[id] = body.error.flatten().formErrors;
  }
  if (Object.keys(errors).length > 0) {
    return { errors, message: 'Nothing was saved. Please fix the highlighted emails.' };
  }

  // 3. Write
  try {
    const collection = await getEmailTemplatesCollection();
    const now = new Date();
    await collection.bulkWrite(
      EMAIL_TEMPLATE_IDS.map((id) => ({
        updateOne: { filter: { _id: id }, update: { $set: { body: bodies[id]!, updatedAt: now } }, upsert: true },
      })),
    );
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to save the email templates.' };
  }

  // 4. Refresh
  revalidatePath('/dashboard/emails');
  return { saved: true, message: 'Saved. New emails will use this text.' };
}
