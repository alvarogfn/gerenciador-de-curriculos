import { CheckCircle2, KeyRound, Loader2, Server, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { ModalRouteDialog } from '@/components/ui/ModalRouteDialog';
import { testOpencodeConnection } from '@/services/opencode/models';
import { useSettingsStore } from '@/stores/settingsStore';
import type { ApiKeyStorageMode, OpencodeTransportMode } from '@/types/domain';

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
        message: `Conexão validada! ${res.modelCount} modelo(s) disponíveis no OpenCode.`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Falha ao conectar com a API OpenCode.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <ModalRouteDialog open={open} onClose={onClose} title="Configurações OpenCode & SSR" size="lg">
      <div className="flex-1 overflow-auto p-5 space-y-5">
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-teal-900 space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <Server className="h-4 w-4 shrink-0" />
            Integração via Servidor SSR (sem CORS)
          </div>
          <p className="leading-relaxed">
            As chamadas para a API da OpenCode passam automaticamente pelas rotas Node.js{' '}
            <code>/api/opencode/*</code> (<code>loader</code> e <code>action</code> do React Router
            Framework Mode). Se você definir <code>OPENCODE_API_KEY</code> nas variáveis do servidor
            (Railway), não é necessário informar a chave aqui no navegador.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="oc-api-key" className="block text-sm font-medium text-slate-800">
            OpenCode API Key{' '}
            <span className="text-xs font-normal text-slate-500">
              (opcional se <code>OPENCODE_API_KEY</code> estiver no servidor)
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
              Apenas nesta sessão (sessionStorage)
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="storage-mode"
                checked={settings.apiKeyStorageMode === 'local'}
                onChange={() => settings.setApiKeyStorageMode('local' as ApiKeyStorageMode)}
              />
              Persistir neste navegador (localStorage)
            </label>
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-0.5">
            <KeyRound className="h-3.5 w-3.5 shrink-0" />
            Use uma chave com permissão <strong>Models only</strong>, prazo de expiração e limite de
            orçamento. Ela nunca é incluída em backups ou logs.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
          <div>
            <label htmlFor="oc-decision-model" className="block text-xs font-medium text-slate-700 mb-1">
              Decision Model (Match %)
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
              LLM Geral (Melhorias / Pesquisa)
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
            <label htmlFor="oc-coding-model" className="block text-xs font-medium text-slate-700 mb-1">
              Modelo Typst (Edição / Esboço)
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

        <details
          className="border-t border-slate-200 pt-4"
          open={settings.transportMode !== 'server-proxy'}
        >
          <summary className="cursor-pointer select-none text-xs font-medium text-slate-600 hover:text-slate-900">
            Opções avançadas de conexão (padrão: Proxy SSR integrado)
          </summary>
          <div className="mt-3 space-y-2">
            <label htmlFor="oc-transport" className="block text-xs font-medium text-slate-700">
              Rota de envio para OpenCode
            </label>
            <select
              id="oc-transport"
              className="input-base text-xs"
              value={settings.transportMode}
              onChange={(e) => settings.setTransportMode(e.target.value as OpencodeTransportMode)}
            >
              <option value="server-proxy">
                server-proxy (Padrão SSR: /api/opencode → opencode.ai)
              </option>
              <option value="custom-proxy">custom-proxy (Micro-proxy stateless externo)</option>
              <option value="direct">direct (https://opencode.ai ou gateway próprio)</option>
            </select>

            {settings.transportMode === 'custom-proxy' && (
              <input
                type="url"
                className="input-base mt-2 text-xs"
                placeholder="https://meu-proxy.workers.dev"
                value={settings.customProxyUrl}
                onChange={(e) => settings.setCustomProxyUrl(e.target.value)}
              />
            )}

            {settings.transportMode === 'direct' && (
              <div className="space-y-2 mt-2">
                <input
                  type="url"
                  className="input-base text-xs"
                  placeholder="https://opencode.ai"
                  value={settings.directBaseUrl}
                  onChange={(e) => settings.setDirectBaseUrl(e.target.value)}
                />
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Chamadas diretas do navegador costumam falhar por CORS. Mantenha{' '}
                    <code>server-proxy</code> para usar o servidor Node.js integrado.
                  </span>
                </div>
              </div>
            )}
          </div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleTest}
            disabled={testing || (settings.transportMode !== 'server-proxy' && !settings.apiKey.trim())}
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
