// Service Canada ROE Web W-2.0 (.BLK XML) structural extractor & foreign format detector.

import { parseStrictXml } from './xml-parser.mjs';
import { findDisallowedChars, utf8ByteLength, MAX_BLK_UTF8_BYTES } from './cents.mjs';

function child(node, tag) {
  return (node?.children || []).find((c) => c.tag === tag) || null;
}

function children(node, tag) {
  return (node?.children || []).filter((c) => c.tag === tag);
}

function textOf(node, tag) {
  const c = child(node, tag);
  return c ? c.text.trim() : '';
}

const ROE_SINGLE_TAGS = [
  'B2', 'B3', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10', 'B11', 'B12',
  'B14', 'B15A', 'B15B', 'B15C', 'B16', 'B17A', 'B17B', 'B17C', 'B18'
];
const B9_SINGLE_TAGS = ['FN', 'MN', 'LN', 'A1', 'A2', 'A3', 'PC'];
const B14_SINGLE_TAGS = ['CD', 'DT'];
const B16_SINGLE_TAGS = ['CD', 'FN', 'LN', 'AC', 'TEL', 'EXT'];
const PP_SINGLE_TAGS = ['AMT'];
const VP_SINGLE_TAGS = ['CD', 'AMT', 'SD', 'ED'];
const SH_SINGLE_TAGS = ['DT', 'AMT'];
const OM_SINGLE_TAGS = ['CD', 'AMT'];

function collectDuplicateSingleTags(node, tags, blockLabel, parentPath, out) {
  if (!node) return;
  for (const tag of tags) {
    const matches = children(node, tag);
    if (matches.length > 1) {
      out.push({
        block: blockLabel || tag,
        parent: parentPath,
        tag,
        count: matches.length,
        line: matches[1].line
      });
    }
  }
}

export function detectForeignFormat(rawText) {
  const t = String(rawText ?? '').trim();
  if (!t) return null;
  if (/^ISA[*|~]/.test(t)) {
    return 'Input appears to be an ANSI X12 EDI file (ISA header), not a Service Canada ROE .BLK XML file. For US healthcare X12, use Clear835 / Claim1500 / Dental837 / UB04Sheet.';
  }
  if (/^A\d{9}\d{4}0\d{5}/.test(t) || /^A\d{9}.*CAD/m.test(t)) {
    return 'Input appears to be a Payments Canada CPA Standard 005 (EFT005) 1464-byte file, not a Service Canada ROE .BLK XML file. Use EFT005 Local (eft005.deepfundai.com).';
  }
  if (/^101\s/.test(t) && t.length >= 94) {
    return 'Input appears to be a NACHA ACH fixed-width file, not a Service Canada ROE .BLK XML file. Use NACHASheet Local (nacha.deepfundai.com).';
  }
  if (/^RA\d{9}/.test(t)) {
    return 'Input appears to be a US SSA EFW2 wage file, not a Service Canada ROE .BLK XML file. Use EFW2Sheet Local (efw2.deepfundai.com).';
  }
  if (/<(T619|Submission|T4Summary|T4Slip)\b/i.test(t)) {
    return 'Input appears to be a CRA T4 XML transmission, not a Service Canada ROE Web W-2.0 .BLK file.';
  }
  return null;
}

