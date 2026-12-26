// Built-in zero-PII synthetic Canadian ROE W-2.0 (.BLK) samples & stress fixtures.
// Uses official synthetic Luhn-valid test SINs (046454286, 130692544, 440968592).

export const SAMPLE_CLEAN_DUAL_BLK = `<?xml version="1.0" encoding="UTF-8"?>
<ROEHEADER ApplicationVendor="ROESheet Local" FileVersion="W-2.0">
  <ROE PrintingLanguage="E" Issue="D">
    <B3>EMP-2026-101</B3>
    <B5>123456789RP0001</B5>
    <B6>B</B6>
    <B7>M5V2T6</B7>
    <B8>046454286</B8>
    <B9>
      <FN>Claire</FN>
      <MN>Anne</MN>
      <LN>Mitchell</LN>
      <A1>210 King Street West</A1>
      <A2>Suite 1400</A2>
      <A3>Toronto ON</A3>
      <PC>M5H3T9</PC>
    </B9>
    <B10>2025-02-03</B10>
    <B11>2026-12-18</B11>
    <B12>2026-12-19</B12>
    <B14>
      <CD>N</CD>
    </B14>
    <B15A>1820</B15A>
    <B15B>44800.00</B15B>
    <B15C>
      <PP nbr="1"><AMT>3200.00</AMT></PP>
      <PP nbr="2"><AMT>3200.00</AMT></PP>
      <PP nbr="3"><AMT>3200.00</AMT></PP>
      <PP nbr="4"><AMT>3200.00</AMT></PP>
      <PP nbr="5"><AMT>3200.00</AMT></PP>
      <PP nbr="6"><AMT>3200.00</AMT></PP>
      <PP nbr="7"><AMT>3200.00</AMT></PP>
      <PP nbr="8"><AMT>3200.00</AMT></PP>
      <PP nbr="9"><AMT>3200.00</AMT></PP>
      <PP nbr="10"><AMT>3200.00</AMT></PP>
      <PP nbr="11"><AMT>3200.00</AMT></PP>
      <PP nbr="12"><AMT>3200.00</AMT></PP>
      <PP nbr="13"><AMT>3200.00</AMT></PP>
      <PP nbr="14"><AMT>3200.00</AMT></PP>
      <PP nbr="15"><AMT>3050.00</AMT></PP>
      <PP nbr="16"><AMT>3050.00</AMT></PP>
    </B15C>
    <B16>
      <CD>A00</CD>
      <FN>David</FN>
      <LN>Patel</LN>
      <AC>416</AC>
      <TEL>5550148</TEL>
      <EXT>205</EXT>
    </B16>
    <B17A>
      <VP nbr="1"><CD>2</CD><AMT>1480.50</AMT></VP>
    </B17A>
    <B17B>
      <SH nbr="1"><DT>2026-12-25</DT><AMT>240.00</AMT></SH>
    </B17B>
    <B18>Seasonal project contract completed as scheduled.</B18>
  </ROE>
  <ROE PrintingLanguage="F" Issue="S">
    <B3>EMP-2026-102</B3>
    <B5>123456789RP0001</B5>
    <B6>M</B6>
    <B7>H2Y2Y7</B7>
    <B8>130692544</B8>
    <B9>
      <FN>Marc-Antoine</FN>
      <LN>Gagnon</LN>
      <A1>420 Rue Saint-Laurent</A1>
      <A3>Montréal QC</A3>
      <PC>H2Y2Y7</PC>
    </B9>
    <B10>2025-06-01</B10>
    <B11>2026-12-15</B11>
    <B12>2026-12-31</B12>
    <B14>
      <CD>Y</CD>
      <DT>2027-02-01</DT>
    </B14>
    <B15A>1240</B15A>
    <B15B>38500.00</B15B>
    <B15C>
      <PP nbr="1"><AMT>5500.00</AMT></PP>
      <PP nbr="2"><AMT>5500.00</AMT></PP>
      <PP nbr="3"><AMT>5500.00</AMT></PP>
      <PP nbr="4"><AMT>5500.00</AMT></PP>
      <PP nbr="5"><AMT>5500.00</AMT></PP>
      <PP nbr="6"><AMT>5500.00</AMT></PP>
      <PP nbr="7"><AMT>5500.00</AMT></PP>
      <PP nbr="8"><AMT>5200.00</AMT></PP>
    </B15C>
    <B16>
      <CD>K11</CD>
      <FN>Sophie</FN>
      <LN>Bélanger</LN>
      <AC>514</AC>
      <TEL>5550199</TEL>
    </B16>
    <B17C>
      <OM nbr="1"><CD>B11</CD><AMT>2500.00</AMT></OM>
    </B17C>
    <B18>Fermeture saisonnière hivernale prévue avec rappel garanti en février 2027.</B18>
  </ROE>
</ROEHEADER>
`;

