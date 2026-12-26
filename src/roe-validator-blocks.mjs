// Block 15 (B15A/B15B/B15C BigInt lookback), Block 16, Block 17A/B/C & Block 18 validators.

import {
  parseStrictCents, formatCad, isValidIsoDate,
  MAX_PP_AMOUNT_CENTS, MAX_B15B_TOTAL_CENTS
} from './cents.mjs';
import {
  B16_REASON_CODES, B16_PAPER_TO_XML_HINT, B17A_VACATION_CODES,
  B17C_OTHER_MONIES_CODES, MAX_B18_LENGTH
} from './roe-spec.mjs';

export function validateB15Blocks(roe, ppSpec, addIssue) {
  let b15aHours = null;
  if (!roe.b15aRaw) {
    addIssue('error', 'ROE_B15A_MISSING', 'B15A', 'Block 15A (Total Insurable Hours) is required.');
  } else if (/\./.test(roe.b15aRaw)) {
    addIssue('error', 'ROE_B15A_DECIMAL', 'B15A',
      `Block 15A "${roe.b15aRaw}" contains decimals. Service Canada W-2.0 rejects decimal hours — enter a whole integer (0–9999).`);
  } else if (!/^\d{1,4}$/.test(roe.b15aRaw)) {
    addIssue('error', 'ROE_B15A_INVALID', 'B15A', `Block 15A "${roe.b15aRaw}" must be a non-negative integer from 0 to 9999.`);
  } else {
    b15aHours = Number.parseInt(roe.b15aRaw, 10);
  }

  let b15bCents = null;
  const parsedB15b = parseStrictCents(roe.b15bRaw, { allowZero: true, maxCents: MAX_B15B_TOTAL_CENTS, label: 'Block 15B' });
  if (!parsedB15b.ok) {
    addIssue('error', 'ROE_B15B_INVALID', 'B15B', parsedB15b.error);
  } else {
    b15bCents = parsedB15b.cents;
  }

  const parsedPeriods = [];
  if (!roe.b15cPresent || roe.payPeriods.length === 0) {
    addIssue('error', 'ROE_B15C_EMPTY', 'B15C', 'Block 15C must contain at least one <PP nbr="1"><AMT> pay period entry.');
  } else {
    if (ppSpec && roe.payPeriods.length > ppSpec.maxPeriods) {
      addIssue('error', 'ROE_B15C_OVER_MAX', 'B15C',
        `Block 15C has ${roe.payPeriods.length} periods, exceeding maximum ${ppSpec.maxPeriods} for pay period type "${ppSpec.code}" (${ppSpec.label}).`);
    }
    const seen = new Set();
    let expectedNbr = 1;
    let seqValid = true;
    for (const pp of roe.payPeriods) {
      const nbrValid = /^[1-9]\d*$/.test(pp.nbrRaw);
      const nbr = nbrValid ? Number.parseInt(pp.nbrRaw, 10) : null;
      if (!nbrValid) {
        addIssue('error', 'ROE_B15C_NBR_INVALID', 'B15C', `Pay period attribute nbr="${pp.nbrRaw}" must be a positive integer starting at 1.`, pp.line);
        seqValid = false;
      } else if (seen.has(nbr)) {
        addIssue('error', 'ROE_B15C_NBR_DUP', 'B15C', `Duplicate Block 15C pay period nbr="${nbr}".`, pp.line);
        seqValid = false;
      } else {
        seen.add(nbr);
        if (nbr !== expectedNbr) {
          addIssue('error', 'ROE_B15C_NBR_GAP', 'B15C', `Block 15C pay period numbering is not contiguous: expected nbr="${expectedNbr}", got nbr="${nbr}".`, pp.line);
          seqValid = false;
        }
        expectedNbr = nbr + 1;
      }
      const amtRes = parseStrictCents(pp.amtRaw, { allowZero: true, maxCents: MAX_PP_AMOUNT_CENTS, label: `Block 15C PP #${pp.nbrRaw || '?'}` });
      if (!amtRes.ok) {
        addIssue('error', 'ROE_B15C_AMT_INVALID', 'B15C', amtRes.error, pp.line);
      }
      parsedPeriods.push({ nbr, nbrRaw: pp.nbrRaw, amtRaw: pp.amtRaw, amtCents: amtRes.cents, line: pp.line });
    }

    if (ppSpec && b15bCents !== null && seqValid && parsedPeriods.every((p) => p.amtCents !== null)) {
      const windowCount = Math.min(parsedPeriods.length, ppSpec.b15bWindow);
      let windowSum = 0n;
      for (let i = 0; i < windowCount; i += 1) {
        windowSum += parsedPeriods[i].amtCents;
      }
      if (windowSum !== b15bCents) {
        addIssue('error', 'ROE_B15B_MISMATCH', 'B15B',
          `Block 15B (${formatCad(b15bCents)}) does not equal sum of first ${windowCount} Block 15C periods (${formatCad(windowSum)}) for type "${ppSpec.code}" (official window: ${ppSpec.b15bWindow}).`);
      }
      return { b15aHours, b15bCents, parsedPeriods, windowCount, windowSumCents: windowSum };
    }
  }
  return { b15aHours, b15bCents, parsedPeriods, windowCount: 0, windowSumCents: null };
}

