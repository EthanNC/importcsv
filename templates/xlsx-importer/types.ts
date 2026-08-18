import type { FieldDef, ImportRow } from './schema';

export type Step = 'upload' | 'map' | 'fix' | 'done';

export interface SheetInfo {
  name: string;
  index: number;
  hidden?: boolean;
}

export interface ParsedWorkbook {
  sheets: SheetInfo[];
  fileName: string;
  /** Raw bytes so we can re-read a chosen sheet without keeping the File. */
  buffer: ArrayBuffer;
}

export interface ParsedSheet {
  headers: string[];
  /** First-row-as-keys objects from Hücre. Keys are spreadsheet headers. */
  data: Record<string, unknown>[];
  samples: Record<string, string[]>;
}

export type ColumnMapping = Record<FieldDef['id'], string | null>;

export interface GridRow extends Record<string, unknown> {
  __id: number;
}

export interface CellError {
  id: number;
  field: string;
  message: string;
}

export interface ValidationResult {
  parsed: ImportRow[];
  errors: CellError[];
  errorByCell: Map<string, string>;
}

export interface ImportJob {
  id: string;
}
