import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import {
  BookOpen,
  Briefcase,
  CheckCircle2,
  Download,
  FileCode2,
  FileText,
  FolderGit2,
  GraduationCap,
  Languages,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { AppHeader } from '@/components/layout/app-header/app-header';
import { ClientOnly } from '@/components/ui/client-only/client-only';
import { saveMasterProfile, useMasterProfile } from '@/services/storage/hooks';
import { downloadBlob } from '@/services/storage/local-folder-sync';
import {
  buildMarkdownFromMasterResume,
  buildTypstFromMasterResume,
  createEmptyMasterProfile,
  hasMasterProfileContent,
} from '@/services/storage/master-resume-export';
import { buildJobSlug, createResumeFromTemplate } from '@/services/storage/resume-repository';
import { getTypstEngine } from 'libraries/typst';
import type { MasterResumeProfile } from '@/types/domain';

function newId(): string {
  return crypto.randomUUID();
}

function linesToArray(value: string): string[] {
  return value.split('\n');
}

function arrayToLines(items: string[]): string {
  return items.join('\n');
}

function paragraphsToArray(value: string): string[] {
  return value.split('\n\n');
}

function arrayToParagraphs(items: string[]): string {
  return items.join('\n\n');
}

function MasterResumeContent() {
  const navigate = useNavigate();
  const stored = useMasterProfile();
  const [profile, setProfile] = useState<MasterResumeProfile>(createEmptyMasterProfile);
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [creatingTypst, setCreatingTypst] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'err' | 'ok' } | null>(null);

  useEffect(() => {
    if (hydrated || stored === undefined) return;
    const timer = window.setTimeout(() => {
      if (stored) {
        setProfile(stored);
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [stored, hydrated]);

  const showMsg = (type: 'err' | 'ok', text: string) => {
    setFeedback({ text, type });
    if (type === 'ok') {
      window.setTimeout(() => setFeedback((cur) => (cur?.text === text ? null : cur)), 3500);
    }
  };

  const updateField = <K extends keyof MasterResumeProfile>(
    key: K,
    value: MasterResumeProfile[K],
  ) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const next: MasterResumeProfile = {
        ...profile,
        id: 'default',
        updatedAt: Date.now(),
      };
      await saveMasterProfile(next);
      setProfile(next);
      showMsg('ok', 'Currículo mestre salvo com sucesso.');
    } catch (err) {
      showMsg('err', err instanceof Error ? err.message : 'Erro ao salvar currículo mestre.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportMarkdown = () => {
    const md = buildMarkdownFromMasterResume(profile);
    const slug = buildJobSlug(profile.fullName || 'curriculo-mestre');
    downloadBlob(
      new Blob([md], { type: 'text/markdown;charset=utf-8' }),
      `curriculo-mestre-${slug}.md`,
    );
    showMsg('ok', 'Markdown exportado.');
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    setFeedback(null);
    try {
      const typstCode = buildTypstFromMasterResume(profile);
      const engine = getTypstEngine();
      const result = await engine.exportPdf(typstCode);
      const slug = buildJobSlug(profile.fullName || 'curriculo-mestre');
      const copy = new Uint8Array(result.pdfBytes);
      downloadBlob(new Blob([copy], { type: 'application/pdf' }), `curriculo-mestre-${slug}.pdf`);
      showMsg('ok', 'PDF gerado e baixado no estilo padrão.');
    } catch (err) {
      showMsg('err', err instanceof Error ? err.message : 'Não foi possível gerar o PDF.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleCreateTypstResume = async () => {
    setCreatingTypst(true);
    setFeedback(null);
    try {
      const next: MasterResumeProfile = { ...profile, id: 'default', updatedAt: Date.now() };
      await saveMasterProfile(next);
      const typstCode = buildTypstFromMasterResume(next);
      const title = next.fullName.trim()
        ? `Currículo Mestre — ${next.fullName.trim()}`
        : 'Currículo Mestre';
      const doc = await createResumeFromTemplate({
        fileName: `curriculo-mestre-${buildJobSlug(next.fullName || 'base')}.typ`,
        tags: ['mestre', 'typst'],
        title,
        typstCode,
      });
      navigate(`/resumes/${doc.id}`);
    } catch (err) {
      showMsg('err', err instanceof Error ? err.message : 'Erro ao criar currículo Typst.');
    } finally {
      setCreatingTypst(false);
    }
  };

  const activeContent = hasMasterProfileContent(profile);

  return (
    <div className="page-container p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
              <ShieldCheck className="h-5 w-5 text-teal-700 dark:text-teal-400" />
              Currículo Mestre
            </h1>
            {activeContent && (
              <span
                className={cx(
                  badgeStyles(),
                  'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
                )}
              >
                <CheckCircle2 className="h-3 w-3" />
                Ativo como fonte da verdade
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Cadastre todas as suas experiências, projetos e habilidades em seções estruturadas. As
            análises e edições por IA usam este perfil como referência para evitar invenções ou
            alucinações.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1.5')}
            disabled={!activeContent}
            onClick={handleExportMarkdown}
            type="button"
          >
            <Download className="h-3.5 w-3.5" />
            Markdown (.md)
          </button>

          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1.5')}
            disabled={exportingPdf || !activeContent}
            onClick={handleExportPdf}
            type="button"
          >
            {exportingPdf ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5" />
            )}
            PDF (.pdf)
          </button>

          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1.5')}
            disabled={creatingTypst || !activeContent}
            onClick={handleCreateTypstResume}
            type="button"
          >
            {creatingTypst ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileCode2 className="h-3.5 w-3.5" />
            )}
            Gerar Versão Editável
          </button>

          <button
            className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1.5')}
            disabled={saving}
            onClick={handleSave}
            type="button"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Salvar Perfil
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Personal Info */}
      <section className={cx(cardStyles(), 'p-5 space-y-4')}>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <User className="h-4 w-4 text-teal-700 dark:text-teal-400" />
          Dados Pessoais &amp; Contato
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Nome completo</span>
            <input
              className="input-base"
              onChange={(e) => updateField('fullName', e.target.value)}
              placeholder="Ex: Maria Silva"
              type="text"
              value={profile.fullName}
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Título profissional
            </span>
            <input
              className="input-base"
              onChange={(e) => updateField('headline', e.target.value)}
              placeholder="Ex: Engenheira de Software Sênior"
              type="text"
              value={profile.headline}
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Localização</span>
            <input
              className="input-base"
              onChange={(e) => updateField('location', e.target.value)}
              placeholder="Cidade - UF, Brasil | Remoto"
              type="text"
              value={profile.location}
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">E-mail</span>
            <input
              className="input-base"
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="seu-email@exemplo.com"
              type="email"
              value={profile.email}
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Telefone</span>
            <input
              className="input-base"
              onChange={(e) => updateField('phone', e.target.value)}
              placeholder="+55 (11) 99999-9999"
              type="text"
              value={profile.phone}
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">LinkedIn</span>
            <input
              className="input-base"
              onChange={(e) => updateField('linkedin', e.target.value)}
              placeholder="https://linkedin.com/in/seu-perfil"
              type="text"
              value={profile.linkedin}
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">GitHub</span>
            <input
              className="input-base"
              onChange={(e) => updateField('github', e.target.value)}
              placeholder="https://github.com/seu-usuario"
              type="text"
              value={profile.github}
            />
          </label>

          <label className="space-y-1 text-xs sm:col-span-2">
            <span className="font-medium text-slate-700 dark:text-slate-300">Site / Portfólio</span>
            <input
              className="input-base"
              onChange={(e) => updateField('website', e.target.value)}
              placeholder="https://seu-site.com"
              type="text"
              value={profile.website}
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Resumo profissional
          </span>
          <textarea
            className="input-base min-h-24 resize-y"
            onChange={(e) => updateField('summary', e.target.value)}
            placeholder="Descreva sua trajetória, especialidades e o tipo de desafio que busca."
            value={profile.summary}
          />
        </label>
      </section>

      {/* Experiences */}
      <section className={cx(cardStyles(), 'p-5 space-y-4')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Briefcase className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            Experiências ({profile.experiences.length})
          </h2>
          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
            onClick={() =>
              updateField('experiences', [
                ...profile.experiences,
                { bullets: [''], company: '', id: newId(), period: '', role: '', technologies: '' },
              ])
            }
            type="button"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar experiência
          </button>
        </div>

        {profile.experiences.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Nenhuma experiência cadastrada. Adicione suas posições anteriores e atuais.
          </p>
        ) : (
          <div className="space-y-4">
            {profile.experiences.map((exp, idx) => (
              <div
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800/40"
                key={exp.id}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Experiência #{idx + 1}
                  </span>
                  <button
                    className={cx(
                      buttonStyles({ variant: 'ghost' }),
                      'text-xs py-1 px-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60',
                    )}
                    onClick={() =>
                      updateField(
                        'experiences',
                        profile.experiences.filter((x) => x.id !== exp.id),
                      )
                    }
                    type="button"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remover
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Cargo</span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'experiences',
                          profile.experiences.map((x) =>
                            x.id === exp.id ? { ...x, role: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Ex: Desenvolvedor(a) Frontend"
                      type="text"
                      value={exp.role}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Empresa</span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'experiences',
                          profile.experiences.map((x) =>
                            x.id === exp.id ? { ...x, company: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Ex: Acme Corp"
                      type="text"
                      value={exp.company}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Período</span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'experiences',
                          profile.experiences.map((x) =>
                            x.id === exp.id ? { ...x, period: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Ex: Jan 2023 - Atual"
                      type="text"
                      value={exp.period}
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Tecnologias utilizadas
                  </span>
                  <input
                    className="input-base"
                    onChange={(e) =>
                      updateField(
                        'experiences',
                        profile.experiences.map((x) =>
                          x.id === exp.id ? { ...x, technologies: e.target.value } : x,
                        ),
                      )
                    }
                    placeholder="Ex: React, TypeScript, Node.js, GraphQL"
                    type="text"
                    value={exp.technologies}
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Conquistas e responsabilidades (separe os itens com uma linha em branco)
                  </span>
                  <textarea
                    className="input-base min-h-24 resize-y"
                    onChange={(e) =>
                      updateField(
                        'experiences',
                        profile.experiences.map((x) =>
                          x.id === exp.id
                            ? { ...x, bullets: paragraphsToArray(e.target.value) }
                            : x,
                        ),
                      )
                    }
                    placeholder="Primeira conquista&#10;&#10;Segunda conquista"
                    value={arrayToParagraphs(exp.bullets)}
                  />
                </label>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Education */}
      <section className={cx(cardStyles(), 'p-5 space-y-4')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <GraduationCap className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            Formação Acadêmica ({profile.education.length})
          </h2>
          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
            onClick={() =>
              updateField('education', [
                ...profile.education,
                {
                  degree: '',
                  highlights: [],
                  id: newId(),
                  institution: '',
                  location: '',
                  period: '',
                },
              ])
            }
            type="button"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar formação
          </button>
        </div>

        {profile.education.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">Nenhuma formação cadastrada.</p>
        ) : (
          <div className="space-y-4">
            {profile.education.map((edu, idx) => (
              <div
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800/40"
                key={edu.id}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Formação #{idx + 1}
                  </span>
                  <button
                    className={cx(
                      buttonStyles({ variant: 'ghost' }),
                      'text-xs py-1 px-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60',
                    )}
                    onClick={() =>
                      updateField(
                        'education',
                        profile.education.filter((x) => x.id !== edu.id),
                      )
                    }
                    type="button"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remover
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Instituição
                    </span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'education',
                          profile.education.map((x) =>
                            x.id === edu.id ? { ...x, institution: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Ex: Universidade Federal..."
                      type="text"
                      value={edu.institution}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Curso / Grau
                    </span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'education',
                          profile.education.map((x) =>
                            x.id === edu.id ? { ...x, degree: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Ex: Bacharelado em Ciência da Computação"
                      type="text"
                      value={edu.degree}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Período</span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'education',
                          profile.education.map((x) =>
                            x.id === edu.id ? { ...x, period: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Ex: 2020 - 2024"
                      type="text"
                      value={edu.period}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Local</span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'education',
                          profile.education.map((x) =>
                            x.id === edu.id ? { ...x, location: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Ex: Belo Horizonte - MG"
                      type="text"
                      value={edu.location}
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Destaques / disciplinas (um item por linha, opcional)
                  </span>
                  <textarea
                    className="input-base min-h-16 resize-y"
                    onChange={(e) =>
                      updateField(
                        'education',
                        profile.education.map((x) =>
                          x.id === edu.id ? { ...x, highlights: linesToArray(e.target.value) } : x,
                        ),
                      )
                    }
                    placeholder="Disciplinas relevantes: Algoritmos, Estruturas de Dados..."
                    value={arrayToLines(edu.highlights)}
                  />
                </label>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Projects */}
      <section className={cx(cardStyles(), 'p-5 space-y-4')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <FolderGit2 className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            Projetos ({profile.projects.length})
          </h2>
          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
            onClick={() =>
              updateField('projects', [
                ...profile.projects,
                { bullets: [''], id: newId(), link: '', name: '', period: '', stack: '' },
              ])
            }
            type="button"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar projeto
          </button>
        </div>

        {profile.projects.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">Nenhum projeto cadastrado.</p>
        ) : (
          <div className="space-y-4">
            {profile.projects.map((proj, idx) => (
              <div
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800/40"
                key={proj.id}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Projeto #{idx + 1}
                  </span>
                  <button
                    className={cx(
                      buttonStyles({ variant: 'ghost' }),
                      'text-xs py-1 px-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60',
                    )}
                    onClick={() =>
                      updateField(
                        'projects',
                        profile.projects.filter((x) => x.id !== proj.id),
                      )
                    }
                    type="button"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remover
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Nome</span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'projects',
                          profile.projects.map((x) =>
                            x.id === proj.id ? { ...x, name: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Nome do projeto"
                      type="text"
                      value={proj.name}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Stack</span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'projects',
                          profile.projects.map((x) =>
                            x.id === proj.id ? { ...x, stack: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="React, Node.js, Docker"
                      type="text"
                      value={proj.stack}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Link</span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'projects',
                          profile.projects.map((x) =>
                            x.id === proj.id ? { ...x, link: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="https://github.com/..."
                      type="text"
                      value={proj.link}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Período</span>
                    <input
                      className="input-base"
                      onChange={(e) =>
                        updateField(
                          'projects',
                          profile.projects.map((x) =>
                            x.id === proj.id ? { ...x, period: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Ex: 2025 - Atual"
                      type="text"
                      value={proj.period}
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Descrição / entregas (um item por linha)
                  </span>
                  <textarea
                    className="input-base min-h-20 resize-y"
                    onChange={(e) =>
                      updateField(
                        'projects',
                        profile.projects.map((x) =>
                          x.id === proj.id ? { ...x, bullets: linesToArray(e.target.value) } : x,
                        ),
                      )
                    }
                    placeholder="O que foi construído e qual o impacto..."
                    value={arrayToLines(proj.bullets)}
                  />
                </label>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Skills */}
      <section className={cx(cardStyles(), 'p-5 space-y-4')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Wrench className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            Habilidades ({profile.skills.length})
          </h2>
          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
            onClick={() =>
              updateField('skills', [...profile.skills, { category: '', id: newId(), items: '' }])
            }
            type="button"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar grupo
          </button>
        </div>

        {profile.skills.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organize suas habilidades por categoria (ex: Linguagens, Frontend, Backend, DevOps).
          </p>
        ) : (
          <div className="space-y-2.5">
            {profile.skills.map((group) => (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center" key={group.id}>
                <input
                  className="input-base sm:col-span-4 text-xs"
                  onChange={(e) =>
                    updateField(
                      'skills',
                      profile.skills.map((x) =>
                        x.id === group.id ? { ...x, category: e.target.value } : x,
                      ),
                    )
                  }
                  placeholder="Categoria (ex: Frontend)"
                  type="text"
                  value={group.category}
                />
                <input
                  className="input-base sm:col-span-7 text-xs"
                  onChange={(e) =>
                    updateField(
                      'skills',
                      profile.skills.map((x) =>
                        x.id === group.id ? { ...x, items: e.target.value } : x,
                      ),
                    )
                  }
                  placeholder="React, TypeScript, Next.js, UnoCSS"
                  type="text"
                  value={group.items}
                />
                <button
                  className={cx(
                    buttonStyles({ variant: 'ghost' }),
                    'text-xs py-1.5 px-2 text-rose-600 justify-self-start sm:justify-self-end dark:text-rose-400',
                  )}
                  onClick={() =>
                    updateField(
                      'skills',
                      profile.skills.filter((x) => x.id !== group.id),
                    )
                  }
                  title="Remover grupo"
                  type="button"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Articles & Languages */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className={cx(cardStyles(), 'p-5 space-y-4')}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <BookOpen className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              Artigos Selecionados ({profile.articles.length})
            </h2>
            <button
              className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
              onClick={() =>
                updateField('articles', [...profile.articles, { id: newId(), title: '', url: '' }])
              }
              type="button"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar
            </button>
          </div>
          {profile.articles.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Nenhum artigo cadastrado.</p>
          ) : (
            <div className="space-y-2.5">
              {profile.articles.map((art) => (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center" key={art.id}>
                  <input
                    className="input-base sm:col-span-6 text-xs"
                    onChange={(e) =>
                      updateField(
                        'articles',
                        profile.articles.map((x) =>
                          x.id === art.id ? { ...x, title: e.target.value } : x,
                        ),
                      )
                    }
                    placeholder="Título do artigo"
                    type="text"
                    value={art.title}
                  />
                  <input
                    className="input-base sm:col-span-5 text-xs"
                    onChange={(e) =>
                      updateField(
                        'articles',
                        profile.articles.map((x) =>
                          x.id === art.id ? { ...x, url: e.target.value } : x,
                        ),
                      )
                    }
                    placeholder="https://..."
                    type="text"
                    value={art.url}
                  />
                  <button
                    className={cx(
                      buttonStyles({ variant: 'ghost' }),
                      'text-xs py-1.5 px-2 text-rose-600 justify-self-start sm:justify-self-end dark:text-rose-400',
                    )}
                    onClick={() =>
                      updateField(
                        'articles',
                        profile.articles.filter((x) => x.id !== art.id),
                      )
                    }
                    type="button"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={cx(cardStyles(), 'p-5 space-y-4')}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Languages className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              Idiomas ({profile.languages.length})
            </h2>
            <button
              className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
              onClick={() =>
                updateField('languages', [
                  ...profile.languages,
                  { id: newId(), level: '', name: '' },
                ])
              }
              type="button"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar
            </button>
          </div>
          {profile.languages.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Nenhum idioma cadastrado.</p>
          ) : (
            <div className="space-y-2.5">
              {profile.languages.map((lang) => (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center" key={lang.id}>
                  <input
                    className="input-base sm:col-span-6 text-xs"
                    onChange={(e) =>
                      updateField(
                        'languages',
                        profile.languages.map((x) =>
                          x.id === lang.id ? { ...x, name: e.target.value } : x,
                        ),
                      )
                    }
                    placeholder="Ex: Inglês"
                    type="text"
                    value={lang.name}
                  />
                  <input
                    className="input-base sm:col-span-5 text-xs"
                    onChange={(e) =>
                      updateField(
                        'languages',
                        profile.languages.map((x) =>
                          x.id === lang.id ? { ...x, level: e.target.value } : x,
                        ),
                      )
                    }
                    placeholder="Ex: Avançado (C1)"
                    type="text"
                    value={lang.level}
                  />
                  <button
                    className={cx(
                      buttonStyles({ variant: 'ghost' }),
                      'text-xs py-1.5 px-2 text-rose-600 justify-self-start sm:justify-self-end dark:text-rose-400',
                    )}
                    onClick={() =>
                      updateField(
                        'languages',
                        profile.languages.filter((x) => x.id !== lang.id),
                      )
                    }
                    type="button"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Additional Info */}
      <section className={cx(cardStyles(), 'p-5 space-y-3')}>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Sparkles className="h-4 w-4 text-teal-700 dark:text-teal-400" />
          Informação Adicional
        </h2>
        <textarea
          className="input-base min-h-20 resize-y text-xs"
          onChange={(e) => updateField('additionalInfo', e.target.value)}
          placeholder="Certificações, voluntariado, prêmios, disponibilidade ou observações."
          value={profile.additionalInfo}
        />
      </section>
    </div>
  );
}

export default function MasterResumeRoute() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface-page dark:bg-slate-950">
      <ClientOnly
        fallback={
          <div className="flex h-screen items-center justify-center bg-surface-page text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
            Carregando currículo mestre…
          </div>
        }
      >
        <AppHeader />
        <main className="min-h-0 flex-1 overflow-auto">
          <MasterResumeContent />
        </main>
      </ClientOnly>
    </div>
  );
}
