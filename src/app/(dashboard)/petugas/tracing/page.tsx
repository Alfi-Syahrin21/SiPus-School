import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { traceExemplarData } from '@/actions/circulation';
import { ExemplarTracing } from '@/components/exemplar-tracing';

export default async function PetugasTracingPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  await requireRole([Role.PETUGAS, Role.ADMIN]);
  const params = await searchParams;
  const initialCode = params.code?.trim().toUpperCase() ?? '';

  if (!initialCode) {
    return <ExemplarTracing />;
  }

  const res = await traceExemplarData(initialCode);
  return (
    <ExemplarTracing
      initialCode={initialCode}
      initialResult={res.ok ? res.data ?? null : null}
      initialError={res.ok ? null : res.error ?? 'Eksemplar tidak ditemukan.'}
    />
  );
}
