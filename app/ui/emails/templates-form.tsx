'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/app/ui/button';
import { EmailTemplatesState, saveEmailTemplates } from '@/app/lib/actions/email-templates';
import { EMAIL_TEMPLATE_IDS, EmailTemplateId } from '@/app/lib/definitions';

const DESCRIPTIONS: Record<EmailTemplateId, { title: string; when: string }> = {
  orderConfirmationStudent: { title: 'Order confirmation (to the student)', when: 'Sent when a student places an order.' },
  orderConfirmationStore: { title: 'New order (to the store)', when: 'Sent to the store’s email when a student places an order.' },
  orderCancellation: { title: 'Order cancelled', when: 'Sent when a volunteer cancels a pending order, or a pickup-time change cancels it.' },
  pickupReminder: { title: 'Pickup reminder', when: 'Sent the day before the pickup.' },
};

// `bodies` holds each template's text; `isDefault` says which haven't been saved yet.
export default function TemplatesForm({
  bodies,
  isDefault,
}: {
  bodies: Record<EmailTemplateId, string>;
  isDefault: Record<EmailTemplateId, boolean>;
}) {
  const initialState: EmailTemplatesState = { message: null, errors: {} };
  const [state, formAction, isPending] = useActionState(saveEmailTemplates, initialState);
  const [texts, setTexts] = useState(bodies);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className="rounded-md bg-gray-50 p-4 text-sm">
        <p className="mb-1 font-medium">These words are replaced when an email is sent:</p>
        <ul className="list-disc pl-5">
          <li><code>&lt;student name&gt;</code>: the name on the order</li>
          <li><code>&lt;full order&gt;</code>: the order number, name, email, pickup time, total, items and note</li>
          <li><code>&lt;order items&gt;</code>: just the list of items</li>
        </ul>
      </div>
      {EMAIL_TEMPLATE_IDS.map((id) => (
        <div key={id}>
          <label htmlFor={id} className="mb-1 block text-sm font-medium">
            {DESCRIPTIONS[id].title}
            {isDefault[id] && <span className="ml-2 font-normal text-gray-500">(default text, not saved yet)</span>}
          </label>
          <p className="mb-2 text-xs text-gray-600">{DESCRIPTIONS[id].when}</p>
          <textarea id={id} name={id} rows={8} value={texts[id]}
            onChange={(e) => setTexts({ ...texts, [id]: e.target.value })} aria-describedby={`${id}-error`}
            className="block w-full rounded-md border border-gray-200 p-2 font-mono text-sm" />
          <div id={`${id}-error`} aria-live="polite" aria-atomic="true">
            {state.errors?.[id]?.map((error) => (
              <p className="mt-2 text-sm text-red-500" key={error}>{error}</p>
            ))}
          </div>
        </div>
      ))}
      <div className="flex items-center justify-end gap-4">
        <div aria-live="polite" aria-atomic="true">
          {state.message && <p className={state.saved ? 'text-sm text-green-700' : 'text-sm text-red-500'}>{state.message}</p>}
        </div>
        <Button type="submit" disabled={isPending} aria-disabled={isPending}>{isPending ? 'Saving…' : 'Save'}</Button>
      </div>
    </form>
  );
}
