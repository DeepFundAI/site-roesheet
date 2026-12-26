// CSV Codec for Tab 2 Multi-Employee Bulk Import & UTF-8 BOM Formula-Safe Audit/Pay-Period CSV Export.

import { formatPlainDecimal, maskSin } from './cents.mjs';
import { computeB15bFromPeriods } from './roe-builder.mjs';

export const UTF8_BOM = '\uFEFF';
const FORMULA_PREFIX_RE = /^[\s]*[=+\-@\t\r]/;

export function sanitizeCsvCell(value, { numeric = false } = {}) {
  let str = String(value ?? '');
  if (!numeric && FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function parseCsvRows(text) {
  const clean = String(text ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { cell += '"'; i += 1; }
        else inQuotes = false;
      } else cell += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell); cell = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else if (ch === '\n') {
      row.push(cell); rows.push(row); row = []; cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function normHeader(h) {
  return String(h ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

const COL_ALIASES = {
  lang: ['printing_language', 'lang', 'language'],
  issue: ['issue', 'mode'],
  b2: ['b2', 'amended_serial'],
  b3: ['b3', 'payroll_ref', 'employee_id'],
  b5: ['b5', 'cra_bn', 'bn', 'business_number'],
  b6: ['b6', 'pay_period_type', 'period_type'],
  b7: ['b7', 'employer_postal', 'employer_postal_code'],
  b8: ['b8', 'sin', 'employee_sin'],
  fn: ['fn', 'first_name', 'employee_first_name'],
  mn: ['mn', 'middle_name'],
  ln: ['ln', 'last_name', 'employee_last_name'],
  a1: ['a1', 'address', 'address_1', 'street'],
  a2: ['a2', 'address_2'],
  a3: ['a3', 'city_prov', 'city'],
  pc: ['pc', 'employee_postal', 'postal_code'],
  b10: ['b10', 'first_day_worked'],
  b11: ['b11', 'last_day_paid'],
  b12: ['b12', 'final_period_end'],
  b14cd: ['b14_cd', 'recall_code', 'b14'],
  b14dt: ['b14_dt', 'recall_date'],
  b15a: ['b15a', 'insurable_hours', 'hours'],
  b15b: ['b15b', 'insurable_earnings', 'total_earnings'],
  b15c: ['b15c', 'b15c_periods', 'pay_periods', 'periods'],
  b16cd: ['b16_cd', 'reason_code', 'b16'],
  c_fn: ['contact_fn', 'b16_fn', 'contact_first_name'],
  c_ln: ['contact_ln', 'b16_ln', 'contact_last_name'],
  c_ac: ['contact_ac', 'b16_ac', 'area_code'],
  c_tel: ['contact_tel', 'b16_tel', 'telephone', 'phone'],
  c_ext: ['contact_ext', 'b16_ext', 'ext'],
  b17a_cd: ['b17a_cd', 'vacation_code'],
  b17a_amt: ['b17a_amt', 'vacation_pay'],
  b17b_dt: ['b17b_dt', 'stat_holiday_date'],
  b17b_amt: ['b17b_amt', 'stat_holiday_pay'],
  b17c_cd: ['b17c_cd', 'other_monies_code'],
  b17c_amt: ['b17c_amt', 'other_monies_amt'],
  b18: ['b18', 'comments', 'comment']
};

export function parseRoeEmployeesCsv(csvText) {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one employee ROE row.');
  }
  const headers = rows[0].map(normHeader);
  const idx = {};
  for (const [key, aliases] of Object.entries(COL_ALIASES)) {
    const pos = headers.findIndex((h) => aliases.includes(h));
    if (pos !== -1) idx[key] = pos;
  }
  const ppCols = headers
    .map((h, i) => ({ m: /^pp_?(\d+)$/.exec(h), i }))
    .filter((x) => x.m)
    .sort((a, b) => Number.parseInt(a.m[1], 10) - Number.parseInt(b.m[1], 10));

  const required = ['b5', 'b6', 'b7', 'b8', 'fn', 'ln', 'a1', 'b10', 'b11', 'b12', 'b15a', 'b16cd'];
  const missing = required.filter((k) => idx[k] === undefined);
  if (missing.length > 0) {
    throw new Error(`Missing required CSV columns: ${missing.join(', ')}.`);
  }

  return rows.slice(1).map((r) => {
    const g = (k) => (idx[k] !== undefined ? String(r[idx[k]] ?? '').trim() : '');
    let payPeriods = [];
    if (g('b15c')) {
      payPeriods = g('b15c').split(/[;|]/).map((s, i) => ({ nbrRaw: String(i + 1), amtRaw: s.trim() })).filter((p) => p.amtRaw !== '');
    } else if (ppCols.length > 0) {
      ppCols.forEach((col, i) => {
        const val = String(r[col.i] ?? '').trim();
        if (val !== '') payPeriods.push({ nbrRaw: String(i + 1), amtRaw: val });
      });
    }
    const b6 = g('b6');
    let b15bRaw = g('b15b');
    if (!b15bRaw && payPeriods.length > 0) {
      const calc = computeB15bFromPeriods(b6, payPeriods);
      if (calc.ok) b15bRaw = calc.formatted;
    }
    return {
      printingLanguage: g('lang') || 'E',
      issue: g('issue') || 'D',
      b2: g('b2'),
      b3: g('b3'),
      b5: g('b5'),
      b6,
      b7: g('b7'),
      b8: g('b8'),
      b9: { fn: g('fn'), mn: g('mn'), ln: g('ln'), a1: g('a1'), a2: g('a2'), a3: g('a3'), pc: g('pc') },
      b10: g('b10'),
      b11: g('b11'),
      b12: g('b12'),
      b14: { cd: g('b14cd'), dt: g('b14dt') },
      b15aRaw: g('b15a'),
      b15bRaw,
      payPeriods,
      b16: { cd: g('b16cd'), fn: g('c_fn'), ln: g('c_ln'), ac: g('c_ac'), tel: g('c_tel'), ext: g('c_ext') },
      b17a: g('b17a_cd') || g('b17a_amt') ? [{ cd: g('b17a_cd'), amtRaw: g('b17a_amt'), sd: '', ed: '' }] : [],
      b17b: g('b17b_dt') || g('b17b_amt') ? [{ dt: g('b17b_dt'), amtRaw: g('b17b_amt') }] : [],
      b17c: g('b17c_cd') || g('b17c_amt') ? [{ cd: g('b17c_cd'), amtRaw: g('b17c_amt') }] : [],
      b18: g('b18')
    };
  });
}

export function exportAuditPayPeriodCsv(validation, { revealSin = false } = {}) {
  const header = [
    'ROE #', 'Status', 'Errors', 'Warnings', 'B5 CRA BN', 'B6 Type', 'B8 SIN',
    'B9 Employee Name', 'B10 First Day', 'B11 Last Paid', 'B12 Final End',
    'B14 Recall', 'B15A Hours', 'B15B Insurable Earnings (CAD)', 'B16 Reason',
    'PP #', 'PP Amount (CAD)', 'In B15B Window', 'B18 Comments', 'Error Summary'
  ];
  const rows = [header.map((h) => sanitizeCsvCell(h)).join(',')];
  for (const r of validation?.roes || []) {
    const status = r.audit.pass ? 'CLEAN' : 'REJECTED';
    const errSum = r.audit.issues.filter((i) => i.severity === 'error').map((i) => `${i.code}: ${i.message}`).join(' | ');
    const periods = r.parsedPeriods.length > 0 ? r.parsedPeriods : [{ nbr: 0, amtRaw: '', amtCents: null }];
    const b15bStr = r.b15bCents !== null ? formatPlainDecimal(r.b15bCents) : r.b15bRaw;
    for (const pp of periods) {
      const amtStr = pp.amtCents !== null ? formatPlainDecimal(pp.amtCents) : pp.amtRaw;
      const inWin = pp.nbr && r.payPeriodSpec && pp.nbr <= r.payPeriodSpec.b15bWindow ? 'YES' : 'NO';
      rows.push([
        sanitizeCsvCell(String(r.index), { numeric: true }),
        sanitizeCsvCell(status),
        sanitizeCsvCell(String(r.audit.errorCount), { numeric: true }),
        sanitizeCsvCell(String(r.audit.warningCount), { numeric: true }),
        sanitizeCsvCell(r.b5),
        sanitizeCsvCell(r.b6),
        sanitizeCsvCell(maskSin(r.b8, revealSin)),
        sanitizeCsvCell(r.employeeName),
        sanitizeCsvCell(r.b10),
        sanitizeCsvCell(r.b11),
        sanitizeCsvCell(r.b12),
        sanitizeCsvCell(r.b14.dt ? `${r.b14.cd} (${r.b14.dt})` : r.b14.cd),
        sanitizeCsvCell(r.b15aRaw, { numeric: /^\d+$/.test(r.b15aRaw) }),
        sanitizeCsvCell(b15bStr, { numeric: /^\d+\.\d{2}$/.test(b15bStr) }),
        sanitizeCsvCell(r.b16.cd),
        sanitizeCsvCell(String(pp.nbr ?? pp.nbrRaw ?? ''), { numeric: Boolean(pp.nbr) }),
        sanitizeCsvCell(amtStr, { numeric: /^\d+\.\d{2}$/.test(amtStr) }),
        sanitizeCsvCell(inWin),
        sanitizeCsvCell(r.b18),
        sanitizeCsvCell(errSum)
      ].join(','));
    }
  }
  return UTF8_BOM + rows.join('\r\n') + '\r\n';
}
