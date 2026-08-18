import { fields, type FieldDef } from '../schema';
import type { ColumnMapping } from '../types';

/**
 * Auto-map spreadsheet headers → schema fields.
 * Exact (normalized) first, then fuzzy. One header per field.
 */
export function autoMapColumns(headers: string[]): ColumnMapping {
  const mapping = emptyMapping();
  const used = new Set<string>();

  for (const field of fields) {
    const exact = headers.find((h) => !used.has(h) && isExactMatch(h, field));
    if (exact) {
      mapping[field.id] = exact;
      used.add(exact);
    }
  }

  for (const field of fields) {
    if (mapping[field.id]) continue;
    let best: { header: string; score: number } | null = null;
    for (const header of headers) {
      if (used.has(header)) continue;
      const score = similarity(normalize(header), normalize(field.label));
      if (score > 0.8 && (!best || score > best.score)) {
        best = { header, score };
      }
    }
    if (best) {
      mapping[field.id] = best.header;
      used.add(best.header);
    }
  }

  return mapping;
}

export function emptyMapping(): ColumnMapping {
  return Object.fromEntries(fields.map((f) => [f.id, null])) as ColumnMapping;
}

export function unmappedRequired(mapping: ColumnMapping): FieldDef[] {
  return fields.filter((f) => f.required && !mapping[f.id]);
}

export function duplicateHeaders(mapping: ColumnMapping): string[] {
  const counts = new Map<string, number>();
  for (const header of Object.values(mapping)) {
    if (!header) continue;
    counts.set(header, (counts.get(header) ?? 0) + 1);
  }
  return [...counts.entries()].filter(([, n]) => n > 1).map(([h]) => h);
}

export function applyMapping(
  rows: Record<string, unknown>[],
  mapping: ColumnMapping
): Record<string, unknown>[] {
  return rows.map((row, i) => {
    const mapped: Record<string, unknown> = { __id: i };
    for (const field of fields) {
      const header = mapping[field.id];
      mapped[field.id] = header ? row[header] ?? '' : '';
    }
    return mapped;
  });
}

function isExactMatch(header: string, field: FieldDef): boolean {
  const h = normalize(header);
  return h === normalize(field.label) || h === normalize(String(field.id));
}

function normalize(name: string): string {
  return name.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function similarity(a: string, b: string): number {
  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;
  if (longer.length === 0) return 1;
  return (longer.length - levenshtein(longer, shorter)) / longer.length;
}

function levenshtein(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = a[i - 1] === b[j - 1] ? row[j - 1] : Math.min(row[j - 1], prev, row[j]) + 1;
      row[j - 1] = prev;
      prev = cur;
    }
    row[b.length] = prev;
  }
  return row[b.length];
}
