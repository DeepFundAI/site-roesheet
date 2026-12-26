// Vector layout sections for ROE-Compatible Reference Summary PDF (US Letter 612x792pt).

import { formatCad, maskSin } from './cents.mjs';
import { B16_REASON_CODES, B17A_VACATION_CODES, B17C_OTHER_MONIES_CODES } from './roe-spec.mjs';
import { lineCmd, rectCmd, txtCmd, rightTxtCmd, clipText, wrapTextLines } from './pdf-roe-primitives.mjs';

export const LEFT = 28;
export const RIGHT = 584;
export const FULL_W = RIGHT - LEFT;

function box(cmds, x, y, w, h, title) {
  cmds.push('0.96 0.97 0.99 rg', rectCmd(x, y, w, 13, true));
  cmds.push('0.55 0.61 0.70 RG 0.6 w', rectCmd(x, y, w, h, false), lineCmd(x, y + 13, x + w, y + 13));
  cmds.push('0.10 0.20 0.36 rg', txtCmd('F2', 7.2, x + 5, y + 9.5, title));
  cmds.push('0.07 0.09 0.14 rg');
}

export function drawHeaderAndFooter(cmds, roe, pageNum, totalPages, recordIdx, totalRecords) {
  cmds.push('0.10 0.21 0.36 rg', rectCmd(LEFT, 22, FULL_W, 32, true));
  cmds.push('0.76 0.13 0.18 rg', rectCmd(LEFT, 22, 6, 32, true));
  cmds.push('1 1 1 rg', txtCmd('F2', 10.5, LEFT + 12, 35, 'RECORD OF EMPLOYMENT (ROE-COMPATIBLE REFERENCE SUMMARY)'));
  cmds.push('0.84 0.90 0.98 rg', txtCmd('F1', 6.8, LEFT + 12, 47.5,
    'NOT affiliated with or endorsed by Service Canada / ESDC. Internal audit copy only - submit official ROE via Service Canada ROE Web.'));
  cmds.push('1 1 1 rg', rightTxtCmd('F4', 8.5, RIGHT - 8, 35, `Page ${pageNum} of ${totalPages}`));

  cmds.push('0.62 0.68 0.76 RG 0.6 w', lineCmd(LEFT, 756, RIGHT, 756));
  cmds.push('0.25 0.31 0.40 rg',
    txtCmd('F2', 6.8, LEFT, 766, 'NOT affiliated with, endorsed by, or certified by Service Canada or ESDC. Reference PDF only - not an official ROE form.'),
    txtCmd('F1', 6.6, LEFT, 776, `100% browser-local vector PDF (CSP connect-src none, 0 SIN/PII upload) | ROESheet Local (roe.deepfundai.com) | W-2.0 | Record ${recordIdx} of ${totalRecords}`)
  );
}

export function drawContinuationBanner(cmds, roe, revealSin) {
  cmds.push('0.93 0.95 0.98 rg', rectCmd(LEFT, 60, FULL_W, 24, true));
  cmds.push('0.55 0.61 0.70 RG 0.6 w', rectCmd(LEFT, 60, FULL_W, 24, false));
  const shortName = clipText(roe.employeeName, 42);
  cmds.push('0.10 0.20 0.36 rg', txtCmd('F2', 8.0, LEFT + 6, 75,
    `CONTINUATION - B9: ${shortName} | B8 SIN: ${maskSin(roe.b8, revealSin)} | B5 BN: ${roe.b5} | B6: ${roe.b6}`));
}

