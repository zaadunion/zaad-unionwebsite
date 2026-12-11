import { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  Trash2,
  Loader2,
  CheckCircle2,
  Image as ImageIcon,
  Link2,
  Check,
  X,
} from 'lucide-react';
import { sanitizeUrl } from '@/src/lib/validation';
import {
  UploadFolder,
  uploadUnionImage,
  validateImageFile,
} from '@/src/lib/unionStore';

interface MediaUploaderProps {
  currentUrl?: string | null;
  folder: UploadFolder;
  label: string;
  adminSessionToken?: string | null;
  autoUpload?: boolean;
  onUploaded: (url: string) => void;
}

export function MediaUploader({
  currentUrl,
  folder,
  label,
  adminSessionToken,
  autoUpload = false,
  onUploaded,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [optimizeWebp, setOptimizeWebp] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [editingUrl, setEditingUrl] = useState(false);
  const [urlDraft, setUrlDraft] = useState(currentUrl || '');

  useEffect(() => {
    if (!editingUrl) {
      setUrlDraft(currentUrl || '');
    }
  }, [currentUrl, editingUrl]);

  const performUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    setStatusMessage(null);

    try {
      const token = adminSessionToken || '';
      const uploadedUrl = await uploadUnionImage(file, folder, token, optimizeWebp);
      onUploaded(uploadedUrl);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPendingFile(null);
      setPreviewUrl(null);
      setEditingUrl(false);
      setStatusMessage('Uploaded to Cloudinary.');
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setStatusMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextPreview = URL.createObjectURL(file);
    setPendingFile(file);
    setPreviewUrl(nextPreview);

    if (autoUpload) {
      void performUpload(file);
    }
  };

  const handleUpload = async () => {
    if (!pendingFile) return;
    await performUpload(pendingFile);
  };

  const handleApplyUrl = () => {
    setError(null);
    setStatusMessage(null);
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      handleRemove();
      setEditingUrl(false);
      return;
    }
    const clean = sanitizeUrl(trimmed);
    if (!clean) {
      setError('Enter a valid URL starting with https://, http://, or /.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPendingFile(null);
    setPreviewUrl(null);
    if (inputRef.current) inputRef.current.value = '';
    onUploaded(clean);
    setEditingUrl(false);
    setStatusMessage('Image link updated.');
  };

  const handleRemove = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPendingFile(null);
    setPreviewUrl(null);
    setStatusMessage(null);
    setError(null);
    onUploaded('');
  };

  const displayImage = previewUrl || sanitizeUrl(currentUrl);
  const currentSanitized = sanitizeUrl(currentUrl);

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
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#071124]/75">
              <Loader2 className="h-5 w-5 animate-spin text-[#51C4E5]" />
            </div>
          )}
        </div>

        <div className="flex-1 w-full min-w-0 space-y-2.5">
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
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#303030]/50 px-3.5 py-2 text-xs font-medium text-white hover:border-[#51C4E5] disabled:opacity-50 transition whitespace-nowrap shrink-0"
            >
              <UploadCloud className="h-4 w-4 text-[#51C4E5]" />
              {uploading
                ? 'Uploading...'
                : currentUrl
                ? 'Replace Image'
                : 'Choose Image (JPG, PNG, WebP)'}
            </button>

            <button
              type="button"
              disabled={uploading}
              onClick={() => {
                setError(null);
                setStatusMessage(null);
                setUrlDraft(currentUrl || '');
                setEditingUrl((prev) => !prev);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition whitespace-nowrap shrink-0 ${
                editingUrl
                  ? 'border-[#51C4E5] bg-[#327DBB]/25 text-[#51C4E5]'
                  : 'border-white/15 bg-[#303030]/50 text-white hover:border-[#51C4E5]'
              }`}
            >
              <Link2 className="h-3.5 w-3.5 text-[#51C4E5]" />
              {editingUrl ? 'Close URL Editor' : currentUrl ? 'Edit URL' : 'Use Image URL'}
            </button>

            {pendingFile && !autoUpload && (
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

          {editingUrl && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-0.5">
              <input
                type="text"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyUrl();
                  }
                }}
                placeholder="https://... or /assets/..."
                maxLength={500}
                className="flex-1 min-w-0 rounded-lg border border-white/15 bg-[#050C1B] px-3 py-2 text-xs text-white placeholder-[#BDBDBD]/40 focus:border-[#51C4E5] focus:outline-none"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleApplyUrl}
                  className="inline-flex items-center gap-1 rounded-lg bg-saath-gradient px-3 py-2 text-xs font-semibold text-white hover:opacity-90 transition whitespace-nowrap"
                >
                  <Check className="h-3.5 w-3.5" /> Apply URL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingUrl(false);
                    setUrlDraft(currentUrl || '');
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs text-[#BDBDBD] hover:text-white transition"
                  aria-label="Cancel URL edit"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {!editingUrl && currentSanitized && (
            <p
              className="truncate text-[11px] text-[#A9B1BC]/80 font-mono-tabular"
              title={currentSanitized}
            >
              Link: {currentSanitized}
            </p>
          )}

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

          {pendingFile && !uploading && (
            <p className="text-[11px] text-[#51C4E5]">
              Ready to upload: {pendingFile.name} ({Math.round(pendingFile.size / 1024)} KB)
            </p>
          )}
          {statusMessage && (
            <p className="flex items-center gap-1 text-[11px] text-[#51C4E5]">
              <CheckCircle2 className="h-3.5 w-3.5" /> {statusMessage}
            </p>
          )}
          {error && <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>}
        </div>
      </div>
    </div>
  );
}