export const SAMPLE_MIXED_DEFECTS_BLK = `<?xml version="1.0" encoding="UTF-8"?>
<ROEHEADER ApplicationVendor="LegacyPayroll" FileVersion="W-2.0">
  <ROE PrintingLanguage="E" Issue="D">
    <B3>CLEAN-001</B3>
    <B5>987654321RP0002</B5>
    <B6>S</B6>
    <B7>V6B1A1</B7>
    <B8>046454286</B8>
    <B9>
      <FN>Hannah</FN>
      <LN>Chen</LN>
      <A1>750 West Pender Street</A1>
      <A3>Vancouver BC</A3>
      <PC>V6C2T8</PC>
    </B9>
    <B10>2026-01-15</B10>
    <B11>2026-12-15</B11>
    <B12>2026-12-15</B12>
    <B14><CD>U</CD></B14>
    <B15A>1680</B15A>
    <B15B>32500.00</B15B>
    <B15C>
      <PP nbr="1"><AMT>2500.00</AMT></PP>
      <PP nbr="2"><AMT>2500.00</AMT></PP>
      <PP nbr="3"><AMT>2500.00</AMT></PP>
      <PP nbr="4"><AMT>2500.00</AMT></PP>
      <PP nbr="5"><AMT>2500.00</AMT></PP>
      <PP nbr="6"><AMT>2500.00</AMT></PP>
      <PP nbr="7"><AMT>2500.00</AMT></PP>
      <PP nbr="8"><AMT>2500.00</AMT></PP>
      <PP nbr="9"><AMT>2500.00</AMT></PP>
      <PP nbr="10"><AMT>2500.00</AMT></PP>
      <PP nbr="11"><AMT>2500.00</AMT></PP>
      <PP nbr="12"><AMT>2500.00</AMT></PP>
      <PP nbr="13"><AMT>2500.00</AMT></PP>
    </B15C>
    <B16><CD>E06</CD><FN>Priya</FN><LN>Nair</LN><AC>604</AC><TEL>5550122</TEL></B16>
  </ROE>
  <ROE PrintingLanguage="E" Issue="D">
    <B3>BAD-002</B3>
    <B5>987654321RT0002</B5>
    <B6>W</B6>
    <B7>V6B 1A1</B7>
    <B8>123456789</B8>
    <B9><FN>Broken</FN><LN>Payroll</LN><A1>99 Sample Ave</A1></B9>
    <B10>2026-12-20</B10>
    <B11>2026-12-10</B11>
    <B12>2026-12-15</B12>
    <B14><CD>N</CD><DT>2027-01-10</DT></B14>
    <B15A>120.5</B15A>
    <B15B>4500.00</B15B>
    <B15C>
      <PP nbr="1"><AMT>1500.00</AMT></PP>
      <PP nbr="2"><AMT>1500.00</AMT></PP>
    </B15C>
    <B16><CD>A</CD><FN>Admin</FN><LN>Desk</LN><AC>60</AC><TEL>55501</TEL></B16>
  </ROE>
</ROEHEADER>
`;

export function buildWeekly53FrenchSampleBlk() {
  const periods = Array.from({ length: 53 }, (_, i) => `      <PP nbr="${i + 1}"><AMT>${(1250 + (i % 4) * 25).toFixed(2)}</AMT></PP>`).join('\n');
  let winCents = 0n;
  for (let i = 0; i < 27; i += 1) winCents += BigInt((1250 + (i % 4) * 25) * 100);
  const b15b = `${winCents / 100n}.${String(winCents % 100n).padStart(2, '0')}`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<ROEHEADER ApplicationVendor="ROESheet Local" FileVersion="W-2.0">
  <ROE PrintingLanguage="F" Issue="D">
    <B2>W88776655</B2>
    <B3>QC-WK53-2026</B3>
    <B5>555444333RP0001</B5>
    <B6>W</B6>
    <B7>G1R4P5</B7>
    <B8>440968592</B8>
    <B9>
      <FN>Élodie-Geneviève</FN>
      <MN>Frédérique</MN>
      <LN>Bélanger-Châteauneuf-Desrochers</LN>
      <A1>1480 Boulevard René-Lévesque Est, Appartement 402B</A1>
      <A2>Édifice Saint-Jean-Baptiste</A2>
      <A3>Québec QC</A3>
      <PC>G1R4P5</PC>
    </B9>
    <B10>2025-12-22</B10>
    <B11>2026-12-25</B11>
    <B12>2026-12-26</B12>
    <B14><CD>N</CD></B14>
    <B15A>2120</B15A>
    <B15B>${b15b}</B15B>
    <B15C>
${periods}
    </B15C>
    <B16><CD>K00</CD><FN>Étienne</FN><LN>Lévêque</LN><AC>418</AC><TEL>5550188</TEL><EXT>12</EXT></B16>
    <B17A><VP nbr="1"><CD>2</CD><AMT>2640.00</AMT></VP></B17A>
    <B18>Relevé d'emploi modifié (53 semaines complètes) suite à la fin du contrat saisonnier d'hiver et au versement de l'indemnité de vacances accumulées.</B18>
  </ROE>
</ROEHEADER>
`;
}

export const SAMPLE_CSV_BATCH = [
  'b5,b6,b7,b8,fn,ln,a1,a3,pc,b10,b11,b12,b14_cd,b15a,b15c_periods,b16_cd,contact_fn,contact_ln,contact_ac,contact_tel,b18',
  '123456789RP0001,B,M5V2T6,046454286,Claire,Mitchell,210 King St W,Toronto ON,M5H3T9,2026-01-05,2026-12-18,2026-12-19,N,1820,3200.00;3200.00;3200.00;3200.00,A00,David,Patel,416,5550148,Seasonal contract ended.',
  '123456789RP0001,M,H2Y2Y7,130692544,Marc,Gagnon,420 Rue Saint-Laurent,Montreal QC,H2Y2Y7,2026-06-01,2026-12-15,2026-12-31,U,1040,5500.00;5500.00;5500.00,K00,Sophie,Belanger,514,5550199,Payroll transfer to new CRA RP account.'
].join('\n');
