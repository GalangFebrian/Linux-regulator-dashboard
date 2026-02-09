export const dashboardDummy = {
  meta: {
    bankName: "PT Madani IntelsysData",
    reportTitle: "DASHBOARD - PSAK413",
    periodLabel: "JANUARY 2026",
    dataCutoff: "31 JANUARI 2026",
    segmentLabel: "Segmen Cloudform",
    exportLabel: "EXPORT | Garbioso",
  },

  kpis: [
    { key: "totalEcl", label: "TOTAL ECL", valueText: "Rp 1,25 Triliun", mom: -5 },
    { key: "npfRatio", label: "NPF RATIO", valueText: "2.8%", mom: 0.1 },
    { key: "eclCoverage", label: "ECL COVERAGE", valueText: "125%", mom: 3 },
  ],

  eclNpfTrend: [
    { month: "Jan", ecl: 120, npf: 2.2 },
    { month: "Feb", ecl: 135, npf: 2.3 },
    { month: "Mar", ecl: 150, npf: 2.5 },
    { month: "Apr", ecl: 165, npf: 2.4 },
    { month: "May", ecl: 190, npf: 2.7 },
    { month: "Jun", ecl: 210, npf: 2.8 },
  ],

  stagingMigration: {
    title: "Staging Migration",
    stages: [
      { name: "STAGE 1", value: 209 },
      { name: "STAGE 2", value: 230 },
    ],
    notes: [
      "7% to Stage 2",
      "1% to Stage 3",
      "Lowest (Stage 1): Rp 209 M",
      "Highest (Stage 2): Rp 230 M",
    ],
  },

  sectorRisk: [
  { name: "PROPERTI", value: 400, valueText: "Rp 400 M", tone: "red" },
  { name: "DEFAULT / WRITE-OFF", value: 50, valueText: "Rp 50 M", tone: "blue" },
  { name: "CONSUMER", value: 120, valueText: "Rp 120 M", tone: "navy" },
  { name: "MANUFACTURING", value: 200, valueText: "Rp 200 M", tone: "red" },
  { name: "RETAIL", value: 80, valueText: "Rp 80 M", tone: "blue" },
  { name: "AGRICULTURE", value: 60, valueText: "Rp 60 M", tone: "navy" },
  { name: "ENERGY / UTILITIES", value: 150, valueText: "Rp 150 M", tone: "red" },
  ],

  status: {
    labelTop: "VALIDATITUS",
    labelMain: "CLEAN",
    note: "Siap kirim ke OJK",
  },

  bucketDpd: {
    title: "Bucket DPD",
    stages: [
      { name: "Current", value: 350 },
      { name: "1-30 (Stage 1)", value: 300 },
      { name: "31-60 (Stage 2)", value: 300 },
      { name: "61-90 (Stage 2)", value: 300 },
      { name: "Stage 3", value: 150 },
    ],
  },

  slik: {
    value: 12.5,
    note: "Status: BAIK",
    actions: ["GENERATE ANTASENA XML", "EXPORT SLIK CSV"],
  },

  table: {
    titleLeft: "Top 10 High-Risk Borrowers",
    titleCenter: "Model Nasabah (MAPE)",
    footer: "Sessai PSAK 71 / PSAK 413",
    rows: [
      { name: "No. Komak", sector: "Nebashib ID", headroom: "550 M", dpd: 2, unwind: 2, ecl: "160 M", rodo: 1, stage: 1, lastReview: 14 },
      { name: "FT. ABC", sector: "IT.36001", headroom: "128 M", dpd: 2, unwind: 1, ecl: "4 M", rodo: 1, stage: 1, lastReview: 14 },
      { name: "UMAK", sector: "IT.36002", headroom: "139 M", dpd: 3, unwind: 2, ecl: "5 M", rodo: 1, stage: 1, lastReview: 16 },
      { name: "COINWOVS", sector: "IT.36001", headroom: "120 M", dpd: 2, unwind: 2, ecl: "2 M", rodo: 1, stage: 1, lastReview: 25 },
      { name: "COOKNIMDIPS", sector: "IT.36001", headroom: "120 M", dpd: 3, unwind: 4, ecl: "3 M", rodo: 1, stage: 1, lastReview: 24 },
      { name: "Stage", sector: "Hoep 3", headroom: "139 M", dpd: 3, unwind: 4, ecl: "3 M", rodo: 1, stage: 2, lastReview: 23 },
    ],
  },
};
