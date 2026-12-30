import { CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { ModalRouteDialog } from '@/components/ui/modal-route-dialog/modal-route-dialog';
import { testOpencodeConnection } from '@/services/opencode/models';
import { useSettingsStore } from '@/stores/settings-store';
import type { ApiKeyStorageMode } from '@/types/domain';

export interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  const settings = useSettingsStore();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testOpencodeConnection();
      setTestResult({
        ok: true,
        message: `Conexão validada! ${res.modelCount} modelo(s) disponíveis.`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Falha ao conectar com a OpenCode.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <ModalRouteDialog open={open} onClose={onClose} title="Configurações OpenCode" size="lg">
      <div className="flex-1 overflow-auto p-5 space-y-5">
        <div className="space-y-2">
          <label htmlFor="oc-api-key" className="block text-sm font-medium text-slate-800">
            Chave da API OpenCode{' '}
            <span className="text-xs font-normal text-slate-500">
              (opcional se já configurada no servidor)
            </span>
          </label>
          <input
            id="oc-api-key"
            type="password"
            className="input-base font-mono"
            placeholder="oc_sk_..."
            value={settings.apiKey}
            onChange={(e) => settings.setApiKey(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="storage-mode"
                checked={settings.apiKeyStorageMode === 'session'}
                onChange={() => settings.setApiKeyStorageMode('session' as ApiKeyStorageMode)}
              />
              Apenas nesta sessão
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="storage-mode"
                checked={settings.apiKeyStorageMode === 'local'}
                onChange={() => settings.setApiKeyStorageMode('local' as ApiKeyStorageMode)}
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
              htmlFor="oc-decision-model"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Modelo de Avaliação
            </label>
            <input
              id="oc-decision-model"
              type="text"
              className="input-base font-mono text-xs"
              value={settings.decisionModel}
              onChange={(e) => settings.setDecisionModel(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="oc-llm-model" className="block text-xs font-medium text-slate-700 mb-1">
              Modelo Geral
            </label>
            <input
              id="oc-llm-model"
              type="text"
              className="input-base font-mono text-xs"
              value={settings.llmModel}
              onChange={(e) => settings.setLlmModel(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="oc-coding-model"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Modelo de Edição Typst
            </label>
            <input
              id="oc-coding-model"
              type="text"
              className="input-base font-mono text-xs"
              value={settings.codingModel}
              onChange={(e) => settings.setCodingModel(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <button type="button" className="btn-secondary" onClick={handleTest} disabled={testing}>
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
