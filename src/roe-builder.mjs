// Strict W-2.0 .BLK XML serializer (zero silent defaults/truncation) & Clean/Rejected splitter.

import { escapeXml, formatPlainDecimal, parseStrictCents, MAX_PP_AMOUNT_CENTS, MAX_B15B_TOTAL_CENTS } from './cents.mjs';
import { PAY_PERIOD_TYPES, ROE_FILE_VERSION } from './roe-spec.mjs';
import { validateRoeBlk } from './roe-validator.mjs';

function tag(name, val, indent = '    ') {
  return `${indent}<${name}>${escapeXml(val)}</${name}>`;
}

function serializeRoeObject(r) {
  const lines = [];
  const lang = String(r.printingLanguage ?? '').trim();
  const issue = String(r.issue ?? '').trim();
  lines.push(`  <ROE PrintingLanguage="${escapeXml(lang)}" Issue="${escapeXml(issue)}">`);
  if (String(r.b2 ?? '').trim()) lines.push(tag('B2', String(r.b2).trim()));
  if (String(r.b3 ?? '').trim()) lines.push(tag('B3', String(r.b3).trim()));
  lines.push(tag('B5', String(r.b5 ?? '').trim()));
  lines.push(tag('B6', String(r.b6 ?? '').trim()));
  lines.push(tag('B7', String(r.b7 ?? '').trim()));
  lines.push(tag('B8', String(r.b8 ?? '').trim()));

  lines.push('    <B9>');
  lines.push(tag('FN', String(r.b9?.fn ?? '').trim(), '      '));
  if (String(r.b9?.mn ?? '').trim()) lines.push(tag('MN', String(r.b9.mn).trim(), '      '));
  lines.push(tag('LN', String(r.b9?.ln ?? '').trim(), '      '));
  lines.push(tag('A1', String(r.b9?.a1 ?? '').trim(), '      '));
  if (String(r.b9?.a2 ?? '').trim()) lines.push(tag('A2', String(r.b9.a2).trim(), '      '));
  if (String(r.b9?.a3 ?? '').trim()) lines.push(tag('A3', String(r.b9.a3).trim(), '      '));
  if (String(r.b9?.pc ?? '').trim()) lines.push(tag('PC', String(r.b9.pc).trim(), '      '));
  lines.push('    </B9>');

  lines.push(tag('B10', String(r.b10 ?? '').trim()));
  lines.push(tag('B11', String(r.b11 ?? '').trim()));
  lines.push(tag('B12', String(r.b12 ?? '').trim()));

  lines.push('    <B14>');
  lines.push(tag('CD', String(r.b14?.cd ?? '').trim(), '      '));
  if (String(r.b14?.dt ?? '').trim()) lines.push(tag('DT', String(r.b14.dt).trim(), '      '));
  lines.push('    </B14>');

  lines.push(tag('B15A', String(r.b15aRaw ?? '').trim()));
  lines.push(tag('B15B', String(r.b15bRaw ?? '').trim()));

  lines.push('    <B15C>');
  (r.payPeriods || []).forEach((pp, idx) => {
    const nbr = pp.nbrRaw !== undefined && pp.nbrRaw !== '' ? String(pp.nbrRaw).trim() : String(idx + 1);
    lines.push(`      <PP nbr="${escapeXml(nbr)}"><AMT>${escapeXml(String(pp.amtRaw ?? '').trim())}</AMT></PP>`);
  });
  lines.push('    </B15C>');

  lines.push('    <B16>');
  lines.push(tag('CD', String(r.b16?.cd ?? '').trim(), '      '));
  lines.push(tag('FN', String(r.b16?.fn ?? '').trim(), '      '));
  lines.push(tag('LN', String(r.b16?.ln ?? '').trim(), '      '));
  lines.push(tag('AC', String(r.b16?.ac ?? '').trim(), '      '));
  lines.push(tag('TEL', String(r.b16?.tel ?? '').trim(), '      '));
  if (String(r.b16?.ext ?? '').trim()) lines.push(tag('EXT', String(r.b16.ext).trim(), '      '));
  lines.push('    </B16>');

  if ((r.b17a || []).length > 0) {
    lines.push('    <B17A>');
    r.b17a.forEach((vp, idx) => {
      const sd = String(vp.sd ?? '').trim() ? `<SD>${escapeXml(vp.sd.trim())}</SD>` : '';
      const ed = String(vp.ed ?? '').trim() ? `<ED>${escapeXml(vp.ed.trim())}</ED>` : '';
      lines.push(`      <VP nbr="${idx + 1}"><CD>${escapeXml(String(vp.cd ?? '').trim())}</CD><AMT>${escapeXml(String(vp.amtRaw ?? '').trim())}</AMT>${sd}${ed}</VP>`);
    });
    lines.push('    </B17A>');
  }
  if ((r.b17b || []).length > 0) {
    lines.push('    <B17B>');
    r.b17b.forEach((sh, idx) => {
      lines.push(`      <SH nbr="${idx + 1}"><DT>${escapeXml(String(sh.dt ?? '').trim())}</DT><AMT>${escapeXml(String(sh.amtRaw ?? '').trim())}</AMT></SH>`);
    });
    lines.push('    </B17B>');
  }
  if ((r.b17c || []).length > 0) {
    lines.push('    <B17C>');
    r.b17c.forEach((om, idx) => {
      lines.push(`      <OM nbr="${idx + 1}"><CD>${escapeXml(String(om.cd ?? '').trim())}</CD><AMT>${escapeXml(String(om.amtRaw ?? '').trim())}</AMT></OM>`);
    });
    lines.push('    </B17C>');
  }
  if (String(r.b18 ?? '').trim()) {
    lines.push(tag('B18', String(r.b18).trim()));
  }
  lines.push('  </ROE>');
  return lines.join('\n');
}

