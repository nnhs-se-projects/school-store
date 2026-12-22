// Reads for the email templates admins can edit.
import { getEmailTemplatesCollection } from '@/app/lib/db';
import { EMAIL_TEMPLATE_IDS, EmailTemplateId } from '@/app/lib/definitions';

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

// Every template's saved text (null for any that haven't been saved).
export async function fetchEmailTemplates(): Promise<Record<EmailTemplateId, string | null>> {
  try {
    const collection = await getEmailTemplatesCollection();
    const docs = await collection.find({}).toArray();
    return Object.fromEntries(
      EMAIL_TEMPLATE_IDS.map((id) => [id, docs.find((doc) => doc._id === id)?.body ?? null]),
    ) as Record<EmailTemplateId, string | null>;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the email templates.');
  }
}
