'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Trash2, BookOpen, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CoverUploadProps {
  existingCoverUrl?: string | null;
  storageConfigured: boolean;
  onFileChange: (file: File | null) => void;
  onRemoveChange: (remove: boolean) => void;
}

export function CoverUpload({
  existingCoverUrl,
  storageConfigured,
  onFileChange,
  onRemoveChange,
}: CoverUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(existingCoverUrl ?? null);
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSelectedFile = (file: File | null) => {
    setErrorMsg(null);
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Format harus JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Ukuran gambar maksimal 2 MB.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    onFileChange(file);
    onRemoveChange(false);
  };

  const handleClear = () => {
    setPreviewUrl(null);
    setErrorMsg(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    onFileChange(null);
    onRemoveChange(true);
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">
        Foto Sampul Buku <span className="text-xs font-normal text-slate-400">(Opsional, rasio 3:4)</span>
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {/* Preview rasio 3:4 */}
        <div className="relative aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Preview sampul buku"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 p-2 text-center text-slate-400">
              <BookOpen className="h-6 w-6" />
              <span className="text-[10px] font-medium">Placeholder Abu-abu</span>
            </div>
          )}
        </div>

        <div className="flex-1 space-y-2">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0] ?? null;
              handleSelectedFile(file);
            }}
            onClick={() => inputRef.current?.click()}
            className={cn(
              'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors',
              dragActive
                ? 'border-blue-600 bg-blue-50'
                : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100/70'
            )}
          >
            <ImagePlus className="mb-1.5 h-5 w-5 text-slate-400" />
            <p className="text-xs font-medium text-slate-700">
              Klik atau seret gambar ke sini
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">JPG, PNG, atau WebP • Maks 2 MB</p>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleSelectedFile(e.target.files?.[0] ?? null)}
            />
          </div>

          {previewUrl && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:underline cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus sampul (pakai placeholder)
            </button>
          )}

          {!storageConfigured && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-800">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Bucket Supabase Storage <span className="font-mono">book-covers</span> belum
                dikonfigurasi di <span className="font-mono">.env</span>. Sampul otomatis memakai
                placeholder abu-abu sampai Storage aktif.
              </span>
            </div>
          )}

          {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}
        </div>
      </div>
    </div>
  );
}

