import { vi } from 'vitest';
import { describe, expect, it, render, userEvent } from '@/test/tools';
import { BipartiteGraph, computeGraphHeight, truncateLabel } from './index';

describe('libraries/bipartite-graph', () => {
  it('computes graph height and truncates long labels', () => {
    expect(computeGraphHeight(1, 1)).toBeGreaterThanOrEqual(260);
    expect(computeGraphHeight(10, 2)).toBeGreaterThan(computeGraphHeight(2, 2));
    expect(truncateLabel('short', 10)).toBe('short');
    expect(truncateLabel('very long label name here', 10)).toHaveLength(10);
  });

  it('renders nodes and edges and emits selection callbacks', async () => {
    const onSelectEdge = vi.fn();
    const onSelectLeft = vi.fn();
    const onSelectRight = vi.fn();

    const screen = await render(
      <BipartiteGraph
        ariaLabel="Grafo de teste"
        edges={[{ fromId: 'l1', id: 'e1', label: '85%', toId: 'r1', weight: 85 }]}
        leftNodes={[{ id: 'l1', title: 'Node Left' }]}
        onSelectEdge={onSelectEdge}
        onSelectLeft={onSelectLeft}
        onSelectRight={onSelectRight}
        rightNodes={[{ id: 'r1', subtitle: 'Sub', title: 'Node Right' }]}
      />,
    );

    await expect.element(screen.getByRole('img', { name: 'Grafo de teste' })).toBeVisible();
    await expect.element(screen.getByText('Node Left')).toBeVisible();
    await expect.element(screen.getByText('Node Right')).toBeVisible();
    await userEvent.click(screen.getByText('Node Left'));
    expect(onSelectLeft).toHaveBeenCalledWith('l1');
    await userEvent.click(screen.getByText('85%'));
    expect(onSelectEdge).toHaveBeenCalledWith('e1');
  });
});
