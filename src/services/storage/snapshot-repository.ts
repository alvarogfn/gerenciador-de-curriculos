import { db } from '@/db/database';
import type { ResumeSnapshot, SnapshotSource } from '@/types/domain';

export async function listSnapshots(resumeId: string): Promise<ResumeSnapshot[]> {
  const all = await db.snapshots.where('resumeId').equals(resumeId).toArray();
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function createSnapshot(params: {
  label?: string;
  resumeId: string;
  skipIfUnchanged?: boolean;
  source: SnapshotSource;
  typstCode: string;
}): Promise<ResumeSnapshot> {
  if (params.skipIfUnchanged) {
    const existing = await listSnapshots(params.resumeId);
    const latest = existing[0];
    if (latest && latest.typstCode === params.typstCode) {
      return latest;
    }
  }

  const now = Date.now();
  const defaultLabel =
    params.source === 'ai-prompt'
      ? 'Antes de edição por IA'
      : params.source === 'restore'
        ? 'Backup antes de reverter'
        : 'Snapshot manual';

  const snapshot: ResumeSnapshot = {
    createdAt: now,
    id: crypto.randomUUID(),
    label: params.label?.trim() || defaultLabel,
    resumeId: params.resumeId,
    source: params.source,
    typstCode: params.typstCode,
  };

  await db.snapshots.put(snapshot);
  return snapshot;
}

export async function deleteSnapshot(id: string): Promise<void> {
  await db.snapshots.delete(id);
}
