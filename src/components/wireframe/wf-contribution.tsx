'use client';

import { useState, useEffect } from 'react';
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

function AddressFields({ prefix, state, setState, country, setCountry, addrLine1, setAddrLine1, addrLine2, setAddrLine2, postcode, setPostcode, city, setCity }: any) {
  return (
    <div className="grid md:grid-cols-2 gap-3">
      <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Address Line 1</Label><Input value={addrLine1} onChange={e => setAddrLine1(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
      <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Address Line 2 (optional)</Label><Input value={addrLine2} onChange={e => setAddrLine2(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
      <div><Label className="text-[10px] text-muted-foreground">Postcode</Label><Input value={postcode} onChange={e => setPostcode(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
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
  const [showZakatCalculator, setShowZakatCalculator] = useState(false);

  // §Zakat Calculator presets — defaults match the JAWHAR / MAIPk formula
  // provided in the user spec. Each preset is editable in the Contribution
  // Management backend (Current Priority Campaign tab → Calculator
  // Presets sub-section). The backend writes a fresh preset snapshot to
  // sessionStorage (key: 'contribution_zakat_calc_presets'); this component
  // reads it on mount so the calculator reflects the backend's latest
  // configuration.
  const [zakatCalculatorPresets, setZakatCalculatorPresets] = useState(() => {
    try {
      const raw = sessionStorage.getItem('contribution_zakat_calc_presets');
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') return d;
      }
    } catch (e) {}
    return {
      // §Section A — income sources. gajiPokok defaults to 0 (per user spec
      // — should not be pre-filled with 120000 in the donor-facing flow).
      gajiPokok: 0, elaun: 0, komisyen: 0, bonus: 0, lainLain: 0,
      // Section B — allowed deductions per year.
      diriMax: 10800,        // Self allowance cap
      isteri: 5000,          // Wife allowance
      anakBawahTanggungan: 0, // per child × RM2,300
      anakIPT: 0,             // per child × RM2,800
      ibuBapaMax: 3000,      // Parents gift cap
      rawatanMax: 500,       // Medical expense cap
      kesihatanKronikMax: 2400, // Chronic illness cap
      kwspLtat: 2800,        // EPF / LTAT actual deduction
      // Section D — current Nisab threshold.
      nisab: 45385.90,
      // Section F — Tabung Haji annual contribution.
      tabungHaji: 111,
      // Section H — Zakat rate (2.5%).
      zakatRate: 0.025,
    };
  });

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

  // §3 About Me
  const [donorType, setDonorType] = useState<'anonymous' | 'individual' | 'company'>('anonymous');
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

  // On Behalf Of
  const [behalfMode, setBehalfMode] = useState<'myself'|'org-body'|'behalf'|'honour'>('myself');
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

  // §Idle pulse — gold "✦ help" indicator. Triggers when user has been idle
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
        if (d.zakatMode) { setIsZakatMode(true); setSupportType('campaign'); setSelectedCategory(null); setSelectedCampaign(null); }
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

  // §When the campaign category changes, auto-reset the amount to the first
  // preset value for that category (e.g. Scholarships → 20000).
  useEffect(() => {
    if (supportType === 'campaign' && selectedCategory) {
      const presets = AMOUNT_PRESETS_BY_CATEGORY[selectedCategory] ?? DEFAULT_AMOUNT_PRESETS;
      setAmount(presets[0]);
    }
  }, [supportType, selectedCategory]);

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
  const donorDisplayName = donorType === 'anonymous' ? 'Anonymous' : donorType === 'individual' ? (fullName || 'Individual') : companyType === 'malaysian' ? (companyName || 'Malaysian Company') : companyType === 'government' ? (govName || 'Government') : (intlCompanyName || 'International Company');
  const getSupportLabel = () => isZakatMode ? 'Zakat (TAZU)' : supportType === 'where-needed' ? 'Give Wherever Most Needed' : (selectedCampaign ?? selectedCategory ?? 'Campaign');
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
                <span className="text-amber-500">✦</span>
                <span>help</span>
                <span className="text-amber-500">✦</span>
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

                {/* §1 — 2 OPTIONS ONLY + ZAKAT UNDER "SELECT AN AREA" */}
                <Card className="border-2 border-emerald-200"><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">1</span>I want to support:</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid md:grid-cols-2 gap-3">
                      {/* §"Wherever Needed Most" radio card — with (i) hover balloon
                          that explains the fund-allocation policy. */}
                      <div className={`border-2 rounded-lg p-4 cursor-pointer transition-all relative ${supportType === 'where-needed' ? 'border-emerald-400 bg-emerald-50/50 ring-2 ring-emerald-200' : 'hover:bg-muted/30'}`} onClick={() => {
                        // §If user was in Zakat mode, exit it (per user spec —
                        // "going or exiting zakat mode by clicking other
                        // category and contributes wherever needed most doest
                        // revert the payment route to the prior").
                        if (isZakatMode) {
                          setIsZakatMode(false);
                          setFrequency('one-off');
                          setPaymentMethod('mastercard');
                          setDonorType('anonymous');
                          setAgreedToTC(false);
                          setRequestTaxReceipt(false);
                        }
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
                      <div className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${supportType === 'campaign' ? 'border-emerald-400 bg-emerald-50/50 ring-2 ring-emerald-200' : 'hover:bg-muted/30'}`} onClick={() => {
                        // §Exit Zakat mode if active (clicking "Specific Area
                        // / Campaign" should revert to standard mode).
                        if (isZakatMode) {
                          setIsZakatMode(false);
                          setFrequency('one-off');
                          setPaymentMethod('mastercard');
                          setDonorType('anonymous');
                          setAgreedToTC(false);
                          setRequestTaxReceipt(false);
                        }
                        setSupportType('campaign');
                      }}>
                        <div className="flex items-center gap-2"><input type="radio" checked={supportType === 'campaign'} onChange={() => setSupportType('campaign')} className="w-4 h-4 accent-emerald-600" /><span className="text-xs font-semibold">Specific Area / Campaign</span></div><p className="text-[10px] text-muted-foreground mt-1">Direct your contribution</p>
                      </div>
                    </div>
                    {supportType === 'campaign' && (
                      <div className="border rounded-lg p-3 bg-muted/20 space-y-3">
                        <div><Label className="text-[10px] text-muted-foreground">Select an area:</Label>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                            {dynamicCategories.map(cat => <button key={cat} onClick={() => {
                              if (isZakatMode) {
                                setIsZakatMode(false);
                                setFrequency('one-off');
                                setPaymentMethod('mastercard');
                                setDonorType('anonymous');
                                setAgreedToTC(false);
                                setRequestTaxReceipt(false);
                              }
                              setSelectedCategory(cat);
                              setSelectedCampaign(null);
                              setCategoryChangeCount(c => c + 1);
                            }} className={`px-3 py-2 rounded-md text-[10px] border transition-colors ${selectedCategory === cat ? 'bg-emerald-600 text-white border-emerald-600' : 'hover:bg-muted/50'}`}>{cat}</button>)}
                            {/* §Zakat button — placed inside the same grid as the
                                category buttons so it's the same size per user
                                spec ("the zakat will be same size as the other
                                campaign category button"). */}
                            <button
                              onClick={() => {
                                const newMode = !isZakatMode;
                                setIsZakatMode(newMode);
                                if (newMode) {
                                  setSupportType('campaign');
                                  setSelectedCategory(null);
                                  setSelectedCampaign(null);
                                } else {
                                  setFrequency('one-off');
                                  setPaymentMethod('mastercard');
                                  setDonorType('anonymous');
                                  setAgreedToTC(false);
                                  setRequestTaxReceipt(false);
                                }
                              }}
                              className={`px-3 py-2 rounded-md text-[10px] border-2 transition-colors font-medium ${isZakatMode ? 'border-amber-500 bg-amber-500 text-white' : 'border-amber-300 text-amber-700 hover:bg-amber-50'}`}
                            >
                              {isZakatMode ? '✓ Zakat' : 'Zakat (TAZU)'}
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
                  </CardContent>
                </Card>

                {/* §2 — AMOUNT (and Frequency for non-Zakat).
                    §In Zakat mode: replace the preset-amount buttons with a
                    single MYR number input field, and offer a simple
                    frequency toggle between "Once-Off" and "Continuous
                    Monthly" (per user spec). Below that, a "Show/Hide Zakat
                    Calculator" link reveals the full income-based Zakat
                    calculator (sections A–I per JAWHAR / MAIPk formula). */}
                <Card className="border-2 border-emerald-200"><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">2</span>{isZakatMode ? 'Amount' : 'Amount &amp; Frequency'}</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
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
                            uses MYR [XXX,XXX.XX] format. */}
                        <div>
                          <Label className="text-[10px] text-muted-foreground mb-1.5 block">Custom Amount</Label>
                          <div className="relative">
                            <span className="absolute left-3 top-2.5 text-sm font-semibold text-muted-foreground pointer-events-none">MYR</span>
                            <Input
                              type="text"
                              value={amount > 0 ? fmtNum(amount) : ''}
                              onChange={e => {
                                // Strip non-numeric chars (except decimal point)
                                const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                                const num = Number(cleaned);
                                setAmount(isNaN(num) ? 0 : num);
                              }}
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

                    {/* §Zakat mode — single MYR amount input + simple frequency
                        toggle (Once-Off or Continuous Monthly) + Zakat
                        Calculator show/hide link. */}
                    {isZakatMode && (
                      <div className="space-y-3">
                        <div>
                          <Label className="text-[10px] text-muted-foreground">Amount (MYR)</Label>
                          <div className="relative mt-1">
                            <span className="absolute left-3 top-2.5 text-[11px] font-semibold text-muted-foreground pointer-events-none">MYR</span>
                            <Input
                              type="text"
                              value={amount > 0 ? fmtNum(amount) : ''}
                              onChange={e => {
                                const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                                const num = Number(cleaned);
                                setAmount(isNaN(num) ? 0 : num);
                              }}
                              className="h-9 text-sm font-semibold pl-12 text-right"
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-[10px] text-muted-foreground mb-1.5 block">Frequency</Label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => setFrequency('one-off')}
                              className={`px-3 py-2 rounded-md text-[10px] border-2 transition-colors ${frequency === 'one-off' ? 'bg-amber-500 text-white border-amber-500 font-semibold' : 'border-amber-300 text-amber-700 hover:bg-amber-50'}`}
                            >
                              Once-Off
                            </button>
                            <button
                              onClick={() => setFrequency('monthly')}
                              className={`px-3 py-2 rounded-md text-[10px] border-2 transition-colors ${frequency === 'monthly' ? 'bg-amber-500 text-white border-amber-500 font-semibold' : 'border-amber-300 text-amber-700 hover:bg-amber-50'}`}
                            >
                              Continuous Monthly
                            </button>
                          </div>
                          {frequency === 'monthly' && (
                            <p className="text-[9px] text-muted-foreground mt-1.5 italic">Your Zakat will be deducted monthly until you cancel. You can adjust or cancel at any time.</p>
                          )}
                        </div>

                        {/* §Show/Hide Zakat Calculator link + full calculator
                            widget (sections A–I). Calculator presets in B
                            and the calculator pyscript are managed in the
                            Contribution Management backend. */}
                        <div>
                          <button
                            onClick={() => setShowZakatCalculator(!showZakatCalculator)}
                            className="text-[10px] text-amber-700 underline font-medium flex items-center gap-1"
                          >
                            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="2" width="16" height="20" rx="2" /><line x1="8" y1="6" x2="16" y2="6" /><circle cx="12" cy="14" r="4" /></svg>
                            {showZakatCalculator ? 'Hide Zakat Calculator' : 'Show Zakat Calculator'}
                          </button>
                        </div>

                        {showZakatCalculator && (
                          <ZakatCalculator
                            presets={zakatCalculatorPresets}
                            onApplyAmount={(v) => setAmount(v)}
                          />
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* §3 — ABOUT ME */}
                <Card className="border-2 border-emerald-200"><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">3</span>About Me</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    {/* §Donor type — In Zakat mode the label changes to "I am
                        paying zakat as:" and only Individual / Company options
                        are shown (no Anonymous). */}
                    <div><Label className="text-[10px] text-muted-foreground mb-1.5 block">{isZakatMode ? 'I am paying zakat as:' : 'I am donating as:'}</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {(isZakatMode
                          ? [{v:'individual',l:'Individual'},{v:'company',l:'Company'}]
                          : [{v:'anonymous',l:'Anonymous'},{v:'individual',l:'Individual'},{v:'company',l:'Company'}]
                        ).map(o => <div key={o.v} onClick={() => setDonorType(o.v as any)} className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${donorType === o.v ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`}><div className="flex items-center gap-2"><input type="radio" checked={donorType === o.v} onChange={() => setDonorType(o.v as any)} className="w-3.5 h-3.5 accent-emerald-600" /><span className="text-[11px] font-semibold">{o.l}</span></div></div>)}
                      </div>
                    </div>
                    {/* §If user enters Zakat mode with anonymous selected,
                        auto-switch to individual so the form stays usable. */}
                    {isZakatMode && donorType === 'anonymous' && (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[10px] text-amber-900">Anonymous is not available for Zakat contributions. Please select Individual or Company.</div>
                    )}
                    {!isZakatMode && donorType === 'anonymous' && <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[10px] text-amber-900"><strong>Note:</strong> You will not receive a tax exemption receipt for anonymous donations.</div>}

                    {/* §Zakat mode banner — confirms Zakat mode is active and
                        provides a clear exit. Also shows the Zakat declaration
                        that replaces the standard T&C checkbox below. */}
                    {isZakatMode && (
                      <div className="p-3 border-2 border-amber-300 bg-amber-50/40 rounded-lg text-[10px] text-amber-900 space-y-1">
                        <div className="font-semibold flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[9px] font-bold">Z</span>
                          Zakat (TAZU) mode is active
                        </div>
                        <p className="text-[9px] text-muted-foreground">Amount field is now Zakat-specific (no frequency). Payment options limited to Mastercard/VISA, QR Payment Slip, FPX. Tax-exemption instructions are replaced with the Zakat declaration below.</p>
                      </div>
                    )}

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
                            <div className="flex gap-2 mt-1">
                              <Input value={fullName} onChange={e => setFullName(e.target.value)} className="h-9 text-[11px] flex-1 border-red-400 focus:border-red-500" placeholder="As per NIRC/Passport/MyKad/MyKAS/MyPR/MyTentera" />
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
                                <span>{alumniSignedIn ? '✓ Alumni' : 'Alumni'}</span>
                              </Button>
                            </div>
                            <p className="text-[8px] text-red-600 mt-0.5">Mandatory.</p>
                          </div>
                        </div>
                        <div className="grid md:grid-cols-3 gap-3">
                          <div><Label className="text-[10px] text-muted-foreground">Country Code</Label><select value={countryCode} onChange={e => setCountryCode(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{COUNTRY_CODES.map(cc => <option key={cc} value={cc}>{cc}</option>)}</select></div>
                          <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Contact No.</Label><Input value={contactNo} onChange={e => setContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                        </div>
                        <div>
                          <Label className="text-[10px] text-muted-foreground">Email</Label>
                          <Input type="email" value={email} onChange={e => setEmail(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="your@email.com" />
                        </div>
                      </div>
                    )}

                    {/* §On Behalf Of — radio: As myself / On behalf of / In
                        honour of. Shown for non-anonymous donors, before tax
                        exemption. In Zakat mode this entire block is hidden
                        (Zakat contributions don't have an "on behalf of" or
                        "in honour of" attribution). */}
                    {donorType !== 'anonymous' && !isZakatMode && (
                      <div className="space-y-2"><Label className="text-[10px] text-muted-foreground mb-1 block">This contribution is:</Label>
                        <div className="grid grid-cols-3 gap-2">
                          {(donorType === 'individual'
                            ? [{v:'myself',l:'As myself'},{v:'behalf',l:'On behalf of'},{v:'honour',l:'In honour of'}]
                            : [{v:'org-body',l:'As organisation / body / state'},{v:'behalf',l:'On behalf of'},{v:'honour',l:'In honour of'}]
                          ).map(o => <div key={o.v} onClick={() => setBehalfMode(o.v as any)} className={`border-2 rounded-lg p-2.5 cursor-pointer transition-all ${behalfMode === o.v ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`}><div className="flex items-center gap-1.5"><input type="radio" checked={behalfMode === o.v} onChange={() => setBehalfMode(o.v as any)} className="w-3 h-3 accent-emerald-600" /><span className="text-[10px] font-medium">{o.l}</span></div></div>)}
                        </div>
                        {(behalfMode === 'behalf' || behalfMode === 'honour') && <div><Label className="text-[10px] text-muted-foreground">{behalfMode === 'behalf' ? 'On behalf of — Name:' : 'In honour of — Name:'}</Label><Input value={behalfName} onChange={e => setBehalfName(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="Enter name" /></div>}
                      </div>
                    )}

                    {/* §Tax exemption checkbox — toggles the ID/TIN + address
                        fields below. Hidden in Zakat mode (Zakat contributions
                        use the tax-rebate declaration instead). */}
                    {donorType !== 'anonymous' && !isZakatMode && (
                      <div className="flex items-center gap-3 p-3 border-2 rounded-lg bg-emerald-50/30">
                        <Checkbox id="tax-exempt" checked={requestTaxReceipt} onCheckedChange={c => setRequestTaxReceipt(c === true)} />
                        <Label htmlFor="tax-exempt" className="text-[10px] cursor-pointer font-medium">I would like to receive <strong>tax exemption instructions</strong> for this donation.</Label>
                        <span className="text-[8px] text-muted-foreground ml-auto">{requestTaxReceipt ? 'Full details required' : 'Minimal details only'}</span>
                      </div>
                    )}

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
                              </div>
                              <p className="text-[8px] text-red-600 mt-0.5">Mandatory.</p>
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
                            <div className="grid md:grid-cols-3 gap-3">
                              <div><Label className="text-[10px] text-muted-foreground">Country Code</Label><select value={countryCode} onChange={e => setCountryCode(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{COUNTRY_CODES.map(cc => <option key={cc} value={cc}>{cc}</option>)}</select></div>
                              <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Contact No. (optional)</Label><Input value={primaryContactNo} onChange={e => setPrimaryContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                            </div>
                            <div>
                              <Label className="text-[10px] text-muted-foreground">Email (multi, separated by ;, optional)</Label>
                              <Input type="email" value={companyEmail} onChange={e => setCompanyEmail(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="email1@co.com; email2@co.com" />
                            </div>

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
                                  Email (multi, separated by ;)
                                  {govEmailMandatory && !govEmail && <span className="text-red-500 ml-0.5">*</span>}
                                </Label>
                                <Input type="email" value={govEmail} onChange={e => setGovEmail(e.target.value)} className={`h-9 text-[11px] mt-1 ${govEmailMandatory && !govEmail ? 'border-red-400 focus:border-red-500' : ''}`} placeholder="email1@gov.my; email2@gov.my" />
                                {govEmailMandatory && !govEmail && <p className="text-[8px] text-red-600 mt-0.5">Mandatory because &quot;Sign me up for news and updates&quot; is ticked.</p>}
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
                                  Email (multi, separated by ;)
                                  {intlEmailMandatory && !intlEmail && <span className="text-red-500 ml-0.5">*</span>}
                                </Label>
                                <Input type="email" value={intlEmail} onChange={e => setIntlEmail(e.target.value)} className={`h-9 text-[11px] mt-1 ${intlEmailMandatory && !intlEmail ? 'border-red-400 focus:border-red-500' : ''}`} placeholder="email1@co.com; email2@co.com" />
                                {intlEmailMandatory && !intlEmail && <p className="text-[8px] text-red-600 mt-0.5">Mandatory because &quot;Sign me up for news and updates&quot; is ticked.</p>}
                              </div>
                            </div>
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

                    {/* §PAYMENT METHOD — 6 options per user spec.
                        - Mastercard/VISA, Setel, Touch 'n Go, Standing
                          Instructions → simple radio selection only (no card
                          detail box — payment is taken at the gateway).
                        - QR Payment Slip, FPX → radio selection + bank
                          dropdown (same dropdown component for both).
                        - In Zakat mode, only the first 3 are shown
                          (Mastercard/Visa, QR Payment Slip, FPX). */}
                    <Separator />
                    <div><Label className="text-sm font-semibold mb-2 block">Payment Method</Label>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'mastercard' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('mastercard')}>
                          <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'mastercard'} onChange={() => setPaymentMethod('mastercard')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">Mastercard / Visa</div><div className="text-[9px] text-muted-foreground">Card payment</div></div></div>
                        </div>
                        <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'qr' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('qr')}>
                          <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'qr'} onChange={() => setPaymentMethod('qr')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">QR Payment Slip</div><div className="text-[9px] text-muted-foreground">Scan with bank app</div></div></div>
                        </div>
                        <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'fpx' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('fpx')}>
                          <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'fpx'} onChange={() => setPaymentMethod('fpx')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">FPX</div><div className="text-[9px] text-muted-foreground">Online banking</div></div></div>
                        </div>
                        {/* §Setel / Touch 'n Go / Standing Instructions — hidden
                            in Zakat mode (Zakat only allows Mastercard/Visa,
                            QR Payment Slip, FPX). */}
                        {!isZakatMode && (
                          <>
                            <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'setel' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('setel')}>
                              <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'setel'} onChange={() => setPaymentMethod('setel')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">Setel</div><div className="text-[9px] text-muted-foreground">PETRONAS loyalty e-wallet</div></div></div>
                            </div>
                            <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'tng' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('tng')}>
                              <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'tng'} onChange={() => setPaymentMethod('tng')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">Touch &apos;n Go</div><div className="text-[9px] text-muted-foreground">TNG e-wallet</div></div></div>
                            </div>
                            <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'standing-instructions' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('standing-instructions')}>
                              <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'standing-instructions'} onChange={() => setPaymentMethod('standing-instructions')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">Standing Instructions</div><div className="text-[9px] text-muted-foreground">Arrange via email — contacted in 3-5 days</div></div></div>
                            </div>
                          </>
                        )}
                      </div>
                      {/* §If Zakat mode is on and the user had a Zakat-incompatible
                          payment selected (e.g. Setel/TNG/Standing Instructions),
                          reset to Mastercard as default. */}
                      {isZakatMode && (paymentMethod === 'setel' || paymentMethod === 'tng' || paymentMethod === 'standing-instructions') && (
                        <p className="text-[9px] text-amber-700 mt-2 bg-amber-50 border border-amber-200 rounded px-2 py-1">Setel / Touch &apos;n Go / Standing Instructions are not available for Zakat contributions. Please select Mastercard/Visa, QR Payment Slip, or FPX above.</p>
                      )}

                      {/* §Mastercard/Setel/Touch'n Go — radio-only selection, no
                          card details box. Payment is taken at the gateway. */}
                      {(paymentMethod === 'mastercard' || paymentMethod === 'setel' || paymentMethod === 'tng') && (
                        <div className="mt-3 p-3 border rounded-lg bg-emerald-50/20 text-[10px] text-muted-foreground leading-relaxed">
                          You will be redirected to the {paymentMethod === 'mastercard' ? 'card issuer' : paymentMethod === 'setel' ? 'Setel app' : 'Touch \'n Go app'} to complete the payment securely.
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
                              <div className="w-7 h-7 bg-muted rounded-md flex items-center justify-center text-[8px] font-bold flex-shrink-0">{qrBank ? qrBank.slice(0, 2).toUpperCase() : '🏦'}</div>
                              <span className={qrBank ? 'font-medium text-foreground' : 'text-muted-foreground'}>{qrBank || 'Select a bank...'}</span>
                              {qrBank && <span className="ml-auto text-emerald-600">{'\u2713'}</span>}
                            </button>
                          </div>
                          {donorType === 'anonymous' && <p className="text-[9px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">For anonymous donations, a QR payment slip will be shown directly in the payment gateway.</p>}
                        </div>
                      )}

                      {/* §FPX — bank selection via modal popup (same UX
                          as QR). Modal picker is preferred for mobile UX. */}
                      {paymentMethod === 'fpx' && (
                        <div className="mt-3 p-4 border rounded-lg space-y-2">
                          <p className="text-[10px] text-muted-foreground">Select your bank to complete the online-banking payment securely.</p>
                          <div><Label className="text-[10px] text-muted-foreground">Select your bank:</Label>
                            <button onClick={() => setShowFpxModal(true)} className="w-full h-9 text-[11px] border rounded-md px-3 bg-white text-left hover:bg-muted/50 mt-1 flex items-center gap-2">
                              <div className="w-7 h-7 bg-muted rounded-md flex items-center justify-center text-[8px] font-bold flex-shrink-0">{fpxBank ? fpxBank.slice(0, 2).toUpperCase() : '🏦'}</div>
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
                    <h4 className="text-xs font-semibold text-foreground">Donation Summary</h4><Separator />
                    <div className="space-y-2 text-[11px]">
                      <div className="flex justify-between"><span className="text-muted-foreground">Donor</span><span className="font-medium text-right">{donorDisplayName}</span></div>
                      {(behalfMode === 'behalf' || behalfMode === 'honour') && behalfName && <div className="flex justify-between"><span className="text-muted-foreground">{behalfMode === 'behalf' ? 'On behalf of' : 'In honour of'}</span><span className="font-medium">{behalfName}</span></div>}
                      <div className="flex justify-between"><span className="text-muted-foreground">Purpose</span><span className="font-medium text-right">{getSupportLabel()}</span></div>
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
                      <div className="flex justify-between"><span className="text-muted-foreground">Payment</span><span className="font-medium">{paymentMethod === 'mastercard' ? 'Mastercard/Visa' : paymentMethod === 'qr' ? 'QR Payment' : paymentMethod === 'fpx' ? 'FPX' : paymentMethod === 'setel' ? 'Setel' : paymentMethod === 'tng' ? 'Touch \'n Go' : 'Standing Instructions'}</span></div>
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
                  Payment Gateway {paymentMethod === 'mastercard' ? 'Mastercard' : paymentMethod === 'qr' ? 'QR Payment' : paymentMethod === 'fpx' ? `FPX — ${fpxBank || 'Select Bank'}` : paymentMethod === 'setel' ? 'Setel' : paymentMethod === 'tng' ? 'Touch \'n Go' : 'Standing Instructions'}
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
                    {donorType === 'anonymous' && <p className="text-[9px] text-emerald-700">Anonymous QR — no further details required.</p>}
                  </div>
                )}

                {/* §Mastercard — redirect to card issuer OTP. (Card details
                    box removed per user spec — payment is taken at the gateway.) */}
                {paymentMethod === 'mastercard' && (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-[11px] text-muted-foreground">You will be redirected to your card issuer to verify this transaction via OTP.</p>
                  </div>
                )}

                {/* §Setel — redirect to Setel app */}
                {paymentMethod === 'setel' && (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-[11px] text-muted-foreground">You will be redirected to the <strong>Setel</strong> app to complete the payment securely.</p>
                  </div>
                )}

                {/* §Touch 'n Go — redirect to TNG app */}
                {paymentMethod === 'tng' && (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-[11px] text-muted-foreground">You will be redirected to the <strong>Touch &apos;n Go</strong> e-wallet to complete the payment securely.</p>
                  </div>
                )}

                {/* §Standing Instructions — payment goes to email + 3-5 day
                    contact note (per user spec). */}
                {paymentMethod === 'standing-instructions' && (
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
                {(behalfMode === 'behalf' || behalfMode === 'honour') && behalfName && <p className="text-[10px] text-muted-foreground mt-1">This contribution is {behalfMode === 'behalf' ? 'on behalf of' : 'in honour of'} <strong>{behalfName}</strong>.</p>}
                <div className="mt-4 p-3 bg-white border rounded-lg text-left space-y-2 text-[11px]">
                  <div className="flex justify-between"><span className="text-muted-foreground">Transaction ID</span><code className="font-mono">{txnId}</code></div><div className="flex justify-between"><span className="text-muted-foreground">Receipt No.</span><code className="font-mono">{receiptNo}</code></div><div className="flex justify-between"><span className="text-muted-foreground">Date</span><span>8 Sep 2026, 16:04 MYT</span></div><div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="text-emerald-600 font-medium">Successful</span></div><Separator /><p className="text-[9px] text-muted-foreground"><strong>GC015:</strong> Tax-deductible receipt generated. Available for download.</p>
                </div>
                <div className="flex gap-2 mt-4"><Button variant="outline" className="text-[10px] flex-1">{'\u2193'} Download Receipt</Button></div>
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
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">✎</span>Prefer to discuss your contribution?</CardTitle></CardHeader>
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
                    ✓ Thank you for your feedback (score: {helpNpsScore}/10). Your request has been logged.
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
/* SUB-COMPONENT: ZakatCalculator                                */
/*                                                              */
/* Implements the JAWHAR / MAIPk Zakat Pendapatan formula with   */
/* sections A–I per the user spec. All sections use the same     */
/* table layout (formula column + computed result column).       */
/*                                                              */
/* Behaviour per latest user spec:                               */
/*  - B.1 Diri (self) — fixed RM 10,800 cap (NOT user-editable). */
/*  - B.2 Isteri (wife) — count-based (1–4 wives × RM 5,000 max  */
/*    each), similar to 3a (children).                          */
/*  - "Calculate Zakat" button — sections C–I only compute on    */
/*    click.                                                    */
/*  - Refresh icon button next to G — resets ALL user inputs to  */
/*    0 (fixed amounts like diri max are preserved).              */
/*  - If computed amount is negative, show "not required to pay  */
/*    zakat" message.                                            */
/*  - NOTA 1–5 explanatory notes shown at the bottom.            */
/* ============================================================ */
function ZakatCalculator({
  presets,
  onApplyAmount,
}: {
  presets: {
    gajiPokok: number; elaun: number; komisyen: number; bonus: number; lainLain: number;
    diriMax: number; isteri: number;
    anakBawahTanggungan: number; anakIPT: number;
    ibuBapaMax: number; rawatanMax: number; kesihatanKronikMax: number;
    kwspLtat: number; nisab: number; tabungHaji: number; zakatRate: number;
    anakBawahPerChild?: number; anakIPTPerChild?: number;
  };
  onApplyAmount: (v: number) => void;
}) {
  // §Section A — income sources. User-editable.
  const [gajiPokok, setGajiPokok] = useState(presets.gajiPokok);
  const [elaun, setElaun] = useState(presets.elaun);
  const [komisyen, setKomisyen] = useState(presets.komisyen);
  const [bonus, setBonus] = useState(presets.bonus);
  const [lainLain, setLainLain] = useState(presets.lainLain);

  // §Section B — deductions. Diri is FIXED at the cap (not editable). Isteri
  // is count-based (1–4) × RM 5,000 per wife. Anak rows are count-based like
  // before. Others are user-editable with caps.
  const [isteriCount, setIsteriCount] = useState(0);
  const [anakBawahCount, setAnakBawahCount] = useState(0);
  const [anakIPTCount, setAnakIPTCount] = useState(0);
  const [ibuBapa, setIbuBapa] = useState(0);
  const [rawatan, setRawatan] = useState(0);
  const [kesihatanKronik, setKesihatanKronik] = useState(0);
  const [kwspLtat, setKwspLtat] = useState(presets.kwspLtat);
  // §Section F — Tabung Haji annual contribution. Per user spec, this is
  // now user-editable (default 0, instead of the read-only backend default).
  const [tabungHaji, setTabungHaji] = useState(0);

  // §Fixed amounts (NOT reset by the refresh button).
  const ANAK_BAWAH_PER_CHILD = presets.anakBawahPerChild ?? 2300;
  const ANAK_IPT_PER_CHILD = presets.anakIPTPerChild ?? 2800;
  const ISTERI_PER_WIFE = 5000; // fixed by JAWHAR formula
  const DIRI_MAX = presets.diriMax; // fixed at 10,800 per user spec

  // §Computation state — sections C–I are only computed when "Calculate
  // Zakat" is clicked. Until then, they show "—" placeholders.
  const [calculated, setCalculated] = useState<{
    A: number; B: number; C: number; D: number; E: number; F: number; G: number;
    H_unrounded: number; annualZakat: number; monthlyZakat: number;
  } | null>(null);

  // §Section A — total annual income (live sum — displayed even before
  // calculate is clicked, since A is just an input sum).
  const A_live = (gajiPokok || 0) + (elaun || 0) + (komisyen || 0) + (bonus || 0) + (lainLain || 0);

  // §Section B — live sum (also displayed before calculate, since B is
  // just an input sum). Diri is fixed at DIRI_MAX.
  const B_live = DIRI_MAX
    + (isteriCount * ISTERI_PER_WIFE)
    + (anakBawahCount * ANAK_BAWAH_PER_CHILD)
    + (anakIPTCount * ANAK_IPT_PER_CHILD)
    + Math.min(ibuBapa, presets.ibuBapaMax)
    + Math.min(rawatan, presets.rawatanMax)
    + Math.min(kesihatanKronik, presets.kesihatanKronikMax)
    + (kwspLtat || 0);

  // §Calculate Zakat — compute sections C–I per JAWHAR formula. The monthly
  // amount is computed from the UNROUNDED annual H value (per user spec).
  const calculateZakat = () => {
    const A = A_live;
    const B = B_live;
    const C = A - B;
    const D = presets.nisab;
    const E = C >= D ? C : 0;
    const F = tabungHaji || 0; // §user-editable, default 0
    const G = E - F;
    const H_unrounded = G * presets.zakatRate;
    const annualZakat = Number(H_unrounded.toFixed(2));
    const monthlyZakat = Number((H_unrounded / 12).toFixed(2));
    setCalculated({ A, B, C, D, E, F, G, H_unrounded, annualZakat, monthlyZakat });
  };

  // §Refresh — reset all USER INPUTS to 0 (fixed amounts like diri max
  // are preserved). Clears the calculation.
  const resetInputs = () => {
    setGajiPokok(0); setElaun(0); setKomisyen(0); setBonus(0); setLainLain(0);
    setIsteriCount(0); setAnakBawahCount(0); setAnakIPTCount(0);
    setIbuBapa(0); setRawatan(0); setKesihatanKronik(0); setKwspLtat(0);
    setTabungHaji(0); // §reset F too
    setCalculated(null);
  };

  const fmt = (n: number) => `RM ${Number(n).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const dash = '—';

  return (
    <div className="mt-2 border-2 border-amber-300 bg-amber-50/30 rounded-lg p-4 space-y-4">
      {/* Title */}
      <div>
        <h5 className="text-[12px] font-bold text-amber-900">Income Zakat Calculation (Had Kifayah Method)</h5>
        <p className="text-[9px] text-muted-foreground italic mt-0.5">Calculate your annual / monthly Zakat Pendapatan based on the JAWHAR / MAIPk formula.</p>
      </div>

      {/* §A — Income from all sources (table layout) */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold text-amber-800 border-b border-amber-300 pb-1">A. Income from All Sources</div>
        <table className="w-full text-[10px]">
          <thead>
            <tr className="text-muted-foreground text-[9px]">
              <th className="text-left font-medium py-1">Component</th>
              <th className="text-left font-medium py-1">Formula / Input</th>
              <th className="text-right font-medium py-1">Amount (RM)</th>
            </tr>
          </thead>
          <tbody>
            {[
              { label: 'Basic Salary',     val: gajiPokok, set: setGajiPokok },
              { label: 'Allowance',        val: elaun,    set: setElaun },
              { label: 'Commission',       val: komisyen, set: setKomisyen },
              { label: 'Bonus',            val: bonus,    set: setBonus },
              { label: 'Others',           val: lainLain, set: setLainLain },
            ].map(row => (
              <tr key={row.label} className="border-t border-amber-200/50">
                <td className="py-1">{row.label}</td>
                <td className="py-1 text-muted-foreground text-[9px]">Annual income</td>
                <td className="py-1 text-right">
                  <Input type="number" min={0} step="0.01" value={row.val} onChange={e => row.set(Math.max(0, Number(e.target.value)))} className="h-7 text-[10px] text-right w-28 ml-auto" />
                </td>
              </tr>
            ))}
            <tr className="bg-amber-100/50 font-bold border-t-2 border-amber-300">
              <td className="py-1.5" colSpan={2}>TOTAL INCOME (A)</td>
              <td className="py-1.5 text-right font-mono">{fmt(A_live)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* §B — Less allowed expenses (table layout) */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold text-amber-800 border-b border-amber-300 pb-1">B. Less Allowed Expenses</div>
        <table className="w-full text-[10px]">
          <thead>
            <tr className="text-muted-foreground text-[9px]">
              <th className="text-left font-medium py-1">Component</th>
              <th className="text-left font-medium py-1">Calculation Method</th>
              <th className="text-right font-medium py-1">Amount (RM)</th>
            </tr>
          </thead>
          <tbody>
            {/* §1. Diri — fixed at DIRI_MAX, NOT user-editable per user spec */}
            <tr className="border-t border-amber-200/50 bg-amber-100/30">
              <td className="py-1">1. Self <span className="text-[8px] text-amber-700 ml-1">(fixed)</span></td>
              <td className="py-1 text-muted-foreground text-[9px]">Up to maximum {fmt(DIRI_MAX)} per year</td>
              <td className="py-1 text-right font-mono">{fmt(DIRI_MAX)}</td>
            </tr>
            {/* §2. Isteri — count-based (1–4) × RM 5,000 max each, similar to 3a */}
            <tr className="border-t border-amber-200/50">
              <td className="py-1">2. Wife</td>
              <td className="py-1 text-muted-foreground text-[9px]">{fmt(ISTERI_PER_WIFE)} × number of wives (max 4)</td>
              <td className="py-1 text-right">
                <div className="flex items-center justify-end gap-1">
                  <Input type="number" min={0} max={4} step="1" value={isteriCount} onChange={e => setIsteriCount(Math.min(4, Math.max(0, Math.floor(Number(e.target.value)))))} className="h-7 text-[10px] text-right w-16" />
                  <span className="text-[9px] text-muted-foreground">×{fmt(ISTERI_PER_WIFE)}</span>
                </div>
                <div className="text-[9px] text-right font-mono mt-0.5">{fmt(isteriCount * ISTERI_PER_WIFE)}</div>
              </td>
            </tr>
            <tr className="border-t border-amber-200/50">
              <td className="py-1">3a. Dependent Children</td>
              <td className="py-1 text-muted-foreground text-[9px]">{fmt(ANAK_BAWAH_PER_CHILD)} × number of children</td>
              <td className="py-1 text-right">
                <div className="flex items-center justify-end gap-1">
                  <Input type="number" min={0} step="1" value={anakBawahCount} onChange={e => setAnakBawahCount(Math.max(0, Math.floor(Number(e.target.value))))} className="h-7 text-[10px] text-right w-16" />
                  <span className="text-[9px] text-muted-foreground">×{fmt(ANAK_BAWAH_PER_CHILD)}</span>
                </div>
                <div className="text-[9px] text-right font-mono mt-0.5">{fmt(anakBawahCount * ANAK_BAWAH_PER_CHILD)}</div>
              </td>
            </tr>
            <tr className="border-t border-amber-200/50">
              <td className="py-1">3b. Children in Higher Education (IPT)</td>
              <td className="py-1 text-muted-foreground text-[9px]">{fmt(ANAK_IPT_PER_CHILD)} × number of children</td>
              <td className="py-1 text-right">
                <div className="flex items-center justify-end gap-1">
                  <Input type="number" min={0} step="1" value={anakIPTCount} onChange={e => setAnakIPTCount(Math.max(0, Math.floor(Number(e.target.value))))} className="h-7 text-[10px] text-right w-16" />
                  <span className="text-[9px] text-muted-foreground">×{fmt(ANAK_IPT_PER_CHILD)}</span>
                </div>
                <div className="text-[9px] text-right font-mono mt-0.5">{fmt(anakIPTCount * ANAK_IPT_PER_CHILD)}</div>
              </td>
            </tr>
            <tr className="border-t border-amber-200/50">
              <td className="py-1">4. Contribution to Parents</td>
              <td className="py-1 text-muted-foreground text-[9px]">Up to maximum {fmt(presets.ibuBapaMax)} per year</td>
              <td className="py-1 text-right">
                <Input type="number" min={0} max={presets.ibuBapaMax} step="0.01" value={ibuBapa} onChange={e => setIbuBapa(Math.min(Math.max(0, Number(e.target.value)), presets.ibuBapaMax))} className="h-7 text-[10px] text-right w-28 ml-auto" />
              </td>
            </tr>
            <tr className="border-t border-amber-200/50">
              <td className="py-1">5a. Medical Expenses</td>
              <td className="py-1 text-muted-foreground text-[9px]">Up to {fmt(presets.rawatanMax)}</td>
              <td className="py-1 text-right">
                <Input type="number" min={0} max={presets.rawatanMax} step="0.01" value={rawatan} onChange={e => setRawatan(Math.min(Math.max(0, Number(e.target.value)), presets.rawatanMax))} className="h-7 text-[10px] text-right w-28 ml-auto" />
              </td>
            </tr>
            <tr className="border-t border-amber-200/50">
              <td className="py-1">5b. Chronic Illness</td>
              <td className="py-1 text-muted-foreground text-[9px]">Up to {fmt(presets.kesihatanKronikMax)}</td>
              <td className="py-1 text-right">
                <Input type="number" min={0} max={presets.kesihatanKronikMax} step="0.01" value={kesihatanKronik} onChange={e => setKesihatanKronik(Math.min(Math.max(0, Number(e.target.value)), presets.kesihatanKronikMax))} className="h-7 text-[10px] text-right w-28 ml-auto" />
              </td>
            </tr>
            <tr className="border-t border-amber-200/50">
              <td className="py-1">6. EPF / LTAT</td>
              <td className="py-1 text-muted-foreground text-[9px]">Actual deduction</td>
              <td className="py-1 text-right">
                <Input type="number" min={0} step="0.01" value={kwspLtat} onChange={e => setKwspLtat(Math.max(0, Number(e.target.value)))} className="h-7 text-[10px] text-right w-28 ml-auto" />
              </td>
            </tr>
            <tr className="bg-amber-100/50 font-bold border-t-2 border-amber-300">
              <td className="py-1.5" colSpan={2}>TOTAL ALLOWED EXPENSES (B)</td>
              <td className="py-1.5 text-right font-mono">{fmt(B_live)}</td>
            </tr>
          </tbody>
        </table>
      </div>


      {/* §C — Net Income (no table header, just formula + result) */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold text-amber-800 border-b border-amber-300 pb-1">C. Net Income</div>
        <div className="flex items-center justify-between text-[10px] py-1">
          <div className="text-muted-foreground font-mono text-[9px]">C = A − B</div>
          <div className="text-right font-mono">
            {calculated ? (
              <span>
                {fmt(calculated.A)} − {fmt(calculated.B)} = <strong className="text-amber-900">{fmt(calculated.C)}</strong>
              </span>
            ) : dash}
          </div>
        </div>
      </div>

      {/* §D — Current Nisab Threshold (no table header) */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold text-amber-800 border-b border-amber-300 pb-1">D. Current Nisab Threshold</div>
        <div className="flex items-center justify-between text-[10px] py-1">
          <div className="text-muted-foreground text-[9px]">Backend-managed threshold</div>
          <div className="text-right font-mono font-bold text-amber-900">{fmt(presets.nisab)}</div>
        </div>
      </div>

      {/* §E — Eligible Zakat Income (no table header) */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold text-amber-800 border-b border-amber-300 pb-1">E. Eligible Zakat Income</div>
        <div className="flex items-center justify-between text-[10px] py-1">
          <div className="text-muted-foreground font-mono text-[9px]">E = C if C ≥ D, else 0</div>
          <div className="text-right font-mono">
            {calculated ? (
              calculated.E > 0 ? (
                <span>
                  {fmt(calculated.C)} ≥ {fmt(calculated.D)} ⇒ <strong className="text-amber-900">{fmt(calculated.E)}</strong>
                </span>
              ) : (
                <span className="text-red-700">
                  {fmt(calculated.C)} &lt; {fmt(calculated.D)} ⇒ <strong>0 (below Nisab)</strong>
                </span>
              )
            ) : dash}
          </div>
        </div>
      </div>

      {/* §F — Tabung Haji Deduction — user-editable, default 0 per user spec (no table header) */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold text-amber-800 border-b border-amber-300 pb-1">F. Tabung Haji Deduction</div>
        <div className="flex items-center justify-between text-[10px] py-1">
          <div className="text-muted-foreground text-[9px]">Annual Tabung Haji contribution</div>
          <div className="text-right">
            <Input
              type="number"
              min={0}
              step="0.01"
              value={tabungHaji}
              onChange={e => setTabungHaji(Math.max(0, Number(e.target.value)))}
              className="h-7 text-[10px] text-right w-28 ml-auto"
            />
          </div>
        </div>
      </div>

      {/* §Calculate Zakat button + Reset icon button — side by side per user
          spec ("move the refresh button next to the calculate zakat"). */}
      <div className="flex items-center gap-2 pt-1">
        <Button
          size="sm"
          className="text-[11px] h-9 bg-amber-600 hover:bg-amber-700 text-white font-semibold flex-1"
          onClick={calculateZakat}
        >
          Calculate Zakat
        </Button>
        <button
          onClick={resetInputs}
          title="Reset all fields to 0 (fixed amounts preserved)"
          aria-label="Reset calculator fields"
          className="flex items-center gap-1.5 px-2.5 h-9 rounded-md border border-amber-300 text-amber-700 hover:bg-amber-100 text-[10px] font-medium flex-shrink-0"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          Reset
        </button>
      </div>

      {/* §G — Net Income after Tabung Haji Deduction (no table header) */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold text-amber-800 border-b border-amber-300 pb-1">G. Net Income after Tabung Haji Deduction</div>
        <div className="flex items-center justify-between text-[10px] py-1">
          <div className="text-muted-foreground font-mono text-[9px]">G = E − F</div>
          <div className="text-right font-mono">
            {calculated ? (
              <span>
                {fmt(calculated.E)} − {fmt(calculated.F)} = <strong className="text-amber-900">{fmt(calculated.G)}</strong>
              </span>
            ) : dash}
          </div>
        </div>
      </div>

      {/* §H — Annual Zakat (no table header) */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold text-amber-800 border-b border-amber-300 pb-1">H. Annual Zakat</div>
        <div className="flex items-center justify-between text-[10px] py-1">
          <div className="text-muted-foreground font-mono text-[9px]">H = G × {(presets.zakatRate * 100).toFixed(1)}% (unrounded)</div>
          <div className="text-right font-mono">
            {calculated ? (
              <span>
                {fmt(calculated.G)} × {presets.zakatRate} = <strong className="text-amber-900">{fmt(calculated.annualZakat)}</strong>
                <div className="text-[8px] text-muted-foreground">unrounded: {calculated.H_unrounded.toFixed(3)}</div>
              </span>
            ) : dash}
          </div>
        </div>
      </div>

      {/* §I — Monthly Zakat Deduction (from UNROUNDED H, no table header) */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold text-emerald-800 border-b border-emerald-300 pb-1">I. Monthly Zakat Deduction</div>
        <div className="flex items-center justify-between text-[10px] py-1 bg-emerald-50/40 -mx-1 px-1 rounded">
          <div className="text-muted-foreground font-mono text-[9px]">I = H (unrounded) ÷ 12</div>
          <div className="text-right font-mono font-bold text-emerald-900">
            {calculated ? (
              <span>
                {calculated.H_unrounded.toFixed(3)} ÷ 12 = <strong>{fmt(calculated.monthlyZakat)}</strong>
              </span>
            ) : dash}
          </div>
        </div>
      </div>

      {/* §Negative-amount / below-Nisab notice — English */}
      {calculated && (calculated.C < 0 || calculated.E === 0) && (
        <div className="p-3 bg-red-50 border-2 border-red-300 rounded-md text-[11px] text-red-900 leading-relaxed">
          <strong>Not required to pay Zakat.</strong>{' '}
          {calculated.C < 0
            ? <>Net income (C = {fmt(calculated.C)}) is negative. There is no Zakat Pendapatan obligation for this year.</>
            : <>Net income (C = {fmt(calculated.C)}) does not exceed the Current Nisab Threshold (D = {fmt(calculated.D)}). There is no Zakat Pendapatan obligation for this year.</>}
        </div>
      )}

      {/* §Apply buttons — only enabled when calculation succeeds + amount > 0 */}
      {calculated && calculated.annualZakat > 0 && (
        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-amber-300">
          <Button variant="outline" size="sm" className="text-[10px] h-8 flex-1 border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => onApplyAmount(calculated.monthlyZakat)}>
            Apply Monthly Amount — RM {calculated.monthlyZakat.toFixed(2)}
          </Button>
          <Button variant="outline" size="sm" className="text-[10px] h-8 flex-1 border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => onApplyAmount(calculated.annualZakat)}>
            Apply Annual Amount — RM {calculated.annualZakat.toFixed(2)}
          </Button>
        </div>
      )}

      {/* §NOTES 1-5 — translated to English per user spec */}
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-md space-y-1.5">
        <div className="text-[10px] font-bold text-amber-900 mb-1">NOTES</div>
        <ol className="text-[9px] text-amber-900 leading-relaxed list-decimal pl-4 space-y-1">
          <li>The self deduction takes into account a minimum monthly income of RM 900.00 based on the expenditure for the basic needs of an individual.</li>
          <li>Dependent children are allowed a deduction of RM 2,300.00 per person per year, including children who are not yet working, while children still studying at higher-education institutions (IPT) are allowed a deduction of RM 2,800.00 per year.</li>
          <li>Deduction is only allowed if there is a contribution to parents, and is limited to RM 3,000.00 per year.</li>
          <li>The deduction for medical treatment is only allowed for oneself and household members up to RM 500.00. If the cost of treatment is borne by the employer or takaful, the deduction is not allowed.</li>
          <li>For those with dependants who have chronic health problems, an additional deduction of RM 2,400.00 per year per individual is allowed.</li>
        </ol>
      </div>

      {/* §Contact our Amil / Zakat representative */}
      <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-md text-[10px] text-amber-900 leading-relaxed">
        <div className="font-semibold mb-0.5">For clarity or guidance on your Zakat calculation, contact our Amil or Zakat representative:</div>
        <div className="text-[10px] font-mono">📞 +605-368-8000 ext. 8505</div>
        <div className="text-[10px]"><a href="mailto:zakat@utp.edu.my" className="text-blue-600 underline">✉ zakat@utp.edu.my</a></div>
        <div className="text-[9px] text-muted-foreground italic mt-1">Office hours: Monday – Friday, 8:30 AM – 5:00 PM (MYT).</div>
      </div>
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
