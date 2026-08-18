import { useMemo, useState } from 'react';
import { DataGrid, renderTextEditor, type Column, type FillEvent } from 'react-data-grid';
import 'react-data-grid/lib/styles.css';
import { fields, type ImportRow } from '../schema';
import type { GridRow } from '../types';
import { cellKey, validateRows } from '../lib/validateRows';

type Filter = 'all' | 'valid' | 'error';

interface FixGridStepProps {
  rows: GridRow[];
  onRowsChange: (rows: GridRow[]) => void;
  onBack: () => void;
  onImport: (parsed: ImportRow[]) => void;
  /** `block` disables Import until 0 errors. `skip` imports only valid rows. */
  policy?: 'block' | 'skip';
}

export function FixGridStep({
  rows,
  onRowsChange,
  onBack,
  onImport,
  policy = 'block'
}: FixGridStepProps) {
  const [filter, setFilter] = useState<Filter>('error');
  const validation = useMemo(() => validateRows(rows), [rows]);
  const errorRowIds = useMemo(
    () => new Set(validation.errors.map((e) => e.id)),
    [validation.errors]
  );

  const visibleRows = useMemo(() => {
    if (filter === 'error') return rows.filter((r) => errorRowIds.has(r.__id));
    if (filter === 'valid') return rows.filter((r) => !errorRowIds.has(r.__id));
    return rows;
  }, [rows, filter, errorRowIds]);

  const columns: Column<GridRow>[] = useMemo(
    () =>
      fields.map((field) => ({
        key: String(field.id),
        name: field.label + (field.required ? ' *' : ''),
        editable: true,
        renderEditCell: renderTextEditor,
        cellClass: (row) =>
          validation.errorByCell.has(cellKey(row.__id, String(field.id))) ? 'cell-error' : undefined,
        renderCell: ({ row, column }) => {
          const message = validation.errorByCell.get(cellKey(row.__id, column.key));
          const value = row[column.key];
          return (
            <span title={message}>
              {value == null ? '' : String(value)}
              {message ? ` — ${message}` : ''}
            </span>
          );
        }
      })),
    [validation.errorByCell]
  );

  const canImport =
    policy === 'skip' ? validation.parsed.length > 0 : validation.errors.length === 0;

  const handleFill = ({ columnKey, sourceRow, targetRows }: FillEvent<GridRow>): GridRow[] => {
    return targetRows.map((row) => ({ ...row, [columnKey]: sourceRow[columnKey] }));
  };

  return (
    <div>
      <h2>Fix errors</h2>
      <p>
        {validation.errors.length} errors in {errorRowIds.size} rows
      </p>

      <div>
        <button type="button" onClick={() => setFilter('all')}>
          All {rows.length}
        </button>
        <button type="button" onClick={() => setFilter('valid')}>
          Valid {validation.parsed.length}
        </button>
        <button type="button" onClick={() => setFilter('error')}>
          Error {errorRowIds.size}
        </button>
      </div>

      <style>{`
        .cell-error { background: #fef2f2; box-shadow: inset 0 0 0 1px #f87171; }
      `}</style>

      <DataGrid
        columns={columns}
        rows={visibleRows}
        rowKeyGetter={(row) => row.__id}
        onRowsChange={(next) => {
          const byId = new Map(next.map((r) => [r.__id, r]));
          onRowsChange(rows.map((r) => byId.get(r.__id) ?? r));
        }}
        onFill={handleFill}
        defaultColumnOptions={{ resizable: true }}
        className="rdg-light"
        style={{ height: 420 }}
      />

      <div>
        <button type="button" onClick={onBack}>
          Back
        </button>
        <button
          type="button"
          disabled={!canImport}
          onClick={() => onImport(validation.parsed)}
        >
          {policy === 'skip'
            ? `Import ${validation.parsed.length} valid rows`
            : validation.errors.length === 0
              ? `Import ${validation.parsed.length} rows`
              : 'Fix all errors to import'}
        </button>
      </div>
    </div>
  );
}
