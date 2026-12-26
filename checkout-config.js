// ROESheet Local v1.0.0 Free Preview configuration.
// Strictly locked to "free_preview" with checkoutEnabled: false and zero external network calls.
window.ROESHEET_CHECKOUT_CONFIG = Object.freeze({
  version: '1.0.0',
  launchPhase: 'free_preview',
  productName: 'ROESheet Local',
  tagline: '100% Browser-Local Service Canada ROE Web W-2.0 (.BLK XML) Pre-Flight Validator, Splitter, CSV Builder & Vector Reference PDF Workbench',
  domain: 'https://roe.deepfundai.com',
  supportEmail: 'support@deepfundai.com',
  checkoutEnabled: false,
  freeTier: {
    name: 'Free Preview Access',
    priceUsd: 0,
    description: 'Full browser-local Service Canada ROE Web W-2.0 .BLK validation, SIN Luhn & B15B/B15C BigInt lookback audit, Clean/Rejected splitting, Form/CSV batch builder, Audit CSV & ROE-Compatible vector PDF unlocked while checkout is paused.',
    allowValidate: true,
    allowSplit: true,
    allowBuilder: true,
    allowCsvExport: true,
    allowPdfExport: true
  },
  plannedPricing: {
    soloLifetime: {
      name: 'Solo Payroll Lifetime License',
      priceUsd: 29,
      billing: 'one_time_lifetime',
      checkoutUrl: '',
      includes: [
        'Unlimited Service Canada W-2.0 .BLK batches (up to 1,200 ROEs / 1 MB) in browser RAM',
        'Strict SIN Luhn Mod-10, CRA 15-char RP BN, integer B15A, BigInt B15B/B15C lookback & 3-char B16 checks',
        'Clean vs. Rejected .BLK splitter with round-trip W-2.0 verification & UTF-8 BOM formula-safe Audit CSV',
        'Multi-employee CSV to .BLK generator + 100% pure-code vector ROE-Compatible PDF (53-period pagination)',
        'One-time purchase — no $400-$3,000+/yr enterprise payroll suites or per-ROE portal upload fees'
      ]
    },
    firmLifetime: {
      name: 'Accounting Firm License',
      priceUsd: 59,
      billing: 'one_time_lifetime',
      checkoutUrl: '',
      includes: [
        'Everything in Solo Payroll Lifetime License',
        'Unlimited Canadian client CRA RP Business Numbers, bilingual English/French ROE batches & seasonal runs',
        'Offline workstation operation with one-click Clear RAM memory wipe for shared bookkeeping desks'
      ]
    },
    competitorAnchorNote:
      'Planned one-time $29 Solo Payroll ($59 Accounting Firm) lifetime license vs. $400-$3,000+/yr Canadian payroll suites and up to $2,000 Service Canada late-filing penalties.'
  },
  legalDisclaimer:
    'NOT affiliated with, endorsed by, or certified by Service Canada or ESDC (Employment and Social Development Canada). Reference PDF is for internal payroll audit & employee review only — official ROEs must be submitted via Service Canada ROE Web. 100% client-side browser RAM (CSP connect-src none, 0 SIN/PII upload).'
});
