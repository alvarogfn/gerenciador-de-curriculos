import { FileText, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ModalRouteDialog } from '@/components/ui/modal-route-dialog/modal-route-dialog';
import { transferDraftIntoTemplate } from '@/services/opencode/template-transfer';
import { createResumeFromTemplate } from '@/services/storage/resume-repository';
import { STARTER_TEMPLATES } from '@/services/typst/templates/accessible-starter';
import type { ResumeDocument } from '@/types/domain';

export interface CloneFromDraftDialogProps {
  open: boolean;
  onClose: () => void;
  resumes: ResumeDocument[];
  initialTemplateId?: string;
  initialDraftId?: string;
}

/**
 * RF-5: Reads a raw resume draft (or pasted text) and generates a new Typst resume
 * preserving the design/preamble of a selected template resume.
 */
export function CloneFromDraftDialog({
  open,
  onClose,
  resumes,
  initialTemplateId,
  initialDraftId,
}: CloneFromDraftDialogProps) {
  const navigate = useNavigate();
  const typstResumes = resumes.filter((r) => r.typstCode.trim().length > 0);
  const draftResumes = resumes.filter((r) => r.plainTextCache.trim().length > 0);

  const [title, setTitle] = useState('Currículo a partir de Esboço');
  const [templateKey, setTemplateKey] = useState<string>(
    initialTemplateId || typstResumes[0]?.id || `builtin:${STARTER_TEMPLATES[0].id}`,
  );
  const [draftId, setDraftId] = useState<string>(initialDraftId || draftResumes[0]?.id || '');
  const [manualText, setManualText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setError(null);
    let templateTypstCode = STARTER_TEMPLATES[0].code as string;
    let baseTemplateResumeId: string | undefined;

    if (templateKey.startsWith('builtin:')) {
      const builtinId = templateKey.replace('builtin:', '');
      const found = STARTER_TEMPLATES.find((t) => t.id === builtinId);
      if (found) templateTypstCode = found.code;
    } else {
      const found = typstResumes.find((r) => r.id === templateKey);
      if (found) {
        templateTypstCode = found.typstCode;
        baseTemplateResumeId = found.id;
      }
    }

    const selectedDraft = draftResumes.find((r) => r.id === draftId);
    const draftText = manualText.trim() || selectedDraft?.plainTextCache || '';

    if (!draftText) {
      setError('Selecione um currículo/esboço importado ou cole o texto do esboço.');
      return;
    }

    setIsGenerating(true);
    try {
      const generatedTypst = await transferDraftIntoTemplate({
        templateTypstCode,
        draftText,
        targetTitle: title,
      });

      const created = await createResumeFromTemplate({
        title: title.trim() || 'Currículo Gerado',
        typstCode: generatedTypst,
        tags: ['typst', 'esboço-clonado'],
        baseTemplateResumeId,
      });

      onClose();
      navigate(`/resumes/${created.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao montar currículo no design selecionado.',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <ModalRouteDialog
      open={open}
      onClose={onClose}
      title="Montar Currículo a partir de Esboço"
      size="lg"
    >
      <div className="flex-1 overflow-auto p-5 space-y-4">
        <p className="text-sm text-slate-600">
          O assistente preserva o design e a formatação do modelo escolhido, inserindo o conteúdo do
          seu esboço.
        </p>

        <div>
          <label htmlFor="clone-title" className="block text-xs font-medium text-slate-700 mb-1">
            Nome do novo currículo
          </label>
          <input
            id="clone-title"
            type="text"
            className="input-base"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="clone-template"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Design / Modelo Typst
            </label>
            <select
              id="clone-template"
              className="input-base"
              value={templateKey}
              onChange={(e) => setTemplateKey(e.target.value)}
            >
              <optgroup label="Templates de Fábrica (PDF/UA-1)">
                {STARTER_TEMPLATES.map((t) => (
                  <option key={t.id} value={`builtin:${t.id}`}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
              {typstResumes.length > 0 && (
                <optgroup label="Seus Currículos Typst">
                  {typstResumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div>
            <label htmlFor="clone-draft" className="block text-xs font-medium text-slate-700 mb-1">
              Esboço Importado (PDF / DOCX / MD / TXT / TYP)
            </label>
            <select
              id="clone-draft"
              className="input-base"
              value={draftId}
              onChange={(e) => setDraftId(e.target.value)}
            >
              <option value="">— Nenhum (usar texto colado abaixo) —</option>
              {draftResumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.sourceFormat.toUpperCase()})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="clone-text" className="block text-xs font-medium text-slate-700 mb-1">
            Ou cole o conteúdo do esboço (opcional se selecionou acima)
          </label>
          <textarea
            id="clone-text"
            rows={7}
            className="input-base font-mono text-xs"
            placeholder="Cole aqui experiências, formação, habilidades..."
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
          />
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={isGenerating}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleGenerate}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Montando Typst…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <FileText className="h-4 w-4 hidden" />
                Gerar no Design
              </>
            )}
          </button>
        </div>
      </div>
    </ModalRouteDialog>
  );
}
