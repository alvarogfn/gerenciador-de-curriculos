import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  History,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { compileAndSaveTailoredResume } from '@/features/tailor/compile-and-save';
import { ReevaluateMatchBar } from '@/features/tailor/reevaluate-match-bar/reevaluate-match-bar';
import { TailorPromptBar } from '@/features/tailor/tailor-prompt-bar/tailor-prompt-bar';
import {
  getTypstEngine,
  lintTypstAccessibility,
  TypstPreviewPane,
  useTypstCompiler,
} from 'libraries/typst';
import { InlineDiffController } from '@/features/typst-editor/inline-diff-controller/inline-diff-controller';
import { exportPdfBlob, printPdfBytes } from '@/features/typst-editor/pdf-export-actions';
import { TypstCodeEditor } from '@/features/typst-editor/typst-code-editor/typst-code-editor';
import { VersionHistoryPanel } from '@/features/typst-editor/version-history-panel/version-history-panel';
import { applySurgicalTypstEdit } from '@/services/opencode/surgical-editor';
import { buildTypstFromPlainText } from 'libraries/document-extractor';
import { useJob, useMatchesByJob, useResumes } from '@/services/storage/hooks';
import { createSnapshot } from '@/services/storage/snapshot-repository';
import { STARTER_TEMPLATES } from '@/services/typst/templates/accessible-starter';
import type { MatchEvaluation, ResumeDocument, ResumeSnapshot } from '@/types/domain';

