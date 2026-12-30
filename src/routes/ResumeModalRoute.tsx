import { useLiveQuery } from 'dexie-react-hooks';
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
import { db } from '@/db/database';
import { InlineDiffController } from '@/features/typst-editor/InlineDiffController';
import { exportPdfBlob, printPdfBytes } from '@/features/typst-editor/pdfExportActions';
import { TypstCodeEditor } from '@/features/typst-editor/TypstCodeEditor';
import { TypstPreviewPane } from '@/features/typst-editor/TypstPreviewPane';
import { useTypstCompiler } from '@/features/typst-editor/useTypstCompiler';
import { VersionHistoryPanel } from '@/features/typst-editor/VersionHistoryPanel';
import { applySurgicalTypstEdit } from '@/services/opencode/surgicalEditor';
import { buildTypstFromPlainText } from '@/services/storage/fileExtractors';
import { updateResumeTypstCode } from '@/services/storage/resumeRepository';
import { createSnapshot } from '@/services/storage/snapshotRepository';
import { lintTypstAccessibility } from '@/services/typst/accessibilityLinter';
import { getTypstEngine } from '@/services/typst/engine';
import { STARTER_TEMPLATES } from '@/services/typst/templates/accessibleStarter';
import type { ResumeSnapshot } from '@/types/domain';

export interface ResumeModalRouteProps {
  asModal?: boolean;
}

