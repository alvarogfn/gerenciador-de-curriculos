import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import {
  createSnapshot,
  deleteSnapshot,
  listSnapshots,
} from '@/services/storage/snapshotRepository';

describe('snapshotRepository', () => {
  beforeEach(async () => {
    await db.snapshots.clear();
  });

  it('creates snapshots ordered newest first with timestamps and labels', async () => {
    const first = await createSnapshot({
      resumeId: 'res-1',
      typstCode: '= Versão 1',
      source: 'manual',
      label: 'Versão inicial',
    });

    await new Promise((resolve) => setTimeout(resolve, 10));

    const second = await createSnapshot({
      resumeId: 'res-1',
      typstCode: '= Versão 2',
      source: 'ai-prompt',
      label: 'Antes da IA',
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
      typstCode: '= Mesmo conteúdo',
      source: 'manual',
    });
    const s2 = await createSnapshot({
      resumeId: 'res-2',
      typstCode: '= Mesmo conteúdo',
      source: 'ai-prompt',
      skipIfUnchanged: true,
    });

    expect(s2.id).toBe(s1.id);
    expect(await listSnapshots('res-2')).toHaveLength(1);
  });

  it('deletes a snapshot cleanly', async () => {
    const snap = await createSnapshot({
      resumeId: 'res-3',
      typstCode: '= Teste',
      source: 'restore',
    });
    expect(await listSnapshots('res-3')).toHaveLength(1);

    await deleteSnapshot(snap.id);
    expect(await listSnapshots('res-3')).toHaveLength(0);
  });
});
