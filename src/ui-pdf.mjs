// Tab 3 (ROE-Compatible Reference PDF Preview & Vector Download) renderer.

import { $, el, clearNode, triggerDownload } from './dom-utils.mjs';
import { formatCad, maskSin } from './cents.mjs';
import { B16_REASON_CODES } from './roe-spec.mjs';
import { generateRoeReferencePdf } from './pdf-roe.mjs';

export function createPdfController({ getState }) {
  let selectedIdx = 0;

  const populateSelector = (roes) => {
    const sel = $('pdfRoeSelect');
    if (!sel) return;
    clearNode(sel);
    roes.forEach((r, idx) => {
      sel.appendChild(el('option', {
        value: String(idx),
        textContent: `ROE #${r.index} — ${r.employeeName} (${r.b6 || '-'}, ${r.parsedPeriods.length} periods, ${r.audit.pass ? 'CLEAN' : 'REJECTED'})`
      }));
    });
    if (selectedIdx >= roes.length) selectedIdx = 0;
    sel.value = String(selectedIdx);
  };

  const renderPreview = () => {
    const { validation, isDirty, revealSin } = getState();
    const host = $('pdfPreviewHost');
    const info = $('pdfMetaBanner');
    if (!host) return;
    clearNode(host);

    if (!validation || validation.roes.length === 0) {
      if (info) { info.className = 'notice'; info.textContent = 'Validate a .BLK file in Tab 1 (or send a generated .BLK from Tab 2) to preview and export ROE-Compatible Reference PDF.'; }
      return;
    }

    populateSelector(validation.roes);
    const roe = validation.roes[selectedIdx] || validation.roes[0];
    const pagesEst = roe.parsedPeriods.length > 30 ? 2 : 1;

    if (info) {
      info.className = isDirty ? 'notice notice-warn' : 'notice notice-ok';
      info.textContent = isDirty
        ? 'Tab 1 XML was edited — re-run Validate in Tab 1 to unlock PDF export.'
        : `Ready: ROE #${roe.index} (${roe.employeeName}) · Est. ${pagesEst} US Letter page(s) · SIN ${revealSin ? 'Unmasked' : 'Masked (***-***-XXX)'}.`;
    }

    const sheet = el('div', { className: 'roe-sheet' }, [
      el('div', { className: 'roe-banner' }, [
        el('span', { textContent: 'RECORD OF EMPLOYMENT (ROE-COMPATIBLE REFERENCE SUMMARY)' }),
        el('span', { textContent: `W-2.0 · ${roe.audit.pass ? 'CLEAN' : 'REJECTED'} · Est. ${pagesEst} Page(s)` })
      ]),
      el('p', {
        className: 'roe-sheet-disclaimer',
        textContent: 'NOT affiliated with, endorsed by, or certified by Service Canada or ESDC. Internal payroll audit & employee review copy only.'
      }),
      el('div', { className: 'roe-grid' }, [
        el('div', { className: 'roe-box' }, [
          el('strong', { textContent: 'B5 CRA BN · B6 Pay Type · B7 Postal' }),
          `${roe.b5 || '-'} | ${roe.b6 || '-'} (${roe.payPeriodSpec?.label || 'Invalid'}) | ${roe.b7 || '-'}`
        ]),
        el('div', { className: 'roe-box' }, [
          el('strong', { textContent: 'B8 Employee SIN · B2 / B3 Ref' }),
          `${maskSin(roe.b8, revealSin)} | B2: ${roe.b2 || 'None'} | B3: ${roe.b3 || '-'}`
        ]),
        el('div', { className: 'roe-box' }, [
          el('strong', { textContent: 'B9 Employee Name & Address' }),
          `${roe.employeeName} — ${[roe.b9.a1, roe.b9.a2, roe.b9.a3, roe.b9.pc].filter(Boolean).join(', ')}`
        ]),
        el('div', { className: 'roe-box' }, [
          el('strong', { textContent: 'B10 First / B11 Last Paid / B12 Final End / B14 Recall' }),
          `${roe.b10 || '-'} -> ${roe.b11 || '-'} -> ${roe.b12 || '-'} | Recall: ${roe.b14.cd || '-'}${roe.b14.dt ? ` (${roe.b14.dt})` : ''}`
        ]),
        el('div', { className: 'roe-box' }, [
          el('strong', { textContent: 'B15A Hours · B15B Total Insurable Earnings' }),
          `${roe.b15aRaw || '-'} hrs | ${roe.b15bCents !== null ? formatCad(roe.b15bCents) : roe.b15bRaw} CAD (Window 1..${roe.windowCount}: ${roe.windowSumCents !== null ? formatCad(roe.windowSumCents) : 'N/A'})`
        ]),
        el('div', { className: 'roe-box' }, [
          el('strong', { textContent: 'B16 Reason Code & Contact · B18 Comments' }),
          `${roe.b16.cd || '-'} (${B16_REASON_CODES[roe.b16.cd] || 'Invalid'}) · ${roe.b16.fn} ${roe.b16.ln} (${roe.b16.ac}) ${roe.b16.tel}${roe.b18 ? ` | B18: ${roe.b18}` : ''}`
        ])
      ])
    ]);

    const tbody = el('tbody', {}, roe.parsedPeriods.slice(0, 12).map((p) => {
      const inWin = p.nbr && roe.payPeriodSpec && p.nbr <= roe.payPeriodSpec.b15bWindow;
      return el('tr', {}, [
        el('td', { className: 'mono', textContent: `PP ${String(p.nbr ?? p.nbrRaw).padStart(2, '0')}` }),
        el('td', { textContent: inWin ? 'In B15B Window' : 'History' }),
        el('td', { className: 'num', textContent: p.amtCents !== null ? formatCad(p.amtCents) : p.amtRaw })
      ]);
    }));
    const tbl = el('table', {}, [
      el('thead', {}, [el('tr', {}, [
        el('th', { textContent: 'B15C Period' }),
        el('th', { textContent: 'Lookback Scope' }),
        el('th', { className: 'num', textContent: 'Insurable Earnings (CAD)' })
      ])]),
      tbody
    ]);
    sheet.appendChild(el('div', { className: 'table-wrap' }, [tbl]));
    if (roe.parsedPeriods.length > 12) {
      sheet.appendChild(el('p', {
        className: 'roe-sheet-note',
        textContent: `Showing first 12 of ${roe.parsedPeriods.length} pay periods in web preview — downloaded vector PDF includes all ${roe.parsedPeriods.length} periods with automatic continuation pagination.`
      }));
    }
    host.appendChild(sheet);
  };

  const init = () => {
    $('pdfRoeSelect')?.addEventListener('change', (ev) => {
      selectedIdx = Number.parseInt(ev.target.value, 10) || 0;
      renderPreview();
    });
    $('dlSinglePdfBtn')?.addEventListener('click', () => {
      const { validation, isDirty, revealSin } = getState();
      if (isDirty || !validation || validation.roes.length === 0) return;
      const roe = validation.roes[selectedIdx] || validation.roes[0];
      const pdf = generateRoeReferencePdf([roe], { revealSin });
      triggerDownload(pdf.bytes, `roe-reference-record-${roe.index}.pdf`, 'application/pdf');
    });
    $('dlBatchPdfBtn')?.addEventListener('click', () => {
      const { validation, isDirty, revealSin } = getState();
      if (isDirty || !validation || validation.roes.length === 0) return;
      const pdf = generateRoeReferencePdf(validation.roes, { revealSin });
      triggerDownload(pdf.bytes, `roe-reference-batch-${validation.roes.length}.pdf`, 'application/pdf');
    });
  };

  const selectRoe = (idx) => {
    selectedIdx = idx;
    renderPreview();
  };

  const reset = () => {
    selectedIdx = 0;
    clearNode($('pdfRoeSelect'));
    clearNode($('pdfPreviewHost'));
  };

  return { init, renderPreview, selectRoe, reset };
}
