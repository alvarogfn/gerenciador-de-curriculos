import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { MarkdownContent } from '@/components/ui/markdown-content/markdown-content';
import { cx } from 'cva';
import { ArrowLeft, Briefcase, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { createJob } from '@/services/storage/job-repository';
import { APPLICATION_STATUS_META, type ApplicationStatus } from '@/types/domain';

const STATUS_OPTIONS = Object.keys(APPLICATION_STATUS_META) as ApplicationStatus[];

export default function JobsCreateRoute() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [locationText, setLocationText] = useState('');
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('saved');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [previewDescription, setPreviewDescription] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !company.trim() || !description.trim()) return;
    setIsSubmitting(true);
    try {
      const created = await createJob({
        company,
        description,
        location: locationText,
        notes,
        status,
        title,
        url,
      });
      navigate(`/jobs/${created.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6 space-y-5">
      <div className="flex items-center gap-3">
        <Link
          aria-label="Voltar para vagas"
          className={cx(buttonStyles({ variant: 'ghost' }), 'p-1.5')}
          to="/jobs"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Nova Vaga</h1>
          <p className="text-xs text-slate-500">
            Cadastre os detalhes da vaga para comparar aderência e adaptar seu currículo.
          </p>
        </div>
      </div>

      <form className={cx(cardStyles(), 'p-5 space-y-4')} onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="job-title">
              Título da vaga *
            </label>
            <input
              className="input-base"
              id="job-title"
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Engenheiro Front-end Sênior"
              required
              type="text"
              value={title}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="job-company">
              Empresa *
            </label>
            <input
              className="input-base"
              id="job-company"
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Nome da empresa"
              required
              type="text"
              value={company}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="job-location">
              Localização / Modelo
            </label>
            <input
              className="input-base"
              id="job-location"
              onChange={(e) => setLocationText(e.target.value)}
              placeholder="Remoto · São Paulo"
              type="text"
              value={locationText}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="job-url">
              Link do anúncio
            </label>
            <input
              className="input-base"
              id="job-url"
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              type="url"
              value={url}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="job-status">
              Status
            </label>
            <select
              className="input-base"
              id="job-status"
              onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
              value={status}
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {APPLICATION_STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              htmlFor="job-description"
            >
              Descrição completa da vaga * <span className="text-slate-400">(Markdown)</span>
            </label>
            <div className="flex items-center gap-1">
              <button
                className={cx(
                  buttonStyles({ variant: previewDescription ? 'ghost' : 'secondary' }),
                  'px-2 py-0.5 text-[11px]',
                )}
                onClick={() => setPreviewDescription(false)}
                type="button"
              >
                Escrever
              </button>
              <button
                className={cx(
                  buttonStyles({ variant: previewDescription ? 'secondary' : 'ghost' }),
                  'px-2 py-0.5 text-[11px]',
                )}
                onClick={() => setPreviewDescription(true)}
                type="button"
              >
                Pré-visualizar
              </button>
            </div>
          </div>

          {previewDescription ? (
            <div className="min-h-[196px] rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-900/40">
              {description.trim() ? (
                <MarkdownContent content={description} />
              ) : (
                <p className="text-xs text-slate-400">
                  Nada para pré-visualizar ainda. Volte para <strong>Escrever</strong> e cole a
                  descrição em Markdown.
                </p>
              )}
            </div>
          ) : (
            <textarea
              className="input-base font-mono text-xs"
              id="job-description"
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cole os requisitos, responsabilidades e diferenciais em Markdown (# Título, **negrito**, - lista)…"
              required
              rows={8}
              value={description}
            />
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="job-notes">
            Notas pessoais (opcional)
          </label>
          <textarea
            className="input-base"
            id="job-notes"
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contatos, pretensão salarial, observações…"
            rows={2}
            value={notes}
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
          <Link className={cx(buttonStyles({ variant: 'secondary' }), 'no-underline')} to="/jobs">
            Cancelar
          </Link>
          <button
            className={buttonStyles({ variant: 'primary' })}
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Briefcase className="h-4 w-4" />
            )}
            Salvar Vaga
          </button>
        </div>
      </form>
    </div>
  );
}
