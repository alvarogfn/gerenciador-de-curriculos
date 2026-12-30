import DOMPurify from 'dompurify';

export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html);
}

export function sanitizeSvg(svg: string): string {
  return DOMPurify.sanitize(svg, {
    ADD_ATTR: ['xlink:href', 'href', 'viewBox', 'preserveAspectRatio', 'data-tid'],
    ADD_TAGS: ['use', 'style'],
    USE_PROFILES: { svg: true, svgFilters: true },
  });
}
