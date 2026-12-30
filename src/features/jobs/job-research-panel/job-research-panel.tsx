import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import { ExternalLink, Globe, Loader2, Search } from 'lucide-react';
import { useState } from 'react';
import { checkWebSearchProvider, researchJobPosting } from '@/services/opencode/job-research';
import { useSettingsStore } from '@/stores/settings-store';
import type { JobPosting, JobResearchReport } from '@/types/domain';

export interface JobResearchPanelProps {
  job: JobPosting;
  report?: JobResearchReport;
}

const PROVIDER_LABELS: Record<string, string> = {
  anthropic: 'Anthropic Claude',
  gemini: 'Google Gemini',
  openai: 'OpenAI ChatGPT',
  opencode: 'OpenCode',
};

export function JobResearchPanel({ job, report }: JobResearchPanelProps) {
  const enableLocalLlm = useSettingsStore((s) => s.ai.local.enableLocalLlm);
  const llmProvider = useSettingsStore((s) => s.ai.api.llmProvider);
  const providerLabel = PROVIDER_LABELS[llmProvider] ?? llmProvider;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<null | string>(null);
  const [costHint, setCostHint] = useState<null | string>(null);

  const handleResearch = async () => {
    setError(null);
    setLoading(true);
    try {
      const provider = await checkWebSearchProvider();
      setCostHint(
        provider.available
          ? `Executando pesquisa web via ${PROVIDER_LABELS[provider.provider ?? llmProvider] ?? providerLabel}…`
          : 'Pesquisa web indisponível no modo LLM local.',
      );
      await researchJobPosting(job);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Erro ao pesquisar informações da vaga via ${providerLabel}.`,
      );
    } finally {
      setLoading(false);
      setCostHint(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Pesquisa da Empresa &amp; Entrevista
          </h2>
          <p className="text-[11px] text-slate-500">
            Glassdoor, LinkedIn, cultura e perguntas prováveis via {providerLabel} (Web Search)
          </p>
        </div>

        <button
          className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
          disabled={loading || enableLocalLlm}
          onClick={handleResearch}
          type="button"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Pesquisando…
            </>
          ) : (
            <>
              <Search className="h-3.5 w-3.5" />
              {report ? 'Atualizar Pesquisa' : 'Pesquisar Vaga'}
            </>
          )}
        </button>
      </div>

      {enableLocalLlm && (
        <p
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          role="note"
        >
          Pesquisa web indisponível enquanto &quot;Habilitar LLM local&quot; estiver ativado.
          Desative o LLM local em <strong>Configurações</strong> para pesquisar a empresa.
        </p>
      )}

      {costHint && (
        <p className="text-xs text-teal-800 bg-teal-50 border border-teal-200 rounded-lg px-3 py-1.5">
          {costHint}
        </p>
      )}

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {error}
        </p>
      )}

      {!report ? (
        <div className={cx(cardStyles(), 'p-5 text-center text-xs text-slate-500')}>
          <Globe className="mx-auto mb-2 h-6 w-6 text-slate-400" />
          Clique em <strong>Pesquisar Vaga</strong> para reunir sinais do Glassdoor, LinkedIn e
          dicas de entrevista com links das fontes.
        </div>
      ) : (
        <div className="space-y-3">
          <div className={cx(cardStyles(), 'p-3.5 space-y-1')}>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Resumo da Empresa
            </h3>
            <p className="text-xs leading-relaxed text-slate-800">{report.companySummary}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className={cx(cardStyles(), 'p-3.5 space-y-2')}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Glassdoor
              </h3>
              <p className="text-xs text-slate-700">{report.glassdoorInsights.summary}</p>
              {report.glassdoorInsights.salarySignals && (
                <p className="text-xs text-emerald-800 bg-emerald-50 rounded px-2 py-1">
                  <strong>Faixa salarial:</strong> {report.glassdoorInsights.salarySignals}
                </p>
              )}
              {report.glassdoorInsights.pros.length > 0 && (
                <div className="text-xs">
                  <strong className="text-emerald-700">Prós:</strong>
                  <ul className="list-disc pl-4 text-slate-700 mt-0.5 space-y-0.5">
                    {report.glassdoorInsights.pros.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}
              {report.glassdoorInsights.cons.length > 0 && (
                <div className="text-xs">
                  <strong className="text-rose-700">Contras:</strong>
                  <ul className="list-disc pl-4 text-slate-700 mt-0.5 space-y-0.5">
                    {report.glassdoorInsights.cons.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className={cx(cardStyles(), 'p-3.5 space-y-2')}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                LinkedIn
              </h3>
              <p className="text-xs text-slate-700">{report.linkedinInsights.summary}</p>
              {report.linkedinInsights.companySizeOrStage && (
                <p className="text-xs text-slate-600">
                  <strong>Porte / Estágio:</strong> {report.linkedinInsights.companySizeOrStage}
                </p>
              )}
              {report.linkedinInsights.recentHighlights.length > 0 && (
                <ul className="list-disc pl-4 text-xs text-slate-700 space-y-0.5">
                  {report.linkedinInsights.recentHighlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className={cx(cardStyles(), 'p-3.5 space-y-2')}>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Preparação para Entrevista
            </h3>
            {report.interviewTips.sampleQuestions.length > 0 && (
              <div className="text-xs">
                <strong>Perguntas prováveis:</strong>
                <ul className="list-disc pl-4 text-slate-700 mt-0.5 space-y-0.5">
                  {report.interviewTips.sampleQuestions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
            {report.interviewTips.preparationChecklist.length > 0 && (
              <div className="text-xs">
                <strong>Checklist:</strong>
                <ul className="list-disc pl-4 text-slate-700 mt-0.5 space-y-0.5">
                  {report.interviewTips.preparationChecklist.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {report.sources.length > 0 && (
            <div className={cx(cardStyles(), 'p-3.5 space-y-1.5')}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Fontes Consultadas ({report.sources.length})
              </h3>
              <ul className="space-y-1 text-xs">
                {report.sources.slice(0, 10).map((s) => (
                  <li className="truncate" key={`${s.url}:${s.title}`}>
                    <a
                      className="inline-flex items-center gap-1 text-teal-700 hover:underline"
                      href={s.url}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{s.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
