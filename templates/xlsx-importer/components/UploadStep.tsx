import { useState } from 'react';
import type { ParsedWorkbook, SheetInfo } from '../types';
import { parseWorkbook } from '../lib/parseWorkbook';

interface UploadStepProps {
  onLoaded: (workbook: ParsedWorkbook, sheet: SheetInfo) => void;
}

export function UploadStep({ onLoaded }: UploadStepProps) {
  const [error, setError] = useState<string | null>(null);
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File) => {
    setError(null);
    setBusy(true);
    try {
      const parsed = await parseWorkbook(file);
      setWorkbook(parsed);
      setSheetIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read workbook');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h2>Upload spreadsheet</h2>
      <input
        type="file"
        accept=".xlsx,.xls,.xlsb,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />
      {busy && <p>Reading workbook…</p>}
      {error && <p role="alert">{error}</p>}

      {workbook && (
        <>
          <label>
            Sheet
            <select
              value={sheetIndex}
              onChange={(e) => setSheetIndex(Number(e.target.value))}
            >
              {workbook.sheets.map((sheet) => (
                <option key={sheet.index} value={sheet.index}>
                  {sheet.name}
                </option>
              ))}
            </select>
          </label>
          <p>Headers are assumed to be row 1. Change `headerRow` in parseSheet if needed.</p>
          <button
            type="button"
            onClick={() => onLoaded(workbook, workbook.sheets[sheetIndex])}
          >
            Use “{workbook.sheets[sheetIndex]?.name}”
          </button>
        </>
      )}
    </div>
  );
}
