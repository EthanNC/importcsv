import { rowSchema, type ImportRow } from '../schema';
import type { CellError, GridRow, ValidationResult } from '../types';

export function cellKey(id: number, field: string): string {
  return `${id}:${field}`;
}

export function validateRows(rows: GridRow[]): ValidationResult {
  const parsed: ImportRow[] = [];
  const errors: CellError[] = [];
  const errorByCell = new Map<string, string>();

  for (const row of rows) {
    const { __id, ...values } = row;
    const result = rowSchema.safeParse(coerceRow(values));

    if (result.success) {
      parsed.push(result.data);
      continue;
    }

    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? '');
      const error: CellError = { id: __id, field, message: issue.message };
      errors.push(error);
      errorByCell.set(cellKey(__id, field), issue.message);
    }
  }

  return { parsed, errors, errorByCell };
}

/** Spreadsheet cells are strings; coerce empty optional fields before Zod. */
function coerceRow(values: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (value === '' || value == null) {
      next[key] = undefined;
    } else {
      next[key] = value;
    }
  }
  return next;
}
