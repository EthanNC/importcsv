import type { ImportRow } from '../schema';
import type { ColumnMapping, ImportJob } from '../types';

const BATCH_SIZE = 500;

/**
 * Client persist helper. Point `baseUrl` at your API.
 * Server must Zod-parse again — this is transport, not the security boundary.
 */
export async function persistImport(options: {
  baseUrl: string;
  fileName: string;
  sheetName: string;
  mapping: ColumnMapping;
  rows: ImportRow[];
  onProgress?: (done: number, total: number) => void;
}): Promise<{ importId: string; inserted: number }> {
  const job = await createJob(options.baseUrl, {
    fileName: options.fileName,
    sheetName: options.sheetName,
    mapping: options.mapping
  });

  let inserted = 0;
  for (let i = 0; i < options.rows.length; i += BATCH_SIZE) {
    const batch = options.rows.slice(i, i + BATCH_SIZE);
    const result = await postBatch(options.baseUrl, job.id, batch);
    inserted += result.inserted;
    options.onProgress?.(Math.min(i + BATCH_SIZE, options.rows.length), options.rows.length);
  }

  await completeJob(options.baseUrl, job.id);
  return { importId: job.id, inserted };
}

async function createJob(
  baseUrl: string,
  body: { fileName: string; sheetName: string; mapping: ColumnMapping }
): Promise<ImportJob> {
  const res = await fetch(`${baseUrl}/imports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error('Failed to create import job');
  return res.json();
}

async function postBatch(
  baseUrl: string,
  importId: string,
  rows: ImportRow[]
): Promise<{ inserted: number }> {
  const res = await fetch(`${baseUrl}/imports/${importId}/rows`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rows })
  });
  if (!res.ok) throw new Error(`Batch failed (${res.status})`);
  return res.json();
}

async function completeJob(baseUrl: string, importId: string): Promise<void> {
  const res = await fetch(`${baseUrl}/imports/${importId}/complete`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to complete import');
}
