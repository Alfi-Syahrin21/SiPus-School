import { createClient } from '@supabase/supabase-js';

export const BOOK_COVERS_BUCKET = 'book-covers';
const MAX_COVER_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return null;
  }
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

export function validateCoverFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return 'Format gambar harus JPG, PNG, atau WebP.';
  }
  if (file.size > MAX_COVER_BYTES) {
    return 'Ukuran foto sampul maksimal 2 MB.';
  }
  return null;
}

export async function uploadBookCover(
  file: File
): Promise<{ url: string | null; error?: string }> {
  const validationError = validateCoverFile(file);
  if (validationError) {
    return { url: null, error: validationError };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      url: null,
      error:
        'Supabase Storage belum dikonfigurasi (.env). Buku tetap disimpan dengan placeholder abu-abu.',
    };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const filePath = `covers/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from(BOOK_COVERS_BUCKET)
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return { url: null, error: `Gagal mengunggah sampul: ${uploadError.message}` };
  }

  const { data } = supabase.storage.from(BOOK_COVERS_BUCKET).getPublicUrl(filePath);
  return { url: data.publicUrl };
}

export async function deleteBookCoverByUrl(coverUrl: string | null | undefined): Promise<void> {
  if (!coverUrl) return;
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  const marker = `/object/public/${BOOK_COVERS_BUCKET}/`;
  const idx = coverUrl.indexOf(marker);
  if (idx === -1) return;

  const path = coverUrl.slice(idx + marker.length);
  if (!path) return;

  await supabase.storage.from(BOOK_COVERS_BUCKET).remove([path]);
}

