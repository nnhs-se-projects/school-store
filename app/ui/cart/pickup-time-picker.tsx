'use client';

import { useState } from 'react';
import { PickupDay } from '@/app/lib/definitions';

// Choose a day, then one of its 30-minute slots. The chosen slot's start time
// is sent as the form field `name`. Checkout and "My orders" both use it.
export default function PickupTimePicker({
  days,
  name,
  idPrefix,
  defaultSlot,
  errors,
}: {
  days: PickupDay[];
  name: string;
  idPrefix: string;
  defaultSlot?: string;
  errors?: string[];
}) {
  const initialDay = days.find((day) => day.slots.some((slot) => slot.start === defaultSlot));
  const [ymd, setYmd] = useState(initialDay?.ymd ?? '');
  const [slot, setSlot] = useState(initialDay ? (defaultSlot ?? '') : '');
  const day = days.find((d) => d.ymd === ymd);
  const errorId = `${idPrefix}-error`;

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-medium">Pickup time</legend>
      <div className="flex flex-wrap gap-3">
        <div>
          <label htmlFor={`${idPrefix}-day`} className="sr-only">
            Day
          </label>
          <select
            id={`${idPrefix}-day`}
            value={ymd}
            onChange={(event) => {
              setYmd(event.target.value);
              setSlot('');
            }}
            aria-describedby={errorId}
            className="rounded-md border border-gray-300 py-2 pl-3 text-sm"
          >
            <option value="" disabled>
              Choose a day
            </option>
            {days.map((d) => (
              <option key={d.ymd} value={d.ymd}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-slot`} className="sr-only">
            Time
          </label>
          <select
            id={`${idPrefix}-slot`}
            name={name}
            value={slot}
            onChange={(event) => setSlot(event.target.value)}
            disabled={!day}
            required
            aria-describedby={errorId}
            className="rounded-md border border-gray-300 py-2 pl-3 text-sm disabled:bg-gray-100"
          >
            <option value="" disabled>
              Choose a time
            </option>
            {day?.slots.map((s) => (
              <option key={s.start} value={s.start}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div id={errorId} aria-live="polite" aria-atomic="true">
        {errors?.map((error) => (
          <p className="text-sm text-red-500" key={error}>
            {error}
          </p>
        ))}
      </div>
    </fieldset>
  );
}
