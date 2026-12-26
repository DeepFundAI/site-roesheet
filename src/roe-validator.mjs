// Service Canada ROE Web W-2.0 (.BLK XML) batch & record validator.

import { parseRoeBlk } from './roe-parser.mjs';
import { isValidIsoDate, MAX_BLK_UTF8_BYTES } from './cents.mjs';
import {
  ROE_FILE_VERSION, MAX_ROES_PER_BATCH, PAY_PERIOD_TYPES,
  isValidSin, isValidCraBn, isValidCanadianPostal, isValidB2Serial
} from './roe-spec.mjs';
import { validateB15Blocks, validateB16ToB18Blocks } from './roe-validator-blocks.mjs';

function validateSingleRoe(roe) {
  const issues = [];
  const addIssue = (severity, code, block, message, line = roe.line) => {
    issues.push({ severity, code, block, message, line, roeIndex: roe.index });
  };

  for (const dup of roe.duplicateBlocks || []) {
    addIssue(
      'error',
      'ROE_DUP_BLOCK',
      dup.block,
      `Duplicate single-instance XML element <${dup.tag}> inside <${dup.parent}> (found ${dup.count}; Service Canada W-2.0 allows maxOccurs=1).`,
      dup.line
    );
  }

  if (roe.printingLanguage !== 'E' && roe.printingLanguage !== 'F') {
    addIssue('error', 'ROE_ATTR_LANG', 'ROE', `ROE attribute PrintingLanguage="${roe.printingLanguage}" must be "E" (English) or "F" (French).`);
  }
  if (roe.issue !== 'D' && roe.issue !== 'S') {
    addIssue('error', 'ROE_ATTR_ISSUE', 'ROE', `ROE attribute Issue="${roe.issue}" must be "D" (Draft) or "S" (Submit).`);
  }

  if (roe.b2 && !isValidB2Serial(roe.b2)) {
    addIssue('error', 'ROE_B2_INVALID', 'B2', `Block 2 Amended Serial Number "${roe.b2}" must match 9-character format [A-Z][0-9]{8}.`);
  }
  if (roe.b3 && roe.b3.length > 20) {
    addIssue('error', 'ROE_B3_TOO_LONG', 'B3', `Block 3 Employer Payroll Reference "${roe.b3}" exceeds 20 characters.`);
  }
  if (!isValidCraBn(roe.b5)) {
    addIssue('error', 'ROE_B5_INVALID', 'B5', `Block 5 CRA Payroll Business Number "${roe.b5}" must be 15 characters matching 9 digits + "RP" + 4 digits (e.g. 123456789RP0001).`);
  }

  const ppSpec = PAY_PERIOD_TYPES[roe.b6] || null;
  if (!ppSpec) {
    addIssue('error', 'ROE_B6_INVALID', 'B6', `Block 6 Pay Period Type "${roe.b6}" must be one of W, B, S, E, M, O, or H.`);
  }
  if (!isValidCanadianPostal(roe.b7)) {
    addIssue('error', 'ROE_B7_INVALID', 'B7', `Block 7 Employer Postal Code "${roe.b7}" must be 6 uppercase Canadian characters with no spaces or hyphens (e.g. M5V2T6).`);
  }

  const sinCheck = isValidSin(roe.b8);
  if (!sinCheck.ok) {
    addIssue('error', 'ROE_B8_SIN_INVALID', 'B8', `Block 8 Employee SIN invalid: ${sinCheck.reason}`);
  }

  if (!roe.b9.present) {
    addIssue('error', 'ROE_B9_MISSING', 'B9', 'Block 9 (Employee Name & Address) is required.');
  } else {
    if (!roe.b9.fn) addIssue('error', 'ROE_B9_FN_MISSING', 'B9', 'Block 9 Employee First Name (<FN>) is required.');
    if (!roe.b9.ln) addIssue('error', 'ROE_B9_LN_MISSING', 'B9', 'Block 9 Employee Last Name (<LN>) is required.');
    if (!roe.b9.a1) addIssue('error', 'ROE_B9_A1_MISSING', 'B9', 'Block 9 Employee Address Line 1 (<A1>) is required.');
    if (roe.b9.pc && roe.b9.pc.length === 6 && !isValidCanadianPostal(roe.b9.pc)) {
      addIssue('warning', 'ROE_B9_PC_WARN', 'B9', `Block 9 Employee Postal Code "${roe.b9.pc}" does not match standard 6-char Canadian postal format.`);
    }
  }

  const b10Ok = isValidIsoDate(roe.b10);
  const b11Ok = isValidIsoDate(roe.b11);
  const b12Ok = isValidIsoDate(roe.b12);
  if (!b10Ok) addIssue('error', 'ROE_B10_INVALID', 'B10', `Block 10 First Day Worked "${roe.b10}" must be a valid Gregorian date YYYY-MM-DD.`);
  if (!b11Ok) addIssue('error', 'ROE_B11_INVALID', 'B11', `Block 11 Last Day Paid "${roe.b11}" must be a valid Gregorian date YYYY-MM-DD.`);
  if (!b12Ok) addIssue('error', 'ROE_B12_INVALID', 'B12', `Block 12 Final Pay Period Ending Date "${roe.b12}" must be a valid Gregorian date YYYY-MM-DD.`);
  if (b10Ok && b11Ok && roe.b10 > roe.b11) {
    addIssue('error', 'ROE_DATE_ORDER_B10_B11', 'B10/B11', `Chronological error: Block 10 (${roe.b10}) cannot be after Block 11 (${roe.b11}).`);
  }
  if (b11Ok && b12Ok && roe.b11 > roe.b12) {
    addIssue('error', 'ROE_DATE_ORDER_B11_B12', 'B11/B12', `Chronological error: Block 11 (${roe.b11}) cannot be after Block 12 (${roe.b12}).`);
  }

  if (!roe.b14.present || !['Y', 'N', 'U'].includes(roe.b14.cd)) {
    addIssue('error', 'ROE_B14_CD_INVALID', 'B14', `Block 14 Expected Recall <CD> "${roe.b14.cd}" must be Y (Yes), N (Not returning), or U (Unknown).`);
  } else if (roe.b14.cd === 'Y') {
    if (!isValidIsoDate(roe.b14.dt)) {
      addIssue('error', 'ROE_B14_DT_REQUIRED', 'B14', `Block 14 Recall Date <DT> "${roe.b14.dt}" must be a valid YYYY-MM-DD date when <CD> is Y.`);
    } else if (b11Ok && roe.b14.dt <= roe.b11) {
      addIssue('error', 'ROE_B14_DT_ORDER', 'B14', `Block 14 Recall Date (${roe.b14.dt}) must be strictly after Block 11 Last Day Paid (${roe.b11}).`);
    }
  } else if (roe.b14.dt) {
    addIssue('error', 'ROE_B14_DT_FORBIDDEN', 'B14', `Block 14 Recall Date <DT> must be blank when <CD> is "${roe.b14.cd}".`);
  }

  const b15 = validateB15Blocks(roe, ppSpec, addIssue);
  const b17 = validateB16ToB18Blocks(roe, addIssue);
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  return {
    ...roe,
    employeeName: [roe.b9.fn, roe.b9.mn, roe.b9.ln].filter(Boolean).join(' ') || `ROE #${roe.index}`,
    payPeriodSpec: ppSpec,
    b15aHours: b15.b15aHours,
    b15bCents: b15.b15bCents,
    parsedPeriods: b15.parsedPeriods,
    windowCount: b15.windowCount,
    windowSumCents: b15.windowSumCents,
    parsedB17a: b17.parsedB17a,
    parsedB17b: b17.parsedB17b,
    parsedB17c: b17.parsedB17c,
    audit: { pass: errorCount === 0, errorCount, warningCount, issues }
  };
}

