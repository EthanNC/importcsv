/**
 * Example server handlers. Copy into a Next.js route, Fastify plugin, or similar.
 *
 * POST /imports
 * POST /imports/:id/rows
 * POST /imports/:id/complete
 *
 * Re-parse with the same Zod schema as the client. Never insert unparsed JSON.
 */

import { z } from 'zod';
import { rowSchema } from '../schema';

const createJobBody = z.object({
  fileName: z.string(),
  sheetName: z.string(),
  mapping: z.record(z.string().nullable())
});

const batchBody = z.object({
  rows: z.array(rowSchema).min(1).max(500)
});

export async function handleCreateJob(req: { json: () => Promise<unknown> }): Promise<Response> {
  const body = createJobBody.parse(await req.json());

  // TODO: insert into import_jobs (status = 'pending', mapping, file_name, user_id)
  const id = crypto.randomUUID();
  void body;

  return Response.json({ id });
}

export async function handlePostRows(
  req: { json: () => Promise<unknown> },
  importId: string
): Promise<Response> {
  const { rows } = batchBody.parse(await req.json());

  // TODO: transaction
  // INSERT INTO contacts (email, name, plan, import_id)
  // SELECT ... FROM jsonb_to_recordset($1)
  // ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, plan = EXCLUDED.plan
  void importId;
  void rows;

  return Response.json({ inserted: rows.length });
}

export async function handleComplete(
  _req: unknown,
  importId: string
): Promise<Response> {
  // TODO: set import_jobs.status = 'completed', imported_count
  void importId;
  return Response.json({ ok: true });
}

/*
Next.js App Router sketch:

  // app/api/imports/route.ts
  export async function POST(req: Request) {
    return handleCreateJob(req);
  }

  // app/api/imports/[id]/rows/route.ts
  export async function POST(req: Request, { params }: { params: { id: string } }) {
    return handlePostRows(req, params.id);
  }

  // app/api/imports/[id]/complete/route.ts
  export async function POST(req: Request, { params }: { params: { id: string } }) {
    return handleComplete(req, params.id);
  }
*/
