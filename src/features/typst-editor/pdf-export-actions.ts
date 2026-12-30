import { downloadBlob } from '@/services/storage/local-folder-sync';

export function exportPdfBlob(pdfBytes: Uint8Array, fileName: string): Blob {
  const safeName = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
  const copy = new Uint8Array(pdfBytes.byteLength);
  copy.set(pdfBytes);
  const blob = new Blob([copy], { type: 'application/pdf' });
  downloadBlob(blob, safeName);
  return blob;
}

/**
 * Opens the compiled Typst PDF inside a hidden iframe and triggers native print()
 * so pagination and Tagged PDF accessibility tree remain intact.
 */
export function printPdfBytes(pdfBytes: Uint8Array): void {
  const copy = new Uint8Array(pdfBytes.byteLength);
  copy.set(pdfBytes);
  const blob = new Blob([copy], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = url;

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    setTimeout(() => {
      iframe.remove();
      URL.revokeObjectURL(url);
    }, 60_000);
  };

  document.body.appendChild(iframe);
}
