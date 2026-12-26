// Stress-test zero-PII fixtures for PyMuPDF extreme-case verification:
// 1) Extreme $9,999,999.99 insurable earnings (11 periods x $909,090.91 - adjusted on PP11)
// 2) Long bilingual French name, address & 400-char Block 18 comment.

export function buildExtremeHighAmountBlk() {
  // Monthly (M): window = 7, max = 13. Wait: 7 * $999,999.99 = $6,999,999.93.
  // Bi-weekly (B): window = 14, max = 27. 10 periods x $999,999.99 + 1 period x $0.09 = $9,999,999.99!
  const periods = [];
  for (let i = 1; i <= 10; i += 1) {
    periods.push(`      <PP nbr="${i}"><AMT>999999.99</AMT></PP>`);
  }
  periods.push('      <PP nbr="11"><AMT>0.09</AMT></PP>');
  return `<?xml version="1.0" encoding="UTF-8"?>
<ROEHEADER ApplicationVendor="ROESheet Stress" FileVersion="W-2.0">
  <ROE PrintingLanguage="E" Issue="D">
    <B3>EXEC-9999999</B3>
    <B5>888777666RP0001</B5>
    <B6>B</B6>
    <B7>M5X1A9</B7>
    <B8>046454286</B8>
    <B9>
      <FN>Alexander</FN>
      <MN>Christopher</MN>
      <LN>Montgomery-Sutherland</LN>
      <A1>100 King Street West, First Canadian Place</A1>
      <A2>Suite 5600 Executive Payroll</A2>
      <A3>Toronto ON</A3>
      <PC>M5X1C9</PC>
    </B9>
    <B10>2026-01-01</B10>
    <B11>2026-12-18</B11>
    <B12>2026-12-19</B12>
    <B14><CD>N</CD></B14>
    <B15A>9999</B15A>
    <B15B>9999999.99</B15B>
    <B15C>
${periods.join('\n')}
    </B15C>
    <B16><CD>A00</CD><FN>Jennifer</FN><LN>OConnor</LN><AC>416</AC><TEL>5550199</TEL></B16>
    <B17A><VP nbr="1"><CD>2</CD><AMT>250000.00</AMT></VP></B17A>
    <B17C><OM nbr="1"><CD>B11</CD><AMT>1250000.00</AMT></OM></B17C>
    <B18>Executive separation batch boundary verification at exact $9,999,999.99 BigInt cent ceiling.</B18>
  </ROE>
</ROEHEADER>
`;
}

export const SAMPLE_LONG_FRENCH_BLK = `<?xml version="1.0" encoding="UTF-8"?>
<ROEHEADER ApplicationVendor="ROESheet Bilingual" FileVersion="W-2.0">
  <ROE PrintingLanguage="F" Issue="S">
    <B2>W90123456</B2>
    <B3>MTL-FR-LONG-2026</B3>
    <B5>222333444RP0009</B5>
    <B6>S</B6>
    <B7>H3B2Y5</B7>
    <B8>130692544</B8>
    <B9>
      <FN>Marie-Frédérique-Éléonore</FN>
      <MN>Chloé-Amélie</MN>
      <LN>Saint-Pierre-Deschamps-Bélanger-Lévêque</LN>
      <A1>1250 Boulevard René-Lévesque Ouest, Tour Centrale Nord</A1>
      <A2>Département des Ressources Humaines &amp; Paie, Bureau 2410</A2>
      <A3>Montréal, Québec</A3>
      <PC>H3B4W8</PC>
    </B9>
    <B10>2024-09-02</B10>
    <B11>2026-12-15</B11>
    <B12>2026-12-15</B12>
    <B14><CD>Y</CD><DT>2027-03-01</DT></B14>
    <B15A>1950</B15A>
    <B15B>45500.00</B15B>
    <B15C>
      <PP nbr="1"><AMT>3500.00</AMT></PP>
      <PP nbr="2"><AMT>3500.00</AMT></PP>
      <PP nbr="3"><AMT>3500.00</AMT></PP>
      <PP nbr="4"><AMT>3500.00</AMT></PP>
      <PP nbr="5"><AMT>3500.00</AMT></PP>
      <PP nbr="6"><AMT>3500.00</AMT></PP>
      <PP nbr="7"><AMT>3500.00</AMT></PP>
      <PP nbr="8"><AMT>3500.00</AMT></PP>
      <PP nbr="9"><AMT>3500.00</AMT></PP>
      <PP nbr="10"><AMT>3500.00</AMT></PP>
      <PP nbr="11"><AMT>3500.00</AMT></PP>
      <PP nbr="12"><AMT>3500.00</AMT></PP>
      <PP nbr="13"><AMT>3500.00</AMT></PP>
    </B15C>
    <B16><CD>K11</CD><FN>Sébastien</FN><LN>Gagné-Tremblay</LN><AC>514</AC><TEL>5550177</TEL><EXT>404</EXT></B16>
    <B17A><VP nbr="1"><CD>2</CD><AMT>3125.45</AMT></VP></B17A>
    <B17B><SH nbr="1"><DT>2026-12-25</DT><AMT>285.00</AMT></SH></B17B>
    <B17C><OM nbr="1"><CD>B16</CD><AMT>1800.00</AMT></OM></B17C>
    <B18>Arrêt temporaire hivernal planifié pour la division ingénierie de Montréal-Est. Indemnité de congés annuels et prime de fin d'année incluses à la case 17 selon l'annexe D W-2.0 de Service Canada. Date de rappel prévue confirmée au 1er mars 2027 sous réserve des conditions météorologiques régionales au Québec.</B18>
  </ROE>
</ROEHEADER>
`;
