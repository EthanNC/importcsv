import { useState } from 'react';
import { fields } from '../schema';
import type { ColumnMapping, ParsedSheet } from '../types';
import { duplicateHeaders, unmappedRequired } from '../lib/matchColumns';

interface MapFieldsStepProps {
  sheet: ParsedSheet;
  mapping: ColumnMapping;
  onChange: (mapping: ColumnMapping) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function MapFieldsStep({ sheet, mapping, onChange, onBack, onContinue }: MapFieldsStepProps) {
  const missing = unmappedRequired(mapping);
  const dupes = duplicateHeaders(mapping);
  const unused = sheet.headers.filter((h) => !Object.values(mapping).includes(h));
  const canContinue = missing.length === 0 && dupes.length === 0;

  return (
    <div>
      <h2>Map columns</h2>
      <p>Match your spreadsheet headers to the fields we import. Check the samples.</p>

      <table>
        <thead>
          <tr>
            <th>Your field</th>
            <th>Spreadsheet column</th>
            <th>Sample</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((field) => {
            const header = mapping[field.id];
            const isDupe = header != null && dupes.includes(header);
            const needsReview = field.required && !header;

            return (
              <tr key={field.id}>
                <td>
                  {field.label}
                  {field.required ? ' *' : ''}
                </td>
                <td>
                  <select
                    value={header ?? ''}
                    aria-invalid={needsReview || isDupe}
                    onChange={(e) =>
                      onChange({ ...mapping, [field.id]: e.target.value || null })
                    }
                  >
                    <option value="">{field.required ? 'Select column' : 'Not mapped'}</option>
                    {sheet.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                  {needsReview && <small> Required</small>}
                  {isDupe && <small> This column is mapped twice</small>}
                </td>
                <td>
                  {header ? (sheet.samples[header] ?? []).join(', ') || '—' : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {unused.length > 0 && (
        <details>
          <summary>{unused.length} columns will not be imported</summary>
          <p>{unused.join(', ')}</p>
        </details>
      )}

      <div>
        <button type="button" onClick={onBack}>
          Back
        </button>
        <button type="button" onClick={onContinue} disabled={!canContinue}>
          Continue with {fields.filter((f) => mapping[f.id]).length} fields mapped
        </button>
      </div>
    </div>
  );
}
