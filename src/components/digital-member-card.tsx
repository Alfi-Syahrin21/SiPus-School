'use client';

import { BookMarked, Download, Sun } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface DigitalMemberCardProps {
  fullName: string;
  username: string;
  className: string | null;
  isActive: boolean;
  qrDataUrl: string;
  showBrightnessHint?: boolean;
}

export function DigitalMemberCard({
  fullName,
  username,
  className,
  isActive,
  qrDataUrl,
  showBrightnessHint = false,
}: DigitalMemberCardProps) {
  const pdfUrl = `/api/cards/${encodeURIComponent(username)}`;

  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Header Kartu */}
        <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700">
              <BookMarked className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wide uppercase">
                Kartu Anggota Perpustakaan
              </p>
              <p className="text-[11px] text-blue-200">Perpustakaan Sekolah • SIPus-Sekolah</p>
            </div>
          </div>
          <Badge variant={isActive ? 'success' : 'danger'}>
            {isActive ? 'Aktif' : 'Nonaktif'}
          </Badge>
        </div>
        <div className="h-1 bg-blue-700" />

        {/* Area QR Code Kontras Tinggi (Latar Putih Murni) */}
        <div className="flex flex-col items-center bg-white px-6 py-6 text-center">
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`QR Code Anggota ${username}`}
              className="h-[220px] w-[220px]"
            />
          </div>
          <p className="mt-2 font-mono text-sm font-bold tracking-widest text-blue-700">
            {username}
          </p>
        </div>

        {/* Informasi Identitas */}
        <div className="grid grid-cols-2 gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 text-xs">
          <div className="col-span-2">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Nama Siswa</p>
            <p className="text-base font-bold text-slate-900">{fullName}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Kelas</p>
            <p className="font-semibold text-slate-800">{className || '-'}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Masa Berlaku</p>
            <p className="font-semibold text-slate-800">Selama Siswa Aktif</p>
          </div>
        </div>
      </div>

      {showBrightnessHint && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <Sun className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Naikkan kecerahan layar ponsel Anda saat memindai QR Code ini di meja sirkulasi petugas.
          </span>
        </div>
      )}

      <a
        href={pdfUrl}
        download={`kartu-anggota-${username}.pdf`}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800"
      >
        <Download className="h-4 w-4" />
        Unduh PDF Siap Cetak (CR80 • 85,6 × 53,98 mm)
      </a>
    </div>
  );
}