export function ResumeModalRoute(_props: ResumeModalRouteProps) {
  const { resumeId } = useParams<{ resumeId: string }>();

  const resume = useLiveQuery(() => (resumeId ? db.resumes.get(resumeId) : undefined), [resumeId]);
  const pdfAsset = useLiveQuery(
    () => (resume?.pdfAssetId ? db.binaryAssets.get(resume.pdfAssetId) : undefined),
    [resume?.pdfAssetId],
  );

  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [selectionText, setSelectionText] = useState('');
  const [viewMode, setViewMode] = useState<'editor' | 'split' | 'preview'>('split');
  const [showOriginalPdf, setShowOriginalPdf] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiRunning, setIsAiRunning] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [proposedCode, setProposedCode] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [comparingSnapshot, setComparingSnapshot] = useState<ResumeSnapshot | null>(null);
  const [snapshotFeedback, setSnapshotFeedback] = useState(false);

  const originalPdfUrl = useMemo(() => {
    if (!pdfAsset?.blob) return null;
    return URL.createObjectURL(pdfAsset.blob);
  }, [pdfAsset?.blob]);

  useEffect(() => {
    return () => {
      if (originalPdfUrl) {
        URL.revokeObjectURL(originalPdfUrl);
      }
    };
  }, [originalPdfUrl]);

  useEffect(() => {
    if (resume) {
      setTitle(resume.title);
      if (resume.typstCode.trim()) {
        setCode(resume.typstCode);
      } else if (resume.plainTextCache.trim()) {
        setCode(buildTypstFromPlainText(resume.title, resume.plainTextCache));
      } else {
        setCode(STARTER_TEMPLATES[0].code);
      }
      setShowOriginalPdf(Boolean(resume.isDraftOnly && resume.pdfAssetId));
    }
  }, [resume?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const { svgPages, diagnostics, isCompiling, durationMs, exportPdf } = useTypstCompiler(code);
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
      typstCode: code,
      source: 'manual',
    });
    setSnapshotFeedback(true);
    setTimeout(() => setSnapshotFeedback(false), 2000);
  };

  const handleRestoreSnapshot = async (snapshot: ResumeSnapshot) => {
    if (!resumeId) return;
    if (code !== snapshot.typstCode) {
      await createSnapshot({
        resumeId,
        typstCode: code,
        source: 'restore',
        label: `Backup antes de reverter para "${snapshot.label}"`,
        skipIfUnchanged: true,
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
          resumeId,
          typstCode: code,
          source: 'ai-prompt',
          label: `Antes da IA: ${aiPrompt.trim().slice(0, 48)}`,
          skipIfUnchanged: true,
        });
      }
      const result = await applySurgicalTypstEdit({
        fullCode: code,
        instruction: aiPrompt.trim(),
        selectionText,
        engine: getTypstEngine(),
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
        <div className="card-surface p-6 text-center space-y-3">
          <h1 className="text-base font-semibold text-slate-900">Currículo não encontrado</h1>
          <p className="text-sm text-slate-600">O currículo solicitado não foi encontrado.</p>
          <Link to="/resumes" className="btn-primary inline-flex no-underline">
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
          <span className="badge-base bg-white text-amber-800 border border-amber-200">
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
              type="button"
              className="btn-ghost text-[11px] py-0.5 px-2 shrink-0"
              onClick={() => setComparingSnapshot(null)}
            >
              Sair do diff
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-hidden">
          {proposedCode !== null || comparingSnapshot !== null ? (
            <InlineDiffController
              originalCode={code}
              proposedCode={proposedCode ?? comparingSnapshot!.typstCode}
              onApplyFinal={async (finalCode) => {
                if (comparingSnapshot && resumeId && finalCode !== code) {
                  await createSnapshot({
                    resumeId,
                    typstCode: code,
                    source: 'restore',
                    label: `Backup antes de aplicar diff de "${comparingSnapshot.label}"`,
                    skipIfUnchanged: true,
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
            />
          ) : (
            <TypstCodeEditor
              value={code}
              onChange={setCode}
              onSelectionChange={setSelectionText}
              compilerDiagnostics={diagnostics}
            />
          )}
        </div>
      </div>

      {/* Inline AI surgical prompt */}
      <form
        onSubmit={handleRunAiPrompt}
        className="border-t border-slate-200 bg-slate-50 px-3 py-2 space-y-1.5"
      >
        {aiError && <p className="text-xs text-rose-700">{aiError}</p>}
        <div className="flex items-center gap-2">
          <input
            type="text"
            className="input-base py-1.5 text-xs flex-1"
            placeholder={
              selectionText
                ? 'Prompt IA na seleção ativa (ex: reescreva com métricas de impacto)…'
                : 'Prompt IA pontual no currículo (ex: adicione seção de certificações)…'
            }
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
          />
          <button
            type="submit"
            className="btn-primary text-xs py-1.5 px-3"
            disabled={isAiRunning || !aiPrompt.trim()}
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
      <div className="flex h-full flex-col bg-[#E8E6DF]">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <FileText className="h-3.5 w-3.5 text-teal-700" />
            PDF Original enviado
          </span>
          <button
            type="button"
            className="btn-secondary text-xs py-1 px-2.5"
            onClick={() => setShowOriginalPdf(false)}
          >
            Ver Preview Typst
          </button>
        </div>
        <iframe
          src={originalPdfUrl}
          title={`PDF original — ${title || resume.title}`}
          className="h-full w-full flex-1 border-0 bg-white"
        />
      </div>
    ) : (
      <div className="flex h-full flex-col overflow-hidden">
        {originalPdfUrl && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1">
            <span className="text-[11px] text-slate-600">Visualizando versão gerada em Typst</span>
            <button
              type="button"
              className="text-[11px] font-medium text-teal-700 hover:underline cursor-pointer"
              onClick={() => setShowOriginalPdf(true)}
            >
              Ver PDF Original
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-hidden">
          <TypstPreviewPane
            svgPages={svgPages}
            isCompiling={isCompiling}
            compileDurationMs={durationMs}
            diagnostics={diagnostics}
            accessibilityIssues={accessibilityIssues}
            onExportPdf={handleExportPdf}
            onPrintPdf={handlePrintPdf}
            isExporting={isExporting}
          />
        </div>
      </div>
    );

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#F6F5F1]">
      {/* Page Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Link to="/resumes" className="btn-ghost p-1.5 shrink-0" aria-label="Voltar para currículos">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-base py-1 text-sm font-medium max-w-md"
            aria-label="Nome do currículo"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('editor')}
              className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer inline-flex items-center gap-1 ${
                viewMode === 'editor' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Editor
            </button>
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer inline-flex items-center gap-1 ${
                viewMode === 'split' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              Split
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer inline-flex items-center gap-1 ${
                viewMode === 'preview' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </button>
          </div>

          <button
            type="button"
            className="btn-secondary text-xs py-1 px-2.5"
            onClick={() => void handleQuickSnapshot()}
            title="Salvar snapshot da versão atual"
          >
            <Camera className="h-3.5 w-3.5" />
            {snapshotFeedback ? 'Salvo!' : 'Snapshot'}
          </button>

          <button
            type="button"
            className={`btn-secondary text-xs py-1 px-2.5 ${
              historyOpen ? 'border-teal-500 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200' : ''
            }`}
            onClick={() => setHistoryOpen((v) => !v)}
          >
            <History className="h-3.5 w-3.5" />
            Histórico
          </button>

          <Link to="/resumes/create?mode=draft" className="btn-secondary text-xs py-1 px-2.5 no-underline">
            <Sparkles className="h-3.5 w-3.5 text-teal-700" />
            Clonar Esboço
          </Link>

          <button type="button" className="btn-primary text-xs py-1 px-2.5" onClick={handleSave}>
            <Save className="h-3.5 w-3.5" />
            {savedFeedback ? 'Salvo!' : 'Salvar'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="min-h-0 flex-1 overflow-hidden flex">
        <div className="min-w-0 flex-1 overflow-hidden">
          {viewMode === 'split' ? (
            <Group orientation="horizontal" className="h-full w-full">
              <Panel defaultSize={52} minSize={28} className="min-w-0 overflow-hidden">
                {editorSection}
              </Panel>
              <Separator aria-label="Redimensionar editor e preview" />
              <Panel defaultSize={48} minSize={28} className="min-w-0 overflow-hidden">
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
              resumeId={resumeId}
              currentCode={code}
              activeDiffSnapshotId={comparingSnapshot?.id ?? null}
              onCompareSnapshot={(snap) => {
                setProposedCode(null);
                setComparingSnapshot(snap);
                if (viewMode === 'preview') setViewMode('split');
              }}
              onRestoreSnapshot={(snap) => void handleRestoreSnapshot(snap)}
              onClose={() => setHistoryOpen(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
