'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNav } from '@/app/page';

// Shared set of languages (BM, ENG, Chinese, Arabic, Indian/Tamil) — matches the homepage.
const LANGUAGES = [
  { code: 'bm', label: 'Bahasa Melayu' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文 (Chinese)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ta', label: 'தமிழ் (Indian/Tamil)' },
];

// Shared site navigation banner — used across multiple wireframe pages.
// §C — Same navigation banner as the landing page, with current selection
// maintained (TAZU is highlighted when activeScreen === 'tazu').
function SharedSiteNav({ activeScreen }: { activeScreen: string }) {
  const { navigateTo } = useNav();
  const [langOpen, setLangOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState(LANGUAGES.find(l => l.code === 'en')!);
  const [langDisplayCode, setLangDisplayCode] = useState<string | null>(null);
  const startLangDisplay = (code: string) => {
    setLangDisplayCode(code.toUpperCase());
    setTimeout(() => setLangDisplayCode(null), 5000);
  };

  return (
    <div className="border rounded-lg p-3 bg-muted/30">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src="/logo.svg"
            alt="UTP"
            className="h-6 w-auto flex-shrink-0"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden'); }}
          />
          <span className="w-20 h-6 bg-muted rounded flex items-center justify-center text-[10px] text-muted-foreground font-medium hidden">UTP Logo</span>
          <div className="hidden md:flex items-center gap-4">
            {['Education', 'About UTP', 'Partnership', 'Sustainability', 'Alumni'].map(item => {
              const target = item === 'Alumni' ? 'alumni' : 'homepage';
              const isActive = (item === 'Alumni' && activeScreen === 'alumni') ||
                               (item !== 'Alumni' && activeScreen === 'homepage');
              return (
                <span
                  key={item}
                  onClick={() => navigateTo(target)}
                  className={`text-xs cursor-pointer ${isActive ? 'text-emerald-600 font-medium' : 'text-muted-foreground hover:text-foreground'}`}
                >{item}</span>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <Button
            size="sm"
            className="text-[10px] h-7 bg-emerald-600 hover:bg-emerald-700 text-white hidden sm:inline-flex"
            onClick={() => navigateTo('contribution')}
          >
            Giving to UTP
          </Button>
          <Button
            variant="outline"
            size="sm"
            className={`text-[10px] h-7 hidden sm:inline-flex ${activeScreen === 'tazu' ? 'border-amber-400 text-amber-700' : ''}`}
            onClick={() => alert('Wireframe: U-Nexus portal (Phase 2).')}
          >
            U-Nexus
          </Button>
          <div className="relative">
            <button
              onClick={() => setLangOpen(!langOpen)}
              className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
              aria-label="Change language"
              title={`Language: ${selectedLang.label}`}
            >
              {langDisplayCode ? (
                <span className="text-[10px] font-bold text-emerald-600 animate-pulse">{langDisplayCode}</span>
              ) : (
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              )}
            </button>
            {langOpen && (
              <div className="absolute right-0 top-full mt-1 w-44 bg-white border rounded-lg shadow-lg z-50 py-1">
                {LANGUAGES.map(lang => (
                  <button
                    key={lang.code}
                    onClick={() => { setSelectedLang(lang); setLangOpen(false); startLangDisplay(lang.code); }}
                    className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center justify-between ${selectedLang.code === lang.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
                  >
                    <span>{lang.label}</span>
                    {selectedLang.code === lang.code && <span className="text-emerald-600">{'\u2713'}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button variant="outline" size="sm" className="text-[10px] h-7">Alumni Sign In</Button>
        </div>
      </div>
    </div>
  );
}

// Shared site footer — used across multiple wireframe pages.
function SharedSiteFooter() {
  const { navigateTo } = useNav();
  return (
    <div className="border rounded-lg p-4 bg-muted/20">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[{ h: 'Give', items: ['Give Now', 'Campaigns', 'Zakat (TAZU)', 'SDG Activities'] },
          { h: 'About', items: ['Yayasan UTP', 'Our Impact', 'Annual Report', 'Governance'] },
          { h: 'Alumni', items: ['Alumni Portal', 'Events', 'Directory', 'Career Board'] },
          { h: 'Trust', items: ['Cookie Settings', 'PDPA Notice', 'Data Residency'] }].map(s => (
          <div key={s.h}>
            <div className="text-[10px] font-semibold text-foreground mb-1">{s.h}</div>
            <div className="space-y-0.5">
              {s.items.map((item: string) => (
                <div
                  key={item}
                  className="text-[9px] text-muted-foreground cursor-pointer hover:text-foreground"
                  onClick={
                    item === 'Give Now' ? () => navigateTo('contribution') :
                    item === 'Zakat (TAZU)' ? () => navigateTo('tazu') :
                    item === 'Alumni Portal' ? () => navigateTo('alumni') :
                    () => alert(`Wireframe: ${item}`)
                  }
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 pt-3 border-t flex items-center justify-between flex-wrap gap-2">
        <span className="text-[9px] text-muted-foreground">
          {'\u00a9'} 2026 Institute of Technology PETRONAS Sdn. Bhd. (ITPSB)
          <sup className="ml-0.5">[Company No: 199501023672 (352875 U)]</sup>
          , also known as Universiti Teknologi PETRONAS (UTP) <sup className="ml-0.5"> MOHE DU003(A)</sup>
        </span>
        <button
          onClick={() => alert('Wireframe: Open Cookie Settings (Trust & Compliance Centre).')}
          className="flex items-center gap-1.5 text-[9px] text-blue-600 hover:text-blue-800 cursor-pointer"
          aria-label="Cookie Settings"
          title="Cookie Settings"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12C2 8 6 4 12 4s10 4 10 8" />
            <path d="M5 12c0-3 3-6 7-6s7 3 7 6" />
            <path d="M8 12c0-2 2-4 4-4s4 2 4 4v2" />
            <path d="M12 12v3" />
            <path d="M16 13c0 1-1 2-2 2" />
          </svg>
          Cookie Settings
        </button>
      </div>
    </div>
  );
}

// Zakat application data from the user's paste
const zakatApplications = [
  // Foundation & Undergraduate January 2026 Semester
  { semester: 'Foundation & Undergraduate January 2026 Semester', type: 'Full Foundation & Special Scheme Sponsorship (January 2026 Intake, NEW Students Only)', dates: '10 October 2025 - UTP application close', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate January 2026 Semester', type: 'TAZU Laptop Assistance', dates: '5 January - 15 January 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate January 2026 Semester', type: 'TAZU Academic Grant', dates: '5 January - 15 January 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate January 2026 Semester', type: 'Stipend Allowance (Tabung Kebajikan Zakat)', dates: '29 December 2025 - 18 January 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate January 2026 Semester', type: 'TAZU Ghorimin Assistance', dates: '15 April 2026 - 24 April 2026', status: 'Closed' as const },
  // Foundation & Undergraduate May 2026 Semester
  { semester: 'Foundation & Undergraduate May 2026 Semester', type: 'Full Foundation Program & Academic Grant (May 2026 Intake, NEW Students Only)', dates: '6 February 2026 - 17 April 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate May 2026 Semester', type: 'TAZU Laptop Assistance', dates: 'TBA', status: 'Upcoming' as const },
  { semester: 'Foundation & Undergraduate May 2026 Semester', type: 'TAZU Academic Grant', dates: '11 May 2026 - 25 May 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate May 2026 Semester', type: 'Stipend Allowance (Tabung Kebajikan Zakat)', dates: '27 April 2026 - 10 May 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate May 2026 Semester', type: 'Ghorimin Assistance', dates: '14 August 2026 - 21 August 2026', status: 'Open' as const },
  // Foundation & Undergraduate September 2026 Semester
  { semester: 'Foundation & Undergraduate September 2026 Semester', type: 'Full Foundation Program & Academic Grant (September 2026 Intake, NEW Students Only)', dates: 'TBA', status: 'Upcoming' as const },
  { semester: 'Foundation & Undergraduate September 2026 Semester', type: 'Stipend Allowance (Tabung Kebajikan Zakat)', dates: 'TBA', status: 'Upcoming' as const },
  { semester: 'Foundation & Undergraduate September 2026 Semester', type: 'TAZU Laptop Assistance', dates: 'TBA', status: 'Upcoming' as const },
  { semester: 'Foundation & Undergraduate September 2026 Semester', type: 'TAZU Academic Grant', dates: 'TBA', status: 'Upcoming' as const },
  { semester: 'Foundation & Undergraduate September 2026 Semester', type: 'Ghorimin Assistance', dates: 'TBA', status: 'Upcoming' as const },
];

const semesters = [...new Set(zakatApplications.map(a => a.semester))];

// §C — Energising Futures Stories section data (3 testimonials with
// placeholder images, short few lines, and a "Read more >>" link).
const energisingStories = [
  {
    id: 1,
    title: 'TAZU helped me complete my studies at UTP',
    quote: 'Muhammad Najmuddin was solely supported by his mother when he entered UTP. His mother had decided to work to support everyone in the family after years of being a housewife. With a salary of a tailor, his mother struggled to support all three children, including Najmuddin, and his brother who was already in third year at UTP.',
  },
  {
    id: 2,
    title: '"TAZU was the answer to my prayer."',
    quote: 'Fatin Najihah almost gave up in her studies during her second year at UTP when she learned that her father had a major stroke and would take time to recover. It was a daunting moment for her family after finding out her father, a taxi driver, had to drive on his own to the hospital as it was suspected that his blood pressure was extremely high.',
  },
  {
    id: 3,
    title: '"Zakat has given a great impact to my life."',
    quote: 'Muhammad Saifullah Hassan, the youngest of seven siblings, was raised in a household where his father was a house builder, who retired while Saifullah was still in secondary school. The role was then taken over by his eldest sibling, who provided for their family from thereon.',
  },
];

// §C — Appointed Amil contacts (6+ persons). Clicking "Contact Amil"
// opens a modal popup listing these people with image, contact number,
// and extension.
interface AmilContact {
  name: string;
  position: string;
  phone: string;
  ext: string;
  email: string;
}
const amilContacts: AmilContact[] = [
  { name: 'Ustaz Mohd Yusof bin Hassan', position: 'Senior Amil / TAZU Office Lead', phone: '+605-368-8000', ext: '8901', email: 'mohd.yusof@utp.edu.my' },
  { name: 'Ustazah Siti Khadijah binti Ibrahim', position: 'Amil — Perak Zone', phone: '+605-368-8000', ext: '8902', email: 'siti.khadijah@utp.edu.my' },
  { name: 'Ustaz Ahmad Faizal bin Rahman', position: 'Amil — Selangor Zone', phone: '+605-368-8000', ext: '8903', email: 'ahmad.faizal@utp.edu.my' },
  { name: 'Ustazah Nurul Huda binti Abdullah', position: 'Amil — KL Zone', phone: '+605-368-8000', ext: '8904', email: 'nurul.huda@utp.edu.my' },
  { name: 'Ustaz Hassan bin Mahmood', position: 'Amil — Penang Zone', phone: '+605-368-8000', ext: '8905', email: 'hassan.mahmood@utp.edu.my' },
  { name: 'Ustazah Aishah binti Sulaiman', position: 'Amil — Johor Zone', phone: '+605-368-8000', ext: '8906', email: 'aishah.sulaiman@utp.edu.my' },
  { name: 'Ustaz Faizullah bin Othman', position: 'Amil — Sabah/Sarawak Zone', phone: '+605-368-8000', ext: '8907', email: 'faizullah.othman@utp.edu.my' },
];

export function WFTazu() {
  const { navigateTo } = useNav();
  // §C — Tab order per user instruction:
  //   1. Make a Zakat Contribution (intro, background, objectives, dalil, annual report, stories)
  //   2. Zakat Payment Methods
  //   3. Apply for Zakat Benefits
  const [activeTab, setActiveTab] = useState<'contribution' | 'payment' | 'application'>('contribution');
  const [selectedSemester, setSelectedSemester] = useState(semesters[semesters.length - 1]);
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);
  const [showMyCareerX, setShowMyCareerX] = useState(false);
  // §C — Amil contact modal popup (opens from "Contact Amil" in Payment Methods tab)
  const [showAmilModal, setShowAmilModal] = useState(false);

  const filteredApps = zakatApplications.filter(a => a.semester === selectedSemester);

  return (
    <div className="space-y-6">
      {/* Wireframe Label */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Tabung Amanah Zakat UTP (TAZU)</h2>
        <Badge className="text-xs bg-amber-100 text-amber-800 border-0">Zakat Contribution Option</Badge>
        <Badge variant="secondary" className="text-xs">Zakat Payment & Application Portal</Badge>
      </div>

      {/* §C — Shared site navigation banner */}
      <SharedSiteNav activeScreen="tazu" />

      {/* TAZU Header Card — clearly identified as a Zakat contribution option */}
      <Card className="border-2 border-amber-200 overflow-hidden">
        <CardContent className="p-0">
          <div className="bg-amber-600 text-white p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center text-xl font-bold">Z</div>
              <div>
                <h1 className="text-base font-bold">Zakat</h1>
                <p className="text-[11px] text-amber-100">Tabung Amanah Zakat UTP (TAZU) — Fulfil your Zakat obligation through UTP&apos;s dedicated Zakat fund. Managed separately under TAZU governance.</p>
              </div>
            </div>
          </div>
          <div className="p-4 bg-amber-50/50 border-b">
            <p className="text-[10px] text-amber-800 leading-relaxed">
              This is a <strong>Zakat contribution option</strong>. All Zakat payments are eligible for <strong>individual tax rebate under Income Tax Act 1967 Section 6A(3)</strong>.
              We welcome Muslim PETRONAS &amp; UTP Staff, UTP Alumni, and Parents of UTP Students to contribute to TAZU.
              Your meaningful contribution will go a long way in helping UTP Asnaf students to achieve their dreams at UTP.
            </p>
          </div>
          {/* Required note per §2.1: "Eligible for tax rebate, subject to applicable requirements." */}
          <div className="px-4 py-3 bg-white border-b">
            <div className="flex items-center gap-2 text-[10px]">
              <svg className="w-4 h-4 text-amber-600 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 12l2 2 4-4" /><circle cx="12" cy="12" r="10" /></svg>
              <span className="text-amber-900">
                <strong>Eligible for tax rebate</strong>, subject to applicable requirements.
              </span>
              <Button
                variant="link"
                size="sm"
                className="ml-auto text-[10px] h-6 p-0 text-amber-700 hover:text-amber-800"
                onClick={() => alert('Wireframe: Opens the TAZU portal (https://tazu.utp.edu.my) for further information and details regarding Zakat contributions.')}
              >
                Visit TAZU Portal →
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Tabs: §C — reordered: Make Zakat Contribution → Payment → Apply */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'contribution' | 'payment' | 'application')}>
        <TabsList className="mb-4 w-full justify-start flex-wrap h-auto gap-1">
          <TabsTrigger value="contribution" className="text-[10px]">Make a Zakat Contribution</TabsTrigger>
          <TabsTrigger value="payment" className="text-[10px]">Zakat Payment Methods</TabsTrigger>
          <TabsTrigger value="application" className="text-[10px]">Apply for Zakat Benefits</TabsTrigger>
        </TabsList>

        {/* ============================================================ */}
        {/* TAB 1: MAKE A ZAKAT CONTRIBUTION (simplified content)        */}
        {/* Introduction, Background, Objectives, Dalil, Annual Report,  */}
        {/* Energising Futures Stories                                    */}
        {/* ============================================================ */}
        <TabsContent value="contribution" className="space-y-4">
          {/* Action card — start the Zakat contribution journey */}
          <Card className="border-2 border-amber-200 bg-amber-50/30">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-amber-600 text-white rounded-lg flex items-center justify-center text-base font-bold flex-shrink-0">Z</div>
                <div>
                  <h3 className="text-sm font-semibold text-amber-900">Make a Zakat Contribution</h3>
                  <p className="text-[10px] text-amber-800 mt-0.5 leading-relaxed">
                    This option clearly identifies your contribution as a <strong>Zakat contribution</strong>.
                    You may also obtain an income tax-deductible receipt where eligible.
                  </p>
                </div>
              </div>
              <div className="p-3 bg-amber-100 border border-amber-300 rounded-lg text-[10px] text-amber-900 leading-relaxed">
                <strong>Eligible for tax rebate</strong>, subject to applicable requirements. After your contribution is confirmed, you will receive instructions for redeeming your eligible tax receipt through the confirmation screen and email receipt.
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  className="bg-amber-600 hover:bg-amber-700 text-white text-[11px] flex-1 h-9"
                  onClick={() => setActiveTab('payment')}
                >
                  Continue to Payment Methods →
                </Button>
                <Button
                  variant="outline"
                  className="border-amber-300 text-amber-700 hover:bg-amber-50 text-[11px] flex-1 h-9"
                  onClick={() => alert('Wireframe: Opens the TAZU portal (https://tazu.utp.edu.my) for further information.')}
                >
                  Open TAZU Portal &rarr;
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Introduction — §C: image placeholder added for friendly content */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Introduction</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 items-start">
                {/* Image placeholder — sized to fit next to text */}
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 border">
                  <svg className="w-10 h-10 md:w-12 md:h-12 text-muted-foreground/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed flex-1">
                  Zakat Management (ZM) is the unit at Universiti Teknologi PETRONAS (UTP) responsible
                  for the administration of Zakat collection and disbursement. ZM operates under
                  Tabung Amanah Zakat UTP (TAZU), the dedicated Zakat fund of UTP. This page explains
                  how TAZU was established, what it does, and how you can contribute.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Background — §C: image placeholder added for friendly content */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Background</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-[11px] text-muted-foreground leading-relaxed">
              <div className="flex gap-4 items-start">
                {/* Image placeholder — sized to fit next to text */}
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 border">
                  <svg className="w-10 h-10 md:w-12 md:h-12 text-muted-foreground/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                </div>
                <div className="flex-1 space-y-2">
                  <p>
                    Zakat Management (ZM) was established on <strong>1st September 2017</strong> under
                    the direction of the Vice Chancellor of Universiti Teknologi PETRONAS (UTP).
                  </p>
                  <p>
                    ZM has important roles which are zakat-related, supported by Tabung Amanah Zakat UTP (TAZU).
                  </p>
                  <p>
                    Starting from <strong>2011</strong>, TAZU is allowed to collect zakat among UTP and
                    PETRONAS staff after IPTSB signed a <strong>Memorandum of Understanding (MoU)</strong>{' '}
                    with <strong>Majlis Agama Islam &amp; Adat Melayu Perak (MAIPk)</strong>.
                  </p>
                  <p>
                    As a result of the MoU, <strong>50% of the collection</strong> will be returned to TAZU
                    to be distributed to the <strong>four categories of asnaf</strong> in UTP, namely:
                  </p>
                  <ul className="list-disc pl-5 mt-1 space-y-0.5">
                    <li><strong>Miskin</strong> — the poor</li>
                    <li><strong>Gharimin</strong> — those in debt</li>
                    <li><strong>Fisabilillah</strong> — in the path of Allah</li>
                    <li><strong>Amil</strong> — zakat administrators</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Objectives */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Objectives</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc pl-5 space-y-1 text-[11px] text-muted-foreground leading-relaxed">
                <li>Based on shariah principles.</li>
                <li>Continuous development of asnaf.</li>
                <li>Sustainability of education for asnaf.</li>
              </ul>
            </CardContent>
          </Card>

          {/* Dalil */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Dalil</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-[11px] text-muted-foreground leading-relaxed">
              {/* Al-Quran */}
              <div>
                <h4 className="text-[11px] font-semibold text-foreground mb-1">Al-Quran</h4>
                <div className="space-y-2 pl-3 border-l-2 border-amber-200">
                  <div>
                    <div className="text-[10px] font-medium text-amber-700">Surah Al-Baqarah; verse 43</div>
                    <p className="text-[10px] italic mt-0.5">&quot;Establish regular prayers and pay zakat, and give zakat and bow down with those who rukuk.&quot;</p>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-amber-700">Surah At-Taubah; verse 103</div>
                    <p className="text-[10px] italic mt-0.5">&quot;Take alms of their wealth in part, to the charity that you cleanse and purify them and pray for them for prayers to give peace for them. And Allah is Hearing, Knowing.&quot;</p>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-amber-700">Surah Al-An&apos;aam; verse 141</div>
                    <p className="text-[10px] italic mt-0.5">&quot;Eat the fruit when they bear fruit and fulfill their rights (duties) on the day of harvest (to be issued zakat).&quot;</p>
                  </div>
                </div>
              </div>

              {/* As-Sunnah */}
              <div>
                <h4 className="text-[11px] font-semibold text-foreground mb-1">As-Sunnah</h4>
                <div className="space-y-2 pl-3 border-l-2 border-amber-200">
                  <div>
                    <div className="text-[10px] font-medium text-amber-700">Narrated from Abdullah bin Umar, Prophet Muhammad SAW said:</div>
                    <p className="text-[10px] italic mt-0.5">&quot;Islam is built upon five pillars: Shahada is no God except Allah and Muhammad the messenger of Allah, establish regular prayers, pay zakat, fasting Ramadan and performing hajj.&quot; (Bukhari and Muslim)</p>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-amber-700">Hadith narrated by Ali RA:</div>
                    <p className="text-[10px] italic mt-0.5">&quot;He requires (zakat) for rich people from the Muslims on their property in accordance with the limits fuqara adequacy between them. Those poor people will not be lacking when they are hungry or naked, except for the behaviour of those rich in between them. Remember that God will punish them severely, and those with painful.&quot; (Ath-Thabrani)</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Annual Report */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Annual Report</CardTitle>
              <p className="text-[10px] text-muted-foreground">View how we utilised our funds in these reports:</p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {['2024', '2023', '2022', '2021', '2020'].map(year => (
                  <Button
                    key={year}
                    variant="outline"
                    size="sm"
                    className="text-[10px] border-amber-300 text-amber-700 hover:bg-amber-50"
                    onClick={() => alert(`Wireframe: Download TAZU Annual Report ${year} (PDF).`)}
                  >
                    {year}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* §C — Energising Futures Stories moved OUTSIDE the tabs (below) so it
              is visible on all tabs. Removed from this location per user request. */}
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 2: ZAKAT PAYMENT METHODS                                 */}
        {/* ============================================================ */}
        <TabsContent value="payment" className="space-y-4">
          <p className="text-[10px] text-muted-foreground">There are three (3) methods of payment for zakat:</p>

          <div className="grid md:grid-cols-3 gap-4">
            {/* Method 1: myCareerX */}
            <Card className={`border-2 overflow-hidden cursor-pointer transition-all ${paymentMethod === 'mycareerx' ? 'border-amber-400 ring-2 ring-amber-200' : 'border-amber-200 hover:border-amber-300'}`}
              onClick={() => setPaymentMethod('mycareerx')}>
              <CardContent className="p-0">
                <div className="bg-amber-500 text-white p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center text-lg font-bold">1</div>
                    <div>
                      <h3 className="text-sm font-bold">myCareerX</h3>
                      <p className="text-[9px] text-amber-100">Salary Deduction</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Pay zakat through <strong>monthly salary deduction</strong> via myCareerX.
                  </p>
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[9px] text-amber-800 leading-relaxed">
                    <strong>Eligibility:</strong> This option is available exclusively for <strong>UTP, PETRONAS, and its subsidiary personnel</strong> only.
                  </div>
                  <Button
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white text-[11px]"
                    onClick={(e) => { e.stopPropagation(); setShowMyCareerX(true); }}
                  >
                    Step-by-Step Guide &rarr;
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Method 2: Cash via Amil */}
            <Card className={`border-2 overflow-hidden cursor-pointer transition-all ${paymentMethod === 'amil' ? 'border-amber-400 ring-2 ring-amber-200' : 'border-amber-200 hover:border-amber-300'}`}
              onClick={() => setPaymentMethod('amil')}>
              <CardContent className="p-0">
                <div className="bg-amber-500 text-white p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center text-lg font-bold">2</div>
                    <div>
                      <h3 className="text-sm font-bold">Payment by Cash</h3>
                      <p className="text-[9px] text-amber-100">via Appointed Amil</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Contribute to TAZU via cash payment through our <strong>appointed Amil</strong> (authorised zakat collection representatives).
                  </p>
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[9px] text-amber-800 leading-relaxed">
                    <strong>Open to:</strong> Muslim PETRONAS & UTP Staff, UTP Alumni, and Parents of UTP Students.
                  </div>
                  {/* §C — Accepted Zakat types note */}
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-[9px] text-emerald-800 leading-relaxed">
                    <strong>We accept all types of zakat payment:</strong> pendapatan, perniagaan, wang simpanan, saham, emas, perak, KWSP, tanaman, ternakan. <strong>MAIPk official receipt</strong> will be provided for tax-rebate purposes.
                  </div>
                  <div className="text-[9px] text-muted-foreground leading-relaxed">
                    <p className="font-semibold text-foreground mb-1">Contact our appointed Amil:</p>
                    <p>Click below to view the list of appointed Amil with their contact details.</p>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full border-amber-300 text-amber-700 hover:bg-amber-50 text-[11px]"
                    onClick={(e) => { e.stopPropagation(); setShowAmilModal(true); }}
                  >
                    Contact Amil →
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Method 3: Online Transfer */}
            <Card className={`border-2 overflow-hidden cursor-pointer transition-all ${paymentMethod === 'online' ? 'border-amber-400 ring-2 ring-amber-200' : 'border-amber-200 hover:border-amber-300'}`}
              onClick={() => setPaymentMethod('online')}>
              <CardContent className="p-0">
                <div className="bg-amber-500 text-white p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center text-lg font-bold">3</div>
                    <div>
                      <h3 className="text-sm font-bold">Online Transfer</h3>
                      <p className="text-[9px] text-amber-100">DuitNow QR & Online Banking</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Transfer directly to TAZU&apos;s bank account via <strong>DuitNow QR</strong> or <strong>Online Banking</strong>.
                  </p>

                  <Separator />

                  {/* DuitNow QR */}
                  <div>
                    <h4 className="text-[10px] font-semibold mb-2">DuitNow QR</h4>
                    <div className="border rounded-lg p-3 flex items-center justify-center bg-white">
                      <div className="w-32 h-32 bg-muted rounded-lg flex items-center justify-center text-[10px] text-muted-foreground text-center leading-relaxed">
                        DUITNOW QR<br />Placeholder<br /><span className="text-[8px]">Scan to pay</span>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Online Banking Details */}
                  <div>
                    <h4 className="text-[10px] font-semibold mb-2">Online Banking</h4>
                    <div className="p-3 bg-muted/30 rounded-lg space-y-1.5 text-[10px]">
                      <div className="flex justify-between"><span className="text-muted-foreground">Bank</span><span className="font-semibold">Bank Islam Berhad</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Account Name</span><span className="font-semibold">TABUNG AMANAH ZAKAT UTP</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Account No.</span><span className="font-mono font-bold text-amber-700">08086010016936</span></div>
                    </div>
                  </div>

                  {/* §C — Tax rebate note for online transfer */}
                  <div className="p-2.5 bg-amber-100/80 border border-amber-300 rounded-lg text-[9px] text-amber-900 leading-relaxed">
                    <strong>* Kindly email your Full Name, NRIC, Phone Number, Home Address and Proof of Payment to <span className="underline">zakat@utp.edu.my</span> for tax rebate purposes.</strong>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tax Rebate Notice */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[9px] text-amber-800 leading-relaxed">
            <strong>Important:</strong> Kindly email your <strong>Full Name, NRIC, Phone Number, Home Address</strong> and <strong>Proof of Payment</strong> to <span className="font-semibold underline">zakat@utp.edu.my</span> for tax rebate purposes.
          </div>

          {/* Action / information button linking to TAZU portal (§2.1) */}
          <div className="flex flex-col sm:flex-row gap-2 p-3 bg-amber-50/60 border border-amber-300 rounded-lg">
            <div className="text-[10px] text-amber-900 leading-relaxed flex-1">
              <strong>Need more information about Zakat contributions?</strong>
              Visit the TAZU portal for further information and details regarding Zakat contributions, eligibility, and the application process.
            </div>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white text-[11px] h-9"
              onClick={() => alert('Wireframe: Opens the TAZU portal (https://tazu.utp.edu.my) for further information.')}
            >
              Open TAZU Portal &rarr;
            </Button>
          </div>

          {/* TAZU Scope Note */}
          <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground space-y-1">
            <p><strong>TAZU Scope Decision (Section D):</strong></p>
            <p>&#8226; Zakat payment &rarr; out of scope for this platform (redirect to mycareerX, Amil, or bank transfer)</p>
            <p>&#8226; Non-Zakat endowment &rarr; tracked in the main contribution platform</p>
            <Badge variant="outline" className="text-[8px] border-amber-300 text-amber-700">PENDING: Legal confirmation required</Badge>
          </div>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 3: APPLY FOR ZAKAT BENEFITS                               */}
        {/* ============================================================ */}
        <TabsContent value="application" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Zakat Application Openings</h3>
              <p className="text-[10px] text-muted-foreground">Below are the openings for zakat application. Eligible UTP students may apply to receive zakat disbursement for financial support.</p>
            </div>
          </div>

          {/* Semester Selector */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-semibold">Semester:</span>
            <div className="flex border rounded-md overflow-hidden">
              {semesters.map(s => (
                <button
                  key={s}
                  onClick={() => setSelectedSemester(s)}
                  className={`px-3 py-1.5 text-[9px] transition-colors border-r last:border-r-0 whitespace-nowrap ${selectedSemester === s ? 'bg-amber-600 text-white font-medium' : 'bg-white text-muted-foreground hover:bg-muted/50'}`}
                >
                  {s.replace('Foundation & Undergraduate ', '').replace(' Semester', '')}
                </button>
              ))}
            </div>
          </div>

          {/* Application Table */}
          <Card className="border-dashed">
            <CardContent className="p-0">
              <table className="w-full text-[10px]">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-3 text-left font-medium">Type of Financial Aid</th>
                    <th className="p-3 text-left font-medium">Date Application</th>
                    <th className="p-3 text-center font-medium">Status</th>
                    <th className="p-3 text-center font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApps.map((app, i) => (
                    <tr key={i} className="border-b last:border-b-0 hover:bg-muted/20">
                      <td className="p-3">
                        <div className="font-medium">{app.type}</div>
                        {app.type.includes('NEW Students Only') && (
                          <div className="text-[8px] text-muted-foreground mt-0.5">New intake students only</div>
                        )}
                      </td>
                      <td className="p-3 text-muted-foreground">{app.dates}</td>
                      <td className="p-3 text-center">
                        <Badge
                          variant={app.status === 'Open' ? 'default' : app.status === 'Upcoming' ? 'outline' : 'secondary'}
                          className={`text-[8px] ${
                            app.status === 'Open' ? 'bg-emerald-600' :
                            app.status === 'Upcoming' ? 'border-blue-300 text-blue-700' :
                            'bg-muted text-muted-foreground'
                          }`}
                        >
                          {app.status === 'Open' ? 'Apply Now' : app.status}
                        </Badge>
                      </td>
                      <td className="p-3 text-center">
                        {app.status === 'Open' ? (
                          <Button className="bg-amber-600 hover:bg-amber-700 text-white text-[9px] h-7 px-3">Apply</Button>
                        ) : app.status === 'Upcoming' ? (
                          <Button variant="outline" className="text-[9px] h-7 px-3" disabled>Not Yet Open</Button>
                        ) : (
                          <Button variant="ghost" className="text-[9px] h-7 px-3 text-muted-foreground">Closed</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <div className="p-2 text-right text-[8px] text-muted-foreground">
            Updated: 14 August 2026
          </div>

          <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground leading-relaxed">
            <strong>Note:</strong> Applications are reviewed by the TAZU committee. Eligibility criteria apply. Students must be registered UTP students and meet the asnaf criteria as defined by TAZU governance. For enquiries, contact <span className="underline">zakat@utp.edu.my</span>.
          </div>
        </TabsContent>
      </Tabs>

      {/* ============================================================ */}
      {/* §C — ENERGISING FUTURES STORIES (visible on ALL tabs)         */}
      {/* Moved outside the Tabs so the stories are always visible     */}
      {/* regardless of which tab is selected.                        */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <CardTitle className="text-sm">Energising Futures Stories</CardTitle>
              <p className="text-[10px] text-muted-foreground">Real stories from asnaf students supported by TAZU.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="text-[10px] h-7 border-amber-300 text-amber-700 hover:bg-amber-50"
              onClick={() => alert('Wireframe: View more student candidate stories.')}
            >
              View more candidate stories →
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-3">
            {energisingStories.map(s => (
              <div key={s.id} className="border rounded-lg overflow-hidden flex flex-col hover:shadow-md transition-shadow">
                {/* Placeholder image icon — sized */}
                <div className="aspect-video bg-muted flex items-center justify-center">
                  <svg className="w-12 h-12 text-muted-foreground/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                </div>
                <div className="p-3 flex-1 flex flex-col">
                  <h4 className="text-[11px] font-semibold text-foreground leading-snug">{s.title}</h4>
                  <p className="text-[9px] text-muted-foreground mt-1.5 leading-relaxed flex-1 line-clamp-3">
                    {s.quote}
                  </p>
                  <button
                    onClick={() => alert(`Wireframe: Read full story — "${s.title}"`)}
                    className="text-[9px] text-amber-700 hover:text-amber-800 underline mt-2 self-start"
                  >
                    Read More &gt;&gt;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* §C — Shared site footer */}
      <SharedSiteFooter />

      {/* §C — Amil contact modal popup (6+ persons with image and contact number + extension) */}
      {showAmilModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          onClick={() => setShowAmilModal(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-5 pb-3 flex items-center justify-between border-b">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-700 font-bold">Z</div>
                <div>
                  <h3 className="text-sm font-bold">Appointed Amil — Contact List</h3>
                  <p className="text-[9px] text-muted-foreground">We accept all types of zakat payment. MAIPk official receipt will be provided for tax-rebate purposes.</p>
                </div>
              </div>
              <button onClick={() => setShowAmilModal(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 grid md:grid-cols-2 gap-3">
              {amilContacts.map((a, i) => (
                <div key={i} className="border rounded-lg p-3 flex items-start gap-3">
                  {/* Image placeholder icon */}
                  <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                    <svg className="w-7 h-7 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21v-1a8 8 0 0 1 16 0v1" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-semibold text-foreground">{a.name}</div>
                    <div className="text-[9px] text-muted-foreground leading-relaxed">{a.position}</div>
                    <div className="mt-1.5 space-y-0.5 text-[9px] text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                        <span>{a.phone} <span className="font-mono text-amber-700">ext. {a.ext}</span></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
                        <span className="truncate text-blue-600 underline cursor-pointer" onClick={() => alert(`Wireframe: email ${a.email}`)}>{a.email}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 pt-3 border-t">
              <p className="text-[9px] text-muted-foreground text-center leading-relaxed">
                <strong>Accepted zakat types:</strong> pendapatan, perniagaan, wang simpanan, saham, emas, perak, KWSP, tanaman, ternakan. <strong>MAIPk official receipt</strong> will be provided for tax-rebate purposes.
              </p>
              <Button variant="outline" className="w-full h-9 text-[10px] mt-2" onClick={() => setShowAmilModal(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}

      {/* myCareerX Step-by-Step Guide Modal */}
      {showMyCareerX && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowMyCareerX(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-5 pb-3 flex items-center justify-between border-b">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-600 text-sm font-bold">1</div>
                <h3 className="text-sm font-bold">Pay Zakat via myCareerX</h3>
              </div>
              <button onClick={() => setShowMyCareerX(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[10px] text-amber-800 leading-relaxed">
                <strong>Note:</strong> This option is available exclusively for <strong>UTP, PETRONAS, and its subsidiary personnel</strong>. Choose to pay zakat through monthly salary deduction via myCareerX.
              </div>
              <h4 className="text-[11px] font-semibold">Step-by-Step Guide to Fill in the Form at myCareerX</h4>
              <p className="text-[10px] text-muted-foreground leading-relaxed">For <strong>New Deduction</strong> or <strong>Increase Deduction</strong>:</p>
              <div className="space-y-2">
                {[
                  'Log in to myCareerX using your PETRONAS/UTP credentials.',
                  'Navigate to the Salary Deduction section.',
                  'Select "Zakat" from the deduction type dropdown.',
                  'Enter the monthly deduction amount (or increase amount for existing deduction).',
                  'Select "Tabung Amanah Zakat UTP (TAZU)" as the recipient.',
                  'Review and submit your deduction request.',
                  'Your zakat will be deducted monthly from your salary and channelled to TAZU.',
                ].map((step, i) => (
                  <div key={i} className="flex items-start gap-3 p-2 bg-muted/20 rounded-lg">
                    <div className="w-6 h-6 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0">{i + 1}</div>
                    <p className="text-[10px] text-foreground leading-relaxed pt-0.5">{step}</p>
                  </div>
                ))}
              </div>
              <p className="text-[9px] text-muted-foreground leading-relaxed">
                For changes to existing deductions or to stop a deduction, follow similar steps in myCareerX under the Salary Deduction management section.
              </p>
            </div>
            <div className="p-5 pt-3 border-t">
              <Button variant="outline" className="w-full h-9 text-[10px]" onClick={() => setShowMyCareerX(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
