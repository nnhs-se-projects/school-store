'use client';

import { useState } from 'react';
import { PhotoIcon } from '@heroicons/react/24/outline';

// Photos are shrunk in the browser before upload: at most this many pixels wide.
const MAX_WIDTH = 1200;

// Give up on a slow step instead of leaving "Preparing the photo…" forever.
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Timed out')), ms)),
  ]);
}

// Turn whatever the admin picked (including an iPhone HEIC photo) into a JPEG at
// most MAX_WIDTH pixels wide, as the legacy item form did.
async function toResizedJpeg(file: File): Promise<File> {
  // Read the file first: if it can't be read, this throws (heic2any would
  // just wait forever).
  let blob: Blob = new Blob([await file.arrayBuffer()], { type: file.type });
  if (/image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) {
    // heic2any only works in the browser, so load it when it's needed.
    const { default: heic2any } = await import('heic2any');
    const converted = await withTimeout(heic2any({ blob, toType: 'image/jpeg', quality: 0.9 }), 60_000);
    blob = Array.isArray(converted) ? converted[0] : converted;
  }
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff'; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const jpeg = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Could not encode the photo'))), 'image/jpeg', 0.85),
  );
  return new File([jpeg], 'photo.jpg', { type: 'image/jpeg' });
}

// The chosen photo is passed up with onChange; the form adds it when it submits.
export default function ImagePicker({
  currentUrl,
  onChange,
  errors,
}: {
  currentUrl: string | null;
  onChange: (file: File | null) => void;
  errors?: string[];
}) {
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [status, setStatus] = useState<string | null>(null);

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    if (!picked) return;
    setStatus('Preparing the photo…');
    try {
      const jpeg = await toResizedJpeg(picked);
      onChange(jpeg);
      setPreview(URL.createObjectURL(jpeg));
      setStatus(`Ready to upload (${Math.round(jpeg.size / 1024)} KB).`);
    } catch (error) {
      console.error(error);
      onChange(null);
      setStatus('That file couldn’t be read as a photo. Try a JPEG, PNG or HEIC image.');
    }
  }

  return (
    <div className="mb-4">
      <label htmlFor="image" className="mb-2 block text-sm font-medium">
        Photo
      </label>
      <div className="flex items-start gap-4">
        <div className="relative flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-white">
          {preview ? (
            // A plain <img>: the preview may be a local blob: URL, which next/image can't load.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Item photo preview" className="h-full w-full object-contain" />
          ) : (
            <PhotoIcon className="w-10 text-gray-300" />
          )}
        </div>
        <div className="text-sm">
          <input
            id="image"
            type="file"
            accept="image/*,.heic,.heif"
            onChange={handleChange}
            aria-describedby="image-status image-error"
            className="block text-sm"
          />
          <p id="image-status" className="mt-2 text-gray-600" aria-live="polite">
            {status ?? (currentUrl ? 'Choose a file to replace the photo.' : 'JPEG, PNG or iPhone HEIC.')}
          </p>
          <div id="image-error" aria-live="polite" aria-atomic="true">
            {errors?.map((error) => (
              <p className="mt-2 text-red-500" key={error}>
                {error}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
