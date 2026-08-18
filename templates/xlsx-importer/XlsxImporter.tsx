import { useState } from 'react';
import type { ImportRow } from './schema';
import type { ColumnMapping, GridRow, ParsedSheet, ParsedWorkbook, SheetInfo, Step } from './types';
import { parseSheet } from './lib/parseWorkbook';
import { applyMapping, autoMapColumns, emptyMapping } from './lib/matchColumns';
import { persistImport } from './lib/persistImport';
import { UploadStep } from './components/UploadStep';
import { MapFieldsStep } from './components/MapFieldsStep';
import { FixGridStep } from './components/FixGridStep';

/**
 * XLSX import wizard stub.
 *
 *   npm install hucre zod react-data-grid
 *   React 19.2+ (react-data-grid peer)
 *
 * Copy this folder into your app. Swap `schema.ts` for your table.
 * Point `apiBaseUrl` at the route in `api/import-route.example.ts`.
 */
interface XlsxImporterProps {
  apiBaseUrl?: string;
  onComplete?: (result: { importId?: string; rows: ImportRow[] }) => void;
}

export function XlsxImporter({ apiBaseUrl, onComplete }: XlsxImporterProps) {
  const [step, setStep] = useState<Step>('upload');
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [sheetInfo, setSheetInfo] = useState<SheetInfo | null>(null);
  const [sheet, setSheet] = useState<ParsedSheet | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>(emptyMapping());
  const [rows, setRows] = useState<GridRow[]>([]);
  const [result, setResult] = useState<{ importId?: string; count: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleWorkbook = async (nextWorkbook: ParsedWorkbook, nextSheet: SheetInfo) => {
    setError(null);
    setBusy(true);
    try {
      const parsed = await parseSheet(nextWorkbook.buffer, nextSheet.index, 0);
      setWorkbook(nextWorkbook);
      setSheetInfo(nextSheet);
      setSheet(parsed);
      setMapping(autoMapColumns(parsed.headers));
      setStep('map');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse sheet');
    } finally {
      setBusy(false);
    }
  };

  const handleMapped = () => {
    if (!sheet) return;
    setRows(applyMapping(sheet.data, mapping) as GridRow[]);
    setStep('fix');
  };

  const handleImport = async (parsed: ImportRow[]) => {
    setError(null);
    setBusy(true);
    try {
      let importId: string | undefined;
      if (apiBaseUrl && workbook && sheetInfo) {
        const persisted = await persistImport({
          baseUrl: apiBaseUrl,
          fileName: workbook.fileName,
          sheetName: sheetInfo.name,
          mapping,
          rows: parsed
        });
        importId = persisted.importId;
      }
      setResult({ importId, count: parsed.length });
      setStep('done');
      onComplete?.({ importId, rows: parsed });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {error && <p role="alert">{error}</p>}
      {busy && step !== 'upload' && <p>Working…</p>}

      {step === 'upload' && <UploadStep onLoaded={handleWorkbook} />}

      {step === 'map' && sheet && (
        <MapFieldsStep
          sheet={sheet}
          mapping={mapping}
          onChange={setMapping}
          onBack={() => setStep('upload')}
          onContinue={handleMapped}
        />
      )}

      {step === 'fix' && (
        <FixGridStep
          rows={rows}
          onRowsChange={setRows}
          onBack={() => setStep('map')}
          onImport={handleImport}
          policy="block"
        />
      )}

      {step === 'done' && result && (
        <div>
          <h2>Import complete</h2>
          <p>
            Saved {result.count} rows
            {result.importId ? ` (job ${result.importId})` : ''}.
          </p>
          <button
            type="button"
            onClick={() => {
              setStep('upload');
              setWorkbook(null);
              setSheet(null);
              setRows([]);
              setResult(null);
            }}
          >
            Import another file
          </button>
        </div>
      )}
    </div>
  );
}

export default XlsxImporter;
