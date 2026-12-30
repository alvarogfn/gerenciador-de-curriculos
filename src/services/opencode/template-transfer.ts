import { db } from '@/db/database';
import {
  formatMasterResumeForAI,
  hasMasterProfileContent,
} from '@/services/storage/master-resume-export';
import { useSettingsStore } from '@/stores/settings-store';
import { opencodeChatCompletion } from './transport';

export const TYPST_ACCESSIBILITY_PROMPT_RULES = [
  '1. Inclua #set document(title: "...", author: "...") no topo.',
  '2. Inclua #set text(lang: "pt") (ou "en", conforme idioma do currículo).',
  '3. Use headings nativos sequenciais (=, ==, ===) sem pular níveis.',
  '4. Use listas nativas (- ou +) em vez de símbolos Unicode manuais como "•".',
  '5. Toda chamada #image(...) deve incluir alt: "Descrição concisa".',
  '6. Envolva linhas decorativas (#line(...)) em #pdf.artifact(...).',
  '7. Não use ícones da Private Use Area (PUA); use rótulos textuais ("GitHub:", "LinkedIn:").',
].join('\n');

export function extractTypstCodeBlock(raw: string): string {
  const fenced = raw.match(/```(?:typst|typ)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : raw).trim();
}

export function extractPreamble(templateTypst: string): string {
  const headingIdx = templateTypst.search(/^=\s+/m);
  if (headingIdx > 0) {
    return templateTypst.slice(0, headingIdx).trim();
  }
  return templateTypst.split('\n').slice(0, 30).join('\n').trim();
}

/**
 * RF-5: Reads a raw resume draft (PDF/DOCX/MD/TXT extracted text) and generates
 * a new Typst document preserving the design/preamble of a selected template resume.
 */
export async function transferDraftIntoTemplate(params: {
  templateTypstCode: string;
  draftText: string;
  targetTitle?: string;
}): Promise<string> {
  const settings = useSettingsStore.getState();
  const preamble = extractPreamble(params.templateTypstCode);
  const masterProfile = await db.masterProfile.get('default');
  const masterContext =
    hasMasterProfileContent(masterProfile) && masterProfile
      ? formatMasterResumeForAI(masterProfile)
      : '';

  const system = [
    'Você é um especialista em Typst (≥0.14) e design editorial de currículos acessíveis.',
    'Sua tarefa é montar um novo currículo em Typst PRESERVANDO fielmente o preâmbulo, #set, #show, paleta e layout do currículo-modelo, substituindo o conteúdo pelos dados do esboço fornecido.',
    'Regras obrigatórias de acessibilidade PDF/UA-1:',
    TYPST_ACCESSIBILITY_PROMPT_RULES,
    'Retorne APENAS o código .typ completo dentro de um bloco ```typst ... ```.',
    'Não invente experiências falsas — use exclusivamente as informações presentes no esboço e no Currículo Mestre (se fornecido).',
  ].join('\n\n');

  const user = [
    params.targetTitle ? `Título desejado: ${params.targetTitle}` : '',
    '## Preâmbulo e Estilo do Modelo (preservar):',
    '```typst',
    preamble,
    '```',
    '',
    '## Modelo Completo de Referência:',
    '```typst',
    params.templateTypstCode,
    '```',
    masterContext ? `\n## Currículo Mestre (Fonte da Verdade):\n${masterContext}\n` : '',
    '## Conteúdo do Esboço (inserir neste design):',
    params.draftText,
  ].join('\n');

  const raw = await opencodeChatCompletion({
    model: settings.codingModel,
    system,
    user,
    temperature: 0.2,
  });

  return extractTypstCodeBlock(raw);
}