export function drawPrimaryBlocks(cmds, roe, revealSin) {
  const y1 = 60;
  box(cmds, LEFT, y1, 164, 38, 'B5 CRA PAYROLL BN');
  cmds.push(txtCmd('F4', 10, LEFT + 5, y1 + 29, clipText(roe.b5 || '-', 20)));

  box(cmds, LEFT + 164, y1, 136, 38, 'B6 PAY PERIOD TYPE');
  const ppLbl = roe.payPeriodSpec ? `${roe.b6} - ${roe.payPeriodSpec.label}` : (roe.b6 || '-');
  cmds.push(txtCmd('F2', 8.5, LEFT + 169, y1 + 28, clipText(ppLbl, 24)));

  box(cmds, LEFT + 300, y1, 134, 38, 'B7 POSTAL / LANG / ISSUE');
  cmds.push(txtCmd('F3', 8.6, LEFT + 305, y1 + 28, clipText(`${roe.b7 || '-'} | ${roe.printingLanguage || '-'} | ${roe.issue || '-'}`, 21)));

  box(cmds, LEFT + 434, y1, 122, 38, 'B2 AMENDED / B3 REF');
  cmds.push(txtCmd('F3', 8.2, LEFT + 439, y1 + 28, clipText(`${roe.b2 || 'None'} / ${roe.b3 || '-'}`, 19)));

  const y2 = 104;
  box(cmds, LEFT, y2, 344, 70, 'B9 EMPLOYEE NAME & ADDRESS');
  const nameLines = wrapTextLines(roe.employeeName, 54, 2);
  nameLines.forEach((ln, idx) => cmds.push(txtCmd('F2', 8.4, LEFT + 5, y2 + 24.5 + idx * 12.5, ln)));
  const addr = [roe.b9?.a1, roe.b9?.a2, roe.b9?.a3, roe.b9?.pc].filter(Boolean).join(', ');
  const addrLines = wrapTextLines(addr, 62, 2);
  addrLines.forEach((ln, idx) => cmds.push(txtCmd('F1', 7.6, LEFT + 5, y2 + 50.5 + idx * 10.5, ln)));

  box(cmds, LEFT + 344, y2, 212, 70, 'B8 EMPLOYEE SIN & AUDIT STATUS');
  cmds.push(txtCmd('F4', 11.5, LEFT + 350, y2 + 31, maskSin(roe.b8, revealSin)));
  cmds.push('0.35 0.42 0.52 rg', txtCmd('F1', 7.2, LEFT + 350, y2 + 43, revealSin ? 'SIN Visibility: FULL (Unmasked)' : 'SIN Visibility: MASKED (Default Privacy)'));
  if (roe.audit?.pass) {
    cmds.push('0.05 0.48 0.31 rg', txtCmd('F2', 8.5, LEFT + 350, y2 + 59, `AUDIT: CLEAN (0 Errors, ${roe.audit.warningCount} Warn)`));
  } else {
    cmds.push('0.75 0.12 0.22 rg', txtCmd('F2', 8.5, LEFT + 350, y2 + 59, `AUDIT: REJECTED (${roe.audit?.errorCount ?? 0} Errors)`));
  }

  const y3 = 180;
  box(cmds, LEFT, y3, 126, 38, 'B10 FIRST DAY WORKED');
  cmds.push(txtCmd('F4', 9.5, LEFT + 6, y3 + 29, roe.b10 || '-'));
  box(cmds, LEFT + 126, y3, 126, 38, 'B11 LAST DAY PAID');
  cmds.push(txtCmd('F4', 9.5, LEFT + 132, y3 + 29, roe.b11 || '-'));
  box(cmds, LEFT + 252, y3, 134, 38, 'B12 FINAL PERIOD END');
  cmds.push(txtCmd('F4', 9.5, LEFT + 258, y3 + 29, roe.b12 || '-'));
  box(cmds, LEFT + 386, y3, 170, 38, 'B14 EXPECTED RECALL');
  const recallTxt = roe.b14?.cd === 'Y' ? `Y - Expected ${roe.b14.dt || '-'}` : (roe.b14?.cd === 'N' ? 'N - Not Returning' : (roe.b14?.cd === 'U' ? 'U - Unknown' : '-'));
  cmds.push(txtCmd('F2', 8.6, LEFT + 392, y3 + 29, clipText(recallTxt, 28)));

  const y4 = 224;
  box(cmds, LEFT, y4, 136, 48, 'B15A INSURABLE HOURS');
  cmds.push(txtCmd('F4', 12, LEFT + 6, y4 + 28.5, roe.b15aRaw ? `${roe.b15aRaw} hrs` : '-'));
  cmds.push('0.35 0.42 0.52 rg', txtCmd('F1', 6.8, LEFT + 6, y4 + 43.5, 'Integer only (0-9999)'));

  box(cmds, LEFT + 136, y4, 212, 48, 'B15B TOTAL INSURABLE EARNINGS');
  const b15bTxt = roe.b15bCents !== null ? `${formatCad(roe.b15bCents)} CAD` : (roe.b15bRaw || 'INVALID');
  cmds.push(txtCmd('F4', 11.2, LEFT + 142, y4 + 28.5, clipText(b15bTxt, 24)));
  const winTxt = roe.windowCount > 0 && roe.windowSumCents !== null
    ? `Window 1..${roe.windowCount}: ${formatCad(roe.windowSumCents)} (${roe.windowSumCents === roe.b15bCents ? 'MATCH' : 'MISMATCH'})`
    : 'Lookback check unavailable';
  cmds.push('0.25 0.32 0.42 rg', txtCmd('F1', 6.9, LEFT + 142, y4 + 43.5, clipText(winTxt, 44)));

  box(cmds, LEFT + 348, y4, 208, 48, 'B16 REASON & EMPLOYER CONTACT');
  const rDesc = B16_REASON_CODES[roe.b16?.cd] || 'Invalid/Unknown';
  cmds.push(txtCmd('F2', 8.2, LEFT + 353, y4 + 26, clipText(`${roe.b16?.cd || '-'} - ${rDesc}`, 36)));
  const cTel = `${roe.b16?.fn || ''} ${roe.b16?.ln || ''} (${roe.b16?.ac || '---'}) ${roe.b16?.tel || '-------'}${roe.b16?.ext ? ` x${roe.b16.ext}` : ''}`.trim();
  cmds.push('0.20 0.26 0.35 rg', txtCmd('F1', 7.3, LEFT + 353, y4 + 40, clipText(cTel, 42)));

  const y5 = 278;
  box(cmds, LEFT, y5, 256, 70, 'B17A VACATION / B17B STAT / B17C OTHER MONIES');
  const b17Lines = [];
  (roe.parsedB17a || []).forEach((v) => b17Lines.push(`B17A [${v.cd}] ${B17A_VACATION_CODES[v.cd] || ''}: ${v.amtCents !== null ? formatCad(v.amtCents) : v.amtRaw}`));
  (roe.parsedB17b || []).forEach((s) => b17Lines.push(`B17B Stat ${s.dt}: ${s.amtCents !== null ? formatCad(s.amtCents) : s.amtRaw}`));
  (roe.parsedB17c || []).forEach((o) => b17Lines.push(`B17C [${o.cd}] ${B17C_OTHER_MONIES_CODES[o.cd] || ''}: ${o.amtCents !== null ? formatCad(o.amtCents) : o.amtRaw}`));
  if (b17Lines.length === 0) b17Lines.push('None reported in Blocks 17A, 17B, or 17C.');
  b17Lines.slice(0, 4).forEach((ln, idx) => cmds.push(txtCmd('F1', 7.2, LEFT + 5, y5 + 24 + idx * 10.6, clipText(ln, 54))));
  if (b17Lines.length > 4) cmds.push('0.35 0.42 0.52 rg', txtCmd('F1', 6.8, LEFT + 5, y5 + 66, `+${b17Lines.length - 4} additional Block 17 items in XML`));

  box(cmds, LEFT + 256, y5, 300, 70, 'B18 COMMENTS (MAX 400 CHARS; REQUIRED FOR K00-K17)');
  const cmtLines = wrapTextLines(roe.b18 || 'No Block 18 comments.', 76, 5);
  cmtLines.forEach((ln, idx) => cmds.push(txtCmd('F1', 7.1, LEFT + 261, y5 + 23.5 + idx * 10.2, ln)));
}

