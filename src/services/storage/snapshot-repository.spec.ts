import { beforeEach, describe, expect, it } from '@/test/tools';
import { db } from '@/db/database';
import {
  createSnapshot,
  deleteSnapshot,
  listSnapshots,
} from '@/services/storage/snapshot-repository';

describe('snapshotRepository', () => {
  beforeEach(async () => {
    await db.snapshots.clear();
  });

  it('creates snapshots ordered newest first with timestamps and labels', async () => {
    const first = await createSnapshot({
      label: 'Versão inicial',
      resumeId: 'res-1',
      source: 'manual',
      typstCode: '= Versão 1',
    });

    await new Promise((resolve) => setTimeout(resolve, 10));

    const second = await createSnapshot({
      label: 'Antes da IA',
      resumeId: 'res-1',
      source: 'ai-prompt',
      typstCode: '= Versão 2',
    });

    const list = await listSnapshots('res-1');
    expect(list).toHaveLength(2);
    expect(list[0].id).toBe(second.id);
    expect(list[1].id).toBe(first.id);
    expect(list[0].source).toBe('ai-prompt');
    expect(list[1].label).toBe('Versão inicial');
    expect(list[0].createdAt).toBeGreaterThanOrEqual(list[1].createdAt);
  });

  it('skips duplicate snapshot when skipIfUnchanged is true', async () => {
    const s1 = await createSnapshot({
      resumeId: 'res-2',
      source: 'manual',
      typstCode: '= Mesmo conteúdo',
    });
    const s2 = await createSnapshot({
      resumeId: 'res-2',
      skipIfUnchanged: true,
      source: 'ai-prompt',
      typstCode: '= Mesmo conteúdo',
    });

    expect(s2.id).toBe(s1.id);
    expect(await listSnapshots('res-2')).toHaveLength(1);
  });

  it('deletes a snapshot cleanly', async () => {
    const snap = await createSnapshot({
      resumeId: 'res-3',
      source: 'restore',
      typstCode: '= Teste',
    });
    expect(await listSnapshots('res-3')).toHaveLength(1);

    await deleteSnapshot(snap.id);
    expect(await listSnapshots('res-3')).toHaveLength(0);
  });
});
