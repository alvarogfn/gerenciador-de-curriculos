import { db } from '@/db/database';
import {
  formatMasterResumeForAI,
  hasMasterProfileContent,
} from '@/services/storage/master-resume-export';
import type { ITypstEngine } from 'libraries/typst';
import { useSettingsStore } from '@/stores/settings-store';
import { extractTypstCodeBlock, TYPST_ACCESSIBILITY_PROMPT_RULES } from './template-transfer';
import { opencodeChatCompletion } from './transport';

export interface SurgicalEditResult {
  autoFixed: boolean;
  compileDiagnostics: string[];
  proposedCode: string;
}

/**
 * RF-6 & RF-11: Edits Typst source code based on user instruction and optional active selection.
 * Grounds edits against the Master Resume when available to prevent AI hallucinations.
 */
export async function applySurgicalTypstEdit(params: {
  engine?: ITypstEngine;
  fullCode: string;
  instruction: string;
  jobContext?: string;
  selectionText?: string;
}): Promise<SurgicalEditResult> {
  const settings = useSettingsStore.getState();
  const masterProfile = await db.masterProfile.get('default');
  const masterContext =
    hasMasterProfileContent(masterProfile) && masterProfile
      ? formatMasterResumeForAI(masterProfile)
      : '';

  const system = [
    'Você é um assistente cirúrgico de edição de currículos em Typst.',
    'Aplique APENAS a alteração solicitada pelo usuário, preservando o restante da estrutura, estilo e formatação.',
    masterContext
      ? 'REGRA ANTI-ALUCINAÇÃO: use SOMENTE fatos, empresas, datas, formações e habilidades presentes no Currículo Mestre fornecido. NUNCA invente métricas ou experiências.'
      : '',
    'Regras obrigatórias de acessibilidade PDF/UA-1:',
    TYPST_ACCESSIBILITY_PROMPT_RULES,
    'Retorne APENAS o arquivo .typ completo atualizado dentro de ```typst ... ```.',
    'Escape "@" em emails como "\\@" no Typst.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const user = [
    params.jobContext ? `## Contexto da Vaga:\n${params.jobContext.slice(0, 2500)}\n` : '',
    masterContext
      ? `## Currículo Mestre (Fonte da Verdade):\n${masterContext.slice(0, 4500)}\n`
      : '',
    params.selectionText?.trim()
      ? `## Trecho Selecionado no Editor:\n\`\`\`typst\n${params.selectionText}\n\`\`\`\n`
      : '',
    `## Instrução do Usuário:\n${params.instruction}\n`,
    '## Código Typst Atual Completo:',
    '```typst',
    params.fullCode,
    '```',
  ].join('\n');

  const raw = await opencodeChatCompletion({
    model: settings.codingModel,
    system,
    temperature: 0.15,
    user,
  });

  let proposedCode = extractTypstCodeBlock(raw);
  let compileDiagnostics: string[] = [];
  let autoFixed = false;

  if (params.engine) {
    try {
      const check = await params.engine.compileSvg(proposedCode);
      const errors = check.diagnostics.filter((d) => d.severity === 'error');
      if (errors.length > 0) {
        compileDiagnostics = errors.map((e) => e.message);
        const fixRaw = await opencodeChatCompletion({
          model: settings.codingModel,
          system:
            'Corrija os erros de sintaxe Typst abaixo preservando o conteúdo e as regras de acessibilidade. Retorne APENAS ```typst ... ```.',
          temperature: 0,
          user: `Erros de compilação:\n${compileDiagnostics.join('\n')}\n\nCódigo:\n\`\`\`typst\n${proposedCode}\n\`\`\``,
        });
        proposedCode = extractTypstCodeBlock(fixRaw);
        autoFixed = true;
        const recheck = await params.engine.compileSvg(proposedCode);
        compileDiagnostics = recheck.diagnostics
          .filter((d) => d.severity === 'error')
          .map((e) => e.message);
      }
    } catch {
      // Keep proposed code for user review if worker pre-check fails
    }
  }

  return {
    autoFixed,
    compileDiagnostics,
    proposedCode,
  };
}
