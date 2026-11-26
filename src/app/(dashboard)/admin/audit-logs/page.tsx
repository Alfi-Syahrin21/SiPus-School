import { Role } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AuditLogsViewer, type AuditLogRow } from '@/components/audit-logs-viewer';

export default async function AdminAuditLogsPage() {
  await requireRole([Role.ADMIN]);

  const logs = await prisma.auditLog.findMany({
    take: 200,
    orderBy: { createdAt: 'desc' },
    include: {
      actor: {
        select: {
          fullName: true,
          username: true,
          role: true,
        },
      },
    },
  });

  const rows: AuditLogRow[] = logs.map((l) => ({
    id: l.id,
    actorId: l.actorId,
    actorName: l.actor.fullName,
    actorUsername: l.actor.username,
    actorRole: l.actor.role,
    action: l.action,
    entityType: l.entityType,
    entityId: l.entityId,
    details: l.details,
    createdAt: l.createdAt.toISOString(),
  }));

  return <AuditLogsViewer logs={rows} />;
}
