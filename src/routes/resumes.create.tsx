import { ArrowLeft, FileCode2, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { transferDraftIntoTemplate } from '@/services/opencode/template-transfer';
import { useResumes } from '@/services/storage/hooks';
import { createResumeFromTemplate } from '@/services/storage/resume-repository';
import { STARTER_TEMPLATES } from '@/services/typst/templates/accessible-starter';

export default function ResumesCreateRoute() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'draft' ? 'draft' : 'template';

  const resumes = useResumes();
  const typstResumes = resumes.filter((r) => r.typstCode.trim().length > 0);
  const draftResumes = resumes.filter((r) => r.plainTextCache.trim().length > 0);

  const [mode, setMode] = useState<'template' | 'draft'>(initialMode);
  const [title, setTitle] = useState('');
  const [templateKey, setTemplateKey] = useState<string>(`builtin:${STARTER_TEMPLATES[0].id}`);
  const [draftId, setDraftId] = useState('');
  const [manualText, setManualText] = useState('');
  const [tagsText, setTagsText] = useState('typst');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolveTemplate = (): { code: string; baseTemplateResumeId?: string } => {
    if (templateKey.startsWith('builtin:')) {
      const id = templateKey.replace('builtin:', '');
      const found = STARTER_TEMPLATES.find((t) => t.id === id) ?? STARTER_TEMPLATES[0];
      return { code: found.code };
    }
    const found = typstResumes.find((r) => r.id === templateKey);
    if (found) {
      return { code: found.typstCode, baseTemplateResumeId: found.id };
    }
    return { code: STARTER_TEMPLATES[0].code };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const resolved = resolveTemplate();
    setIsSubmitting(true);
    try {
      let typstCode = resolved.code;
      const finalTitle = title.trim() || `Novo Currículo ${resumes.length + 1}`;

      if (mode === 'draft') {
        const selectedDraft = draftResumes.find((r) => r.id === draftId);
        const draftText = manualText.trim() || selectedDraft?.plainTextCache || '';
        if (!draftText) {
          setError('Selecione um esboço importado ou cole o conteúdo do currículo.');
          setIsSubmitting(false);
          return;
        }
        typstCode = await transferDraftIntoTemplate({
          templateTypstCode: resolved.code,
          draftText,
          targetTitle: finalTitle,
        });
      }

      const created = await createResumeFromTemplate({
        title: finalTitle,
        typstCode,
        tags: parsedTags.length > 0 ? parsedTags : ['typst'],
        baseTemplateResumeId: resolved.baseTemplateResumeId,
      });

      navigate(`/resumes/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar currículo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6 space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/resumes" className="btn-ghost p-1.5" aria-label="Voltar para currículos">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Novo Currículo</h1>
          <p className="text-xs text-slate-500">
            Comece com um modelo pronto ou monte a partir de um esboço existente.
          </p>
        </div>
      </div>

      {/* Mode switch */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setMode('template')}
          className={`card-surface flex items-start gap-3 p-4 text-left transition-all cursor-pointer ${
            mode === 'template'
              ? 'border-teal-500 ring-2 ring-teal-600/20 bg-teal-50/30'
              : 'hover:border-slate-300'
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-800">
            <FileCode2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900">A partir de Modelo</div>
            <p className="text-xs text-slate-600 mt-0.5">
              Cria imediatamente com um template Typst limpo e pronto para editar.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMode('draft')}
          className={`card-surface flex items-start gap-3 p-4 text-left transition-all cursor-pointer ${
            mode === 'draft'
              ? 'border-teal-500 ring-2 ring-teal-600/20 bg-teal-50/30'
              : 'hover:border-slate-300'
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900">Montar de Esboço</div>
            <p className="text-xs text-slate-600 mt-0.5">
              Transfere o conteúdo de um esboço importado ou texto colado para o modelo escolhido.
            </p>
          </div>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="card-surface p-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="resume-create-title"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Título do currículo
            </label>
            <input
              id="resume-create-title"
              type="text"
              className="input-base"
              placeholder="Ex: Engenheiro Full-Stack Sênior"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="resume-create-tags"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Tags (separadas por vírgula)
            </label>
            <input
              id="resume-create-tags"
              type="text"
              className="input-base"
              placeholder="typst, backend, senior"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="resume-create-template"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Modelo / Design Base
          </label>
          <select
            id="resume-create-template"
            className="input-base"
            value={templateKey}
            onChange={(e) => setTemplateKey(e.target.value)}
          >
            <optgroup label="Modelos prontos">
              {STARTER_TEMPLATES.map((t) => (
                <option key={t.id} value={`builtin:${t.id}`}>
                  {t.name}
                </option>
              ))}
            </optgroup>
            {typstResumes.length > 0 && (
              <optgroup label="Seus currículos">
                {typstResumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {mode === 'draft' && (
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div>
              <label
                htmlFor="resume-create-draft"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Esboço importado (opcional)
              </label>
              <select
                id="resume-create-draft"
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
            <div>
              <label
                htmlFor="resume-create-text"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Ou cole o conteúdo do esboço
              </label>
              <textarea
                id="resume-create-text"
                rows={7}
                className="input-base font-mono text-xs"
                placeholder="Cole experiências, formação e competências…"
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
              />
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
          <Link to="/resumes" className="btn-secondary no-underline">
            Cancelar
          </Link>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {mode === 'draft' ? 'Montando…' : 'Criando…'}
              </>
            ) : (
              <>
                {mode === 'draft' ? (
                  <Sparkles className="h-4 w-4" />
                ) : (
                  <FileCode2 className="h-4 w-4" />
                )}
                {mode === 'draft' ? 'Gerar Currículo' : 'Criar e Editar'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
