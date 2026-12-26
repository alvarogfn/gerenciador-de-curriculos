import { useLiveQuery } from 'dexie-react-hooks';
import { Columns2, Eye, Loader2, Save, Send, Sparkles, Code2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { useNavigate, useParams } from 'react-router';
import { ModalRouteDialog } from '@/components/ui/ModalRouteDialog';
import { db } from '@/db/database';
import { CloneFromDraftDialog } from '@/features/resumes/CloneFromDraftDialog';
import { InlineDiffController } from '@/features/typst-editor/InlineDiffController';
import { exportPdfBlob, printPdfBytes } from '@/features/typst-editor/pdfExportActions';
import { TypstCodeEditor } from '@/features/typst-editor/TypstCodeEditor';
import { TypstPreviewPane } from '@/features/typst-editor/TypstPreviewPane';
import { useTypstCompiler } from '@/features/typst-editor/useTypstCompiler';
import { applySurgicalTypstEdit } from '@/services/opencode/surgicalEditor';
import { updateResumeTypstCode } from '@/services/storage/resumeRepository';
import { lintTypstAccessibility } from '@/services/typst/accessibilityLinter';
import { getTypstEngine } from '@/services/typst/engine';
import { STARTER_TEMPLATES } from '@/services/typst/templates/accessibleStarter';

export interface ResumeModalRouteProps {
  asModal?: boolean;
}

export function ResumeModalRoute({ asModal = true }: ResumeModalRouteProps) {
  const { resumeId } = useParams<{ resumeId: string }>();
  const navigate = useNavigate();

  const resume = useLiveQuery(() => (resumeId ? db.resumes.get(resumeId) : undefined), [resumeId]);
  const allResumes = useLiveQuery(() => db.resumes.toArray(), []) ?? [];

  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [selectionText, setSelectionText] = useState('');
  const [viewMode, setViewMode] = useState<'editor' | 'split' | 'preview'>('split');
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiRunning, setIsAiRunning] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [proposedCode, setProposedCode] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [cloneOpen, setCloneOpen] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    if (resume) {
      setTitle(resume.title);
      setCode(resume.typstCode || STARTER_TEMPLATES[0].code);
    }
  }, [resume?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const { svgPages, diagnostics, isCompiling, durationMs, exportPdf } = useTypstCompiler(code);
  const accessibilityIssues = useMemo(() => lintTypstAccessibility(code), [code]);

  const handleClose = () => {
    if (asModal) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleSave = async () => {
    if (!resumeId) return;
    await updateResumeTypstCode(resumeId, code, { title: title.trim() || 'Currículo' });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleRunAiPrompt = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!aiPrompt.trim()) return;
    setIsAiRunning(true);
    setAiError(null);
    try {
      const result = await applySurgicalTypstEdit({
        fullCode: code,
        instruction: aiPrompt.trim(),
        selectionText,
        engine: getTypstEngine(),
      });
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
      <ModalRouteDialog open={true} onClose={handleClose} title="Currículo não encontrado" size="lg">
        <div className="p-6 text-sm text-slate-600">
          O currículo solicitado não está no IndexedDB local.
        </div>
      </ModalRouteDialog>
    );
  }

  const headerActions = (
    <div className="flex flex-wrap items-center gap-1.5">
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
        <button
          type="button"
          onClick={() => setViewMode('editor')}
          className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer inline-flex items-center gap-1 ${
            viewMode === 'editor' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Editor
        </button>
        <button
          type="button"
          onClick={() => setViewMode('split')}
          className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer inline-flex items-center gap-1 ${
            viewMode === 'split' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Columns2 className="h-3.5 w-3.5" />
          Split
        </button>
        <button
          type="button"
          onClick={() => setViewMode('preview')}
          className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer inline-flex items-center gap-1 ${
            viewMode === 'preview' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          Preview
        </button>
      </div>

      <button
        type="button"
        className="btn-secondary text-xs py-1 px-2.5"
        onClick={() => setCloneOpen(true)}
      >
        <Sparkles className="h-3.5 w-3.5 text-teal-700" />
        Clonar Esboço
      </button>

      <button type="button" className="btn-primary text-xs py-1 px-2.5" onClick={handleSave}>
        <Save className="h-3.5 w-3.5" />
        {savedFeedback ? 'Salvo!' : 'Salvar'}
      </button>
    </div>
  );

  const editorSection = (
    <div className="flex h-full flex-col overflow-hidden bg-white">
      <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50/70 px-3 py-1.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="input-base py-1 text-xs font-medium max-w-sm"
          aria-label="Nome do currículo"
        />
        {resume.isDraftOnly && (
          <span className="badge-base bg-amber-50 text-amber-800 border border-amber-200">
            Convertendo esboço ({resume.sourceFormat.toUpperCase()})
          </span>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {proposedCode !== null ? (
          <InlineDiffController
            originalCode={code}
            proposedCode={proposedCode}
            onApplyFinal={(finalCode) => {
              setCode(finalCode);
              setProposedCode(null);
            }}
            onCancel={() => setProposedCode(null)}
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

      {/* Inline AI surgical prompt (RF-6) */}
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

  const previewSection = (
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
  );

  return (
    <>
      <ModalRouteDialog
        open={true}
        onClose={handleClose}
        title={title || resume.title}
        headerActions={headerActions}
        size="full"
      >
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
      </ModalRouteDialog>

      <CloneFromDraftDialog
        open={cloneOpen}
        onClose={() => setCloneOpen(false)}
        resumes={allResumes}
        initialTemplateId={resume.id}
      />
    </>
  );
}