export function computeB15bFromPeriods(payPeriodType, payPeriods) {
  const spec = PAY_PERIOD_TYPES[String(payPeriodType ?? '').trim()];
  if (!spec) return { ok: false, cents: null, formatted: '', error: `Unknown pay period type "${payPeriodType}".` };
  if (!Array.isArray(payPeriods) || payPeriods.length === 0) {
    return { ok: false, cents: null, formatted: '', error: 'At least one Block 15C pay period is required.' };
  }
  const win = Math.min(payPeriods.length, spec.b15bWindow);
  let sum = 0n;
  for (let i = 0; i < win; i += 1) {
    const parsed = parseStrictCents(payPeriods[i]?.amtRaw, { allowZero: true, maxCents: MAX_PP_AMOUNT_CENTS, label: `PP #${i + 1}` });
    if (!parsed.ok) return { ok: false, cents: null, formatted: '', error: parsed.error };
    sum += parsed.cents;
  }
  if (sum > MAX_B15B_TOTAL_CENTS) {
    return { ok: false, cents: null, formatted: '', error: 'Computed B15B total exceeds $9,999,999.99.' };
  }
  return { ok: true, cents: sum, formatted: formatPlainDecimal(sum), windowCount: win, error: null };
}

export function buildRoeBlkFromRecords(records, { applicationVendor = 'ROESheet Local' } = {}) {
  if (!Array.isArray(records) || records.length === 0) {
    return { ok: false, xml: '', validation: null, errors: ['At least one ROE record is required to generate a .BLK file.'] };
  }
  const body = records.map(serializeRoeObject).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<ROEHEADER ApplicationVendor="${escapeXml(applicationVendor)}" FileVersion="${ROE_FILE_VERSION}">\n${body}\n</ROEHEADER>\n`;
  const validation = validateRoeBlk(xml, { filename: 'generated.BLK' });
  const errors = validation.allIssues.filter((i) => i.severity === 'error').map((i) => `ROE #${i.roeIndex || 'Batch'} [${i.block}] ${i.message}`);
  return { ok: validation.pass, xml: validation.pass ? xml : '', draftXml: xml, validation, errors };
}

export function splitRoeBlk(validation, mode = 'clean') {
  if (!validation || validation.batchHasError) {
    return { ok: false, xml: '', count: 0, error: 'Cannot split .BLK file while envelope/XML-level blocking errors exist.' };
  }
  const list = mode === 'clean' ? validation.cleanRoes : validation.rejectedRoes;
  if (!list || list.length === 0) {
    return { ok: false, xml: '', count: 0, error: `0 ${mode === 'clean' ? 'CLEAN' : 'REJECTED'} ROE records available to export.` };
  }
  const vendor = validation.header?.applicationVendor || 'ROESheet Local';
  const body = list.map((r) => `  ${r.rawXml.trim()}`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<ROEHEADER ApplicationVendor="${escapeXml(vendor)}" FileVersion="${ROE_FILE_VERSION}">\n${body}\n</ROEHEADER>\n`;

  if (mode === 'clean') {
    const check = validateRoeBlk(xml, { filename: 'clean.BLK' });
    if (!check.pass || check.cleanRoes.length !== list.length) {
      return { ok: false, xml: '', count: 0, error: 'Clean .BLK round-trip self-verification failed.' };
    }
  }
  return { ok: true, xml, count: list.length, error: null };
}
