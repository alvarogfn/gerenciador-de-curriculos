import { setLocalAiRuntimeForTesting } from 'libraries/local-ai';
import { useSettingsStore } from '@/stores/settings-store';
import { afterEach, beforeEach, describe, expect, it, page, render, userEvent } from '@/test/tools';
import { createLocalAiStub } from '@/test/stubs/local-ai-stub';
import { LocalModelSelectorCard } from './local-model-selector-card';

describe('LocalModelSelectorCard', () => {
  beforeEach(() => {
    setLocalAiRuntimeForTesting(createLocalAiStub());
    useSettingsStore.getState().setEnableLocalLlm(false);
    useSettingsStore.getState().setEnableLocalClassifier(false);
  });

  afterEach(() => {
    setLocalAiRuntimeForTesting(null);
  });

  it('disables switcher when WebGPU is unsupported', async () => {
    await render(<LocalModelSelectorCard kind="llm" webgpuSupported={false} />, { locale: 'pt' });
    await expect.element(page.getByRole('switch', { name: 'Habilitar LLM local' })).toBeDisabled();
  });

  it('toggles local LLM ON, shows <=4GB catalog select, and disables API block', async () => {
    await render(<LocalModelSelectorCard kind="llm" webgpuSupported />, { locale: 'pt' });
    const toggle = page.getByRole('switch', { name: 'Habilitar LLM local' });
    await expect.element(toggle).toBeVisible();
    await userEvent.click(toggle);

    await expect.element(toggle).toHaveAttribute('aria-checked', 'true');
    await expect.element(page.getByLabelText(/Modelo LLM Local/i)).toBeVisible();
    await expect.element(page.getByText(/job-research/i)).toBeVisible();
    await expect.element(page.getByLabelText('Provedor')).toBeDisabled();
  });

  it('displays Baixado badge and option tag for cached models', async () => {
    setLocalAiRuntimeForTesting(
      createLocalAiStub({ cachedModelIds: ['onnx-community/gemma-3-1b-it-ONNX'] }),
    );
    useSettingsStore.getState().setLocalLlmModel('onnx-community/gemma-3-1b-it-ONNX');
    useSettingsStore.getState().setEnableLocalLlm(true);

    await render(<LocalModelSelectorCard kind="llm" webgpuSupported />, { locale: 'pt' });
    await expect.element(page.getByText('Baixado', { exact: true })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Baixar' })).toBeVisible();
  });
});
