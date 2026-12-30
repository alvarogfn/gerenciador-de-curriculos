import { buttonStyles } from '@/components/ui/button/styles';
import { CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { ModalRouteDialog } from '@/components/ui/modal-route-dialog/modal-route-dialog';
import { testOpencodeConnection } from '@/services/opencode/models';
import { useSettingsStore } from '@/stores/settings-store';
import type { ApiKeyStorageMode } from '@/types/domain';

export interface SettingsDialogProps {
  onClose: () => void;
  open: boolean;
}

export function SettingsDialog({ onClose, open }: SettingsDialogProps) {
  const settings = useSettingsStore();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ message: string; ok: boolean } | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testOpencodeConnection();
      setTestResult({
        message: `Conexão validada! ${res.modelCount} modelo(s) disponíveis.`,
        ok: true,
      });
    } catch (err) {
      setTestResult({
        message: err instanceof Error ? err.message : 'Falha ao conectar com a OpenCode.',
        ok: false,
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <ModalRouteDialog onClose={onClose} open={open} size="lg" title="Configurações OpenCode">
      <div className="flex-1 overflow-auto p-5 space-y-5">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-800" htmlFor="oc-api-key">
            Chave da API OpenCode{' '}
            <span className="text-xs font-normal text-slate-500">
              (opcional se já configurada no servidor)
            </span>
          </label>
          <input
            className="input-base font-mono"
            id="oc-api-key"
            onChange={(e) => settings.setApiKey(e.target.value)}
            placeholder="oc_sk_..."
            type="password"
            value={settings.apiKey}
          />
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                checked={settings.apiKeyStorageMode === 'session'}
                name="storage-mode"
                onChange={() => settings.setApiKeyStorageMode('session' as ApiKeyStorageMode)}
                type="radio"
              />
              Apenas nesta sessão
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                checked={settings.apiKeyStorageMode === 'local'}
                name="storage-mode"
                onChange={() => settings.setApiKeyStorageMode('local' as ApiKeyStorageMode)}
                type="radio"
              />
              Lembrar neste navegador
            </label>
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-0.5">
            <KeyRound className="h-3.5 w-3.5 shrink-0" />
            Use uma chave com permissão <strong>Models only</strong>, prazo de expiração e limite de
            orçamento. Ela nunca é incluída em backups.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
          <div>
            <label
              className="block text-xs font-medium text-slate-700 mb-1"
              htmlFor="oc-decision-model"
            >
              Modelo de Avaliação
            </label>
            <input
              className="input-base font-mono text-xs"
              id="oc-decision-model"
              onChange={(e) => settings.setDecisionModel(e.target.value)}
              type="text"
              value={settings.decisionModel}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="oc-llm-model">
              Modelo Geral
            </label>
            <input
              className="input-base font-mono text-xs"
              id="oc-llm-model"
              onChange={(e) => settings.setLlmModel(e.target.value)}
              type="text"
              value={settings.llmModel}
            />
          </div>
          <div>
            <label
              className="block text-xs font-medium text-slate-700 mb-1"
              htmlFor="oc-coding-model"
            >
              Modelo de Edição Typst
            </label>
            <input
              className="input-base font-mono text-xs"
              id="oc-coding-model"
              onChange={(e) => settings.setCodingModel(e.target.value)}
              type="text"
              value={settings.codingModel}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <button
            className={buttonStyles({ variant: 'secondary' })}
            disabled={testing}
            onClick={handleTest}
            type="button"
          >
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Testar Conexão
          </button>

          {testResult && (
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                testResult.ok ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {testResult.ok && <CheckCircle2 className="h-4 w-4" />}
              {testResult.message}
            </span>
          )}
        </div>
      </div>
    </ModalRouteDialog>
  );
}
