'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { CopyCondition, CopyStatus } from '@prisma/client';
import {
  ArrowLeft,
  MapPin,
  Pencil,
  Plus,
  Printer,
  SearchCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  createBookCopiesAction,
  deleteBookCopyAction,
  generateNextCopyCodeAction,
  updateBookCopyAction,
} from '@/actions/books';
import { BarcodePrintDialog, type PrintableCopyItem } from '@/components/barcode-label';
import { BookCover } from '@/components/book-cover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface CopyRow {
  id: string;
  copyCode: string;
  customLocation: string | null;
  condition: CopyCondition;
  status: CopyStatus;
}

export interface BookDetailInfo {
  id: string;
  isbn: string | null;
  title: string;
  author: string;
  publisher: string | null;
  publishYear: number | null;
  category: string;
  description: string | null;
  shelfLocation: string;
  coverUrl: string | null;
  isTextbook: boolean;
}

interface BookCopiesManagerProps {
  book: BookDetailInfo;
  copies: CopyRow[];
}

function statusBadgeVariant(status: CopyStatus) {
  switch (status) {
    case 'AVAILABLE':
      return 'success' as const;
    case 'BORROWED':
      return 'info' as const;
    case 'RESERVED':
      return 'warning' as const;
  }
}

function conditionBadgeVariant(condition: CopyCondition) {
  switch (condition) {
    case 'BAIK':
      return 'success' as const;
    case 'RUSAK_RINGAN':
      return 'warning' as const;
    case 'HILANG':
      return 'danger' as const;
  }
}

