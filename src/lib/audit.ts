import { Prisma } from '@prisma/client';
import { prisma } from './prisma';

interface CreateAuditLogParams {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Prisma.InputJsonValue;
}

export async function createAuditLog({
  actorId,
  action,
  entityType,
  entityId = null,
  details,
}: CreateAuditLogParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId,
        action,
        entityType,
        entityId,
        details: details ?? Prisma.JsonNull,
      },
    });
  } catch (error) {
    // Jangan gagalkan operasi utama hanya karena audit log gagal menulis, tapi tetap catat error
    console.error('[AuditLog] Gagal menyimpan audit log:', error);
  }
}

