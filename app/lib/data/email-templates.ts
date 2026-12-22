// Reads for the email templates admins can edit.
import { getEmailTemplatesCollection } from '@/app/lib/db';
import { EmailTemplateId } from '@/app/lib/definitions';

// A template's text, or null if it hasn't been saved (email.ts then uses its default).
export async function fetchEmailTemplateBody(id: EmailTemplateId): Promise<string | null> {
  try {
    const collection = await getEmailTemplatesCollection();
    const doc = await collection.findOne({ _id: id });
    return doc?.body ?? null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the email template.');
  }
}