export function validateB16ToB18Blocks(roe, addIssue) {
  if (!roe.b16.present) {
    addIssue('error', 'ROE_B16_MISSING', 'B16', 'Block 16 (Reason Code & Employer Contact) is required.');
  } else {
    const cd = roe.b16.cd;
    if (!cd) {
      addIssue('error', 'ROE_B16_CD_MISSING', 'B16', 'Block 16 <CD> reason code is required.');
    } else if (/^[A-Z]$/.test(cd) && B16_PAPER_TO_XML_HINT[cd]) {
      addIssue('error', 'ROE_B16_PAPER_CODE', 'B16',
        `Block 16 "${cd}" is a 1-character paper ROE code. W-2.0 XML requires a 3-character subcode (e.g., "${B16_PAPER_TO_XML_HINT[cd]}").`);
    } else if (!B16_REASON_CODES[cd]) {
      addIssue('error', 'ROE_B16_CD_INVALID', 'B16', `Block 16 "${cd}" is not a valid Service Canada W-2.0 3-character reason subcode.`);
    } else if (cd.startsWith('K') && !roe.b18) {
      addIssue('error', 'ROE_B18_REQUIRED_FOR_K', 'B18', `Block 18 comment is mandatory when Block 16 reason code is "${cd}" (K00–K17).`);
    }
    if (!roe.b16.fn) addIssue('error', 'ROE_B16_FN_MISSING', 'B16', 'Block 16 contact first name (<FN>) is required.');
    if (!roe.b16.ln) addIssue('error', 'ROE_B16_LN_MISSING', 'B16', 'Block 16 contact last name (<LN>) is required.');
    if (!/^\d{3}$/.test(roe.b16.ac)) addIssue('error', 'ROE_B16_AC_INVALID', 'B16', `Block 16 area code <AC> "${roe.b16.ac}" must be exactly 3 digits.`);
    if (!/^\d{7}$/.test(roe.b16.tel)) addIssue('error', 'ROE_B16_TEL_INVALID', 'B16', `Block 16 telephone <TEL> "${roe.b16.tel}" must be exactly 7 digits (no dashes).`);
    if (roe.b16.ext && !/^\d{1,6}$/.test(roe.b16.ext)) {
      addIssue('error', 'ROE_B16_EXT_INVALID', 'B16', `Block 16 extension <EXT> "${roe.b16.ext}" must be 1–6 digits.`);
    }
  }

  const parsedB17a = [];
  if (roe.b17a.length > 3) addIssue('error', 'ROE_B17A_OVER_MAX', 'B17A', `Block 17A allows at most 3 <VP> entries (found ${roe.b17a.length}).`);
  roe.b17a.forEach((vp, idx) => {
    if (vp.nbrRaw !== String(idx + 1)) addIssue('error', 'ROE_B17A_NBR', 'B17A', `Block 17A <VP> nbr="${vp.nbrRaw}" must be contiguous starting at 1 (expected ${idx + 1}).`, vp.line);
    if (!B17A_VACATION_CODES[vp.cd]) addIssue('error', 'ROE_B17A_CD', 'B17A', `Block 17A <CD> "${vp.cd}" must be 1, 2, 3, or 4.`, vp.line);
    const amt = parseStrictCents(vp.amtRaw, { allowZero: true, maxCents: MAX_B15B_TOTAL_CENTS, label: `Block 17A VP #${idx + 1}` });
    if (!amt.ok) addIssue('error', 'ROE_B17A_AMT', 'B17A', amt.error, vp.line);
    if (vp.sd && !isValidIsoDate(vp.sd)) addIssue('error', 'ROE_B17A_SD', 'B17A', `Block 17A start date "${vp.sd}" is invalid YYYY-MM-DD.`, vp.line);
    if (vp.ed && !isValidIsoDate(vp.ed)) addIssue('error', 'ROE_B17A_ED', 'B17A', `Block 17A end date "${vp.ed}" is invalid YYYY-MM-DD.`, vp.line);
    if (vp.sd && vp.ed && isValidIsoDate(vp.sd) && isValidIsoDate(vp.ed) && vp.sd > vp.ed) {
      addIssue('error', 'ROE_B17A_RANGE', 'B17A', `Block 17A start date (${vp.sd}) cannot be after end date (${vp.ed}).`, vp.line);
    }
    parsedB17a.push({ ...vp, amtCents: amt.cents });
  });

  const parsedB17b = [];
  if (roe.b17b.length > 10) addIssue('error', 'ROE_B17B_OVER_MAX', 'B17B', `Block 17B allows at most 10 <SH> entries (found ${roe.b17b.length}).`);
  roe.b17b.forEach((sh, idx) => {
    if (sh.nbrRaw !== String(idx + 1)) addIssue('error', 'ROE_B17B_NBR', 'B17B', `Block 17B <SH> nbr="${sh.nbrRaw}" must be contiguous starting at 1 (expected ${idx + 1}).`, sh.line);
    if (!isValidIsoDate(sh.dt)) addIssue('error', 'ROE_B17B_DT', 'B17B', `Block 17B statutory holiday date "${sh.dt}" must be a valid YYYY-MM-DD date.`, sh.line);
    const amt = parseStrictCents(sh.amtRaw, { allowZero: true, maxCents: MAX_B15B_TOTAL_CENTS, label: `Block 17B SH #${idx + 1}` });
    if (!amt.ok) addIssue('error', 'ROE_B17B_AMT', 'B17B', amt.error, sh.line);
    parsedB17b.push({ ...sh, amtCents: amt.cents });
  });

  const parsedB17c = [];
  if (roe.b17c.length > 3) addIssue('error', 'ROE_B17C_OVER_MAX', 'B17C', `Block 17C allows at most 3 <OM> entries (found ${roe.b17c.length}).`);
  roe.b17c.forEach((om, idx) => {
    if (om.nbrRaw !== String(idx + 1)) addIssue('error', 'ROE_B17C_NBR', 'B17C', `Block 17C <OM> nbr="${om.nbrRaw}" must be contiguous starting at 1 (expected ${idx + 1}).`, om.line);
    if (!B17C_OTHER_MONIES_CODES[om.cd]) addIssue('error', 'ROE_B17C_CD', 'B17C', `Block 17C other monies code "${om.cd}" is not a valid Service Canada W-2.0 code.`, om.line);
    const amt = parseStrictCents(om.amtRaw, { allowZero: true, maxCents: MAX_B15B_TOTAL_CENTS, label: `Block 17C OM #${idx + 1}` });
    if (!amt.ok) addIssue('error', 'ROE_B17C_AMT', 'B17C', amt.error, om.line);
    parsedB17c.push({ ...om, amtCents: amt.cents });
  });

  if (roe.b18 && roe.b18.length > MAX_B18_LENGTH) {
    addIssue('error', 'ROE_B18_TOO_LONG', 'B18', `Block 18 comments length (${roe.b18.length}) exceeds Service Canada W-2.0 limit of ${MAX_B18_LENGTH} characters.`);
  }

  return { parsedB17a, parsedB17b, parsedB17c };
}
