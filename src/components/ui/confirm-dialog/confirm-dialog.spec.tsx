import { vi } from 'vitest';
import { describe, expect, it, render, userEvent } from '@/test/tools';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  it('renders warning content and calls onConfirm when confirmed', async () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();

    const screen = await render(
      <ConfirmDialog
        confirmLabel="Vincular e congelar"
        description="Vincular currículo à vaga?"
        onClose={onClose}
        onConfirm={onConfirm}
        open
        title="Confirmar vinculação"
        warning="A vaga ficará congelada."
      />,
    );

    await expect
      .element(screen.getByRole('dialog', { name: 'Confirmar vinculação' }))
      .toBeVisible();
    await expect.element(screen.getByText('A vaga ficará congelada.')).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Vincular e congelar' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when Escape is pressed', async () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();

    await render(
      <ConfirmDialog
        confirmLabel="Desvincular"
        description="Desvincular currículo?"
        onClose={onClose}
        onConfirm={onConfirm}
        open
        title="Desvincular"
        tone="danger"
      />,
    );

    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