export function TailorWorkspacePage() {
  const { jobId } = useParams<{ jobId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const job = useJob(jobId);
  const resumes = useResumes();
  const cachedMatches = useMatchesByJob(jobId);

  const baseResumeId = searchParams.get('baseResumeId') ?? resumes[0]?.id ?? '';
  const baseResume: ResumeDocument | undefined =
    resumes.find((r) => r.id === baseResumeId) ?? resumes[0];

  const [code, setCode] = useState('');
  const [selectionText, setSelectionText] = useState('');
  const [prompt, setPrompt] = useState('');
  const [isAiRunning, setIsAiRunning] = useState(false);
  const [aiError, setAiError] = useState<null | string>(null);
  const [proposedCode, setProposedCode] = useState<null | string>(null);
  const [liveMatch, setLiveMatch] = useState<MatchEvaluation | null>(null);
  const [previousScore, setPreviousScore] = useState<null | number>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<null | string>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [comparingSnapshot, setComparingSnapshot] = useState<null | ResumeSnapshot>(null);
  const [snapshotFeedback, setSnapshotFeedback] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (baseResume) {
        if (baseResume.typstCode.trim()) {
          setCode(baseResume.typstCode);
        } else if (baseResume.plainTextCache.trim()) {
          setCode(buildTypstFromPlainText(baseResume.title, baseResume.plainTextCache));
        } else {
          setCode(STARTER_TEMPLATES[0].code);
        }
        const cached = cachedMatches.find((m) => m.resumeId === baseResume.id) ?? null;
        setLiveMatch(cached);
        setPreviousScore(cached?.scorePercent ?? null);
      } else {
        setCode((current) => current || STARTER_TEMPLATES[0].code);
      }
    }, 0);
    return () => window.clearTimeout(timer);
    // Reset only when selected baseResume changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseResume?.id]);

  const { diagnostics, durationMs, exportPdf, isCompiling, svgPages } = useTypstCompiler(code);
  const accessibilityIssues = useMemo(() => lintTypstAccessibility(code), [code]);
  const a11yErrors = accessibilityIssues.filter((i) => i.severity === 'error');

  const handleQuickSnapshot = async () => {
    if (!baseResume?.id) return;
    await createSnapshot({
      resumeId: baseResume.id,
      source: 'manual',
      typstCode: code,
    });
    setSnapshotFeedback(true);
    setTimeout(() => setSnapshotFeedback(false), 2000);
  };

  const handleRestoreSnapshot = async (snapshot: ResumeSnapshot) => {
    if (!baseResume?.id) return;
    if (code !== snapshot.typstCode) {
      await createSnapshot({
        label: `Backup antes de reverter para "${snapshot.label}"`,
        resumeId: baseResume.id,
        skipIfUnchanged: true,
        source: 'restore',
        typstCode: code,
      });
    }
    setCode(snapshot.typstCode);
    setProposedCode(null);
    setComparingSnapshot(null);
  };

  const handleRunPrompt = async (customInstruction?: string) => {
    const instruction = (customInstruction ?? prompt).trim();
    if (!instruction || !job) return;
    setIsAiRunning(true);
    setAiError(null);
    try {
      if (baseResume?.id) {
        await createSnapshot({
          label: `Antes da IA: ${instruction.slice(0, 48)}`,
          resumeId: baseResume.id,
          skipIfUnchanged: true,
          source: 'ai-prompt',
          typstCode: code,
        });
      }
      const result = await applySurgicalTypstEdit({
        engine: getTypstEngine(),
        fullCode: code,
        instruction,
        jobContext: `${job.title} — ${job.company}\n${job.description}`,
        selectionText,
      });
      setComparingSnapshot(null);
      setProposedCode(result.proposedCode);
      setPrompt('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao executar edição pontual.');
    } finally {
      setIsAiRunning(false);
    }
  };

  const handleCompileAndSave = async () => {
    if (!job) return;
    setSaveError(null);
    setIsSaving(true);
    try {
      await compileAndSaveTailoredResume({
        baseTemplateResumeId: baseResume?.id,
        job,
        typstCode: code,
      });
      navigate('/');
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Erro ao compilar e salvar o currículo final.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (!job) {
    return (
      <div className="flex h-screen items-center justify-center bg-surface-page p-6">
        <div className={cx(cardStyles(), 'max-w-md p-6 text-center space-y-3')}>
          <h1 className="text-base font-semibold text-slate-900">Vaga não encontrada</h1>
          <p className="text-xs text-slate-600">
            Volte ao painel principal e selecione uma vaga cadastrada para abrir o Estúdio.
          </p>
          <Link className={cx(buttonStyles({ variant: 'primary' }), 'inline-flex')} to="/">
            Voltar ao Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface-page">
      {/* Studio Top Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            aria-label="Voltar ao dashboard"
            className={cx(buttonStyles({ variant: 'ghost' }), 'p-1.5')}
            to="/"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-slate-900">
              Estúdio sob Medida: {job.title}
            </h1>
            <p className="truncate text-xs text-slate-500">
              {job.company}
              {baseResume ? ` · Base: ${baseResume.title}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {a11yErrors.length > 0 && (
            <span
              className={cx(badgeStyles(), 'bg-amber-50 text-amber-800 border border-amber-200')}
              title="Corrija antes de exportar para conformidade PDF/UA-1 estrita"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {a11yErrors.length} alerta(s) A11y
            </span>
          )}

          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1.5 px-2.5')}
            disabled={!baseResume?.id}
            onClick={() => void handleQuickSnapshot()}
            title="Salvar snapshot da versão atual"
            type="button"
          >
            <Camera className="h-3.5 w-3.5" />
            {snapshotFeedback ? 'Snapshot salvo!' : 'Snapshot'}
          </button>

          <button
            className={`${buttonStyles({ variant: 'secondary' })} text-xs py-1.5 px-2.5 ${
              historyOpen
                ? 'border-teal-500 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200'
                : ''
            }`}
            disabled={!baseResume?.id}
            onClick={() => setHistoryOpen((v) => !v)}
            type="button"
          >
            <History className="h-3.5 w-3.5" />
            Histórico
          </button>

          <button
            className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1.5 px-3.5')}
            disabled={isSaving}
            onClick={handleCompileAndSave}
            type="button"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Compilando e Salvando…
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Compilar e Salvar
              </>
            )}
          </button>
        </div>
      </header>

      {saveError && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800">
          {saveError}
        </div>
      )}

      {/* 3-Column Resizable Workspace (RF-11) */}
      <main className="min-h-0 flex-1 overflow-hidden">
        <Group className="h-full w-full" orientation="horizontal">
          {/* Left Column (25%): Job + Keywords + Clickable Suggestions */}
          <Panel className="min-w-0 overflow-hidden bg-white" defaultSize={25} minSize={18}>
            <div className="flex h-full flex-col overflow-auto p-3.5 space-y-4">
              {resumes.length > 0 && (
                <div>
                  <label
                    className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1"
                    htmlFor="base-resume-select"
                  >
                    Currículo-base
                  </label>
                  <select
                    className="input-base py-1.5 text-xs"
                    id="base-resume-select"
                    onChange={(e) => setSearchParams({ baseResumeId: e.target.value })}
                    value={baseResume?.id ?? ''}
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Descrição da Vaga
                </h2>
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  {job.description}
                </p>
              </div>

              {liveMatch && (
                <>
                  {liveMatch.matchedKeywords.length > 0 && (
                    <div>
                      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 mb-1.5">
                        Palavras-chave presentes
                      </h3>
                      <div className="flex flex-wrap gap-1">
                        {liveMatch.matchedKeywords.map((kw) => (
                          <span
                            className={cx(
                              badgeStyles(),
                              'bg-emerald-50 text-emerald-800 border border-emerald-200',
                            )}
                            key={kw}
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {liveMatch.missingKeywords.length > 0 && (
                    <div>
                      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-rose-700 mb-1.5">
                        Palavras-chave ausentes
                      </h3>
                      <div className="flex flex-wrap gap-1">
                        {liveMatch.missingKeywords.map((kw) => (
                          <button
                            className={cx(
                              badgeStyles(),
                              'cursor-pointer bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100',
                            )}
                            key={kw}
                            onClick={() =>
                              setPrompt(
                                `Incorpore de forma natural e honesta a competência "${kw}" se compatível com a experiência existente.`,
                              )
                            }
                            title="Clique para enviar ao prompt do editor"
                            type="button"
                          >
                            + {kw}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {liveMatch.suggestions.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Sugestões clicáveis
                      </h3>
                      {liveMatch.suggestions.map((s) => (
                        <button
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-left transition-colors hover:border-teal-400 hover:bg-teal-50/40 cursor-pointer"
                          key={s.id}
                          onClick={() => setPrompt(s.suggestedPrompt)}
                          type="button"
                        >
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                            <Sparkles className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                            <span className="truncate">{s.title}</span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-600 leading-snug">
                            {s.rationale}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </Panel>

          <Separator aria-label="Redimensionar vaga e editor" />

          {/* Middle Column (42%): CodeMirror + Diff Inline (top) & Prompt LLM (bottom) */}
          <Panel className="min-w-0 overflow-hidden bg-white" defaultSize={42} minSize={26}>
            <div className="flex h-full flex-col overflow-hidden">
              <div className="min-h-0 flex-1 overflow-hidden flex flex-col">
                {comparingSnapshot && (
                  <div className="flex shrink-0 items-center justify-between gap-2 border-b border-teal-200 bg-teal-50 px-3 py-1.5 text-xs text-teal-900 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200">
                    <span className="truncate">
                      Comparando atual ↔ <strong>"{comparingSnapshot.label}"</strong>
                    </span>
                    <button
                      className={cx(
                        buttonStyles({ variant: 'ghost' }),
                        'text-[11px] py-0.5 px-2 shrink-0',
                      )}
                      onClick={() => setComparingSnapshot(null)}
                      type="button"
                    >
                      Sair
                    </button>
                  </div>
                )}
                <div className="min-h-0 flex-1 overflow-hidden">
                  {proposedCode !== null || comparingSnapshot !== null ? (
                    <InlineDiffController
                      onApplyFinal={async (finalCode) => {
                        if (comparingSnapshot && baseResume?.id && finalCode !== code) {
                          await createSnapshot({
                            label: `Backup antes de aplicar diff de "${comparingSnapshot.label}"`,
                            resumeId: baseResume.id,
                            skipIfUnchanged: true,
                            source: 'restore',
                            typstCode: code,
                          });
                        }
                        setCode(finalCode);
                        setProposedCode(null);
                        setComparingSnapshot(null);
                      }}
                      onCancel={() => {
                        setProposedCode(null);
                        setComparingSnapshot(null);
                      }}
                      originalCode={code}
                      proposedCode={proposedCode ?? comparingSnapshot!.typstCode}
                    />
                  ) : (
                    <TypstCodeEditor
                      compilerDiagnostics={diagnostics}
                      onChange={setCode}
                      onSelectionChange={setSelectionText}
                      value={code}
                    />
                  )}
                </div>
              </div>

              <TailorPromptBar
                error={aiError}
                hasSelection={Boolean(selectionText.trim())}
                isLoading={isAiRunning}
                onPromptChange={setPrompt}
                onSubmit={() => void handleRunPrompt()}
                prompt={prompt}
              />
            </div>
          </Panel>

          <Separator aria-label="Redimensionar editor e preview" />

          {/* Right Column (33%): Reevaluate Match Bar (RF-12) + Live SVG Preview */}
          <Panel className="min-w-0 overflow-hidden" defaultSize={33} minSize={22}>
            <div className="flex h-full flex-col overflow-hidden">
              {baseResume && (
                <ReevaluateMatchBar
                  baseResume={baseResume}
                  currentMatch={liveMatch}
                  currentTypstCode={code}
                  job={job}
                  onEvaluated={(next) => {
                    setPreviousScore(liveMatch?.scorePercent ?? next.scorePercent);
                    setLiveMatch(next);
                  }}
                  previousScore={previousScore}
                />
              )}

              <div className="min-h-0 flex-1 overflow-hidden">
                <TypstPreviewPane
                  accessibilityIssues={accessibilityIssues}
                  compileDurationMs={durationMs}
                  diagnostics={diagnostics}
                  isCompiling={isCompiling}
                  isExporting={isExporting}
                  onExportPdf={async () => {
                    setIsExporting(true);
                    try {
                      const pdf = await exportPdf(code);
                      exportPdfBlob(pdf.pdfBytes, `curriculo-${job.title}.pdf`);
                    } finally {
                      setIsExporting(false);
                    }
                  }}
                  onPrintPdf={async () => {
                    setIsExporting(true);
                    try {
                      const pdf = await exportPdf(code);
                      printPdfBytes(pdf.pdfBytes);
                    } finally {
                      setIsExporting(false);
                    }
                  }}
                  svgPages={svgPages}
                />
              </div>
            </div>
          </Panel>
        </Group>

        {historyOpen && baseResume?.id && (
          <div className="fixed inset-y-0 right-0 z-40 w-72 shadow-2xl">
            <VersionHistoryPanel
              activeDiffSnapshotId={comparingSnapshot?.id ?? null}
              currentCode={code}
              onClose={() => setHistoryOpen(false)}
              onCompareSnapshot={(snap) => {
                setProposedCode(null);
                setComparingSnapshot(snap);
              }}
              onRestoreSnapshot={(snap) => void handleRestoreSnapshot(snap)}
              resumeId={baseResume.id}
            />
          </div>
        )}
      </main>
    </div>
  );
}