export function validateRoeBlk(rawXml, { filename = '' } = {}) {
  const parsed = parseRoeBlk(rawXml, { filename });
  const batchIssues = [];
  const addBatch = (severity, code, block, message, line = 1) => {
    batchIssues.push({ severity, code, block, message, line, roeIndex: 0 });
  };

  if (!String(rawXml ?? '').trim()) {
    addBatch('error', 'ROE_EMPTY_INPUT', 'FILE', 'Input is empty. Paste or drop a Service Canada W-2.0 .BLK XML file.');
  }
  if (parsed.foreignError) {
    addBatch('error', 'ROE_FOREIGN_FORMAT', 'FILE', parsed.foreignError);
  }
  if (parsed.exceedsMaxBytes) {
    addBatch('error', 'ROE_FILE_SIZE', 'FILE', `File size (${parsed.byteSize.toLocaleString()} bytes) exceeds Service Canada ROE Web 1 MB (${MAX_BLK_UTF8_BYTES.toLocaleString()} bytes) limit.`);
  }
  if (parsed.disallowedChars.length > 0) {
    const sample = parsed.disallowedChars.map((c) => c.code).join(', ');
    addBatch('error', 'ROE_CHARSET', 'FILE', `Disallowed control or out-of-range UTF-8 characters found (${sample}).`);
  }
  if (filename && !/\.blk$/i.test(filename)) {
    addBatch('warning', 'ROE_EXT_WARN', 'FILE', `File "${filename}" does not end with .BLK. Service Canada ROE Web requires a .BLK file extension on upload.`);
  }
  for (const xe of parsed.xmlErrors) {
    addBatch('error', 'ROE_XML_SYNTAX', 'XML', xe.message, xe.line);
  }

  if (!parsed.foreignError && parsed.xmlErrors.length === 0 && String(rawXml ?? '').trim()) {
    if (!parsed.header) {
      addBatch('error', 'ROE_ROOT_MISSING', 'ROEHEADER', `Root element must be <ROEHEADER> (found "${parsed.rootTag || 'none'}").`);
    } else if (parsed.header.fileVersion !== ROE_FILE_VERSION) {
      addBatch('error', 'ROE_VERSION_INVALID', 'ROEHEADER', `ROEHEADER FileVersion="${parsed.header.fileVersion}" must be strictly "${ROE_FILE_VERSION}".`, parsed.header.line);
    }
    if (parsed.roes.length === 0) {
      addBatch('error', 'ROE_ZERO_RECORDS', 'ROEHEADER', 'Batch contains 0 <ROE> records. Service Canada requires 1 to 1,200 <ROE> records per .BLK file.');
    } else if (parsed.roes.length > MAX_ROES_PER_BATCH) {
      addBatch('error', 'ROE_OVER_1200', 'ROEHEADER', `Batch contains ${parsed.roes.length} <ROE> records, exceeding Service Canada maximum of ${MAX_ROES_PER_BATCH} per .BLK file.`);
    }
  }

  const roes = parsed.roes.map(validateSingleRoe);
  const batchHasError = batchIssues.some((i) => i.severity === 'error');
  const cleanRoes = batchHasError ? [] : roes.filter((r) => r.audit.pass);
  const rejectedRoes = roes.filter((r) => !r.audit.pass);
  const allIssues = [...batchIssues, ...roes.flatMap((r) => r.audit.issues)];
  const totalErrors = allIssues.filter((i) => i.severity === 'error').length;
  const totalWarnings = allIssues.filter((i) => i.severity === 'warning').length;
  const totalB15bCents = roes.reduce((acc, r) => (r.b15bCents !== null ? acc + r.b15bCents : acc), 0n);

  return {
    filename,
    byteSize: parsed.byteSize,
    header: parsed.header,
    batchIssues,
    allIssues,
    roes,
    cleanRoes,
    rejectedRoes,
    totalErrors,
    totalWarnings,
    totalB15bCents,
    batchHasError,
    pass: totalErrors === 0 && roes.length > 0
  };
}
