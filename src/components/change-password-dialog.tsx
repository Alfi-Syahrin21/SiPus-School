'use client';

import { useState, useTransition } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { changeOwnPasswordAction } from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ChangePasswordForm({ onSuccess, onCancel }: { onSuccess: () => void; onCancel: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.set('currentPassword', currentPassword);
    fd.set('newPassword', newPassword);
    fd.set('confirmPassword', confirmPassword);

    startTransition(async () => {
      const res = await changeOwnPasswordAction(fd);
      if (res.ok) {
        toast.success(res.message);
        onSuccess();
      } else {
        toast.error(res.error ?? 'Gagal mengganti password.');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">Password Saat Ini</label>
        <div className="relative">
          <Input
            type={showCurrent ? 'text' : 'password'}
            required
            autoFocus
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Masukkan password saat ini"
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowCurrent((p) => !p)}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 cursor-pointer"
            aria-label="Toggle password saat ini"
          >
            {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">Password Baru</label>
        <div className="relative">
          <Input
            type={showNew ? 'text' : 'password'}
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowNew((p) => !p)}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 cursor-pointer"
            aria-label="Toggle password baru"
          >
            {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">
          Konfirmasi Password Baru
        </label>
        <Input
          type="password"
          required
          minLength={6}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Ulangi password baru"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit" disabled={isPending}>
          <KeyRound className="h-4 w-4" />
          {isPending ? 'Menyimpan...' : 'Simpan Password'}
        </Button>
      </div>
    </form>
  );
}

export function ChangePasswordDialog({ open, onOpenChange }: ChangePasswordDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Ubah Password Akun"
      description="Gunakan kombinasi password baru yang mudah diingat namun aman (min. 6 karakter)."
      maxWidthClass="max-w-md"
    >
      {open && (
        <ChangePasswordForm
          onSuccess={() => onOpenChange(false)}
          onCancel={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}

