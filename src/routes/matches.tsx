import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import {
  Briefcase,
  FileBarChart2,
  FileCode2,
  Loader2,
  Lock,
  Network,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { BipartiteGraph, type BipartiteEdge, type BipartiteNode } from 'libraries/bipartite-graph';
import { AppHeader } from '@/components/layout/app-header/app-header';
import { ClientOnly } from '@/components/ui/client-only/client-only';
import { evaluateResumeJobMatch, type MatchEvaluationMode } from '@/services/opencode/classifier';
import { useJobs, useMatches, useResumes } from '@/services/storage/hooks';
import { isJobFrozen } from '@/services/storage/job-repository';
import type { MatchEvaluation } from '@/types/domain';

function scoreColor(score: number): string {
  if (score >= 80) return '#059669';
  if (score >= 60) return '#d97706';
  return '#e11d48';
}

function scoreBadgeClass(score: number): string {
  if (score >= 80) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (score >= 60) return 'bg-amber-50 text-amber-800 border-amber-200';
  return 'bg-rose-50 text-rose-800 border-rose-200';
}

function MatchesContent() {
  const navigate = useNavigate();
  const resumes = useResumes();
  const jobs = useJobs();
  const matches = useMatches();

  const [minScore, setMinScore] = useState(0);
  const [selectedResumeId, setSelectedResumeId] = useState<null | string>(null);
  const [selectedJobId, setSelectedJobId] = useState<null | string>(null);
  const [selectedMatchId, setSelectedMatchId] = useState<null | string>(null);
  const [isEvaluatingAll, setIsEvaluatingAll] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [error, setError] = useState<null | string>(null);

  const visibleMatches = useMemo(() => {
    return matches.filter((m) => {
      if (m.scorePercent < minScore) return false;
      if (selectedResumeId && m.resumeId !== selectedResumeId) return false;
      if (selectedJobId && m.jobId !== selectedJobId) return false;
      return true;
    });
  }, [matches, minScore, selectedResumeId, selectedJobId]);

  const matchById = useMemo(() => new Map(matches.map((m) => [m.id, m])), [matches]);
  const resumeById = useMemo(() => new Map(resumes.map((r) => [r.id, r])), [resumes]);
  const jobById = useMemo(() => new Map(jobs.map((j) => [j.id, j])), [jobs]);

  const activeMatch: MatchEvaluation | null = useMemo(() => {
    if (selectedMatchId) {
      return matchById.get(selectedMatchId) ?? null;
    }
    return [...visibleMatches].sort((a, b) => b.scorePercent - a.scorePercent)[0] ?? null;
  }, [selectedMatchId, matchById, visibleMatches]);

  const leftNodes = useMemo<BipartiteNode[]>(
    () => resumes.map((r) => ({ id: r.id, title: r.title })),
    [resumes],
  );

  const rightNodes = useMemo<BipartiteNode[]>(
    () => jobs.map((j) => ({ id: j.id, subtitle: j.company, title: j.title })),
    [jobs],
  );

  const graphEdges = useMemo<BipartiteEdge[]>(
    () =>
      visibleMatches.map((m) => ({
        color: scoreColor(m.scorePercent),
        fromId: m.resumeId,
        id: m.id,
        label: `${m.scorePercent}%`,
        toId: m.jobId,
        weight: m.scorePercent,
      })),
    [visibleMatches],
  );

  const handleEvaluateMissing = async (mode: MatchEvaluationMode = 'classifier') => {
    if (resumes.length === 0 || jobs.length === 0) return;
    setError(null);
    setIsEvaluatingAll(true);
    try {
      const tasks: Promise<unknown>[] = [];
      for (const job of jobs) {
        if (isJobFrozen(job)) continue;
        for (const resume of resumes) {
          const id = `${job.id}::${resume.id}`;
          if (!matchById.has(id)) {
            tasks.push(evaluateResumeJobMatch(job, resume, { mode }));
          }
        }
      }
      await Promise.all(tasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao avaliar pares currículo ↔ vaga.');
    } finally {
      setIsEvaluatingAll(false);
    }
  };

  const handleRecalculateActive = async (mode: MatchEvaluationMode) => {
    if (!activeMatch) return;
    const job = jobById.get(activeMatch.jobId);
    const resume = resumeById.get(activeMatch.resumeId);
    if (!job || !resume || isJobFrozen(job)) return;
    setError(null);
    setIsRecalculating(true);
    try {
      await evaluateResumeJobMatch(job, resume, { forceRefresh: true, mode });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao recalcular aderência.');
    } finally {
      setIsRecalculating(false);
    }
  };

  const unfrozenJobs = jobs.filter((j) => !isJobFrozen(j));
  const missingPairsCount = unfrozenJobs.reduce((acc, job) => {
    return acc + resumes.filter((r) => !matchById.has(`${job.id}::${r.id}`)).length;
  }, 0);
  const activeResume = activeMatch ? resumeById.get(activeMatch.resumeId) : undefined;
  const activeJob = activeMatch ? jobById.get(activeMatch.jobId) : undefined;
  const activeJobFrozen = isJobFrozen(activeJob);
  const activeIsClassifierOnly = Boolean(activeMatch?.modelUsed.startsWith('classifier:'));
  const activeModeLabel = !activeMatch
    ? ''
    : activeMatch.modelUsed.startsWith('classifier:')
      ? 'Classificador'
      : activeMatch.modelUsed.startsWith('llm:')
        ? 'LLM'
        : activeMatch.modelUsed.startsWith('both:')
          ? 'Classificador + LLM'
          : 'Avaliação';

  return (
    <div className="page-container p-4 sm:p-6 space-y-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Network className="h-5 w-5 text-teal-700" />
            Grafo de Aderência
          </h1>
          <p className="text-xs text-slate-500">
            Visualize conexões entre currículos e vagas. Clique em um nó ou linha para ver detalhes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <span>Mínimo:</span>
            <input
              className="w-24 accent-teal-700"
              max={95}
              min={0}
              onChange={(e) => setMinScore(Number(e.target.value))}
              step={5}
              type="range"
              value={minScore}
            />
            <span className="min-w-9 font-mono font-semibold text-slate-800">{minScore}%</span>
          </label>

          {(selectedResumeId || selectedJobId) && (
            <button
              className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
              onClick={() => {
                setSelectedResumeId(null);
                setSelectedJobId(null);
              }}
              type="button"
            >
              Mostrar todos
            </button>
          )}

          {missingPairsCount > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1.5 px-3')}
                disabled={isEvaluatingAll}
                onClick={() => void handleEvaluateMissing('classifier')}
                title="Avalia usando somente o modelo de classificação (rápido e previsível)"
                type="button"
              >
                {isEvaluatingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Classificar aderência ({missingPairsCount})
              </button>
              <button
                className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1.5 px-2.5')}
                disabled={isEvaluatingAll}
                onClick={() => void handleEvaluateMissing('llm')}
                title="Gera relatório detalhado usando somente o modelo LLM"
                type="button"
              >
                Gerar relatório (LLM)
              </button>
              <button
                className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1.5 px-2.5')}
                disabled={isEvaluatingAll}
                onClick={() => void handleEvaluateMissing('both')}
                title="Executa classificador e LLM juntos"
                type="button"
              >
                Avaliar ambos
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {error}
        </p>
      )}

      {resumes.length === 0 || jobs.length === 0 ? (
        <div className={cx(cardStyles(), 'p-8 text-center space-y-3')}>
          <Network className="mx-auto h-8 w-8 text-slate-400" />
          <p className="text-sm font-medium text-slate-800">
            Adicione ao menos um currículo e uma vaga para gerar o grafo.
          </p>
          <div className="flex justify-center gap-2">
            <Link
              className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs no-underline')}
              to="/resumes/create"
            >
              Novo Currículo
            </Link>
            <Link
              className={cx(buttonStyles({ variant: 'primary' }), 'text-xs no-underline')}
              to="/jobs/create"
            >
              Nova Vaga
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Interactive Bipartite Graph */}
          <div className={cx(cardStyles(), 'lg:col-span-8 p-4 overflow-x-auto')}>
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500 px-2">
              <span className="inline-flex items-center gap-1.5">
                <FileCode2 className="h-3.5 w-3.5 text-teal-700" />
                Currículos ({resumes.length})
              </span>
              <span className="inline-flex items-center gap-1.5">
                Vagas ({jobs.length})
                <Briefcase className="h-3.5 w-3.5 text-slate-600" />
              </span>
            </div>

            <BipartiteGraph
              activeEdgeId={activeMatch?.id ?? null}
              ariaLabel="Grafo de aderência entre currículos e vagas"
              edges={graphEdges}
              leftNodes={leftNodes}
              onSelectEdge={(edgeId) => setSelectedMatchId(edgeId)}
              onSelectLeft={(id) => {
                setSelectedResumeId((prev) => (prev === id ? null : id));
                setSelectedJobId(null);
              }}
              onSelectRight={(id) => {
                setSelectedJobId((prev) => (prev === id ? null : id));
                setSelectedResumeId(null);
              }}
              rightNodes={rightNodes}
              selectedLeftId={selectedResumeId}
              selectedRightId={selectedJobId}
            />
          </div>

          {/* Detail Inspector Panel */}
          <div className={cx(cardStyles(), 'lg:col-span-4 p-4 space-y-4')}>
            {!activeMatch || !activeResume || !activeJob ? (
              <div className="flex h-full min-h-56 flex-col items-center justify-center text-center text-xs text-slate-500 space-y-2">
                <p>Nenhuma conexão avaliada para o filtro atual.</p>
                {missingPairsCount > 0 && (
                  <p>
                    Clique em <strong>Avaliar pares</strong> acima para gerar as análises de
                    aderência.
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="min-w-0 space-y-1">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {activeResume.title}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      ↔ {activeJob.title} ({activeJob.company})
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span
                        className={cx(
                          badgeStyles(),
                          'border border-slate-200 bg-slate-50 text-[10px] font-medium text-slate-700',
                        )}
                      >
                        {activeModeLabel}
                      </span>
                      <span
                        className="max-w-44 truncate font-mono text-[10px] text-slate-400"
                        title={activeMatch.modelUsed}
                      >
                        {activeMatch.modelUsed}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`${badgeStyles()} border text-sm font-bold px-2.5 py-0.5 ${scoreBadgeClass(
                      activeMatch.scorePercent,
                    )}`}
                  >
                    {activeMatch.scorePercent}%
                  </span>
                </div>

                {activeIsClassifierOnly ? (
                  <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                    Avaliação feita apenas pelo <strong>classificador</strong> (aderência absoluta à
                    vaga). Clique em <strong>Relatório (LLM)</strong> abaixo para gerar breakdown,
                    palavras-chave e sugestões no estilo Gupy/Indeed/Mindsight/Monday.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {[
                      { label: 'Skills', val: activeMatch.breakdown.skillsMatch },
                      { label: 'Experiência', val: activeMatch.breakdown.experienceMatch },
                      { label: 'Senioridade', val: activeMatch.breakdown.seniorityMatch },
                      { label: 'Domínio', val: activeMatch.breakdown.domainMatch },
                    ].map((item) => (
                      <div className="space-y-0.5" key={item.label}>
                        <div className="flex justify-between text-xs text-slate-600">
                          <span>{item.label}</span>
                          <strong className="text-slate-900">{item.val}%</strong>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              backgroundColor: scoreColor(item.val),
                              width: `${item.val}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeMatch.matchedKeywords.length > 0 && (
                  <div>
                    <h3 className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 mb-1">
                      Palavras-chave presentes
                    </h3>
                    <div className="flex flex-wrap gap-1">
                      {activeMatch.matchedKeywords.map((kw) => (
                        <span
                          className={cx(
                            badgeStyles(),
                            'border border-emerald-200 bg-emerald-50 text-emerald-800',
                          )}
                          key={kw}
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {activeMatch.missingKeywords.length > 0 && (
                  <div>
                    <h3 className="text-[11px] font-semibold uppercase tracking-wide text-rose-700 mb-1">
                      Lacunas identificadas
                    </h3>
                    <div className="flex flex-wrap gap-1">
                      {activeMatch.missingKeywords.map((kw) => (
                        <span
                          className={cx(
                            badgeStyles(),
                            'border border-rose-200 bg-rose-50 text-rose-800',
                          )}
                          key={kw}
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {activeMatch.suggestions.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Sugestões de melhoria
                    </h3>
                    <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                      {activeMatch.suggestions.slice(0, 4).map((s) => (
                        <li key={s.id}>
                          <strong>{s.title}:</strong> {s.rationale}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeJobFrozen && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-2 text-[11px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      Vaga congelada (currículo vinculado)
                    </span>
                    <Link
                      className="underline font-semibold text-inherit shrink-0"
                      to={`/jobs/${activeJob.id}`}
                    >
                      Gerenciar
                    </Link>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                  <button
                    className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1.5 px-2.5')}
                    disabled={isRecalculating || activeJobFrozen}
                    onClick={() => void handleRecalculateActive('classifier')}
                    title={
                      activeJobFrozen
                        ? 'Desvincule o currículo na vaga para recalcular'
                        : 'Classificar usando somente o classificador'
                    }
                    type="button"
                  >
                    {isRecalculating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    Classificar
                  </button>
                  <button
                    className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1.5 px-2.5')}
                    disabled={isRecalculating || activeJobFrozen}
                    onClick={() => void handleRecalculateActive('llm')}
                    title={
                      activeJobFrozen
                        ? 'Desvincule o currículo na vaga para recalcular'
                        : 'Gerar relatório usando somente o LLM'
                    }
                    type="button"
                  >
                    Relatório (LLM)
                  </button>
                  <button
                    className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1.5 px-2.5')}
                    disabled={isRecalculating || activeJobFrozen}
                    onClick={() => void handleRecalculateActive('both')}
                    title={
                      activeJobFrozen
                        ? 'Desvincule o currículo na vaga para recalcular'
                        : 'Executar classificador e LLM juntos'
                    }
                    type="button"
                  >
                    Ambos
                  </button>

                  <Link
                    className={cx(
                      buttonStyles({ variant: 'secondary' }),
                      'text-xs py-1.5 px-2.5 no-underline',
                    )}
                    to={`/jobs/${activeJob.id}/resume/${activeResume.id}/reviews`}
                  >
                    <FileBarChart2 className="h-3.5 w-3.5" />
                    Relatórios
                  </Link>

                  <button
                    className={cx(
                      buttonStyles({ variant: 'primary' }),
                      'text-xs py-1.5 px-3 flex-1',
                    )}
                    onClick={() =>
                      navigate(`/jobs/${activeJob.id}/tailor?baseResumeId=${activeResume.id}`)
                    }
                    type="button"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Gerar Currículo
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MatchesRoute() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface-page">
      <ClientOnly
        fallback={
          <div className="flex h-screen items-center justify-center bg-surface-page text-sm text-slate-500">
            Carregando grafo de aderência…
          </div>
        }
      >
        <AppHeader />
        <main className="min-h-0 flex-1 overflow-auto">
          <MatchesContent />
        </main>
      </ClientOnly>
    </div>
  );
}
