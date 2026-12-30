export type AccessibilityRuleId =
  | 'document-metadata'
  | 'document-lang'
  | 'heading-hierarchy'
  | 'semantic-lists'
  | 'image-alt-text'
  | 'decorative-artifact'
  | 'pua-icons';

export interface AccessibilityIssue {
  ruleId: AccessibilityRuleId;
  severity: 'error' | 'warning';
  message: string;
  suggestion: string;
  line: number;
  column: number;
}

function getLineCol(source: string, index: number): { line: number; column: number } {
  const before = source.slice(0, Math.max(0, index));
  const lines = before.split('\n');
  return {
    line: lines.length,
    column: lines[lines.length - 1].length + 1,
  };
}

/**
 * Strips Typst line comments (//...) while preserving line breaks and indices.
 */
function stripLineComments(source: string): string {
  return source.replace(/\/\/[^\n]*/g, (match) => ' '.repeat(match.length));
}

/**
 * Static Typst accessibility linter implementing the 7 rules required for PDF/UA-1 compliance.
 */
export function lintTypstAccessibility(code: string): AccessibilityIssue[] {
  const issues: AccessibilityIssue[] = [];
  const cleaned = stripLineComments(code);

  // Rule 1: #set document(title: ..., author: ...)
  const docRuleMatch = cleaned.match(/#set\s+document\s*\(([\s\S]*?)\)/);
  if (!docRuleMatch) {
    issues.push({
      ruleId: 'document-metadata',
      severity: 'error',
      message: 'Metadados ausentes: adicione #set document(title: "...", author: "...").',
      suggestion: 'Inclua título e autor no topo do arquivo para conformidade PDF/UA-1.',
      line: 1,
      column: 1,
    });
  } else {
    const args = docRuleMatch[1];
    const hasTitle = /\btitle\s*:/.test(args);
    const hasAuthor = /\bauthor\s*:/.test(args);
    if (!hasTitle || !hasAuthor) {
      const pos = getLineCol(cleaned, docRuleMatch.index ?? 0);
      issues.push({
        ruleId: 'document-metadata',
        severity: 'error',
        message: !hasTitle
          ? '#set document(...) precisa definir title: "..." (obrigatório em PDF/UA-1).'
          : '#set document(...) recomenda definir author: "...".',
        suggestion: 'Complete #set document(title: "Currículo - Nome", author: "Nome").',
        line: pos.line,
        column: pos.column,
      });
    }
  }

  // Rule 2: #set text(lang: "pt" | "en" | ...)
  const hasLang = /#set\s+text\s*\([\s\S]*?\blang\s*:\s*["'][a-z]{2}(?:-[A-Z]{2})?["']/.test(
    cleaned,
  );
  if (!hasLang) {
    issues.push({
      ruleId: 'document-lang',
      severity: 'error',
      message: 'Idioma ausente: defina #set text(lang: "pt") (ou "en").',
      suggestion: 'O idioma orienta leitores de tela e sistemas ATS na pronúncia correta.',
      line: 1,
      column: 1,
    });
  }

  // Rule 3: Sequential headings (=, ==, ===) without level jumps
  const lines = cleaned.split('\n');
  let prevHeadingLevel = 0;
  lines.forEach((line, idx) => {
    const headingMatch = line.match(/^(={1,6})\s+\S/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      if (prevHeadingLevel > 0 && level > prevHeadingLevel + 1) {
        issues.push({
          ruleId: 'heading-hierarchy',
          severity: 'error',
          message: `Salto de hierarquia em heading: nível ${prevHeadingLevel} → nível ${level}.`,
          suggestion: `Use ${'='.repeat(prevHeadingLevel + 1)} em vez de ${'='.repeat(level)}.`,
          line: idx + 1,
          column: 1,
        });
      }
      prevHeadingLevel = level;
    }

    // Fake headings using large bold #text(...)
    if (/#text\s*\([^)]*size\s*:\s*(1[5-9]|[2-9]\d)pt[^)]*weight\s*:\s*["']bold["']/.test(line)) {
      issues.push({
        ruleId: 'heading-hierarchy',
        severity: 'warning',
        message: 'Possível título simulado com #text(size: ..., weight: "bold").',
        suggestion: 'Prefira headings nativos (=, ==, ===) estilizados via #show heading.',
        line: idx + 1,
        column: 1,
      });
    }
  });

  // Rule 4: Manual bullets instead of native lists (-, +, /)
  lines.forEach((line, idx) => {
    const trimmed = line.trimStart();
    if (/^[•●▪▸►]\s+/.test(trimmed)) {
      issues.push({
        ruleId: 'semantic-lists',
        severity: 'warning',
        message: 'Marcador manual Unicode detectado em vez de lista nativa do Typst.',
        suggestion: 'Substitua o símbolo "•" por "-" no início da linha para lista semântica.',
        line: idx + 1,
        column: line.indexOf(trimmed) + 1,
      });
    }
  });

  // Rule 5: alt: attribute required on #image(...) and #figure(...)
  const imageRegex = /#image\s*\(([^)]*)\)/g;
  let imgMatch: RegExpExecArray | null;
  while ((imgMatch = imageRegex.exec(cleaned)) !== null) {
    const args = imgMatch[1];
    const hasAlt = /\balt\s*:\s*["'][^"']+["']/.test(args);
    if (!hasAlt) {
      const pos = getLineCol(cleaned, imgMatch.index);
      issues.push({
        ruleId: 'image-alt-text',
        severity: 'error',
        message: 'Chamada #image(...) sem texto alternativo alt: "...".',
        suggestion: 'Adicione alt: "Descrição concisa" ao argumento de #image(...).',
        line: pos.line,
        column: pos.column,
      });
    }
  }

  // Rule 6: Decorative #line(...) should be wrapped in pdf.artifact(...)
  const lineRegex = /#line\s*\([^)]*\)/g;
  let lineMatch: RegExpExecArray | null;
  while ((lineMatch = lineRegex.exec(cleaned)) !== null) {
    const before = cleaned.slice(Math.max(0, lineMatch.index - 40), lineMatch.index);
    if (!before.includes('pdf.artifact')) {
      const pos = getLineCol(cleaned, lineMatch.index);
      issues.push({
        ruleId: 'decorative-artifact',
        severity: 'warning',
        message: 'Linha decorativa #line(...) não está isolada em pdf.artifact(...).',
        suggestion: 'Envolva divisórias visuais em #pdf.artifact(line(length: 100%, ...)).',
        line: pos.line,
        column: pos.column,
      });
    }
  }

  // Rule 7: Private Use Area (PUA) Unicode icons (U+E000–U+F8FF)
  const puaRegex = /[\uE000-\uF8FF]/g;
  let puaMatch: RegExpExecArray | null;
  while ((puaMatch = puaRegex.exec(cleaned)) !== null) {
    const pos = getLineCol(cleaned, puaMatch.index);
    issues.push({
      ruleId: 'pua-icons',
      severity: 'error',
      message: 'Glifo Unicode da Private Use Area (PUA) detectado.',
      suggestion: 'Remova ícones de fonte PUA ou use rótulos textuais ("GitHub:", "LinkedIn:").',
      line: pos.line,
      column: pos.column,
    });
  }

  return issues;
}
