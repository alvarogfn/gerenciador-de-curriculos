import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import { API_PROVIDERS, type ApiProvider } from 'libraries/ai-gateway';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { callApiListModels } from '@/services/ai/api-client';
import { useSettingsStore } from '@/stores/settings-store';

interface ProviderTestState {
  message: string;
  ok: boolean;
  testing: boolean;
}

export function ApiProvidersSection() {
  const { t } = useTranslation('settings');
  const ai = useSettingsStore((s) => s.ai);
  const providerKeys = useSettingsStore((s) => s.providerKeys);
  const setProviderApiKey = useSettingsStore((s) => s.setProviderApiKey);
  const setProviderKeyStorage = useSettingsStore((s) => s.setProviderKeyStorage);
  const setEnableWebSearch = useSettingsStore((s) => s.setEnableWebSearch);

  const [testStates, setTestStates] = useState<Partial<Record<ApiProvider, ProviderTestState>>>({});

  const handleTest = async (provider: ApiProvider) => {
    setTestStates((prev) => ({
      ...prev,
      [provider]: { message: '', ok: false, testing: true },
    }));
    const result = await callApiListModels(provider);
    setTestStates((prev) => ({
      ...prev,
      [provider]: result.ok
        ? {
            message: t('apiProviders.testSuccess', { count: result.models.length }),
            ok: true,
            testing: false,
          }
        : {
            message: result.error ?? t('apiProviders.testError'),
            ok: false,
            testing: false,
          },
    }));
  };

  return (
    <section className={cx(cardStyles(), 'p-5 space-y-4')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="i-material-symbols-key h-5 w-5 text-teal-600" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t('apiProviders.title')}
          </h2>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
          <input
            checked={ai.api.enableWebSearch}
            onChange={(e) => setEnableWebSearch(e.target.checked)}
            type="checkbox"
          />
          {t('apiProviders.webSearchLabel')}
        </label>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        {t('apiProviders.webSearchGroundingNote')}
      </p>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {API_PROVIDERS.map((provider) => {
          const storageMode = ai.api.providerKeyStorage[provider];
          const testState = testStates[provider];
          return (
            <div
              className="space-y-2.5 rounded-lg border border-slate-200 p-3.5 dark:border-slate-700"
              key={provider}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t(`apiProviders.providers.${provider}`)}
                </h3>
                <button
                  className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
                  disabled={testState?.testing}
                  onClick={() => void handleTest(provider)}
                  type="button"
                >
                  {t('apiProviders.testConnection')}
                </button>
              </div>

              <div>
                <label
                  className="mb-1 block text-xs text-slate-600 dark:text-slate-400"
                  htmlFor={`api-key-${provider}`}
                >
                  {t('apiKeyLabel')} ({t('apiProviders.noKeyHint')})
                </label>
                <input
                  className="input-base font-mono text-xs"
                  id={`api-key-${provider}`}
                  onChange={(e) => setProviderApiKey(provider, e.target.value)}
                  placeholder={t('apiProviders.keyPlaceholder')}
                  type="password"
                  value={providerKeys[provider]}
                />
              </div>

              <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    checked={storageMode === 'session'}
                    name={`storage-${provider}`}
                    onChange={() => setProviderKeyStorage(provider, 'session')}
                    type="radio"
                  />
                  {t('apiProviders.keyStorageSession')}
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    checked={storageMode === 'local'}
                    name={`storage-${provider}`}
                    onChange={() => setProviderKeyStorage(provider, 'local')}
                    type="radio"
                  />
                  {t('apiProviders.keyStorageLocal')}
                </label>
                {storageMode === 'local' && (
                  <p className="text-amber-700 dark:text-amber-300">
                    {t('apiProviders.localWarning')}
                  </p>
                )}
              </div>

              {testState && !testState.testing && testState.message && (
                <p
                  className={
                    testState.ok
                      ? 'text-xs text-emerald-700 dark:text-emerald-300'
                      : 'text-xs text-rose-700 dark:text-rose-300'
                  }
                >
                  {testState.message}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
