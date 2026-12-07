/**
 * RFC-4180 compliant CSV parser that handles quoted fields, commas inside quotes,
 * escaped quotes (""), newlines inside quotes, and UTF-8 BOM.
 */
export function parseCSV(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Normalizes common spreadsheet date strings (YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, etc.)
 * into PostgreSQL DATE format (YYYY-MM-DD), or returns fallback.
 */
export function normalizeDateString(input?: string, fallback = ''): string {
  const val = (input || '').trim();
  if (!val) return fallback;

  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    return val;
  }

  const dmyMatch = val.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const [, first, second, year] = dmyMatch;
    const p1 = Number(first);
    const p2 = Number(second);
    // Prefer DD/MM/YYYY (standard in India / Google Sheets), swap if p2 > 12
    const day = p2 > 12 ? first.padStart(2, '0') : p1 > 12 ? first.padStart(2, '0') : first.padStart(2, '0');
    const month = p2 > 12 ? first.padStart(2, '0') : second.padStart(2, '0');
    const finalDay = p2 > 12 ? second.padStart(2, '0') : day;
    const finalMonth = p2 > 12 ? first.padStart(2, '0') : month;
    return `${year}-${finalMonth}-${finalDay}`;
  }

  const parsed = new Date(val);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }

  return fallback;
}

export function matchAllowedOption<T extends string>(
  raw: string | undefined,
  allowed: readonly T[],
  fallback: T,
  aliases: Record<string, T> = {}
): T {
  const cleaned = (raw || '').trim();
  if (!cleaned) return fallback;
  const lower = cleaned.toLowerCase();

  if (aliases[lower]) return aliases[lower];

  const exact = allowed.find((opt) => opt.toLowerCase() === lower);
  if (exact) return exact;

  const partial = allowed.find((opt) => opt.toLowerCase().includes(lower) || lower.includes(opt.toLowerCase()));
  return partial || fallback;
}
