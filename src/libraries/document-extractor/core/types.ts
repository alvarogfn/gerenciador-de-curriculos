export type SupportedFormat = 'docx' | 'markdown' | 'pdf' | 'text' | 'typst';

export interface ExtractedFileContent {
  readonly format: SupportedFormat;
  readonly htmlPreview?: string;
  readonly isDraftOnly: boolean;
  readonly plainText: string;
  readonly typstCode: string;
}

export interface TextItemLike {
  readonly str: string;
  readonly transform: readonly number[];
}
