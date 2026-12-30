import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import { ArrowLeft, FileCode2, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { transferDraftIntoTemplate } from '@/services/opencode/template-transfer';
import { useMasterProfile, useResumes } from '@/services/storage/hooks';
import { createEmptyMasterProfile } from '@/services/storage/master-resume-export';
import { createResumeFromTemplate } from '@/services/storage/resume-repository';
import { renderTypstTheme } from '@/services/themes/mustache-renderer';
import { STARTER_TEMPLATES } from '@/services/typst/templates/accessible-starter';
import { BUILT_IN_THEMES, useThemeStore } from '@/stores/theme-store';

export default function ResumesCreateRoute() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'draft' ? 'draft' : 'template';

  const resumes = useResumes();
  const masterProfile = useMasterProfile();
  const customThemes = useThemeStore((s) => s.customThemes);
  const allThemes = [...BUILT_IN_THEMES, ...customThemes];
  const typstResumes = resumes.filter((r) => r.typstCode.trim().length > 0);
  const draftResumes = resumes.filter((r) => r.plainTextCache.trim().length > 0);

  const [mode, setMode] = useState<'draft' | 'template'>(initialMode);
  const [title, setTitle] = useState('');
  const [templateKey, setTemplateKey] = useState<string>(`builtin:${STARTER_TEMPLATES[0].id}`);
  const [draftId, setDraftId] = useState('');
  const [manualText, setManualText] = useState('');
  const [tagsText, setTagsText] = useState('typst');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<null | string>(null);

  const resolveTemplate = (): { baseTemplateResumeId?: string; code: string } => {
    if (templateKey.startsWith('theme:')) {
      const id = templateKey.replace('theme:', '');
      const found = allThemes.find((theme) => theme.id === id) ?? BUILT_IN_THEMES[0];
      const profile = masterProfile ?? createEmptyMasterProfile();
      return { code: renderTypstTheme(found.code, profile) };
    }
    if (templateKey.startsWith('builtin:')) {
      const id = templateKey.replace('builtin:', '');
      const found = STARTER_TEMPLATES.find((t) => t.id === id) ?? STARTER_TEMPLATES[0];
      return { code: found.code };
    }
    const found = typstResumes.find((r) => r.id === templateKey);
    if (found) {
      return { baseTemplateResumeId: found.id, code: found.typstCode };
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
          draftText,
          targetTitle: finalTitle,
          templateTypstCode: resolved.code,
        });
      }

      const created = await createResumeFromTemplate({
        baseTemplateResumeId: resolved.baseTemplateResumeId,
        tags: parsedTags.length > 0 ? parsedTags : ['typst'],
        title: finalTitle,
        typstCode,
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
        <Link
          aria-label="Voltar para currículos"
          className={cx(buttonStyles({ variant: 'ghost' }), 'p-1.5')}
          to="/resumes"
        >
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
          className={`${cardStyles()} flex items-start gap-3 p-4 text-left transition-all cursor-pointer ${
            mode === 'template'
              ? 'border-teal-500 ring-2 ring-teal-600/20 bg-teal-50/30'
              : 'hover:border-slate-300'
          }`}
          onClick={() => setMode('template')}
          type="button"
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
          className={`${cardStyles()} flex items-start gap-3 p-4 text-left transition-all cursor-pointer ${
            mode === 'draft'
              ? 'border-teal-500 ring-2 ring-teal-600/20 bg-teal-50/30'
              : 'hover:border-slate-300'
          }`}
          onClick={() => setMode('draft')}
          type="button"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900">Gerar com IA</div>
            <p className="text-xs text-slate-600 mt-0.5">
              Transfere o conteúdo de um esboço importado ou texto colado para o modelo escolhido.
            </p>
          </div>
        </button>
      </div>

      <form className={cx(cardStyles(), 'p-5 space-y-4')} onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              className="block text-xs font-medium text-slate-700 mb-1"
              htmlFor="resume-create-title"
            >
              Título do currículo
            </label>
            <input
              className="input-base"
              id="resume-create-title"
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Engenheiro Full-Stack Sênior"
              type="text"
              value={title}
            />
          </div>
          <div>
            <label
              className="block text-xs font-medium text-slate-700 mb-1"
              htmlFor="resume-create-tags"
            >
              Tags (separadas por vírgula)
            </label>
            <input
              className="input-base"
              id="resume-create-tags"
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="typst, backend, senior"
              type="text"
              value={tagsText}
            />
          </div>
        </div>

        <div>
          <label
            className="block text-xs font-medium text-slate-700 mb-1"
            htmlFor="resume-create-template"
          >
            Modelo / Design Base
          </label>
          <select
            className="input-base"
            id="resume-create-template"
            onChange={(e) => setTemplateKey(e.target.value)}
            value={templateKey}
          >
            <optgroup label="Temas ({{ }}) — Currículo Mestre">
              {allThemes.map((theme) => (
                <option key={theme.id} value={`theme:${theme.id}`}>
                  {theme.name}
                </option>
              ))}
            </optgroup>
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
                className="block text-xs font-medium text-slate-700 mb-1"
                htmlFor="resume-create-draft"
              >
                Esboço importado (opcional)
              </label>
              <select
                className="input-base"
                id="resume-create-draft"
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
            <div>
              <label
                className="block text-xs font-medium text-slate-700 mb-1"
                htmlFor="resume-create-text"
              >
                Ou cole o conteúdo do esboço
              </label>
              <textarea
                className="input-base font-mono text-xs"
                id="resume-create-text"
                onChange={(e) => setManualText(e.target.value)}
                placeholder="Cole experiências, formação e competências…"
                rows={7}
                value={manualText}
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
          <Link
            className={cx(buttonStyles({ variant: 'secondary' }), 'no-underline')}
            to="/resumes"
          >
            Cancelar
          </Link>
          <button
            className={buttonStyles({ variant: 'primary' })}
            disabled={isSubmitting}
            type="submit"
          >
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
