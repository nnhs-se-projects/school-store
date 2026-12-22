'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/app/ui/button';
import { PermissionsState, savePermissions } from '@/app/lib/actions/permissions';

export default function PermissionsForm({ volunteers, admins }: { volunteers: string[]; admins: string[] }) {
  const initialState: PermissionsState = { message: null, errors: {} };
  const [state, formAction, isPending] = useActionState(savePermissions, initialState);
  const [volunteerText, setVolunteerText] = useState(volunteers.join('\n'));
  const [adminText, setAdminText] = useState(admins.join('\n'));

  return (
    <form action={formAction}>
      <div className="grid gap-6 rounded-md bg-gray-50 p-4 md:grid-cols-2 md:p-6">
        <div>
          <label htmlFor="volunteers" className="mb-1 block text-sm font-medium">Volunteers</label>
          <p className="mb-2 text-xs text-gray-600">Orders, check-off, inventory and exports.</p>
          <textarea id="volunteers" name="volunteers" rows={12} value={volunteerText}
            onChange={(e) => setVolunteerText(e.target.value)} aria-describedby="volunteers-error"
            className="block w-full rounded-md border border-gray-200 p-2 font-mono text-sm" />
          <div id="volunteers-error" aria-live="polite" aria-atomic="true">
            {state.errors?.volunteers?.map((error) => (
              <p className="mt-2 text-sm text-red-500" key={error}>{error}</p>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="admins" className="mb-1 block text-sm font-medium">Admins</label>
          <p className="mb-2 text-xs text-gray-600">Everything volunteers can do, plus these admin pages.</p>
          <textarea id="admins" name="admins" rows={12} value={adminText}
            onChange={(e) => setAdminText(e.target.value)} aria-describedby="admins-error"
            className="block w-full rounded-md border border-gray-200 p-2 font-mono text-sm" />
          <div id="admins-error" aria-live="polite" aria-atomic="true">
            {state.errors?.admins?.map((error) => (
              <p className="mt-2 text-sm text-red-500" key={error}>{error}</p>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-gray-600">
          One email per line (or separated by commas). Changes take effect on each person&apos;s next page load.
        </p>
        <Button type="submit" disabled={isPending} aria-disabled={isPending}>{isPending ? 'Saving…' : 'Save'}</Button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        {state.message && <p className={state.saved ? 'mt-2 text-sm text-green-700' : 'mt-2 text-sm text-red-500'}>{state.message}</p>}
      </div>
    </form>
  );
}
