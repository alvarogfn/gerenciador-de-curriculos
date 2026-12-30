import { buttonStyles } from '@/components/ui/button/styles';
import { FileText, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ModalRouteDialog } from '@/components/ui/modal-route-dialog/modal-route-dialog';
import { transferDraftIntoTemplate } from '@/services/opencode/template-transfer';
import { createResumeFromTemplate } from '@/services/storage/resume-repository';
import { STARTER_TEMPLATES } from '@/services/typst/templates/accessible-starter';
import type { ResumeDocument } from '@/types/domain';

export interface CloneFromDraftDialogProps {
  initialDraftId?: string;
  initialTemplateId?: string;
  onClose: () => void;
  open: boolean;
  resumes: ResumeDocument[];
}

/**
 * RF-5: Reads a raw resume draft (or pasted text) and generates a new Typst resume
 * preserving the design/preamble of a selected template resume.
 */
export function CloneFromDraftDialog({
  initialDraftId,
  initialTemplateId,
  onClose,
  open,
  resumes,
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
  const [error, setError] = useState<null | string>(null);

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
        draftText,
        targetTitle: title,
        templateTypstCode,
      });

      const created = await createResumeFromTemplate({
        baseTemplateResumeId,
        tags: ['typst', 'esboço-clonado'],
        title: title.trim() || 'Currículo Gerado',
        typstCode: generatedTypst,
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
      onClose={onClose}
      open={open}
      size="lg"
      title="Montar Currículo a partir de Esboço"
    >
      <div className="flex-1 overflow-auto p-5 space-y-4">
        <p className="text-sm text-slate-600">
          O assistente preserva o design e a formatação do modelo escolhido, inserindo o conteúdo do
          seu esboço.
        </p>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="clone-title">
            Nome do novo currículo
          </label>
          <input
            className="input-base"
            id="clone-title"
            onChange={(e) => setTitle(e.target.value)}
            type="text"
            value={title}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              className="block text-xs font-medium text-slate-700 mb-1"
              htmlFor="clone-template"
            >
              Design / Modelo Typst
            </label>
            <select
              className="input-base"
              id="clone-template"
              onChange={(e) => setTemplateKey(e.target.value)}
              value={templateKey}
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
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="clone-draft">
              Esboço Importado (PDF / DOCX / MD / TXT / TYP)
            </label>
            <select
              className="input-base"
              id="clone-draft"
              onChange={(e) => setDraftId(e.target.value)}
              value={draftId}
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
          <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="clone-text">
            Ou cole o conteúdo do esboço (opcional se selecionou acima)
          </label>
          <textarea
            className="input-base font-mono text-xs"
            id="clone-text"
            onChange={(e) => setManualText(e.target.value)}
            placeholder="Cole aqui experiências, formação, habilidades..."
            rows={7}
            value={manualText}
          />
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
          <button
            className={buttonStyles({ variant: 'secondary' })}
            disabled={isGenerating}
            onClick={onClose}
            type="button"
          >
            Cancelar
          </button>
          <button
            className={buttonStyles({ variant: 'primary' })}
            disabled={isGenerating}
            onClick={handleGenerate}
            type="button"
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
