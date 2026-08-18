# XLSX importer stub

Copy this folder into your app. It is a wizard: **upload → map → fix errors → persist**.

It does **not** use `@importcsv/react`. Same skeleton, different I/O and grid.

```bash
npm install hucre zod react-data-grid
```

React **19.2+** (react-data-grid peer).

```tsx
import { XlsxImporter } from './xlsx-importer';

<XlsxImporter
  apiBaseUrl="/api"
  onComplete={({ importId, rows }) => console.log(importId, rows)}
/>
```

| File | Role |
|---|---|
| `schema.ts` | Zod schema + field labels — change this first |
| `lib/parseWorkbook.ts` | Hücre read (`hucre/xlsx`) |
| `lib/matchColumns.ts` | Auto-map, required gate, 1:1 collisions |
| `lib/validateRows.ts` | `safeParse` → cell errors |
| `lib/persistImport.ts` | Batched POST |
| `components/MapFieldsStep.tsx` | Samples + required + unused columns |
| `components/FixGridStep.tsx` | react-data-grid, Error filter, in-cell messages |
| `api/import-route.example.ts` | Server Zod + insert TODOs |

Wire `handlePostRows` to your `INSERT`/`ON CONFLICT`. Re-validate with `rowSchema` on the server.
