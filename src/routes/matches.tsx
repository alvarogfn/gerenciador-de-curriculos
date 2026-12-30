import { useLiveQuery } from 'dexie-react-hooks';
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
import { AppHeader } from '@/components/layout/AppHeader';
import { ClientOnly } from '@/components/ui/ClientOnly';
import { db } from '@/db/database';
import { evaluateResumeJobMatch } from '@/services/opencode/classifier';
import { isJobFrozen } from '@/services/storage/jobRepository';
import type { JobPosting, MatchEvaluation, ResumeDocument } from '@/types/domain';

function scoreColor(score: number): string {
  if (score >= 80) return '#059669'; // emerald-600
  if (score >= 60) return '#d97706'; // amber-600
  return '#e11d48'; // rose-600
}

function scoreBadgeClass(score: number): string {
  if (score >= 80) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (score >= 60) return 'bg-amber-50 text-amber-800 border-amber-200';
  return 'bg-rose-50 text-rose-800 border-rose-200';
}

function MatchesContent() {
  const navigate = useNavigate();
  const resumes =
    useLiveQuery(
      async () => (await db.resumes.toArray()).sort((a, b) => b.updatedAt - a.updatedAt),
      [],
    ) ?? [];
  const jobs =
    useLiveQuery(
      async () => (await db.jobs.toArray()).sort((a, b) => b.updatedAt - a.updatedAt),
      [],
    ) ?? [];
  const matches = useLiveQuery(() => db.matches.toArray(), []) ?? [];

  const [minScore, setMinScore] = useState(0);
  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [isEvaluatingAll, setIsEvaluatingAll] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  // SVG bipartite layout calculations
  const SVG_WIDTH = 760;
  const LEFT_X = 210;
  const RIGHT_X = 550;
  const ROW_H = 68;
  const PAD_Y = 44;
  const maxNodes = Math.max(resumes.length, jobs.length, 1);
  const SVG_HEIGHT = Math.max(260, PAD_Y * 2 + (maxNodes - 1) * ROW_H + 36);

  const resumePos = useMemo(() => {
    const map = new Map<string, { x: number; y: number; doc: ResumeDocument }>();
    resumes.forEach((doc, idx) => {
      map.set(doc.id, { x: LEFT_X, y: PAD_Y + idx * ROW_H, doc });
    });
    return map;
  }, [resumes]);

  const jobPos = useMemo(() => {
    const map = new Map<string, { x: number; y: number; job: JobPosting }>();
    jobs.forEach((job, idx) => {
      map.set(job.id, { x: RIGHT_X, y: PAD_Y + idx * ROW_H, job });
    });
    return map;
  }, [jobs]);

  const handleEvaluateMissing = async () => {
    if (resumes.length === 0 || jobs.length === 0) return;
    setError(null);
    setIsEvaluatingAll(true);
    try {
      for (const job of jobs) {
        if (isJobFrozen(job)) continue;
        for (const resume of resumes) {
          const id = `${job.id}::${resume.id}`;
          if (!matchById.has(id)) {
            await evaluateResumeJobMatch(job, resume);
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao avaliar pares currículo ↔ vaga.');
    } finally {
      setIsEvaluatingAll(false);
    }
  };

  const handleRecalculateActive = async () => {
    if (!activeMatch) return;
    const job = jobById.get(activeMatch.jobId);
    const resume = resumeById.get(activeMatch.resumeId);
    if (!job || !resume || isJobFrozen(job)) return;
    setError(null);
    setIsRecalculating(true);
    try {
      await evaluateResumeJobMatch(job, resume, { forceRefresh: true });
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
              type="range"
              min={0}
              max={95}
              step={5}
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="w-24 accent-teal-700"
            />
            <span className="min-w-9 font-mono font-semibold text-slate-800">{minScore}%</span>
          </label>

          {(selectedResumeId || selectedJobId) && (
            <button
              type="button"
              className="btn-secondary text-xs py-1 px-2.5"
              onClick={() => {
                setSelectedResumeId(null);
                setSelectedJobId(null);
              }}
            >
              Mostrar todos
            </button>
          )}

          {missingPairsCount > 0 && (
            <button
              type="button"
              className="btn-primary text-xs py-1.5 px-3"
              onClick={handleEvaluateMissing}
              disabled={isEvaluatingAll}
            >
              {isEvaluatingAll ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Avaliando…
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Avaliar {missingPairsCount} par(es)
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {error}
        </p>
      )}

      {resumes.length === 0 || jobs.length === 0 ? (
        <div className="card-surface p-8 text-center space-y-3">
          <Network className="mx-auto h-8 w-8 text-slate-400" />
          <p className="text-sm font-medium text-slate-800">
            Adicione ao menos um currículo e uma vaga para gerar o grafo.
          </p>
          <div className="flex justify-center gap-2">
            <Link to="/resumes/create" className="btn-secondary text-xs no-underline">
              Novo Currículo
            </Link>
            <Link to="/jobs/create" className="btn-primary text-xs no-underline">
              Nova Vaga
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Interactive Bipartite Graph */}
          <div className="card-surface lg:col-span-8 p-4 overflow-x-auto">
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

            <svg
              viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
              className="w-full min-w-[600px] select-none"
              role="img"
              aria-label="Grafo de aderência entre currículos e vagas"
            >
              {/* Curved Edges */}
              {visibleMatches.map((m) => {
                const from = resumePos.get(m.resumeId);
                const to = jobPos.get(m.jobId);
                if (!from || !to) return null;

                const isActive = activeMatch?.id === m.id;
                const stroke = scoreColor(m.scorePercent);
                const midX = (from.x + to.x) / 2;
                const d = `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
                const labelX = midX;
                const labelY = (from.y + to.y) / 2;

                return (
                  <g
                    key={m.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedMatchId(m.id)}
                  >
                    {/* Wide invisible hit target */}
                    <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                    <path
                      d={d}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={isActive ? 4 : Math.max(1.5, m.scorePercent / 28)}
                      strokeOpacity={isActive ? 1 : 0.45}
                      className="transition-all"
                    />
                    <g transform={`translate(${labelX}, ${labelY})`}>
                      <rect
                        x={-20}
                        y={-10}
                        width={40}
                        height={20}
                        rx={10}
                        fill={isActive ? stroke : '#ffffff'}
                        stroke={stroke}
                        strokeWidth={isActive ? 2 : 1}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={10}
                        fontWeight={700}
                        fill={isActive ? '#ffffff' : stroke}
                      >
                        {m.scorePercent}%
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Resume Nodes (Left) */}
              {resumes.map((r) => {
                const pos = resumePos.get(r.id)!;
                const isSelected = selectedResumeId === r.id;
                const isDimmed = selectedResumeId !== null && !isSelected;
                const shortTitle = r.title.length > 24 ? `${r.title.slice(0, 23)}…` : r.title;
                return (
                  <g
                    key={r.id}
                    className="cursor-pointer"
                    opacity={isDimmed ? 0.35 : 1}
                    onClick={() => {
                      setSelectedResumeId(isSelected ? null : r.id);
                      setSelectedJobId(null);
                    }}
                  >
                    <rect
                      x={12}
                      y={pos.y - 20}
                      width={LEFT_X - 18}
                      height={40}
                      rx={10}
                      fill={isSelected ? '#f0fdfa' : '#ffffff'}
                      stroke={isSelected ? '#0f766e' : '#cbd5e1'}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                    <text
                      x={24}
                      y={pos.y}
                      dominantBaseline="central"
                      fontSize={12}
                      fontWeight={600}
                      fill="#0f172a"
                    >
                      {shortTitle}
                    </text>
                    <circle
                      cx={LEFT_X}
                      cy={pos.y}
                      r={6}
                      fill={isSelected ? '#0f766e' : '#14b8a6'}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  </g>
                );
              })}

              {/* Job Nodes (Right) */}
              {jobs.map((j) => {
                const pos = jobPos.get(j.id)!;
                const isSelected = selectedJobId === j.id;
                const isDimmed = selectedJobId !== null && !isSelected;
                const shortTitle = j.title.length > 22 ? `${j.title.slice(0, 21)}…` : j.title;
                const shortCompany = j.company.length > 24 ? `${j.company.slice(0, 23)}…` : j.company;
                return (
                  <g
                    key={j.id}
                    className="cursor-pointer"
                    opacity={isDimmed ? 0.35 : 1}
                    onClick={() => {
                      setSelectedJobId(isSelected ? null : j.id);
                      setSelectedResumeId(null);
                    }}
                  >
                    <rect
                      x={RIGHT_X + 6}
                      y={pos.y - 20}
                      width={SVG_WIDTH - RIGHT_X - 18}
                      height={40}
                      rx={10}
                      fill={isSelected ? '#f8fafc' : '#ffffff'}
                      stroke={isSelected ? '#0f172a' : '#cbd5e1'}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                    <text
                      x={RIGHT_X + 18}
                      y={pos.y - 6}
                      dominantBaseline="central"
                      fontSize={12}
                      fontWeight={600}
                      fill="#0f172a"
                    >
                      {shortTitle}
                    </text>
                    <text
                      x={RIGHT_X + 18}
                      y={pos.y + 9}
                      dominantBaseline="central"
                      fontSize={10}
                      fill="#64748b"
                    >
                      {shortCompany}
                    </text>
                    <circle
                      cx={RIGHT_X}
                      cy={pos.y}
                      r={6}
                      fill={isSelected ? '#0f172a' : '#475569'}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Detail Inspector Panel */}
          <div className="card-surface lg:col-span-4 p-4 space-y-4">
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
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {activeResume.title}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      ↔ {activeJob.title} ({activeJob.company})
                    </div>
                  </div>
                  <span
                    className={`badge-base border text-sm font-bold px-2.5 py-0.5 ${scoreBadgeClass(
                      activeMatch.scorePercent,
                    )}`}
                  >
                    {activeMatch.scorePercent}%
                  </span>
                </div>

                {/* Breakdown bars */}
                <div className="space-y-2">
                  {[
                    { label: 'Skills', val: activeMatch.breakdown.skillsMatch },
                    { label: 'Experiência', val: activeMatch.breakdown.experienceMatch },
                    { label: 'Senioridade', val: activeMatch.breakdown.seniorityMatch },
                    { label: 'Domínio', val: activeMatch.breakdown.domainMatch },
                  ].map((item) => (
                    <div key={item.label} className="space-y-0.5">
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>{item.label}</span>
                        <strong className="text-slate-900">{item.val}%</strong>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${item.val}%`,
                            backgroundColor: scoreColor(item.val),
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {activeMatch.matchedKeywords.length > 0 && (
                  <div>
                    <h3 className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 mb-1">
                      Palavras-chave presentes
                    </h3>
                    <div className="flex flex-wrap gap-1">
                      {activeMatch.matchedKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="badge-base border border-emerald-200 bg-emerald-50 text-emerald-800"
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
                          key={kw}
                          className="badge-base border border-rose-200 bg-rose-50 text-rose-800"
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
                      to={`/jobs/${activeJob.id}`}
                      className="underline font-semibold text-inherit shrink-0"
                    >
                      Gerenciar
                    </Link>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    className="btn-secondary text-xs py-1.5 px-2.5"
                    onClick={handleRecalculateActive}
                    disabled={isRecalculating || activeJobFrozen}
                    title={
                      activeJobFrozen
                        ? 'Desvincule o currículo na vaga para recalcular'
                        : 'Recalcular aderência'
                    }
                  >
                    {isRecalculating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    Recalcular
                  </button>

                  <Link
                    to={`/jobs/${activeJob.id}/resume/${activeResume.id}/reviews`}
                    className="btn-secondary text-xs py-1.5 px-2.5 no-underline"
                  >
                    <FileBarChart2 className="h-3.5 w-3.5" />
                    Relatórios
                  </Link>

                  <button
                    type="button"
                    className="btn-primary text-xs py-1.5 px-3 flex-1"
                    onClick={() =>
                      navigate(`/jobs/${activeJob.id}/tailor?baseResumeId=${activeResume.id}`)
                    }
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
    <div className="flex h-screen flex-col overflow-hidden bg-[#F6F5F1]">
      <ClientOnly
        fallback={
          <div className="flex h-screen items-center justify-center bg-[#F6F5F1] text-sm text-slate-500">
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
