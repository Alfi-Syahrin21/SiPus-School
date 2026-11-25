'use client';

import * as React from 'react';
import { ScanBarcode } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface BarcodeInputProps {
  value: string;
  onChange: (value: string) => void;
  onScanSubmit: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  className?: string;
  uppercase?: boolean;
}

export function BarcodeInput({
  value,
  onChange,
  onScanSubmit,
  placeholder = 'Scan barcode atau ketik kode...',
  disabled = false,
  autoFocus = false,
  inputRef,
  className,
  uppercase = false,
}: BarcodeInputProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = value.trim();
      if (trimmed) {
        onScanSubmit(trimmed);
      }
    }
  };

  return (
    <div className={cn('relative', className)}>
      <ScanBarcode className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
      <Input
        ref={inputRef}
        scanner
        autoFocus={autoFocus}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(uppercase ? e.target.value.toUpperCase() : e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="pl-9 pr-14"
      />
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
        Enter
      </span>
    </div>
  );
}