export function BookCopiesManager({ book, copies }: BookCopiesManagerProps) {
  const [isPending, startTransition] = useTransition();

  // Selection for printing barcode labels
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [printOpen, setPrintOpen] = useState(false);

  // Add copy modal
  const [addOpen, setAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<'single' | 'batch'>('single');
  const [copyCode, setCopyCode] = useState('');
  const [prefix, setPrefix] = useState('BKA');
  const [quantity, setQuantity] = useState('2');
  const [customLocation, setCustomLocation] = useState('');
  const [condition, setCondition] = useState<CopyCondition>('BAIK');

  // Edit copy modal
  const [editingCopy, setEditingCopy] = useState<CopyRow | null>(null);
  const [editCode, setEditCode] = useState('');
  const [editCustomLocation, setEditCustomLocation] = useState('');
  const [editCondition, setEditCondition] = useState<CopyCondition>('BAIK');

  const printableCopies: PrintableCopyItem[] = copies.map((c) => ({
    id: c.id,
    copyCode: c.copyCode,
    effectiveLocation: c.customLocation || book.shelfLocation,
  }));

  const handleOpenAddModal = () => {
    setAddMode('single');
    setCustomLocation('');
    setCondition('BAIK');
    setQuantity('2');
    setAddOpen(true);

    // Otomatis isi saran kode berikutnya BKA-xxxx
    startTransition(async () => {
      const res = await generateNextCopyCodeAction('BKA');
      if (res.ok && res.data) {
        setCopyCode(res.data.code);
      }
    });
  };

  const handleGenerateCode = () => {
    startTransition(async () => {
      const res = await generateNextCopyCodeAction(prefix || 'BKA');
      if (res.ok && res.data) {
        setCopyCode(res.data.code);
      }
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.set('bookId', book.id);
    fd.set('mode', addMode);
    fd.set('copyCode', copyCode);
    fd.set('prefix', prefix);
    fd.set('quantity', quantity);
    fd.set('customLocation', customLocation);
    fd.set('condition', condition);

    startTransition(async () => {
      const res = await createBookCopiesAction(fd);
      if (res.ok) {
        toast.success(res.message);
        setAddOpen(false);
      } else {
        toast.error(res.error ?? 'Gagal menambahkan unit.');
      }
    });
  };

  const openEditModal = (c: CopyRow) => {
    setEditingCopy(c);
    setEditCode(c.copyCode);
    setEditCustomLocation(c.customLocation ?? '');
    setEditCondition(c.condition);
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCopy) return;
    const fd = new FormData();
    fd.set('id', editingCopy.id);
    fd.set('copyCode', editCode);
    fd.set('customLocation', editCustomLocation);
    fd.set('condition', editCondition);

    startTransition(async () => {
      const res = await updateBookCopyAction(fd);
      if (res.ok) {
        toast.success(res.message);
        setEditingCopy(null);
      } else {
        toast.error(res.error ?? 'Gagal memperbarui unit.');
      }
    });
  };

  const handleDeleteCopy = (c: CopyRow) => {
    startTransition(async () => {
      const res = await deleteBookCopyAction(c.id);
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(res.error ?? 'Gagal menghapus unit.');
      }
    });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/petugas/katalog"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Katalog
        </Link>
      </div>

      {/* Header Ringkasan Master Buku */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-5 sm:flex-row">
          <div className="aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
            <BookCover coverUrl={book.coverUrl} title={book.title} />
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{book.category}</Badge>
              {book.isTextbook && <Badge variant="info">Buku Paket Belajar</Badge>}
            </div>

            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{book.title}</h1>
            <p className="text-sm text-slate-600">
              {book.author}
              {book.publisher ? ` • ${book.publisher}` : ''}
              {book.publishYear ? ` (${book.publishYear})` : ''}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                Rak Utama: <strong className="text-slate-900">{book.shelfLocation}</strong>
              </span>
              {book.isbn && (
                <span className="font-mono text-slate-500">ISBN: {book.isbn}</span>
              )}
            </div>

            {book.description && (
              <p className="pt-1 text-xs leading-relaxed text-slate-500">{book.description}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Manajemen Eksemplar Fisik */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-3 border-b border-slate-200 bg-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Daftar Eksemplar Fisik ({copies.length} Unit)</CardTitle>
            <p className="text-xs text-slate-500">
              Setiap unit buku fisik memiliki kode unik berformat{' '}
              <span className="font-mono font-semibold">BKA-0001</span> agar mudah di-scan atau
              diketik manual.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              disabled={copies.length === 0}
              onClick={() => setPrintOpen(true)}
            >
              <Printer className="h-4 w-4" />
              Cetak Label Barcode{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
            </Button>
            <Button onClick={handleOpenAddModal}>
              <Plus className="h-4 w-4" />
              Tambah Unit Eksemplar
            </Button>
          </div>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Pilih semua unit untuk cetak"
                    checked={copies.length > 0 && selectedIds.length === copies.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? copies.map((c) => c.id) : [])
                    }
                    className="rounded border-slate-300 text-blue-700"
                  />
                </th>
                <th className="px-4 py-3">Kode Barcode</th>
                <th className="px-4 py-3">Lokasi Efektif</th>
                <th className="px-4 py-3">Kondisi Fisik</th>
                <th className="px-4 py-3">Status Sirkulasi</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {copies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    Belum ada unit eksemplar fisik untuk judul ini. Klik &ldquo;Tambah Unit
                    Eksemplar&rdquo; untuk memulai.
                  </td>
                </tr>
              ) : (
                copies.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(c.id)}
                        onChange={() => toggleSelect(c.id)}
                        className="rounded border-slate-300 text-blue-700"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-sm font-bold text-slate-900">
                      {c.copyCode}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-slate-700">
                          {c.customLocation || book.shelfLocation}
                        </span>
                        {c.customLocation && <Badge variant="warning">Rak Khusus</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={conditionBadgeVariant(c.condition)}>{c.condition}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusBadgeVariant(c.status)}>{c.status}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/petugas/tracing?code=${encodeURIComponent(c.copyCode)}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <SearchCheck className="h-3.5 w-3.5" />
                          Lacak
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditModal(c)}
                          title="Edit Unit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          onClick={() => handleDeleteCopy(c)}
                          className="text-rose-600 hover:bg-rose-50"
                          title="Hapus Unit"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Tambah Unit Eksemplar */}
      <Dialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Tambah Unit Eksemplar Baru"
        description="Gunakan format 3 huruf-4 angka (misal BKA-0001) agar mudah diketik manual."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
            {(
              [
                { key: 'single', label: 'Tambah 1 Unit' },
                { key: 'batch', label: 'Tambah Sekaligus (Auto)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setAddMode(tab.key)}
                className={cn(
                  'rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                  addMode === tab.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {addMode === 'single' ? (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Kode Eksemplar (3 Huruf - 4 Angka) *
              </label>
              <div className="flex gap-2">
                <Input
                  value={copyCode}
                  onChange={(e) => setCopyCode(e.target.value.toUpperCase())}
                  required
                  placeholder="BKA-0001"
                  className="font-mono uppercase"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={handleGenerateCode}
                  className="shrink-0"
                >
                  <Sparkles className="h-4 w-4 text-blue-700" />
                  Generate
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">Prefix (3 Huruf)</label>
                <Input
                  value={prefix}
                  maxLength={3}
                  onChange={(e) =>
                    setPrefix(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3))
                  }
                  required
                  className="font-mono uppercase"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">Jumlah Unit</label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                  className="font-mono"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Kondisi Awal</label>
            <Select
              value={condition}
              onChange={(e) => setCondition(e.target.value as CopyCondition)}
            >
              <option value="BAIK">BAIK</option>
              <option value="RUSAK_RINGAN">RUSAK_RINGAN</option>
              <option value="HILANG">HILANG</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Lokasi Rak Khusus <span className="text-xs font-normal text-slate-400">(Opsional)</span>
            </label>
            <Input
              value={customLocation}
              onChange={(e) => setCustomLocation(e.target.value)}
              placeholder={`Kosongkan untuk pakai rak utama (${book.shelfLocation})`}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Menyimpan...' : 'Simpan Eksemplar'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Edit Unit */}
      <Dialog
        open={Boolean(editingCopy)}
        onOpenChange={(open) => !open && setEditingCopy(null)}
        title="Edit Unit Eksemplar"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleUpdateSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Kode Eksemplar *</label>
            <Input
              value={editCode}
              onChange={(e) => setEditCode(e.target.value.toUpperCase())}
              required
              className="font-mono uppercase"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Kondisi Fisik</label>
            <Select
              value={editCondition}
              onChange={(e) => setEditCondition(e.target.value as CopyCondition)}
            >
              <option value="BAIK">BAIK</option>
              <option value="RUSAK_RINGAN">RUSAK_RINGAN</option>
              <option value="HILANG">HILANG</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Lokasi Rak Khusus <span className="text-xs font-normal text-slate-400">(Opsional)</span>
            </label>
            <Input
              value={editCustomLocation}
              onChange={(e) => setEditCustomLocation(e.target.value)}
              placeholder={`Kosongkan untuk rak utama (${book.shelfLocation})`}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditingCopy(null)}>
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Dialog Cetak Label Barcode */}
      <BarcodePrintDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        bookTitle={book.title}
        copies={printableCopies}
        preselectedIds={selectedIds}
      />
    </div>
  );
}

