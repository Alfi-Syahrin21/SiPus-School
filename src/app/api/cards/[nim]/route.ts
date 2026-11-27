import { Role } from '@prisma/client';
import QRCode from 'qrcode';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { computeStudentClassLabel } from '@/lib/class-level';
import { renderMemberCardPdfBuffer } from '@/components/member-card-pdf';

export async function GET(
  request: Request,
  context: { params: Promise<{ nim: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { nim } = await context.params;
  const decodedNim = decodeURIComponent(nim).trim();

  const isStaffOrAdmin =
    session.user.role === Role.ADMIN || session.user.role === Role.PETUGAS;
  const isOwnCard =
    session.user.role === Role.SISWA && session.user.username === decodedNim;

  if (!isStaffOrAdmin && !isOwnCard) {
    return new Response('Forbidden', { status: 403 });
  }

  const student = await prisma.user.findUnique({
    where: { username: decodedNim },
    select: {
      username: true,
      fullName: true,
      role: true,
      entryYear: true,
      major: true,
      classGroup: true,
      className: true,
      isActive: true,
    },
  });

  if (!student || student.role !== Role.SISWA) {
    return new Response('Data siswa tidak ditemukan', { status: 404 });
  }

  const qrDataUrl = await QRCode.toDataURL(student.username, {
    width: 320,
    margin: 1,
    errorCorrectionLevel: 'M',
  });

  const pdfBuffer = await renderMemberCardPdfBuffer({
    fullName: student.fullName,
    username: student.username,
    className: computeStudentClassLabel(student),
    isActive: student.isActive,
    qrDataUrl,
  });

  const url = new URL(request.url);
  const inline = url.searchParams.get('preview') === '1';

  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="kartu-anggota-${student.username}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
