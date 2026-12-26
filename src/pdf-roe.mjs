// Pure-JS vector ROE-Compatible Reference Summary PDF builder (US Letter 612x792pt).
// Supports 53-period weekly continuation pagination, masked/unmasked SIN, and French accents.

import { assemblePdf } from './pdf-roe-primitives.mjs';
import { drawHeaderAndFooter, drawContinuationBanner, drawPrimaryBlocks, drawPayPeriodsGrid } from './pdf-roe-blocks.mjs';

const FIRST_PAGE_ROWS = 15;    // 30 periods on page 1 (y=350..692 + subtotal bar y=700..724)
const CONT_PAGE_ROWS = 30;     // 60 periods capacity on continuation page (y=94..676 + subtotal bar)

function planRoePages(roe) {
  const periods = roe.parsedPeriods || [];
  const pages = [];
  const p1Slice = periods.slice(0, FIRST_PAGE_ROWS * 2);
  pages.push({ isFirst: true, slice: p1Slice, rowsPerCol: FIRST_PAGE_ROWS, startY: 355 });

  let offset = p1Slice.length;
  while (offset < periods.length) {
    const slice = periods.slice(offset, offset + CONT_PAGE_ROWS * 2);
    const neededRows = Math.max(12, Math.min(CONT_PAGE_ROWS, Math.ceil(slice.length / 2)));
    pages.push({ isFirst: false, slice, rowsPerCol: neededRows, startY: 94 });
    offset += slice.length;
  }
  return pages;
}

export function generateRoeReferencePdf(roesInput, { revealSin = false } = {}) {
  const roes = Array.isArray(roesInput) ? roesInput : (roesInput ? [roesInput] : []);
  if (roes.length === 0) {
    throw new Error('At least one validated ROE record is required to generate a Reference PDF.');
  }

  const pagePlans = [];
  roes.forEach((roe, idx) => {
    const subPages = planRoePages(roe);
    subPages.forEach((plan) => {
      pagePlans.push({ roe, recordIdx: idx + 1, totalRecords: roes.length, ...plan });
    });
  });

  const totalPages = pagePlans.length;
  const streams = pagePlans.map((plan, pIdx) => {
    const cmds = [];
    drawHeaderAndFooter(cmds, plan.roe, pIdx + 1, totalPages, plan.recordIdx, plan.totalRecords);
    if (plan.isFirst) {
      drawPrimaryBlocks(cmds, plan.roe, revealSin);
    } else {
      drawContinuationBanner(cmds, plan.roe, revealSin);
    }
    drawPayPeriodsGrid(cmds, plan.roe, plan.slice, plan.startY, plan.rowsPerCol);
    return cmds.join('\n');
  });

  const bytes = assemblePdf(streams);
  return {
    bytes,
    pageCount: totalPages,
    recordCount: roes.length
  };
}
