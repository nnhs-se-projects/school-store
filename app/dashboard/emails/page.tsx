import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import { fetchEmailTemplates } from '@/app/lib/data/email-templates';
import { DEFAULT_EMAIL_TEMPLATES } from '@/app/lib/email';
import { EMAIL_TEMPLATE_IDS, EmailTemplateId } from '@/app/lib/definitions';
import TemplatesForm from '@/app/ui/emails/templates-form';

export const metadata: Metadata = {
  title: 'Email templates',
};

export default async function Page() {
  await requireRole('admin');
  const saved = await fetchEmailTemplates();
  const bodies = {} as Record<EmailTemplateId, string>;
  const isDefault = {} as Record<EmailTemplateId, boolean>;
  for (const id of EMAIL_TEMPLATE_IDS) {
    bodies[id] = saved[id] ?? DEFAULT_EMAIL_TEMPLATES[id];
    isDefault[id] = saved[id] === null;
  }

  return (
    <main className="flex flex-col gap-6">
      <h1 className={`${lusitana.className} text-2xl`}>Email Templates</h1>
      <TemplatesForm bodies={bodies} isDefault={isDefault} />
    </main>
  );
}
