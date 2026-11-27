'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  BookCopy,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { createBookAction, deleteBookAction, updateBookAction } from '@/actions/books';
import { BookCover } from '@/components/book-cover';
import { CoverUpload } from '@/components/cover-upload';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, Textarea } from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface CatalogBookRow {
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
  totalCopies: number;
  availableCopies: number;
}

interface BooksCatalogManagerProps {
  initialBooks: CatalogBookRow[];
  storageConfigured: boolean;
}

const SUGGESTED_CATEGORIES = [
  'Buku Paket Belajar',
  'Fiksi & Sastra',
  'Novel Remaja',
  'Sains & Matematika',
  'Teknologi & Komputer',
  'Sejarah & Sosial',
  'Biografi',
  'Referensi & Kamus',
];

export function BooksCatalogManager({
  initialBooks,
  storageConfigured,
}: BooksCatalogManagerProps) {
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [shelfFilter, setShelfFilter] = useState('ALL');
  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<CatalogBookRow | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('');
  const [publishYear, setPublishYear] = useState('');
  const [isbn, setIsbn] = useState('');
  const [category, setCategory] = useState('');
  const [shelfLocation, setShelfLocation] = useState('');
  const [description, setDescription] = useState('');
  const [isTextbook, setIsTextbook] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [removeCover, setRemoveCover] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CatalogBookRow | null>(null);

  const categoryOptions = useMemo(() => {
    return Array.from(new Set(initialBooks.map((b) => b.category))).sort();
  }, [initialBooks]);

  const shelfOptions = useMemo(() => {
    return Array.from(new Set(initialBooks.map((b) => b.shelfLocation))).sort();
  }, [initialBooks]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialBooks.filter((b) => {
      if (categoryFilter !== 'ALL' && b.category !== categoryFilter) return false;
      if (shelfFilter !== 'ALL' && b.shelfLocation !== shelfFilter) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.isbn?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [initialBooks, searchQuery, categoryFilter, shelfFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedBooks = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredBooks.slice(startIndex, startIndex + pageSize);
  }, [filteredBooks, safePage, pageSize]);

  const pageNumbers = useMemo(() => {
    const pages: (number | '...')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push('...');
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push('...');
    pages.push(totalPages);
    return pages;
  }, [totalPages, safePage]);

  const openCreateModal = () => {
    setEditingBook(null);
    setTitle('');
    setAuthor('');
    setPublisher('');
    setPublishYear('');
    setIsbn('');
    setCategory('');
    setShelfLocation('');
    setDescription('');
    setIsTextbook(false);
    setCoverFile(null);
    setRemoveCover(false);
    setFormOpen(true);
  };

  const openEditModal = (book: CatalogBookRow) => {
    setEditingBook(book);
    setTitle(book.title);
    setAuthor(book.author);
    setPublisher(book.publisher ?? '');
    setPublishYear(book.publishYear ? String(book.publishYear) : '');
    setIsbn(book.isbn ?? '');
    setCategory(book.category);
    setShelfLocation(book.shelfLocation);
    setDescription(book.description ?? '');
    setIsTextbook(book.isTextbook);
    setCoverFile(null);
    setRemoveCover(false);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    if (editingBook) fd.set('id', editingBook.id);
    fd.set('title', title);
    fd.set('author', author);
    fd.set('publisher', publisher);
    fd.set('publishYear', publishYear);
    fd.set('isbn', isbn);
    fd.set('category', category);
    fd.set('shelfLocation', shelfLocation);
    fd.set('description', description);
    fd.set('isTextbook', String(isTextbook));
    fd.set('removeCover', String(removeCover));
    if (coverFile) fd.set('coverFile', coverFile);

    startTransition(async () => {
      const res = editingBook ? await updateBookAction(fd) : await createBookAction(fd);
      if (res.ok) {
        toast.success(res.message);
        setFormOpen(false);
      } else {
        toast.error(res.error ?? 'Gagal menyimpan master buku.');
      }
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteBookAction(deleteTarget.id);
      if (res.ok) {
        toast.success(res.message);
        setDeleteTarget(null);
      } else {
        toast.error(res.error ?? 'Gagal menghapus buku.');
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Manajemen Master Buku &amp; Stok
          </h1>
          <p className="text-sm text-slate-500">
            Kelola bibliografi judul, sampul buku, lokasi rak utama, dan unit eksemplar fisik.
          </p>
        </div>

        <Button onClick={openCreateModal} className="shrink-0">
          <Plus className="h-4 w-4" />
          Tambah Master Buku
        </Button>
      </div>

      {/* Toolbar Pencarian & Filter */}
      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari judul buku, penulis, atau ISBN..."
              className="pl-9"
            />
          </div>

          <Select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="ALL">Semua Kategori</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>

          <Select
            value={shelfFilter}
            onChange={(e) => {
              setShelfFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="ALL">Semua Lokasi Rak</option>
            {shelfOptions.map((shelf) => (
              <option key={shelf} value={shelf}>
                {shelf}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {/* Tabel Master Buku */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Sampul</th>
                <th className="px-4 py-3">Judul &amp; Penulis</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Rak Utama</th>
                <th className="px-4 py-3">Ketersediaan</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredBooks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                    <BookOpen className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    Belum ada master buku yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                paginatedBooks.map((book) => (
                  <tr key={book.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="h-[88px] w-[64px] overflow-hidden rounded-lg border border-slate-200 bg-slate-200 shadow-xs">
                        <BookCover coverUrl={book.coverUrl} title={book.title} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/petugas/katalog/${book.id}`}
                            className="font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                          >
                            {book.title}
                          </Link>
                          {book.isTextbook && <Badge variant="info">Buku Paket</Badge>}
                        </div>
                        <p className="text-xs text-slate-500">{book.author}</p>
                        {book.isbn && (
                          <p className="font-mono text-[11px] text-slate-400">ISBN: {book.isbn}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{book.category}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-700">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {book.shelfLocation}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={book.availableCopies > 0 ? 'success' : 'secondary'}>
                        {book.availableCopies} dari {book.totalCopies} Tersedia
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/petugas/katalog/${book.id}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800"
                        >
                          <BookCopy className="h-3.5 w-3.5" />
                          Kelola Eksemplar
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditModal(book)}
                          title="Edit Master Buku"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => setDeleteTarget(book)}
                          title="Hapus Buku"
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Menampilkan{' '}
              <span className="font-medium text-slate-900">
                {filteredBooks.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
              </span>
              –
              <span className="font-medium text-slate-900">
                {Math.min(safePage * pageSize, filteredBooks.length)}
              </span>{' '}
              dari <span className="font-medium text-slate-900">{filteredBooks.length}</span> buku
            </span>
            <label className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Baris:</span>
              <Select
                value={String(pageSize)}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                aria-label="Jumlah baris per halaman"
                className="h-8 w-20 py-1 text-xs"
              >
                {[10, 20, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Sebelumnya</span>
              </Button>

              <div className="flex items-center gap-1">
                {pageNumbers.map((page, idx) =>
                  page === '...' ? (
                    <span key={`ellipsis-${idx}`} className="px-2 text-xs text-slate-400">
                      ...
                    </span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={cn(
                        'flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors',
                        page === safePage
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      )}
                    >
                      {page}
                    </button>
                  )
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                aria-label="Halaman berikutnya"
              >
                <span className="hidden sm:inline">Berikutnya</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Modal Tambah / Edit Master Buku */}
      <Dialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editingBook ? 'Edit Master Buku' : 'Tambah Master Buku Baru'}
        description="Lengkapi informasi bibliografi dan lokasi rak utama buku."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <CoverUpload
            key={editingBook?.id ?? 'new'}
            existingCoverUrl={editingBook?.coverUrl}
            storageConfigured={storageConfigured}
            onFileChange={setCoverFile}
            onRemoveChange={setRemoveCover}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700">Judul Buku *</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Contoh: Laskar Pelangi"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">Penulis *</label>
              <Input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                required
                placeholder="Contoh: Andrea Hirata"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">Kategori *</label>
              <Input
                list="book-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
                placeholder="Pilih atau ketik kategori..."
              />
              <datalist id="book-categories">
                {SUGGESTED_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">Penerbit</label>
              <Input
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="Contoh: Bentang Pustaka"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">Tahun Terbit</label>
                <Input
                  type="number"
                  min={1900}
                  max={2100}
                  value={publishYear}
                  onChange={(e) => setPublishYear(e.target.value)}
                  placeholder="2024"
                  className="font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">ISBN</label>
                <Input
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="978-..."
                  className="font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700">
                Lokasi Rak Utama *
              </label>
              <Input
                value={shelfLocation}
                onChange={(e) => setShelfLocation(e.target.value)}
                required
                placeholder="Contoh: Rak A-02 (Fiksi)"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTextbook}
                  onChange={(e) => setIsTextbook(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span className="text-xs leading-relaxed text-slate-700">
                  <strong className="block text-slate-900">
                    Tandai sebagai Buku Paket Belajar
                  </strong>
                  Siswa yang masih memiliki denda tertunggak atau pinjaman terlambat tetap
                  diperbolehkan meminjam/booking buku ini.
                </span>
              </label>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700">Sinopsis / Deskripsi</label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ringkasan singkat isi buku untuk ditampilkan di katalog siswa..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Menyimpan...' : editingBook ? 'Simpan Perubahan' : 'Simpan Master Buku'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Dialog Konfirmasi Hapus */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Master Buku"
        description="Tindakan ini akan menghapus master buku beserta eksemplar yang belum pernah dipinjam."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700">
            Apakah Anda yakin ingin menghapus buku{' '}
            <strong className="text-slate-900">{deleteTarget?.title}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="destructive" disabled={isPending} onClick={handleConfirmDelete}>
              {isPending ? 'Menghapus...' : 'Ya, Hapus'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

