import { useState, useRef } from 'react';
import { UploadCloud, Trash2, Loader2, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { sanitizeUrl } from '@/src/lib/validation';

interface MediaUploaderProps {
  currentUrl?: string | null;
  folder: 'branding' | 'hero' | 'about' | 'committee' | 'leaders' | 'gallery' | 'events';
  label: string;
  adminSessionToken?: string | null;
  onUploaded: (url: string) => void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

/**
 * Optimizes large images in the browser to WebP (max 1600px wide) before upload
 * so pages remain fast while preserving PNG/WebP transparency when needed.
 */
async function optimizeImageForWeb(file: File): Promise<File> {
  if (file.size <= 350 * 1024) return file;

  return new Promise((resolve) => {
    const img = new window.Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        0.86
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export function MediaUploader({
  currentUrl,
  folder,
  label,
  adminSessionToken,
  onUploaded,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [optimizeWebp, setOptimizeWebp] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setSuccess(false);
    const file = e.target.files?.[0];
    if (!file) return;

    const hasValidType = ALLOWED_TYPES.includes(file.type);
    const hasValidExt = /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!hasValidType && !(file.type === '' && hasValidExt)) {
      setError('Invalid format. Only JPG, PNG, and WebP images are supported.');
      return;
    }

    if (file.size === 0) {
      setError('Selected image file is empty (0 bytes).');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError('File size exceeds the 5 MB limit.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPendingFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!pendingFile) return;
    setUploading(true);
    setError(null);

    try {
      const token = adminSessionToken || null;
      if (!token) throw new Error('You must unlock the Admin Portal to upload images.');

      const fileToSend = optimizeWebp ? await optimizeImageForWeb(pendingFile) : pendingFile;
      const formData = new FormData();
      formData.append('folder', folder);
      formData.append('file', fileToSend);

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !body.url) {
        throw new Error(body.error || `Image upload failed (HTTP ${res.status}).`);
      }

      onUploaded(body.url);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPendingFile(null);
      setPreviewUrl(null);
      setSuccess(true);
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPendingFile(null);
    setPreviewUrl(null);
    setSuccess(false);
    onUploaded('');
  };

  const displayImage = previewUrl || sanitizeUrl(currentUrl);

  return (
    <div className="rounded-xl border border-white/10 bg-[#071124]/70 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#BDBDBD]">{label}</span>
        {displayImage && (
          <button
            type="button"
            onClick={handleRemove}
            className="inline-flex items-center gap-1 text-xs font-medium text-red-400 hover:text-red-300 transition whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#303030]/40 flex items-center justify-center">
          {displayImage ? (
            <img
              src={displayImage}
              alt={label}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="h-6 w-6 text-[#BDBDBD]/40" />
          )}
        </div>

        <div className="flex-1 w-full space-y-2.5">
          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            onChange={handleSelect}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#303030]/50 px-3.5 py-2 text-xs font-medium text-white hover:border-[#51C4E5] transition whitespace-nowrap shrink-0"
            >
              <UploadCloud className="h-4 w-4 text-[#51C4E5]" />
              {currentUrl ? 'Replace Image' : 'Choose Image (JPG, PNG, WebP)'}
            </button>

            {pendingFile && (
              <button
                type="button"
                disabled={uploading}
                onClick={handleUpload}
                className="inline-flex items-center gap-2 rounded-lg bg-saath-gradient px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 transition whitespace-nowrap shrink-0"
              >
                {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {uploading ? 'Uploading...' : 'Upload Image'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-[11px] text-[#BDBDBD] cursor-pointer">
              <input
                type="checkbox"
                checked={optimizeWebp}
                onChange={(e) => setOptimizeWebp(e.target.checked)}
                className="accent-[#51C4E5]"
              />
              Auto-optimize to WebP for fast page loading
            </label>
            <span className="text-[11px] text-[#51C4E5]/80">Stored on Cloudinary CDN</span>
          </div>

          {pendingFile && (
            <p className="text-[11px] text-[#51C4E5]">
              Ready to upload: {pendingFile.name} ({Math.round(pendingFile.size / 1024)} KB)
            </p>
          )}
          {success && (
            <p className="flex items-center gap-1 text-[11px] text-[#51C4E5]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Uploaded to Cloudinary. Save changes to persist.
            </p>
          )}
          {error && <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>}
        </div>
      </div>
    </div>
  );
}
