// Tab 1 (.BLK XML Auditor & Clean/Rejected Splitter) renderer & dirty-lock controller.

import { $, el, clearNode } from './dom-utils.mjs';
import { formatCad, maskSin } from './cents.mjs';

export function syncAuditExportButtons(validation, isDirty) {
  const cleanBtn = $('dlCleanBlkBtn');
  const rejBtn = $('dlRejectedBlkBtn');
  const csvBtn = $('dlAuditCsvBtn');
  const pdfSingleBtn = $('dlSinglePdfBtn');
  const pdfBatchBtn = $('dlBatchPdfBtn');
  const dirtyBanner = $('auditDirtyNotice');

  if (dirtyBanner) dirtyBanner.hidden = !isDirty;
  const locked = Boolean(isDirty || !validation);
  if (cleanBtn) cleanBtn.disabled = locked || validation.batchHasError || validation.cleanRoes.length === 0;
  if (rejBtn) rejBtn.disabled = locked || validation.batchHasError || validation.rejectedRoes.length === 0;
  if (csvBtn) csvBtn.disabled = locked || validation.roes.length === 0;
  if (pdfSingleBtn) pdfSingleBtn.disabled = locked || validation.roes.length === 0;
  if (pdfBatchBtn) pdfBatchBtn.disabled = locked || validation.roes.length === 0;
}

function renderKpis(v) {
  const host = $('auditKpis');
  if (!host) return;
  clearNode(host);
  const items = [
    ['ROE Records', String(v.roes.length)],
    ['Clean / Rejected', `${v.cleanRoes.length} / ${v.rejectedRoes.length}`],
    ['Errors / Warnings', `${v.totalErrors} / ${v.totalWarnings}`],
    ['Total B15B (CAD)', formatCad(v.totalB15bCents)],
    ['File Size (Limit 1 MB)', `${(v.byteSize / 1024).toFixed(1)} KB`]
  ];
  for (const [label, val] of items) {
    host.appendChild(el('div', { className: 'kpi' }, [
      el('div', { className: 'kpi-label', textContent: label }),
      el('div', { className: 'kpi-val', textContent: val })
    ]));
  }
}

function jumpToXmlLine(lineNum) {
  const ta = $('xmlInput');
  const strip = $('rawXmlStrip');
  if (!ta) return;
  const lines = ta.value.split('\n');
  const idx = Math.max(0, Math.min(lines.length - 1, (lineNum || 1) - 1));
  if (strip) {
    strip.hidden = false;
    const start = Math.max(0, idx - 1);
    const end = Math.min(lines.length, idx + 3);
    strip.textContent = lines.slice(start, end).map((ln, i) => `${String(start + i + 1).padStart(4, ' ')} | ${ln}`).join('\n');
  }
  let pos = 0;
  for (let i = 0; i < idx; i += 1) pos += lines[i].length + 1;
  ta.focus();
  ta.setSelectionRange(pos, pos + (lines[idx]?.length || 0));
}

export function renderAuditResult(validation, { revealSin = false, onSelectPdfRoe } = {}) {
  const statusBox = $('auditStatusBanner');
  const issuesBody = $('issuesTableBody');
  const roesBody = $('roesTableBody');
  const strip = $('rawXmlStrip');
  if (strip) { strip.hidden = true; strip.textContent = ''; }

  if (!validation) {
    if (statusBox) { statusBox.className = 'notice'; statusBox.textContent = 'Load a sample or paste a Service Canada W-2.0 .BLK file and click Validate.'; }
    clearNode($('auditKpis'));
    clearNode(issuesBody);
    clearNode(roesBody);
    syncAuditExportButtons(null, false);
    return;
  }

  renderKpis(validation);
  if (statusBox) {
    if (validation.pass) {
      statusBox.className = 'notice notice-ok';
      statusBox.textContent = `PASS — ${validation.cleanRoes.length} clean ROE record(s) validated against Service Canada W-2.0 rules (${validation.totalWarnings} warning(s)).`;
    } else if (validation.cleanRoes.length > 0 && !validation.batchHasError) {
      statusBox.className = 'notice notice-warn';
      statusBox.textContent = `PARTIAL — ${validation.cleanRoes.length} CLEAN and ${validation.rejectedRoes.length} REJECTED ROE(s) (${validation.totalErrors} error(s)). Export Clean .BLK to isolate valid records.`;
    } else {
      statusBox.className = 'notice notice-err';
      statusBox.textContent = `BLOCKED — 0 CLEAN records (${validation.totalErrors} blocking error(s)). Clean .BLK export is locked until errors are fixed.`;
    }
  }

  clearNode(issuesBody);
  if (validation.allIssues.length === 0) {
    issuesBody.appendChild(el('tr', {}, [
      el('td', { colspan: '5', className: 'status-ok', textContent: '0 errors and 0 warnings detected across envelope and all ROE blocks.' })
    ]));
  } else {
    for (const iss of validation.allIssues) {
      const tr = el('tr', { className: 'issue-row', title: 'Click to inspect XML line' }, [
        el('td', { 'data-label': 'Severity', className: iss.severity === 'error' ? 'sev-err' : 'sev-warn', textContent: iss.severity.toUpperCase() }),
        el('td', { 'data-label': 'ROE #', className: 'mono', textContent: iss.roeIndex ? `#${iss.roeIndex}` : 'Batch' }),
        el('td', { 'data-label': 'Block', className: 'mono', textContent: `${iss.block} (L${iss.line || 1})` }),
        el('td', { 'data-label': 'Code', className: 'mono', textContent: iss.code }),
        el('td', { 'data-label': 'Detail', textContent: iss.message })
      ]);
      tr.addEventListener('click', () => jumpToXmlLine(iss.line));
      issuesBody.appendChild(tr);
    }
  }

  clearNode(roesBody);
  for (const r of validation.roes) {
    const viewBtn = el('button', { type: 'button', className: 'btn', textContent: 'Preview PDF' });
    viewBtn.addEventListener('click', () => { if (onSelectPdfRoe) onSelectPdfRoe(r.index - 1); });
    roesBody.appendChild(el('tr', {}, [
      el('td', { 'data-label': 'ROE #', className: 'mono', textContent: `#${r.index}` }),
      el('td', { 'data-label': 'Status', className: r.audit.pass ? 'status-ok' : 'status-err', textContent: r.audit.pass ? 'CLEAN' : `REJECTED (${r.audit.errorCount})` }),
      el('td', { 'data-label': 'Employee', textContent: r.employeeName }),
      el('td', { 'data-label': 'B8 SIN', className: 'mono', textContent: maskSin(r.b8, revealSin) }),
      el('td', { 'data-label': 'B6 / Periods', className: 'mono', textContent: `${r.b6 || '-'} (${r.parsedPeriods.length})` }),
      el('td', { 'data-label': 'B15B (CAD)', className: 'num', textContent: r.b15bCents !== null ? formatCad(r.b15bCents) : 'INVALID' }),
      el('td', { 'data-label': 'B16', className: 'mono', textContent: r.b16.cd || '-' }),
      el('td', { 'data-label': 'Action' }, [viewBtn])
    ]));
  }

  syncAuditExportButtons(validation, false);
}
