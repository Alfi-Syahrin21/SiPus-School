'use client';

import { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

export interface PrintableCopyItem {
  id: string;
  copyCode: string;
  effectiveLocation: string;
}

function BarcodeSvg({ value }: { value: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: 'CODE128',
        width: 1.7,
        height: 40,
        displayValue: false,
        margin: 4,
        background: '#ffffff',
        lineColor: '#0f172a',
      });
    } catch {
      // Abaikan jika nilai sementara tidak valid
    }
  }, [value]);

  return <svg ref={svgRef} className="mx-auto max-w-full" aria-label={`Barcode ${value}`} />;
}

interface BarcodePrintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookTitle: string;
  copies: PrintableCopyItem[];
  preselectedIds?: string[];
}

function BarcodePrintBody({
  bookTitle,
  copies,
  initialSelectedIds,
  onClose,
}: {
  bookTitle: string;
  copies: PrintableCopyItem[];
  initialSelectedIds: string[];
  onClose: () => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedCopies = copies.filter((c) => selectedIds.includes(c.id));

  const handlePrint = () => {
    document.body.classList.add('printing-labels');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-labels');
    }, 500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <span className="text-xs font-medium text-slate-700">
          Dipilih: <span className="font-mono font-bold">{selectedCopies.length}</span> dari{' '}
          {copies.length} unit
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSelectedIds(copies.map((c) => c.id))}
          >
            Pilih Semua
          </Button>
          <Button size="sm" variant="outline" onClick={() => setSelectedIds([])}>
            Kosongkan
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {copies.map((c) => {
          const checked = selectedIds.includes(c.id);
          return (
            <label
              key={c.id}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono cursor-pointer hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleId(c.id)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>{c.copyCode}</span>
            </label>
          );
        })}
      </div>

      {selectedCopies.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 py-8 text-center text-sm text-slate-500">
          Pilih minimal 1 unit eksemplar untuk melihat pratinjau label.
        </p>
      ) : (
        <div
          id="barcode-print-area"
          className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 md:grid-cols-3 print:grid-cols-3 print:gap-2 print:border-0 print:bg-white print:p-0"
        >
          {selectedCopies.map((copy) => (
            <div
              key={copy.id}
              className="flex flex-col items-center justify-between rounded-lg border border-slate-300 bg-white p-3 text-center break-inside-avoid"
            >
              <div className="w-full border-b border-slate-200 pb-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Perpustakaan Sekolah
                </p>
                <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-slate-900">
                  {bookTitle}
                </p>
              </div>

              <div className="my-2 w-full">
                <BarcodeSvg value={copy.copyCode} />
              </div>

              <div className="w-full">
                <p className="font-mono text-sm font-bold tracking-wider text-slate-900">
                  {copy.copyCode}
                </p>
                <p className="truncate text-[10px] text-slate-500">{copy.effectiveLocation}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onClose}>
          Tutup
        </Button>
        <Button onClick={handlePrint} disabled={selectedCopies.length === 0}>
          <Printer className="h-4 w-4" />
          Cetak Label ({selectedCopies.length})
        </Button>
      </div>
    </div>
  );
}

export function BarcodePrintDialog({
  open,
  onOpenChange,
  bookTitle,
  copies,
  preselectedIds,
}: BarcodePrintDialogProps) {
  const initialSelectedIds =
    preselectedIds && preselectedIds.length > 0 ? preselectedIds : copies.map((c) => c.id);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Cetak Label Barcode Eksemplar"
      description="Pilih unit eksemplar lalu cetak untuk ditempel pada buku fisik."
      maxWidthClass="max-w-3xl"
    >
      {open && (
        <BarcodePrintBody
          key={`${preselectedIds?.join(',') ?? 'all'}-${copies.length}`}
          bookTitle={bookTitle}
          copies={copies}
          initialSelectedIds={initialSelectedIds}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
