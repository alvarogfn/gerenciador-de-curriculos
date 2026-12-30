export type AccessibilityRuleId =
  | 'decorative-artifact'
  | 'document-lang'
  | 'document-metadata'
  | 'heading-hierarchy'
  | 'image-alt-text'
  | 'pua-icons'
  | 'semantic-lists';

export interface AccessibilityIssue {
  column: number;
  line: number;
  message: string;
  ruleId: AccessibilityRuleId;
  severity: 'error' | 'warning';
  suggestion: string;
}

function getLineCol(source: string, index: number): { column: number; line: number } {
  const before = source.slice(0, Math.max(0, index));
  const lines = before.split('\n');
  return {
    column: lines[lines.length - 1].length + 1,
    line: lines.length,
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
      column: 1,
      line: 1,
      message: 'Metadados ausentes: adicione #set document(title: "...", author: "...").',
      ruleId: 'document-metadata',
      severity: 'error',
      suggestion: 'Inclua título e autor no topo do arquivo para conformidade PDF/UA-1.',
    });
  } else {
    const args = docRuleMatch[1];
    const hasTitle = /\btitle\s*:/.test(args);
    const hasAuthor = /\bauthor\s*:/.test(args);
    if (!hasTitle || !hasAuthor) {
      const pos = getLineCol(cleaned, docRuleMatch.index ?? 0);
      issues.push({
        column: pos.column,
        line: pos.line,
        message: !hasTitle
          ? '#set document(...) precisa definir title: "..." (obrigatório em PDF/UA-1).'
          : '#set document(...) recomenda definir author: "...".',
        ruleId: 'document-metadata',
        severity: 'error',
        suggestion: 'Complete #set document(title: "Currículo - Nome", author: "Nome").',
      });
    }
  }

  // Rule 2: #set text(lang: "pt" | "en" | ...)
  const hasLang = /#set\s+text\s*\([\s\S]*?\blang\s*:\s*["'][a-z]{2}(?:-[A-Z]{2})?["']/.test(
    cleaned,
  );
  if (!hasLang) {
    issues.push({
      column: 1,
      line: 1,
      message: 'Idioma ausente: defina #set text(lang: "pt") (ou "en").',
      ruleId: 'document-lang',
      severity: 'error',
      suggestion: 'O idioma orienta leitores de tela e sistemas ATS na pronúncia correta.',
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
          column: 1,
          line: idx + 1,
          message: `Salto de hierarquia em heading: nível ${prevHeadingLevel} → nível ${level}.`,
          ruleId: 'heading-hierarchy',
          severity: 'error',
          suggestion: `Use ${'='.repeat(prevHeadingLevel + 1)} em vez de ${'='.repeat(level)}.`,
        });
      }
      prevHeadingLevel = level;
    }

    // Fake headings using large bold #text(...)
    if (/#text\s*\([^)]*size\s*:\s*(1[5-9]|[2-9]\d)pt[^)]*weight\s*:\s*["']bold["']/.test(line)) {
      issues.push({
        column: 1,
        line: idx + 1,
        message: 'Possível título simulado com #text(size: ..., weight: "bold").',
        ruleId: 'heading-hierarchy',
        severity: 'warning',
        suggestion: 'Prefira headings nativos (=, ==, ===) estilizados via #show heading.',
      });
    }
  });

  // Rule 4: Manual bullets instead of native lists (-, +, /)
  lines.forEach((line, idx) => {
    const trimmed = line.trimStart();
    if (/^[•●▪▸►]\s+/.test(trimmed)) {
      issues.push({
        column: line.indexOf(trimmed) + 1,
        line: idx + 1,
        message: 'Marcador manual Unicode detectado em vez de lista nativa do Typst.',
        ruleId: 'semantic-lists',
        severity: 'warning',
        suggestion: 'Substitua o símbolo "•" por "-" no início da linha para lista semântica.',
      });
    }
  });

  // Rule 5: alt: attribute required on #image(...) and #figure(...)
  const imageRegex = /#image\s*\(([^)]*)\)/g;
  let imgMatch: null | RegExpExecArray;
  while ((imgMatch = imageRegex.exec(cleaned)) !== null) {
    const args = imgMatch[1];
    const hasAlt = /\balt\s*:\s*["'][^"']+["']/.test(args);
    if (!hasAlt) {
      const pos = getLineCol(cleaned, imgMatch.index);
      issues.push({
        column: pos.column,
        line: pos.line,
        message: 'Chamada #image(...) sem texto alternativo alt: "...".',
        ruleId: 'image-alt-text',
        severity: 'error',
        suggestion: 'Adicione alt: "Descrição concisa" ao argumento de #image(...).',
      });
    }
  }

  // Rule 6: Decorative #line(...) should be wrapped in pdf.artifact(...)
  const lineRegex = /#line\s*\([^)]*\)/g;
  let lineMatch: null | RegExpExecArray;
  while ((lineMatch = lineRegex.exec(cleaned)) !== null) {
    const before = cleaned.slice(Math.max(0, lineMatch.index - 40), lineMatch.index);
    if (!before.includes('pdf.artifact')) {
      const pos = getLineCol(cleaned, lineMatch.index);
      issues.push({
        column: pos.column,
        line: pos.line,
        message: 'Linha decorativa #line(...) não está isolada em pdf.artifact(...).',
        ruleId: 'decorative-artifact',
        severity: 'warning',
        suggestion: 'Envolva divisórias visuais em #pdf.artifact(line(length: 100%, ...)).',
      });
    }
  }

  // Rule 7: Private Use Area (PUA) Unicode icons (U+E000–U+F8FF)
  const puaRegex = /[\uE000-\uF8FF]/g;
  let puaMatch: null | RegExpExecArray;
  while ((puaMatch = puaRegex.exec(cleaned)) !== null) {
    const pos = getLineCol(cleaned, puaMatch.index);
    issues.push({
      column: pos.column,
      line: pos.line,
      message: 'Glifo Unicode da Private Use Area (PUA) detectado.',
      ruleId: 'pua-icons',
      severity: 'error',
      suggestion: 'Remova ícones de fonte PUA ou use rótulos textuais ("GitHub:", "LinkedIn:").',
    });
  }

  return issues;
}
