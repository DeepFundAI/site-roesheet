// ROESheet Local v1.0.0 Main Application Controller (100% Browser RAM, Zero Network).

import { $, revokeAllBlobUrls, triggerDownload } from './dom-utils.mjs';
import { validateRoeBlk } from './roe-validator.mjs';
import { splitRoeBlk } from './roe-builder.mjs';
import { exportAuditPayPeriodCsv } from './csv-codec.mjs';
import { SAMPLE_CLEAN_DUAL_BLK, SAMPLE_MIXED_DEFECTS_BLK, buildWeekly53FrenchSampleBlk } from './samples.mjs';
import { renderAuditResult, syncAuditExportButtons } from './ui-audit.mjs';
import { createBuilderController } from './ui-builder.mjs';
import { createPdfController } from './ui-pdf.mjs';
import { initPricingModal } from './ui-pricing.mjs';

const state = {
  filename: 'sample-clean-dual.BLK',
  validation: null,
  isDirty: false,
  revealSin: false
};

function activateTab(tabName) {
  const tabs = [
    ['audit', 'tabAuditBtn', 'panelAudit'],
    ['builder', 'tabBuilderBtn', 'panelBuilder'],
    ['pdf', 'tabPdfBtn', 'panelPdf']
  ];
  for (const [key, btnId, panelId] of tabs) {
    const active = key === tabName;
    const btn = $(btnId);
    const panel = $(panelId);
    if (btn) { btn.classList.toggle('active', active); btn.setAttribute('aria-selected', String(active)); }
    if (panel) panel.hidden = !active;
  }
}

const pdfCtrl = createPdfController({ getState: () => state });

function runAudit(xmlText, filename) {
  try {
    state.filename = filename || state.filename || 'pasted-input.BLK';
    state.validation = validateRoeBlk(xmlText, { filename: state.filename });
    state.isDirty = false;
    renderAuditResult(state.validation, {
      revealSin: state.revealSin,
      onSelectPdfRoe: (idx) => {
        pdfCtrl.selectRoe(idx);
        activateTab('pdf');
      }
    });
    pdfCtrl.renderPreview();
  } catch (err) {
    state.validation = null;
    state.isDirty = true;
    const box = $('auditStatusBanner');
    if (box) { box.className = 'notice notice-err'; box.textContent = `Unexpected parser error: ${err?.message || String(err)}`; }
    syncAuditExportButtons(null, true);
  }
}

const builderCtrl = createBuilderController({
  onSendToAudit: (xml, fname) => {
    if ($('xmlInput')) $('xmlInput').value = xml;
    activateTab('audit');
    runAudit(xml, fname);
  }
});

function loadBuiltInSample(key) {
  let xml = SAMPLE_CLEAN_DUAL_BLK;
  let fname = 'sample-clean-dual.BLK';
  if (key === 'mixed') { xml = SAMPLE_MIXED_DEFECTS_BLK; fname = 'sample-mixed-defects.BLK'; }
  else if (key === 'weekly53') { xml = buildWeekly53FrenchSampleBlk(); fname = 'sample-weekly-53-french.BLK'; }
  if ($('xmlInput')) $('xmlInput').value = xml;
  runAudit(xml, fname);
}

function clearAllRam() {
  revokeAllBlobUrls();
  state.filename = '';
  state.validation = null;
  state.isDirty = false;
  state.revealSin = false;
  if ($('xmlInput')) $('xmlInput').value = '';
  if ($('blkFileInput')) $('blkFileInput').value = '';
  if ($('revealSinToggle')) $('revealSinToggle').checked = false;
  if ($('pdfRevealSinToggle')) $('pdfRevealSinToggle').checked = false;
  renderAuditResult(null);
  builderCtrl.clearAll();
  pdfCtrl.reset();
  pdfCtrl.renderPreview();
  const box = $('auditStatusBanner');
  if (box) { box.className = 'notice notice-ok'; box.textContent = 'RAM Cleared — All SINs, XML buffers, form fields, previews, and Blob URLs have been wiped from browser memory.'; }
}

function syncSinReveal(checked) {
  state.revealSin = Boolean(checked);
  if ($('revealSinToggle')) $('revealSinToggle').checked = state.revealSin;
  if ($('pdfRevealSinToggle')) $('pdfRevealSinToggle').checked = state.revealSin;
  if (state.validation) {
    renderAuditResult(state.validation, {
      revealSin: state.revealSin,
      onSelectPdfRoe: (idx) => { pdfCtrl.selectRoe(idx); activateTab('pdf'); }
    });
    syncAuditExportButtons(state.validation, state.isDirty);
    pdfCtrl.renderPreview();
  }
}

function wireEvents() {
  $('tabAuditBtn')?.addEventListener('click', () => activateTab('audit'));
  $('tabBuilderBtn')?.addEventListener('click', () => activateTab('builder'));
  $('tabPdfBtn')?.addEventListener('click', () => { activateTab('pdf'); pdfCtrl.renderPreview(); });

  $('validateBtn')?.addEventListener('click', () => runAudit($('xmlInput')?.value || '', state.filename));
  $('xmlInput')?.addEventListener('input', () => {
    state.isDirty = true;
    syncAuditExportButtons(state.validation, true);
    pdfCtrl.renderPreview();
  });

  $('blkFileInput')?.addEventListener('change', async (ev) => {
    const f = ev.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    if ($('xmlInput')) $('xmlInput').value = text;
    runAudit(text, f.name);
  });

  $('sampleSelect')?.addEventListener('change', (ev) => {
    if (ev.target.value) loadBuiltInSample(ev.target.value);
  });
  $('loadSampleBtn')?.addEventListener('click', () => loadBuiltInSample($('sampleSelect')?.value || 'clean'));

  $('dlCleanBlkBtn')?.addEventListener('click', () => {
    if (state.isDirty || !state.validation) return;
    const res = splitRoeBlk(state.validation, 'clean');
    if (res.ok) triggerDownload(res.xml, 'roesheet-clean.BLK', 'application/xml;charset=utf-8');
  });
  $('dlRejectedBlkBtn')?.addEventListener('click', () => {
    if (state.isDirty || !state.validation) return;
    const res = splitRoeBlk(state.validation, 'rejected');
    if (res.ok) triggerDownload(res.xml, 'roesheet-rejected.BLK', 'application/xml;charset=utf-8');
  });
  $('dlAuditCsvBtn')?.addEventListener('click', () => {
    if (state.isDirty || !state.validation) return;
    const csv = exportAuditPayPeriodCsv(state.validation, { revealSin: state.revealSin });
    triggerDownload(csv, 'roesheet-audit-payperiods.csv', 'text/csv;charset=utf-8');
  });

  $('revealSinToggle')?.addEventListener('change', (ev) => syncSinReveal(ev.target.checked));
  $('pdfRevealSinToggle')?.addEventListener('change', (ev) => syncSinReveal(ev.target.checked));
  $('clearRamBtn')?.addEventListener('click', clearAllRam);
}

function bootstrap() {
  initPricingModal();
  builderCtrl.init();
  pdfCtrl.init();
  wireEvents();

  const params = new URLSearchParams(window.location.search);
  const tab = params.get('tab');
  const sample = params.get('sample') || 'clean';
  if ($('sampleSelect') && ['clean', 'mixed', 'weekly53'].includes(sample)) $('sampleSelect').value = sample;
  loadBuiltInSample(['clean', 'mixed', 'weekly53'].includes(sample) ? sample : 'clean');
  if (tab === 'builder' || tab === 'pdf') activateTab(tab);
  else activateTab('audit');
}

bootstrap();
