// Service Canada ROE Web W-2.0 (Appendix D) official code tables & strict validators.

export const ROE_FILE_VERSION = 'W-2.0';
export const MAX_ROES_PER_BATCH = 1200;
export const MAX_B18_LENGTH = 400;

export const PAY_PERIOD_TYPES = Object.freeze({
  W: { code: 'W', label: 'Weekly', maxPeriods: 53, b15bWindow: 27 },
  B: { code: 'B', label: 'Bi-weekly', maxPeriods: 27, b15bWindow: 14 },
  S: { code: 'S', label: 'Semi-monthly', maxPeriods: 25, b15bWindow: 13 },
  E: { code: 'E', label: 'Semi-monthly non-standard', maxPeriods: 25, b15bWindow: 13 },
  M: { code: 'M', label: 'Monthly', maxPeriods: 13, b15bWindow: 7 },
  O: { code: 'O', label: 'Monthly non-standard', maxPeriods: 13, b15bWindow: 7 },
  H: { code: 'H', label: '13 pay periods per year', maxPeriods: 14, b15bWindow: 7 }
});

export const B16_REASON_CODES = Object.freeze({
  A00: 'Shortage of work (End of contract or season)',
  A01: 'Employer bankruptcy or receivership',
  B00: 'Strike or lock-out',
  C00: 'Return to school',
  D00: 'Illness or injury',
  E00: 'Quit',
  E01: 'Quit — General / unspecified',
  E02: 'Quit — Follow spouse',
  E03: 'Quit — Return to school',
  E04: 'Quit — Health reasons',
  E05: 'Quit — Voluntary retirement',
  E06: 'Quit — Take another job',
  E07: 'Quit — Personal reasons',
  E08: 'Quit — Working conditions',
  E09: 'Quit — Employer relocation',
  E10: 'Quit — Care for immediate family member',
  E11: 'Quit — Become self-employed',
  F00: 'Maternity',
  G00: 'Mandatory retirement',
  H00: 'Work-Sharing',
  J00: 'Apprentice training',
  K00: 'Other (Block 18 comment required)',
  K01: 'Other — Payroll system change',
  K02: 'Other — Ownership change',
  K03: 'Other — Pay period type change',
  K04: 'Other — Requested by Service Canada',
  K05: 'Other — Transfer to another payroll',
  K06: 'Other — Seasonal / casual',
  K07: 'Other — Suspension / leave',
  K08: 'Other — Death of employee',
  K09: 'Other — Employer ceased operations',
  K10: 'Other — Union / job action',
  K11: 'Other — Temporary layoff / shutdown',
  K12: 'Other — Relocation',
  K13: 'Other — Leave of absence',
  K14: 'Other — Administrative update',
  K15: 'Other — Canadian Forces / public duty',
  K16: 'Other — Wage subsidy / program end',
  K17: 'Other — Miscellaneous (explain in B18)',
  M00: 'Dismissal or suspension',
  M01: 'Dismissal — Misconduct',
  M02: 'Dismissal — Unsatisfactory performance',
  M03: 'Dismissal — Attendance / tardiness',
  M04: 'Dismissal — Policy violation',
  M05: 'Dismissal — Probationary termination',
  M06: 'Dismissal — Without cause',
  M07: 'Dismissal — Suspension without pay',
  M08: 'Dismissal — Terminated within probation',
  N00: 'Leave of absence',
  P00: 'Parental',
  Z00: 'Compassionate care / Family caregiver'
});

export const B16_PAPER_TO_XML_HINT = Object.freeze({
  A: 'A00', B: 'B00', C: 'C00', D: 'D00', E: 'E00', F: 'F00',
  G: 'G00', H: 'H00', J: 'J00', K: 'K00', M: 'M00', N: 'N00', P: 'P00', Z: 'Z00'
});

export const B17A_VACATION_CODES = Object.freeze({
  '1': 'Included with each pay',
  '2': 'Paid because no longer working',
  '3': 'Paid for a vacation leave period',
  '4': 'Anniversary'
});

export const B17C_OTHER_MONIES_CODES = Object.freeze({
  B11: 'Severance Pay',
  B12: 'Retiring Allowance',
  B13: 'Gratuity',
  B14: 'Sick Leave Credits',
  B15: 'Pay in Lieu of Notice',
  B16: 'Bonus',
  B17: 'Wages in Lieu / Other',
  B18: 'Profit Sharing',
  B19: 'Settlement',
  B20: 'Retirement Leave Credits',
  B21: 'Shift Premium',
  B22: 'Retroactive Pay',
  O00: 'Other Monies'
});

export const B2_SERIAL_RE = /^[A-Z]\d{8}$/;
export const B5_CRA_BN_RE = /^\d{9}RP\d{4}$/;
export const CA_POSTAL_RE = /^[A-CEGHJ-NPR-TVXY]\d[A-CEGHJ-NPR-TV-Z]\d[A-CEGHJ-NPR-TV-Z]\d$/;

export function isValidSin(raw) {
  const s = String(raw ?? '').trim();
  if (!/^\d{9}$/.test(s)) return { ok: false, reason: 'SIN must be exactly 9 digits with no spaces or hyphens.' };
  if (s === '000000000') return { ok: false, reason: 'SIN 000000000 is invalid.' };
  if (s.startsWith('8')) return { ok: false, reason: 'SIN starting with 8 is reserved for business numbers, not individuals.' };
  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    let d = Number.parseInt(s[i], 10);
    if (i % 2 === 1) {
      d *= 2;
      if (d >= 10) d -= 9;
    }
    sum += d;
  }
  if (sum % 10 !== 0) return { ok: false, reason: `SIN "${s}" fails Canadian Mod-10 (Luhn) check digit verification.` };
  return { ok: true, reason: null };
}

export function isValidCraBn(raw) {
  return B5_CRA_BN_RE.test(String(raw ?? '').trim());
}

export function isValidCanadianPostal(raw) {
  return CA_POSTAL_RE.test(String(raw ?? '').trim());
}

export function isValidB2Serial(raw) {
  return B2_SERIAL_RE.test(String(raw ?? '').trim());
}
