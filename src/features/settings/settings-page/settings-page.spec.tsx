import { setLocalAiRuntimeForTesting } from 'libraries/local-ai';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, page, render } from '@/test/tools';
import { createLocalAiStub } from '@/test/stubs/local-ai-stub';
import { SettingsPage } from './settings-page';

describe('SettingsPage', () => {
  afterEach(() => {
    setLocalAiRuntimeForTesting(null);
  });

  it('renders all five settings sections cleanly', async () => {
    setLocalAiRuntimeForTesting(createLocalAiStub());
    await render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>,
      { locale: 'pt' },
    );

    await expect.element(page.getByRole('heading', { name: 'Configurações' })).toBeVisible();
    await expect.element(page.getByText('Diagnóstico WebGPU e Armazenamento')).toBeVisible();
    await expect.element(page.getByText('LLM (Geração & Edição)')).toBeVisible();
    await expect.element(page.getByText('Classificador & Ranqueamento')).toBeVisible();
    await expect.element(page.getByText(/Provedores de API/i)).toBeVisible();
    await expect.element(page.getByText('Armazenamento, Pasta Local & Backup')).toBeVisible();
  });
});
