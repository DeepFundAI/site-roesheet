// Tab 2 (Structured Form + Multi-Employee CSV Bulk Import -> W-2.0 .BLK Generator) with strict dirty-lock.

import { $, el, clearNode, triggerDownload } from './dom-utils.mjs';
import { B16_REASON_CODES, PAY_PERIOD_TYPES } from './roe-spec.mjs';
import { buildRoeBlkFromRecords, computeB15bFromPeriods } from './roe-builder.mjs';
import { parseRoeEmployeesCsv } from './csv-codec.mjs';
import { SAMPLE_CSV_BATCH } from './samples.mjs';

const DEFAULT_PERIODS = ['3200.00', '3200.00', '3200.00', '3200.00'];

export function createBuilderController({ onSendToAudit }) {
  let periodValues = [...DEFAULT_PERIODS];
  let csvBatchRecords = null;
  let csvTextMode = false;
  let generatedXml = '';
  let isDirty = true;

  const setDirty = (dirty) => {
    isDirty = dirty;
    const dlBtn = $('dlBuiltBlkBtn');
    const sendBtn = $('sendBuiltToAuditBtn');
    const dirtyNote = $('builderDirtyNotice');
    if (dlBtn) dlBtn.disabled = dirty || !generatedXml;
    if (sendBtn) sendBtn.disabled = dirty || !generatedXml;
    if (dirtyNote) dirtyNote.hidden = !dirty || !generatedXml;
  };

  const renderPeriods = () => {
    const grid = $('builderPeriodsGrid');
    if (!grid) return;
    clearNode(grid);
    periodValues.forEach((val, idx) => {
      const inp = el('input', { type: 'text', value: val, 'aria-label': `Pay Period ${idx + 1} Amount CAD` });
      inp.addEventListener('input', () => {
        periodValues[idx] = inp.value;
        csvBatchRecords = null;
        csvTextMode = false;
        setDirty(true);
      });
      grid.appendChild(el('div', { className: 'pp-item' }, [
        el('span', { textContent: `PP ${idx + 1}` }),
        inp
      ]));
    });
  };

  const readSingleFormRecord = () => {
    const v = (id) => ($(id)?.value ?? '').trim();
    const b17a = v('f_b17a_cd') || v('f_b17a_amt') ? [{ cd: v('f_b17a_cd'), amtRaw: v('f_b17a_amt'), sd: '', ed: '' }] : [];
    const b17c = v('f_b17c_cd') || v('f_b17c_amt') ? [{ cd: v('f_b17c_cd'), amtRaw: v('f_b17c_amt') }] : [];
    return {
      printingLanguage: v('f_lang'),
      issue: v('f_issue'),
      b2: v('f_b2'),
      b3: v('f_b3'),
      b5: v('f_b5'),
      b6: v('f_b6'),
      b7: v('f_b7'),
      b8: v('f_b8'),
      b9: { fn: v('f_fn'), mn: v('f_mn'), ln: v('f_ln'), a1: v('f_a1'), a2: '', a3: v('f_a3'), pc: v('f_pc') },
      b10: v('f_b10'),
      b11: v('f_b11'),
      b12: v('f_b12'),
      b14: { cd: v('f_b14_cd'), dt: v('f_b14_dt') },
      b15aRaw: v('f_b15a'),
      b15bRaw: v('f_b15b'),
      payPeriods: periodValues.map((amt, i) => ({ nbrRaw: String(i + 1), amtRaw: String(amt ?? '').trim() })),
      b16: { cd: v('f_b16_cd'), fn: v('f_c_fn'), ln: v('f_c_ln'), ac: v('f_c_ac'), tel: v('f_c_tel'), ext: '' },
      b17a,
      b17b: [],
      b17c,
      b18: v('f_b18')
    };
  };

  const renderStatus = (ok, title, lines = []) => {
    const box = $('builderStatusBox');
    if (!box) return;
    clearNode(box);
    box.className = ok ? 'notice notice-ok' : 'notice notice-err';
    box.appendChild(el('strong', { textContent: title }));
    if (lines.length > 0) {
      const ul = el('ul', { className: 'mt-12' }, lines.map((ln) => el('li', { textContent: ln })));
      box.appendChild(ul);
    }
  };

  const populateSelects = () => {
    const b6Sel = $('f_b6');
    if (b6Sel && b6Sel.options.length === 0) {
      Object.values(PAY_PERIOD_TYPES).forEach((p) => {
        b6Sel.appendChild(el('option', { value: p.code, textContent: `${p.code} — ${p.label} (max ${p.maxPeriods}, B15B win ${p.b15bWindow})` }));
      });
    }
    const b16Sel = $('f_b16_cd');
    if (b16Sel && b16Sel.options.length === 0) {
      Object.entries(B16_REASON_CODES).forEach(([code, desc]) => {
        b16Sel.appendChild(el('option', { value: code, textContent: `${code} — ${desc}` }));
      });
    }
  };

  const loadDefaults = () => {
    const defaults = {
      f_lang: 'E', f_issue: 'D', f_b2: '', f_b3: 'EMP-2026-001',
      f_b5: '123456789RP0001', f_b6: 'B', f_b7: 'M5V2T6', f_b8: '046454286',
      f_fn: 'Claire', f_mn: '', f_ln: 'Mitchell', f_a1: '210 King Street West',
      f_a3: 'Toronto ON', f_pc: 'M5H3T9', f_b10: '2026-01-05', f_b11: '2026-12-18',
      f_b12: '2026-12-19', f_b14_cd: 'N', f_b14_dt: '', f_b15a: '1820', f_b15b: '12800.00',
      f_b16_cd: 'A00', f_c_fn: 'David', f_c_ln: 'Patel', f_c_ac: '416', f_c_tel: '5550148',
      f_b17a_cd: '2', f_b17a_amt: '1280.00', f_b17c_cd: '', f_b17c_amt: '',
      f_b18: 'Seasonal contract concluded as scheduled.'
    };
    Object.entries(defaults).forEach(([id, val]) => { const n = $(id); if (n) n.value = val; });
    periodValues = [...DEFAULT_PERIODS];
    csvBatchRecords = null;
    csvTextMode = false;
    generatedXml = '';
    renderPeriods();
    setDirty(true);
  };

  const clearAll = () => {
    document.querySelectorAll('#panelBuilder input, #panelBuilder textarea').forEach((n) => {
      if (n.type === 'file') n.value = '';
      else n.value = '';
    });
    periodValues = [''];
    csvBatchRecords = null;
    csvTextMode = false;
    generatedXml = '';
    renderPeriods();
    const out = $('builderOutputXml');
    if (out) out.value = '';
    const box = $('builderStatusBox');
    if (box) { box.className = 'notice'; box.textContent = 'RAM cleared. Fill fields or import a multi-employee CSV, then click Generate W-2.0 .BLK.'; }
    setDirty(true);
  };

  const init = () => {
    populateSelects();
    loadDefaults();

    document.querySelectorAll('#panelBuilder input, #panelBuilder select, #panelBuilder textarea').forEach((n) => {
      if (n.id === 'builderOutputXml' || n.id === 'csvBatchInput' || n.type === 'file') return;
      const evt = n.tagName === 'SELECT' ? 'change' : 'input';
      n.addEventListener(evt, () => { csvBatchRecords = null; csvTextMode = false; setDirty(true); });
    });

    $('csvBatchInput')?.addEventListener('input', () => {
      csvBatchRecords = null;
      csvTextMode = true;
      setDirty(true);
    });

    $('addPeriodBtn')?.addEventListener('click', () => {
      if (periodValues.length < 53) { periodValues.push(''); csvBatchRecords = null; csvTextMode = false; renderPeriods(); setDirty(true); }
    });
    $('removePeriodBtn')?.addEventListener('click', () => {
      if (periodValues.length > 1) { periodValues.pop(); csvBatchRecords = null; csvTextMode = false; renderPeriods(); setDirty(true); }
    });
    $('recalcB15bBtn')?.addEventListener('click', () => {
      const calc = computeB15bFromPeriods($('f_b6')?.value, periodValues.map((a) => ({ amtRaw: a })));
      if (!calc.ok) { renderStatus(false, `Cannot compute B15B: ${calc.error}`); return; }
      if ($('f_b15b')) $('f_b15b').value = calc.formatted;
      csvBatchRecords = null;
      csvTextMode = false;
      renderStatus(true, `Computed B15B = $${calc.formatted} from first ${calc.windowCount} pay period(s). Click Generate to rebuild .BLK.`);
      setDirty(true);
    });

    $('loadSampleCsvBtn')?.addEventListener('click', () => {
      if ($('csvBatchInput')) $('csvBatchInput').value = SAMPLE_CSV_BATCH;
      csvBatchRecords = null;
      csvTextMode = true;
      setDirty(true);
    });
    $('csvFileInput')?.addEventListener('change', async (ev) => {
      const f = ev.target.files?.[0];
      if (!f) return;
      if ($('csvBatchInput')) $('csvBatchInput').value = await f.text();
      csvBatchRecords = null;
      csvTextMode = true;
      setDirty(true);
    });
    $('importCsvBatchBtn')?.addEventListener('click', () => {
      csvTextMode = true;
      try {
        const recs = parseRoeEmployeesCsv($('csvBatchInput')?.value || '');
        csvBatchRecords = recs;
        renderStatus(true, `Parsed ${recs.length} employee row(s) from CSV. Click "Generate W-2.0 .BLK" to strictly validate and build batch XML.`);
        setDirty(true);
      } catch (err) {
        csvBatchRecords = null;
        generatedXml = '';
        if ($('builderOutputXml')) $('builderOutputXml').value = '';
        renderStatus(false, `CSV Import Blocked: ${err.message}`);
        setDirty(true);
      }
    });

    $('generateBlkBtn')?.addEventListener('click', () => {
      let records;
      if (csvTextMode) {
        try {
          const recs = parseRoeEmployeesCsv($('csvBatchInput')?.value || '');
          csvBatchRecords = recs;
          records = recs;
        } catch (err) {
          csvBatchRecords = null;
          generatedXml = '';
          if ($('builderOutputXml')) $('builderOutputXml').value = '';
          renderStatus(false, `Generation Blocked — CSV Parse Error (zero silent fallback): ${err.message}`);
          setDirty(true);
          return;
        }
      } else {
        records = [readSingleFormRecord()];
      }
      const res = buildRoeBlkFromRecords(records);
      if (!res.ok) {
        generatedXml = '';
        if ($('builderOutputXml')) $('builderOutputXml').value = '';
        renderStatus(false, `Generation Blocked — ${res.errors.length} strict W-2.0 validation error(s) (zero silent fallback):`, res.errors.slice(0, 12));
        setDirty(true);
        return;
      }
      generatedXml = res.xml;
      if ($('builderOutputXml')) $('builderOutputXml').value = generatedXml;
      renderStatus(true, `Generated compliant W-2.0 .BLK with ${records.length} ROE record(s) — 0 errors on self-check.`);
      setDirty(false);
    });

    $('dlBuiltBlkBtn')?.addEventListener('click', () => {
      if (!isDirty && generatedXml) triggerDownload(generatedXml, 'roesheet-generated.BLK', 'application/xml;charset=utf-8');
    });
    $('sendBuiltToAuditBtn')?.addEventListener('click', () => {
      if (!isDirty && generatedXml && onSendToAudit) onSendToAudit(generatedXml, 'roesheet-generated.BLK');
    });
  };

  return { init, clearAll, loadDefaults };
}
