import { Role } from '@prisma/client';
import QRCode from 'qrcode';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { computeStudentClassLabel } from '@/lib/class-level';
import { DigitalMemberCard } from '@/components/digital-member-card';

export default async function SiswaKartuDigitalPage() {
  const sessionUser = await requireRole([Role.SISWA]);

  const student = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      username: true,
      fullName: true,
      entryYear: true,
      major: true,
      classGroup: true,
      className: true,
      isActive: true,
    },
  });

  const username = student?.username ?? sessionUser.username;
  const classLabel = student ? computeStudentClassLabel(student) : sessionUser.className;
  const qrDataUrl = await QRCode.toDataURL(username, {
    width: 320,
    margin: 1,
    errorCorrectionLevel: 'M',
  });

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Kartu Anggota Digital
        </h1>
        <p className="text-sm text-slate-500">
          Tunjukkan QR Code ini kepada petugas saat melakukan peminjaman atau pengambilan booking.
        </p>
      </div>

      <DigitalMemberCard
        fullName={student?.fullName ?? sessionUser.fullName}
        username={username}
        className={classLabel}
        isActive={student?.isActive ?? true}
        qrDataUrl={qrDataUrl}
        showBrightnessHint
      />
    </div>
  );
}
