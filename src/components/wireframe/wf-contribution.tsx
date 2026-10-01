'use client';

import { useState, useEffect, useRef } from 'react';
import type { Dispatch, SetStateAction, ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNav } from '@/app/page';
import { SharedSiteNav, SharedSiteFooter as SharedSiteFooterImpl } from '@/components/wireframe/wf-shared';

const TITLES = [
  'Assoc. Prof.', 'Assoc. Prof. Dr.', 'Assoc. Prof. Ir.', 'Assoc. Prof. Ir. Dr.',
  'Cik', 'Datin', "Dato'", 'Datuk', 'Dr.', 'Encik', 'Family', 'Ir.', 'Ir. Dr.',
  'Mr.', 'Ms.', 'Prof', 'Prof. Ir. Dr.', 'Prof. Ts. Dr.', 'Puan', 'Puan Sri',
  'Tan Sri', 'Tan Sri Dato\' Seri Dr.', 'Tan Sri Dr.', 'Toh Puan', 'Ts.', 'Ts. Dr.',
  'Tuan', 'Tun', 'YM',
];

const FREQUENCIES = [
  { value: 'one-off', label: 'Once-Off' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

const MS_STATES = ['Johor','Kedah','Kelantan','Kuala Lumpur','Labuan','Melaka','Negeri Sembilan','Pahang','Penang','Perak','Perlis','Putrajaya','Sabah','Sarawak','Selangor','Terengganu'];
const COUNTRY_CODES = ['+60','+65','+62','+66','+673','+855','+84','+95','+1','+44','+61','+971','+966','+91','+92','+86','+81','+82','+852','+886','+63','+64'];
const ALL_COUNTRIES = ['Malaysia','Singapore','Indonesia','Thailand','Brunei','Cambodia','Vietnam','Myanmar','Philippines','India','Pakistan','Bangladesh','China','Japan','South Korea','Hong Kong','Taiwan','United Kingdom','United States','Australia','United Arab Emirates','Saudi Arabia'];

// §Amount presets per campaign category — per user spec.
// Scholarships (e.g. Digital Futures Scholarship): 20k / 40k / 60k / 80k.
// Endowed Chairs and Capital Projects: higher tiers.
// Each category can have its own preset; default fallback is the standard
// 50 / 100 / 250 / 500 / 1000 for non-campaign (Wherever Needed Most).
const DEFAULT_AMOUNT_PRESETS = [50, 100, 250, 500, 1000];
const AMOUNT_PRESETS_BY_CATEGORY: Record<string, number[]> = {
  'Scholarships': [20000, 40000, 60000, 80000],
  'Endowed Chairs': [50000, 100000, 250000, 500000],
  'Research': [10000, 25000, 50000, 100000],
  'Academic Programs': [5000, 10000, 25000, 50000],
  'Student Affairs': [1000, 2500, 5000, 10000],
  'Grants': [5000, 10000, 25000, 50000],
  'Library': [1000, 5000, 10000, 25000],
  'Capital Projects': [50000, 100000, 250000, 500000],
};

// §ID Types — per user spec (extended): NIRC, Passport, MyKad, MyKAS, MyPR, MyTentera.
// Format hint: NIRC/MyKad/MyKAS/MyPR/MyTentera follow YYMMDD-PB-###G (all digits).
// Passport is free-form per passport document.
type IdType = 'nric' | 'passport' | 'mykad' | 'mykas' | 'mypr' | 'mytentera';
const ID_TYPES: { value: IdType; label: string; placeholder: string; isLocal: boolean }[] = [
  { value: 'nric',      label: 'NIRC',      placeholder: 'YYMMDD-PB-###G (e.g. 901234-56-7890)', isLocal: true  },
  { value: 'passport',  label: 'Passport',  placeholder: 'As per passport document',            isLocal: false },
  { value: 'mykad',     label: 'MyKad',     placeholder: 'YYMMDD-PB-###G (e.g. 901234-56-7890)', isLocal: true  },
  { value: 'mykas',     label: 'MyKAS',     placeholder: 'YYMMDD-PB-###G (e.g. 901234-56-7890)', isLocal: false },
  { value: 'mypr',      label: 'MyPR',      placeholder: 'YYMMDD-PB-###G (e.g. 901234-56-7890)', isLocal: false },
  { value: 'mytentera', label: 'MyTentera', placeholder: 'YYMMDD-PB-###G (e.g. 901234-56-7890)', isLocal: true  },
];

// §TIN defaults per user spec — applied automatically when TIN is left blank.
//   Local (NIRC/MyKad/MyTentera):         EI00000000010
//   Passport / MyKAS / MyPR:              EI00000000020
//   Malaysian Co./NGO / State/Gov:        EI00000000020 (default if empty)
//   Non-Malaysian Co.:                    EI00000000040 (pre-filled, disabled)
const TIN_DEFAULT_LOCAL = 'EI00000000010';
const TIN_DEFAULT_INTL  = 'EI00000000020';
const TIN_DEFAULT_CO    = 'EI00000000020';
const TIN_DEFAULT_NONMY = 'EI00000000040';

// §TIN validation REST API signature — per user spec.
//   GET /api/v1.0/taxpayer/validate/{tin}?idType={idType}&idValue={idValue}
// Triggered on blur / full-number entry (like Mastercard Luhn check).
// Returns { valid: boolean, status: 'verified' | 'invalid' | 'pending' }.
function validateTinFormat(tin: string): boolean {
  // Mock Luhn-style check: must start with 'EI' followed by exactly 11 digits.
  return /^EI\d{11}$/.test(tin);
}

// §Mandatory balloon tooltip — shown on hover over the (i) badge for either/or fields.
// Sibling-redundant: if either field is filled, the other is no longer mandatory.
function EitherOrMandatoryBadge({ siblingLabel }: { siblingLabel: string }) {
  return (
    <span className="relative inline-flex group">
      <span
        className="w-3 h-3 rounded-full border border-red-400 text-red-500 text-[8px] flex items-center justify-center cursor-help ml-1"
        title="Either/or mandatory field"
      >
        <span className="font-bold leading-none">i</span>
      </span>
      {/* Hover balloon tooltip */}
      <span className="absolute left-full ml-2 top-0 z-50 hidden group-hover:block w-56 p-2 bg-red-50 border border-red-300 rounded-md text-[9px] text-red-900 leading-relaxed shadow-lg">
        <strong>Either/or field — mandatory.</strong> Enter this field or <em>{siblingLabel}</em>. If one is filled, the other becomes optional.
      </span>
    </span>
  );
}

interface FocalPerson { name: string; position: string; phone: string; email: string; }
interface Campaign { name: string; progress: number; focal: FocalPerson; }

// §Zakat calculation constants — user-provided config (Task 5). All Zakat
// calculators (Pendapatan / Simpanan / Perniagaan / KWSP / Saham / EmasPerak)
// read from these constants so the formula stays consistent across the
// donor-facing calculators AND the backend presets.
const GOLD_NISAB_GRAMS = 85;       // Nisab threshold = 85g of gold (per Islam)
const URUF_EMAS_DIPAKAI = 500;     // Uruf for gold worn (dipakai) — 500g
const URUF_PERAK = 595;            // Uruf for silver — 595g
const KADAR_ZAKAT = 0.025;         // Zakat rate = 2.5%
const DEFAULT_GOLD_PRICE = 533.95;  // Default gold price per gram (RM)
const DEDUCTIONS = {
  DIRI_MAX: 10800,             // Self allowance cap (Had Kifayah) per year
  ISTRI_PER_HEAD: 5000,        // Wife allowance per wife
  ISTRI_MAX_COUNT: 4,          // Max 4 wives
  ANAK_BAWAH_18: 2300,         // Child below 18 — RM 2,300 per child
  ANAK_IPT: 2800,              // Child in higher education (IPT) — RM 2,800
  IBU_BAPA_MAX: 3000,         // Contribution to parents cap
  RAWATAN_ASAS: 500,           // Basic medical expenses cap
  RAWATAN_KRONIK: 2400,        // Chronic illness cap per dependent
};

// §Number formatting helpers — used by ALL Zakat calculators. `num()` parses
// a string (with or without commas) into a finite number (returns 0 if NaN).
// `rm()` formats a number with 2 decimal places, ms-MY grouping (e.g.
// "1,234.56").
function num(v: unknown): number {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}
function rm(n: number): string {
  return (Math.round(n * 100) / 100).toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
// §zakatOf — central 2.5% computation, never negative.
function zakatOf(base: number): number {
  return Math.max(0, base) * KADAR_ZAKAT;
}

// ============================================================
// Livestock (Saimah) Zakat calculation helpers — per Task 4.
// These are pure functions: pass in the number of animals
// (already floored to an integer), get back a human-readable
// string for the "Zakat Due" result panel.
// ============================================================

// §Goats / Sheep — nisab table + extension for >400 head.
//   1–39   → Nothing due
//   40–120 → 1 goat
//   121–200 → 2 goats
//   201–300 → 3 goats
//   301–400 → 4 goats
//   Above 400 → +1 goat per 100 (or part thereof) above 400.
function calcGoatsSheep(n: number): string {
  if (n < 40) return 'Nothing due';
  if (n <= 120) return '1 goat';
  if (n <= 200) return '2 goats';
  if (n <= 300) return '3 goats';
  if (n <= 400) return '4 goats';
  const extra = Math.ceil((n - 400) / 100);
  return `${4 + extra} goat${4 + extra !== 1 ? 's' : ''}`;
}

// §Cattle — nisab table + extension for >109 head.
//   1–29     → Nothing due
//   30–39    → 1 tabi'  (1-year-old calf)
//   40–59    → 1 musinn (2-year-old calf)
//   60–69    → 2 tabi'
//   70–79    → 1 musinn + 1 tabi'
//   80–89    → 2 musinn
//   90–99    → 3 tabi'
//   100–109  → 3 tabi' + 1 musinn
//   Above 109 → +1 tabi' per 30 and +1 musinn per 40 above 100.
function calcCattle(n: number): string {
  if (n < 30) return 'Nothing due';
  if (n <= 39) return "1 tabi' (1-year-old calf)";
  if (n <= 59) return '1 musinn (2-year-old calf)';
  if (n <= 69) return "2 tabi'";
  if (n <= 79) return "1 musinn + 1 tabi'";
  if (n <= 89) return '2 musinn';
  if (n <= 99) return "3 tabi'";
  if (n <= 109) return "3 tabi' + 1 musinn";
  const extra = n - 100;
  const extraTabi = Math.floor(extra / 30);
  const extraMusinn = Math.floor(extra / 40);
  const tabi = 3 + extraTabi;
  const musinn = 1 + extraMusinn;
  return `${tabi} tabi' + ${musinn} musinn`;
}

// §Camels — nisab table + extension for >75 head.
//   1–4    → Nothing due
//   5–9    → 1 goat
//   10–14  → 2 goats
//   15–19  → 3 goats
//   20–24  → 4 goats
//   25–35  → 1 bint makhad (1-year-old she-camel)
//   36–45  → 1 bint labun  (2-year-old she-camel)
//   46–60  → 1 hiqqah      (3-year-old she-camel)
//   61–75  → 1 jadh'ah     (4-year-old she-camel)
//   Above 75 → pattern continues — 1 jadh'ah + 1 goat per 5
//   above 75 (capped at 4 per cycle); every 25 above 75 adds
//   another she-camel.
function calcCamels(n: number): string {
  if (n < 5) return 'Nothing due';
  if (n <= 9) return '1 goat';
  if (n <= 14) return '2 goats';
  if (n <= 19) return '3 goats';
  if (n <= 24) return '4 goats';
  if (n <= 35) return '1 bint makhad (1-year-old she-camel)';
  if (n <= 45) return '1 bint labun (2-year-old she-camel)';
  if (n <= 60) return '1 hiqqah (3-year-old she-camel)';
  if (n <= 75) return "1 jadh'ah (4-year-old she-camel)";
  const extra = n - 75;
  const extraSheCamels = Math.floor(extra / 25);
  const inCycle = extra % 25;
  const goats = inCycle > 0 ? Math.min(4, Math.ceil(inCycle / 5)) : 0;
  const sheCamels = 1 + extraSheCamels;
  // §Pluralise the parenthetical "she-camel" → "she-camels" when
  //   more than one is due. The Arabic term "jadh'ah" stays as-is.
  const sheCamelLabel = `jadh'ah (4-year-old she-camel${sheCamels !== 1 ? 's' : ''})`;
  if (goats === 0) {
    return `${sheCamels} ${sheCamelLabel}`;
  }
  return `${sheCamels} ${sheCamelLabel} + ${goats} goat${goats !== 1 ? 's' : ''}`;
}

// §Inline SVG icons for livestock tabs — no emojis (per spec).
// Each is a clean side-view silhouette of the animal.
const GOAT_ICON: ReactNode = (
  <svg viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-4">
    {/* Body */}
    <path d="M3 14 Q5 10 11 10 L20 10 Q24 10 25 14 L25 17 L22 17 L22 21 L19 21 L19 17 L9 17 L9 21 L6 21 L6 17 L3 17 Z" />
    {/* Head */}
    <path d="M25 14 L29 12 L29 9" />
    {/* Horns */}
    <path d="M27 9 Q26 7 24 8" />
    <path d="M29 9 L31 7" />
    {/* Tail */}
    <path d="M3 14 Q1 13 2 11" />
  </svg>
);
const CATTLE_ICON: ReactNode = (
  <svg viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-4">
    {/* Body — stockier than goat */}
    <path d="M3 14 Q5 9 11 9 L20 9 Q24 9 25 14 L25 17 L22 17 L22 21 L19 21 L19 17 L9 17 L9 21 L6 21 L6 17 L3 17 Z" />
    {/* Head */}
    <path d="M25 14 L29 12 L29 9" />
    {/* Long straight horns */}
    <path d="M27 9 L24 5" />
    <path d="M29 9 L31 5" />
    {/* Tail */}
    <path d="M3 14 Q1 13 2 11" />
  </svg>
);
const CAMEL_ICON: ReactNode = (
  <svg viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-4">
    {/* Body with two humps */}
    <path d="M3 16 Q3 8 8 8 Q12 8 12 14 L14 14 Q14 8 19 8 Q23 8 23 16 L23 17 L21 17 L21 21 L18 21 L18 17 L8 17 L8 21 L5 21 L5 17 L3 17 Z" />
    {/* Neck and head */}
    <path d="M23 14 L28 10 L28 6 L30 6" />
    {/* Tail */}
    <path d="M3 16 Q1 15 2 13" />
  </svg>
);


// §Nisab configuration — pushed to sessionStorage by the Contribution
// Management backend's "Nisab Rate Configuration" section (key:
// 'contribution_zakat_nisab_config'). The donor-facing Nisab calculator
// (Gold & Silver Zakat sub-type) reads it on mount so the displayed gold
// rates + Kadar Nisab reflect the admin's latest config.
interface NisabConfig {
  month: string;     // Islamic month name (e.g. "Safar")
  year: string;      // Islamic year (e.g. "1448H")
  rates: number[];   // 21 daily gold rates per gram
  total: number;     // sum of rates
  lowest: number;
  highest: number;
  average: number;   // monthly average = total / trading days
  tradingDays: number;
  nisab: number;     // Kadar Nisab = average × 85
}

// §JAWHAR Safar 1448H sample data — used as the fallback when the backend
// has not yet pushed a fresh Nisab config. Numbers come directly from the
// user spec sample. 21 trading days, monthly average 544.65, Kadar Nisab
// RM 46,294.89 (= 544.65 × 85).
const DEFAULT_NISAB_CONFIG: NisabConfig = {
  month: 'Safar',
  year: '1448H',
  rates: [519.44, 525.50, 530.20, 528.75, 535.00, 540.10, 538.20, 545.30, 550.00, 548.50, 552.00, 558.40, 560.20, 555.80, 548.90, 544.30, 542.00, 538.50, 535.20, 540.80, 571.28],
  total: 11437.56,
  lowest: 519.44,
  highest: 578.47,
  average: 544.65,
  tradingDays: 21,
  nisab: 46294.89,
};

// §Zakat sub-type catalog — drives the 7 selectable cards in Zakat mode.
// Each entry has a value (state key), an English label, a Bahasa Malaysia
// label (shown under the English), and a short description. Each sub-type
// drives a different calculator (Task 5):
//   - earnings    → Pendapatan (JAWHAR Had Kifayah sections A–B + results)
//   - savings     → Simpanan (5-bank-row savings calculator)
//   - business    → Perniagaan (assets − deductions calculator)
//   - epf         → KWSP (single-input EPF zakat calculator)
//   - share       → Saham (5-row share table calculator)
//   - gold-silver → EmasPerak (gold + silver + nisab rate calculator)
//   - livestock   → Livestock (Camels/Cattle/Goats-Sheep tabs, Task 4)
const ZAKAT_SUB_TYPES: { v: 'earnings' | 'savings' | 'business' | 'epf' | 'share' | 'gold-silver' | 'livestock'; l: string; bm: string; d: string }[] = [
  { v: 'earnings',   l: 'Zakat Earnings',     bm: 'Zakat Pendapatan',      d: 'Income Zakat — Had Kifayah method (sections A–B)' },
  { v: 'savings',    l: 'Zakat Savings',      bm: 'Zakat Simpanan',        d: 'Savings Zakat — 2.5% of qualifying savings (dynamic rows)' },
  { v: 'business',   l: 'Zakat Business',     bm: 'Zakat Perniagaan',      d: 'Business Zakat — assets − deductions (net working capital)' },
  { v: 'epf',        l: 'EPF Zakat',          bm: 'Zakat KWSP',            d: 'EPF Zakat — 2.5% of withdrawn EPF savings' },
  { v: 'share',      l: 'Share Zakat',        bm: 'Zakat Saham',           d: 'Share Zakat — 2.5% of total listed share value' },
  { v: 'gold-silver', l: 'Gold & Silver Zakat', bm: 'Zakat Emas & Perak', d: 'Gold + Silver Zakat + Nisab rate calculator' },
  { v: 'livestock',  l: 'Livestock Zakat',    bm: 'Zakat Ternakan',         d: 'Livestock Zakat — on goats, cattle, camels' },
];

const CAMPAIGNS_BY_CATEGORY: Record<string, Campaign[]> = {
  'Scholarships': [
    { name: 'Digital Futures Scholarship', progress: 45, focal: { name: 'Dr. Aisha Rahman', position: 'Dean of Admissions & Scholarship Chair', phone: '+605-368-8000 ext. 8501', email: 'aisha.rahman@utp.edu.my' } },
    { name: 'Merit Scholarship for Underprivileged Students', progress: 60, focal: { name: 'Ms. Nurul Huda', position: 'Scholarship Office Manager', phone: '+605-368-8000 ext. 8502', email: 'nurul.huda@utp.edu.my' } },
    // §Past campaigns — synced with the homepage (c18, c26) and the
    // backend (cmp-11, cmp-19). Per user spec: "the data of past is not
    // there. its also linked to contribution-backend and contribution
    // page, probably the logic is not synced".
    { name: '2025 Year-End Scholarship Drive', progress: 100, focal: { name: 'Dr. Aisha Rahman', position: 'Dean of Admissions & Scholarship Chair', phone: '+605-368-8000 ext. 8501', email: 'aisha.rahman@utp.edu.my' } },
    { name: '2024 Founders Day Scholarship', progress: 100, focal: { name: 'Dr. Aisha Rahman', position: 'Dean of Admissions & Scholarship Chair', phone: '+605-368-8000 ext. 8501', email: 'aisha.rahman@utp.edu.my' } },
  ],
  'Endowed Chairs': [
    { name: 'Endowed Chair in AI & Data Science', progress: 72, focal: { name: 'Prof. Dr. Ahmad Faisal', position: 'Chairholder, AI & Data Science', phone: '+605-368-8000 ext. 8301', email: 'ahmad.faisal@utp.edu.my' } },
    { name: 'Endowed Chair in Sustainable Energy', progress: 30, focal: { name: 'Prof. Dr. Siti Khadijah', position: 'Chairholder, Sustainable Energy', phone: '+605-368-8000 ext. 8302', email: 'siti.khadijah@utp.edu.my' } },
    { name: '2023 Endowed Chair in Data Engineering', progress: 100, focal: { name: 'Prof. Dr. Ahmad Faisal', position: 'Chairholder, AI & Data Science', phone: '+605-368-8000 ext. 8301', email: 'ahmad.faisal@utp.edu.my' } },
    { name: '2021 Endowed Chair in Geosciences', progress: 100, focal: { name: 'Prof. Dr. Siti Khadijah', position: 'Chairholder, Sustainable Energy', phone: '+605-368-8000 ext. 8302', email: 'siti.khadijah@utp.edu.my' } },
  ],
  'Research': [
    { name: 'Carbon Capture Research Initiative', progress: 50, focal: { name: 'Dr. Rajesh Kumar', position: 'Principal Investigator, CCUS', phone: '+605-368-8000 ext. 8401', email: 'rajesh.kumar@utp.edu.my' } },
    { name: '2025 Renewable Energy Symposium', progress: 100, focal: { name: 'Dr. Rajesh Kumar', position: 'Principal Investigator, CCUS', phone: '+605-368-8000 ext. 8401', email: 'rajesh.kumar@utp.edu.my' } },
    { name: '2023 Carbon Capture Pilot Phase 1', progress: 100, focal: { name: 'Dr. Rajesh Kumar', position: 'Principal Investigator, CCUS', phone: '+605-368-8000 ext. 8401', email: 'rajesh.kumar@utp.edu.my' } },
    { name: '2021 Hydrogen Storage Feasibility Study', progress: 100, focal: { name: 'Dr. Rajesh Kumar', position: 'Principal Investigator, CCUS', phone: '+605-368-8000 ext. 8401', email: 'rajesh.kumar@utp.edu.my' } },
  ],
  'Academic Programs': [
    { name: 'Petroleum Engineering Excellence Fund', progress: 38, focal: { name: 'Dr. Mohd Azrin', position: 'Head, Petroleum Engineering', phone: '+605-368-8000 ext. 8210', email: 'azrin@utp.edu.my' } },
    { name: '2024 Petroleum Engineering Field Trip', progress: 100, focal: { name: 'Dr. Mohd Azrin', position: 'Head, Petroleum Engineering', phone: '+605-368-8000 ext. 8210', email: 'azrin@utp.edu.my' } },
    { name: '2023 Industry-Linked Curriculum Refresh', progress: 100, focal: { name: 'Dr. Mohd Azrin', position: 'Head, Petroleum Engineering', phone: '+605-368-8000 ext. 8210', email: 'azrin@utp.edu.my' } },
  ],
  'Student Affairs': [
    { name: 'Student Wellness & Counselling Fund', progress: 55, focal: { name: 'Ms. Lim Wei Ming', position: 'Director, Student Affairs', phone: '+605-368-8000 ext. 8601', email: 'weiming.lim@utp.edu.my' } },
    { name: '2025 Cultural Diversity Festival', progress: 100, focal: { name: 'Ms. Lim Wei Ming', position: 'Director, Student Affairs', phone: '+605-368-8000 ext. 8601', email: 'weiming.lim@utp.edu.my' } },
    { name: '2024 Alumni Homecoming Gala Fund', progress: 100, focal: { name: 'Ms. Lim Wei Ming', position: 'Director, Student Affairs', phone: '+605-368-8000 ext. 8601', email: 'weiming.lim@utp.edu.my' } },
    { name: '2023 Wellness Peer Support Pilot', progress: 100, focal: { name: 'Ms. Lim Wei Ming', position: 'Director, Student Affairs', phone: '+605-368-8000 ext. 8601', email: 'weiming.lim@utp.edu.my' } },
  ],
  'Grants': [
    { name: 'Faculty Research Grant Pool', progress: 42, focal: { name: 'Dr. Tan Boon Kiat', position: 'Research Grant Coordinator', phone: '+605-368-8000 ext. 8405', email: 'boon.kiat@utp.edu.my' } },
    { name: '2024 Women in STEM Conference Sponsorship', progress: 100, focal: { name: 'Dr. Tan Boon Kiat', position: 'Research Grant Coordinator', phone: '+605-368-8000 ext. 8405', email: 'boon.kiat@utp.edu.my' } },
    { name: '2022 Early-Career Research Seed Grants', progress: 100, focal: { name: 'Dr. Tan Boon Kiat', position: 'Research Grant Coordinator', phone: '+605-368-8000 ext. 8405', email: 'boon.kiat@utp.edu.my' } },
  ],
  'Library': [
    { name: 'Library Digital Transformation', progress: 28, focal: { name: 'Ms. Siti Aminah', position: 'University Librarian', phone: '+605-368-8000 ext. 8701', email: 'siti.aminah@utp.edu.my' } },
    { name: '2025 Library Modernisation Drive', progress: 100, focal: { name: 'Ms. Siti Aminah', position: 'University Librarian', phone: '+605-368-8000 ext. 8701', email: 'siti.aminah@utp.edu.my' } },
    { name: '2022 Library Rare Archives Digitisation', progress: 100, focal: { name: 'Ms. Siti Aminah', position: 'University Librarian', phone: '+605-368-8000 ext. 8701', email: 'siti.aminah@utp.edu.my' } },
  ],
  'Capital Projects': [
    { name: 'New Research Laboratory Building', progress: 15, focal: { name: 'Ir. Hassan bin Othman', position: 'Director, Facilities & Capital Projects', phone: '+605-368-8000 ext. 8801', email: 'hassan.othman@utp.edu.my' } },
    { name: '2022 Capital Lab Refurbishment', progress: 100, focal: { name: 'Ir. Hassan bin Othman', position: 'Director, Facilities & Capital Projects', phone: '+605-368-8000 ext. 8801', email: 'hassan.othman@utp.edu.my' } },
  ],
};

function FocalPersonCard({ focal }: { focal: FocalPerson }) {
  return (
    <div className="border rounded-lg p-2.5 bg-emerald-50/30">
      <div className="flex items-start gap-2.5">
        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0"><svg className="w-6 h-6 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a8 8 0 0 1 16 0v1" /></svg></div>
        <div className="flex-1 min-w-0"><div className="text-[11px] font-semibold text-foreground">{focal.name}</div><div className="text-[9px] text-muted-foreground">{focal.position}</div>
          <div className="mt-1 space-y-0.5 text-[9px] text-muted-foreground"><div className="flex items-center gap-1"><svg className="w-2.5 h-2.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg><span className="truncate">{focal.phone}</span></div>
          <div className="flex items-center gap-1"><svg className="w-2.5 h-2.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg><span className="truncate text-blue-600 underline cursor-pointer" onClick={() => alert(`Wireframe: email ${focal.email}`)}>{focal.email}</span></div></div></div>
      </div>
    </div>
  );
}

function AddressFields({ prefix, state, setState, country, setCountry, addrLine1, setAddrLine1, addrLine2, setAddrLine2, postcode, setPostcode, city, setCity, mandatory = false }: any) {
  // §When `mandatory` is true (e.g. for Zakat mode donors per spec),
  //   Address Line 1 + Postcode show a red asterisk + red border.
  return (
    <div className="grid md:grid-cols-2 gap-3">
      <div className="md:col-span-2">
        <Label className="text-[10px] text-muted-foreground">
          Address Line 1 {mandatory && <span className="text-red-500">*</span>}
        </Label>
        <Input value={addrLine1} onChange={e => setAddrLine1(e.target.value)} className={`h-9 text-[11px] mt-1 ${mandatory ? 'border-red-400 focus:border-red-500' : ''}`} />
        {mandatory && <p className="text-[8px] text-red-600 mt-0.5">Mandatory.</p>}
      </div>
      <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Address Line 2 (optional)</Label><Input value={addrLine2} onChange={e => setAddrLine2(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
      <div>
        <Label className="text-[10px] text-muted-foreground">
          Postcode {mandatory && <span className="text-red-500">*</span>}
        </Label>
        <Input value={postcode} onChange={e => setPostcode(e.target.value)} className={`h-9 text-[11px] mt-1 ${mandatory ? 'border-red-400 focus:border-red-500' : ''}`} />
        {mandatory && <p className="text-[8px] text-red-600 mt-0.5">Mandatory.</p>}
      </div>
      <div><Label className="text-[10px] text-muted-foreground">City</Label><Input value={city} onChange={e => setCity(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
      {prefix !== 'intl' ? <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">State</Label><select value={state} onChange={e => setState(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white"><option value="">Select State</option>{MS_STATES.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      : <><div><Label className="text-[10px] text-muted-foreground">State / Province</Label><Input value={state} onChange={e => setState(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Country</Label><select value={country} onChange={e => setCountry(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{ALL_COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div></>}
    </div>
  );
}

export function WFContribution() {
  const { navigateTo } = useNav();
  const [activeTab, setActiveTab] = useState<'support' | 'manage' | 'help'>('support');

  // §Category configs — read from sessionStorage (written by the
  // Contribution Management backend when admin saves). Falls back to
  // the static CAMPAIGNS_BY_CATEGORY keys. Per user spec: "if category
  // are edited and saved it will reflect at the front end".
  const [dynamicCategories, setDynamicCategories] = useState<string[]>(
    Object.keys(CAMPAIGNS_BY_CATEGORY)
  );
  // §Amount presets per category — read from sessionStorage. Falls back
  // to the static AMOUNT_PRESETS_BY_CATEGORY.
  const [dynamicPresetsByCategory, setDynamicPresetsByCategory] = useState<Record<string, number[]>>(AMOUNT_PRESETS_BY_CATEGORY);
  // §Dynamic campaigns — read from sessionStorage (written by the backend
  // when admin saves/edits/deletes campaigns). Falls back to the static
  // CAMPAIGNS_BY_CATEGORY.
  const [dynamicCampaigns, setDynamicCampaigns] = useState<Record<string, Campaign[]>>(CAMPAIGNS_BY_CATEGORY);

  // §1 Support — 2 options + Zakat under "Select an area"
  const [supportType, setSupportType] = useState<'where-needed' | 'campaign'>('where-needed');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [showZakatRedirect, setShowZakatRedirect] = useState(false);

  // §Zakat mode — when the user clicks the Zakat (TAZU) button in "Select an
  // area", this toggles on. Per user spec, the Zakat button no longer redirects
  // to the TAZU page; instead, the About Me + Amount + Payment sections adapt
  // to the Zakat-specific layout:
  //   - About Me: "I am paying zakat as" Individual / Company (no Anonymous)
  //     + no "This contribution is" radio + no tax exemption checkbox.
  //   - Amount & Frequency → "Amount" only (no frequency), + Zakat Calculator
  //     show/hide placeholder text.
  //   - Payment options: Mastercard/VISA, QR Payment Slip, FPX only (no Setel,
  //     TNG, Standing Instructions).
  //   - T&C checkbox replaced with: tax-rebate email note + Zakat declaration.
  //   - Thank-you page shows the post-payment prayer (Arabic + transliteration
  //     + translation).
  const [isZakatMode, setIsZakatMode] = useState(false);
  // §Note: the old `showZakatCalculator` toggle has been superseded by the
  // per-sub-type `showCalculator` state below (Task 4). Removed.

  // §Zakat sub-type — when Zakat mode is active, the user picks ONE of seven
  // sub-types (Earnings, Savings, Business, EPF, Share, Gold & Silver,
  // Livestock). Each sub-type drives a different calculator / amount field
  // layout in Section 2 (Amount). Default is "earnings" so the
  // PendapatanCalculator (Had Kifayah sections A–B) shows by default.
  const [zakatSubType, setZakatSubType] = useState<'earnings' | 'savings' | 'business' | 'epf' | 'share' | 'gold-silver' | 'livestock'>('earnings');
  // §"Other Fund-raising Options" dropdown — collapsed by default when in
  // Zakat mode. Expands to reveal the standard campaign category buttons so
  // the donor can switch out of Zakat mode back into a regular donation.
  const [showOtherOptions, setShowOtherOptions] = useState(false);

  // §Nisab config — pushed by the Contribution Management backend's Nisab
  // Rate Configuration section. Contains: Islamic month + year, 21 daily
  // gold rates, total, lowest, highest, monthly average, and the computed
  // Kadar Nisab (= monthly average × 85 grams). Falls back to the JAWHAR
  // Safar 1448H sample data from the user spec.
  const [nisabConfig, setNisabConfig] = useState<NisabConfig | null>(null);
  // §Note: the old `nisabGoldValue` state has been superseded by the
  // ZakatContext `goldPrice` state below (Task 5). Removed.

  // §ZakatContext pattern (Task 5) — a simple state at the WFContribution
  // level (no separate context provider) that holds the goldPrice + the
  // derived nisab. The goldPrice is editable in the EmasPerak calculator
  // (Gold & Silver Zakat sub-type); the resulting nisab is then shared
  // across ALL Zakat calculators (Simpanan, Perniagaan, Saham, Pendapatan,
  // KWSP) so the user sees the same Nisab threshold everywhere.
  // On mount, goldPrice is initialised from the backend's Nisab Rate
  // Configuration snapshot (if present) or falls back to DEFAULT_GOLD_PRICE.
  const [goldPrice, setGoldPrice] = useState(DEFAULT_GOLD_PRICE);
  // §Derived nisab = GOLD_NISAB_GRAMS × goldPrice. Recomputed on every
  // render. The backend's 21-day average gold rate, when available, is
  // preferred (it's the official JAWHAR average) — see the useEffect below
  // that syncs `goldPrice` from `nisabConfig.average` once on mount.
  const zakatNisab = GOLD_NISAB_GRAMS * goldPrice;

  // §Calculator show/hide toggle (Task 4) — when a Zakat sub-type is
  // selected, the calculator section has a "Show Calculator" / "Hide
  // Calculator" toggle button. Default = shown (true) so users see the
  // calculator immediately after picking a sub-type. Hiding collapses the
  // calculator to just the toggle button + amount input below.
  const [showCalculator, setShowCalculator] = useState(true);

  // §Anonymous contribution flag (non-Zakat mode). Replaces the explicit
  // "Anonymous" donor type with a checkbox that's available alongside the
  // Individual / Company donor types. When ticked, hides the tax-exemption
  // option and shows the IRBM confidentiality note.
  const [isAnonymous, setIsAnonymous] = useState(false);

  // §Wherever Needed Most — "Current Priority Campaign" picks.
  // User selects exactly 3 campaigns from across all categories. Funds are
  // allocated across these three priorities based on institutional need.
  const [priorityCampaigns, setPriorityCampaigns] = useState<string[]>([]);

  // §Current Priority Funding Needs — shown on the Help tab "Not sure where
  // to give?" card. Managed in the Contribution Management backend (Current
  // Priority Campaign management tab). The backend writes the selection +
  // last-updated timestamp to sessionStorage; this component reads it on
  // mount so the front-end reflects the latest backend selection.
  const [priorityFundingNeeds, setPriorityFundingNeeds] = useState<string[]>([]);
  const [priorityLastUpdated, setPriorityLastUpdated] = useState<string>('—');

  // §2 Amount & Frequency
  const [amount, setAmount] = useState(50);
  const [frequency, setFrequency] = useState('one-off');
  const [recurringCount, setRecurringCount] = useState(12);

  // §3 About Me — donor type is now Individual / Company only (per Task 3,
  // the "Anonymous" donor-type option is removed from the UI). The donor's
  // anonymous intent is captured via a separate `isAnonymous` checkbox
  // (above the tax-exemption checkbox) which hides the tax-exemption option
  // and shows the IRBM confidentiality note. The default is 'individual'.
  const [donorType, setDonorType] = useState<'individual' | 'company'>('individual');
  const [isAlumni, setIsAlumni] = useState(false);
  const [alumniSignedIn, setAlumniSignedIn] = useState(false);
  const [title, setTitle] = useState(''); const [fullName, setFullName] = useState('');
  const [idType, setIdType] = useState<IdType>('nric'); const [idNumber, setIdNumber] = useState('');
  const [tinNumber, setTinNumber] = useState(''); const [countryCode, setCountryCode] = useState('+60');
  // §TIN validation state — mock the REST API result on full-number entry.
  const [tinValidation, setTinValidation] = useState<'idle' | 'verifying' | 'valid' | 'invalid'>('idle');
  const [contactNo, setContactNo] = useState(''); const [email, setEmail] = useState('');
  const [addrLine1, setAddrLine1] = useState(''); const [addrLine2, setAddrLine2] = useState('');
  const [postcode, setPostcode] = useState(''); const [city, setCity] = useState(''); const [state, setState] = useState(''); const [country, setCountry] = useState('Malaysia');
  const [companyType, setCompanyType] = useState<'malaysian'|'government'|'non-malaysian'>('malaysian');
  const [companyName, setCompanyName] = useState(''); const [companyTIN, setCompanyTIN] = useState('');
  const [brnNew, setBrnNew] = useState(''); const [brnOld, setBrnOld] = useState('');
  const [salesTax, setSalesTax] = useState(''); const [serviceTax, setServiceTax] = useState(''); const [sicCode, setSicCode] = useState('');
  const [primaryContactName, setPrimaryContactName] = useState(''); const [primaryContactNo, setPrimaryContactNo] = useState('');
  const [secondaryContactName, setSecondaryContactName] = useState(''); const [secondaryContactNo, setSecondaryContactNo] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [govName, setGovName] = useState(''); const [govRegNo, setGovRegNo] = useState(''); const [govContactNo, setGovContactNo] = useState(''); const [govEmail, setGovEmail] = useState('');
  const [intlCompanyName, setIntlCompanyName] = useState(''); const [intlRegNo, setIntlRegNo] = useState('');
  const [intlCountry, setIntlCountry] = useState(''); const [intlContactName, setIntlContactName] = useState(''); const [intlContactNo, setIntlContactNo] = useState(''); const [intlCountryCode, setIntlCountryCode] = useState('+60'); const [intlEmail, setIntlEmail] = useState('');

  // On Behalf Of — 'myself' = As myself, 'honour' = In honour of
  // (a person, batch, event, etc.), 'behalf' = On behalf of an
  // organisation/body. Both Individual and Company donor types use
  // the same set of options per the restructure spec.
  // §Per Task 2 — the "In memory of someone" option has been removed
  // entirely, and when the anonymous checkbox is ticked the WHOLE
  // "On Behalf Of" section is hidden (no radio buttons shown at all).
  const [behalfMode, setBehalfMode] = useState<'myself'|'behalf'|'honour'>('myself');
  const [behalfName, setBehalfName] = useState('');

  // Tax exemption checkbox — toggles field visibility
  const [requestTaxReceipt, setRequestTaxReceipt] = useState(false);
  const [newsletter, setNewsletter] = useState(false);

  // §Company "create account" opt-in — shown in the Malaysian Co. section.
  // Helper note makes clear the donor can continue without creating an account.
  const [createCompanyAccount, setCreateCompanyAccount] = useState(false);

  // §Primary contact title for the company contact person.
  const [primaryContactTitle, setPrimaryContactTitle] = useState('');

  // Payment method (green — selection only)
  const [paymentMethod, setPaymentMethod] = useState<'mastercard'|'fpx'|'qr'|'setel'|'tng'|'standing-instructions'>('mastercard');
  const [cardNumber, setCardNumber] = useState(''); const [cardExpiry, setCardExpiry] = useState(''); const [cardCvc, setCardCvc] = useState('');
  const [fpxBank, setFpxBank] = useState(''); const [showFpxModal, setShowFpxModal] = useState(false);
  const [qrBank, setQrBank] = useState(''); const [showQrModal, setShowQrModal] = useState(false);
  const [showSecurityNote, setShowSecurityNote] = useState(false);
  const [showCvcHelp, setShowCvcHelp] = useState(false);

  // T&C checkbox
  const [agreedToTC, setAgreedToTC] = useState(false);
  const [showTCModal, setShowTCModal] = useState(false);

  // §Zakat receipt upload state REMOVED — per spec, the receipt upload
  //   now happens in the Post Receipt step of the ledger, not on the
  //   contribution page.

  // §Donor Profile Centre — OTP-verified server-side profile, with a
  // 3-month HttpOnly, Secure, SameSite=Strict JWT cookie as the carrier.
  // (Previously 30 days — bumped to 3 months per spec; update the cookie
  // tracker in the Compliance & Trust Centre "Functional Cookies" list
  // to reflect the new 90-day TTL.)
  // Phases: idle → otp-sent → otp-entered → verified → profile-loaded.
  // Mocked here — real flow hits /api/donor/otp/send + /verify + /profile.
  const [profilePhase, setProfilePhase] = useState<'idle' | 'otp-sent' | 'otp-entered' | 'verified' | 'profile-loaded'>('idle');
  const [otpValue, setOtpValue] = useState('');
  const [otpAttemptsLeft, setOtpAttemptsLeft] = useState(3);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [profileToken, setProfileToken] = useState<string | null>(null);
  const [profileCompanyName, setProfileCompanyName] = useState('');
  const [profileLastVerified, setProfileLastVerified] = useState<string>('');
  // §Donor Profile Centre modal — opened by the compact inline
  // "Sign in and store" buttons next to Alumni / SSM-ROS. The full
  // OTP flow lives inside this modal so the About Me card stays clean.
  const [donorProfileModalOpen, setDonorProfileModalOpen] = useState(false);
  // OTP target email — defaults to the company email if entered, else
  // the individual email. Pulled live so the banner always shows the
  // right "Send OTP to ___" preview.
  const otpTargetEmail = donorType === 'company'
    ? (companyType === 'malaysian' ? companyEmail : companyType === 'government' ? govEmail : intlEmail)
    : email;

  // §Help tab — contact fundraising modal (3 kinds: email / virtual / visit).
  // Each opens an email-composer with preset title + body. BOTH the user's
  // email AND the body are editable (user can amend details before sending).
  // On submit, a thank-you note is shown followed by a 0–10 NPS rating.
  const [helpContactModal, setHelpContactModal] = useState<{ kind: string; title: string; body: string } | null>(null);
  const [helpContactEmail, setHelpContactEmail] = useState('');
  const [helpContactBody, setHelpContactBody] = useState('');
  const [helpThankYouVisible, setHelpThankYouVisible] = useState(false);
  const [helpNpsScore, setHelpNpsScore] = useState<number | null>(null);
  const [helpNpsSubmitted, setHelpNpsSubmitted] = useState(false);

  // §Idle pulse — gold " help" indicator. Triggers when user has been idle
  // for 30–45 seconds OR has switched campaign categories more than 10 times
  // without committing to one. The Help tab label pulses gold for ~2 seconds.
  const [helpPulseActive, setHelpPulseActive] = useState(false);
  const [categoryChangeCount, setCategoryChangeCount] = useState(0);

  // Blue gateway
  const [showGateway, setShowGateway] = useState(false);
  const [gatewayTimer, setGatewayTimer] = useState(900);
  const [showLoading, setShowLoading] = useState(false);
  const [paymentResult, setPaymentResult] = useState<'success'|'failed'|null>(null);

  // Manage tab
  const [manageAction, setManageAction] = useState<'amend'|'extend'|'amend-zakat'|null>(null);
  const [cancelTxnId, setCancelTxnId] = useState(''); const [cancelReceiptNo, setCancelReceiptNo] = useState('');
  const [cancelContactName, setCancelContactName] = useState(''); const [cancelContactEmail, setCancelContactEmail] = useState(''); const [cancelContactPhone, setCancelContactPhone] = useState('');
  const [extendTxnId, setExtendTxnId] = useState(''); const [extendReceiptNo, setExtendReceiptNo] = useState('');
  const [extendContactName, setExtendContactName] = useState(''); const [extendContactEmail, setExtendContactEmail] = useState('');
  const [extendCurrentType, setExtendCurrentType] = useState<'monthly'|'quarterly'|'yearly'>('monthly');
  const [extendCurrentUntil, setExtendCurrentUntil] = useState(''); const [extendFromDate, setExtendFromDate] = useState(''); const [extendToDate, setExtendToDate] = useState('');

  const sessionId = 'SES-2026-00912-A3F7'; const paymentSessionId = 'PAY-2026-00912-B7K2';
  const txnId = 'TXN-2026-00912'; const receiptNo = 'RCP-2026-00912';

  useEffect(() => {
    if (showGateway && !showLoading && paymentResult === null) {
      const i = setInterval(() => setGatewayTimer(p => p <= 1 ? (clearInterval(i), 0) : p - 1), 1000);
      return () => clearInterval(i);
    }
  }, [showGateway, showLoading, paymentResult]);

  useEffect(() => {
    try { const ps = sessionStorage.getItem('contribution_preselect');
      if (ps) { const d = JSON.parse(ps);
        if (d.supportType === 'campaign') { setSupportType('campaign'); if (d.category) setSelectedCategory(d.category); if (d.campaign) setSelectedCampaign(d.campaign); }
        // §Zakat mode pre-activation from homepage Zakat button.
        if (d.zakatMode) { setIsZakatMode(true); setSupportType('campaign'); setSelectedCategory(null); setSelectedCampaign(null); setPaymentMethod('fpx'); setZakatSubType('earnings'); }
        sessionStorage.removeItem('contribution_preselect');
      }
    } catch (e) {}
  }, []);

  // §Read category configs + campaign configs from sessionStorage on mount.
  // Written by the Contribution Management backend. Per user spec: "if
  // category are edited and saved it will reflect at the front end" +
  // "page content campaign leading to payment".
  useEffect(() => {
    try {
      // Category configs (min amounts + presets + active flag)
      const ccRaw = sessionStorage.getItem('contribution_category_configs');
      if (ccRaw) {
        const cc = JSON.parse(ccRaw);
        if (Array.isArray(cc)) {
          // §Extract category labels + presets from the config array
          const activeCats = cc.filter((c: any) => c.active).map((c: any) => c.label);
          const presets: Record<string, number[]> = {};
          cc.forEach((c: any) => { presets[c.label] = c.presets; });
          if (activeCats.length > 0) setDynamicCategories(activeCats);
          if (Object.keys(presets).length > 0) setDynamicPresetsByCategory(presets);
        }
      }
    } catch (e) {}
    try {
      // Campaign configs (list of campaigns with category + focal + changemakers)
      const cmpRaw = sessionStorage.getItem('contribution_campaign_configs');
      if (cmpRaw) {
        const cmp = JSON.parse(cmpRaw);
        if (Array.isArray(cmp)) {
          // §Group campaigns by category to match CAMPAIGNS_BY_CATEGORY shape
          const grouped: Record<string, Campaign[]> = {};
          cmp.forEach((c: any) => {
            if (!grouped[c.category]) grouped[c.category] = [];
            grouped[c.category].push({
              name: c.name,
              progress: c.progress,
              focal: c.focalId ? { name: '', position: '', phone: '', email: '' } : { name: '', position: '', phone: '', email: '' },
            });
          });
          if (Object.keys(grouped).length > 0) setDynamicCampaigns(grouped);
        }
      }
    } catch (e) {}
  }, []);

  // §Read the Current Priority Funding Needs selection + last-updated
  // timestamp from sessionStorage on mount. Written by the Contribution
  // Management backend's "Current Priority Campaign" management tab when
  // the admin pushes a refresh selection. Falls back to defaults
  // (['Library', 'Grants', 'Special Projects'] + '—') if no entry exists.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('contribution_priority_needs');
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.needs)) setPriorityFundingNeeds(d.needs);
        if (typeof d.lastUpdated === 'string') setPriorityLastUpdated(d.lastUpdated);
      }
    } catch (e) {}
  }, []);

  // §Read the Nisab rate configuration from sessionStorage on mount.
  // Written by the Contribution Management backend's "Nisab Rate
  // Configuration" section (Task 6) so the admin can update the JAWHAR
  // gold rates for the current Islamic month and push to the donor-facing
  // Gold & Silver Zakat calculator. Falls back to the DEFAULT_NISAB_CONFIG
  // (JAWHAR Safar 1448H sample) if no entry exists.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('contribution_zakat_nisab_config');
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object' && Array.isArray(d.rates)) {
          // §Re-derive computed fields defensively in case the backend's
          // snapshot is stale (admin may have only pushed the rates).
          const rates: number[] = d.rates;
          const total = Number(rates.reduce((s: number, r: number) => s + (Number(r) || 0), 0).toFixed(2));
          const lowest = rates.length > 0 ? Math.min(...rates.map((r: number) => Number(r) || 0)) : 0;
          const highest = rates.length > 0 ? Math.max(...rates.map((r: number) => Number(r) || 0)) : 0;
          const tradingDays = rates.length || d.tradingDays || 21;
          const average = tradingDays > 0 ? Number((total / tradingDays).toFixed(2)) : 0;
          const nisab = Number((average * 85).toFixed(2));
          setNisabConfig({
            month: typeof d.month === 'string' ? d.month : DEFAULT_NISAB_CONFIG.month,
            year: typeof d.year === 'string' ? d.year : DEFAULT_NISAB_CONFIG.year,
            rates,
            total,
            lowest,
            highest,
            average,
            tradingDays,
            nisab,
          });
          // §Sync the ZakatContext goldPrice from the backend's monthly
          // average — this is the official JAWHAR rate for the current
          // Islamic month. The derived `zakatNisab` (85 × goldPrice) is
          // then shared with all donor-facing Zakat calculators.
          if (average > 0) setGoldPrice(average);
        }
      }
    } catch (e) {}
  }, []);

  // §When the campaign category changes, auto-reset the amount to the first
  // preset value for that category (e.g. Scholarships → 20000).
  useEffect(() => {
    if (supportType === 'campaign' && selectedCategory) {
      const presets = AMOUNT_PRESETS_BY_CATEGORY[selectedCategory] ?? DEFAULT_AMOUNT_PRESETS;
      setAmount(presets[0]);
    }
  }, [supportType, selectedCategory]);

  // §When the Zakat sub-type changes, reset the amount appropriately.
  // Per the restructure spec — for Livestock Zakat, the payment amount
  // field starts empty (MYR 0.00) because the donor enters the cash
  // equivalent based on the animal calculation. For all other Zakat
  // sub-types, the amount auto-reflects the calculator output once the
  // user clicks "Apply Zakat Amount", so we also reset to 0 on sub-type
  // switch to avoid stale amounts from a previous sub-type carrying over.
  useEffect(() => {
    if (isZakatMode) {
      setAmount(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zakatSubType, isZakatMode]);

  // §Idle pulse trigger — fires when the user has been idle for 30–45 seconds
  // on the Support tab without committing to a category, OR when the user has
  // switched categories more than 10 times. The Help tab label pulses gold
  // for ~2 seconds to draw attention. Any user interaction resets the timer.
  useEffect(() => {
    if (activeTab !== 'support') return;
    if (helpPulseActive) return;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const triggerPulse = () => {
      setHelpPulseActive(true);
      setTimeout(() => setHelpPulseActive(false), 2000); // pulse for ~2 seconds
    };
    const resetIdle = () => {
      if (idleTimer) clearTimeout(idleTimer);
      // Random 30–45s idle window.
      const delay = 30000 + Math.floor(Math.random() * 15000);
      idleTimer = setTimeout(triggerPulse, delay);
    };
    resetIdle();
    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach(e => window.addEventListener(e, resetIdle));
    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      events.forEach(e => window.removeEventListener(e, resetIdle));
    };
  }, [activeTab, helpPulseActive]);

  // §Category-change-count pulse — if the user switches campaign categories
  // more than 10 times without committing (i.e. without selecting a campaign),
  // pulse the Help tab gold once.
  useEffect(() => {
    if (categoryChangeCount > 10 && !helpPulseActive) {
      setHelpPulseActive(true);
      const t = setTimeout(() => setHelpPulseActive(false), 2000);
      // Reset the counter so the user gets fresh allowance.
      setCategoryChangeCount(0);
      return () => clearTimeout(t);
    }
  }, [categoryChangeCount, helpPulseActive]);

  // §Mock TIN validation — fires on blur (i.e. when user finishes entering
  // the full TIN). Mirrors the Luhn-check pattern used for Mastercard.
  // Real backend call (per user spec):
  //   GET /api/v1.0/taxpayer/validate/{tin}?idType={idType}&idValue={idValue}
  const handleTinValidation = (tin: string, _idType: string, _idValue: string) => {
    if (!tin || tin.length < 4) { setTinValidation('idle'); return; }
    setTinValidation('verifying');
    setTimeout(() => {
      setTinValidation(validateTinFormat(tin) ? 'valid' : 'invalid');
    }, 800);
  };

  const fmtTimer = (s: number) => `${String(Math.floor(s/60)).padStart(2,'0')} min ${String(s%60).padStart(2,'0')} sec`;
  const isRecurring = frequency !== 'one-off';
  const recurringTotal = isRecurring ? amount * recurringCount : amount;
  const freqLabel = FREQUENCIES.find(f => f.value === frequency)?.label ?? 'Once-Off';
  const activeCampaigns = selectedCategory ? (dynamicCampaigns[selectedCategory] ?? []) : [];
  // §Flattened list of ALL campaigns across ALL categories — used by the
  // "Wherever Needed Most → Support Priority Campaign" picker so the user can
  // select any 3 campaigns regardless of which category they sit under.
  const allCampaignsFlat = Object.entries(dynamicCampaigns).flatMap(
    ([category, list]) => list.map(c => ({ name: c.name, category, progress: c.progress, focal: c.focal }))
  );
  const donorDisplayName = (isAnonymous && !isZakatMode) ? 'Anonymous' : donorType === 'individual' ? (fullName || 'Individual') : companyType === 'malaysian' ? (companyName || 'Malaysian Company') : companyType === 'government' ? (govName || 'Government') : (intlCompanyName || 'International Company');
  const getSupportLabel = () => isZakatMode ? 'Zakat (TAZU)' : supportType === 'where-needed' ? 'Give Wherever Most Needed' : (selectedCampaign ?? selectedCategory ?? 'Campaign');
  // §Detailed support label — uses the middle-dot (·) format per the
  // restructure spec:
  //   - Zakat mode: "Zakat · {sub-type English label}" (e.g. "Zakat · Zakat Earnings")
  //   - Where-needed: "Give Wherever Most Needed"
  //   - Campaign: "{category} · {campaign}" when both selected; else just one.
  const getSupportLabelDetailed = () => {
    if (isZakatMode) {
      const sub = ZAKAT_SUB_TYPES.find(s => s.v === zakatSubType);
      return `Zakat · ${sub?.l ?? 'Zakat'}`;
    }
    if (supportType === 'where-needed') return 'Give Wherever Most Needed';
    if (selectedCampaign && selectedCategory) return `${selectedCategory} · ${selectedCampaign}`;
    return selectedCampaign ?? selectedCategory ?? 'Campaign';
  };
  // §Number formatting helper — formats as XXX,XXX,XXX.XX with MYR prefix.
  // Per user spec: "update the numbering format throughout the contribution
  // wf page to XXX,XXX,XXX.XX depending on value. the MYR stays."
  const fmtMYR = (n: number) => `MYR ${Number(n).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtNum = (n: number) => Number(n).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const ctaText = () => { const a = fmtMYR(amount); return !isRecurring ? `Proceed to Contribution — ${a}` : `Proceed to Contribution — ${a}/${frequency === 'monthly' ? 'month' : frequency === 'quarterly' ? 'quarter' : 'year'} × ${recurringCount} = ${fmtMYR(recurringTotal)}`; };

  // §Whether to show full or minimal fields based on tax exemption checkbox.
  // (Declared here so the mandatory helpers below can reference it.)
  const showFullFields = requestTaxReceipt;

  // §Amount presets — depend on selected campaign category.
  const amountPresets = (supportType === 'campaign' && selectedCategory)
    ? (dynamicPresetsByCategory[selectedCategory] ?? DEFAULT_AMOUNT_PRESETS)
    : DEFAULT_AMOUNT_PRESETS;

  // §TIN default per selected ID type — applies when TIN field is left blank.
  const tinDefaultForIdType = (it: IdType): string => {
    switch (it) {
      case 'nric':      return TIN_DEFAULT_LOCAL; // EI00000000010
      case 'mykad':     return TIN_DEFAULT_LOCAL; // EI00000000010
      case 'mytentera': return TIN_DEFAULT_LOCAL; // EI00000000010
      case 'passport':  return TIN_DEFAULT_INTL;  // EI00000000020
      case 'mykas':     return TIN_DEFAULT_INTL;  // EI00000000020
      case 'mypr':      return TIN_DEFAULT_INTL;  // EI00000000020
    }
  };

  // §Effective TIN value displayed in the input — when user has not typed
  // anything, the default applies (placeholder-like, but as actual value).
  const effectiveTin = tinNumber || tinDefaultForIdType(idType);

  // §Selective-mandatory helpers — if either field has a value, the other
  // is no longer mandatory. Returns true if this field is currently required
  // (i.e. required AND user has not yet satisfied the either/or).
  const individualIdMandatory  = showFullFields && !idNumber && !tinNumber;
  const individualTinMandatory  = showFullFields && !idNumber && !tinNumber;
  const coTinMandatory         = showFullFields && !companyTIN && !brnNew;
  const coBrnMandatory         = showFullFields && !companyTIN && !brnNew;
  const govTinMandatory         = showFullFields && !companyTIN && !brnNew;
  const govBrnMandatory         = showFullFields && !companyTIN && !brnNew;

  // §No-tax-receipt scenario: per user spec, name + email + contact person are
  // ALL OPTIONAL by default. They become MANDATORY ONLY when the "Sign me up
  // for news and updates" checkbox is ticked. The same rule applies to all
  // donor types: Individual, Malaysian Co./NGO, Government/State, Non-Malaysian.
  // (In the tax-receipt scenario, the tax-fields mandatory rules apply instead.)
  const newsletterMandatory = !showFullFields && newsletter;

  // Per-donor-type "news & updates" mandatory flags.
  const individualNameMandatory  = newsletterMandatory;            // individual: name + email
  const individualEmailMandatory = newsletterMandatory;
  const coNameMandatory          = newsletterMandatory;            // malaysian co: company name + contact + email
  const coContactMandatory       = newsletterMandatory;
  const coEmailMandatory         = newsletterMandatory;
  const govNameMandatory         = newsletterMandatory;            // government: gov name + contact + email
  const govContactMandatory      = newsletterMandatory;
  const govEmailMandatory        = newsletterMandatory;
  const intlNameMandatory        = newsletterMandatory;           // non-malaysian: company name + contact + email
  const intlContactMandatory     = newsletterMandatory;
  const intlEmailMandatory       = newsletterMandatory;

  const handleAlumniSignIn = () => { alert('Wireframe: Entra ID SSO.'); setAlumniSignedIn(true); setTitle('Mr.'); setFullName('Ahmad Faisal bin Ismail'); setIdType('nric'); setIdNumber('901234-56-7890'); setCountryCode('+60'); setContactNo('12-345 6789'); setEmail('ahmad.faisal@petronas.com'); setAddrLine1('Block C, Level 8'); setAddrLine2('Permata Sapura, KLCC'); setPostcode('50088'); setCity('Kuala Lumpur'); setState('Kuala Lumpur'); setCountry('Malaysia'); };

  // §Donor Profile Centre — OTP flow helpers (mocked). Real impl hits
  // /api/donor/otp/send → /verify → /profile. On verify, the server
  // issues a 3-month HttpOnly, Secure, SameSite=Strict JWT cookie that
  // silently resolves the profile on next visit.
  // Cookie name: utp_donor_session. TTL: 90 days (was 30).
  // ⚠️ Update the Compliance & Trust Centre "Functional Cookies" tracker
  // to reflect the 90-day TTL on utp_donor_session.
  const sendOtp = () => {
    if (!otpTargetEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(otpTargetEmail)) {
      alert('Enter a valid email first — we\'ll send a 6-digit code to it.');
      return;
    }
    // Mock: real impl POSTs to /api/donor/otp/send with { email }.
    setProfilePhase('otp-sent');
    setOtpValue('');
    setOtpAttemptsLeft(3);
    // Show a mock OTP hint in dev/wireframe — real flow never reveals this.
    setTimeout(() => alert('Wireframe: OTP sent to ' + otpTargetEmail + '. (Mock code: 123456)'), 300);
  };
  const verifyOtp = () => {
    // Mock: accept '123456' for the wireframe. Real impl POSTs to
    // /api/donor/otp/verify with { email, otp } and receives { jwt, profile }.
    if (otpValue.trim() === '123456') {
      setProfilePhase('verified');
      // Mock profile — real impl hydrates from server response.
      setProfileLoaded(true);
      setProfileToken('mock-jwt-' + Date.now());
      setProfileCompanyName(companyName || intlCompanyName || (fullName || 'Individual Donor'));
      setProfileLastVerified(new Date().toLocaleString('en-MY'));
      // Pre-fill all the visible fields from the mock profile so the
      // donor sees the form repopulate immediately.
      if (!companyName && !fullName) {
        setFullName('Ahmad Faisal bin Ismail');
        setEmail(otpTargetEmail);
        setAddrLine1('Block C, Level 8');
        setAddrLine2('Permata Sapura, KLCC');
        setPostcode('50088');
        setCity('Kuala Lumpur');
        setState('Kuala Lumpur');
      }
    } else {
      const left = otpAttemptsLeft - 1;
      setOtpAttemptsLeft(left);
      if (left <= 0) {
        alert('Too many failed attempts. OTP reset — click "Send OTP" again.');
        setProfilePhase('idle');
        setOtpValue('');
        setOtpAttemptsLeft(3);
      } else {
        alert('Incorrect OTP. ' + left + ' attempt' + (left === 1 ? '' : 's') + ' left.');
      }
    }
  };
  const forgetDevice = () => {
    // Mock: real impl clears the utp_donor_session cookie + revokes
    // the server-side JWT. Profile itself stays on server so the
    // donor can re-verify from any device.
    if (!confirm('Forget this device? You\'ll need to re-verify your email next time. Your profile stays on the server — use "Forget me everywhere" in the Compliance & Trust Centre to delete it permanently.')) return;
    setProfilePhase('idle');
    setProfileLoaded(false);
    setProfileToken(null);
    setProfileCompanyName('');
    setProfileLastVerified('');
    setOtpValue('');
    setOtpAttemptsLeft(3);
  };
  const switchProfile = () => {
    // Reset back to OTP-send phase so the donor can verify a different
    // email (e.g. switching from personal to company email).
    setProfilePhase('idle');
    setProfileLoaded(false);
    setProfileToken(null);
    setProfileCompanyName('');
    setProfileLastVerified('');
    setOtpValue('');
    setOtpAttemptsLeft(3);
  };
  // §On mount, check for an existing utp_donor_session cookie. If found,
  // mock-load the profile. Real impl: GET /api/donor/profile with the
  // JWT — server resolves + returns profile JSON.
  useEffect(() => {
    try {
      const hasCookie = document.cookie.includes('utp_donor_session=');
      if (hasCookie) {
        // Mock: hydrate immediately. Real impl fetches the profile.
        setProfilePhase('profile-loaded');
        setProfileLoaded(true);
        setProfileToken('mock-jwt-restored');
        setProfileCompanyName('Acme Holdings Sdn Bhd');
        setProfileLastVerified('2 days ago');
      }
    } catch (e) {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const processPayment = () => { setShowLoading(true); setTimeout(() => { setShowLoading(false); setPaymentResult('success'); }, 3500); };
  const resetPayment = () => { setShowGateway(false); setShowLoading(false); setPaymentResult(null); setGatewayTimer(900); };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6 flex-wrap"><Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge><h2 className="text-lg font-semibold text-foreground">Contribution Journey</h2><Badge variant="secondary" className="text-xs">Streamlined · GC004 · GC005 · GC014</Badge></div>
      <SharedSiteNav activeScreen="contribution" />
      <div className="flex items-center justify-between p-3 bg-muted/30 border rounded-lg"><div className="flex items-center gap-2"><Badge variant="outline" className="font-mono text-[10px]">GC005</Badge><span className="text-[10px] text-muted-foreground">Donation Session Reference:</span><code className="text-xs font-mono font-semibold">{sessionId}</code></div><div className="text-[9px] text-muted-foreground">Form expires in 24 hours.</div></div>

      <Tabs value={activeTab} onValueChange={v => setActiveTab(v as any)}>
        <TabsList className="w-full justify-start flex-wrap h-auto gap-1">
          <TabsTrigger value="support" className="text-[11px]">1. Support</TabsTrigger>
          <TabsTrigger value="manage" className="text-[11px]">2. Manage My Donation</TabsTrigger>
          <TabsTrigger
            value="help"
            className={`text-[11px] transition-all ${
              helpPulseActive
                ? 'text-amber-600 font-bold ring-2 ring-amber-300 bg-amber-50 animate-pulse'
                : ''
            }`}
            title={helpPulseActive ? 'Not sure? We can help.' : undefined}
            onClick={() => {
              // §Reset the pulse when user actually views the Help tab.
              setHelpPulseActive(false);
            }}
          >
            {helpPulseActive ? (
              <span className="flex items-center gap-1">
                <span className="text-amber-500"></span>
                <span>help</span>
                <span className="text-amber-500"></span>
              </span>
            ) : (
              <span>3. Help</span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ============ TAB 1 — SUPPORT ============ */}
        <TabsContent value="support" className="space-y-4">
          {!showGateway && !showLoading && paymentResult === null && (
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">

                {/* §1 — 2 OPTIONS ONLY + ZAKAT UNDER "SELECT AN AREA"
                    §In Zakat mode, the layout changes: the radio cards +
                    category grid are replaced by a prominent Zakat section
                    (with the 7 Zakat sub-types as selectable cards) plus a
                    collapsed "Other Fund-raising Options" dropdown button
                    that reveals the standard campaign categories so the donor
                    can switch back to a regular donation. */}
                <Card className={`border-2 ${isZakatMode ? 'border-amber-300' : 'border-emerald-200'}`}><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className={`w-6 h-6 rounded-full ${isZakatMode ? 'bg-amber-500' : 'bg-emerald-600'} text-white flex items-center justify-center text-[10px] font-bold`}>{isZakatMode ? 'Z' : '1'}</span>{isZakatMode ? 'Zakat (TAZU) — select your Zakat type' : 'I want to support:'}</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    {isZakatMode ? (
                      <>
                        {/* §"Other Fund-raising Options" dropdown button —
                            collapsed by default. Expands to reveal the
                            standard campaign category buttons so the donor
                            can switch out of Zakat mode into a regular
                            donation by picking a category. Per user spec. */}
                        <button
                          type="button"
                          onClick={() => setShowOtherOptions(o => !o)}
                          className="w-full flex items-center justify-between px-3 py-2.5 rounded-md border-2 border-muted-foreground/30 bg-muted/20 hover:bg-muted/40 text-[11px] font-medium text-foreground"
                          title={showOtherOptions ? 'Hide other fund-raising options' : 'Show other fund-raising options'}
                        >
                          <span className="flex items-center gap-2">
                            <svg className="w-3.5 h-3.5 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>
                            Other Fund-raising Options
                          </span>
                          <svg className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${showOtherOptions ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
                        </button>
                        {showOtherOptions && (
                          <div className="border rounded-lg p-3 bg-muted/20 space-y-2">
                            <Label className="text-[11px] text-muted-foreground">Select a fund-raising category (exits Zakat mode):</Label>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-1">
                              {/* §UTP Top Priority (Wherever Needed Most) — the
                                  FIRST option in the Other Fund-raising
                                  Options dropdown per the restructure spec.
                                  Clicking it exits Zakat mode AND selects the
                                  "Wherever Needed Most" support type (no
                                  specific category or campaign selected). */}
                              <button
                                onClick={() => {
                                  setIsZakatMode(false);
                                  setSupportType('where-needed');
                                  setSelectedCategory(null);
                                  setSelectedCampaign(null);
                                  setFrequency('one-off');
                                  setPaymentMethod('mastercard');
                                  setDonorType('individual');
                                  setIsAnonymous(false);
                                  setAgreedToTC(false);
                                  setRequestTaxReceipt(false);
                                  setZakatSubType('earnings');
                                  setShowCalculator(true);
                                  setShowOtherOptions(false);
                                  setAmount(DEFAULT_AMOUNT_PRESETS[0]);
                                  setCategoryChangeCount(c => c + 1);
                                }}
                                className="px-3 py-2 rounded-md text-[11px] border-2 font-semibold border-emerald-400 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1.5"
                                title="Exit Zakat mode and support UTP's highest-priority needs"
                              >
                                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                                UTP Top Priority (Wherever Needed Most)
                              </button>
                              {dynamicCategories.map(cat => <button key={cat} onClick={() => {
                                // §Exit Zakat mode when donor picks a standard category.
                                setIsZakatMode(false);
                                setSupportType('campaign');
                                setFrequency('one-off');
                                setPaymentMethod('mastercard');
                                setDonorType('individual');
                                setIsAnonymous(false);
                                setAgreedToTC(false);
                                setRequestTaxReceipt(false);
                                setZakatSubType('earnings');
                                setShowCalculator(true);
                                setSelectedCategory(cat);
                                setSelectedCampaign(null);
                                setShowOtherOptions(false);
                                setCategoryChangeCount(c => c + 1);
                              }} className="px-3 py-2 rounded-md text-[11px] border transition-colors hover:bg-muted/50">{cat}</button>)}
                            </div>
                            <p className="text-[11px] text-muted-foreground italic">Selecting an option above exits Zakat mode and reverts the payment route to the standard donation flow.</p>
                          </div>
                        )}

                        {/* §7 Zakat sub-types as selectable cards. */}
                        <div className="border-t pt-3">
                          <Label className="text-[11px] text-muted-foreground block mb-2">Select your Zakat type:</Label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {ZAKAT_SUB_TYPES.map(sub => {
                              const isSelected = zakatSubType === sub.v;
                              return (
                                <button
                                  key={sub.v}
                                  onClick={() => setZakatSubType(sub.v)}
                                  className={`text-left p-3 rounded-lg border-2 transition-all ${isSelected ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-200' : 'border-muted-foreground/20 hover:bg-muted/30'}`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <div className="text-[12px] font-semibold text-foreground">{sub.l}</div>
                                      <div className="text-[11px] text-amber-700 italic">{sub.bm}</div>
                                    </div>
                                    {isSelected && <span className="text-amber-600 text-[12px] font-bold flex-shrink-0">{'\u2713'}</span>}
                                  </div>
                                  <div className="text-[11px] text-muted-foreground mt-1 leading-snug">{sub.d}</div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="grid md:grid-cols-2 gap-3">
                          {/* §"Wherever Needed Most" radio card — with (i) hover balloon
                              that explains the fund-allocation policy. */}
                          <div className={`border-2 rounded-lg p-4 cursor-pointer transition-all relative ${supportType === 'where-needed' ? 'border-emerald-400 bg-emerald-50/50 ring-2 ring-emerald-200' : 'hover:bg-muted/30'}`} onClick={() => {
                            setSupportType('where-needed');
                            setSelectedCategory(null);
                            setSelectedCampaign(null);
                          }}>
                            <div className="flex items-center gap-2">
                              <input type="radio" checked={supportType === 'where-needed'} onChange={() => setSupportType('where-needed')} className="w-4 h-4 accent-emerald-600" />
                              <span className="text-xs font-semibold">Wherever Needed Most</span>
                              {/* (i) hover balloon — fund-allocation policy. */}
                              <span
                                className="relative inline-flex group"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-muted-foreground/40 flex items-center justify-center text-[9px] text-muted-foreground font-bold cursor-help"
                                  title="What is this?"
                                  aria-label="What is this?"
                                >i</span>
                                <span className="absolute left-full ml-2 top-0 z-50 hidden group-hover:block w-64 p-2.5 bg-blue-50 border border-blue-200 rounded-md text-[9px] text-blue-900 leading-relaxed shadow-lg">
                                  <strong>Fund allocation policy.</strong> Funds go to the Current institutional priority and are distributed according to identified need across UTP&apos;s top three funding priorities.
                                </span>
                              </span>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1">UTP&apos;s highest-priority needs</p>
                          </div>
                          <div className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${supportType === 'campaign' ? 'border-emerald-400 bg-emerald-50/50 ring-2 ring-emerald-200' : 'hover:bg-muted/30'}`} onClick={() => { setSupportType('campaign'); }}>
                            <div className="flex items-center gap-2"><input type="radio" checked={supportType === 'campaign'} onChange={() => setSupportType('campaign')} className="w-4 h-4 accent-emerald-600" /><span className="text-xs font-semibold">Specific Area / Campaign</span></div><p className="text-[10px] text-muted-foreground mt-1">Direct your contribution</p>
                          </div>
                        </div>
                        {supportType === 'campaign' && (
                          <div className="border rounded-lg p-3 bg-muted/20 space-y-3">
                            <div><Label className="text-[10px] text-muted-foreground">Select an area:</Label>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                                {dynamicCategories.map(cat => <button key={cat} onClick={() => {
                                  setSelectedCategory(cat);
                                  setSelectedCampaign(null);
                                  setCategoryChangeCount(c => c + 1);
                                }} className={`px-3 py-2 rounded-md text-[10px] border transition-colors ${selectedCategory === cat ? 'bg-emerald-600 text-white border-emerald-600' : 'hover:bg-muted/50'}`}>{cat}</button>)}
                                {/* §Zakat button — placed inside the same grid as the
                                    category buttons so it's the same size per user
                                    spec ("the zakat will be same size as the other
                                    campaign category button"). Clicking it activates
                                    Zakat mode (per user spec — no longer redirects to
                                    the TAZU page). */}
                                <button
                                  onClick={() => {
                                    setIsZakatMode(true);
                                    setSupportType('campaign');
                                    setSelectedCategory(null);
                                    setSelectedCampaign(null);
                                    // §Zakat mode default payment = FPX (per Task 3,
                                    // only FPX + QR Payment Slip are valid for Zakat).
                                    // Default sub-type = earnings so the Pendapatan
                                    // calculator shows.
                                    setPaymentMethod('fpx');
                                    setZakatSubType('earnings');
                                  }}
                                  className="px-3 py-2 rounded-md text-[10px] border-2 transition-colors font-medium border-amber-300 text-amber-700 hover:bg-amber-50"
                                >
                                  Zakat (TAZU)
                                </button>
                              </div>
                            </div>
                            {selectedCategory && activeCampaigns.length > 0 && (
                              <div className="pt-2 border-t"><Label className="text-[10px] text-muted-foreground">Active campaigns in {selectedCategory}:</Label>
                                <div className="mt-2 space-y-2">
                                  {activeCampaigns.map(c => (
                                    <div key={c.name} className={`p-3 bg-white rounded-md border ${selectedCampaign === c.name ? 'border-emerald-400 ring-1 ring-emerald-200' : ''}`}>
                                      <div className="flex items-center justify-between cursor-pointer" onClick={() => setSelectedCampaign(c.name)}>
                                        <div className="flex items-center gap-2"><input type="radio" checked={selectedCampaign === c.name} onChange={() => setSelectedCampaign(c.name)} className="w-3.5 h-3.5 accent-emerald-600" /><div><div className="text-[11px] font-medium">{c.name}</div><div className="w-32 h-1.5 bg-muted rounded-full mt-1"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${c.progress}%` }} /></div></div></div>
                                        <div className="flex items-center gap-2"><Badge variant="secondary" className="text-[9px]">{c.progress}%</Badge><button onClick={e => { e.stopPropagation(); navigateTo('campaign'); }} className="text-[9px] text-blue-600 underline">View Details →</button></div>
                                      </div>
                                      {selectedCampaign === c.name && <div className="mt-2"><FocalPersonCard focal={c.focal} /></div>}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* §2 — AMOUNT (and Frequency for non-Zakat).
                    §In Zakat mode: replace the preset-amount buttons with a
                    single MYR number input field, and offer a simple
                    frequency toggle between "Once-Off" and "Continuous
                    Monthly" (per user spec). Below that, a "Show/Hide Zakat
                    Calculator" link reveals the full income-based Zakat
                    calculator (sections A–I per JAWHAR / MAIPk formula). */}
                <Card className="border-dashed border-emerald-200"><CardHeader className="pb-2"><CardTitle className="text-xs flex items-center gap-1.5"><span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[9px] font-bold">2</span>{isZakatMode ? 'Amount' : 'Amount &amp; Frequency'}</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    {/* §Non-Zakat: preset quick-pick buttons + custom amount +
                        frequency selector (monthly/quarterly/yearly). */}
                    {!isZakatMode && (
                      <>
                        {/* §Preset quick-pick buttons — first row */}
                        <div className="flex gap-1.5 flex-wrap">
                          {amountPresets.map(p => <button key={p} onClick={() => setAmount(p)} className={`px-3 py-1.5 text-[10px] border rounded-md ${amount === p ? 'bg-emerald-600 text-white border-emerald-600' : 'hover:bg-muted/50'}`}>RM {p.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</button>)}
                        </div>
                        {/* §Custom amount — on its own line below the presets.
                            Per user spec: "the entered amount as next line
                            instead of inline with the selection". Display
                            uses MYR [XXX,XXX.XX] format. Wrapped in the
                            shared MoneyTextField so the focus/blur behaviour
                            (plain digits while focused, formatted on blur)
                            is consistent across the entire contribution
                            journey — per the restructure spec. */}
                        <div>
                          <Label className="text-[10px] text-muted-foreground mb-1.5 block">Custom Amount</Label>
                          <div className="relative">
                            <span className="absolute left-3 top-2.5 text-sm font-semibold text-muted-foreground pointer-events-none">MYR</span>
                            <MoneyTextField
                              value={amount}
                              onChange={v => setAmount(v)}
                              className="h-9 text-sm font-semibold pl-12 text-right"
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                        <div><Label className="text-[10px] text-muted-foreground mb-1.5 block">Frequency</Label>
                          <div className="flex items-center gap-3 flex-wrap">
                            <select value={frequency} onChange={e => setFrequency(e.target.value)} className="h-9 text-[11px] border rounded-md px-3 bg-white">{FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}</select>
                            {isRecurring && <div className="flex items-center gap-1.5"><span className="text-[10px] text-muted-foreground">for</span><Input type="number" min={1} value={recurringCount} onChange={e => setRecurringCount(Math.max(1, Number(e.target.value)))} className="h-9 text-[11px] w-20" /><span className="text-[10px] text-muted-foreground">{frequency === 'monthly' ? 'months' : frequency === 'quarterly' ? 'quarters' : 'years'}</span></div>}
                          </div>
                          {isRecurring && <div className="flex items-center gap-1.5 mt-2 text-[9px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-1"><svg className="w-3 h-3 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 12l2 2 4-4" /><circle cx="12" cy="12" r="10" /></svg><span>You can adjust or cancel your recurring donation at any time.</span></div>}
                        </div>
                      </>
                    )}

                    {/* §Zakat mode — calculator (if applicable) appears ABOVE
                        the amount field per Task 4 (calculator position),
                        then a single MYR amount input + simple frequency
                        toggle (Once-Off or Continuous Monthly). The
                        calculator that shows depends on the chosen Zakat
                        sub-type (Task 5):
                          - earnings    → Pendapatan calculator (Had Kifayah)
                          - savings     → Simpanan calculator (5 bank rows)
                          - business    → Perniagaan calculator (assets − deductions)
                          - epf         → KWSP calculator (single input)
                          - share       → Saham calculator (5-row share table)
                          - gold-silver → EmasPerak calculator (gold + silver
                                           + nisab rate input — sets nisab
                                           for ALL calculators via ZakatContext)
                          - livestock   → Livestock calculator (Task 4 —
                                           Camels/Cattle/Goats-Sheep tabs)
                        §Per Task 4 — every calculator is wrapped in a
                        Show/Hide Calculator toggle so the user can collapse
                        the calculator and just enter an amount directly. */}
                    {isZakatMode && (
                      <div className="space-y-3">
                        {/* §Calculator header + Show/Hide toggle (Task 4).
                            Per Task 4 the livestock "coming soon" placeholder
                            has been replaced with the full LivestockCalculator,
                            so the toggle now applies to ALL Zakat sub-types
                            (including livestock). */}
                        {(
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-amber-200">
                            <div>
                              <div className="text-[11px] font-semibold text-amber-900">
                                {ZAKAT_SUB_TYPES.find(s => s.v === zakatSubType)?.l} Calculator
                              </div>
                              <div className="text-[10px] text-muted-foreground italic">
                                {ZAKAT_SUB_TYPES.find(s => s.v === zakatSubType)?.bm}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowCalculator(s => !s)}
                              className="flex items-center gap-1.5 px-2 h-6 rounded-md border border-amber-300 text-amber-700 hover:bg-amber-50 text-[10px] font-medium flex-shrink-0"
                              title={showCalculator ? 'Hide the calculator' : 'Show the calculator'}
                            >
                              <svg className={`w-3 h-3 transition-transform ${showCalculator ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
                              {showCalculator ? 'Hide Calculator' : 'Show Calculator'}
                            </button>
                          </div>
                        )}

                        {/* §Calculator body — only rendered when the toggle
                            is on (or for livestock when there's no
                            calculator). */}
                        {showCalculator && zakatSubType === 'earnings' && (
                          <PendapatanCalculator
                            goldPrice={goldPrice}
                            nisab={zakatNisab}
                            onApplyAmount={(v) => setAmount(v)}
                          />
                        )}
                        {showCalculator && zakatSubType === 'savings' && (
                          <SimpananCalculator
                            nisab={zakatNisab}
                            onApplyAmount={(v) => setAmount(v)}
                          />
                        )}
                        {showCalculator && zakatSubType === 'business' && (
                          <PerniagaanCalculator
                            nisab={zakatNisab}
                            onApplyAmount={(v) => setAmount(v)}
                          />
                        )}
                        {showCalculator && zakatSubType === 'epf' && (
                          <KwspCalculator
                            nisab={zakatNisab}
                            onApplyAmount={(v) => setAmount(v)}
                          />
                        )}
                        {showCalculator && zakatSubType === 'share' && (
                          <SahamCalculator
                            nisab={zakatNisab}
                            onApplyAmount={(v) => setAmount(v)}
                          />
                        )}
                        {showCalculator && zakatSubType === 'gold-silver' && (
                          <EmasPerakCalculator
                            goldPrice={goldPrice}
                            onGoldPriceChange={setGoldPrice}
                            nisab={zakatNisab}
                            onApplyAmount={(v) => setAmount(v)}
                          />
                        )}
                        {/* §Livestock — full calculator (Task 4). Replaces the
                            old "coming soon" placeholder. Tab switcher
                            (Camels | Cattle | Goats/Sheep), input, calculate
                            button, result panel, collapsible Nisab table.
                            Livestock Zakat is paid in-kind so no Apply Amount
                            button — the donor enters the cash equivalent
                            payable to the Amil in the MYR field below. */}
                        {showCalculator && zakatSubType === 'livestock' && (
                          <LivestockCalculator />
                        )}

                        {/* §Amount field — label changes per sub-type. For
                            non-calculator sub-types, the label is
                            "Enter your {type} Zakat amount" per Task 1.
                            §Per the restructure spec — defaults to "0.00"
                            (not empty), auto-reflects the calculated Zakat
                            amount when the user clicks "Apply Zakat Amount"
                            (via onApplyAmount → setAmount), AND remains
                            editable manually afterwards (the user can
                            override the calculated amount). Wrapped in the
                            shared MoneyTextField with showZero=true so the
                            focus/blur behaviour (plain digits while
                            focused, formatted on blur) is consistent. */}
                        <div>
                          <Label className="text-[10px] text-muted-foreground block mb-1">
                            {zakatSubType === 'earnings'
                              ? 'Amount (MYR) — from Zakat Earnings calculator'
                              : zakatSubType === 'gold-silver'
                                ? 'Amount (MYR) — from Gold & Silver calculator'
                                : zakatSubType === 'livestock'
                                  ? 'Enter your Livestock Zakat amount'
                                  : `Enter your ${ZAKAT_SUB_TYPES.find(s => s.v === zakatSubType)?.l ?? 'Zakat'} amount`}
                          </Label>
                          <div className="relative">
                            <span className="absolute left-2.5 top-2 text-[11px] font-semibold text-muted-foreground pointer-events-none">MYR</span>
                            <MoneyTextField
                              value={amount}
                              onChange={v => setAmount(v)}
                              showZero
                              className="h-8 text-[12px] font-semibold pl-11 text-right"
                              placeholder="0.00"
                            />
                          </div>
                          {zakatSubType !== 'earnings' && zakatSubType !== 'gold-silver' && zakatSubType !== 'savings' && (
                            <p className="text-[10px] text-muted-foreground mt-0.5 italic">
                              Zakat rate is 2.5% of the eligible amount. Enter the Zakat amount payable for the {ZAKAT_SUB_TYPES.find(s => s.v === zakatSubType)?.l} type.
                            </p>
                          )}
                        </div>

                        <div>
                          <Label className="text-[10px] text-muted-foreground mb-1 block">Frequency</Label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              onClick={() => setFrequency('one-off')}
                              className={`px-2.5 py-1.5 rounded-md text-[10px] border transition-colors ${frequency === 'one-off' ? 'bg-amber-500 text-white border-amber-500 font-semibold' : 'border-amber-300 text-amber-700 hover:bg-amber-50'}`}
                            >
                              Once-Off
                            </button>
                            <button
                              onClick={() => setFrequency('monthly')}
                              className={`px-2.5 py-1.5 rounded-md text-[10px] border transition-colors ${frequency === 'monthly' ? 'bg-amber-500 text-white border-amber-500 font-semibold' : 'border-amber-300 text-amber-700 hover:bg-amber-50'}`}
                            >
                              Continuous Monthly
                            </button>
                          </div>
                          {frequency === 'monthly' && (
                            <p className="text-[9px] text-muted-foreground mt-1 italic">Your Zakat will be deducted monthly until you cancel. You can adjust or cancel at any time.</p>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* §Donor Profile Centre — compact inline buttons next to
                    Alumni / SSM-ROS below open a modal (donorProfileModalOpen).
                    The full OTP flow lives in the modal so the About Me card
                    stays compact. A small footnote under each button reads
                    "Sign in and store" so the donor knows it's a save flow. */}

                {/* §3 — ABOUT ME */}
                <Card className="border-2 border-emerald-200"><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">3</span>About Me</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    {/* §Donor type — Individual / Company only (per Task 3 the
                        "Anonymous" donor-type option is removed; anonymous
                        intent is now captured via the isAnonymous checkbox
                        below). In Zakat mode the label changes to "I am
                        paying zakat as:". */}
                    <div><Label className="text-[10px] text-muted-foreground mb-1.5 block">{isZakatMode ? 'I am paying zakat as:' : 'I am donating as:'}</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {[{v:'individual',l:'Individual'},{v:'company',l:'Company'}].map(o => <div key={o.v} onClick={() => setDonorType(o.v as any)} className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${donorType === o.v ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`}><div className="flex items-center gap-2"><input type="radio" checked={donorType === o.v} onChange={() => setDonorType(o.v as any)} className="w-3.5 h-3.5 accent-emerald-600" /><span className="text-[11px] font-semibold">{o.l}</span></div></div>)}
                      </div>
                    </div>

                    {/* §Anonymous contribution checkbox (non-Zakat mode only).
                        Replaces the old "Anonymous" donor-type option. When
                        ticked: hides the tax-exemption checkbox below and the
                        ENTIRE "On Behalf Of" section (per Task 2), and shows
                        the IRBM confidentiality note (donor details still
                        retained for audit / statutory purposes). */}
                    {!isZakatMode && (
                      <div className="space-y-2">
                        <div className={`flex items-center gap-3 p-3 border-2 rounded-lg ${isAnonymous ? 'border-blue-300 bg-blue-50/30' : 'border-muted-foreground/20 bg-muted/10'}`}>
                          <Checkbox id="anon-contrib" checked={isAnonymous} onCheckedChange={c => {
                            const next = c === true;
                            setIsAnonymous(next);
                            if (next) {
                              // §Anonymous checkbox hides BOTH the tax-exemption
                              // option AND the entire "On Behalf Of" section
                              // per Task 2. The previous behalfMode/behalfName
                              // state is preserved (so unchecking restores it).
                              setRequestTaxReceipt(false);
                            }
                          }} />
                          <Label htmlFor="anon-contrib" className="text-[10px] cursor-pointer font-medium">This contribution is anonymous</Label>
                        </div>
                        {isAnonymous && (
                          <div className="p-3 bg-blue-50/40 border border-blue-200 rounded-lg text-[10px] text-blue-900 leading-relaxed">
                            Your details will be retained for <strong>IRBM audit and statutory requirements</strong>, but will remain confidential and excluded from annual reports and donor listings.
                          </div>
                        )}
                      </div>
                    )}

                    {/* §Zakat mode banner — removed per the restructure spec.
                        The sub-type buttons + calculators still render below
                        without a banner above them. */}

                    {/* §Title + Full Name + Contact No + Email — shown only
                        when donorType === 'individual'. When Company is
                        selected, this block is hidden — the company block
                        below (Company Name + SSM/ROS sign-in + BRN New + TIN +
                        Primary Contact Title/Name/Contact/Email) takes its
                        place instead.
                        Only Name is mandatory; all other fields are optional.
                        Next to the Full Name field, an inline [Alumni - human
                        icon] button replaces the long "I am a UTP Alumnus"
                        checkbox + Sign In button. Clicking it opens the Entra
                        ID sign-in flow directly (handleAlumniSignIn). */}
                    {donorType === 'individual' && (
                      <div className="space-y-3 pt-2 border-t">
                        <div className="grid md:grid-cols-3 gap-3">
                          <div><Label className="text-[10px] text-muted-foreground">Title</Label><select value={title} onChange={e => setTitle(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white"><option value="">Select</option>{TITLES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                          <div className="md:col-span-2">
                            <Label className="text-[10px] text-muted-foreground">
                              Full Name (As per NIRC/Passport/MyKad/MyKAS/MyPR/MyTentera) <span className="text-red-500">*</span>
                            </Label>
                            <div className="flex gap-2 mt-1 flex-wrap">
                              <Input value={fullName} onChange={e => setFullName(e.target.value)} className="h-9 text-[11px] flex-1 min-w-[140px] border-red-400 focus:border-red-500" placeholder="As per NIRC/Passport/MyKad/MyKAS/MyPR/MyTentera" />
                              {/* §Alumni Entra ID sign-in — small inline button
                                  with human icon. Replaces the long alumni
                                  checkbox + Sign In button combo. */}
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-9 text-[10px] flex items-center gap-1.5 flex-shrink-0"
                                onClick={handleAlumniSignIn}
                                title="I am a UTP Alumnus — Sign in with Microsoft Entra ID to pre-fill your details"
                              >
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                                <span>{alumniSignedIn ? ' Alumni' : 'Alumni'}</span>
                              </Button>
                              {/* §Donor Profile Centre — compact "Sign in and store"
                                  button. Opens the modal below with the full OTP
                                  flow. Smaller + less obtrusive than the previous
                                  full-width banner. Footnote underneath. */}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className={`h-9 text-[10px] flex items-center gap-1.5 flex-shrink-0 ${profileLoaded ? 'border-emerald-400 text-emerald-700 bg-emerald-50/40' : 'border-blue-400 text-blue-700 bg-blue-50/40'}`}
                                onClick={() => setDonorProfileModalOpen(true)}
                                title="Sign in with an OTP and store your details securely — auto-fills next time"
                              >
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                <span>{profileLoaded ? 'Stored ✓' : 'Sign in & store'}</span>
                              </Button>
                            </div>
                            <p className="text-[8px] text-red-600 mt-0.5">Mandatory.</p>
                            <p className="text-[8px] text-muted-foreground mt-0.5 italic">"Sign in & store" verifies your email via OTP — your details are saved securely and auto-fill on your next visit. Manage or delete anytime from the Compliance & Trust Centre.</p>
                          </div>
                        </div>
                        {/* §Email — moved ABOVE contact number per Task 3.
                            Email is now MANDATORY (red asterisk + red border)
                            for both Zakat and non-Zakat contribution flows. */}
                        <div>
                          <Label className="text-[10px] text-muted-foreground">Email <span className="text-red-500">*</span></Label>
                          <Input type="email" value={email} onChange={e => setEmail(e.target.value)} className="h-9 text-[11px] mt-1 border-red-400 focus:border-red-500" placeholder="your@email.com" />
                          <p className="text-[8px] text-red-600 mt-0.5">Mandatory. Used for payment acknowledgement receipt + IRBM audit.</p>
                        </div>
                        <div className="grid md:grid-cols-3 gap-3">
                          <div><Label className="text-[10px] text-muted-foreground">Country Code</Label><select value={countryCode} onChange={e => setCountryCode(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{COUNTRY_CODES.map(cc => <option key={cc} value={cc}>{cc}</option>)}</select></div>
                          <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Contact No.</Label><Input value={contactNo} onChange={e => setContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                        </div>
                        {/* §Zakat-mode address block — per spec, address fields
                            are required for both Individual and Company Zakat
                            donors. Address Line 1 + Postcode are mandatory.
                            Uses the same AddressFields component as the
                            Specific Area / Campaign tax-exemption block, with
                            the `mandatory` flag for the red asterisk/border. */}
                        {isZakatMode && (
                          <AddressFields prefix="individual" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} mandatory />
                        )}
                      </div>
                    )}

                    {/* §On Behalf Of — radio: As myself / In honour of
                        (a person, batch, event, etc.) / On behalf of an
                        organisation/body. Per the restructure spec, BOTH
                        Individual and Company donor types now have access
                        to the same set of three attribution options.
                        §Per Task 2 — the "In memory of someone" option has
                        been removed entirely. When the anonymous checkbox
                        is ticked, the ENTIRE "On Behalf Of" section is
                        hidden (no radio buttons shown at all). The previous
                        behalfMode/behalfName state is preserved so unchecking
                        anonymous restores the user's selection. */}
                    {!isZakatMode && !isAnonymous && (
                      <div className="space-y-2"><Label className="text-[10px] text-muted-foreground mb-1 block">This contribution is:</Label>
                        <div className="grid gap-2 grid-cols-3">
                          {[
                                {v:'myself',l:'As myself'},
                                {v:'honour',l:'In honour of'},
                                {v:'behalf',l:'On behalf of an organisation/body'},
                          ].map(o => <div key={o.v} onClick={() => setBehalfMode(o.v as any)} className={`border-2 rounded-lg p-2.5 cursor-pointer transition-all ${behalfMode === o.v ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`}><div className="flex items-center gap-1.5"><input type="radio" checked={behalfMode === o.v} onChange={() => setBehalfMode(o.v as any)} className="w-3 h-3 accent-emerald-600" /><span className="text-[10px] font-medium">{o.l}</span></div></div>)}
                        </div>
                        {(behalfMode === 'behalf' || behalfMode === 'honour') && <div><Label className="text-[10px] text-muted-foreground">{behalfMode === 'behalf' ? 'On behalf of — Name:' : 'In honour of — Name:'}</Label><Input value={behalfName} onChange={e => setBehalfName(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="Enter name" /></div>}
                      </div>
                    )}

                    {/* §Tax exemption checkbox — toggles the ID/TIN + address
                        fields below. Hidden in Zakat mode (Zakat contributions
                        use the tax-rebate declaration instead) AND hidden when
                        the anonymous checkbox is ticked (per Task 3, the
                        anonymous option removes the tax-exemption option). */}
                    {!isZakatMode && !isAnonymous && (
                      <div className="flex items-center gap-3 p-3 border-2 rounded-lg bg-emerald-50/30">
                        <Checkbox id="tax-exempt" checked={requestTaxReceipt} onCheckedChange={c => setRequestTaxReceipt(c === true)} />
                        <Label htmlFor="tax-exempt" className="text-[10px] cursor-pointer font-medium">I would like to receive <strong>tax exemption instructions</strong> for this donation.</Label>
                        <span className="text-[8px] text-muted-foreground ml-auto">{requestTaxReceipt ? 'Full details required' : 'Minimal details only'}</span>
                      </div>
                    )}

                    {/* §Zakat receipt self-upload REMOVED from the contribution
                        page. Per spec: "not in wf-contribution. it in
                        wf-donation-ledger." The Zakat receipt upload now
                        happens in the Post Receipt step of the Fund-Raising
                        Ledger (wf-donation-ledger.tsx) — the Executive/Manager
                        drag-drops the receipt there before posting it to the
                        donor + recording to LOR. This keeps the contribution
                        page clean (donor just pays; the receipt is handled
                        by staff in the ledger workflow). */}

                    {/* INDIVIDUAL — tax-exemption details block */}
                    {donorType === 'individual' && showFullFields && (
                      <div className="space-y-3 pt-2 border-t border-emerald-200">
                        <div className="text-[9px] text-emerald-700 font-medium">Tax exemption details (selective mandatory: NIRC <em>or</em> TIN — either/or or both):</div>
                        <div className="grid md:grid-cols-3 gap-3">
                          <div>
                            <Label className="text-[10px] text-muted-foreground">ID Type</Label>
                            <select value={idType} onChange={e => { setIdType(e.target.value as IdType); setTinValidation('idle'); }} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
                              {ID_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                          </div>
                          <div>
                            <Label className="text-[10px] text-muted-foreground">
                              ID Number
                              {individualIdMandatory && <span className="text-red-500 ml-0.5">*</span>}
                              {individualIdMandatory && <EitherOrMandatoryBadge siblingLabel="TIN" />}
                            </Label>
                            <Input
                              value={idNumber}
                              onChange={e => setIdNumber(e.target.value)}
                              className={`h-9 text-[11px] mt-1 ${individualIdMandatory ? 'border-red-400 focus:border-red-500' : ''}`}
                              placeholder={ID_TYPES.find(t => t.value === idType)?.placeholder ?? ''}
                            />
                            <p className="text-[8px] text-muted-foreground mt-0.5">
                              {ID_TYPES.find(t => t.value === idType)?.isLocal
                                ? 'Format: YYMMDD-PB-###G (all digits)'
                                : 'Format: per passport document'}
                            </p>
                          </div>
                          <div>
                            <Label className="text-[10px] text-muted-foreground">
                              TIN
                              {individualTinMandatory && <span className="text-red-500 ml-0.5">*</span>}
                              {individualTinMandatory && <EitherOrMandatoryBadge siblingLabel="ID Number" />}
                            </Label>
                            <div className="relative mt-1">
                              <Input
                                value={effectiveTin}
                                onChange={e => { setTinNumber(e.target.value); setTinValidation('idle'); }}
                                onBlur={() => handleTinValidation(effectiveTin, idType, idNumber)}
                                className={`h-9 text-[11px] ${individualTinMandatory ? 'border-red-400 focus:border-red-500' : ''} ${tinValidation === 'valid' ? 'pr-7 border-emerald-400' : ''} ${tinValidation === 'invalid' ? 'pr-7 border-red-400' : ''}`}
                                placeholder="EI + 11 digits (e.g. EI00000000010)"
                              />
                              {tinValidation === 'verifying' && <span className="absolute right-2 top-2.5 text-[9px] text-amber-600">···</span>}
                              {tinValidation === 'valid' && <span className="absolute right-2 top-2 text-emerald-600 text-[11px] font-bold">{'\u2713'}</span>}
                              {tinValidation === 'invalid' && <span className="absolute right-2 top-2 text-red-600 text-[11px] font-bold">{'\u2715'}</span>}
                            </div>
                            <p className="text-[8px] text-muted-foreground mt-0.5">Default if blank: {tinDefaultForIdType(idType)} (auto-applied)</p>
                            <p className="text-[8px] text-muted-foreground">REST: <code className="font-mono">GET /api/v1.0/taxpayer/validate/{'{tin}'}?idType=...</code></p>
                          </div>
                        </div>
                        {/* §Fine note — remaining fields are optional. */}
                        <div className="text-[9px] text-muted-foreground italic bg-muted/20 border-l-2 border-muted-foreground/30 px-2.5 py-1.5 leading-relaxed">
                          The fields below are optional. If you&apos;d like to receive relevant updates and communications from UTP in the future, feel free to provide your details where applicable.
                        </div>
                        {/* §Address fields — shown under tax exemption per spec. */}
                        <div className="grid md:grid-cols-2 gap-3">
                          <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Address Line 1</Label><Input value={addrLine1} onChange={e => setAddrLine1(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                          <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Address Line 2 (optional)</Label><Input value={addrLine2} onChange={e => setAddrLine2(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                          <div><Label className="text-[10px] text-muted-foreground">Postcode</Label><Input value={postcode} onChange={e => setPostcode(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                          <div><Label className="text-[10px] text-muted-foreground">City</Label><Input value={city} onChange={e => setCity(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                          <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">State</Label><select value={state} onChange={e => setState(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white"><option value="">Select State</option>{MS_STATES.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                        </div>
                      </div>
                    )}

                    {/* COMPANY */}
                    {donorType === 'company' && (
                      <div className="space-y-3 pt-2 border-t">
                        <div className="grid grid-cols-3 gap-2">
                          {[{v:'malaysian',l:'Malaysian Co. / NGO'},{v:'government',l:'Government / State'},{v:'non-malaysian',l:'Non-Malaysian Co.'}].map(o => <button key={o.v} onClick={() => setCompanyType(o.v as any)} className={`px-3 py-2 rounded-md text-[10px] border transition-colors ${companyType === o.v ? 'bg-emerald-600 text-white border-emerald-600' : 'hover:bg-muted/50'}`}>{o.l}</button>)}
                        </div>

                        {/* §Malaysian Co. / NGO — restructured per user spec.
                            Top: Company Name (As per SSM/ROS) + Sign In button,
                            BRN New, TIN, Primary Contact Title, Name (mand),
                            Contact No. (opt), Email (opt). All shown always.
                            Then (if tax exempt): BRN old, Sales Tax, Service
                            Tax, SIC/MISC Code, then fine note + secondary
                            fields + "create company account" opt-in. */}
                        {companyType === 'malaysian' && (
                          <div className="space-y-3">
                            {/* §Top: Company Name + SSM/ROS Sign In button */}
                            <div>
                              <Label className="text-[10px] text-muted-foreground">
                                Company Name (As per SSM/ROS) <span className="text-red-500">*</span>
                              </Label>
                              <div className="flex gap-2 mt-1">
                                <Input value={companyName} onChange={e => setCompanyName(e.target.value)} className="h-9 text-[11px] flex-1 border-red-400 focus:border-red-500" placeholder="As per SSM/ROS registration" />
                                {/* §SSM/ROS Sign In button — mirrors the Alumni
                                    inline button pattern from Individual. Clicking
                                    opens a mock SSM/ROS lookup that pre-fills
                                    company details. */}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-9 text-[10px] flex items-center gap-1.5 flex-shrink-0"
                                  onClick={() => alert('Wireframe: SSM/ROS lookup (would pre-fill BRN, registered name, and registered address).')}
                                  title="Look up SSM/ROS registration to pre-fill company details"
                                >
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                                  <span>SSM/ROS</span>
                                </Button>
                                {/* §Donor Profile Centre — compact "Sign in and store"
                                    button next to SSM/ROS. Same UX as the Individual
                                    version: opens the modal below with the full OTP
                                    flow. Footnote underneath. */}
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className={`h-9 text-[10px] flex items-center gap-1.5 flex-shrink-0 ${profileLoaded ? 'border-emerald-400 text-emerald-700 bg-emerald-50/40' : 'border-blue-400 text-blue-700 bg-blue-50/40'}`}
                                  onClick={() => setDonorProfileModalOpen(true)}
                                  title="Sign in with an OTP and store your company details securely — auto-fills next time"
                                >
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                  <span>{profileLoaded ? 'Stored ✓' : 'Sign in & store'}</span>
                                </Button>
                              </div>
                              <p className="text-[8px] text-red-600 mt-0.5">Mandatory.</p>
                              <p className="text-[8px] text-muted-foreground mt-0.5 italic">"Sign in & store" verifies your company email via OTP — your details are saved securely and auto-fill on your next visit. Manage or delete anytime from the Compliance & Trust Centre.</p>
                            </div>
                            {/* §BRN New + TIN — always shown (top section) */}
                            <div className="grid md:grid-cols-2 gap-3">
                              <div>
                                <Label className="text-[10px] text-muted-foreground">BRN New (12)</Label>
                                <Input value={brnNew} onChange={e => setBrnNew(e.target.value)} className="h-9 text-[11px] mt-1" />
                              </div>
                              <div>
                                <Label className="text-[10px] text-muted-foreground">TIN (C 11)</Label>
                                <div className="relative mt-1">
                                  <Input
                                    value={companyTIN || TIN_DEFAULT_CO}
                                    onChange={e => { setCompanyTIN(e.target.value); setTinValidation('idle'); }}
                                    onBlur={() => handleTinValidation(companyTIN || TIN_DEFAULT_CO, 'company', brnNew)}
                                    className={`h-9 text-[11px] ${tinValidation === 'valid' ? 'pr-7 border-emerald-400' : ''} ${tinValidation === 'invalid' ? 'pr-7 border-red-400' : ''}`}
                                  />
                                  {tinValidation === 'verifying' && <span className="absolute right-2 top-2.5 text-[9px] text-amber-600">···</span>}
                                  {tinValidation === 'valid' && <span className="absolute right-2 top-2 text-emerald-600 text-[11px] font-bold">{'\u2713'}</span>}
                                  {tinValidation === 'invalid' && <span className="absolute right-2 top-2 text-red-600 text-[11px] font-bold">{'\u2715'}</span>}
                                </div>
                                <p className="text-[8px] text-muted-foreground mt-0.5">Default if blank: {TIN_DEFAULT_CO}</p>
                              </div>
                            </div>
                            {/* §Primary Contact — Title + Name (mand) + Contact (opt) + Email (opt) */}
                            <div className="grid md:grid-cols-3 gap-3">
                              <div>
                                <Label className="text-[10px] text-muted-foreground">Primary Contact Title</Label>
                                <select value={primaryContactTitle} onChange={e => setPrimaryContactTitle(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
                                  <option value="">Select</option>
                                  {TITLES.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                              </div>
                              <div className="md:col-span-2">
                                <Label className="text-[10px] text-muted-foreground">
                                  Primary Contact Name <span className="text-red-500">*</span>
                                </Label>
                                <Input value={primaryContactName} onChange={e => setPrimaryContactName(e.target.value)} className="h-9 text-[11px] mt-1 border-red-400 focus:border-red-500" />
                                <p className="text-[8px] text-red-600 mt-0.5">Mandatory.</p>
                              </div>
                            </div>
                            {/* §Email — moved ABOVE contact number per Task 3.
                                For Malaysian Co., email is MANDATORY (red
                                asterisk + red border). */}
                            <div>
                              <Label className="text-[10px] text-muted-foreground">Email (multi, separated by ;) <span className="text-red-500">*</span></Label>
                              <Input type="email" value={companyEmail} onChange={e => setCompanyEmail(e.target.value)} className="h-9 text-[11px] mt-1 border-red-400 focus:border-red-500" placeholder="email1@co.com; email2@co.com" />
                              <p className="text-[8px] text-red-600 mt-0.5">Mandatory. Used for payment acknowledgement receipt + IRBM audit.</p>
                            </div>
                            <div className="grid md:grid-cols-3 gap-3">
                              <div><Label className="text-[10px] text-muted-foreground">Country Code</Label><select value={countryCode} onChange={e => setCountryCode(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{COUNTRY_CODES.map(cc => <option key={cc} value={cc}>{cc}</option>)}</select></div>
                              <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Contact No. (optional)</Label><Input value={primaryContactNo} onChange={e => setPrimaryContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                            </div>

                            {/* §Zakat-mode address block — per spec, address
                                fields required for both Individual and Company
                                Zakat donors. Address Line 1 + Postcode mandatory. */}
                            {isZakatMode && (
                              <AddressFields prefix="company" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} mandatory />
                            )}

                            {/* §Tax exemption block — BRN old, Sales Tax, Service Tax, SIC/MISC.
                                Then fine note + secondary fields + create account opt-in. */}
                            {showFullFields && (
                              <div className="space-y-3 pt-2 border-t border-emerald-200">
                                <div className="text-[9px] text-emerald-700 font-medium">Tax exemption details:</div>
                                <div className="grid md:grid-cols-4 gap-3">
                                  <div><Label className="text-[10px] text-muted-foreground">BRN Old (opt.)</Label><Input value={brnOld} onChange={e => setBrnOld(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                  <div><Label className="text-[10px] text-muted-foreground">Sales Tax</Label><Input value={salesTax} onChange={e => setSalesTax(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                  <div><Label className="text-[10px] text-muted-foreground">Service Tax</Label><Input value={serviceTax} onChange={e => setServiceTax(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                  <div><Label className="text-[10px] text-muted-foreground">SIC/MISC Code (5)</Label><Input value={sicCode} onChange={e => setSicCode(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                </div>

                                {/* §Fine note — remaining fields are optional. */}
                                <div className="text-[9px] text-muted-foreground italic bg-muted/20 border-l-2 border-muted-foreground/30 px-2.5 py-1.5 leading-relaxed">
                                  The fields below are optional. If you&apos;d like to receive relevant updates and communications from UTP in the future, feel free to provide your details where applicable.
                                </div>

                                {/* §Secondary contact fields — optional. */}
                                <AddressFields prefix="company" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} />
                                <Separator />
                                <div className="grid md:grid-cols-3 gap-3">
                                  <div><Label className="text-[10px] text-muted-foreground">Secondary Contact Name</Label><Input value={secondaryContactName} onChange={e => setSecondaryContactName(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                  <div><Label className="text-[10px] text-muted-foreground">Secondary Contact No.</Label><Input value={secondaryContactNo} onChange={e => setSecondaryContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                  <div><Label className="text-[10px] text-muted-foreground">Secondary Email (multi, separated by ;)</Label><Input type="email" value={companyEmail} onChange={e => setCompanyEmail(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="email1@co.com; email2@co.com" /></div>
                                </div>

                                {/* §Create company account opt-in + helper note. */}
                                <div className="p-3 border rounded-lg bg-muted/10 space-y-1.5">
                                  <div className="flex items-center gap-3">
                                    <Checkbox id="create-co-account" checked={createCompanyAccount} onCheckedChange={c => setCreateCompanyAccount(c === true)} />
                                    <Label htmlFor="create-co-account" className="text-[10px] cursor-pointer leading-relaxed">
                                      I would like to create a company account to securely save relevant details and make future contribution forms quicker and easier to complete.
                                    </Label>
                                  </div>
                                  <p className="text-[9px] text-muted-foreground italic pl-7">You can continue your contribution without creating an account.</p>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {companyType === 'government' && (
                          <div className="space-y-3">
                            {/* Same as Malaysian Co. — TIN OR BRN either/or mandatory. Default TIN if blank = EI00000000020. */}
                            <div className="p-2 bg-muted/30 rounded text-[9px] text-muted-foreground"><strong>TIN Default if blank:</strong> {TIN_DEFAULT_CO} (auto-applied)</div>
                            <div>
                              <Label className="text-[10px] text-muted-foreground">
                                Name / Ministry / Dept / Agency
                                {govNameMandatory && !govName && <span className="text-red-500 ml-0.5">*</span>}
                              </Label>
                              <Input value={govName} onChange={e => setGovName(e.target.value)} className={`h-9 text-[11px] mt-1 ${govNameMandatory && !govName ? 'border-red-400 focus:border-red-500' : ''}`} />
                              {govNameMandatory && !govName && <p className="text-[8px] text-red-600 mt-0.5">Mandatory because &quot;Sign me up for news and updates&quot; is ticked.</p>}
                            </div>
                            <div className="grid md:grid-cols-2 gap-3">
                              <div>
                                <Label className="text-[10px] text-muted-foreground">
                                  Registered Number (BRN New)
                                  {showFullFields && govBrnMandatory && <span className="text-red-500 ml-0.5">*</span>}
                                  {showFullFields && govBrnMandatory && <EitherOrMandatoryBadge siblingLabel="TIN" />}
                                </Label>
                                <Input value={brnNew} onChange={e => setBrnNew(e.target.value)} className={`h-9 text-[11px] mt-1 ${showFullFields && govBrnMandatory ? 'border-red-400 focus:border-red-500' : ''}`} />
                              </div>
                              <div>
                                <Label className="text-[10px] text-muted-foreground">
                                  Email (multi, separated by ;) <span className="text-red-500">*</span>
                                  {govEmailMandatory && !govEmail && <span className="text-red-500 ml-0.5">*</span>}
                                </Label>
                                <Input type="email" value={govEmail} onChange={e => setGovEmail(e.target.value)} className="h-9 text-[11px] mt-1 border-red-400 focus:border-red-500" placeholder="email1@gov.my; email2@gov.my" />
                                <p className="text-[8px] text-red-600 mt-0.5">Mandatory. Used for payment acknowledgement receipt + IRBM audit.</p>
                              </div>
                            </div>
                            {/* Contact Person Name — optional unless newsletter ticked */}
                            <div>
                              <Label className="text-[10px] text-muted-foreground">
                                Contact Person Name
                                {govContactMandatory && <span className="text-red-500 ml-0.5">*</span>}
                              </Label>
                              <Input value={primaryContactName} onChange={e => setPrimaryContactName(e.target.value)} className={`h-9 text-[11px] mt-1 ${govContactMandatory ? 'border-red-400 focus:border-red-500' : ''}`} />
                              {govContactMandatory && <p className="text-[8px] text-red-600 mt-0.5">Mandatory because &quot;Sign me up for news and updates&quot; is ticked.</p>}
                            </div>
                            {/* §Zakat-mode Contact No. + address block — for
                                Government / State Zakat donors. In Zakat mode
                                the tax-exemption block below is hidden, so the
                                Contact No. + address fields would otherwise be
                                missing. Add them here so the Zakat donor
                                always provides address (Line 1 + Postcode
                                mandatory per spec). */}
                            {isZakatMode && (
                              <div className="space-y-3">
                                <div className="grid md:grid-cols-3 gap-3">
                                  <div><Label className="text-[10px] text-muted-foreground">Country Code</Label><select value={countryCode} onChange={e => setCountryCode(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{COUNTRY_CODES.map(cc => <option key={cc} value={cc}>{cc}</option>)}</select></div>
                                  <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Contact No.</Label><Input value={govContactNo} onChange={e => setGovContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                </div>
                                <AddressFields prefix="government" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} mandatory />
                              </div>
                            )}
                            {showFullFields && (
                              <div className="space-y-3 pt-2 border-t border-emerald-200">
                                <div className="text-[9px] text-emerald-700 font-medium">Tax exemption details (selective mandatory: TIN <em>or</em> BRN New — either/or):</div>
                                <div className="grid md:grid-cols-2 gap-3">
                                  <div>
                                    <Label className="text-[10px] text-muted-foreground">
                                      TIN (C 11)
                                      {govTinMandatory && <span className="text-red-500 ml-0.5">*</span>}
                                      {govTinMandatory && <EitherOrMandatoryBadge siblingLabel="BRN New" />}
                                    </Label>
                                    <div className="relative mt-1">
                                      <Input
                                        value={companyTIN || TIN_DEFAULT_CO}
                                        onChange={e => { setCompanyTIN(e.target.value); setTinValidation('idle'); }}
                                        onBlur={() => handleTinValidation(companyTIN || TIN_DEFAULT_CO, 'government', brnNew)}
                                        className={`h-9 text-[11px] ${govTinMandatory ? 'border-red-400 focus:border-red-500' : ''} ${tinValidation === 'valid' ? 'pr-7 border-emerald-400' : ''} ${tinValidation === 'invalid' ? 'pr-7 border-red-400' : ''}`}
                                      />
                                      {tinValidation === 'verifying' && <span className="absolute right-2 top-2.5 text-[9px] text-amber-600">···</span>}
                                      {tinValidation === 'valid' && <span className="absolute right-2 top-2 text-emerald-600 text-[11px] font-bold">{'\u2713'}</span>}
                                      {tinValidation === 'invalid' && <span className="absolute right-2 top-2 text-red-600 text-[11px] font-bold">{'\u2715'}</span>}
                                    </div>
                                    <p className="text-[8px] text-muted-foreground mt-0.5">Default if blank: {TIN_DEFAULT_CO}</p>
                                  </div>
                                  <div><Label className="text-[10px] text-muted-foreground">Contact Number</Label><Input value={govContactNo} onChange={e => setGovContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                </div>
                                {/* §Fine note — remaining fields are optional. */}
                                <div className="text-[9px] text-muted-foreground italic bg-muted/20 border-l-2 border-muted-foreground/30 px-2.5 py-1.5 leading-relaxed">
                                  The fields below are optional. If you&apos;d like to receive relevant updates and communications from UTP in the future, feel free to provide your details where applicable.
                                </div>
                                <AddressFields prefix="government" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} />
                              </div>
                            )}
                          </div>
                        )}

                        {companyType === 'non-malaysian' && (
                          <div className="space-y-3">
                            {/* TIN pre-filled with EI00000000040 and DISABLED for edit. */}
                            <div className="p-2 bg-muted/30 rounded text-[9px] text-muted-foreground flex items-center gap-2"><strong>TIN (locked):</strong> <code className="font-mono text-emerald-700">{TIN_DEFAULT_NONMY}</code> <span className="text-[8px]">(pre-filled, cannot be edited — for non-Malaysian companies)</span></div>
                            <div className="grid md:grid-cols-2 gap-3">
                              <div>
                                <Label className="text-[10px] text-muted-foreground">
                                  Company Name
                                  {intlNameMandatory && !intlCompanyName && <span className="text-red-500 ml-0.5">*</span>}
                                </Label>
                                <Input value={intlCompanyName} onChange={e => setIntlCompanyName(e.target.value)} className={`h-9 text-[11px] mt-1 ${intlNameMandatory && !intlCompanyName ? 'border-red-400 focus:border-red-500' : ''}`} />
                                {intlNameMandatory && !intlCompanyName && <p className="text-[8px] text-red-600 mt-0.5">Mandatory because &quot;Sign me up for news and updates&quot; is ticked.</p>}
                              </div>
                              <div><Label className="text-[10px] text-muted-foreground">Registration / ID No.</Label><Input value={intlRegNo} onChange={e => setIntlRegNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-3">
                              <div>
                                <Label className="text-[10px] text-muted-foreground">
                                  Primary Contact Name
                                  {intlContactMandatory && <span className="text-red-500 ml-0.5">*</span>}
                                </Label>
                                <Input value={intlContactName} onChange={e => setIntlContactName(e.target.value)} className={`h-9 text-[11px] mt-1 ${intlContactMandatory ? 'border-red-400 focus:border-red-500' : ''}`} />
                                {intlContactMandatory && <p className="text-[8px] text-red-600 mt-0.5">Mandatory because &quot;Sign me up for news and updates&quot; is ticked.</p>}
                              </div>
                              <div>
                                <Label className="text-[10px] text-muted-foreground">
                                  Email (multi, separated by ;) <span className="text-red-500">*</span>
                                </Label>
                                <Input type="email" value={intlEmail} onChange={e => setIntlEmail(e.target.value)} className="h-9 text-[11px] mt-1 border-red-400 focus:border-red-500" placeholder="email1@co.com; email2@co.com" />
                                <p className="text-[8px] text-red-600 mt-0.5">Mandatory. Used for payment acknowledgement receipt + IRBM audit.</p>
                              </div>
                            </div>
                            {/* §Zakat-mode Contact No. + address block — for
                                Non-Malaysian Company Zakat donors. In Zakat
                                mode the tax-exemption block below is hidden,
                                so the Contact No. + address fields would
                                otherwise be missing. Add them here so the
                                Zakat donor always provides address (Line 1 +
                                Postcode mandatory per spec). */}
                            {isZakatMode && (
                              <div className="space-y-3">
                                <div className="grid md:grid-cols-3 gap-3">
                                  <div><Label className="text-[10px] text-muted-foreground">Country Code</Label><select value={intlCountryCode} onChange={e => setIntlCountryCode(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{COUNTRY_CODES.map(cc => <option key={cc} value={cc}>{cc}</option>)}</select></div>
                                  <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Contact No.</Label><Input value={intlContactNo} onChange={e => setIntlContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                </div>
                                <AddressFields prefix="intl" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} mandatory />
                              </div>
                            )}
                            {showFullFields && (
                              <div className="space-y-3 pt-2 border-t border-emerald-200">
                                <div className="text-[9px] text-emerald-700 font-medium">Tax exemption details:</div>
                                <div>
                                  <Label className="text-[10px] text-muted-foreground">TIN (locked)</Label>
                                  <Input value={TIN_DEFAULT_NONMY} disabled className="h-9 text-[11px] mt-1 bg-muted/50 cursor-not-allowed text-muted-foreground" />
                                  <p className="text-[8px] text-muted-foreground mt-0.5">Pre-filled default for non-Malaysian companies — edit disabled.</p>
                                </div>
                                {/* §Fine note — remaining fields are optional. */}
                                <div className="text-[9px] text-muted-foreground italic bg-muted/20 border-l-2 border-muted-foreground/30 px-2.5 py-1.5 leading-relaxed">
                                  The fields below are optional. If you&apos;d like to receive relevant updates and communications from UTP in the future, feel free to provide your details where applicable.
                                </div>
                                <AddressFields prefix="intl" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} />
                                <div className="grid md:grid-cols-3 gap-3">
                                  <div><Label className="text-[10px] text-muted-foreground">Country Code</Label><select value={intlCountryCode} onChange={e => setIntlCountryCode(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{COUNTRY_CODES.map(cc => <option key={cc} value={cc}>{cc}</option>)}</select></div>
                                  <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Contact No.</Label><Input value={intlContactNo} onChange={e => setIntlContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* §PAYMENT METHOD — Task 2 + Task 3 restructure.
                        - Non-Zakat: Mastercard/Visa, QR Payment Slip, FPX,
                          Touch 'n Go, Standing Instructions (Setel REMOVED
                          entirely per Task 2).
                        - Zakat (Task 3): ONLY FPX + QR Payment Slip remain.
                          Mastercard/Visa, Touch 'n Go, Standing Instructions
                          are all REMOVED for Zakat (in addition to Setel
                          which is gone entirely).
                        Default payment method for Zakat mode = FPX. */}
                    <Separator />
                    <div><Label className="text-sm font-semibold mb-2 block">Payment Method</Label>
                      <div className={`grid gap-3 ${isZakatMode ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-3'}`}>
                        {/* §Mastercard / Visa — non-Zakat mode only. Removed
                            entirely for Zakat per Task 3. */}
                        {!isZakatMode && (
                          <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'mastercard' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('mastercard')}>
                            <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'mastercard'} onChange={() => setPaymentMethod('mastercard')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">Mastercard / Visa</div><div className="text-[9px] text-muted-foreground">Card payment</div></div></div>
                          </div>
                        )}
                        <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'fpx' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('fpx')}>
                          <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'fpx'} onChange={() => setPaymentMethod('fpx')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">FPX</div><div className="text-[9px] text-muted-foreground">Online Banking</div></div></div>
                        </div>
                        <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'qr' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('qr')}>
                          <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'qr'} onChange={() => setPaymentMethod('qr')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">QR Payment Slip</div><div className="text-[9px] text-muted-foreground">Scan with bank app</div></div></div>
                        </div>
                        {/* §Touch 'n Go — non-Zakat mode only per Task 3. */}
                        {!isZakatMode && (
                          <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'tng' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('tng')}>
                            <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'tng'} onChange={() => setPaymentMethod('tng')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">Touch &apos;n Go</div><div className="text-[9px] text-muted-foreground">TNG e-wallet</div></div></div>
                          </div>
                        )}
                        {/* §Setel — REMOVED entirely per Task 2 (was shown in
                            both modes; now gone from the donor-facing flow).
                            Kept in the paymentMethod state type for backwards
                            compatibility but the option is no longer
                            selectable. */}
                        {/* §Standing Instructions — non-Zakat mode only per
                            Task 3. */}
                        {!isZakatMode && (
                          <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'standing-instructions' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('standing-instructions')}>
                            <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'standing-instructions'} onChange={() => setPaymentMethod('standing-instructions')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">Standing Instructions</div><div className="text-[9px] text-muted-foreground">Arrange via email — contacted in 3-5 days</div></div></div>
                          </div>
                        )}
                      </div>
                      {/* §If Zakat mode is on and the user somehow had a
                          Zakat-incompatible payment selected (e.g. they
                          toggled modes), reset to FPX. Per Task 3, only
                          FPX + QR Payment Slip are valid for Zakat. */}
                      {isZakatMode && paymentMethod !== 'fpx' && paymentMethod !== 'qr' && (
                        <p className="text-[9px] text-amber-700 mt-2 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                          The selected payment method is not available for Zakat contributions. Please select <strong>FPX</strong> or <strong>QR Payment Slip</strong> above (the only Zakat-eligible payment methods).
                        </p>
                      )}

                      {/* §Touch 'n Go — radio-only selection, no card
                          details box. Payment is taken at the gateway. Setel
                          was removed entirely (Task 2); the Setel redirect
                          block below is kept only as a defensive fallback
                          for legacy state. */}
                      {paymentMethod === 'tng' && !isZakatMode && (
                        <div className="mt-3 p-3 border rounded-lg bg-emerald-50/20 text-[10px] text-muted-foreground leading-relaxed">
                          You will be redirected to the Touch &apos;n Go app to complete the payment securely.
                        </div>
                      )}
                      {paymentMethod === 'setel' && !isZakatMode && (
                        <div className="mt-3 p-3 border rounded-lg bg-amber-50/30 text-[10px] text-amber-800 leading-relaxed">
                          Setel is no longer available as a payment method. Please select another option above.
                        </div>
                      )}

                      {/* §QR Payment Slip — bank selection via modal popup.
                          Per user spec, the modal-style picker is preferred
                          over the native dropdown because it's easier to use
                          on mobile devices. */}
                      {paymentMethod === 'qr' && (
                        <div className="mt-3 p-4 border rounded-lg space-y-2">
                          <p className="text-[10px] text-muted-foreground">You will get an electronic QR payment slip that you can scan with your bank&apos;s mobile app to finish the payment.</p>
                          <div><Label className="text-[10px] text-muted-foreground">Select your bank:</Label>
                            <button onClick={() => setShowQrModal(true)} className="w-full h-9 text-[11px] border rounded-md px-3 bg-white text-left hover:bg-muted/50 mt-1 flex items-center gap-2">
                              <div className="w-7 h-7 bg-muted rounded-md flex items-center justify-center text-[8px] font-bold flex-shrink-0">{qrBank ? qrBank.slice(0, 2).toUpperCase() : 'BANK'}</div>
                              <span className={qrBank ? 'font-medium text-foreground' : 'text-muted-foreground'}>{qrBank || 'Select a bank...'}</span>
                              {qrBank && <span className="ml-auto text-emerald-600">{'\u2713'}</span>}
                            </button>
                          </div>
                          {isAnonymous && <p className="text-[9px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">For anonymous contributions, a QR payment slip will be shown directly in the payment gateway.</p>}
                        </div>
                      )}

                      {/* §FPX — bank selection via modal popup (same UX
                          as QR). Modal picker is preferred for mobile UX. */}
                      {paymentMethod === 'fpx' && (
                        <div className="mt-3 p-4 border rounded-lg space-y-2">
                          <p className="text-[10px] text-muted-foreground">Select your bank to complete the online-banking payment securely.</p>
                          <div><Label className="text-[10px] text-muted-foreground">Select your bank:</Label>
                            <button onClick={() => setShowFpxModal(true)} className="w-full h-9 text-[11px] border rounded-md px-3 bg-white text-left hover:bg-muted/50 mt-1 flex items-center gap-2">
                              <div className="w-7 h-7 bg-muted rounded-md flex items-center justify-center text-[8px] font-bold flex-shrink-0">{fpxBank ? fpxBank.slice(0, 2).toUpperCase() : 'BANK'}</div>
                              <span className={fpxBank ? 'font-medium text-foreground' : 'text-muted-foreground'}>{fpxBank || 'Select a bank...'}</span>
                              {fpxBank && <span className="ml-auto text-emerald-600">{'\u2713'}</span>}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* §Standing Instructions — note that payment goes to
                          email with details + 3-5 business day contact. */}
                      {paymentMethod === 'standing-instructions' && (
                        <div className="mt-3 p-3 border rounded-lg bg-blue-50/30 border-blue-200 text-[10px] text-blue-900 leading-relaxed space-y-1">
                          <p><strong>Standing Instructions.</strong> Your payment request will be sent to our Fundraising Team via email with all the contribution details. You will be contacted in 3-5 business days to arrange the standing-instructions setup.</p>
                        </div>
                      )}
                    </div>

                    {/* §T&C checkbox — in Zakat mode, replaced with the
                        Zakat tax-rebate email note + declaration per user spec.
                        Otherwise the standard Direct Debit T&C is shown. */}
                    {isZakatMode ? (
                      <div className="p-3 border-2 border-amber-300 bg-amber-50/40 rounded-lg space-y-3">
                        {/* Tax-rebate email note */}
                        <p className="text-[10px] text-amber-900 leading-relaxed">
                          <span className="text-red-500">*</span> Kindly email your Full Name, receipt no and Proof of Payment to <a href="mailto:zakat@utp.edu.my" className="text-blue-600 underline font-mono">zakat@utp.edu.my</a> for tax rebate purposes.
                        </p>
                        {/* Zakat declaration — checkbox acknowledging intent */}
                        <div className="flex items-start gap-3">
                          <Checkbox id="zakat-declaration" checked={agreedToTC} onCheckedChange={c => setAgreedToTC(c === true)} className="mt-0.5" />
                          <Label htmlFor="zakat-declaration" className="text-[10px] leading-relaxed cursor-pointer italic">
                            &quot;I intend to pay the obligatory Zakat on my wealth for the sake of Allah the Almighty.&quot;
                          </Label>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 p-3 border rounded-lg bg-amber-50/30">
                        <Checkbox id="agree-tc" checked={agreedToTC} onCheckedChange={c => setAgreedToTC(c === true)} className="mt-0.5" />
                        <div className="flex-1">
                          <Label htmlFor="agree-tc" className="text-[10px] leading-relaxed cursor-pointer">I fully understand and agree to the Terms &amp; Conditions of Direct Debit services and I acknowledge upon successful completion, RM1.00 shall be debited from my selected account for the purpose of this application and the amount shall be refunded by Yayasan UTP.</Label>
                          <button onClick={() => setShowTCModal(true)} className="text-[9px] text-blue-600 underline mt-1 block">Read Full Terms &amp; Conditions →</button>
                        </div>
                      </div>
                    )}

                    {/* §News + Updates — hidden in Zakat mode (Zakat uses
                        the tax-rebate email channel instead). */}
                    {!isZakatMode && (
                      <div className="flex items-center gap-3 p-3 border rounded-lg">
                        <Checkbox id="newsletter-green" checked={newsletter} onCheckedChange={c => setNewsletter(c === true)} />
                        <Label htmlFor="newsletter-green" className="text-[10px] cursor-pointer">Sign me up for news and updates.</Label>
                      </div>
                    )}

                    {/* §Dynamic CTA — Zakat mode CTA text differs. */}
                    <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-12 text-sm font-semibold" disabled={!agreedToTC} onClick={() => setShowGateway(true)}>
                      {isZakatMode ? `Proceed to Pay Zakat — ${fmtMYR(amount)}` : ctaText()}
                    </Button>
                    {!agreedToTC && <p className="text-[9px] text-muted-foreground text-center">{isZakatMode ? 'Please acknowledge the Zakat declaration to proceed.' : 'Please agree to the Terms &amp; Conditions to proceed.'}</p>}
                  </CardContent>
                </Card>
              </div>

              {/* RIGHT — Donation Summary (sync only) */}
              <div className="lg:col-span-1">
                <Card className="border-2 border-muted-foreground/20 lg:sticky lg:top-4">
                  <CardContent className="p-4 space-y-3">
                    <h4 className="text-xs font-semibold text-foreground">{isZakatMode ? 'Zakat Contribution Summary' : 'Contribution Summary'}</h4><Separator />
                    <div className="space-y-2 text-[11px]">
                      <div className="flex justify-between"><span className="text-muted-foreground">Donor</span><span className="font-medium text-right">{donorDisplayName}</span></div>
                      {(behalfMode === 'behalf' || behalfMode === 'honour') && behalfName && !isAnonymous && <div className="flex justify-between"><span className="text-muted-foreground">{behalfMode === 'behalf' ? 'On behalf of' : 'In honour of'}</span><span className="font-medium">{behalfName}</span></div>}
                      <div className="flex justify-between"><span className="text-muted-foreground">Purpose</span><span className="font-medium text-right">{getSupportLabelDetailed()}</span></div>
                      {/* §Amount — always shows the monthly amount when in Zakat
                          continuous-monthly mode (per user spec "the amount to
                          be shown is not the full amount on the right side
                          even if its set to continuously monthly it should
                          just show monthly contribution amount"). For non-
                          Zakat monthly/quarterly/yearly, the total is still
                          shown. */}
                      <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-medium">{isZakatMode && isRecurring ? fmtMYR(amount) + ' / month' : fmtMYR(amount)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Frequency</span><span className="font-medium">{freqLabel}</span></div>
                      {/* §Duration + Total — hidden in Zakat mode (per user
                          spec, only the monthly contribution amount should
                          be shown, not the multiplied total). */}
                      {!isZakatMode && isRecurring && <div className="flex justify-between"><span className="text-muted-foreground">Duration</span><span className="font-medium">{recurringCount} {frequency === 'monthly' ? 'months' : frequency === 'quarterly' ? 'quarters' : 'years'}</span></div>}
                      {!isZakatMode && isRecurring && <div className="flex justify-between"><span className="text-muted-foreground">Total</span><span className="font-medium text-emerald-600">{fmtMYR(recurringTotal)}</span></div>}
                      <div className="flex justify-between"><span className="text-muted-foreground">Payment</span><span className="font-medium">{paymentMethod === 'mastercard' ? 'Mastercard/Visa' : paymentMethod === 'qr' ? 'QR Payment' : paymentMethod === 'fpx' ? 'FPX' : paymentMethod === 'setel' ? 'Setel (removed)' : paymentMethod === 'tng' ? 'Touch \'n Go' : 'Standing Instructions'}</span></div>
                    </div>
                    <Separator />
                    {/* Sync-only checkboxes */}
                    <div className="space-y-1 text-[9px] text-muted-foreground">
                      <div className="flex items-center gap-1.5">{requestTaxReceipt ? <span className="text-emerald-600">{'\u2713'}</span> : <span className="text-muted-foreground/30">{'\u2715'}</span>}<span>Tax exemption {requestTaxReceipt ? 'requested' : 'not requested'}</span></div>
                      <div className="flex items-center gap-1.5">{newsletter ? <span className="text-emerald-600">{'\u2713'}</span> : <span className="text-muted-foreground/30">{'\u2715'}</span>}<span>News &amp; updates {newsletter ? 'subscribed' : 'not subscribed'}</span></div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* ============ BLUE GATEWAY (redirect/QR only, no details) ============ */}
          {showGateway && !showLoading && paymentResult === null && (
            <Card className="border-2 border-blue-300">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between mb-2"><span className="text-[10px] text-muted-foreground">Timeout:</span><span className={`text-[10px] font-mono font-semibold ${gatewayTimer < 60 ? 'text-red-600' : 'text-blue-600'}`}>{fmtTimer(gatewayTimer)}</span></div>
                <CardTitle className="text-sm flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                  Payment Gateway {paymentMethod === 'mastercard' ? 'Mastercard' : paymentMethod === 'qr' ? 'QR Payment' : paymentMethod === 'fpx' ? `FPX — ${fpxBank || 'Select Bank'}` : paymentMethod === 'setel' ? 'Setel (removed)' : paymentMethod === 'tng' ? 'Touch \'n Go' : 'Standing Instructions'}
                </CardTitle>
                <div className="flex items-center justify-between"><span className="text-[10px] text-muted-foreground">Payment Session: <code className="font-mono font-semibold">{paymentSessionId}</code></span><span className="text-lg font-bold text-blue-600">{fmtMYR(amount)}</span></div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* QR Payment — show QR code in blue */}
                {paymentMethod === 'qr' && (
                  <div className="text-center py-4 space-y-3">
                    <div className="w-48 h-48 bg-muted rounded-lg mx-auto flex items-center justify-center border-2">
                      <svg className="w-32 h-32 text-muted-foreground/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><path d="M14 14h7v7M14 18h3M18 14v3" /></svg>
                    </div>
                    <p className="text-[10px] text-muted-foreground">Scan this QR code with your bank&apos;s mobile app to complete the payment.{qrBank && ` (${qrBank})`}</p>
                    {isAnonymous && <p className="text-[9px] text-emerald-700">Anonymous QR — no further details required.</p>}
                  </div>
                )}

                {/* §Mastercard — redirect to card issuer OTP. (Card details
                    box removed per user spec — payment is taken at the gateway.)
                    Hidden in Zakat mode (Task 4 removed Mastercard/Visa entirely
                    for Zakat). */}
                {!isZakatMode && paymentMethod === 'mastercard' && (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-[11px] text-muted-foreground">You will be redirected to your card issuer to verify this transaction via OTP.</p>
                  </div>
                )}

                {/* §Setel — REMOVED entirely per Task 2 (defensive fallback
                    only for legacy state). Touch 'n Go, Standing Instructions
                    also hidden in Zakat mode per Task 3. */}
                {paymentMethod === 'setel' && !isZakatMode && (
                  <div className="text-center py-4 space-y-3">
                    <div className="p-3 bg-amber-50/30 border border-amber-200 rounded-lg text-[10px] text-amber-900 leading-relaxed">
                      <strong>Setel is no longer available as a payment method.</strong> Please go back and select another option.
                    </div>
                  </div>
                )}

                {/* §Touch 'n Go — redirect to TNG app. Hidden in Zakat
                    mode per Task 3 (Touch 'n Go not available for Zakat). */}
                {paymentMethod === 'tng' && !isZakatMode && (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-[11px] text-muted-foreground">You will be redirected to the <strong>Touch &apos;n Go</strong> e-wallet to complete the payment securely.</p>
                  </div>
                )}

                {/* §Standing Instructions — payment goes to email + 3-5 day
                    contact note (per user spec). Hidden in Zakat mode per
                    Task 3 (Standing Instructions not available for Zakat). */}
                {paymentMethod === 'standing-instructions' && !isZakatMode && (
                  <div className="text-center py-4 space-y-3">
                    <div className="p-3 bg-blue-50/30 border border-blue-200 rounded-lg text-[10px] text-blue-900 leading-relaxed space-y-2 text-left">
                      <p><strong>Standing Instructions request received.</strong></p>
                      <p>Your payment request has been sent to <code className="font-mono">giving@utp.edu.my</code> with the following contribution details:</p>
                      <ul className="list-disc pl-5 space-y-0.5 text-[9px]">
                        <li>Donor: <strong>{donorDisplayName}</strong></li>
                        <li>Purpose: <strong>{getSupportLabel()}</strong></li>
                        <li>Amount: <strong>{fmtMYR(amount)}</strong></li>
                        {isRecurring && <li>Recurring: {freqLabel} × {recurringCount}</li>}
                      </ul>
                      <p className="text-[9px] text-muted-foreground italic">You will be contacted in 3-5 business days to arrange the standing-instructions setup.</p>
                    </div>
                  </div>
                )}

                {/* FPX — redirect to bank */}
                {paymentMethod === 'fpx' && (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-[11px] text-muted-foreground">You will be redirected to <strong>{fpxBank || 'your bank'}</strong>&apos;s online banking page to complete the payment securely.</p>
                    {fpxBank && <div className="flex items-center justify-center gap-2 p-2 bg-white border rounded-md w-fit mx-auto"><div className="w-8 h-8 bg-muted rounded-md flex items-center justify-center text-[8px] font-bold">{fpxBank.slice(0, 2).toUpperCase()}</div><span className="text-[10px] font-medium">{fpxBank}</span></div>}
                  </div>
                )}

                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 text-sm font-semibold" onClick={processPayment}>Proceed with Contribution — {fmtMYR(amount)}{isRecurring ? ` / ${frequency === 'monthly' ? 'month' : frequency === 'quarterly' ? 'quarter' : 'year'}` : ''}</Button>
                <Button variant="outline" className="w-full h-9 text-[10px]" onClick={resetPayment}>{'\u2190'} Back to Contribution Form</Button>
              </CardContent>
            </Card>
          )}

          {/* LOADING */}
          {showLoading && (
            <Card className="border-2 border-emerald-300"><CardContent className="p-12 text-center"><div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-600 rounded-full mx-auto mb-4 animate-spin" /><h3 className="text-lg font-bold">Processing your contribution…</h3><p className="text-sm text-muted-foreground mt-2">Please wait while we securely process your payment.</p><p className="text-[9px] text-muted-foreground mt-3">Do not close this window or press back.</p></CardContent></Card>
          )}

          {/* SUCCESS */}
          {paymentResult === 'success' && (
            <div className="max-w-lg mx-auto space-y-4">
              <Card className="border-emerald-200 bg-emerald-50/30"><CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-emerald-100 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl">{'\u2713'}</div>
                <h3 className="text-lg font-bold">{isZakatMode ? 'Thank you for your Zakat contribution.' : 'Thank you for your contribution.'}</h3>
                <p className="text-sm text-muted-foreground mt-2">{isRecurring ? <>Your contribution of <strong>{fmtMYR(amount)} per {frequency === 'monthly' ? 'month' : frequency === 'quarterly' ? 'quarter' : 'year'}</strong> to &quot;{getSupportLabel()}&quot;, over {recurringCount} {frequency === 'monthly' ? 'months' : frequency === 'quarterly' ? 'quarters' : 'years'} ({fmtMYR(recurringTotal)}), has been received as a recurring contribution.</> : <>Your contribution of <strong>{fmtMYR(amount)}</strong>{isZakatMode ? ' in Zakat' : ''} to &quot;{getSupportLabel()}&quot; has been received.</>}</p>
                {(behalfMode === 'behalf' || behalfMode === 'honour') && behalfName && !isAnonymous && <p className="text-[10px] text-muted-foreground mt-1">This contribution is {behalfMode === 'behalf' ? 'on behalf of' : 'in honour of'} <strong>{behalfName}</strong>.</p>}
                <div className="mt-4 p-3 bg-white border rounded-lg text-left space-y-2 text-[11px]">
                  <div className="flex justify-between"><span className="text-muted-foreground">Transaction ID</span><code className="font-mono">{txnId}</code></div><div className="flex justify-between"><span className="text-muted-foreground">Receipt No.</span><code className="font-mono">{receiptNo}</code></div><div className="flex justify-between"><span className="text-muted-foreground">Date</span><span>8 Sep 2026, 16:04 MYT</span></div><div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="text-emerald-600 font-medium">Successful</span></div><Separator /><p className="text-[9px] text-muted-foreground"><strong>GC015:</strong> Tax-deductible acknowledgement receipt generated. Available for download.</p>
                </div>
                <div className="flex gap-2 mt-4"><Button variant="outline" className="text-[10px] flex-1">{'\u2193'} Download Acknowledgement Receipt</Button></div>
              </CardContent></Card>

              {/* §Zakat mode — show the post-payment prayer (Arabic + transliteration
                  + translation) per user spec. */}
              {isZakatMode && (
                <Card className="border-amber-200 bg-amber-50/30">
                  <CardContent className="p-6 text-center space-y-3">
                    <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700">Dua after Zakat</Badge>
                    {/* Arabic script */}
                    <p className="text-lg leading-loose font-arabic text-foreground" dir="rtl" lang="ar" style={{ fontFamily: '"Noto Naskh Arabic", "Traditional Arabic", "Scheherazade", serif' }}>
                      رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ
                    </p>
                    {/* Transliteration */}
                    <p className="text-[12px] italic text-amber-800 leading-relaxed">
                      <strong>Transliteration:</strong> Rabbana taqabbal minna, innaka antas-sami&apos;ul-&apos;alim.
                    </p>
                    {/* Translation */}
                    <p className="text-[11px] text-muted-foreground leading-relaxed italic">
                      &ldquo;Our Lord, accept [this] from us. Indeed, You are the Hearing, the Knowing.&rdquo;
                    </p>
                    <p className="text-[9px] text-muted-foreground italic mt-2">— Surah Al-Baqarah (2:127)</p>
                  </CardContent>
                </Card>
              )}

              <Card className="border-dashed"><CardContent className="p-6 text-center"><Badge variant="outline" className="mb-3 text-[10px]">C.1 — NPS</Badge><h4 className="text-sm font-semibold">How was your giving experience?</h4><div className="flex justify-center gap-1 mt-4">{[0,1,2,3,4,5,6,7,8,9,10].map(n => <div key={n} className={`w-8 h-8 rounded border flex items-center justify-center text-xs cursor-pointer ${n >= 9 ? 'bg-emerald-100 border-emerald-300' : n >= 7 ? 'bg-amber-50 border-amber-200' : 'bg-muted'}`}>{n}</div>)}</div><div className="flex justify-center gap-6 mt-2 text-[9px] text-muted-foreground"><span>Detractors (0-6)</span><span>Passives (7-8)</span><span>Promoters (9-10)</span></div><textarea placeholder="Optional comment" className="w-full mt-3 border rounded-md p-2 text-[11px] h-16 resize-none" /><Button variant="outline" className="mt-3 text-[10px]">Submit Feedback</Button></CardContent></Card>
            </div>
          )}

          {/* FAILED */}
          {paymentResult === 'failed' && (
            <div className="max-w-lg mx-auto"><Card className="border-red-200 bg-red-50/30"><CardContent className="p-8 text-center"><div className="w-16 h-16 bg-red-100 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl text-red-600">{'\u2715'}</div><h3 className="text-lg font-bold">Payment was not completed</h3><p className="text-sm text-muted-foreground mt-2">We were unable to process your contribution. No successful contribution has been recorded.</p><div className="flex flex-col sm:flex-row gap-2 mt-4"><Button className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] flex-1" onClick={resetPayment}>Try Again</Button><Button variant="outline" className="text-[10px] flex-1" onClick={resetPayment}>Choose Another Payment Method</Button><Button variant="ghost" className="text-[10px] flex-1" onClick={() => { resetPayment(); }}>Return to Contribution</Button></div></CardContent></Card></div>
          )}
        </TabsContent>

        {/* ============ TAB 2 — MANAGE ============ */}
        <TabsContent value="manage" className="space-y-4">
          <Card className="border-dashed"><CardHeader className="pb-2"><CardTitle className="text-sm">Manage My Donation</CardTitle><p className="text-[10px] text-muted-foreground">Manage an existing contribution or payment arrangement.</p></CardHeader>
            <CardContent className="space-y-3">
              {!manageAction && <div className="grid md:grid-cols-2 gap-3">{[{v:'amend',l:'Amend Recurring Contribution',d:'Update or cancel your recurring donation'},{v:'extend',l:'Extend Payment Arrangement',d:'Extend the duration of your recurring plan'},{v:'amend-zakat',l:'Amend My Zakat Form',d:'Update or correct a previously-submitted Zakat contribution'}].map(o => <div key={o.v} onClick={() => setManageAction(o.v as any)} className={`border-2 rounded-lg p-4 cursor-pointer hover:bg-muted/30 ${o.v === 'amend-zakat' ? 'border-amber-300' : ''}`}><div className="text-[11px] font-semibold mb-1">{o.l}</div><div className="text-[9px] text-muted-foreground">{o.d}</div></div>)}</div>}
              {manageAction === 'amend' && (<div className="space-y-3 p-4 border-2 border-amber-200 rounded-lg bg-amber-50/20"><div className="flex items-center justify-between"><div className="text-[10px] font-semibold">Amend Recurring Contribution</div><button onClick={() => setManageAction(null)} className="text-[9px] text-blue-600 underline">{'\u2190'} Back</button></div><div className="grid md:grid-cols-2 gap-3"><div><Label className="text-[10px] text-muted-foreground">Transaction ID</Label><Input value={cancelTxnId} onChange={e => setCancelTxnId(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Receipt No.</Label><Input value={cancelReceiptNo} onChange={e => setCancelReceiptNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Requester Name</Label><Input value={cancelContactName} onChange={e => setCancelContactName(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Requester Email</Label><Input type="email" value={cancelContactEmail} onChange={e => setCancelContactEmail(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Requester Phone</Label><Input value={cancelContactPhone} onChange={e => setCancelContactPhone(e.target.value)} className="h-9 text-[11px] mt-1" /></div></div><div className="flex items-center gap-2 p-2 border rounded-md bg-white"><Checkbox id="amend-cancel" /><Label htmlFor="amend-cancel" className="text-[10px] cursor-pointer">I want to <strong>cancel</strong> this recurring contribution entirely.</Label></div><Button variant="outline" className="w-full h-9 text-[11px] border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => alert('Wireframe: Amend request submitted.')}>Submit Amend Request</Button></div>)}
              {manageAction === 'extend' && (<div className="space-y-3 p-4 border-2 border-blue-200 rounded-lg bg-blue-50/20"><div className="flex items-center justify-between"><div className="text-[10px] font-semibold">Extend Payment Arrangement</div><button onClick={() => setManageAction(null)} className="text-[9px] text-blue-600 underline">{'\u2190'} Back</button></div><div className="grid md:grid-cols-2 gap-3"><div><Label className="text-[10px] text-muted-foreground">Transaction ID</Label><Input value={extendTxnId} onChange={e => setExtendTxnId(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Receipt No.</Label><Input value={extendReceiptNo} onChange={e => setExtendReceiptNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Requester Name</Label><Input value={extendContactName} onChange={e => setExtendContactName(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Requester Email</Label><Input type="email" value={extendContactEmail} onChange={e => setExtendContactEmail(e.target.value)} className="h-9 text-[11px] mt-1" /></div></div><Separator /><div className="p-3 bg-white border rounded-lg"><div className="text-[9px] font-semibold mb-2">Current Recurring Arrangement</div><div className="grid md:grid-cols-2 gap-3"><div><Label className="text-[10px] text-muted-foreground">Current Frequency</Label><select value={extendCurrentType} onChange={e => setExtendCurrentType(e.target.value as any)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white"><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option></select></div><div><Label className="text-[10px] text-muted-foreground">Current Until</Label><Input type="date" value={extendCurrentUntil} onChange={e => setExtendCurrentUntil(e.target.value)} className="h-9 text-[11px] mt-1" /></div></div></div><div className="p-3 bg-white border rounded-lg"><div className="text-[9px] font-semibold mb-2">Extend To</div><div className="grid md:grid-cols-2 gap-3"><div><Label className="text-[10px] text-muted-foreground">From Date</Label><Input type="date" value={extendFromDate} onChange={e => setExtendFromDate(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Until Date</Label><Input type="date" value={extendToDate} onChange={e => setExtendToDate(e.target.value)} className="h-9 text-[11px] mt-1" /></div></div>{extendFromDate && extendToDate && <p className="text-[9px] text-blue-700 mt-2 bg-blue-50 border border-blue-200 rounded px-2 py-1">Your recurring contribution will be extended from <strong>{extendFromDate}</strong> to <strong>{extendToDate}</strong>.</p>}</div><Button variant="outline" className="w-full h-9 text-[11px] border-blue-300 text-blue-700 hover:bg-blue-50" onClick={() => alert('Wireframe: Extension request submitted.')}>Submit Extension Request</Button></div>)}
              {/* §Amend My Zakat Form — per user spec, add a third option in the
                  Manage My Donation tab so Zakat contributors can also
                  request corrections to a previously-submitted Zakat form. */}
              {manageAction === 'amend-zakat' && (
                <div className="space-y-3 p-4 border-2 border-amber-200 rounded-lg bg-amber-50/20">
                  <div className="flex items-center justify-between">
                    <div className="text-[10px] font-semibold">Amend My Zakat Form</div>
                    <button onClick={() => setManageAction(null)} className="text-[9px] text-blue-600 underline">{'\u2190'} Back</button>
                  </div>
                  <div className="grid md:grid-cols-2 gap-3">
                    <div><Label className="text-[10px] text-muted-foreground">Zakat Transaction ID</Label><Input value={cancelTxnId} onChange={e => setCancelTxnId(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                    <div><Label className="text-[10px] text-muted-foreground">Zakat Receipt No.</Label><Input value={cancelReceiptNo} onChange={e => setCancelReceiptNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                    <div><Label className="text-[10px] text-muted-foreground">Requester Name</Label><Input value={cancelContactName} onChange={e => setCancelContactName(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                    <div><Label className="text-[10px] text-muted-foreground">Requester Email</Label><Input type="email" value={cancelContactEmail} onChange={e => setCancelContactEmail(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                    <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Requester Phone</Label><Input value={cancelContactPhone} onChange={e => setCancelContactPhone(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                    <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Amendment Requested</Label><textarea placeholder="Describe the correction or amendment you would like to make to your Zakat form..." className="w-full mt-1 min-h-[80px] p-2 text-[10px] border rounded-md resize-y bg-white" /></div>
                  </div>
                  <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[9px] text-amber-800">
                    <strong>Note:</strong> Zakat amendments are reviewed by TAZU (Tabung Amanah Zakat UTP). You will receive a response within 3-5 business days at <code className="font-mono">zakat@utp.edu.my</code>.
                  </div>
                  <Button variant="outline" className="w-full h-9 text-[11px] border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => alert('Wireframe: Zakat amendment request submitted to TAZU.')}>Submit Zakat Amendment Request</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============ TAB 3 — HELP ============ */}
        <TabsContent value="help" className="space-y-4">
          {/* §Help — Decision Support block. Two cards: (1) Not sure where to
              give? → button returns user to Support tab with Current Priority
              Campaign auto-selected. (2) Prefer to discuss your contribution?
              → 3 contact buttons that open email-composer modals with preset
              title + body + only the user's email field to fill in. */}
          <Card className="border-2 border-emerald-200">
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">?</span>Not sure where to give?</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-[11px] leading-relaxed">
              {/* §Help — "Not sure where to direct your contribution?" card.
                  Copy + priority list + last-updated date are pulled from the
                  Contribution Management backend (Current Priority Campaign
                  management tab) via sessionStorage so the backend can push a
                  refresh selection to update the displayed list + date. */}
              <div className="space-y-2">
                <p className="text-foreground font-medium">Not sure where to direct your contribution?</p>
                <p className="text-muted-foreground">
                  Support UTP&apos;s <strong>Current Priority Campaign</strong>.
                  Your contribution will be directed towards the University&apos;s three highest-priority funding needs, helping UTP respond where support is needed most.
                </p>
              </div>

              <div className="p-3 bg-emerald-50/40 border border-emerald-200 rounded-lg space-y-1.5">
                <div className="text-[11px] font-semibold text-foreground">Why support this campaign?</div>
                <ul className="text-[10px] text-muted-foreground list-disc pl-5 space-y-0.5">
                  <li>Supports current institutional priorities</li>
                  <li>Funds are allocated according to identified needs</li>
                  <li>No need to choose a specific fund</li>
                </ul>
              </div>

              <div className="p-3 border rounded-lg space-y-2">
                <div className="text-[11px] font-semibold text-foreground">Current priority funding needs</div>
                {/* §Priority list — read from sessionStorage if available, else
                    fall back to the default seed list. Each item is a category
                    name managed in the wf-contribution-backend Current Priority
                    Campaign tab. */}
                <div className="flex flex-wrap gap-1.5">
                  {(priorityFundingNeeds.length > 0 ? priorityFundingNeeds : ['Library', 'Grants', 'Special Projects']).map((n, i) => (
                    <Badge key={n + i} variant="outline" className="text-[10px] border-emerald-300 text-emerald-700 bg-emerald-50/40">
                      {n}
                    </Badge>
                  ))}
                </div>
                <p className="text-[9px] text-muted-foreground italic">Priorities are reviewed and updated by the University as needs evolve.</p>
                <p className="text-[9px] text-muted-foreground">Last updated on: <span className="font-mono">{priorityLastUpdated}</span></p>
              </div>

              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-10 text-[11px] font-semibold"
                onClick={() => {
                  // Returns user to Support tab with Current Priority Campaign selected.
                  setSupportType('where-needed');
                  setSelectedCategory(null);
                  setSelectedCampaign(null);
                  setActiveTab('support');
                }}
              >
                Support Current Priority →
              </Button>
            </CardContent>
          </Card>

          <Card className="border-2 border-blue-200">
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold"></span>Prefer to discuss your contribution?</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-[11px] leading-relaxed">
              <p className="text-muted-foreground">If you have a specific contribution planned, an offering you would like to discuss, or an opportunity to collaborate with UTP, you may contact our fundraising support focal point. They can help connect you with the appropriate University representative or change maker to discuss your intended contribution.</p>
              <div className="grid md:grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  className="border-blue-300 text-blue-700 hover:bg-blue-50 h-10 text-[10px] flex flex-col items-center justify-center gap-0.5"
                  onClick={() => {
                    const body = `Dear UTP Fundraising Team,

I would like to discuss a contribution I am planning to make to Universiti Teknologi PETRONAS.

**Intended contribution / area of interest:**
[Please describe your intended contribution, proposed amount, and any specific area, campaign, or cause you would like to support.]

**Preferred contact method:**
[ ] Email
[ ] Mobile call
[ ] WhatsApp
[ ] Text message

Thank you. I look forward to hearing from the team.

Kind regards,
[Name]`;
                    setHelpContactModal({ kind: 'email', title: 'Enquiry to UTP Fundraising Team', body });
                    setHelpContactBody(body);
                    setHelpContactEmail('');
                    setHelpThankYouVisible(false);
                    setHelpNpsScore(null);
                    setHelpNpsSubmitted(false);
                  }}
                >
                  <span className="text-[11px] font-semibold">Contact our Fundraising team →</span>
                  <span className="text-[8px] text-muted-foreground font-normal">Email us</span>
                </Button>
                <Button
                  variant="outline"
                  className="border-blue-300 text-blue-700 hover:bg-blue-50 h-10 text-[10px] flex flex-col items-center justify-center gap-0.5"
                  onClick={() => {
                    const body = `Dear UTP Fundraising Team,

I would like to arrange a virtual meeting to discuss a potential contribution to Universiti Teknologi PETRONAS.

**Preferred date / time:**
[Insert preferred date and time]

**Agenda / topic for discussion:**
[Please describe the contribution or matters you would like to discuss.]

**Preferred contact method:**
[ ] Email
[ ] Mobile call
[ ] WhatsApp
[ ] Text message

Thank you. I look forward to your confirmation and discussing this further with the team.

Kind regards,
[Name]`;
                    setHelpContactModal({ kind: 'virtual', title: 'Request a Virtual Meeting Appointment', body });
                    setHelpContactBody(body);
                    setHelpContactEmail('');
                    setHelpThankYouVisible(false);
                    setHelpNpsScore(null);
                    setHelpNpsSubmitted(false);
                  }}
                >
                  <span className="text-[11px] font-semibold">Arrange Virtual meeting appointment →</span>
                  <span className="text-[8px] text-muted-foreground font-normal">Book a video call</span>
                </Button>
                <Button
                  variant="outline"
                  className="border-blue-300 text-blue-700 hover:bg-blue-50 h-10 text-[10px] flex flex-col items-center justify-center gap-0.5"
                  onClick={() => {
                    const body = `Dear UTP Fundraising Team,

I would like to schedule a visit to discuss and learn more about potential contribution opportunities with Universiti Teknologi PETRONAS.

**Preferred location:**
[ ] Ipoh Campus
[ ] KLCC CAPE Office

**Preferred date / time:**
[Insert preferred date and time]

**Number of guests:**
[Insert number]

**Agenda / purpose of visit:**
[Please describe the purpose of your visit or any specific areas you would like to discuss.]

**Preferred contact method:**
[ ] Email
[ ] Mobile call
[ ] WhatsApp
[ ] Text message

Thank you. I look forward to your confirmation.

Kind regards,
[Name]`;
                    setHelpContactModal({ kind: 'visit', title: 'Schedule a Visit — Ipoh Campus or KLCC CAPE Office', body });
                    setHelpContactBody(body);
                    setHelpContactEmail('');
                    setHelpThankYouVisible(false);
                    setHelpNpsScore(null);
                    setHelpNpsSubmitted(false);
                  }}
                >
                  <span className="text-[11px] font-semibold">Schedule a visit →</span>
                  <span className="text-[8px] text-muted-foreground font-normal">Ipoh Campus or KLCC CAPE</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-dashed"><CardHeader className="pb-2"><CardTitle className="text-sm">About UTP and its Giving Channels</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-[11px] text-muted-foreground leading-relaxed">
              {/* §Intro paragraph — transparency around giving arrangements. */}
              <p>For transparency, it is important to distinguish between the University&apos;s different giving and fund-management arrangements.</p>
              <p>Universiti Teknologi PETRONAS (UTP) is operated by <strong>Institute of Technology PETRONAS Sdn. Bhd. [199501023672 (352875-U)]</strong>, a wholly owned subsidiary of PETRONAS and a company incorporated in Malaysia under the Companies Act 2016.</p>

              {/* §YUTP card. */}
              <div className="p-3 bg-emerald-50/30 border rounded-lg space-y-2">
                <h4 className="text-[11px] font-semibold text-foreground">Yayasan Universiti Teknologi PETRONAS (YUTP)</h4>
                <p>Contributions made through Yayasan Universiti Teknologi PETRONAS (YUTP) are administered through the Foundation&apos;s established giving arrangements. UTP states that cash contributions to YUTP are eligible for tax deduction under <strong>Section 44(6) of the Income Tax Act 1967</strong>, subject to the applicable requirements, and that an official receipt is issued for qualifying contributions.</p>
                <button className="text-[10px] text-blue-600 underline" onClick={() => alert('Wireframe: opens YUTP info page.')}>Learn more about YUTP →</button>
              </div>

              {/* §TAZU card. */}
              <div className="p-3 bg-amber-50/30 border rounded-lg space-y-2">
                <h4 className="text-[11px] font-semibold text-foreground">Tabung Amanah Zakat UTP (TAZU)</h4>
                <p>Zakat contributions are administered separately through Tabung Amanah Zakat UTP (TAZU) under UTP&apos;s Zakat Management function.</p>
                <p>UTP has been appointed as an institutional <strong>Amil</strong> of the Majlis Agama Islam dan &apos;Adat Melayu Perak (MAIPk) since 2011. Under the established arrangement, a portion of the zakat collected is returned to TAZU for distribution to eligible asnaf in UTP.</p>
                <p>TAZU therefore operates within the University&apos;s zakat-management framework and its relationship with MAIPk. UTP and MAIPk continue to engage on the governance and administration of TAZU and related zakat and wakaf matters.</p>
                <button className="text-[10px] text-blue-600 underline" onClick={() => alert('Wireframe: opens TAZU info page.')}>Learn more about TAZU and Zakat Management →</button>
              </div>

              {/* §"Your contribution, with clarity" card — speaks with Fundraising
                  Team link reuses the existing help email form (kind: 'email')
                  so the donor fills the same form regardless of where they
                  enter it from. */}
              <div className="p-3 border rounded-lg space-y-2">
                <h4 className="text-[11px] font-semibold text-foreground">Your contribution, with clarity</h4>
                <p>Whether you are considering a donation, sponsorship, zakat contribution, in-kind support, research collaboration or another form of giving, our team can help you identify the appropriate channel.</p>
                <p>If you are unsure where your contribution should be directed, you do not need to decide alone.</p>
                <button
                  className="text-[10px] text-blue-600 underline"
                  onClick={() => {
                    const body = `Dear UTP Fundraising Team,

I would like to discuss a contribution I am planning to make to Universiti Teknologi PETRONAS.

**Intended contribution / area of interest:**
[Please describe your intended contribution, proposed amount, and any specific area, campaign, or cause you would like to support.]

**Preferred contact method:**
[ ] Email
[ ] Mobile call
[ ] WhatsApp
[ ] Text message

Thank you. I look forward to hearing from the team.

Kind regards,
[Name]`;
                    setHelpContactModal({ kind: 'email', title: 'Enquiry to UTP Fundraising Team', body });
                    setHelpContactBody(body);
                    setHelpContactEmail('');
                    setHelpThankYouVisible(false);
                    setHelpNpsScore(null);
                    setHelpNpsSubmitted(false);
                  }}
                >
                  Speak with our Fundraising Team →
                </button>
              </div>

              {/* §Closing disclaimer. */}
              <p className="text-[10px] italic text-muted-foreground leading-relaxed">Information on this page is provided for donor guidance and assurance. Where tax treatment, zakat eligibility or other regulatory requirements apply, donors should refer to the applicable requirements and the relevant official documentation.</p>
            </CardContent>
          </Card>

          {/* §Help & Donor Assurance — Focal Contacts card. Shows two focal
              persons (Contribution & Collaboration Enquiries + Donor &
              Fundraising Enquiries) plus office address + hours. */}
          <Card className="border-dashed"><CardHeader className="pb-2"><CardTitle className="text-sm">Help &amp; Donor Assurance</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-[11px] text-muted-foreground leading-relaxed">
              <div className="p-3 bg-emerald-50/30 border rounded-lg">
                <h4 className="text-[11px] font-semibold text-foreground mb-2">Focal Contacts</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <div className="text-[10px] font-semibold text-foreground mb-1">Contribution &amp; Collaboration Enquiries</div>
                    <FocalPersonCard focal={{ name: 'En. Sareen Bin Risham', position: 'SVP, Office of Advancement, Strategic Communications & Alumni Relations', phone: '+605-368-8000 ext. 8503', email: 'giving@utp.edu.my' }} />
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-foreground mb-1">Donor &amp; Fundraising Enquiries</div>
                    <FocalPersonCard focal={{ name: 'En. Ahmad Wardi Bin Abdullah', position: 'Manager, Advancement & Fundraising', phone: '+605-368-8000 ext. [XXXX]', email: 'giving@utp.edu.my' }} />
                  </div>
                  {/* §Third focal contact — handles Zakat enquiries (TAZU).
                      Per user spec, this is Muhammad Syahzlan Bin Abdullah,
                      Manager (Zakat & Donor Management). */}
                  <div className="md:col-span-2">
                    <div className="text-[10px] font-semibold text-foreground mb-1">Zakat Enquiries (TAZU)</div>
                    <FocalPersonCard focal={{ name: 'Muhammad Syahzlan Bin Abdullah', position: 'Manager (Zakat & Donor Management), Tabung Amanah Zakat UTP (TAZU)', phone: '+605-368-8000 ext. 8505', email: 'zakat@utp.edu.my' }} />
                  </div>
                </div>
                <div className="mt-2 text-[10px]">
                  <p><strong>Office:</strong> OSCAR Office, Block L, Level 1</p>
                  <p><strong>Address:</strong> Universiti Teknologi PETRONAS, 32610 Seri Iskandar, Perak Darul Ridzuan, Malaysia</p>
                  <p><strong>Office Hours:</strong> Monday – Friday, 8:30 AM – 5:00 PM (MYT)</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <SharedSiteFooterImpl />

      {/* FPX bank modal */}
      {showFpxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowFpxModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-5 pb-3 flex items-center justify-between border-b"><h3 className="text-sm font-bold">Select Your Bank (FPX)</h3><button onClick={() => setShowFpxModal(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">{'\u2715'}</button></div>
            <div className="p-4 space-y-1.5 max-h-[60vh] overflow-y-auto">{['Maybank2u','CIMB Clicks','Public Bank PBe','RHB Now','Hong Leong Connect','Bank Islam GO','AmBank Online','Bank Rakyat i-Account','AffinOnline','Alliance Personal Banking'].map(bank => <button key={bank} onClick={() => { setFpxBank(bank); setShowFpxModal(false); }} className={`w-full text-left px-4 py-3 text-[11px] border rounded-lg hover:bg-muted/50 ${fpxBank === bank ? 'border-emerald-400 bg-emerald-50/50' : ''}`}><div className="flex items-center gap-2"><div className="w-8 h-8 bg-muted rounded-md flex items-center justify-center text-[8px] font-bold">{bank.slice(0, 2).toUpperCase()}</div><span className="font-medium">{bank}</span>{fpxBank === bank && <span className="ml-auto text-emerald-600">{'\u2713'}</span>}</div></button>)}</div>
            <div className="p-4 pt-3 border-t"><Button variant="outline" className="w-full h-9 text-[10px]" onClick={() => setShowFpxModal(false)}>Cancel</Button></div>
          </div>
        </div>
      )}

      {/* §QR Payment Slip bank modal — mirrors FPX modal UX for mobile. */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowQrModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-5 pb-3 flex items-center justify-between border-b"><h3 className="text-sm font-bold">Select Your Bank (QR Payment Slip)</h3><button onClick={() => setShowQrModal(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">{'\u2715'}</button></div>
            <div className="p-4 space-y-1.5 max-h-[60vh] overflow-y-auto">{['Maybank2u','CIMB Clicks','Public Bank PBe','RHB Now','Hong Leong Connect','Bank Islam GO','AmBank Online','Bank Rakyat i-Account','AffinOnline','Alliance Personal Banking'].map(bank => <button key={bank} onClick={() => { setQrBank(bank); setShowQrModal(false); }} className={`w-full text-left px-4 py-3 text-[11px] border rounded-lg hover:bg-muted/50 ${qrBank === bank ? 'border-emerald-400 bg-emerald-50/50' : ''}`}><div className="flex items-center gap-2"><div className="w-8 h-8 bg-muted rounded-md flex items-center justify-center text-[8px] font-bold">{bank.slice(0, 2).toUpperCase()}</div><span className="font-medium">{bank}</span>{qrBank === bank && <span className="ml-auto text-emerald-600">{'\u2713'}</span>}</div></button>)}</div>
            <div className="p-4 pt-3 border-t"><Button variant="outline" className="w-full h-9 text-[10px]" onClick={() => setShowQrModal(false)}>Cancel</Button></div>
          </div>
        </div>
      )}

      {/* Zakat redirect modal */}
      {showZakatRedirect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowZakatRedirect(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-5 pb-3 flex items-center justify-between border-b"><div className="flex items-center gap-2"><div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-700 font-bold">Z</div><h3 className="text-sm font-bold">Zakat — Separate Process Route</h3></div><button onClick={() => setShowZakatRedirect(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">{'\u2715'}</button></div>
            <div className="p-5 space-y-3 text-[11px]"><p className="text-muted-foreground">You selected <strong>Zakat (TAZU)</strong>. Zakat contributions follow a different process route — managed by <strong>Tabung Amanah Zakat UTP (TAZU)</strong> under separate governance.</p><div className="p-2 bg-amber-50 border border-amber-200 rounded text-[9px] text-amber-800"><strong>Eligible for tax rebate</strong>, subject to applicable requirements.</div></div>
            <div className="p-5 pt-3 border-t flex gap-2"><Button variant="outline" className="text-[10px] flex-1" onClick={() => setShowZakatRedirect(false)}>Stay on this page</Button><Button className="bg-amber-600 hover:bg-amber-700 text-white text-[10px] flex-1" onClick={() => { setShowZakatRedirect(false); navigateTo('tazu'); }}>Go to TAZU {'\u2192'}</Button></div>
          </div>
        </div>
      )}

      {/* Direct Debit T&C modal */}
      {showTCModal && <DirectDebitTCModal onClose={() => setShowTCModal(false)} />}

      {/* §Donor Profile Centre modal — opened by the compact "Sign in &
          store" buttons next to Alumni / SSM-ROS. Contains the full OTP
          flow (idle → otp-sent → verified) + the profile loaded state
          with switch / forget / Trust Centre link actions. */}
      {donorProfileModalOpen && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setDonorProfileModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-4 pb-3 flex items-center justify-between border-b">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">🔒</div>
                <div>
                  <h3 className="text-sm font-bold">Donor Profile Centre</h3>
                  <p className="text-[10px] text-muted-foreground">OTP-verified · 90-day session · manage anytime in Trust Centre</p>
                </div>
              </div>
              <button onClick={() => setDonorProfileModalOpen(false)} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* §Short "how it's managed" note */}
              <div className="p-2.5 border border-blue-200 bg-blue-50/40 rounded-md text-[10px] text-blue-900 leading-relaxed">
                <strong>How this works.</strong> We send a 6-digit code to your email. Once verified, your details are encrypted + stored server-side; a 90-day <code className="font-mono">utp_donor_session</code> cookie (HttpOnly + Secure + SameSite=Strict) carries only a session token — no PII. On your next visit, your details auto-fill. You can edit or delete your stored profile anytime from the <em>Compliance &amp; Trust Centre → Donor Profile Centre</em> tab; every access + edit is logged in the audit trail.
              </div>

              {profilePhase === 'idle' && (
                <div className="space-y-2">
                  <p className="text-[10px] text-muted-foreground leading-relaxed">Save your details — never re-type them again.</p>
                  <div>
                    <Label className="text-[10px] text-muted-foreground">Profile email</Label>
                    <Input
                      value={otpTargetEmail}
                      readOnly
                      placeholder="Enter your email in the form first, then come back"
                      className="h-9 text-[11px] mt-1 bg-muted/30"
                    />
                    {otpTargetEmail && <p className="text-[9px] text-emerald-700 mt-1">✓ We'll send the OTP to {otpTargetEmail}</p>}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="h-9 text-[11px] w-full bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={sendOtp}
                    disabled={!otpTargetEmail}
                  >
                    Send OTP →
                  </Button>
                </div>
              )}

              {profilePhase === 'otp-sent' && (
                <div className="space-y-2">
                  <p className="text-[10px] text-muted-foreground leading-relaxed">Enter the 6-digit code we sent to <strong className="text-foreground">{otpTargetEmail}</strong>. Code expires in 5 minutes; {otpAttemptsLeft} attempt{otpAttemptsLeft === 1 ? '' : 's'} left.</p>
                  <div>
                    <Label className="text-[10px] text-muted-foreground">6-digit OTP</Label>
                    <Input
                      value={otpValue}
                      onChange={e => setOtpValue(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                      className="h-9 text-[14px] tracking-[0.5em] font-mono mt-1 text-center"
                      placeholder="••••••"
                      inputMode="numeric"
                      autoFocus
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="h-9 text-[11px] w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={verifyOtp}
                    disabled={otpValue.length !== 6}
                  >
                    Verify OTP
                  </Button>
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={sendOtp} className="text-[10px] text-blue-600 underline">Resend code</button>
                    <button type="button" onClick={() => setProfilePhase('idle')} className="text-[10px] text-muted-foreground underline">Back</button>
                  </div>
                </div>
              )}

              {(profilePhase === 'verified' || profilePhase === 'profile-loaded') && profileLoaded && (
                <div className="space-y-2">
                  <div className="flex items-start gap-2 p-2.5 bg-emerald-50/60 border border-emerald-200 rounded-md">
                    <span className="text-emerald-600 mt-0.5"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-semibold text-emerald-900">Profile loaded — {profileCompanyName}</div>
                      <div className="text-[10px] text-muted-foreground">Last verified: {profileLastVerified}</div>
                      <div className="text-[9px] text-muted-foreground mt-1">Cookie: <code className="font-mono">utp_donor_session</code> · 90-day TTL · HttpOnly + Secure + SameSite=Strict</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button type="button" variant="outline" size="sm" className="text-[10px] h-8" onClick={switchProfile}>Switch profile</Button>
                    <Button type="button" variant="outline" size="sm" className="text-[10px] h-8" onClick={forgetDevice}>Forget this device</Button>
                  </div>
                  <a href="#" onClick={e => { e.preventDefault(); alert('Opens the Compliance & Trust Centre → Donor Profile Centre tab where you can edit / delete your stored profile with full audit log.'); }} className="block text-center text-[10px] h-8 leading-8 px-2 border rounded-md text-blue-700 border-blue-300 hover:bg-blue-50">Manage in Trust Centre →</a>
                </div>
              )}
            </div>
            <div className="p-3 pt-2 border-t flex items-center justify-end">
              <Button variant="outline" size="sm" className="text-[10px] h-8" onClick={() => setDonorProfileModalOpen(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}

      {/* §Help — Contact Fundraising email-composer modal (3 kinds: email /
          virtual / visit). Preset title + editable body. Both the user's
          email AND the body are editable (user can amend details before
          sending). On submit → thank-you note → NPS rating. */}
      {helpContactModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          onClick={() => {
            setHelpContactModal(null);
            setHelpContactEmail('');
            setHelpContactBody('');
            setHelpThankYouVisible(false);
            setHelpNpsScore(null);
            setHelpNpsSubmitted(false);
          }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 pb-3 flex items-center justify-between border-b">
              <h3 className="text-sm font-bold">{helpContactModal.title}</h3>
              <button
                onClick={() => {
                  setHelpContactModal(null);
                  setHelpContactEmail('');
                  setHelpContactBody('');
                  setHelpThankYouVisible(false);
                  setHelpNpsScore(null);
                  setHelpNpsSubmitted(false);
                }}
                className="text-muted-foreground hover:text-foreground text-sm p-1"
                aria-label="Close"
              >{'\u2715'}</button>
            </div>

            {/* Body — user email + editable preset message */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-[11px]">
              <div>
                <Label className="text-[10px] text-muted-foreground">Your Email <span className="text-red-500">*</span></Label>
                <Input
                  type="email"
                  value={helpContactEmail}
                  onChange={e => setHelpContactEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="h-9 text-[11px] mt-1"
                />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground">Message (editable)</Label>
                <textarea
                  value={helpContactBody}
                  onChange={e => setHelpContactBody(e.target.value)}
                  className="w-full mt-1 min-h-[280px] p-3 text-[10px] leading-relaxed font-mono border rounded-md resize-y bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
                  spellCheck={false}
                />
                <p className="text-[9px] text-muted-foreground mt-1">
                  Edit the placeholders in [brackets] before sending. Your email will be sent to <code className="font-mono">giving@utp.edu.my</code>.
                </p>
              </div>
            </div>

            {/* Footer — submit button */}
            <div className="p-4 pt-3 border-t flex gap-2">
              <Button
                variant="outline"
                className="text-[10px] flex-1 h-9"
                onClick={() => {
                  setHelpContactModal(null);
                  setHelpContactEmail('');
                  setHelpContactBody('');
                }}
              >
                Cancel
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] flex-1 h-9"
                disabled={!helpContactEmail}
                onClick={() => {
                  // Mock submit — show thank-you note + NPS.
                  setHelpThankYouVisible(true);
                }}
              >
                Send Request
              </Button>
            </div>

            {/* §Thank-you note + NPS — appears after submit */}
            {helpThankYouVisible && (
              <div className="p-4 border-t space-y-3 bg-emerald-50/30">
                <div className="text-[11px] text-emerald-800 leading-relaxed">
                  <strong>Thank you.</strong> We will reply back to your request in 3–5 business days at our earliest convenience.
                </div>
                {!helpNpsSubmitted ? (
                  <div className="space-y-2">
                    <div className="text-[10px] font-medium text-foreground">How likely are you to recommend UTP Giving to a friend or colleague? (0 = Not likely · 10 = Very likely)</div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {Array.from({ length: 11 }, (_, i) => i).map(n => (
                        <button
                          key={n}
                          onClick={() => setHelpNpsScore(n)}
                          className={`w-7 h-7 rounded-md border text-[10px] font-semibold transition-colors ${
                            helpNpsScore === n
                              ? n >= 9 ? 'bg-emerald-500 text-white border-emerald-500'
                                : n >= 7 ? 'bg-amber-400 text-white border-amber-400'
                                  : 'bg-red-400 text-white border-red-400'
                              : 'hover:bg-muted/50'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    <Button
                      variant="outline"
                      className="w-full h-8 text-[10px]"
                      disabled={helpNpsScore === null}
                      onClick={() => setHelpNpsSubmitted(true)}
                    >
                      {helpNpsScore === null ? 'Select a score to submit' : `Submit NPS — ${helpNpsScore}`}
                    </Button>
                  </div>
                ) : (
                  <div className="text-[10px] text-emerald-700 bg-white border border-emerald-200 rounded p-2">
                     Thank you for your feedback (score: {helpNpsScore}/10). Your request has been logged.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: MoneyTextField (helper)                        */
/* Bare formatted money text input — no label, no RM prefix.     */
/* Behaviour (Task 1 — input fix):                              */
/*   • Empty field shows nothing (not "0.00")                    */
/*   • While focused, shows the raw digits the user typed        */
/*     (e.g. "5", "50", "500") so editing is friction-free.      */
/*   • On blur, formats with thousand separators + 2 decimals   */
/*     (e.g. "5,000.00").                                        */
/*   • On focus, returns to plain digits for editing.            */
/*   • `num()` (top-level helper) already strips commas when     */
/*     calculating, so onChange always receives a plain number.  */
/* Lives side-by-side with MoneyInput (which wraps this with     */
/* label + RM prefix) so the Simpanan row inputs, Saham price    */
/* input, and EmasPerak gold-price input can all reuse the       */
/* same behaviour without duplicating the focus/blur logic.      */
/* ============================================================ */
function MoneyTextField({ value, onChange, className, placeholder, onFocus, onBlur, showZero }: {
  value: number;
  onChange: (v: number) => void;
  className?: string;
  placeholder?: string;
  onFocus?: () => void;
  onBlur?: () => void;
  showZero?: boolean;
}) {
  // §Local display state — kept in sync with the parent `value`
  //   whenever the field is NOT focused (so external resets, apply
  //   buttons, and calculator recomputes still update the field).
  //   When `showZero` is true, "0.00" is shown for value 0 (used by the
  //   Zakat amount field per the restructure spec). Otherwise, the field
  //   shows nothing for 0 (used by the calculator inputs).
  const formatDisplay = (v: number) => {
    if (v > 0) return rm(v);
    return showZero ? '0.00' : '';
  };
  const [text, setText] = useState(formatDisplay(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) {
      setText(formatDisplay(value));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, showZero]);

  return (
    <Input
      type="text"
      inputMode="decimal"
      value={text}
      onChange={e => {
        // Strip anything that isn't a digit or dot so the user can
        // type freely; the parent receives a clean number.
        const cleaned = e.target.value.replace(/[^0-9.]/g, '');
        setText(cleaned);
        const n = Number(cleaned);
        onChange(isNaN(n) ? 0 : n);
      }}
      onFocus={() => {
        focusedRef.current = true;
        // §Plain digits for editing — drop thousand separators
        //   and trailing ".00" so the cursor lands naturally.
        //   When showZero and value is 0, show empty string while
        //   editing so the user can start typing.
        setText(value > 0 ? String(value) : '');
        onFocus?.();
      }}
      onBlur={() => {
        focusedRef.current = false;
        // §Format on blur — thousand separators + 2 decimals.
        setText(formatDisplay(value));
        onBlur?.();
      }}
      className={className}
      placeholder={placeholder ?? '0.00'}
    />
  );
}

/* ============================================================ */
/* SUB-COMPONENT: MoneyInput (helper)                            */
/* Reusable labelled money input with RM prefix. Used by all     */
/* Zakat calculators so the look + feel stays consistent.        */
/* Per the restructure spec — each row is now a flex container   */
/* with `justify-between`: label on the LEFT, RM input on the    */
/* RIGHT. This is the "previous saving calculator view where     */
/* details are on left amount on right filling" the user         */
/* mentioned.                                                   */
/* Wraps MoneyTextField so the Task 1 input-fix behaviour        */
/* (plain digits while focused, formatted on blur) is shared.    */
/* ============================================================ */
function MoneyInput({ label, value, onChange, hint, placeholder }: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
  placeholder?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-0.5">
      <div className="text-left flex-1 min-w-0">
        <Label className="text-[11px] text-muted-foreground block">{label}</Label>
        {/* §Threshold helper text — shown as small text ABOVE the
            readonly/result value (per the restructure spec —
            "threshold text should appear as small text ABOVE the
            readonly amount field, not below the label"). When `hint`
            is provided it renders immediately below the label so the
            user sees the cap/threshold context alongside the input. */}
        {hint && <p className="text-[10px] text-muted-foreground mt-0.5">{hint}</p>}
      </div>
      <div className="relative w-40 flex-shrink-0">
        <span className="absolute left-2.5 top-1.5 text-[11px] font-semibold text-muted-foreground pointer-events-none">RM</span>
        <MoneyTextField
          value={value}
          onChange={onChange}
          className="h-7 text-[11px] font-medium pl-8 text-right"
          placeholder={placeholder}
        />
      </div>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: CountInput (helper)                            */
/* Reusable labelled number input for count-based rows (wives,   */
/* children, etc.). Same flex justify-between layout as          */
/* MoneyInput so the rows stay aligned.                          */
/* ============================================================ */
function CountInput({ label, value, onChange, min = 0, max, suffix, hint }: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-0.5">
      <div className="text-left flex-1 min-w-0">
        <Label className="text-[11px] text-muted-foreground block">{label}</Label>
        {/* §Threshold helper text — small text above the readonly result
            (per the restructure spec). */}
        {hint && <p className="text-[10px] text-muted-foreground mt-0.5">{hint}</p>}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <Input
          type="number"
          min={min}
          max={max}
          step={1}
          value={value}
          onChange={e => {
            let v = Math.max(min, Math.floor(Number(e.target.value)));
            if (max !== undefined) v = Math.min(max, v);
            onChange(isNaN(v) ? 0 : v);
          }}
          className="h-7 text-[11px] w-16 text-right"
        />
        {suffix && <span className="text-[10px] text-muted-foreground">{suffix}</span>}
      </div>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: ResultBox (helper)                             */
/* Reusable result display: label + value with optional amber    */
/* highlight when the value is non-zero. Per the restructure     */
/* spec — now a flex row with label on LEFT and value (RM        */
/* prefix) on RIGHT.                                            */
/* ============================================================ */
function ResultBox({ label, value, highlight }: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  // §Per the restructure spec — read-only auto-calculated fields are
  //   plain result rows: label on the LEFT, value on the RIGHT. No
  //   circles, badges, or pills. Highlight (amber) when the value is
  //   non-zero so the user can scan results at a glance.
  return (
    <div className={`p-1.5 border rounded-md flex items-center justify-between gap-2 ${highlight ? 'border-amber-300 bg-amber-50/60' : 'border-muted-foreground/20 bg-muted/10'}`}>
      <div className="text-[11px] font-medium text-foreground text-left">{label}</div>
      <div className={`text-[12px] font-bold font-mono ${highlight ? 'text-amber-900' : 'text-foreground'}`}>RM {value}</div>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: NisabThresholdBadge (helper)                  */
/* Shows the read-only Nisab Threshold at the top of every      */
/* Zakat calculator. Reads from the backend config pushed to    */
/* sessionStorage 'contribution_zakat_nisab_config'. On hover or */
/* click, shows a modal/tooltip with the calculation breakdown:  */
/*   Total Gold Price × 85g ÷ 21 Trading Days = Nisab           */
/* The same threshold applies to ALL Zakat calculators — it is  */
/* a shared global value (not per-type).                         */
/* ============================================================ */
function NisabThresholdBadge({ nisab }: { nisab: number }) {
  // §Read the live nisab config snapshot from sessionStorage on mount.
  // Falls back to DEFAULT_NISAB_CONFIG if not yet pushed.
  const [cfg, setCfg] = useState<NisabConfig | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('contribution_zakat_nisab_config');
      if (raw) {
        const d = JSON.parse(raw);
        if (d && Array.isArray(d.rates)) {
          setCfg({
            month: typeof d.month === 'string' ? d.month : DEFAULT_NISAB_CONFIG.month,
            year: typeof d.year === 'string' ? d.year : DEFAULT_NISAB_CONFIG.year,
            rates: d.rates,
            total: Number(d.total) || DEFAULT_NISAB_CONFIG.total,
            lowest: Number(d.lowest) || DEFAULT_NISAB_CONFIG.lowest,
            highest: Number(d.highest) || DEFAULT_NISAB_CONFIG.highest,
            average: Number(d.average) || DEFAULT_NISAB_CONFIG.average,
            tradingDays: Number(d.tradingDays) || DEFAULT_NISAB_CONFIG.tradingDays,
            nisab: Number(d.nisab) || DEFAULT_NISAB_CONFIG.nisab,
          });
          return;
        }
      }
    } catch (e) {}
    setCfg(DEFAULT_NISAB_CONFIG);
  }, []);

  const total = cfg?.total ?? DEFAULT_NISAB_CONFIG.total;
  const tradingDays = cfg?.tradingDays ?? DEFAULT_NISAB_CONFIG.tradingDays;
  const month = cfg?.month ?? DEFAULT_NISAB_CONFIG.month;
  const year = cfg?.year ?? DEFAULT_NISAB_CONFIG.year;

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setShowBreakdown(s => !s)}
        onMouseEnter={() => setShowBreakdown(true)}
        onMouseLeave={() => setShowBreakdown(false)}
        className="w-full flex items-center justify-between gap-2 p-2 border border-amber-400 bg-amber-100/60 rounded-md hover:bg-amber-100 cursor-help"
        title="Click or hover to see the Nisab calculation breakdown"
      >
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center text-[8px] font-bold">N</span>
          <div className="text-left">
            <div className="text-[9px] text-muted-foreground uppercase tracking-wide">Nisab Threshold</div>
            <div className="text-[9px] text-amber-900 font-mono">{month} {year}</div>
          </div>
        </div>
        <div className="text-[12px] font-bold text-amber-900 font-mono">RM {rm(nisab)}</div>
      </button>
      {showBreakdown && (
        <div className="absolute left-0 right-0 top-full mt-1 z-50 p-2 border border-amber-300 bg-white rounded-md shadow-lg text-[10px] text-amber-900 leading-relaxed space-y-1">
          <div className="font-bold text-[10px] border-b border-amber-200 pb-1 mb-1">Nisab Calculation Breakdown</div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Total Gold Price:</span>
            <span className="font-mono font-bold">RM {rm(total)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">× 85g (Nisab grams):</span>
            <span className="font-mono">× 85</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">÷ {tradingDays} (Trading Days):</span>
            <span className="font-mono">÷ {tradingDays}</span>
          </div>
          <div className="border-t border-amber-200 pt-1 flex items-center justify-between gap-2">
            <span className="font-bold">= Nisab Threshold:</span>
            <span className="font-mono font-bold text-[11px]">RM {rm(nisab)}</span>
          </div>
          <p className="text-[9px] text-muted-foreground italic pt-0.5">
            Nisab = (Total Gold Price × 85g) ÷ {tradingDays} Trading Days. Same threshold applies to all Zakat types.
          </p>
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: NisabStatus (helper)                           */
/* Shows "Zakat WAJIB" (green) or "Zakat TIDAK wajib" (red)      */
/* based on whether the amount meets the Nisab threshold.       */
/* ============================================================ */
function NisabStatus({ amount, nisab }: { amount: number; nisab: number }) {
  const wajib = amount >= nisab && amount > 0;
  return (
    <div className={`p-1.5 rounded-md border text-[10px] leading-relaxed ${wajib ? 'border-emerald-300 bg-emerald-50/50 text-emerald-900' : 'border-red-300 bg-red-50/40 text-red-900'}`}>
      <div className="flex items-center gap-1.5">
        <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${wajib ? 'bg-emerald-600 text-white' : 'bg-red-500 text-white'}`}>{wajib ? 'Z' : '!'}</span>
        <strong>{wajib ? 'Zakat Obligatory' : 'Zakat Not Obligatory'}</strong>
      </div>
      <p className="mt-0.5">
        {wajib
          ? <>Your total <strong>RM {rm(amount)}</strong> meets or exceeds the Nisab threshold of <strong>RM {rm(nisab)}</strong>. Zakat is obligatory at 2.5% of the eligible amount.</>
          : <>Your total <strong>RM {rm(amount)}</strong> is below the Nisab threshold of <strong>RM {rm(nisab)}</strong>. Zakat is not obligatory at this time.</>}
      </p>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: AmilContact (helper)                          */
/* Reusable contact footer for the Amil / Zakat representative.  */
/* Shown at the bottom of EVERY Zakat calculator (Pendapatan,   */
/* Simpanan, Perniagaan, Kwsp, Saham, EmasPerak, Livestock).    */
/* ============================================================ */
function AmilContact({ heading = 'For clarity or guidance on your Zakat calculation, contact our Amil or Zakat representative:' }: { heading?: string }) {
  return (
    <div className="p-2 bg-amber-50 border border-amber-200 rounded-md text-[10px] text-amber-900 leading-relaxed">
      <div className="font-semibold mb-1">{heading}</div>
      <div className="space-y-0.5">
        <div className="flex items-center gap-1.5">
          <svg className="w-3 h-3 flex-shrink-0 text-amber-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
          <span className="font-mono">+605-368-8000 ext. 8505</span>
        </div>
        <div className="flex items-center gap-1.5">
          <svg className="w-3 h-3 flex-shrink-0 text-amber-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
          <a href="mailto:zakat@utp.edu.my" className="text-blue-600 underline">zakat@utp.edu.my</a>
        </div>
      </div>
      <div className="text-[9px] text-muted-foreground italic mt-1">Office hours: Monday - Friday, 8:30 AM - 5:00 PM (MYT).</div>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: PendapatanCalculator (Zakat Earnings)          */
/*                                                              */
/* Implements the JAWHAR / MAIPk Had Kifayah formula with         */
/* sections A (income sources) + B (allowed deductions) + the    */
/* results grid (gross income, total deductions, net income,     */
/* annual zakat 2.5%, monthly zakat ÷12).                        */
/*                                                              */
/* Per Task 5 — the old sections A–I table layout (read from     */
/* backend presets) has been replaced with the user-provided     */
/* inline calculator. All text in English.                       */
/* ============================================================ */
function PendapatanCalculator({
  goldPrice,
  nisab,
  onApplyAmount,
}: {
  goldPrice: number;
  nisab: number;
  onApplyAmount: (v: number) => void;
}) {
  // §Section A — income sources (user-editable, default 0).
  const [gaji, setGaji] = useState(0);          // Basic Salary
  const [elaun, setElaun] = useState(0);        // Allowance
  const [komisyen, setKomisyen] = useState(0);   // Commission
  const [bonus, setBonus] = useState(0);          // Bonus
  const [lainLain, setLainLain] = useState(0);   // Others

  // §Section B — allowed deductions.
  // B.1 Self — fixed at DEDUCTIONS.DIRI_MAX (RM 10,800) per JAWHAR.
  // B.2 Wife — count-based (1–4) × DEDUCTIONS.ISTRI_PER_HEAD.
  const [isteriCount, setIsteriCount] = useState(0);
  // B.3a Dependent children below 18 — count × DEDUCTIONS.ANAK_BAWAH_18.
  const [anakBawahCount, setAnakBawahCount] = useState(0);
  // B.3b Children in higher education (IPT) — count × DEDUCTIONS.ANAK_IPT.
  const [anakIPTCount, setAnakIPTCount] = useState(0);
  // B.4 Contribution to parents — capped at DEDUCTIONS.IBU_BAPA_MAX.
  const [ibuBapa, setIbuBapa] = useState(0);
  // B.5a Basic medical expenses — capped at DEDUCTIONS.RAWATAN_ASAS.
  const [rawatanAsas, setRawatanAsas] = useState(0);
  // B.5b Chronic illness — capped at DEDUCTIONS.RAWATAN_KRONIK per dependent.
  const [rawatanKronikCount, setRawatanKronikCount] = useState(0);
  // B.6 EPF / LTAT actual deduction.
  const [kwsp, setKwsp] = useState(0);
  // B.7 Tabung Haji annual contribution (user-editable, default 0).
  const [tabungHaji, setTabungHaji] = useState(0);

  // §Live computation — no "Calculate" button needed (matches the
  // user-provided code pattern). All results recompute on every render.
  const A_gross = num(gaji) + num(elaun) + num(komisyen) + num(bonus) + num(lainLain);
  const B_self = DEDUCTIONS.DIRI_MAX;
  const B_isteri = Math.min(Math.max(0, isteriCount), DEDUCTIONS.ISTRI_MAX_COUNT) * DEDUCTIONS.ISTRI_PER_HEAD;
  const B_anakBawah = Math.max(0, anakBawahCount) * DEDUCTIONS.ANAK_BAWAH_18;
  const B_anakIPT = Math.max(0, anakIPTCount) * DEDUCTIONS.ANAK_IPT;
  const B_ibuBapa = Math.min(Math.max(0, ibuBapa), DEDUCTIONS.IBU_BAPA_MAX);
  const B_rawatanAsas = Math.min(Math.max(0, rawatanAsas), DEDUCTIONS.RAWATAN_ASAS);
  const B_rawatanKronik = Math.max(0, rawatanKronikCount) * DEDUCTIONS.RAWATAN_KRONIK;
  const B_kwsp = num(kwsp);
  const B_tabungHaji = num(tabungHaji);
  const B_total = B_self + B_isteri + B_anakBawah + B_anakIPT + B_ibuBapa + B_rawatanAsas + B_rawatanKronik + B_kwsp + B_tabungHaji;
  const C_net = A_gross - B_total;
  // §Eligible Zakat Income — only if C >= Nisab (else 0).
  const E_eligible = C_net >= nisab ? C_net : 0;
  // §G = E - F (Tabung Haji). F is part of B above, so G = E here per
  // the user-provided code pattern (Tabung Haji was already in the B
  // deductions row). Annual zakat = 2.5% × G.
  const G_afterTabungHaji = Math.max(0, E_eligible);
  const annualZakat = zakatOf(G_afterTabungHaji);
  const monthlyZakat = annualZakat / 12;

  // §Reset all user inputs to 0 (fixed amounts like B_self are preserved).
  const resetInputs = () => {
    setGaji(0); setElaun(0); setKomisyen(0); setBonus(0); setLainLain(0);
    setIsteriCount(0); setAnakBawahCount(0); setAnakIPTCount(0);
    setIbuBapa(0); setRawatanAsas(0); setRawatanKronikCount(0);
    setKwsp(0); setTabungHaji(0);
  };

  return (
    <div className="mt-1.5 border border-amber-300 bg-amber-50/30 rounded-md p-2.5 space-y-2">
      {/* Title */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h5 className="text-[11px] font-bold text-amber-900">Income Zakat Calculation (Had Kifayah Method)</h5>
          <p className="text-[10px] text-muted-foreground italic mt-0.5">JAWHAR / MAIPk formula - calculate your annual and monthly Zakat Pendapatan.</p>
        </div>
        <button
          onClick={resetInputs}
          title="Reset all fields to 0 (fixed amounts preserved)"
          aria-label="Reset calculator fields"
          className="flex items-center gap-1.5 px-2 h-6 rounded-md border border-amber-300 text-amber-700 hover:bg-amber-100 text-[10px] font-medium flex-shrink-0"
        >
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          Reset
        </button>
      </div>

      {/* §Nisab Threshold — read-only, same value across ALL Zakat calculators.
          Per the restructure spec, this badge sits at the top of every
          calculator. Hover or click to reveal the breakdown modal. */}
      <NisabThresholdBadge nisab={nisab} />

      {/* §A - Income from All Sources (plain text heading, no circles). */}
      <div className="space-y-1">
        <div className="text-[11px] font-bold text-amber-800 border-b border-amber-300 pb-0.5">A. Income from All Sources (Annual)</div>
        <MoneyInput label="Basic Salary" value={gaji} onChange={setGaji} placeholder="0.00" />
        <MoneyInput label="Allowance" value={elaun} onChange={setElaun} placeholder="0.00" />
        <MoneyInput label="Commission" value={komisyen} onChange={setKomisyen} placeholder="0.00" />
        <MoneyInput label="Bonus" value={bonus} onChange={setBonus} placeholder="0.00" />
        <MoneyInput label="Others" value={lainLain} onChange={setLainLain} placeholder="0.00" />
        <ResultBox label="A. Gross Income" value={rm(A_gross)} highlight={A_gross > 0} />
      </div>

      {/* §B - Less Allowed Expenses (plain text heading). */}
      <div className="space-y-1">
        <div className="text-[11px] font-bold text-amber-800 border-b border-amber-300 pb-0.5">B. Less Allowed Expenses</div>
        {/* B.1 Self - fixed at DIRI_MAX. Plain row style, no border/box. */}
        <div className="flex items-center justify-between gap-3 py-0.5">
          <Label className="text-[11px] text-muted-foreground text-left flex-1 min-w-0">1. Self (fixed cap — RM {rm(DEDUCTIONS.DIRI_MAX)}/year)</Label>
          <span className="text-[12px] font-bold font-mono text-amber-900 w-32 text-right">RM {rm(B_self)}</span>
        </div>
        {/* B.2 Wife - count-based × ISTRI_PER_HEAD. Compact 2-row
            layout: row 1 = label + stepper input; row 2 = sum amount
            with the footnote BELOW the amount (right-aligned, inline
            with the stepper input column). */}
        <div className="space-y-0.5 py-0.5">
          <div className="flex items-center justify-between gap-3">
            <Label className="text-[11px] text-muted-foreground text-left flex-1 min-w-0">2. Wife</Label>
            <Input type="number" min={0} max={DEDUCTIONS.ISTRI_MAX_COUNT} step={1} value={isteriCount} onChange={e => setIsteriCount(Math.min(DEDUCTIONS.ISTRI_MAX_COUNT, Math.max(0, Math.floor(Number(e.target.value)))))} className="h-7 text-[11px] w-16 text-right" />
          </div>
          <div className="flex flex-col items-end gap-0">
            <span className="text-[12px] font-bold font-mono text-amber-900">RM {rm(B_isteri)}</span>
            <p className="text-[9px] text-muted-foreground">Max 4 × RM 5,000</p>
          </div>
        </div>
        {/* B.3a Dependent children below 18 — 2-row layout with footnote
            below the amount, inline with the stepper input column. */}
        <div className="space-y-0.5 py-0.5">
          <div className="flex items-center justify-between gap-3">
            <Label className="text-[11px] text-muted-foreground text-left flex-1 min-w-0">3a. Dependent Children (below 18)</Label>
            <Input type="number" min={0} step={1} value={anakBawahCount} onChange={e => setAnakBawahCount(Math.max(0, Math.floor(Number(e.target.value))))} className="h-7 text-[11px] w-16 text-right" />
          </div>
          <div className="flex flex-col items-end gap-0">
            <span className="text-[12px] font-bold font-mono text-amber-900">RM {rm(B_anakBawah)}</span>
            <p className="text-[9px] text-muted-foreground">RM 2,300 per child</p>
          </div>
        </div>
        {/* B.3b Children in higher education — 2-row layout with footnote
            below the amount, inline with the stepper input column. */}
        <div className="space-y-0.5 py-0.5">
          <div className="flex items-center justify-between gap-3">
            <Label className="text-[11px] text-muted-foreground text-left flex-1 min-w-0">3b. Children in Higher Education (IPT)</Label>
            <Input type="number" min={0} step={1} value={anakIPTCount} onChange={e => setAnakIPTCount(Math.max(0, Math.floor(Number(e.target.value))))} className="h-7 text-[11px] w-16 text-right" />
          </div>
          <div className="flex flex-col items-end gap-0">
            <span className="text-[12px] font-bold font-mono text-amber-900">RM {rm(B_anakIPT)}</span>
            <p className="text-[9px] text-muted-foreground">RM 2,800 per child</p>
          </div>
        </div>
        {/* B.4 Contribution to parents */}
        <MoneyInput label={`4. Contribution to Parents (cap RM ${rm(DEDUCTIONS.IBU_BAPA_MAX)})`} value={ibuBapa} onChange={v => setIbuBapa(Math.min(v, DEDUCTIONS.IBU_BAPA_MAX))} placeholder="0.00" />
        {/* B.5a Basic medical expenses */}
        <MoneyInput label={`5a. Basic Medical Expenses (cap RM ${rm(DEDUCTIONS.RAWATAN_ASAS)})`} value={rawatanAsas} onChange={v => setRawatanAsas(Math.min(v, DEDUCTIONS.RAWATAN_ASAS))} placeholder="0.00" />
        {/* B.5b Chronic illness - count × RAWATAN_KRONIK. 2-row layout
            with footnote below the amount, inline with the stepper
            input column. */}
        <div className="space-y-0.5 py-0.5">
          <div className="flex items-center justify-between gap-3">
            <Label className="text-[11px] text-muted-foreground text-left flex-1 min-w-0">5b. Chronic Illness Dependents</Label>
            <Input type="number" min={0} step={1} value={rawatanKronikCount} onChange={e => setRawatanKronikCount(Math.max(0, Math.floor(Number(e.target.value))))} className="h-7 text-[11px] w-16 text-right" />
          </div>
          <div className="flex flex-col items-end gap-0">
            <span className="text-[12px] font-bold font-mono text-amber-900">RM {rm(B_rawatanKronik)}</span>
            <p className="text-[9px] text-muted-foreground">RM 2,400 per person</p>
          </div>
        </div>
        {/* B.6 EPF / LTAT */}
        <MoneyInput label="6. EPF / LTAT (actual deduction)" value={kwsp} onChange={setKwsp} placeholder="0.00" />
        {/* B.7 Tabung Haji */}
        <MoneyInput label="7. Tabung Haji (annual contribution)" value={tabungHaji} onChange={setTabungHaji} placeholder="0.00" />
        <ResultBox label="B. Total Allowed Deductions" value={rm(B_total)} highlight={B_total > 0} />
      </div>

      {/* §Results grid - net income, annual zakat, monthly zakat. All
          read-only auto-calculated fields are plain result rows with the
          label on the left and value on the right (no circles/badges). */}
      <div className="space-y-1 mt-1.5">
        <div className="text-[11px] font-bold text-amber-800 border-b border-amber-300 pb-0.5">Results</div>
        <ResultBox label="C. Net Income (A - B)" value={rm(C_net)} />
        <ResultBox label="D. Nisab Threshold" value={rm(nisab)} />
        <ResultBox label="E. Eligible Zakat Income" value={rm(E_eligible)} highlight={E_eligible > 0} />
        <ResultBox label="Annual Zakat (2.5%)" value={rm(annualZakat)} highlight={annualZakat > 0} />
        <ResultBox label="Monthly Zakat (÷12)" value={rm(monthlyZakat)} highlight={monthlyZakat > 0} />
        <NisabStatus amount={C_net} nisab={nisab} />
      </div>

      {/* §Apply buttons - only enabled when annual zakat > 0 */}
      {annualZakat > 0 && (
        <div className="flex flex-col sm:flex-row gap-1.5 pt-1.5 border-t border-amber-300">
          <Button variant="outline" size="sm" className="text-[10px] h-7 flex-1 border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => onApplyAmount(Number(monthlyZakat.toFixed(2)))}>
            Apply Monthly Amount - RM {rm(monthlyZakat)}
          </Button>
          <Button variant="outline" size="sm" className="text-[10px] h-7 flex-1 border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => onApplyAmount(Number(annualZakat.toFixed(2)))}>
            Apply Annual Amount - RM {rm(annualZakat)}
          </Button>
        </div>
      )}

      {/* §NOTES - translated to English */}
      <div className="p-2 bg-amber-50 border border-amber-200 rounded-md space-y-1">
        <div className="text-[10px] font-bold text-amber-900 mb-0.5">NOTES</div>
        <ol className="text-[10px] text-amber-900 leading-relaxed list-decimal pl-3.5 space-y-0.5">
          <li>The self deduction takes into account a minimum monthly income of RM 900.00 based on the expenditure for the basic needs of an individual.</li>
          <li>Dependent children are allowed a deduction of RM {rm(DEDUCTIONS.ANAK_BAWAH_18)} per person per year, including children who are not yet working, while children still studying at higher-education institutions (IPT) are allowed a deduction of RM {rm(DEDUCTIONS.ANAK_IPT)} per year.</li>
          <li>Deduction is only allowed if there is a contribution to parents, and is limited to RM {rm(DEDUCTIONS.IBU_BAPA_MAX)} per year.</li>
          <li>The deduction for medical treatment is only allowed for oneself and household members up to RM {rm(DEDUCTIONS.RAWATAN_ASAS)}. If the cost of treatment is borne by the employer or takaful, the deduction is not allowed.</li>
          <li>For those with dependants who have chronic health problems, an additional deduction of RM {rm(DEDUCTIONS.RAWATAN_KRONIK)} per year per individual is allowed.</li>
        </ol>
      </div>

      {/* §Contact our Amil / Zakat representative */}
      <AmilContact />
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: SimpananCalculator (Zakat Savings)             */
/*                                                              */
/* Dynamic bank rows. Per the restructure spec — starts with    */
/* ONE row (was 5 pre-filled). Each row has bank name (LEFT) +  */
/* lowest balance RM input (RIGHT) — flex justify-between.     */
/* "+ Add another row" button adds a new row; each row has a    */
/* "remove" (×) button to delete it. Total = sum of all rows;  */
/* if total >= nisab, Zakat = 2.5% of total.                    */
/* ============================================================ */
function SimpananCalculator({ nisab, onApplyAmount }: {
  nisab: number;
  onApplyAmount: (v: number) => void;
}) {
  // §Start with ONE empty row. Per Task 6 — dynamic add/remove so
  // the donor only sees the rows they need.
  const [rows, setRows] = useState([{ name: '', baki: 0 }]);
  const updateRow = (i: number, patch: Partial<{ name: string; baki: number }>) => {
    setRows(prev => prev.map((r, idx) => idx === i ? { ...r, ...patch } : r));
  };
  const addRow = () => setRows(prev => [...prev, { name: '', baki: 0 }]);
  const removeRow = (i: number) => setRows(prev => prev.filter((_, idx) => idx !== i));
  const total = rows.reduce((s, r) => s + num(r.baki), 0);
  const zakat = total >= nisab ? zakatOf(total) : 0;

  return (
    <div className="mt-1.5 border border-amber-300 bg-amber-50/30 rounded-md p-2.5 space-y-2">
      <div>
        <h5 className="text-[11px] font-bold text-amber-900">Savings Zakat Calculator</h5>
        <p className="text-[10px] text-muted-foreground italic mt-0.5">Enter your lowest bank balances for the year. Click "+ Add another row" to add more banks.</p>
      </div>

      {/* §Nisab Threshold — read-only, same value across ALL Zakat calculators. */}
      <NisabThresholdBadge nisab={nisab} />

      <div className="space-y-1.5">
        <div className="text-[11px] font-bold text-amber-800 border-b border-amber-300 pb-0.5">Bank Balances (lowest for the year)</div>
        {rows.map((r, i) => (
          <div key={i} className="flex items-center gap-1.5 p-1.5 border border-amber-200 rounded-md bg-white">
            <span className="text-[10px] text-muted-foreground font-mono w-5 text-center flex-shrink-0">{i + 1}.</span>
            <div className="flex-1 min-w-0">
              <Label className="text-[10px] text-muted-foreground">Bank Name</Label>
              <Input value={r.name} onChange={e => updateRow(i, { name: e.target.value })} className="h-7 text-[11px] mt-0.5" placeholder="e.g. Maybank, CIMB, RHB..." />
            </div>
            <div className="w-36 flex-shrink-0">
              <Label className="text-[10px] text-muted-foreground">Lowest Balance</Label>
              <div className="relative mt-0.5">
                <span className="absolute left-2.5 top-1.5 text-[11px] font-semibold text-muted-foreground pointer-events-none">RM</span>
                <MoneyTextField
                  value={r.baki}
                  onChange={v => updateRow(i, { baki: v })}
                  className="h-7 text-[11px] font-medium pl-8 text-right"
                  placeholder="0.00"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => removeRow(i)}
              disabled={rows.length === 1}
              title={rows.length === 1 ? 'Cannot remove the last row' : 'Remove this row'}
              aria-label="Remove this row"
              className="w-6 h-6 flex items-center justify-center rounded-md border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0 mt-2.5"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addRow}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 border border-dashed border-amber-300 rounded-md text-[10px] font-medium text-amber-700 hover:bg-amber-50"
        >
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          Add another row
        </button>
      </div>
      <div className="space-y-1 mt-1.5">
        <ResultBox label="Total Savings" value={rm(total)} highlight={total > 0} />
        <ResultBox label="Zakat (2.5%)" value={rm(zakat)} highlight={zakat > 0} />
      </div>
      <NisabStatus amount={total} nisab={nisab} />
      {zakat > 0 && (
        <Button variant="outline" size="sm" className="text-[10px] h-7 w-full border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => onApplyAmount(Number(zakat.toFixed(2)))}>
          Apply Zakat Amount - RM {rm(zakat)}
        </Button>
      )}
      <AmilContact />
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: PerniagaanCalculator (Zakat Business)         */
/*                                                              */
/* A. Assets - 6 items (stok, tunai bank, tunai tangan,         */
/*    penghutang, pelaburan, aset dibeli).                      */
/* B. Deductions - 12 items (hutang operasi, hutang lapuk,      */
/*    hutang pembekal, gaji, sewa, takaful, penyelenggaraan,     */
/*    cukai, GST, derma, zakat dibayar, promosi).               */
/* Net = A - B. If net >= nisab, Zakat = 2.5% of net.            */
/* ============================================================ */

/* §Business Zakat Definitions modal — opens when the user clicks
   "View Definitions" inside PerniagaanCalculator. Contains the
   15 BM-to-English translated definitions (each with sub-points
   a, b, c, d) covering assets and deductions used in the
   Business Zakat calculation. */
const BUSINESS_ZAKAT_DEFINITIONS: { n: string; t: string; subs: string[] }[] = [
  {
    n: '1', t: 'Stock Value',
    subs: [
      'a. Finished goods ready for sale.',
      'b. Goods directly involved in the trader\'s business.',
      'c. Raw materials are NOT counted as finished stock.',
      'd. Perishable goods that have expired are not counted for zakat.',
    ],
  },
  {
    n: '2', t: 'Cash in Bank',
    subs: [
      'a. Funds allocated for business only.',
      'b. Money in Islamic or conventional banks is both counted.',
      'c. Bank loans used as business capital are included.',
      'd. Mixed accounts (business + personal) — estimate the ratio; if mostly business, count it as business source.',
    ],
  },
  {
    n: '3', t: 'Cash on Hand',
    subs: [
      'a. Cash held by the trader for business purposes.',
      'b. Cash owed to third parties but still in hand at haul time is still zakatable by the holder.',
    ],
  },
  {
    n: '4', t: 'Receivables',
    subs: [
      'a. Business debts certain to be paid before or after haul period.',
      'b. Debts paid in valuable goods (e.g. gold/silver) must be re-estimated in cash value.',
    ],
  },
  {
    n: '5', t: 'Fixed Deposit (FD)',
    subs: [
      'a. Fixed deposits without pledging — fully owned.',
      'b. Conventional bank FDs — zakat on principal only (dividends deducted first).',
    ],
  },
  {
    n: '6', t: 'Assets Purchased at End of Haul',
    subs: [
      'a. All assets purchased at the end of the haul period, whether to avoid tax or zakat, must be reconsidered.',
      'b. Both movable and immovable assets are included.',
    ],
  },
  {
    n: '7', t: 'Business Operating Bills/Debts',
    subs: [
      'a. Payments to be settled to third parties for business operations (e.g. electricity, water, phone bills).',
      'b. Unpaid amounts before haul ends.',
    ],
  },
  {
    n: '8', t: 'Bad Debts',
    subs: [
      'a. Debts the trader is certain will not be paid in the current year.',
      'b. If the debtor pays that year, it is added back as income.',
    ],
  },
  {
    n: '9', t: 'Supplier Debts (Current)',
    subs: [
      'a. Payments or purchases for business operations not yet settled with suppliers.',
    ],
  },
  {
    n: '10', t: 'Employee Salaries (Current)',
    subs: [
      'a. Employee cost payments throughout the business year including employer SOCSO and EPF contributions.',
    ],
  },
  {
    n: '11', t: 'Shop Rent',
    subs: [
      'a. Rental payments for business premises for the current business year.',
    ],
  },
  {
    n: '12', t: 'Takaful / Insurance',
    subs: [
      'a. Business insurance costs + employee medical insurance.',
    ],
  },
  {
    n: '13', t: 'Maintenance Costs',
    subs: [
      'a. Periodic or non-periodic asset maintenance bills.',
    ],
  },
  {
    n: '14', t: 'Current Year Zakat Already Paid',
    subs: [
      'a. Business income that has been zakatted (e.g. monthly business zakat payments).',
    ],
  },
  {
    n: '15', t: 'Promotion Payments (Current)',
    subs: [
      'a. Purchase of items/advertising for business promotion for the business year.',
    ],
  },
];

function BusinessZakatDefinitionsModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-5 pb-3 flex items-center justify-between border-b">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-700 flex-shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
            </div>
            <div>
              <h3 className="text-sm font-bold">Business Zakat — Asset &amp; Deduction Definitions</h3>
              <p className="text-[11px] text-muted-foreground">Reference guide for the Business Zakat calculation items (15 items).</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-3 text-[11px] leading-relaxed text-muted-foreground">
          <div className="p-3 bg-amber-50/40 border border-amber-200 rounded-lg">
            <p className="text-amber-900">
              <strong>Note:</strong> The following definitions clarify what should and should not be included for each Business Zakat line item. The Business Zakat base is calculated as <strong>Net Working Capital = Total Assets &minus; Total Deductions</strong>. Zakat of 2.5% is payable when the net amount meets or exceeds the Nisab threshold and the haul (one lunar year) condition is satisfied.
            </p>
          </div>
          {BUSINESS_ZAKAT_DEFINITIONS.map(s => (
            <div key={s.n} className="border border-amber-200 rounded-lg p-3">
              <h4 className="text-[12px] font-semibold text-foreground mb-1.5">{s.n}. {s.t}</h4>
              <ul className="pl-4 space-y-1 list-disc text-muted-foreground">
                {s.subs.map((sub, i) => <li key={i}>{sub}</li>)}
              </ul>
            </div>
          ))}
          <div className="pt-2 border-t text-center text-[10px] text-muted-foreground">Reference only — for guidance on your specific circumstances, please contact our Amil.</div>
        </div>
        <div className="p-4 pt-3 border-t flex items-center justify-end">
          <Button variant="outline" size="sm" className="text-[11px] h-8" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}

function PerniagaanCalculator({ nisab, onApplyAmount }: {
  nisab: number;
  onApplyAmount: (v: number) => void;
}) {
  // §A. Assets - 6 items.
  const [asetStok, setAsetStok] = useState(0);
  const [asetTunaiBank, setAsetTunaiBank] = useState(0);
  const [asetTunaiTangan, setAsetTunaiTangan] = useState(0);
  const [asetPenghutang, setAsetPenghutang] = useState(0);
  const [asetPelaburan, setAsetPelaburan] = useState(0);
  const [asetDibeli, setAsetDibeli] = useState(0);
  // §B. Deductions - 12 items.
  const [tolHutangOperasi, setTolHutangOperasi] = useState(0);
  const [tolHutangLapuk, setTolHutangLapuk] = useState(0);
  const [tolHutangPembekal, setTolHutangPembekal] = useState(0);
  const [tolGaji, setTolGaji] = useState(0);
  const [tolSewa, setTolSewa] = useState(0);
  const [tolTakaful, setTolTakaful] = useState(0);
  const [tolSelenggara, setTolSelenggara] = useState(0);
  const [tolCukai, setTolCukai] = useState(0);
  const [tolGST, setTolGST] = useState(0);
  const [tolDerma, setTolDerma] = useState(0);
  const [tolZakatDibayar, setTolZakatDibayar] = useState(0);
  const [tolPromosi, setTolPromosi] = useState(0);
  // §Definitions modal — opened by the "View Definitions" button.
  const [showDefinitions, setShowDefinitions] = useState(false);

  const totalAset = num(asetStok) + num(asetTunaiBank) + num(asetTunaiTangan) + num(asetPenghutang) + num(asetPelaburan) + num(asetDibeli);
  const totalTolakan = num(tolHutangOperasi) + num(tolHutangLapuk) + num(tolHutangPembekal) + num(tolGaji) + num(tolSewa) + num(tolTakaful) + num(tolSelenggara) + num(tolCukai) + num(tolGST) + num(tolDerma) + num(tolZakatDibayar) + num(tolPromosi);
  const net = totalAset - totalTolakan;
  const zakat = net >= nisab ? zakatOf(net) : 0;

  return (
    <div className="mt-1.5 border border-amber-300 bg-amber-50/30 rounded-md p-2.5 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h5 className="text-[11px] font-bold text-amber-900">Business Zakat Calculator</h5>
          <p className="text-[10px] text-muted-foreground italic mt-0.5">Net working capital = Total Assets - Total Deductions.</p>
        </div>
        {/* §View Definitions button — opens the modal with the 15 BM-to-English
            translated definitions (each with sub-points a, b, c, d). */}
        <button
          type="button"
          onClick={() => setShowDefinitions(true)}
          className="flex items-center gap-1.5 px-2 h-6 rounded-md border border-amber-300 text-amber-700 hover:bg-amber-100 text-[10px] font-medium flex-shrink-0"
          title="View definitions for each Business Zakat line item"
        >
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="9" y1="13" x2="15" y2="13" /><line x1="9" y1="17" x2="15" y2="17" /></svg>
          View Definitions
        </button>
      </div>

      {/* §Nisab Threshold — read-only, same value across ALL Zakat calculators. */}
      <NisabThresholdBadge nisab={nisab} />

      <div className="space-y-1">
        <div className="text-[11px] font-bold text-amber-800 border-b border-amber-300 pb-0.5">A. Assets</div>
        <MoneyInput label="1. Stock / Inventory" value={asetStok} onChange={setAsetStok} placeholder="0.00" />
        <MoneyInput label="2. Cash at Bank" value={asetTunaiBank} onChange={setAsetTunaiBank} placeholder="0.00" />
        <MoneyInput label="3. Cash on Hand" value={asetTunaiTangan} onChange={setAsetTunaiTangan} placeholder="0.00" />
        <MoneyInput label="4. Receivables (Debtors)" value={asetPenghutang} onChange={setAsetPenghutang} placeholder="0.00" />
        <MoneyInput label="5. Investments" value={asetPelaburan} onChange={setAsetPelaburan} placeholder="0.00" />
        <MoneyInput label="6. Fixed Assets Purchased" value={asetDibeli} onChange={setAsetDibeli} placeholder="0.00" />
        <ResultBox label="Total Assets (A)" value={rm(totalAset)} highlight={totalAset > 0} />
      </div>
      <div className="space-y-1">
        <div className="text-[11px] font-bold text-amber-800 border-b border-amber-300 pb-0.5">B. Deductions</div>
        <MoneyInput label="1. Operating Payables" value={tolHutangOperasi} onChange={setTolHutangOperasi} placeholder="0.00" />
        <MoneyInput label="2. Bad Debts" value={tolHutangLapuk} onChange={setTolHutangLapuk} placeholder="0.00" />
        <MoneyInput label="3. Supplier Payables" value={tolHutangPembekal} onChange={setTolHutangPembekal} placeholder="0.00" />
        <MoneyInput label="4. Salaries" value={tolGaji} onChange={setTolGaji} placeholder="0.00" />
        <MoneyInput label="5. Rent" value={tolSewa} onChange={setTolSewa} placeholder="0.00" />
        <MoneyInput label="6. Takaful" value={tolTakaful} onChange={setTolTakaful} placeholder="0.00" />
        <MoneyInput label="7. Maintenance" value={tolSelenggara} onChange={setTolSelenggara} placeholder="0.00" />
        <MoneyInput label="8. Tax" value={tolCukai} onChange={setTolCukai} placeholder="0.00" />
        <MoneyInput label="9. GST" value={tolGST} onChange={setTolGST} placeholder="0.00" />
        <MoneyInput label="10. Donations" value={tolDerma} onChange={setTolDerma} placeholder="0.00" />
        <MoneyInput label="11. Zakat Paid" value={tolZakatDibayar} onChange={setTolZakatDibayar} placeholder="0.00" />
        <MoneyInput label="12. Promotion" value={tolPromosi} onChange={setTolPromosi} placeholder="0.00" />
        <ResultBox label="Total Deductions (B)" value={rm(totalTolakan)} highlight={totalTolakan > 0} />
      </div>
      <div className="space-y-1 mt-1.5">
        <ResultBox label="Net (A - B)" value={rm(net)} highlight={net > 0} />
        <ResultBox label="Nisab Threshold" value={rm(nisab)} />
        <ResultBox label="Zakat (2.5%)" value={rm(zakat)} highlight={zakat > 0} />
      </div>
      <NisabStatus amount={net} nisab={nisab} />
      {zakat > 0 && (
        <Button variant="outline" size="sm" className="text-[10px] h-7 w-full border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => onApplyAmount(Number(zakat.toFixed(2)))}>
          Apply Zakat Amount - RM {rm(zakat)}
        </Button>
      )}
      <AmilContact />
      {showDefinitions && <BusinessZakatDefinitionsModal onClose={() => setShowDefinitions(false)} />}
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: KwspCalculator (EPF Zakat)                     */
/*                                                              */
/* Single input - total eligible EPF withdrawal amount. Zakat =  */
/* 2.5% of that amount. No nisab check needed (the withdrawal    */
/* itself is the Zakat-eligible event).                          */
/* ============================================================ */

/* §EPF Zakat Notes modal — opens when the user clicks "View Notes"
   inside KwspCalculator. Contains the 2 numbered notes per the
   restructure spec. */
function EpfZakatNotesModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-5 pb-3 flex items-center justify-between border-b">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-700 flex-shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
            </div>
            <div>
              <h3 className="text-sm font-bold">EPF (KWSP) Zakat — Notes</h3>
              <p className="text-[11px] text-muted-foreground">When to consider EPF savings for Zakat purposes.</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-3 text-[11px] leading-relaxed text-muted-foreground">
          <div className="p-3 bg-amber-50/40 border border-amber-200 rounded-lg">
            <p className="text-amber-900">
              <strong>Important:</strong> The treatment of EPF savings for Zakat purposes depends on whether you have met the full withdrawal criteria. Please review both scenarios below.
            </p>
          </div>
          <div className="border border-amber-200 rounded-lg p-3 space-y-2">
            <h4 className="text-[12px] font-semibold text-foreground">1. Full Withdrawal Criteria Met / Above 55 Years Old</h4>
            <p className="pl-4">
              If you have met the full withdrawal criteria / are above 55 years old, you must consider the <strong>TOTAL amount eligible for withdrawal</strong> from your EPF account, <strong>even if you have not withdrawn it</strong>.
            </p>
            <p className="pl-4 italic text-muted-foreground/80">
              In this scenario, the entire eligible EPF balance becomes Zakat-eligible (subject to the haul and nisab conditions being met on the eligible amount).
            </p>
          </div>
          <div className="border border-amber-200 rounded-lg p-3 space-y-2">
            <h4 className="text-[12px] font-semibold text-foreground">2. Withdrawals Before Meeting the Full Criteria</h4>
            <p className="pl-4">
              Withdrawals before meeting the full criteria: you must consider the <strong>amount withdrawn</strong>, provided the accumulated amount meets the nisab and haul requirements.
            </p>
            <p className="pl-4 italic text-muted-foreground/80">
              Examples of such withdrawals include: buying a house, building a house, monthly housing installments, education, Hajj, etc.
            </p>
          </div>
          <div className="pt-2 border-t text-center text-[10px] text-muted-foreground">Reference only — for guidance on your specific circumstances, please contact our Amil.</div>
        </div>
        <div className="p-4 pt-3 border-t flex items-center justify-end">
          <Button variant="outline" size="sm" className="text-[11px] h-8" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}

function KwspCalculator({ onApplyAmount, nisab }: {
  onApplyAmount: (v: number) => void;
  nisab: number;
}) {
  const [jumlahKeluar, setJumlahKeluar] = useState(0);
  // §Notes modal — opened by the "View Notes" button.
  const [showNotes, setShowNotes] = useState(false);
  const zakat = zakatOf(num(jumlahKeluar));
  return (
    <div className="mt-1.5 border border-amber-300 bg-amber-50/30 rounded-md p-2.5 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h5 className="text-[11px] font-bold text-amber-900">EPF (KWSP) Zakat Calculator</h5>
          <p className="text-[10px] text-muted-foreground italic mt-0.5">Enter the total eligible EPF withdrawal amount. Zakat = 2.5% of that amount.</p>
        </div>
        {/* §View Notes button — opens the modal with the 2 EPF Zakat notes. */}
        <button
          type="button"
          onClick={() => setShowNotes(true)}
          className="flex items-center gap-1.5 px-2 h-6 rounded-md border border-amber-300 text-amber-700 hover:bg-amber-100 text-[10px] font-medium flex-shrink-0"
          title="View notes on when to consider EPF savings for Zakat"
        >
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="9" y1="13" x2="15" y2="13" /><line x1="9" y1="17" x2="15" y2="17" /></svg>
          View Notes
        </button>
      </div>

      {/* §Nisab Threshold — read-only, same value across ALL Zakat calculators.
          Note: EPF Zakat applies to the eligible withdrawn amount regardless
          of the Nisab threshold for other Zakat types, but the threshold is
          still shown here for consistency across all calculators. */}
      <NisabThresholdBadge nisab={nisab} />

      <MoneyInput label="Total Eligible EPF Withdrawal (RM)" value={jumlahKeluar} onChange={setJumlahKeluar} placeholder="0.00" />
      <div className="space-y-1 mt-1.5">
        <ResultBox label="Eligible Withdrawal" value={rm(num(jumlahKeluar))} highlight={jumlahKeluar > 0} />
        <ResultBox label="Zakat (2.5%)" value={rm(zakat)} highlight={zakat > 0} />
      </div>
      {zakat > 0 && (
        <Button variant="outline" size="sm" className="text-[10px] h-7 w-full border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => onApplyAmount(Number(zakat.toFixed(2)))}>
          Apply Zakat Amount - RM {rm(zakat)}
        </Button>
      )}
      <div className="p-2 bg-amber-50 border border-amber-200 rounded-md text-[10px] text-amber-900 leading-relaxed">
        <strong>EPF Zakat note.</strong> Zakat on EPF is payable when savings are withdrawn (either in full or in eligible tranches). The 2.5% rate applies to the eligible withdrawn amount, regardless of the Nisab threshold for other Zakat types.
      </div>
      <AmilContact />
      {showNotes && <EpfZakatNotesModal onClose={() => setShowNotes(false)} />}
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: SahamCalculator (Share Zakat)                 */
/*                                                              */
/* Dynamic share rows. Per the restructure spec — starts with   */
/* ONE row (was 5 pre-filled). Each row has share name + units  */
/* + price + auto-calculated value. Total = sum of all rows;   */
/* if total >= nisab, Zakat = 2.5% of total.                   */
/* ============================================================ */
function SahamCalculator({ nisab, onApplyAmount }: {
  nisab: number;
  onApplyAmount: (v: number) => void;
}) {
  // §Start with ONE empty row. Per Task 6 — dynamic add/remove so
  // the donor only sees the rows they need.
  const [rows, setRows] = useState([{ name: '', units: 0, price: 0 }]);
  const updateRow = (i: number, patch: Partial<{ name: string; units: number; price: number }>) => {
    setRows(prev => prev.map((r, idx) => idx === i ? { ...r, ...patch } : r));
  };
  const addRow = () => setRows(prev => [...prev, { name: '', units: 0, price: 0 }]);
  const removeRow = (i: number) => setRows(prev => prev.filter((_, idx) => idx !== i));
  const values = rows.map(r => num(r.units) * num(r.price));
  const total = values.reduce((s, v) => s + v, 0);
  const zakat = total >= nisab ? zakatOf(total) : 0;

  return (
    <div className="mt-1.5 border border-amber-300 bg-amber-50/30 rounded-md p-2.5 space-y-2">
      <div>
        <h5 className="text-[11px] font-bold text-amber-900">Share Zakat Calculator</h5>
        <p className="text-[10px] text-muted-foreground italic mt-0.5">List your listed shares. Value auto-calculated as units × current price. Click "+ Add another row" to add more shares.</p>
      </div>

      {/* §Nisab Threshold — read-only, same value across ALL Zakat calculators. */}
      <NisabThresholdBadge nisab={nisab} />

      <div className="space-y-1.5">
        <div className="text-[11px] font-bold text-amber-800 border-b border-amber-300 pb-0.5">Shareholdings</div>
        {rows.map((r, i) => (
          <div key={i} className="flex items-center gap-1.5 p-1.5 border border-amber-200 rounded-md bg-white">
            <span className="text-[10px] text-muted-foreground font-mono w-5 text-center flex-shrink-0">{i + 1}.</span>
            <div className="flex-1 min-w-0">
              <Label className="text-[10px] text-muted-foreground">Share Name</Label>
              <Input value={r.name} onChange={e => updateRow(i, { name: e.target.value })} className="h-7 text-[11px] mt-0.5" placeholder="e.g. PETRONAS Chemicals" />
            </div>
            <div className="w-20 flex-shrink-0">
              <Label className="text-[10px] text-muted-foreground">Units</Label>
              <Input type="number" min={0} step="1" value={r.units} onChange={e => updateRow(i, { units: Math.max(0, Number(e.target.value)) })} className="h-7 text-[11px] mt-0.5 text-right" />
            </div>
            <div className="w-24 flex-shrink-0">
              <Label className="text-[10px] text-muted-foreground">Price (RM)</Label>
              <MoneyTextField value={r.price} onChange={v => updateRow(i, { price: v })} className="h-7 text-[11px] mt-0.5 text-right" placeholder="0.00" />
            </div>
            <div className="w-28 flex-shrink-0">
              <Label className="text-[10px] text-muted-foreground">Value (RM)</Label>
              <div className="h-7 mt-0.5 px-2 flex items-center justify-end text-[12px] font-bold font-mono text-amber-900 border border-amber-200 rounded-md bg-amber-50/40">{rm(values[i])}</div>
            </div>
            <button
              type="button"
              onClick={() => removeRow(i)}
              disabled={rows.length === 1}
              title={rows.length === 1 ? 'Cannot remove the last row' : 'Remove this row'}
              aria-label="Remove this row"
              className="w-6 h-6 flex items-center justify-center rounded-md border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0 mt-2.5"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addRow}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 border border-dashed border-amber-300 rounded-md text-[10px] font-medium text-amber-700 hover:bg-amber-50"
        >
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          Add another row
        </button>
      </div>
      <div className="space-y-1 mt-1.5">
        <ResultBox label="Total Share Value" value={rm(total)} highlight={total > 0} />
        <ResultBox label="Zakat (2.5%)" value={rm(zakat)} highlight={zakat > 0} />
      </div>
      <NisabStatus amount={total} nisab={nisab} />
      {zakat > 0 && (
        <Button variant="outline" size="sm" className="text-[10px] h-7 w-full border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => onApplyAmount(Number(zakat.toFixed(2)))}>
          Apply Zakat Amount - RM {rm(zakat)}
        </Button>
      )}
      <AmilContact />
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: EmasPerakCalculator (Gold & Silver Zakat)     */
/*                                                              */
/* This calculator IS the Nisab rate calculator (Task 5).       */
/*   1. The gold price input at the top sets the nisab for ALL  */
/*      donor-facing Zakat calculators (via the shared           */
/*      ZakatContext state in WFContribution - goldPrice prop).  */
/*   2. Nisab display = GOLD_NISAB_GRAMS (85) × goldPrice.       */
/*   3. A. Gold worn (uruf 500g) - Zakat on EXCESS (berat - 500)  */
/*      × harga × 2.5%, only if berat > 500.                     */
/*   4. B. Gold stored (uruf 85g) - Zakat on FULL value × 2.5%,  */
/*      only if berat >= 85.                                      */
/*   5. C. Silver (uruf 595g) - Zakat on EXCESS (berat - 595)    */
/*      × harga × 2.5%, only if berat > 595.                     */
/*                                                              */
/* The 21-day JAWHAR gold-rate table stays in the backend       */
/* (already implemented in the "Nisab Rate Configuration"       */
/* section). The frontend reads the final nisab value.           */
/* Saturday/Sunday rates are NA (not included in the 21 business */
/* day calculation).                                            */
/* ============================================================ */
function EmasPerakCalculator({
  goldPrice,
  onGoldPriceChange,
  nisab,
  onApplyAmount,
}: {
  goldPrice: number;
  onGoldPriceChange: (v: number) => void;
  nisab: number;
  onApplyAmount: (v: number) => void;
}) {
  // §Per Task 6 — dynamic rows for each gold/silver category. Each
  // row has a description (e.g. "Ring", "Bracelet") + weight in
  // grams. Category subtotal = sum of row weights; zakat is then
  // computed on the subtotal using the formula for that category.
  const [emasDipakaiRows, setEmasDipakaiRows] = useState([{ name: '', berat: 0 }]);
  const [emasDisimpanRows, setEmasDisimpanRows] = useState([{ name: '', berat: 0 }]);
  const [perakRows, setPerakRows] = useState([{ name: '', berat: 0 }]);

  const updateRow = <T,>(setter: Dispatch<SetStateAction<T[]>>, i: number, patch: Partial<T>) =>
    setter((prev: T[]) => prev.map((r, idx) => idx === i ? { ...r, ...patch } : r));
  const addRow = <T,>(setter: Dispatch<SetStateAction<T[]>>, blank: T) =>
    setter((prev: T[]) => [...prev, blank]);
  const removeRow = <T,>(setter: Dispatch<SetStateAction<T[]>>, i: number) =>
    setter((prev: T[]) => prev.filter((_, idx) => idx !== i));

  const emasDipakaiBerat = emasDipakaiRows.reduce((s, r) => s + num(r.berat), 0);
  const emasDisimpanBerat = emasDisimpanRows.reduce((s, r) => s + num(r.berat), 0);
  const perakBerat = perakRows.reduce((s, r) => s + num(r.berat), 0);

  // §Zakat computations per user-provided code:
  //   A. Gold worn - zakat on EXCESS over uruf (500g).
  //   B. Gold stored - zakat on FULL value (uruf = 85g = nisab threshold;
  //      zakat only applies if berat >= 85).
  //   C. Silver - zakat on EXCESS over uruf (595g).
  const emasDipakaiExcess = Math.max(0, emasDipakaiBerat - URUF_EMAS_DIPAKAI);
  const emasDipakaiZakat = emasDipakaiExcess > 0 ? emasDipakaiExcess * goldPrice * KADAR_ZAKAT : 0;
  const emasDisimpanEligible = emasDisimpanBerat >= GOLD_NISAB_GRAMS ? emasDisimpanBerat : 0;
  const emasDisimpanZakat = emasDisimpanEligible > 0 ? emasDisimpanEligible * goldPrice * KADAR_ZAKAT : 0;
  const perakExcess = Math.max(0, perakBerat - URUF_PERAK);
  const perakZakat = perakExcess > 0 ? perakExcess * goldPrice * KADAR_ZAKAT : 0;
  const totalZakat = emasDipakaiZakat + emasDisimpanZakat + perakZakat;

  // §Reusable row renderer for a gold/silver category.
  const renderRowList = (
    rows: { name: string; berat: number }[],
    setter: Dispatch<SetStateAction<{ name: string; berat: number }[]>>,
    label: string
  ) => (
    <div className="space-y-1.5">
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-1.5 p-1.5 border border-amber-200 rounded-md bg-white">
          <span className="text-[10px] text-muted-foreground font-mono w-5 text-center flex-shrink-0">{i + 1}.</span>
          <div className="flex-1 min-w-0">
            <Label className="text-[10px] text-muted-foreground">{label} Description</Label>
            <Input value={r.name} onChange={e => updateRow(setter, i, { name: e.target.value })} className="h-7 text-[11px] mt-0.5" placeholder={`e.g. Ring, Bracelet, Necklace...`} />
          </div>
          <div className="w-32 flex-shrink-0">
            <Label className="text-[10px] text-muted-foreground">Weight (g)</Label>
            <Input type="number" min={0} step="0.001" value={r.berat} onChange={e => updateRow(setter, i, { berat: Math.max(0, Number(e.target.value)) })} className="h-7 text-[11px] mt-0.5 text-right" />
          </div>
          <button
            type="button"
            onClick={() => removeRow(setter, i)}
            disabled={rows.length === 1}
            title={rows.length === 1 ? 'Cannot remove the last row' : 'Remove this row'}
            aria-label="Remove this row"
            className="w-6 h-6 flex items-center justify-center rounded-md border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0 mt-2.5"
          >
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => addRow(setter, { name: '', berat: 0 })}
        className="w-full flex items-center justify-center gap-1.5 py-1.5 border border-dashed border-amber-300 rounded-md text-[10px] font-medium text-amber-700 hover:bg-amber-50"
      >
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
        Add another row
      </button>
    </div>
  );

  return (
    <div className="mt-1.5 border border-amber-300 bg-amber-50/30 rounded-md p-2.5 space-y-2">
      <div>
        <h5 className="text-[11px] font-bold text-amber-900">Gold &amp; Silver Zakat Calculator</h5>
        <p className="text-[10px] text-muted-foreground italic mt-0.5">The gold price below sets the Nisab threshold for ALL Zakat calculators (Pendapatan, Simpanan, Perniagaan, Saham). Saturday and Sunday rates are NA - only 21 business days are used for the JAWHAR monthly average.</p>
        {/* §Pure gold weight note — per the restructure spec. Reminds the
            donor to exclude non-gold components (metals, stones, finishing)
            when entering the weight for each gold item. */}
        <div className="mt-1 p-1.5 border border-amber-300 bg-amber-50/60 rounded-md text-[10px] text-amber-900 leading-relaxed flex items-start gap-1.5">
          <svg className="w-3 h-3 flex-shrink-0 mt-0.5 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
          <span><strong>Important:</strong> Enter the weight of <strong>pure gold only</strong>. Do not include the weight of other metals, gemstones, or decorative finishing.</span>
        </div>
      </div>

      {/* §Nisab Threshold — read-only, same value across ALL Zakat calculators. */}
      <NisabThresholdBadge nisab={nisab} />

      {/* §Gold price input — sets the shared goldPrice state which
          drives the nisab for ALL calculators. Kept editable per the
          existing Task 5 design so the donor can override the JAWHAR
          monthly average if needed. */}
      <div className="flex items-center justify-between gap-3 py-0.5">
        <Label className="text-[11px] text-muted-foreground text-left flex-1 min-w-0">Gold Price per Gram (editable — drives Nisab for all calculators)</Label>
        <div className="relative w-40 flex-shrink-0">
          <span className="absolute left-2.5 top-1.5 text-[11px] font-semibold text-muted-foreground pointer-events-none">RM</span>
          <MoneyTextField
            value={goldPrice}
            onChange={onGoldPriceChange}
            className="h-7 text-[11px] font-semibold pl-8 text-right border-amber-400 focus:border-amber-500"
            placeholder="0.00"
          />
        </div>
      </div>

      {/* §A. Gold worn (dipakai) - uruf 500g, zakat on excess */}
      <div className="space-y-1">
        <div className="text-[11px] font-bold text-amber-800 border-b border-amber-300 pb-0.5">A. Gold Worn (Uruf {URUF_EMAS_DIPAKAI}g — Zakat on excess)</div>
        {renderRowList(emasDipakaiRows, setEmasDipakaiRows, 'Gold Worn Item')}
        <ResultBox label={`Total weight (excess over ${URUF_EMAS_DIPAKAI}g)`} value={`${rm(emasDipakaiBerat)} g  →  ${rm(emasDipakaiExcess)} g`} />
        <ResultBox label="Zakat (2.5% × excess × price)" value={rm(emasDipakaiZakat)} highlight={emasDipakaiZakat > 0} />
        {emasDipakaiBerat > 0 && emasDipakaiBerat <= URUF_EMAS_DIPAKAI && (
          <p className="text-[10px] text-amber-700 italic">Total weight is at or below the uruf threshold ({URUF_EMAS_DIPAKAI}g). No Zakat on worn gold.</p>
        )}
      </div>

      {/* §B. Gold stored (disimpan) - uruf 85g, zakat on FULL value */}
      <div className="space-y-1">
        <div className="text-[11px] font-bold text-amber-800 border-b border-amber-300 pb-0.5">B. Gold Stored (Uruf {GOLD_NISAB_GRAMS}g — Zakat on full value if &gt;= nisab)</div>
        {renderRowList(emasDisimpanRows, setEmasDisimpanRows, 'Gold Stored Item')}
        <ResultBox label={`Total weight (eligible if &gt;= ${GOLD_NISAB_GRAMS}g)`} value={`${rm(emasDisimpanBerat)} g  →  ${rm(emasDisimpanEligible)} g`} />
        <ResultBox label="Zakat (2.5% × weight × price)" value={rm(emasDisimpanZakat)} highlight={emasDisimpanZakat > 0} />
        {emasDisimpanBerat > 0 && emasDisimpanBerat < GOLD_NISAB_GRAMS && (
          <p className="text-[10px] text-red-700 italic">Stored gold weight is below the Nisab threshold ({GOLD_NISAB_GRAMS}g). No Zakat on stored gold.</p>
        )}
      </div>

      {/* §C. Silver - uruf 595g, zakat on excess */}
      <div className="space-y-1">
        <div className="text-[11px] font-bold text-amber-800 border-b border-amber-300 pb-0.5">C. Silver (Uruf {URUF_PERAK}g — Zakat on excess)</div>
        {renderRowList(perakRows, setPerakRows, 'Silver Item')}
        <ResultBox label={`Total weight (excess over ${URUF_PERAK}g)`} value={`${rm(perakBerat)} g  →  ${rm(perakExcess)} g`} />
        <ResultBox label="Zakat (2.5% × excess × price)" value={rm(perakZakat)} highlight={perakZakat > 0} />
        {perakBerat > 0 && perakBerat <= URUF_PERAK && (
          <p className="text-[10px] text-amber-700 italic">Silver weight is at or below the uruf threshold ({URUF_PERAK}g). No Zakat on silver.</p>
        )}
      </div>

      <div className="space-y-1 mt-1.5">
        <ResultBox label="Total Gold & Silver Zakat" value={rm(totalZakat)} highlight={totalZakat > 0} />
        <div className="p-1.5 border border-amber-200 rounded-md bg-amber-50/40 text-[10px] text-amber-900 leading-relaxed">
          <strong>Nisab for Gold/Silver Zakat</strong> is calculated per-type (gold worn &gt;= 500g uruf, gold stored &gt;= 85g nisab, silver &gt;= 595g uruf). The shared Nisab threshold of RM {rm(nisab)} applies to other Zakat types (Savings, Business, Shares, EPF, Earnings).
        </div>
      </div>

      {totalZakat > 0 && (
        <Button variant="outline" size="sm" className="text-[10px] h-7 w-full border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => onApplyAmount(Number(totalZakat.toFixed(2)))}>
          Apply Zakat Amount - RM {rm(totalZakat)}
        </Button>
      )}

      {/* §Contact our Amil / Zakat representative */}
      <AmilContact heading="For clarity or guidance on your Gold & Silver Zakat, contact our Amil or Zakat representative:" />
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: LivestockCalculator (Zakat Ternakan / Saimah)  */
/*                                                              */
/* Per Task 4 — replaces the old "coming soon" placeholder.     */
/* Tab switcher (Camels | Cattle | Goats/Sheep, default Goats).  */
/* Number input + Calculate button + result panel + collapsible */
/* Nisab reference table per animal type.                       */
/*                                                              */
/* Livestock Zakat is paid IN KIND (in animals), so unlike the  */
/* other calculators this one does NOT call onApplyAmount —     */
/* the donor reviews the due amount and enters the cash         */
/* equivalent (payable to the Amil) in the MYR field below.     */
/* Calculation logic lives in the top-level helpers             */
/* calcGoatsSheep / calcCattle / calcCamels.                    */
/* ============================================================ */
function LivestockCalculator() {
  const [tab, setTab] = useState<'goats' | 'cattle' | 'camels'>('goats');
  const [count, setCount] = useState<string>('');
  const [result, setResult] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  // §Tabs — Goats / Sheep is the default per spec. Each tab carries
  // its own inline-SVG icon (no emojis per spec).
  const tabs: { v: 'goats' | 'cattle' | 'camels'; l: string; icon: ReactNode }[] = [
    { v: 'camels', l: 'Camels', icon: CAMEL_ICON },
    { v: 'cattle', l: 'Cattle', icon: CATTLE_ICON },
    { v: 'goats',  l: 'Goats / Sheep', icon: GOAT_ICON },
  ];

  const animalLabel = tab === 'goats' ? 'Goats/Sheep' : tab === 'cattle' ? 'Cattle' : 'Camels';

  // §Nisab reference table rows per animal type — kept in sync
  //   with the top-level calc helpers.
  const tableRows: [string, string][] = tab === 'goats' ? [
    ['1–39', 'Nothing due'],
    ['40–120', '1 goat'],
    ['121–200', '2 goats'],
    ['201–300', '3 goats'],
    ['301–400', '4 goats'],
  ] : tab === 'cattle' ? [
    ['1–29', 'Nothing due'],
    ['30–39', "1 tabi' (1-year-old calf)"],
    ['40–59', '1 musinn (2-year-old calf)'],
    ['60–69', "2 tabi'"],
    ['70–79', "1 musinn + 1 tabi'"],
    ['80–89', '2 musinn'],
    ['90–99', "3 tabi'"],
    ['100–109', "3 tabi' + 1 musinn (pattern continues)"],
  ] : [
    ['1–4', 'Nothing due'],
    ['5–9', '1 goat'],
    ['10–14', '2 goats'],
    ['15–19', '3 goats'],
    ['20–24', '4 goats'],
    ['25–35', '1 bint makhad (1-year-old she-camel)'],
    ['36–45', '1 bint labun (2-year-old she-camel)'],
    ['46–60', '1 hiqqah (3-year-old she-camel)'],
    ['61–75', "1 jadh'ah (4-year-old she-camel)"],
  ];

  const calculate = () => {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    if (tab === 'goats') {
      setResult(calcGoatsSheep(n));
    } else if (tab === 'cattle') {
      setResult(calcCattle(n));
    } else {
      setResult(calcCamels(n));
    }
  };

  // §Reference market value — used as a starting example for the cash
  //   equivalent calculation. Per the restructure spec 8a — the
  //   donor enters the actual cash equivalent (current market value
  //   of the animal(s) due) in the MYR amount field below the
  //   calculator. The field defaults to 0 (empty, editable).
  const [marketValuePerAnimal, setMarketValuePerAnimal] = useState(0);

  return (
    <div className="mt-1.5 border border-amber-300 bg-amber-50/30 rounded-md p-2.5 space-y-2">
      <div>
        <h5 className="text-[11px] font-bold text-amber-900">Livestock Zakat Calculator</h5>
        <p className="text-[10px] text-muted-foreground italic mt-0.5">Zakat on livestock (Saimah) — goats, cattle, and camels that graze freely for most of the year.</p>
        {/* §Per the restructure spec 8b — note that the cash equivalent
            the donor enters in the amount field below is based on the
            current market day rate for the animal type. */}
        <div className="mt-1 p-1.5 border border-amber-300 bg-amber-50/60 rounded-md text-[10px] text-amber-900 leading-relaxed flex items-start gap-1.5">
          <svg className="w-3 h-3 flex-shrink-0 mt-0.5 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
          <span><strong>Note:</strong> Zakat rate is 2.5% of the eligible amount. Enter the Zakat amount payable for the Livestock Zakat type. The amount is based on the animal type. Enter the current market value of the animal(s) due.</span>
        </div>
      </div>

      {/* §Tab switcher — Goats / Sheep is the default active tab. */}
      <div className="grid grid-cols-3 gap-1.5">
        {tabs.map(t => (
          <button
            key={t.v}
            type="button"
            onClick={() => { setTab(t.v); setResult(null); }}
            className={`flex flex-col items-center justify-center gap-1 p-1.5 rounded-md border transition-all ${tab === t.v ? 'border-amber-500 bg-amber-100 text-amber-900' : 'border-amber-200 text-amber-700 hover:bg-amber-50'}`}
          >
            {t.icon}
            <span className="text-[10px] font-semibold">{t.l}</span>
          </button>
        ))}
      </div>

      {/* §Number input — large, centered. type="number" per spec. */}
      <div>
        <Label className="text-[10px] text-muted-foreground block mb-1">Number of {animalLabel}</Label>
        <Input
          type="number"
          min={0}
          step={1}
          value={count}
          onChange={e => setCount(e.target.value)}
          className="h-10 text-[14px] font-semibold text-center"
          placeholder="e.g. 35"
        />
        <p className="text-[10px] text-muted-foreground italic mt-1">Only enter animals that graze freely for most of the year (Saimah). Goats and sheep may be counted together.</p>
      </div>

      {/* §Reference market value (editable) — the donor enters the
          current market value of the animal(s) due. Defaults to 0
          (empty, editable) per the restructure spec. */}
      <div>
        <Label className="text-[10px] text-muted-foreground block mb-1">Reference Market Value per Animal (editable)</Label>
        <div className="relative">
          <span className="absolute left-2.5 top-1.5 text-[11px] font-semibold text-muted-foreground pointer-events-none">RM</span>
          <MoneyTextField
            value={marketValuePerAnimal}
            onChange={setMarketValuePerAnimal}
            className="h-7 text-[11px] font-medium pl-8 text-right"
            placeholder="0.00"
          />
        </div>
      </div>

      {/* §Calculate button */}
      <Button
        type="button"
        onClick={calculate}
        className="w-full h-9 bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-semibold border-amber-500"
      >
        Calculate Zakat
      </Button>

      {/* §Result panel — plain result row with label on the LEFT and the
          calculated Zakat due value on the RIGHT (no circles/badges). */}
      {result && (
        <div className={`p-1.5 border rounded-md flex items-center justify-between gap-2 ${result === 'Nothing due' ? 'border-emerald-300 bg-emerald-50/60' : 'border-amber-400 bg-amber-50/80'}`}>
          <div className="text-[10px] font-medium text-foreground text-left">Zakat Due ({animalLabel})</div>
          <div className={`text-[11px] font-mono font-bold text-right ${result === 'Nothing due' ? 'text-emerald-900' : 'text-amber-900'}`}>{result}</div>
        </div>
      )}

      {/* §Note per spec — "For higher counts, the calculator result remains accurate." */}
      <p className="text-[10px] text-muted-foreground italic text-center">For higher counts, the calculator result remains accurate.</p>

      {/* §Collapsible Nisab reference table — toggle button. */}
      <div>
        <button
          type="button"
          onClick={() => setShowTable(s => !s)}
          className="w-full flex items-center justify-between gap-2 p-1.5 border border-amber-200 rounded-md text-[10px] font-medium text-amber-800 hover:bg-amber-50"
        >
          <span>Nisab Reference Table — {animalLabel}</span>
          <svg className={`w-3 h-3 transition-transform ${showTable ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
        </button>
        {showTable && (
          <div className="mt-1 border border-amber-200 rounded-md overflow-hidden">
            <table className="w-full text-[10px]">
              <thead>
                <tr className="bg-amber-100 text-amber-900">
                  <th className="text-left p-1.5 font-semibold">Number of {animalLabel}</th>
                  <th className="text-left p-1.5 font-semibold">Zakat Due</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, i) => (
                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-amber-50/30'}>
                    <td className="p-1.5 text-foreground font-medium">{row[0]}</td>
                    <td className="p-1.5 text-muted-foreground">{row[1]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* §Contact Amil — same footer pattern as the other calculators. */}
      <AmilContact heading="For clarity or guidance on your Livestock Zakat, contact our Amil or Zakat representative:" />
    </div>
  );
}


/* DirectDebitTCModal — bilingual EN/BM, language toggle, download, print */
function DirectDebitTCModal({ onClose }: { onClose: () => void }) {
  const [lang, setLang] = useState({ code: 'en', label: 'English' });
  const [langOpen, setLangOpen] = useState(false);
  const langs = [{ code: 'en', label: 'English' }, { code: 'bm', label: 'Bahasa Melayu' }];

  const sections = [
    {
      n: '1', t: 'Definitions / Definisi',
      e: [
        '“Account” refers to any one or more accounts (current account, savings account, card account) which the Account Holder opens and maintains with the Bank.',
        '“Account Holder” refers to an individual (single or joint account), sole proprietorship, partnership, company or entity named in the Direct Debit Authorization form who applies for the Direct Debit Service with the Bank.',
        '“Bank” refers to the Account Holder\'s financial institution which maintains the Account Holder\'s Account for the purposes of facilitating the Direct Debit collection in accordance with the Account Holder\'s Payment/Deduction Instruction.',
        '“Corporation” refers to a company, private entity, private corporation, public corporation or government body incorporated and registered in Malaysia that subscribes to the Direct Debit Service.',
        '“Direct Debit Authorization” refers to the authorization or mandate given by the Account Holder to the Corporation and Bank to initiate the Direct Debit collection directly from the Account Holder\'s current account, savings account or card account.',
        '“Direct Debit Operator” refers to Payments Network Malaysia Sdn. Bhd. (PayNet).',
        '“Direct Debit Service” refers to the service provided by Direct Debit Operator for the collection of payments directly from the Account Holder\'s Account in accordance with Payment/Deduction Instruction received from the Corporation.',
        '“Payment/Deduction Instruction” refers to an instruction given by the Corporation to its Bank to arrange for a specified amount of funds to be collected from the Account Holder\'s Account in accordance with the authorisation provided by Account Holder when subscribing to the Direct Debit Service.',
        '“Registered Holder” refers to the name of the person/company who subscribes to a specific service with the Corporation.',
        '“Terms and Conditions” refers to the terms and conditions of the Direct Debit Service between the Account Holder and the Bank as specified in the Direct Debit Authorization form.',
      ],
      b: [
        '“Akaun” merujuk kepada mana-mana satu atau lebih dari satu akaun (akaun semasa, akaun simpanan, akaun kad) yang dibuka dan diuruskan oleh Pemegang Akaun dengan Bank.',
        '“Pemegang Akaun” merujuk kepada individu (akaun tunggal atau bersama), pemilik tunggal, perkongsian, syarikat atau entiti yang dinamakan dalam Borang Kebenaran Direct Debit untuk Perkhidmatan Direct Debit dengan Bank.',
        '“Bank” merujuk kepada institusi kewangan Pemegang Akaun yang mengendalikan Akaun milik Pemegang Akaun bagi tujuan urusan kutipan Direct Debit berdasarkan Arahan Pembayaran/Arahan Pemotongan dari Pemegang Akaun.',
        '“Syarikat” merujuk kepada sebuah syarikat, entiti swasta, syarikat swasta, perbadanan awam atau badan kerajaan yang ditubuh dan didaftarkan di Malaysia dan melanggan kepada Perkhidmatan Direct Debit.',
        '“Kebenaran Direct Debit” merujuk kepada kebenaran atau mandat yang diberikan oleh Pemegang Akaun kepada pihak Syarikat dan Bank untuk pengurusan kutipan Direct Debit secara terus dari akaun semasa, akaun simpanan dan/atau akaun kad milik Pemegang Akaun.',
        '“Pengendali Direct Debit” merujuk kepada Payments Network Malaysia Sdn. Bhd. (PayNet).',
        '“Perkhidmatan Direct Debit” merujuk kepada perkhidmatan yang disediakan oleh Pengendali Direct Debit untuk kutipan pembayaran-pembayaran secara terus dari Akaun milik Pemegang Akaun mengikut Arahan Pembayaran/Arahan Pemotongan yang diterima oleh pihak Syarikat.',
        '“Arahan Pembayaran/Arahan Pemotongan” merujuk kepada arahan yang diberikan oleh pihak Syarikat kepada pihak Bank bagi menguruskan kutipan sejumlah dana yang tertentu dari Akaun milik Pemegang Akaun berdasarkan kebenaran yang telah diberikan oleh Pemegang Akaun apabila melanggan kepada Perkhidmatan Direct Debit.',
        '“Pemegang Berdaftar” merujuk kepada nama Individu/syarikat yang melanggan kepada perkhidmatan tertentu dengan pihak Syarikat.',
        '“Terma dan Syarat” merujuk kepada terma dan syarat Perkhidmatan Direct Debit antara Pemegang Akaun dengan pihak Bank seperti yang dinyatakan di dalam Borang Kebenaran Direct Debit.',
      ],
    },
    {
      n: '2', t: 'Account Holder Declaration / Deklarasi Pemegang Akaun',
      e: [
        '2.1 The Account Holder declares that all information provided in the Direct Debit Authorization form is accurate, true and correct to the best of the Account Holder\'s knowledge and the Account Holder is aware of the content and the scope of the Direct Debit Service provided.',
        '2.2 The Account Holder shall ensure and undertakes that the Direct Debit Authorization form is not provided with fraudulent intent or by any person acting on behalf of the Account Holder.',
        '2.3 The Account Holder has read and understood and agrees to be bound by the Terms and Conditions as specified herein.',
      ],
      b: [
        '2.1 Pemegang Akaun mengisytiharkan bahawa semua maklumat yang diberikan di dalam Borang Kebenaran Debit Direct adalah tepat, benar dan betul di dalam pengetahuan Pemegang Akaun dan Pemegang Akaun sedar dengan kandungan dan skop Perkhidmatan Direct Debit yang disediakan.',
        '2.2 Pemegang Akaun hendaklah memastikan dan beraku janji bahawa Borang Kebenaran Direct Debit yang diberikan tidak mengandungi sebarang unsur penipuan atau oleh mana-mana individu yang bertindak bagi pihak Pemegang Akaun.',
        '2.3 Pemegang Akaun telah membaca, memahami dan bersetuju untuk terikat dengan Terma dan Syarat ini.',
      ],
    },
    {
      n: '3', t: 'Account Holder Obligations / Kewajipan Pemegang Akaun',
      e: [
        '3.1 The Account Holder is responsible: (i) to ensure that the name of the Registered Holder stated in the bill corresponds with name in the Corporation\'s record; (ii) to ensure sufficient funds in its Account for the Bank to act in accordance with the Payment/Deduction Instruction when it is due; (iii) to settle any outstanding amounts directly with the Corporation in the event the Payment/Deduction Instruction could not be affected due to situations including, but not limited to, the Payment/Deduction Instruction exceeds the Account Holder\'s Account limit amount or frequency; (iv) to ensure that the Direct Debit Service is not used for any unlawful activity including but not limited to, online betting and/or gambling activities.',
        '3.2 If the Account Holders Account is overdrawn due to insufficient funds: (i) a fee and/or interest may be charged to the Account Holder\'s Account by the Bank; (ii) for future Payment/Deduction Instruction, the Account Holder agrees and authorises the Bank to re-attempt to debit the amount due from the Account Holder\'s Account on any other date(s) subject to further instruction(s) from the Corporation.',
      ],
      b: [
        '3.1 Pemegang Akaun adalah bertanggungjawab: (i) untuk memastikan bahawa nama Pemegang Berdaftar yang dinyatakan dalam bil adalah bertepatan dengan nama dalam rekod pihak Syarikat; (ii) untuk memastikan dana yang mencukupi di dalam Akaun untuk membolehkan pihak Bank mengambil tindakan berdasarkan Arahan Pembayaran/Arahan Pemotongan apabila telah tiba masanya; (iii) untuk menyelesaikan sebarang jumlah tertunggak terus dengan pihak Syarikat apabila Arahan Pembayaran/Arahan Pemotongan tidak boleh dilaksanakan disebabkan keadaan tertentu termasuk, tetapi tidak terhad kepada, Arahan Pembayaran/Arahan Pemotongan telah melebihi jumlah had atau kekerapan yang dibenarkan oleh Akaun milik Pemegang Akaun; (iv) untuk memastikan bahawa Perkhidmatan Direct Debit tidak digunakan untuk sebarang aktiviti yang menyalahi undang-undang termasuk, tetapi tidak terhad kepada, pertaruhan atas talian dan/atau aktiviti perjudian.',
        '3.2 Jika Akaun Pemegang Akaun dikeluarkan melebihi had disebabkan dana yang tidak mencukupi: (i) sebarang bayaran dan/atau faedah boleh dikenakan kepada Akaun milik Pemegang Akaun dengan pihak Bank; (ii) untuk sebarang Arahan Pembayaran/Arahan Pemotongan bagi masa yang akan datang, Pemegang Akaun bersetuju dan membenarkan pihak Bank mencuba kembali untuk mendebitkan amaun yang perlu dibayar dari Akaun milik Pemegang Akaun pada sebarang tarikh lain tertakluk kepada arahan daripada pihak Syarikat.',
      ],
    },
    {
      n: '4', t: 'Bank\'s Obligations / Kewajipan Pihak Bank',
      e: [
        '4.1 The Bank shall be authorised to collect the Direct Debit payment(s) from the Account Holder\'s Account upon receiving the Payment/Deduction Instruction from the Corporation.',
        '4.2 Where there are available funds in the Account Holder\'s Account, but the total funds available in the Account is insufficient to pay for all the Payment/Deduction Instruction(s): (i) the Bank may, in its absolute discretion, decide not to proceed with the Payment/Deduction Instruction(s) and the Bank shall be under no obligation to notify or provide any reason to the Account Holder; (ii) the Bank may, in its absolute discretion, decide to proceed with the Payment/Deduction Instruction(s) and the Bank shall determine the order of priority of the Payment/Deduction Instruction(s) as the Bank deems fit.',
      ],
      b: [
        '4.1 Pihak Bank telah diberi kuasa untuk mengutip sebarang pembayaran Direct Debit dari Akaun milik Pemegang Akaun setelah menerima Arahan Pembayaran/Arahan Pemotongan daripada pihak Syarikat.',
        '4.2 Apabila terdapat dana di dalam Akaun milik Pemegang Akaun, tetapi jumlah dana yang ada di dalam Akaun tersebut tidak mencukupi untuk membayar semua Arahan Pembayaran/Arahan Pemotongan: (i) pihak Bank boleh, mengikut budi bicara mutlaknya, membuat keputusan untuk tidak meneruskan dengan Arahan Pembayaran/Arahan Pemotongan dan pihak Bank tidak akan mempunyai sebarang kewajipan untuk memaklumkan atau memberikan apa-apa alasan kepada Pemegang Akaun; (ii) pihak Bank boleh, mengikut budi bicara mutlaknya, membuat keputusan untuk meneruskan Arahan Pembayaran/Arahan Pemotongan dan pihak Bank akan menentukan susunan keutamaan Arahan Pembayaran/Arahan Pemotongan yang difikirkan sesuai oleh pihak Bank.',
      ],
    },
    {
      n: '5', t: 'Charges / Caj',
      e: ['5.1 The Bank reserves the right to levy a service charge for each successful Direct Debit Service transaction. The Bank also reserves the right to vary such charges from time to time or impose other charges as deemed appropriate in providing the Direct Debit Service upon giving the Account Holder twenty-one (21) calendar day\'s prior notice. Such variation or the imposition of additional charges shall be displayed at the Bank\'s premises or the Bank\'s website.'],
      b: ['5.1 Pihak Bank berhak untuk mengenakan sebarang caj perkhidmatan bagi setiap transaksi Perkhidmatan Direct Debit yang berjaya. Pihak Bank juga berhak untuk mengubah caj tersebut dari semasa ke semasa atau mengenakan sebarang caj lain yang dianggap sesuai dalam menyediakan Perkhidmatan Direct Debit setelah memberi notis selama dua puluh satu (21) hari kalendar kepada Pemegang Akaun. Apa-apa pengubahsuaian atau pengenaan caj tambahan hendaklah dinyatakan di premis atau laman web pihak Bank.'],
    },
    {
      n: '6', t: 'Liability / Liabiliti',
      e: ['6.1 To the fullest extent permitted by Law, the Bank and the Direct Debit Operator shall not be held responsible or liable to the Account Holder or any third party for any claims, loss, damages, cost and expenses (including without limitation any direct, indirect, consequential, incidental loss or damage) arising out of or resulting from any negligent and/or fraudulent act and/or wilful default to this term and condition by the Account Holder.'],
      b: ['6.1 Setakat yang dibenarkan oleh Undang-Undang, pihak Bank dan Pengendali Direct Debit tidak akan bertanggungjawab atau bertanggungan kepada Pemegang Akaun atau mana-mana pihak ketiga di atas sebarang tuntutan, kerugian, kerosakan, kos dan perbelanjaan (termasuk tetapi tidak terhad kepada apa-apa sama ada secara langsung, tidak langsung, berbangkit, kerugian atau kerosakan sampingan) akibat daripada apa-apa kecuaian dan/atau perbuatan fraud dan/atau pelanggaran sengaja terhadap terma dan syarat ini oleh Pemegang Akaun.'],
    },
    {
      n: '7', t: 'Indemnity / Indemniti',
      e: ['7.1 The Account Holder hereby agrees to defend, indemnify and hold harmless the Bank and the Direct Debit Operator (including its affiliates and their respective directors, officers, employees and agents) against all actions, proceedings, claims, damage, cost, expenses, demands and losses howsoever arising out of the wrongful use of the Direct Debit Service including errors or omissions on the Account Holder\'s part and/or the Corporation.'],
      b: ['7.1 Pemegang Akaun dengan ini bersetuju untuk membela, menanggung dan melindungi pihak Bank dan Pengendali Direct Debit (termasuk syarikat-syarikat bersekutu beserta pengarah-pengarah, pegawai-pegawai, pekerja-pekerja dan ejen-ejen) terhadap segala tindakan, prosiding, tuntutan, kerosakan, kos, perbelanjaan, tuntutan dan kerugian yang timbul akibat penyalahgunaan Perkhidmatan Direct Debit termasuk sebarang kesilapan atau ketinggalan oleh Pemegang Akaun dan/atau pihak Syarikat.'],
    },
    {
      n: '8', t: 'Termination / Penamatan',
      e: [
        '8.1 The Account Holder\'s subscription to the Direct Debit Service shall remain in full force and terminate on the expiry date as stated in the Account Holder\'s Direct Debit Authorization form.',
        '8.2 The Account Holder may: (i) terminate its subscription to the Direct Debit Service by giving twenty-one (21) calendar day\'s prior written notice to the Bank and/or the Corporation which shall include submitting the Direct Debit Authorization form for termination or by any other method as advised and agreed by the Bank and/or the Corporation. Notwithstanding the aforesaid, the Account Holder shall be responsible to settle any outstanding amount due to the Corporation prior to termination; (ii) stop payment to be initiated under the Payment/Deduction Instruction by giving twenty-one (21) calendar day\'s written notice to the Bank prior to such Payment/Deduction Instruction being initiated by the Corporation.',
        '8.3 The Bank may: (i) upon being advised by the Corporation, terminate the Account Holder\'s Direct Debit Authorization either with or without notice. In the event a notice is issued, the Bank will give twenty-one (21) calendar day\'s prior written notice to the Account Holder; (ii) without notice, terminate the Account Holder\'s subscription to the Direct Debit Service if the Bank, Corporation, Corporation\'s bank and/or the Direct Debit Operator, in its absolute discretion finds, suspects or has reason to believe that the Account Holder used the Direct Debit Service for any unlawful activity.',
        '8.4 The Account Holder\'s Payment/Deduction Instruction will remain effective (in respect of payments made in good faith) notwithstanding the Account Holder\'s death, bankruptcy, dissolution, winding up or the revocation of the Direct Debit Authorization form by any other means, until actual notice of such event(s) is received by the Bank and/or the Corporation.',
      ],
      b: [
        '8.1 Langganan Pemegang Akaun untuk Perkhidmatan Direct Debit akan kekal berkuat kuasa dan hanya akan tamat tempoh pada tarikh yang dinyatakan di dalam Borang Kebenaran Direct Debit oleh Pemegang Akaun.',
        '8.2 Pemegang Akaun boleh: (i) menamatkan langganan Perkhidmatan Direct Debit dengan memberi notis bertulis selama dua puluh satu (21) hari kalendar kepada pihak Bank dan/atau Syarikat termasuk mengemukakan Borang Kebenaran Direct Debit bagi proses penamatan atau mana-mana kaedah lain seperti yang dimaklum dan dipersetujui oleh pihak Bank dan/atau Syarikat. Walaubagaimanapun, Pemegang Akaun akan bertanggungjawab untuk menyelesaikan sebarang jumlah tertunggak yang perlu dibayar kepada pihak Syarikat sebelum sebarang penamatan; (ii) sebarang pemberhentian pembayaran di bawah Arahan Pembayaran/Arahan Pemotongan hanya akan dilaksanakan dengan memberi dua puluh satu (21) hari kalendar notis bertulis kepada pihak Bank sebelum Arahan Pembayaran/Arahan Pemotongan dilaksanakan oleh pihak Syarikat.',
        '8.3 Pihak Bank boleh: (i) setelah dimaklumkan oleh pihak Syarikat, menamatkan Kebenaran Direct Debit Pemegang Akaun sama ada melalui notis atau tanpa notis. Sekiranya notis dikeluarkan, Bank akan memberi dua puluh satu (21) hari kalendar notis bertulis kepada Pemegang Akaun; (ii) tanpa notis, menamatkan langganan Pemegang Akaun untuk Perkhidmatan Direct Debit jika pihak Bank, Syarikat, bank pihak Syarikat dan/atau Pengendali Direct Debit, mengikut budi bicara mutlaknya mendapati, mengesyaki atau mempunyai sebab untuk mempercayai bahawa Pemegang Akaun telah menggunakan Perkhidmatan Direct Debit untuk sebarang aktiviti yang menyalahi undang-undang.',
        '8.4 Arahan Pembayaran/Arahan Pemotongan oleh Pemegang Akaun akan kekal berkuat kuasa (bagi pembayaran yang dibuat dengan niat yang baik) tanpa mengira jika berlaku kematian pihak Pemegang Akaun, kebankrapan, pembubaran, penggulungan atau pembatalan Borang Kebenaran Direct Debit dengan apa jua kaedah, sehingga notis sah memaklumkan tentang kejadian-kejadian tersebut diterima oleh pihak Bank dan/atau Syarikat.',
      ],
    },
    {
      n: '9', t: 'Amendments by the Account Holder or the Bank / Pindaan oleh Pemegang Akaun atau pihak Bank',
      e: ['9.1 The Account Holder may amend the details provided in the Direct Debit Authorization form by submitting a new Direct Debit Authorization form to the Corporation or by any other method as advised by the Corporation. In any event, any amendment in the Direct Debit Authorization form will only take effect on the date of receipt by the Bank.'],
      b: ['9.1 Pemegang Akaun boleh meminda butiran yang diberikan dalam Borang Kebenaran Direct Debit dengan mengemukakan Borang Kebenaran Direct Debit yang baru kepada pihak Syarikat atau mana-mana kaedah lain seperti yang dimaklumkan oleh pihak Syarikat. Dalam apa jua keadaan, sebarang pindaan kepada Borang Kebenaran Direct Debit hanya akan berkuat kuasa pada tarikh penerimaan oleh pihak Bank.'],
    },
    {
      n: '10', t: 'Discontinuance of the Direct Debit Service / Penamatan Perkhidmatan Direct Debit',
      e: ['10.1 The Bank and/or the Direct Debit Operator reserves the right at any time, by giving the Account Holder prior notice to discontinue, interrupt, withdraw or suspend the Direct Debit Service in whole or in part without assigning any reason whatsoever. The Bank and/or the Direct Debit Operator shall not be held liable for any loss or damage which may be suffered by the Account Holder or any other party as a result of such action by the Bank and/or the Direct Debit Operator.'],
      b: ['10.1 Pihak Bank dan/atau Pengendali Direct Debit berhak pada bila-bila masa dengan memberi notis kepada Pemegang Akaun untuk memberhenti, mengganggu, menarik balik atau menggantung Perkhidmatan Direct Debit secara keseluruhan atau sebahagian tanpa perlu menyatakan sebarang sebab. Pihak Bank dan/atau Pengendali Direct Debit tidak akan bertanggungjawab terhadap sebarang kerugian atau kerosakan yang mungkin dialami oleh Pemegang Akaun atau mana-mana pihak lain akibat daripada tindakan tersebut oleh pihak Bank dan/atau Pengendali Direct Debit.'],
    },
    {
      n: '11', t: 'Confidentiality / Kerahsiaan',
      e: [
        '11.1 The Account Holder acknowledge and understands that the Bank and/or the Corporation may be required to disclose any information provided in the Direct Debit Authorization form, including the Account Holder\'s personal data, as part of subscribing to the Direct Debit Service where it is specifically required or permitted by law, and for the purpose related to the performance of these Terms and Conditions. Where disclosure is required, the Bank and/or Corporation will comply with the Personal Data Protection Act 2010 (hereinafter referred to as the "PDPA"). The term \u2018personal data\u2019 shall have the meaning set out in the PDPA.',
        '11.2 The Account Holder hereby acknowledge and consent that the information provided in the Direct Debit Authorization form will be disclosed or released to its Bank, Corporation, Corporation\'s bank, and Direct Debit Operator for the purpose of the Direct Debit Service.',
      ],
      b: [
        '11.1 Pemegang Akaun mengakui dan memahami bahawa pihak Bank dan/atau Syarikat mungkin dikehendaki untuk mendedahkan sebarang maklumat yang dinyatakan di dalam Borang Kebenaran Direct Debit, termasuk data peribadi Pemegang Akaun, sebagai sebahagian daripada langganan kepada Perkhidmatan Direct Debit seperti yang dikehendaki atau dibenarkan oleh undang-undang secara khusus, dan bagi tujuan yang berkaitan dengan pelaksanaan Terma dan Syarat ini. Jika pendedahan maklumat diperlukan, pihak Bank dan/atau Syarikat akan mematuhi Akta Perlindungan Data Peribadi 2010 (selepas ini dirujuk sebagai "PDPA"). Istilah \u2018Data Peribadi\u2019 adalah mempunyai maksud seperti yang dinyatakan dalam PDPA.',
        '11.2 Pemegang Akaun dengan ini mengakui dan memberi kebenaran bahawa maklumat yang dinyatakan di dalam Borang Kebenaran Direct Debit untuk didedah atau dikongsi kepada pihak Bank, Syarikat, bank pihak Syarikat, dan Pengendali Direct Debit bagi tujuan Perkhidmatan Direct Debit.',
      ],
    },
    {
      n: '12', t: 'Governing Law / Undang-undang',
      e: ['12.1 This Terms and Conditions shall be governed in accordance with the Laws of Malaysia.'],
      b: ['12.1 Terma dan Syarat ini akan ditadbir mengikut undang-undang Malaysia.'],
    },
    {
      n: '13', t: 'Interpretation / Tafsiran',
      e: ['13.1 If there is a conflict of interpretation in this term & conditions, English version shall prevail.'],
      b: ['13.1 Jika terdapat kekeliruan di dalam tafsiran Terma dan Syarat ini, versi Bahasa Inggeris adalah versi yang mutlak.'],
    },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-5 pb-3 flex items-center justify-between border-b">
          <div className="flex items-center gap-2"><div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 flex-shrink-0"><svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg></div><div><h3 className="text-sm font-bold">Guideline for Direct Debit (V1.0) — Doc. Ref. 500-40/1/0012018</h3><p className="text-[9px] text-muted-foreground">Terms and Conditions for Direct Debit Service</p></div></div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative"><button onClick={() => setLangOpen(!langOpen)} className="flex items-center gap-1.5 px-2 py-1.5 rounded-md border hover:bg-muted/50 text-[10px] text-muted-foreground"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg><span>{lang.label}</span><svg className={`w-3 h-3 transition-transform ${langOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg></button>{langOpen && <div className="absolute right-0 top-full mt-1 w-40 bg-white border rounded-lg shadow-lg z-50 py-1">{langs.map(l => <button key={l.code} onClick={() => { setLang(l); setLangOpen(false); }} className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center justify-between ${lang.code === l.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}><span>{l.label}</span>{lang.code === l.code && <span className="text-blue-600">{'\u2713'}</span>}</button>)}</div>}</div>
            <button onClick={() => alert('Wireframe: Download PDF.')} className="flex items-center gap-1 px-2 py-1.5 rounded-md border hover:bg-muted/50 text-[10px] text-muted-foreground"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg><span className="hidden sm:inline">Download</span></button>
            <button onClick={() => alert('Wireframe: Print.')} className="flex items-center gap-1 px-2 py-1.5 rounded-md border hover:bg-muted/50 text-[10px] text-muted-foreground"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg><span className="hidden sm:inline">Print</span></button>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm p-1">{'\u2715'}</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-3 text-[10px] leading-relaxed text-muted-foreground">
          <div className="p-3 bg-muted/30 rounded-lg"><p>{lang.code === 'en' ? 'By completing the Direct Debit Authorization and accepting these Terms and Conditions the Account Holder authorises the Bank to arrange for funds to be debited from the Account Holder\'s Account including any relevant transaction fees/charges in using the Direct Debit Service which is not payable by the Corporation.' : 'Dengan melengkapkan Kebenaran Direct Debit dan menerima Terma dan Syarat ini, Pemegang Akaun telah memberi kebenaran kepada pihak Bank untuk menguruskan dana yang akan didebitkan dari Akaun milik Pemegang Akaun termasuk sebarang bayaran/caj transaksi yang berkaitan dengan penggunaan Perkhidmatan Direct Debit yang tidak ditanggung oleh Syarikat.'}</p>
          <p className="mt-2">{lang.code === 'en' ? 'These Terms and Conditions may be superseded by variations, revisions or changes at any time, giving prior written notice to the Account Holder. Such amendments shall become effective on the date of such notice and the Account Holder\'s continued usage of the Direct Debit Service shall constitute an acceptance of the said amendments.' : 'Terma dan Syarat ini boleh digantikan dengan sebarang pengubahsuaian, semakan atau perubahan pada bila-bila masa dengan memberikan notis bertulis kepada Pemegang Akaun. Sebarang pindaan akan berkuat kuasa pada tarikh notis tersebut, dan dengan penggunaan berterusan Perkhidmatan Direct Debit, Pemegang Akaun akan dianggap sebagai telah menerima pindaan tersebut.'}</p></div>
          {sections.map(s => (
            <div key={s.n}>
              <h4 className="text-xs font-semibold text-foreground mb-1">{s.n}. {s.t}</h4>
              <div className="pl-3 space-y-1">
                {(lang.code === 'en' ? s.e : s.b).map((para, i) => <p key={i}>{para}</p>)}
              </div>
            </div>
          ))}
          <div className="pt-2 border-t text-center text-[8px] text-muted-foreground">{'\u00a9'} 2020 PayNet. Confidential. Page 8 of 8.</div>
        </div>
        <div className="p-4 pt-3 border-t flex items-center justify-between"><span className="text-[9px] text-muted-foreground">Doc. Ref. 500-40/1/0012018</span><Button variant="outline" size="sm" className="text-[10px] h-7" onClick={onClose}>Close</Button></div>
      </div>
    </div>
  );
}
