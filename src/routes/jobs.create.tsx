import { ArrowLeft, Briefcase, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { createJob } from '@/services/storage/job-repository';
import { useSettingsStore } from '@/stores/settings-store';
import { APPLICATION_STATUS_META, type ApplicationStatus } from '@/types/domain';

const STATUS_OPTIONS = Object.keys(APPLICATION_STATUS_META) as ApplicationStatus[];

export default function JobsCreateRoute() {
  const navigate = useNavigate();
  const setFocusedJobId = useSettingsStore((s) => s.setFocusedJobId);

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [locationText, setLocationText] = useState('');
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('saved');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !company.trim() || !description.trim()) return;
    setIsSubmitting(true);
    try {
      const created = await createJob({
        title,
        company,
        location: locationText,
        url,
        description,
        status,
        notes,
      });
      setFocusedJobId(created.id);
      navigate(`/jobs/${created.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6 space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/jobs" className="btn-ghost p-1.5" aria-label="Voltar para vagas">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Nova Vaga</h1>
          <p className="text-xs text-slate-500">
            Cadastre os detalhes da vaga para comparar aderência e adaptar seu currículo.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card-surface p-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="job-title" className="block text-xs font-medium text-slate-700 mb-1">
              Título da vaga *
            </label>
            <input
              id="job-title"
              type="text"
              required
              className="input-base"
              placeholder="Ex: Engenheiro Front-end Sênior"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="job-company" className="block text-xs font-medium text-slate-700 mb-1">
              Empresa *
            </label>
            <input
              id="job-company"
              type="text"
              required
              className="input-base"
              placeholder="Nome da empresa"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="job-location" className="block text-xs font-medium text-slate-700 mb-1">
              Localização / Modelo
            </label>
            <input
              id="job-location"
              type="text"
              className="input-base"
              placeholder="Remoto · São Paulo"
              value={locationText}
              onChange={(e) => setLocationText(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="job-url" className="block text-xs font-medium text-slate-700 mb-1">
              Link do anúncio
            </label>
            <input
              id="job-url"
              type="url"
              className="input-base"
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="job-status" className="block text-xs font-medium text-slate-700 mb-1">
              Status
            </label>
            <select
              id="job-status"
              className="input-base"
              value={status}
              onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {APPLICATION_STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="job-description"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Descrição completa da vaga *
          </label>
          <textarea
            id="job-description"
            required
            rows={8}
            className="input-base"
            placeholder="Cole os requisitos, responsabilidades e diferenciais da vaga…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="job-notes" className="block text-xs font-medium text-slate-700 mb-1">
            Notas pessoais (opcional)
          </label>
          <textarea
            id="job-notes"
            rows={2}
            className="input-base"
            placeholder="Contatos, pretensão salarial, observações…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
          <Link to="/jobs" className="btn-secondary no-underline">
            Cancelar
          </Link>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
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
