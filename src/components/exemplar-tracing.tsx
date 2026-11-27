'use client';

import { useState, useTransition } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Clock,
  MapPin,
  SearchCheck,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { traceExemplarAction, type ExemplarTraceResult } from '@/actions/circulation';
import { playErrorBeep, playSuccessBeep } from '@/lib/audio-feedback';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { BarcodeInput } from '@/components/barcode-input';
import { BookCover } from '@/components/book-cover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface ExemplarTracingProps {
  initialCode?: string;
  initialResult?: ExemplarTraceResult | null;
  initialError?: string | null;
}

export function ExemplarTracing({
  initialCode = '',
  initialResult = null,
  initialError = null,
}: ExemplarTracingProps) {
  const [isPending, startTransition] = useTransition();
  const [codeInput, setCodeInput] = useState(initialCode);
  const [result, setResult] = useState<ExemplarTraceResult | null>(initialResult);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);

  const handleTrace = (value: string) => {
    const trimmed = value.trim().toUpperCase();
    if (!trimmed) return;

    startTransition(async () => {
      const res = await traceExemplarAction(trimmed);
      if (!res.ok || !res.data) {
        playErrorBeep();
        setResult(null);
        setErrorMsg(res.error ?? 'Eksemplar tidak ditemukan.');
        toast.error(res.error ?? 'Eksemplar tidak ditemukan.');
        return;
      }

      playSuccessBeep();
      setErrorMsg(null);
      setResult(res.data);
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pelacakan Buku Tertukar (Exemplar Tracing)
        </h1>
        <p className="text-sm text-slate-500">
          Lacak peminjam aktif dan 5 riwayat terakhir berdasarkan kode barcode unit (&lt; 5 detik).
        </p>
      </div>

      {/* Input Bar Utama */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Scan atau Masukkan Kode Eksemplar</CardTitle>
          <CardDescription>
            Contoh format kode: <span className="font-mono font-semibold">BKA-0001</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <BarcodeInput
              value={codeInput}
              onChange={setCodeInput}
              onScanSubmit={handleTrace}
              uppercase
              autoFocus
              placeholder="Scan barcode atau ketik BKA-0001..."
              className="flex-1"
            />
            <Button
              variant="primary"
              disabled={isPending || !codeInput.trim()}
              onClick={() => handleTrace(codeInput)}
              className="shrink-0"
            >
              <SearchCheck className="h-4 w-4" />
              {isPending ? 'Melacak...' : 'Lacak (< 5 Detik)'}
            </Button>
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {errorMsg}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Hasil Pelacakan 2 Kolom */}
      {result && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Info Unit & Peminjam Aktif */}
          <div className="space-y-4 lg:col-span-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <CardTitle className="font-mono text-lg">{result.copy.copyCode}</CardTitle>
                  <CardDescription>Waktu kueri server: {result.queryTimeMs} ms</CardDescription>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge
                    variant={
                      result.copy.status === 'AVAILABLE'
                        ? 'success'
                        : result.copy.status === 'BORROWED'
                          ? 'info'
                          : 'warning'
                    }
                  >
                    {result.copy.status}
                  </Badge>
                  <Badge variant={result.copy.condition === 'BAIK' ? 'secondary' : 'danger'}>
                    {result.copy.condition}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                <div className="flex gap-4">
                  <div className="aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
                    <BookCover coverUrl={result.book.coverUrl} title={result.book.title} />
                  </div>
                  <div className="space-y-1.5">
                    {result.book.isTextbook && <Badge variant="info">Buku Paket Belajar</Badge>}
                    <h2 className="text-lg font-bold text-slate-900">{result.book.title}</h2>
                    <p className="text-sm text-slate-600">{result.book.author}</p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-slate-700">
                        Lokasi Efektif: <strong>{result.copy.effectiveLocation}</strong>
                      </span>
                      {result.copy.isCustomLocation && (
                        <Badge variant="warning">Rak Khusus</Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sorotan Peminjam Aktif */}
                {result.activeBorrower ? (
                  <div
                    className={
                      result.activeBorrower.isOverdue
                        ? 'rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900'
                        : 'rounded-xl border border-sky-200 bg-sky-50 p-4 text-sky-900'
                    }
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                        <UserCheck className="h-4 w-4" />
                        Peminjam Aktif Saat Ini
                      </span>
                      <span className="font-mono text-xs">{result.activeBorrower.loanCode}</span>
                    </div>
                    <p className="text-base font-bold">{result.activeBorrower.studentName}</p>
                    <p className="font-mono text-xs">
                      NIM: {result.activeBorrower.studentUsername}
                      {result.activeBorrower.studentClassName
                        ? ` • ${result.activeBorrower.studentClassName}`
                        : ''}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="opacity-75">Dipinjam:</span>{' '}
                        <strong>{formatDate(result.activeBorrower.borrowedAt)}</strong>
                      </div>
                      <div>
                        <span className="opacity-75">Jatuh Tempo:</span>{' '}
                        <strong>
                          {result.activeBorrower.dueDate
                            ? formatDate(result.activeBorrower.dueDate)
                            : 'Pinjaman Paket'}
                        </strong>
                      </div>
                    </div>
                    {result.activeBorrower.isOverdue && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Terlambat {result.activeBorrower.overdueDays} hari (Estimasi denda:{' '}
                        {formatCurrency(result.activeBorrower.estimatedFine)})
                      </p>
                    )}
                  </div>
                ) : result.activeReservation ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                    <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                      <Bookmark className="h-4 w-4" />
                      Sedang Di-Booking Siswa
                    </div>
                    <p className="text-base font-bold">{result.activeReservation.studentName}</p>
                    <p className="font-mono text-xs">
                      NIM: {result.activeReservation.studentUsername} • Batas Ambil:{' '}
                      {formatDateTime(result.activeReservation.expiresAt)}
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    <span>Eksemplar ini sedang tersedia di rak dan tidak dalam peminjaman aktif.</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Kolom Kanan: Timeline 5 Riwayat Peminjam Terakhir */}
          <div className="lg:col-span-6">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>5 Riwayat Peminjam Terakhir</CardTitle>
                <CardDescription>
                  Urutan kronologis peminjaman terbaru untuk unit {result.copy.copyCode}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {result.history.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    Unit ini belum memiliki riwayat peminjaman.
                  </p>
                ) : (
                  <ol className="relative space-y-5 border-l-2 border-slate-200 pl-5">
                    {result.history.map((item, idx) => {
                      const isActive = item.returnedAt === null;
                      return (
                        <li key={item.loanItemId} className="relative">
                          <span
                            className={`absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white ${
                              isActive ? 'bg-sky-600' : 'bg-slate-400'
                            }`}
                          />
                          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-slate-900">
                                {idx + 1}. {item.studentName}
                              </p>
                              <Badge variant={isActive ? 'info' : 'secondary'}>
                                {isActive ? 'Belum Kembali' : 'Sudah Kembali'}
                              </Badge>
                            </div>
                            <p className="mt-0.5 font-mono text-xs text-slate-500">
                              NIM: {item.studentUsername}
                              {item.studentClassName ? ` • ${item.studentClassName}` : ''} •{' '}
                              {item.loanCode}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-slate-400" />
                                Pinjam: {formatDateTime(item.borrowedAt)}
                              </span>
                              <span>
                                Kembali:{' '}
                                {item.returnedAt ? formatDateTime(item.returnedAt) : '—'}
                              </span>
                            </div>
                            {item.fineAmount > 0 && (
                              <p className="mt-1.5 font-mono text-xs font-medium text-rose-700">
                                Denda: {formatCurrency(item.fineAmount)} (
                                {item.isFinePaid ? 'Lunas' : 'Belum Lunas'})
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