function extractRoeRecord(node, index) {
  const duplicateBlocks = [];
  collectDuplicateSingleTags(node, ROE_SINGLE_TAGS, '', 'ROE', duplicateBlocks);

  const b9Nodes = children(node, 'B9');
  const b14Nodes = children(node, 'B14');
  const b15cNodes = children(node, 'B15C');
  const b16Nodes = children(node, 'B16');
  const b17aNodes = children(node, 'B17A');
  const b17bNodes = children(node, 'B17B');
  const b17cNodes = children(node, 'B17C');

  b9Nodes.forEach((n) => collectDuplicateSingleTags(n, B9_SINGLE_TAGS, 'B9', 'B9', duplicateBlocks));
  b14Nodes.forEach((n) => collectDuplicateSingleTags(n, B14_SINGLE_TAGS, 'B14', 'B14', duplicateBlocks));
  b16Nodes.forEach((n) => collectDuplicateSingleTags(n, B16_SINGLE_TAGS, 'B16', 'B16', duplicateBlocks));

  const b9Node = b9Nodes[0] || null;
  const b14Node = b14Nodes[0] || null;
  const b15cNode = b15cNodes[0] || null;
  const b16Node = b16Nodes[0] || null;
  const b17aNode = b17aNodes[0] || null;
  const b17bNode = b17bNodes[0] || null;
  const b17cNode = b17cNodes[0] || null;

  const ppNodes = children(b15cNode, 'PP');
  ppNodes.forEach((pp) => collectDuplicateSingleTags(pp, PP_SINGLE_TAGS, 'B15C', `B15C/PP[@nbr="${pp.attrs?.nbr ?? ''}"]`, duplicateBlocks));
  const payPeriods = ppNodes.map((pp) => ({
    nbrRaw: pp.attrs?.nbr ?? '',
    amtRaw: textOf(pp, 'AMT'),
    line: pp.line
  }));

  const vpNodes = children(b17aNode, 'VP');
  vpNodes.forEach((vp) => collectDuplicateSingleTags(vp, VP_SINGLE_TAGS, 'B17A', `B17A/VP[@nbr="${vp.attrs?.nbr ?? ''}"]`, duplicateBlocks));
  const vacationPays = vpNodes.map((vp) => ({
    nbrRaw: vp.attrs?.nbr ?? '',
    cd: textOf(vp, 'CD'),
    amtRaw: textOf(vp, 'AMT'),
    sd: textOf(vp, 'SD'),
    ed: textOf(vp, 'ED'),
    line: vp.line
  }));

  const shNodes = children(b17bNode, 'SH');
  shNodes.forEach((sh) => collectDuplicateSingleTags(sh, SH_SINGLE_TAGS, 'B17B', `B17B/SH[@nbr="${sh.attrs?.nbr ?? ''}"]`, duplicateBlocks));
  const statHolidays = shNodes.map((sh) => ({
    nbrRaw: sh.attrs?.nbr ?? '',
    dt: textOf(sh, 'DT'),
    amtRaw: textOf(sh, 'AMT'),
    line: sh.line
  }));

  const omNodes = children(b17cNode, 'OM');
  omNodes.forEach((om) => collectDuplicateSingleTags(om, OM_SINGLE_TAGS, 'B17C', `B17C/OM[@nbr="${om.attrs?.nbr ?? ''}"]`, duplicateBlocks));
  const otherMonies = omNodes.map((om) => ({
    nbrRaw: om.attrs?.nbr ?? '',
    cd: textOf(om, 'CD'),
    amtRaw: textOf(om, 'AMT'),
    line: om.line
  }));

  return {
    index,
    line: node.line,
    rawXml: node.rawXml,
    duplicateBlocks,
    printingLanguage: node.attrs?.PrintingLanguage ?? '',
    issue: node.attrs?.Issue ?? '',
    b2: textOf(node, 'B2'),
    b3: textOf(node, 'B3'),
    b5: textOf(node, 'B5'),
    b6: textOf(node, 'B6'),
    b7: textOf(node, 'B7'),
    b8: textOf(node, 'B8'),
    b9: {
      present: Boolean(b9Node),
      fn: textOf(b9Node, 'FN'),
      mn: textOf(b9Node, 'MN'),
      ln: textOf(b9Node, 'LN'),
      a1: textOf(b9Node, 'A1'),
      a2: textOf(b9Node, 'A2'),
      a3: textOf(b9Node, 'A3'),
      pc: textOf(b9Node, 'PC')
    },
    b10: textOf(node, 'B10'),
    b11: textOf(node, 'B11'),
    b12: textOf(node, 'B12'),
    b14: {
      present: Boolean(b14Node),
      cd: textOf(b14Node, 'CD'),
      dt: textOf(b14Node, 'DT')
    },
    b15aRaw: textOf(node, 'B15A'),
    b15bRaw: textOf(node, 'B15B'),
    b15cPresent: Boolean(b15cNode),
    payPeriods,
    b16: {
      present: Boolean(b16Node),
      cd: textOf(b16Node, 'CD'),
      fn: textOf(b16Node, 'FN'),
      ln: textOf(b16Node, 'LN'),
      ac: textOf(b16Node, 'AC'),
      tel: textOf(b16Node, 'TEL'),
      ext: textOf(b16Node, 'EXT')
    },
    b17a: vacationPays,
    b17b: statHolidays,
    b17c: otherMonies,
    b18: textOf(node, 'B18')
  };
}

export function parseRoeBlk(rawXml, { filename = '' } = {}) {
  const source = String(rawXml ?? '');
  const byteSize = utf8ByteLength(source);
  const foreignError = detectForeignFormat(source);
  const disallowedChars = findDisallowedChars(source);
  const xml = parseStrictXml(source);

  const header = xml.root && xml.root.tag === 'ROEHEADER'
    ? {
      applicationVendor: xml.root.attrs?.ApplicationVendor ?? '',
      fileVersion: xml.root.attrs?.FileVersion ?? '',
      line: xml.root.line
    }
    : null;

  const roes = header ? children(xml.root, 'ROE').map((n, idx) => extractRoeRecord(n, idx + 1)) : [];

  return {
    filename,
    byteSize,
    exceedsMaxBytes: byteSize > MAX_BLK_UTF8_BYTES,
    foreignError,
    disallowedChars,
    xmlErrors: xml.errors,
    rootTag: xml.root?.tag || '',
    header,
    roes
  };
}
