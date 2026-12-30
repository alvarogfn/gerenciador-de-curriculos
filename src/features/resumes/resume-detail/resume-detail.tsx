import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import {
  ArrowLeft,
  Camera,
  Code2,
  Columns2,
  Eye,
  FileText,
  History,
  Loader2,
  Save,
  Send,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { Link, useParams } from 'react-router';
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
import { useBinaryAsset, useResume } from '@/services/storage/hooks';
import { updateResumeTypstCode } from '@/services/storage/resume-repository';
import { createSnapshot } from '@/services/storage/snapshot-repository';
import { STARTER_TEMPLATES } from '@/services/typst/templates/accessible-starter';
import type { ResumeSnapshot } from '@/types/domain';

export interface ResumeModalRouteProps {
  asModal?: boolean;
}

export function ResumeModalRoute(_props: ResumeModalRouteProps) {
  const { resumeId } = useParams<{ resumeId: string }>();

  const resume = useResume(resumeId);
  const pdfAsset = useBinaryAsset(resume?.pdfAssetId);

  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [selectionText, setSelectionText] = useState('');
  const [viewMode, setViewMode] = useState<'editor' | 'preview' | 'split'>('split');
  const [showOriginalPdf, setShowOriginalPdf] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiRunning, setIsAiRunning] = useState(false);
  const [aiError, setAiError] = useState<null | string>(null);
  const [proposedCode, setProposedCode] = useState<null | string>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [comparingSnapshot, setComparingSnapshot] = useState<null | ResumeSnapshot>(null);
  const [snapshotFeedback, setSnapshotFeedback] = useState(false);

  const pdfBlob = pdfAsset?.blob ?? null;
  const originalPdfUrl = useMemo(() => {
    if (!pdfBlob) return null;
    return URL.createObjectURL(pdfBlob);
  }, [pdfBlob]);

  useEffect(() => {
    return () => {
      if (originalPdfUrl) {
        URL.revokeObjectURL(originalPdfUrl);
      }
    };
  }, [originalPdfUrl]);

  useEffect(() => {
    if (!resume) return;
    const timer = window.setTimeout(() => {
      setTitle(resume.title);
      if (resume.typstCode.trim()) {
        setCode(resume.typstCode);
      } else if (resume.plainTextCache.trim()) {
        setCode(buildTypstFromPlainText(resume.title, resume.plainTextCache));
      } else {
        setCode(STARTER_TEMPLATES[0].code);
      }
      setShowOriginalPdf(Boolean(resume.isDraftOnly && resume.pdfAssetId));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [resume?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const { diagnostics, durationMs, exportPdf, isCompiling, svgPages } = useTypstCompiler(code);
  const accessibilityIssues = useMemo(() => lintTypstAccessibility(code), [code]);

  const handleSave = async () => {
    if (!resumeId) return;
    await updateResumeTypstCode(resumeId, code, { title: title.trim() || 'Currículo' });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleQuickSnapshot = async () => {
    if (!resumeId) return;
    await createSnapshot({
      resumeId,
      source: 'manual',
      typstCode: code,
    });
    setSnapshotFeedback(true);
    setTimeout(() => setSnapshotFeedback(false), 2000);
  };

  const handleRestoreSnapshot = async (snapshot: ResumeSnapshot) => {
    if (!resumeId) return;
    if (code !== snapshot.typstCode) {
      await createSnapshot({
        label: `Backup antes de reverter para "${snapshot.label}"`,
        resumeId,
        skipIfUnchanged: true,
        source: 'restore',
        typstCode: code,
      });
    }
    setCode(snapshot.typstCode);
    setProposedCode(null);
    setComparingSnapshot(null);
  };

  const handleRunAiPrompt = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!aiPrompt.trim()) return;
    setIsAiRunning(true);
    setAiError(null);
    try {
      if (resumeId) {
        await createSnapshot({
          label: `Antes da IA: ${aiPrompt.trim().slice(0, 48)}`,
          resumeId,
          skipIfUnchanged: true,
          source: 'ai-prompt',
          typstCode: code,
        });
      }
      const result = await applySurgicalTypstEdit({
        engine: getTypstEngine(),
        fullCode: code,
        instruction: aiPrompt.trim(),
        selectionText,
      });
      setComparingSnapshot(null);
      setProposedCode(result.proposedCode);
      setAiPrompt('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao executar edição IA.');
    } finally {
      setIsAiRunning(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      const pdf = await exportPdf(code);
      const safeBase = (title || 'curriculo').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      exportPdfBlob(pdf.pdfBytes, `${safeBase}.pdf`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao exportar PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintPdf = async () => {
    setIsExporting(true);
    try {
      const pdf = await exportPdf(code);
      printPdfBytes(pdf.pdfBytes);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao preparar PDF para impressão.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!resume) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className={cx(cardStyles(), 'p-6 text-center space-y-3')}>
          <h1 className="text-base font-semibold text-slate-900">Currículo não encontrado</h1>
          <p className="text-sm text-slate-600">O currículo solicitado não foi encontrado.</p>
          <Link
            className={cx(buttonStyles({ variant: 'primary' }), 'inline-flex no-underline')}
            to="/resumes"
          >
            Voltar para Currículos
          </Link>
        </div>
      </div>
    );
  }

  const editorSection = (
    <div className="flex h-full flex-col overflow-hidden bg-white">
      {resume.isDraftOnly && (
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5">
          <span className={cx(badgeStyles(), 'bg-white text-amber-800 border border-amber-200')}>
            Convertendo esboço ({resume.sourceFormat.toUpperCase()})
          </span>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-hidden flex flex-col">
        {comparingSnapshot && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-teal-200 bg-teal-50 px-3 py-1.5 text-xs text-teal-900 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200">
            <span className="truncate">
              Comparando código atual ↔ snapshot <strong>"{comparingSnapshot.label}"</strong> (
              {new Date(comparingSnapshot.createdAt).toLocaleString('pt-BR')})
            </span>
            <button
              className={cx(buttonStyles({ variant: 'ghost' }), 'text-[11px] py-0.5 px-2 shrink-0')}
              onClick={() => setComparingSnapshot(null)}
              type="button"
            >
              Sair do diff
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-hidden">
          {proposedCode !== null || comparingSnapshot !== null ? (
            <InlineDiffController
              onApplyFinal={async (finalCode) => {
                if (comparingSnapshot && resumeId && finalCode !== code) {
                  await createSnapshot({
                    label: `Backup antes de aplicar diff de "${comparingSnapshot.label}"`,
                    resumeId,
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

      {/* Inline AI surgical prompt */}
      <form
        className="border-t border-slate-200 bg-slate-50 px-3 py-2 space-y-1.5"
        onSubmit={handleRunAiPrompt}
      >
        {aiError && <p className="text-xs text-rose-700">{aiError}</p>}
        <div className="flex items-center gap-2">
          <input
            className="input-base py-1.5 text-xs flex-1"
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder={
              selectionText
                ? 'Prompt IA na seleção ativa (ex: reescreva com métricas de impacto)…'
                : 'Prompt IA pontual no currículo (ex: adicione seção de certificações)…'
            }
            type="text"
            value={aiPrompt}
          />
          <button
            className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1.5 px-3')}
            disabled={isAiRunning || !aiPrompt.trim()}
            type="submit"
          >
            {isAiRunning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Editar com IA
          </button>
        </div>
      </form>
    </div>
  );

  const previewSection =
    showOriginalPdf && originalPdfUrl ? (
      <div className="flex h-full flex-col bg-surface-preview">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <FileText className="h-3.5 w-3.5 text-teal-700" />
            PDF Original enviado
          </span>
          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
            onClick={() => setShowOriginalPdf(false)}
            type="button"
          >
            Ver Preview Typst
          </button>
        </div>
        <iframe
          className="h-full w-full flex-1 border-0 bg-white"
          src={originalPdfUrl}
          title={`PDF original — ${title || resume.title}`}
        />
      </div>
    ) : (
      <div className="flex h-full flex-col overflow-hidden">
        {originalPdfUrl && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1">
            <span className="text-[11px] text-slate-600">Visualizando versão gerada em Typst</span>
            <button
              className="text-[11px] font-medium text-teal-700 hover:underline cursor-pointer"
              onClick={() => setShowOriginalPdf(true)}
              type="button"
            >
              Ver PDF Original
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-hidden">
          <TypstPreviewPane
            accessibilityIssues={accessibilityIssues}
            compileDurationMs={durationMs}
            diagnostics={diagnostics}
            isCompiling={isCompiling}
            isExporting={isExporting}
            onExportPdf={handleExportPdf}
            onPrintPdf={handlePrintPdf}
            svgPages={svgPages}
          />
        </div>
      </div>
    );

  return (
    <div className="flex h-full flex-col overflow-hidden bg-surface-page">
      {/* Page Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Link
            aria-label="Voltar para currículos"
            className={cx(buttonStyles({ variant: 'ghost' }), 'p-1.5 shrink-0')}
            to="/resumes"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <input
            aria-label="Nome do currículo"
            className="input-base py-1 text-sm font-medium max-w-md"
            onChange={(e) => setTitle(e.target.value)}
            type="text"
            value={title}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer inline-flex items-center gap-1 ${
                viewMode === 'editor' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white'
              }`}
              onClick={() => setViewMode('editor')}
              type="button"
            >
              <Code2 className="h-3.5 w-3.5" />
              Editor
            </button>
            <button
              className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer inline-flex items-center gap-1 ${
                viewMode === 'split' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white'
              }`}
              onClick={() => setViewMode('split')}
              type="button"
            >
              <Columns2 className="h-3.5 w-3.5" />
              Split
            </button>
            <button
              className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer inline-flex items-center gap-1 ${
                viewMode === 'preview' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white'
              }`}
              onClick={() => setViewMode('preview')}
              type="button"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </button>
          </div>

          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
            onClick={() => void handleQuickSnapshot()}
            title="Salvar snapshot da versão atual"
            type="button"
          >
            <Camera className="h-3.5 w-3.5" />
            {snapshotFeedback ? 'Salvo!' : 'Snapshot'}
          </button>

          <button
            className={`${buttonStyles({ variant: 'secondary' })} text-xs py-1 px-2.5 ${
              historyOpen
                ? 'border-teal-500 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200'
                : ''
            }`}
            onClick={() => setHistoryOpen((v) => !v)}
            type="button"
          >
            <History className="h-3.5 w-3.5" />
            Histórico
          </button>

          <Link
            className={cx(
              buttonStyles({ variant: 'secondary' }),
              'text-xs py-1 px-2.5 no-underline',
            )}
            to="/resumes/create?mode=draft"
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-700" />
            Clonar Esboço
          </Link>

          <button
            className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1 px-2.5')}
            onClick={handleSave}
            type="button"
          >
            <Save className="h-3.5 w-3.5" />
            {savedFeedback ? 'Salvo!' : 'Salvar'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="min-h-0 flex-1 overflow-hidden flex">
        <div className="min-w-0 flex-1 overflow-hidden">
          {viewMode === 'split' ? (
            <Group className="h-full w-full" orientation="horizontal">
              <Panel className="min-w-0 overflow-hidden" defaultSize={52} minSize={28}>
                {editorSection}
              </Panel>
              <Separator aria-label="Redimensionar editor e preview" />
              <Panel className="min-w-0 overflow-hidden" defaultSize={48} minSize={28}>
                {previewSection}
              </Panel>
            </Group>
          ) : viewMode === 'editor' ? (
            editorSection
          ) : (
            previewSection
          )}
        </div>

        {historyOpen && resumeId && (
          <div className="w-72 shrink-0 overflow-hidden">
            <VersionHistoryPanel
              activeDiffSnapshotId={comparingSnapshot?.id ?? null}
              currentCode={code}
              onClose={() => setHistoryOpen(false)}
              onCompareSnapshot={(snap) => {
                setProposedCode(null);
                setComparingSnapshot(snap);
                if (viewMode === 'preview') setViewMode('split');
              }}
              onRestoreSnapshot={(snap) => void handleRestoreSnapshot(snap)}
              resumeId={resumeId}
            />
          </div>
        )}
      </div>
    </div>
  );
}
