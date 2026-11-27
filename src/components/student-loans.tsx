'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Clock,
  History,
} from 'lucide-react';
import { toast } from 'sonner';
import { extendOwnLoanAction } from '@/actions/portal';
import { BookCover } from '@/components/book-cover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn, formatCurrency, formatDate } from '@/lib/utils';

export interface StudentActiveLoanRow {
  id: string;
  loanCode: string;
  copyCode: string;
  bookId: string;
  bookTitle: string;
  author: string;
  coverUrl: string | null;
  isTextbook: boolean;
  borrowedAt: string;
  dueDate: string | null;
  extendedCount: number;
  isOverdue: boolean;
  overdueDays: number;
  daysRemaining: number;
  estimatedFine: number;
  hasOtherBooking: boolean;
}

export interface StudentLoanHistoryRow {
  id: string;
  loanCode: string;
  copyCode: string;
  bookTitle: string;
  borrowedAt: string;
  returnedAt: string;
  fineAmount: number;
  isFinePaid: boolean;
}

interface StudentLoansProps {
  activeLoans: StudentActiveLoanRow[];
  historyLoans: StudentLoanHistoryRow[];
  extensionDays: number;
}

export function StudentLoans({
  activeLoans,
  historyLoans,
  extensionDays,
}: StudentLoansProps) {
  const [tab, setTab] = useState<'active' | 'history'>('active');
  const [isPending, startTransition] = useTransition();

  const handleExtend = (loanItemId: string) => {
    startTransition(async () => {
      const res = await extendOwnLoanAction(loanItemId);
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(res.error ?? 'Gagal memperpanjang pinjaman.');
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Pinjaman Saya</h1>
          <p className="text-sm text-slate-500">
            Pantau status pinjaman buku Anda, estimasi denda, dan perpanjangan buku reguler (+
            {extensionDays} hari).
          </p>
        </div>

        <div className="flex gap-1.5 self-start rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
              tab === 'active'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Sedang Dipinjam ({activeLoans.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
              tab === 'history'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            <History className="h-3.5 w-3.5" />
            Riwayat ({historyLoans.length})
          </button>
        </div>
      </div>

      {tab === 'active' && (
        <div className="space-y-4">
          {activeLoans.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-slate-500">
                <BookOpen className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                Anda tidak memiliki buku yang sedang dipinjam saat ini.{' '}
                <Link href="/siswa/katalog" className="font-semibold text-blue-700 hover:underline">
                  Jelajahi Katalog
                </Link>
              </CardContent>
            </Card>
          ) : (
            activeLoans.map((loan) => {
              const isTextbookLoan = loan.isTextbook || !loan.dueDate;
              const canExtend =
                !isTextbookLoan &&
                loan.extendedCount === 0 &&
                !loan.isOverdue &&
                !loan.hasOtherBooking;

              let statusBadge;
              if (isTextbookLoan) {
                statusBadge = <Badge variant="info">Pinjaman Paket (Tanpa Jatuh Tempo)</Badge>;
              } else if (loan.isOverdue) {
                statusBadge = <Badge variant="danger">Terlambat {loan.overdueDays} Hari</Badge>;
              } else if (loan.daysRemaining <= 2) {
                statusBadge = (
                  <Badge variant="warning">
                    {loan.daysRemaining === 0
                      ? 'Jatuh Tempo Hari Ini'
                      : `Sisa ${loan.daysRemaining} Hari`}
                  </Badge>
                );
              } else {
                statusBadge = <Badge variant="success">Sisa {loan.daysRemaining} Hari</Badge>;
              }

              return (
                <Card key={loan.id} className="overflow-hidden">
                  <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                    <Link
                      href={`/siswa/katalog/${loan.bookId}`}
                      className="aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-200"
                    >
                      <BookCover coverUrl={loan.coverUrl} title={loan.bookTitle} />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-blue-700">
                          {loan.copyCode}
                        </span>
                        {statusBadge}
                        {loan.isTextbook && <Badge variant="secondary">Bebas Denda</Badge>}
                        {!isTextbookLoan && loan.extendedCount > 0 && (
                          <Badge variant="default">Sudah Diperpanjang (+{extensionDays}h)</Badge>
                        )}
                      </div>

                      <div>
                        <Link
                          href={`/siswa/katalog/${loan.bookId}`}
                          className="text-base font-bold text-slate-900 hover:text-blue-700 hover:underline"
                        >
                          {loan.bookTitle}
                        </Link>
                        <p className="text-xs text-slate-500">{loan.author}</p>
                      </div>

                      <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          Pinjam: <strong>{formatDate(loan.borrowedAt)}</strong>
                        </span>
                        <span>
                          Jatuh Tempo:{' '}
                          <strong>
                            {loan.dueDate ? formatDate(loan.dueDate) : 'Tidak Ada (Buku Paket)'}
                          </strong>
                        </span>
                      </div>

                      {loan.isOverdue && (
                        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-900">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                          <div>
                            <p className="font-semibold">
                              Estimasi Denda Berjalan:{' '}
                              <span className="font-mono">
                                {formatCurrency(loan.estimatedFine)}
                              </span>
                            </p>
                            <p className="text-rose-700">
                              Bayar tunai di meja petugas saat mengembalikan buku.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {!isTextbookLoan && (
                      <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-end">
                        <Button
                          size="sm"
                          disabled={!canExtend || isPending}
                          onClick={() => handleExtend(loan.id)}
                        >
                          <CalendarPlus className="h-4 w-4" />
                          Perpanjang (+{extensionDays} Hari)
                        </Button>
                        {!canExtend && (
                          <span className="text-[11px] text-slate-500 sm:text-right">
                            {loan.extendedCount > 0
                              ? 'Batas perpanjangan 1x tercapai'
                              : loan.isOverdue
                                ? 'Sudah lewat jatuh tempo'
                                : 'Sedang di-booking siswa lain'}
                          </span>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === 'history' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Kode &amp; Judul Buku</th>
                  <th className="px-4 py-3">Tgl Pinjam</th>
                  <th className="px-4 py-3">Tgl Kembali</th>
                  <th className="px-4 py-3">Denda</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {historyLoans.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                      Belum ada riwayat pengembalian buku.
                    </td>
                  </tr>
                ) : (
                  historyLoans.map((h) => (
                    <tr key={h.id}>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-bold text-slate-700">
                          {h.copyCode}
                        </span>
                        <p className="font-medium text-slate-900">{h.bookTitle}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatDate(h.borrowedAt)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatDate(h.returnedAt)}
                      </td>
                      <td className="px-4 py-3">
                        {h.fineAmount === 0 ? (
                          <Badge variant="success">
                            <CheckCircle2 className="mr-1 h-3 w-3" />
                            Bebas Denda
                          </Badge>
                        ) : h.isFinePaid ? (
                          <Badge variant="secondary">
                            {formatCurrency(h.fineAmount)} (Lunas)
                          </Badge>
                        ) : (
                          <Badge variant="danger">
                            {formatCurrency(h.fineAmount)} (Belum Lunas)
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
