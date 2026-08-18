import { z } from 'zod';

/**
 * Destination schema — single source of truth for mapping, the error grid, and inserts.
 * Swap this object for your table. Keep `fields` in sync with the keys below.
 */
export const rowSchema = z.object({
  email: z.string().email('Invalid email'),
  name: z.string().min(1, 'Name is required'),
  plan: z.enum(['free', 'pro'], { errorMap: () => ({ message: 'Must be free or pro' }) }).optional()
});

export type ImportRow = z.infer<typeof rowSchema>;

export interface FieldDef {
  id: keyof ImportRow;
  label: string;
  required: boolean;
}

export const fields: FieldDef[] = [
  { id: 'email', label: 'Email', required: true },
  { id: 'name', label: 'Name', required: true },
  { id: 'plan', label: 'Plan', required: false }
];
