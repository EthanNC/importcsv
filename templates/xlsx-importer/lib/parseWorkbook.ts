import type { ParsedSheet, ParsedWorkbook, SheetInfo } from '../types';

/**
 * Hücre I/O. Install: `npm install hucre`
 * Tree-shake: `import { readXlsx, readXlsxObjects } from 'hucre/xlsx'`
 *
 * Hücre APIs used here match the public README. If a release changes option
 * names, this is the only file to update.
 */
export async function parseWorkbook(file: File): Promise<ParsedWorkbook> {
  const { readXlsx } = await import('hucre/xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = await readXlsx(new Uint8Array(buffer), {
    sheets: (info: { hidden?: boolean; veryHidden?: boolean }) => !info.hidden && !info.veryHidden
  });

  const sheets: SheetInfo[] = workbook.sheets.map((sheet: { name: string }, index: number) => ({
    name: sheet.name,
    index
  }));

  if (sheets.length === 0) {
    throw new Error('No visible sheets in this workbook');
  }

  return { sheets, fileName: file.name, buffer };
}

export async function parseSheet(
  buffer: ArrayBuffer,
  sheet: number | string,
  headerRow = 0
): Promise<ParsedSheet> {
  const { readXlsxObjects } = await import('hucre/xlsx');
  const { data, headers } = await readXlsxObjects(new Uint8Array(buffer), {
    sheet,
    headerRow,
    skipEmptyRows: true
  });

  const samples: Record<string, string[]> = {};
  for (const header of headers as string[]) {
    samples[header] = (data as Record<string, unknown>[])
      .slice(0, 3)
      .map((row) => stringifySample(row[header]))
      .filter(Boolean);
  }

  return { headers: headers as string[], data: data as Record<string, unknown>[], samples };
}

function stringifySample(value: unknown): string {
  if (value == null || value === '') return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}
