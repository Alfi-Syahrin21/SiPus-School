'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookmarkCheck,
  CheckCircle2,
  Loader2,
  PackageCheck,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  cancelReservationByStaffAction,
  confirmBatchReturnAction,
  createLoanTransactionAction,
  lookupAllStudentReturnsAction,
  lookupCopyForBorrowAction,
  lookupLoanForReturnAction,
  lookupStudentAction,
  resolveLostBookAction,
  searchStudentsAction,
  settleUnpaidFineAction,
  swapReservationAndLookupAction,
  type BorrowCartItem,
  type LookedUpStudent,
  type ReturnConditionChoice,
  type ReturnLookupInfo,
  type SwapCandidateInfo,
} from '@/actions/circulation';
import { playErrorBeep, playSuccessBeep } from '@/lib/audio-feedback';
import { cn, formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { BarcodeInput } from '@/components/barcode-input';
import { BookCover } from '@/components/book-cover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

export interface ActiveReservationRow {
  id: string;
  studentId: string;
  studentName: string;
  studentUsername: string;
  studentClassName: string | null;
  bookTitle: string;
  copyId: string;
  copyCode: string;
  effectiveLocation: string;
  reservedAt: string;
  expiresAt: string;
}

export interface AutoExtensionRow {
  id: string;
  copyCode: string;
  bookTitle: string;
  studentName: string;
  studentUsername: string;
  dueDate: string;
}

interface PosCirculationProps {
  activeReservations: ActiveReservationRow[];
  recentExtensions: AutoExtensionRow[];
  initialStudentNim?: string;
  initialCopyCode?: string;
}

interface ReturnQueueItem extends ReturnLookupInfo {
  selectedCondition: ReturnConditionChoice;
}

type PosTab = 'borrow' | 'return' | 'queue';

export function PosCirculation({
  activeReservations,
  recentExtensions,
  initialStudentNim,
  initialCopyCode,
}: PosCirculationProps) {
  const [activeTab, setActiveTab] = useState<PosTab>('borrow');
  const [isPending, startTransition] = useTransition();

  // Tab 1: Borrow state
  const studentInputRef = useRef<HTMLInputElement>(null);
  const copyInputRef = useRef<HTMLInputElement>(null);
  const [nimInput, setNimInput] = useState(initialStudentNim ?? '');
  const [student, setStudent] = useState<LookedUpStudent | null>(null);
  const [copyInput, setCopyInput] = useState('');
  const [cart, setCart] = useState<BorrowCartItem[]>([]);
  const [swapCandidate, setSwapCandidate] = useState<SwapCandidateInfo | null>(null);

  // Student search dialog (dipakai Tab 1 Peminjaman & Tab 2 Pengembalian)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTarget, setSearchTarget] = useState<'borrow' | 'return'>('borrow');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<
    { id: string; username: string; fullName: string; className: string | null }[]
  >([]);

  // Tab 2: Batch & Single Return state
  const returnInputRef = useRef<HTMLInputElement>(null);
  const [returnCodeInput, setReturnCodeInput] = useState('');
  const [returnNimInput, setReturnNimInput] = useState('');
  const [returnStudent, setReturnStudent] = useState<LookedUpStudent | null>(null);
  const [returnStudentLoans, setReturnStudentLoans] = useState<ReturnLookupInfo[]>([]);
  const [returnQueue, setReturnQueue] = useState<ReturnQueueItem[]>([]);
  const [finePaidConfirmed, setFinePaidConfirmed] = useState(false);

  const resetBorrowFlow = useCallback(() => {
    setNimInput('');
    setStudent(null);
    setCopyInput('');
    setCart([]);
    setTimeout(() => studentInputRef.current?.focus(), 50);
  }, []);

  const handleLookupStudent = useCallback((nimValue: string, autoAddCopyCode?: string) => {
    startTransition(async () => {
      const res = await lookupStudentAction(nimValue);
      if (!res.ok || !res.data) {
        playErrorBeep();
        toast.error(res.error ?? 'Siswa tidak ditemukan.');
        return;
      }

      playSuccessBeep();
      setStudent(res.data);
      setNimInput(res.data.username);
      setCart([]);

      if (autoAddCopyCode) {
        const copyRes = await lookupCopyForBorrowAction(autoAddCopyCode, res.data.id);
        if (copyRes.ok && copyRes.data) {
          setCart([copyRes.data]);
        } else if (copyRes.error) {
          playErrorBeep();
          toast.error(copyRes.error);
        }
      }

      setTimeout(() => copyInputRef.current?.focus(), 80);
    });
  }, []);

  useEffect(() => {
    if (initialStudentNim) {
      handleLookupStudent(initialStudentNim, initialCopyCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddCopyToCart = useCallback(
    (codeValue: string) => {
      if (!student) {
        playErrorBeep();
        toast.error('Scan atau masukkan ID siswa terlebih dahulu.');
        studentInputRef.current?.focus();
        return;
      }

      const normalized = codeValue.trim().toUpperCase();
      if (!normalized) return;

      if (cart.some((item) => item.copyCode === normalized)) {
        playErrorBeep();
        toast.warning(`Unit ${normalized} sudah ada di keranjang.`);
        setCopyInput('');
        return;
      }

      startTransition(async () => {
        const res = await lookupCopyForBorrowAction(normalized, student.id);
        if (!res.ok || !res.data) {
          playErrorBeep();
          if (res.swapCandidate) {
            setSwapCandidate(res.swapCandidate);
          } else {
            toast.error(res.error ?? 'Gagal menambahkan buku.');
          }
          setCopyInput('');
          copyInputRef.current?.focus();
          return;
        }

        const newItem = res.data;
        playSuccessBeep();
        setCart((prev) => [...prev, newItem]);
        setCopyInput('');
        copyInputRef.current?.focus();
      });
    },
    [student, cart]
  );

  const handleConfirmSwap = () => {
    if (!student || !swapCandidate) return;
    startTransition(async () => {
      const res = await swapReservationAndLookupAction({
        reservationId: swapCandidate.reservationId,
        targetCopyId: swapCandidate.targetCopyId,
        replacementCopyId: swapCandidate.replacementCopyId,
        studentId: student.id,
      });

      if (!res.ok || !res.data) {
        playErrorBeep();
        toast.error(res.error ?? 'Gagal menukar unit booking.');
        setSwapCandidate(null);
        return;
      }

      const swappedItem = res.data;
      playSuccessBeep();
      toast.success(
        `Booking dipindahkan ke ${swapCandidate.replacementCopyCode}. Unit ${swapCandidate.targetCopyCode} masuk keranjang.`
      );
      setCart((prev) =>
        prev.some((c) => c.copyId === swappedItem.copyId) ? prev : [...prev, swappedItem]
      );
      setSwapCandidate(null);
      setTimeout(() => copyInputRef.current?.focus(), 60);
    });
  };

  const handleSaveLoan = useCallback(() => {
    if (!student || cart.length === 0 || isPending) return;

    startTransition(async () => {
      const res = await createLoanTransactionAction({
        studentId: student.id,
        copyIds: cart.map((c) => c.copyId),
      });

      if (!res.ok) {
        playErrorBeep();
        toast.error(res.error ?? 'Gagal menyimpan peminjaman.');
        return;
      }

      playSuccessBeep();
      toast.success(res.message);
      resetBorrowFlow();
    });
  }, [student, cart, isPending, resetBorrowFlow]);

  const handleSettleFine = (loanItemId: string) => {
    if (!student) return;
    startTransition(async () => {
      const res = await settleUnpaidFineAction(loanItemId);
      if (!res.ok) {
        playErrorBeep();
        toast.error(res.error);
        return;
      }
      playSuccessBeep();
      toast.success(res.message);
      const refreshed = await lookupStudentAction(student.username);
      if (refreshed.ok && refreshed.data) {
        setStudent(refreshed.data);
      }
    });
  };

  const handleResolveLostBook = (loanItemId: string) => {
    if (!student) return;
    startTransition(async () => {
      const res = await resolveLostBookAction(loanItemId);
      if (!res.ok) {
        playErrorBeep();
        toast.error(res.error);
        return;
      }
      playSuccessBeep();
      toast.success(res.message);
      const refreshed = await lookupStudentAction(student.username);
      if (refreshed.ok && refreshed.data) {
        setStudent(refreshed.data);
      }
    });
  };

  const handleSearchStudents = (q: string) => {
    setSearchTerm(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    startTransition(async () => {
      const res = await searchStudentsAction(q);
      if (res.ok && res.data) {
        setSearchResults(res.data);
      }
    });
  };

  const toReturnQueueItem = (info: ReturnLookupInfo): ReturnQueueItem => ({
    ...info,
    selectedCondition: info.currentCondition === 'RUSAK_RINGAN' ? 'RUSAK_RINGAN' : 'BAIK',
  });

  const handleAddCopyToReturnQueue = (codeValue: string) => {
    const normalized = codeValue.trim().toUpperCase();
    if (!normalized) return;

    if (returnQueue.some((i) => i.copyCode === normalized)) {
      playErrorBeep();
      toast.warning(`Unit ${normalized} sudah ada dalam daftar pengembalian.`);
      setReturnCodeInput('');
      return;
    }

    startTransition(async () => {
      const res = await lookupLoanForReturnAction(normalized);
      if (!res.ok || !res.data) {
        playErrorBeep();
        toast.error(res.error ?? 'Pinjaman aktif tidak ditemukan.');
        setReturnCodeInput('');
        return;
      }
      const item = toReturnQueueItem(res.data);
      playSuccessBeep();
      setReturnQueue((prev) => [...prev, item]);
      setReturnCodeInput('');
      setFinePaidConfirmed(false);
      returnInputRef.current?.focus();
    });
  };

  const handleLookupReturnStudent = (usernameVal: string) => {
    startTransition(async () => {
      const res = await lookupAllStudentReturnsAction(usernameVal);
      if (!res.ok || !res.data) {
        playErrorBeep();
        toast.error(res.error ?? 'Siswa tidak ditemukan.');
        setReturnStudent(null);
        setReturnStudentLoans([]);
        return;
      }
      playSuccessBeep();
      setReturnStudent(res.data.student);
      setReturnStudentLoans(res.data.returnItems);
      setReturnNimInput(res.data.student.username);
    });
  };

  const handleAddStudentLoanToQueue = (info: ReturnLookupInfo) => {
    if (returnQueue.some((i) => i.loanItemId === info.loanItemId)) {
      toast.info(`${info.copyCode} sudah berada di daftar pengembalian.`);
      return;
    }
    playSuccessBeep();
    setReturnQueue((prev) => [...prev, toReturnQueueItem(info)]);
    setFinePaidConfirmed(false);
  };

  const handleAddAllStudentLoansToQueue = () => {
    const newItems = returnStudentLoans
      .filter((l) => !returnQueue.some((q) => q.loanItemId === l.loanItemId))
      .map(toReturnQueueItem);

    if (newItems.length === 0) {
      toast.info('Semua buku aktif siswa ini sudah berada di daftar pengembalian.');
      return;
    }

    playSuccessBeep();
    setReturnQueue((prev) => [...prev, ...newItems]);
    setFinePaidConfirmed(false);
    toast.success(`${newItems.length} buku dimasukkan ke daftar pengembalian.`);
  };

  const totalReturnFine = useMemo(
    () => returnQueue.reduce((sum, item) => sum + item.fineAmount, 0),
    [returnQueue]
  );

  const handleConfirmBatchReturn = useCallback(
    (payFineNow: boolean) => {
      if (returnQueue.length === 0 || isPending) return;
      if (totalReturnFine > 0 && payFineNow && !finePaidConfirmed) {
        toast.error('Centang konfirmasi penerimaan denda tunai terlebih dahulu.');
        return;
      }

      startTransition(async () => {
        const res = await confirmBatchReturnAction({
          items: returnQueue.map((i) => ({
            loanItemId: i.loanItemId,
            returnCondition: i.selectedCondition,
          })),
          payFineNow,
        });

        if (!res.ok) {
          playErrorBeep();
          toast.error(res.error ?? 'Gagal memproses pengembalian.');
          return;
        }

        playSuccessBeep();
        toast.success(res.message);
        setReturnQueue([]);
        setReturnCodeInput('');
        setFinePaidConfirmed(false);

        if (returnStudent) {
          const refreshed = await lookupAllStudentReturnsAction(returnStudent.username);
          if (refreshed.ok && refreshed.data) {
            setReturnStudent(refreshed.data.student);
            setReturnStudentLoans(refreshed.data.returnItems);
          }
        }

        setTimeout(() => returnInputRef.current?.focus(), 60);
      });
    },
    [returnQueue, isPending, totalReturnFine, finePaidConfirmed, returnStudent]
  );

  // Shortcut F2 & Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab === 'borrow') {
        if (e.key === 'F2') {
          e.preventDefault();
          handleSaveLoan();
        } else if (e.key === 'Escape' && !searchOpen && !swapCandidate) {
          e.preventDefault();
          resetBorrowFlow();
        }
      } else if (activeTab === 'return') {
        if (e.key === 'F2' && returnQueue.length > 0) {
          e.preventDefault();
          if (totalReturnFine === 0 || finePaidConfirmed) {
            handleConfirmBatchReturn(totalReturnFine > 0);
          }
        } else if (e.key === 'Escape' && !searchOpen) {
          e.preventDefault();
          setReturnQueue([]);
          setFinePaidConfirmed(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    searchOpen,
    swapCandidate,
    handleSaveLoan,
    resetBorrowFlow,
    returnQueue.length,
    totalReturnFine,
    finePaidConfirmed,
    handleConfirmBatchReturn,
  ]);

  const handleProcessReservation = (row: ActiveReservationRow) => {
    setActiveTab('borrow');
    handleLookupStudent(row.studentUsername, row.copyCode);
  };

  const handleCancelReservation = (reservationId: string) => {
    startTransition(async () => {
      const res = await cancelReservationByStaffAction(reservationId);
      if (res.ok) {
        playSuccessBeep();
        toast.success(res.message);
      } else {
        playErrorBeep();
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">POS Sirkulasi</h1>
          <p className="text-sm text-slate-500">
            Mendukung USB Barcode/QR Scanner dan input manual kode eksemplar.
          </p>
        </div>

        {/* Tab Navigasi Atas */}
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('borrow');
              setTimeout(() => (student ? copyInputRef : studentInputRef).current?.focus(), 50);
            }}
            className={cn(
              'rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
              activeTab === 'borrow'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            1. Peminjaman
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('return');
              setTimeout(() => returnInputRef.current?.focus(), 50);
            }}
            className={cn(
              'rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
              activeTab === 'return'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            2. Pengembalian
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
              activeTab === 'queue'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            <span>3. Booking &amp; Perpanjangan</span>
            {activeReservations.length > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">
                {activeReservations.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: PEMINJAMAN */}
      {activeTab === 'borrow' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Identitas Siswa */}
          <div className="space-y-4 lg:col-span-5">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Langkah 1: Identitas Siswa</CardTitle>
                <CardDescription>
                  Scan QR Kartu Anggota atau masukkan ID/Username siswa lalu tekan Enter.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <BarcodeInput
                    inputRef={studentInputRef}
                    value={nimInput}
                    onChange={setNimInput}
                    onScanSubmit={(val) => handleLookupStudent(val)}
                    placeholder="Scan QR / Ketik ID siswa..."
                    autoFocus
                    className="flex-1"
                  />
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchTarget('borrow');
                      setSearchOpen(true);
                      setSearchTerm('');
                      setSearchResults([]);
                    }}
                  >
                    <Search className="h-4 w-4" />
                    Cari
                  </Button>
                </div>

                {student && (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-bold text-slate-900">{student.fullName}</p>
                        <p className="font-mono text-xs text-slate-600">
                          ID: {student.username}
                          {student.className ? ` • ${student.className}` : ''}
                        </p>
                      </div>
                      <Badge variant={student.hasBlockingPenalty ? 'danger' : 'success'}>
                        {student.hasBlockingPenalty ? 'Terkena Blokir' : 'Bebas Tunggakan'}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                        <p className="text-slate-500">Pinjaman Aktif</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                          {student.activeLoans.length} Buku
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                        <p className="text-slate-500">Booking Aktif</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-amber-700">
                          {student.activeReservations.length} Unit
                        </p>
                      </div>
                    </div>

                    {student.hasBlockingPenalty && (
                      <div className="space-y-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                        <div className="flex items-start gap-2 font-semibold">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                          <span>
                            Siswa memiliki tunggakan denda, keterlambatan, atau tanggungan buku
                            hilang. Peminjaman baru diblokir, kecuali{' '}
                            <strong>Buku Paket Belajar</strong>.
                          </span>
                        </div>

                        {student.activeLoans
                          .filter((l) => l.isOverdue)
                          .map((l) => (
                            <div
                              key={l.loanItemId}
                              className="flex items-center justify-between rounded bg-white/80 px-2.5 py-1.5"
                            >
                              <span className="truncate">
                                <strong className="font-mono">{l.copyCode}</strong> ({l.bookTitle})
                              </span>
                              <span className="shrink-0 font-mono font-semibold text-rose-700">
                                Telat {l.overdueDays}h
                              </span>
                            </div>
                          ))}

                        {student.unpaidFines.map((f) => (
                          <div
                            key={f.loanItemId}
                            className="flex items-center justify-between gap-2 rounded bg-white/90 px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                <span className="font-mono">{f.copyCode}</span> •{' '}
                                {formatCurrency(f.fineAmount)}
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="default"
                              disabled={isPending}
                              onClick={() => handleSettleFine(f.loanItemId)}
                              className="h-7 shrink-0 px-2 text-[11px]"
                            >
                              Tandai Lunas
                            </Button>
                          </div>
                        ))}

                        {student.unresolvedLostBooks.map((lost) => (
                          <div
                            key={lost.loanItemId}
                            className="flex items-center justify-between gap-2 rounded bg-white/90 px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                Hilang: <span className="font-mono">{lost.copyCode}</span> •{' '}
                                {lost.bookTitle}
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="default"
                              disabled={isPending}
                              onClick={() => handleResolveLostBook(lost.loanItemId)}
                              className="h-7 shrink-0 px-2 text-[11px]"
                            >
                              Sudah Diganti
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}

                    {student.activeReservations.length > 0 && (
                      <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 p-3">
                        <p className="text-xs font-semibold text-amber-900">
                          Booking Menunggu Diambil:
                        </p>
                        {student.activeReservations.map((r) => (
                          <div
                            key={r.id}
                            className="flex items-center justify-between gap-2 rounded bg-white px-2.5 py-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-900">{r.bookTitle}</p>
                              <p className="font-mono text-[11px] text-slate-500">{r.copyCode}</p>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={cart.some((c) => c.copyCode === r.copyCode)}
                              onClick={() => handleAddCopyToCart(r.copyCode)}
                              className="h-7 shrink-0 text-[11px]"
                            >
                              {cart.some((c) => c.copyCode === r.copyCode)
                                ? 'Di Keranjang'
                                : '+ Tambah'}
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Kolom Kanan: Scan Buku & Keranjang */}
          <div className="lg:col-span-7">
            <Card className="flex h-full flex-col justify-between">
              <div>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    Langkah 2: Pindai / Input Eksemplar Buku
                  </CardTitle>
                  <CardDescription>
                    Scan barcode unit secara beruntun. Buku Paket Belajar otomatis tanpa jatuh
                    tempo &amp; bebas denda. Tekan <span className="font-mono font-semibold">F2</span>{' '}
                    untuk menyimpan.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <BarcodeInput
                      inputRef={copyInputRef}
                      value={copyInput}
                      onChange={setCopyInput}
                      onScanSubmit={handleAddCopyToCart}
                      uppercase
                      disabled={!student}
                      placeholder={
                        student
                          ? 'Scan barcode / ketik kode eksemplar...'
                          : 'Pilih siswa terlebih dahulu di Langkah 1...'
                      }
                      className="flex-1"
                    />
                    <Button
                      variant="primary"
                      disabled={!student || !copyInput.trim() || isPending}
                      onClick={() => handleAddCopyToCart(copyInput)}
                    >
                      Tambah
                    </Button>
                  </div>

                  {/* Keranjang Peminjaman */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span>Keranjang Peminjaman ({cart.length} Item)</span>
                      {student && (
                        <span>Durasi Reguler: {student.loanDurationDays} Hari Kalender</span>
                      )}
                    </div>

                    {cart.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-sm text-slate-500">
                        Belum ada buku dalam keranjang peminjaman.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                        {cart.map((item, idx) => (
                          <div key={item.copyId} className="flex items-center gap-3 p-3">
                            <span className="w-5 text-center font-mono text-xs text-slate-400">
                              {idx + 1}.
                            </span>
                            <div className="h-12 w-9 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-200">
                              <BookCover coverUrl={item.coverUrl} title={item.title} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-xs font-bold text-blue-700">
                                  {item.copyCode}
                                </span>
                                {item.isTextbook && <Badge variant="info">Buku Paket</Badge>}
                                {item.fromReservationId && (
                                  <Badge variant="warning">Dari Booking</Badge>
                                )}
                              </div>
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {item.title}
                              </p>
                              <p className="text-xs text-slate-500">
                                Rak: {item.effectiveLocation} •{' '}
                                {item.dueDateIso ? (
                                  <>
                                    Jatuh Tempo:{' '}
                                    <strong className="text-slate-700">
                                      {formatDate(item.dueDateIso)}
                                    </strong>
                                  </>
                                ) : (
                                  <strong className="text-sky-700">
                                    Pinjaman Paket (Tanpa Batas Tempo &amp; Denda)
                                  </strong>
                                )}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setCart((prev) => prev.filter((c) => c.copyId !== item.copyId))
                              }
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              aria-label={`Hapus ${item.copyCode}`}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 rounded-b-xl">
                <Button variant="outline" onClick={resetBorrowFlow} disabled={isPending}>
                  <RotateCcw className="h-4 w-4" />
                  [Esc] Batal / Reset
                </Button>
                <Button
                  onClick={handleSaveLoan}
                  disabled={!student || cart.length === 0 || isPending}
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowLeftRight className="h-4 w-4" />
                  )}
                  [F2] Simpan Peminjaman ({cart.length})
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: PENGEMBALIAN (MENDUKUNG BATCH CEPAT + KONDISI BUKU) */}
      {activeTab === 'return' && (
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Metode 1: Pindai Barcode Eksemplar */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Pindai Kode Eksemplar Buku</CardTitle>
                <CardDescription>
                  Pindai barcode buku secara beruntun untuk memasukkan satu atau banyak buku
                  sekaligus ke daftar pengembalian.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <BarcodeInput
                  inputRef={returnInputRef}
                  value={returnCodeInput}
                  onChange={setReturnCodeInput}
                  onScanSubmit={handleAddCopyToReturnQueue}
                  uppercase
                  autoFocus
                  placeholder="Scan barcode atau ketik kode eksemplar..."
                  className="flex-1"
                />
                <Button
                  variant="primary"
                  disabled={!returnCodeInput.trim() || isPending}
                  onClick={() => handleAddCopyToReturnQueue(returnCodeInput)}
                >
                  Tambah
                </Button>
              </CardContent>
            </Card>

            {/* Metode 2: Cari Berdasarkan Identitas Siswa */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Cari Berdasarkan Akun Siswa</CardTitle>
                <CardDescription>
                  Pindai kartu atau cari nama siswa untuk memilih dari daftar buku yang sedang
                  dipinjam (mendukung pengembalian massal).
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <BarcodeInput
                  value={returnNimInput}
                  onChange={setReturnNimInput}
                  onScanSubmit={handleLookupReturnStudent}
                  placeholder="Scan QR / Ketik ID siswa..."
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTarget('return');
                    setSearchOpen(true);
                    setSearchTerm('');
                    setSearchResults([]);
                  }}
                >
                  <Search className="h-4 w-4" />
                  Cari
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Daftar Pinjaman Siswa (Jika Pencarian Siswa Dipakai) */}
          {returnStudent && (
            <Card className="overflow-hidden">
              <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">
                    Pinjaman Aktif: {returnStudent.fullName}
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">
                    ID: {returnStudent.username}
                    {returnStudent.className ? ` • ${returnStudent.className}` : ''}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {returnStudentLoans.length > 0 && (
                    <Button
                      size="sm"
                      variant="default"
                      onClick={handleAddAllStudentLoansToQueue}
                    >
                      <PackageCheck className="h-4 w-4" />
                      Masukkan Semua ({returnStudentLoans.length})
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setReturnStudent(null);
                      setReturnStudentLoans([]);
                      setReturnNimInput('');
                    }}
                  >
                    <X className="h-4 w-4" />
                    Tutup
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {returnStudentLoans.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    Siswa ini tidak memiliki pinjaman buku aktif saat ini.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {returnStudentLoans.map((loan) => {
                      const inQueue = returnQueue.some((q) => q.loanItemId === loan.loanItemId);
                      return (
                        <div
                          key={loan.loanItemId}
                          className="flex flex-col gap-2 px-5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-blue-700">
                                {loan.copyCode}
                              </span>
                              {loan.isTextbook && <Badge variant="info">Buku Paket</Badge>}
                              {loan.isOverdue ? (
                                <Badge variant="danger">
                                  Telat {loan.overdueDays}h • {formatCurrency(loan.fineAmount)}
                                </Badge>
                              ) : (
                                <Badge variant="success">
                                  {loan.isTextbook ? 'Bebas Denda' : 'Tepat Waktu'}
                                </Badge>
                              )}
                            </div>
                            <p className="truncate text-sm font-medium text-slate-900">
                              {loan.bookTitle}
                            </p>
                          </div>

                          <Button
                            size="sm"
                            variant={inQueue ? 'secondary' : 'outline'}
                            disabled={inQueue || isPending}
                            onClick={() => handleAddStudentLoanToQueue(loan)}
                            className="shrink-0"
                          >
                            {inQueue ? 'Sudah di Daftar' : '+ Tambah ke Pengembalian'}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Keranjang / Daftar Pengembalian (Batch & Single) */}
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-col gap-3 border-b border-slate-200 bg-white sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Daftar Pengembalian ({returnQueue.length} Buku)</CardTitle>
                <CardDescription>
                  Kondisi default otomatis mengikuti kondisi awal buku. Ubah dropdown hanya pada
                  buku yang mulai usang/rusak atau hilang.
                </CardDescription>
              </div>
              {returnQueue.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">Set Semua:</span>
                  <Select
                    value=""
                    onChange={(e) => {
                      const val = e.target.value as ReturnConditionChoice;
                      if (!val) return;
                      setReturnQueue((prev) =>
                        prev.map((item) => ({ ...item, selectedCondition: val }))
                      );
                    }}
                    className="h-8 w-44 text-xs"
                  >
                    <option value="">Pilih kondisi massal...</option>
                    <option value="BAIK">Semua BAIK</option>
                    <option value="RUSAK_RINGAN">Semua Mulai Usang</option>
                  </Select>
                </div>
              )}
            </CardHeader>

            {returnQueue.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Pindai barcode buku atau pilih buku dari akun siswa untuk memulai pengembalian.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Kode &amp; Judul Buku</th>
                        <th className="px-4 py-3">Peminjam</th>
                        <th className="px-4 py-3">Status &amp; Denda</th>
                        <th className="px-4 py-3">Kondisi Saat Kembali</th>
                        <th className="w-12 px-4 py-3 text-right">Hapus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {returnQueue.map((item) => (
                        <tr key={item.loanItemId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-blue-700">
                                {item.copyCode}
                              </span>
                              {item.isTextbook && <Badge variant="info">Buku Paket</Badge>}
                            </div>
                            <p className="font-medium text-slate-900">{item.bookTitle}</p>
                            <p className="text-[11px] text-slate-400">
                              Pinjam: {formatDate(item.borrowedAt)}
                              {item.dueDate ? ` • Tempo: ${formatDate(item.dueDate)}` : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900">{item.studentName}</p>
                            <p className="font-mono text-xs text-slate-500">
                              {item.studentUsername}
                              {item.studentClassName ? ` • ${item.studentClassName}` : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            {item.isOverdue ? (
                              <div>
                                <Badge variant="danger">Telat {item.overdueDays}h</Badge>
                                <p className="mt-1 font-mono text-xs font-bold text-rose-700">
                                  {formatCurrency(item.fineAmount)}
                                </p>
                              </div>
                            ) : (
                              <Badge variant="success">
                                {item.isTextbook ? 'Bebas Denda' : 'Tepat Waktu'}
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <Select
                              value={item.selectedCondition}
                              onChange={(e) => {
                                const next = e.target.value as ReturnConditionChoice;
                                setReturnQueue((prev) =>
                                  prev.map((q) =>
                                    q.loanItemId === item.loanItemId
                                      ? { ...q, selectedCondition: next }
                                      : q
                                  )
                                );
                              }}
                              className="h-9 min-w-[210px] text-xs"
                            >
                              <option value="BAIK">Baik</option>
                              <option value="RUSAK_RINGAN">Mulai Usang / Rusak Ringan</option>
                              <option value="HILANG_DIGANTI">
                                Hilang — Sudah Diganti Buku Sama
                              </option>
                              <option value="HILANG_BELUM_DIGANTI">
                                Hilang — Belum Diganti (Blokir Siswa)
                              </option>
                            </Select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setReturnQueue((prev) =>
                                  prev.filter((q) => q.loanItemId !== item.loanItemId)
                                )
                              }
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              aria-label={`Hapus ${item.copyCode}`}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Footer Ringkasan & Konfirmasi */}
                <div className="space-y-3 border-t border-slate-200 bg-slate-50 p-5">
                  {totalReturnFine > 0 ? (
                    <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-950">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <AlertTriangle className="h-4 w-4 text-rose-600" />
                          <span>Total Denda Keterlambatan</span>
                        </div>
                        <span className="font-mono text-lg font-bold text-rose-700">
                          {formatCurrency(totalReturnFine)}
                        </span>
                      </div>

                      <label className="flex items-center gap-2.5 rounded-lg border border-rose-200 bg-white p-3 text-sm font-medium text-slate-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={finePaidConfirmed}
                          onChange={(e) => setFinePaidConfirmed(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-blue-700"
                        />
                        <span>Total denda tunai telah diterima dari siswa</span>
                      </label>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>Tidak ada denda keterlambatan pada daftar pengembalian ini.</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      disabled={isPending}
                      onClick={() => {
                        setReturnQueue([]);
                        setFinePaidConfirmed(false);
                      }}
                    >
                      [Esc] Kosongkan
                    </Button>
                    {totalReturnFine > 0 && (
                      <Button
                        variant="outline"
                        disabled={isPending}
                        onClick={() => handleConfirmBatchReturn(false)}
                        className="border-rose-300 text-rose-700 hover:bg-rose-100"
                      >
                        Catat Tunggakan (Bayar Nanti)
                      </Button>
                    )}
                    <Button
                      variant={totalReturnFine > 0 ? 'destructive' : 'default'}
                      disabled={
                        isPending || (totalReturnFine > 0 && !finePaidConfirmed)
                      }
                      onClick={() => handleConfirmBatchReturn(totalReturnFine > 0)}
                    >
                      {isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      [F2] Konfirmasi Pengembalian ({returnQueue.length} Buku)
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: ANTREAN BOOKING & PANTAUAN PERPANJANGAN OTOMATIS */}
      {activeTab === 'queue' && (
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookmarkCheck className="h-5 w-5 text-amber-600" />
                Daftar Booking Aktif ({activeReservations.length})
              </CardTitle>
              <CardDescription>
                Reservasi yang melewati batas 24 jam otomatis kedaluwarsa. Klik &ldquo;Proses Jadi
                Pinjaman&rdquo; saat siswa datang ke meja petugas.
              </CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Siswa</th>
                    <th className="px-4 py-3">Buku &amp; Unit</th>
                    <th className="px-4 py-3">Lokasi Rak</th>
                    <th className="px-4 py-3">Batas Ambil</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {activeReservations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        Tidak ada antrean booking aktif saat ini.
                      </td>
                    </tr>
                  ) : (
                    activeReservations.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{r.studentName}</p>
                          <p className="font-mono text-xs text-slate-500">
                            {r.studentUsername}
                            {r.studentClassName ? ` • ${r.studentClassName}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{r.bookTitle}</p>
                          <Badge variant="warning" className="mt-0.5 font-mono">
                            {r.copyCode}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{r.effectiveLocation}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {formatDateTime(r.expiresAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <Button size="sm" onClick={() => handleProcessReservation(r)}>
                              Proses Jadi Pinjaman
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isPending}
                              onClick={() => handleCancelReservation(r.id)}
                              className="text-rose-600 hover:bg-rose-50"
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

          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Pantauan Perpanjangan Mandiri Otomatis</CardTitle>
              <CardDescription>
                Riwayat terbaru pinjaman reguler yang diperpanjang otomatis oleh siswa.
              </CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Kode Unit</th>
                    <th className="px-4 py-3">Judul Buku</th>
                    <th className="px-4 py-3">Siswa</th>
                    <th className="px-4 py-3">Jatuh Tempo Baru</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {recentExtensions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                        Belum ada pinjaman aktif yang diperpanjang.
                      </td>
                    </tr>
                  ) : (
                    recentExtensions.map((ext) => (
                      <tr key={ext.id}>
                        <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900">
                          {ext.copyCode}
                        </td>
                        <td className="px-4 py-3 text-slate-800">{ext.bookTitle}</td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-900">{ext.studentName}</span>{' '}
                          <span className="font-mono text-xs text-slate-500">
                            ({ext.studentUsername})
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-blue-700">
                          {formatDate(ext.dueDate)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Dialog Cari Nama Siswa */}
      <Dialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Cari Siswa Berdasarkan Nama / ID"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3">
          <Input
            autoFocus
            value={searchTerm}
            onChange={(e) => handleSearchStudents(e.target.value)}
            placeholder="Ketik nama atau ID siswa..."
          />
          <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
            {searchResults.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-500">
                {searchTerm.trim() ? 'Siswa tidak ditemukan.' : 'Mulai ketik nama atau ID siswa.'}
              </p>
            ) : (
              searchResults.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    if (searchTarget === 'return') {
                      handleLookupReturnStudent(s.username);
                    } else {
                      handleLookupStudent(s.username);
                    }
                  }}
                  className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-slate-50 cursor-pointer"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{s.fullName}</p>
                    <p className="font-mono text-xs text-slate-500">
                      {s.username}
                      {s.className ? ` • ${s.className}` : ''}
                    </p>
                  </div>
                  <UserCheck className="h-4 w-4 text-blue-700" />
                </button>
              ))
            )}
          </div>
        </div>
      </Dialog>

      {/* Dialog Smart Swap Unit Booking */}
      <Dialog
        open={Boolean(swapCandidate)}
        onOpenChange={(open) => !open && setSwapCandidate(null)}
        title="Unit Sedang Di-Booking Siswa Lain"
        description="Tersedia unit pengganti dari judul yang sama untuk ditukar otomatis."
        maxWidthClass="max-w-md"
      >
        {swapCandidate && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <p className="text-sm font-semibold">{swapCandidate.bookTitle}</p>
              <p>
                Unit <span className="font-mono font-bold">{swapCandidate.targetCopyCode}</span>{' '}
                saat ini dikunci untuk booking oleh{' '}
                <strong>{swapCandidate.bookedByName}</strong> (
                <span className="font-mono">{swapCandidate.bookedByUsername}</span>).
              </p>
              <p>
                Masih ada unit{' '}
                <span className="font-mono font-bold">{swapCandidate.replacementCopyCode}</span>{' '}
                yang tersedia di rak. Tukar booking milik {swapCandidate.bookedByName} ke{' '}
                <span className="font-mono font-bold">{swapCandidate.replacementCopyCode}</span>{' '}
                agar <span className="font-mono font-bold">{swapCandidate.targetCopyCode}</span>{' '}
                bisa langsung dipinjam sekarang?
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSwapCandidate(null)}>
                Batal (Ambil Unit Lain)
              </Button>
              <Button disabled={isPending} onClick={handleConfirmSwap}>
                {isPending ? 'Menukar...' : 'Tukar & Pinjamkan'}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