export function drawPayPeriodsGrid(cmds, roe, slice, startY, rowsPerCol) {
  const colW = 272;
  const gap = 12;
  const rowH = 16.5;
  const winLimit = roe.payPeriodSpec?.b15bWindow ?? 0;

  cmds.push('0.10 0.20 0.36 rg', txtCmd('F2', 8.5, LEFT, startY + 10,
    `B15C INSURABLE EARNINGS BY PAY PERIOD (${slice.length} shown on this page; ${roe.parsedPeriods.length} total periods)`));
  const tableTop = startY + 16;

  for (let c = 0; c < 2; c += 1) {
    const cx = LEFT + c * (colW + gap);
    cmds.push('0.88 0.92 0.97 rg', rectCmd(cx, tableTop, colW, 16, true));
    cmds.push('0.50 0.58 0.68 RG 0.6 w', rectCmd(cx, tableTop, colW, 16 + rowsPerCol * rowH, false));
    cmds.push('0.10 0.20 0.36 rg',
      txtCmd('F2', 7.5, cx + 6, tableTop + 11, 'PP #'),
      txtCmd('F2', 7.5, cx + 52, tableTop + 11, 'B15B Window'),
      rightTxtCmd('F2', 7.5, cx + colW - 8, tableTop + 11, 'Insurable Earnings (CAD)')
    );
    for (let r = 0; r < rowsPerCol; r += 1) {
      const idx = c * rowsPerCol + r;
      const ry = tableTop + 16 + r * rowH;
      if (r % 2 === 1) {
        cmds.push('0.97 0.98 0.99 rg', rectCmd(cx + 0.5, ry, colW - 1, rowH, true));
      }
      cmds.push('0.80 0.84 0.90 RG 0.4 w', lineCmd(cx, ry, cx + colW, ry));
      const item = slice[idx];
      if (!item) continue;
      const inWin = item.nbr !== null && winLimit > 0 && item.nbr <= winLimit;
      cmds.push('0.08 0.11 0.17 rg', txtCmd('F3', 8.0, cx + 6, ry + 11.5, `PP ${String(item.nbr ?? item.nbrRaw).padStart(2, '0')}`));
      cmds.push(inWin ? '0.05 0.45 0.30 rg' : '0.45 0.50 0.58 rg',
        txtCmd('F2', 7.2, cx + 52, ry + 11.5, inWin ? 'IN WINDOW' : 'History'));
      const amtTxt = item.amtCents !== null ? formatCad(item.amtCents) : clipText(item.amtRaw || 'ERR', 16);
      cmds.push('0.07 0.09 0.14 rg', rightTxtCmd('F4', 8.4, cx + colW - 8, ry + 11.5, amtTxt));
    }
  }

  let pageSum = 0n;
  let allValid = true;
  for (const p of slice) {
    if (p.amtCents === null) allValid = false;
    else pageSum += p.amtCents;
  }
  const barY = tableTop + 16 + rowsPerCol * rowH + 8;
  cmds.push('0.91 0.94 0.99 rg', rectCmd(LEFT, barY, FULL_W, 24, true));
  cmds.push('0.35 0.48 0.68 RG 0.8 w', rectCmd(LEFT, barY, FULL_W, 24, false));
  const windowSummary = roe.windowCount > 0 && roe.windowSumCents !== null
    ? `Window Sum (1..${roe.windowCount}): ${formatCad(roe.windowSumCents)}`
    : 'Window Sum: N/A';
  cmds.push('0.10 0.20 0.36 rg',
    txtCmd('F2', 8.0, LEFT + 8, barY + 15, `Page Subtotal (${slice.length} periods): ${allValid ? formatCad(pageSum) : 'Contains invalid period amount'}`),
    rightTxtCmd('F4', 8.0, RIGHT - 8, barY + 15,
      `B15B Reported: ${roe.b15bCents !== null ? formatCad(roe.b15bCents) : 'INVALID'} | ${windowSummary}`)
  );
}
