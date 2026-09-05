'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { categories } from '@/lib/wireframe-data';
import { useNav } from '@/app/page';
import { SharedSiteFooter as SharedSiteFooterImpl } from '@/components/wireframe/wf-shared';

// Shared set of languages (BM, ENG, Chinese, Arabic, Indian/Tamil) — matches the homepage.
const LANGUAGES = [
  { code: 'bm', label: 'Bahasa Melayu' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文 (Chinese)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ta', label: 'தமிழ் (Indian/Tamil)' },
];

/*
 * SharedSiteNav — public site navigation banner. Used across multiple
 * wireframe pages (Contribution, TAZU, Campaign Detail) so they all share
 * the same navigation as the landing page. Selection is maintained per
 * user instruction ("maintain selection as is") — meaning the current
 * screen is highlighted in the navigation.
 */
function SharedSiteNav({ activeScreen }: { activeScreen: string }) {
  const { navigateTo } = useNav();
  const [langOpen, setLangOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState(LANGUAGES.find(l => l.code === 'en')!);
  // Globe-only language toggle with 5-second language-code display (matches homepage §A.1)
  const [langDisplayCode, setLangDisplayCode] = useState<string | null>(null);
  const startLangDisplay = (code: string) => {
    setLangDisplayCode(code.toUpperCase());
    setTimeout(() => setLangDisplayCode(null), 5000);
  };

  return (
    <div className="border rounded-lg p-3 bg-muted/30">
      <div className="flex items-center justify-between gap-4">
        {/* LEFT: UTP logo + main public navigation */}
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
              const target = item === 'Alumni' ? 'alumni' : item === 'Sustainability' ? 'homepage' : 'homepage';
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

        {/* RIGHT: Giving to UTP + U-Nexus + Language (globe only) + Alumni Sign In */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <Button
            size="sm"
            className={`text-[10px] h-7 ${activeScreen === 'contribution' ? 'bg-emerald-700 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'} hidden sm:inline-flex`}
            onClick={() => navigateTo('contribution')}
          >
            Giving to UTP
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-[10px] h-7 hidden sm:inline-flex"
            onClick={() => alert('Wireframe: U-Nexus portal (Phase 2).')}
          >
            U-Nexus
          </Button>

          {/* Language selector — globe icon only, matches homepage §A.1 */}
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

/*
 * SharedSiteFooter — public site footer. Delegates to the shared module's
 * SharedSiteFooter (which embeds the TCC modal popup, the shield + "Privacy,
 * Data & AI" link, and the cookie icon — both open the TCC).
 */
function SharedSiteFooter() {
  return <SharedSiteFooterImpl />;
}

/*
 * Campaign data — per-category campaign list with a focal person
 * (face/placeholder, name, position, contact number, email).
 * §B — Each campaign's focal person is shown alongside the campaign
 * selector so donors know who to contact.
 */
interface FocalPerson {
  name: string;
  position: string;
  phone: string;
  email: string;
}
interface Campaign {
  name: string;
  progress: number; // 0–100
  category: string;  // matches one of the categories[] entries
  focal?: FocalPerson;
}

const CAMPAIGNS_BY_CATEGORY: Record<string, Campaign[]> = {
  'Scholarships': [
    {
      name: 'Digital Futures Scholarship',
      progress: 45,
      category: 'Scholarships',
      focal: { name: 'Dr. Aisha Rahman', position: 'Dean of Admissions & Scholarship Chair', phone: '+605-368-8000 ext. 8501', email: 'aisha.rahman@utp.edu.my' },
    },
    {
      name: 'Merit Scholarship for Underprivileged Students',
      progress: 60,
      category: 'Scholarships',
      focal: { name: 'Ms. Nurul Huda', position: 'Scholarship Office Manager', phone: '+605-368-8000 ext. 8502', email: 'nurul.huda@utp.edu.my' },
    },
  ],
  'Academic Programs': [
    {
      name: 'Petroleum Engineering Excellence Fund',
      progress: 38,
      category: 'Academic Programs',
      focal: { name: 'Dr. Mohd Azrin', position: 'Head, Petroleum Engineering', phone: '+605-368-8000 ext. 8210', email: 'azrin@utp.edu.my' },
    },
  ],
  'Endowed Chairs': [
    {
      name: 'Endowed Chair in AI & Data Science',
      progress: 72,
      category: 'Endowed Chairs',
      focal: { name: 'Prof. Dr. Ahmad Faisal', position: 'Chairholder, AI & Data Science', phone: '+605-368-8000 ext. 8301', email: 'ahmad.faisal@utp.edu.my' },
    },
    {
      name: 'Endowed Chair in Sustainable Energy',
      progress: 30,
      category: 'Endowed Chairs',
      focal: { name: 'Prof. Dr. Siti Khadijah', position: 'Chairholder, Sustainable Energy', phone: '+605-368-8000 ext. 8302', email: 'siti.khadijah@utp.edu.my' },
    },
  ],
  'Research': [
    {
      name: 'Carbon Capture Research Initiative',
      progress: 50,
      category: 'Research',
      focal: { name: 'Dr. Rajesh Kumar', position: 'Principal Investigator, CCUS', phone: '+605-368-8000 ext. 8401', email: 'rajesh.kumar@utp.edu.my' },
    },
  ],
  'Student Affairs Programs': [
    {
      name: 'Student Wellness & Counselling Fund',
      progress: 55,
      category: 'Student Affairs Programs',
      focal: { name: 'Ms. Lim Wei Ming', position: 'Director, Student Affairs', phone: '+605-368-8000 ext. 8601', email: 'weiming.lim@utp.edu.my' },
    },
  ],
  'Grants': [
    {
      name: 'Faculty Research Grant Pool',
      progress: 42,
      category: 'Grants',
      focal: { name: 'Dr. Tan Boon Kiat', position: 'Research Grant Coordinator', phone: '+605-368-8000 ext. 8405', email: 'boon.kiat@utp.edu.my' },
    },
  ],
  'Library': [
    {
      name: 'Library Digital Transformation',
      progress: 28,
      category: 'Library',
      focal: { name: 'Ms. Siti Aminah', position: 'University Librarian', phone: '+605-368-8000 ext. 8701', email: 'siti.aminah@utp.edu.my' },
    },
  ],
  'Capital Projects': [
    {
      name: 'New Research Laboratory Building',
      progress: 15,
      category: 'Capital Projects',
      focal: { name: 'Ir. Hassan bin Othman', position: 'Director, Facilities & Capital Projects', phone: '+605-368-8000 ext. 8801', email: 'hassan.othman@utp.edu.my' },
    },
  ],
};

// Focal Person Card — reusable component for showing the focal person's
// face (placeholder icon), name, position, contact number, email.
function FocalPersonCard({ focal }: { focal: FocalPerson }) {
  return (
    <div className="border rounded-lg p-3 bg-emerald-50/30">
      <div className="flex items-start gap-3">
        {/* Focal person face — placeholder image icon per user instruction */}
        <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
          <svg className="w-7 h-7 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21v-1a8 8 0 0 1 16 0v1" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-semibold text-foreground">{focal.name}</div>
          <div className="text-[9px] text-muted-foreground leading-relaxed">{focal.position}</div>
          <div className="mt-1.5 space-y-0.5 text-[9px] text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
              <span className="truncate">{focal.phone}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
              <span className="truncate text-blue-600 underline cursor-pointer" onClick={() => alert(`Wireframe: email ${focal.email}`)}>{focal.email}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WFContribution() {
  const { navigateTo } = useNav();
  const [step, setStep] = useState(1);
  const [alumniChecked, setAlumniChecked] = useState(false);
  // §B — Track selected category + campaign so the "Active campaigns in this
  // category" section updates dynamically when the user picks a category.
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  // §B — Zakat option: when selected, opens a modal popup explaining the
  // user will be redirected to the TAZU page since it's a different process.
  const [showZakatRedirect, setShowZakatRedirect] = useState(false);

  // §3 — Taxable Receipt Option (within the Contribution Journey → Your Information)
  // Contributors can indicate whether they wish to receive/redeem an income
  // tax-deductible / taxable contribution receipt, where applicable.
  const [requestTaxReceipt, setRequestTaxReceipt] = useState(false);

  // §B — Anonymous donation: a prominent checkbox in Step 1. When ticked,
  // the donor's personal details are NOT collected — clicking "Continue"
  // skips Step 2 (Your Info) and goes directly to Step 3 (Payment). The
  // tax receipt option is automatically disabled (a tax receipt requires
  // contactable donor information).
  const [donateAnonymously, setDonateAnonymously] = useState(false);

  // Active campaigns for the selected category (empty array if no category selected)
  const activeCampaigns: Campaign[] = selectedCategory
    ? (CAMPAIGNS_BY_CATEGORY[selectedCategory] ?? [])
    : [];
  const selectedCampaignMeta = activeCampaigns.find(c => c.name === selectedCampaign) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Contribution Journey</h2>
        <Badge variant="secondary" className="text-xs">GC004 · GC005 · GC006 · GC008 · GC014</Badge>
      </div>

      {/* §B — Shared site navigation banner. Selection is maintained: the
          "Giving to UTP" button is highlighted because this is the contribution page. */}
      <SharedSiteNav activeScreen="contribution" />

      {/* Transaction Reference Bar — GC005.
          §B — Session management note: the Unique Session ID is generated at
          the start of each contribution attempt. The session is push/pull — the
          client pushes the request, the server pulls the data and processes
          it concurrently. The Unique Session ID is sufficient to maintain
          session integrity even under concurrent load (e.g. a "big bang"
          charity event with 100,000 simultaneous donations), because:
            1. Each session ID is globally unique (UUID v4).
            2. Each payment carries a GC014 idempotency key derived from the
               session ID, so duplicate pushes (double-clicks, retries,
               duplicate webhooks) cannot create duplicate charges.
            3. The server processes each session independently and
               statelessly — no shared in-memory session state.
          This means horizontal scaling (multiple server instances) is safe
          and no donor session is "lost" even under high concurrency. */}
      <div className="flex items-center justify-between p-3 bg-muted/30 border rounded-lg">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-[10px]">GC005</Badge>
          <span className="text-[10px] text-muted-foreground">Session Reference:</span>
          <code className="text-xs font-mono font-semibold text-foreground">SES-2026-00912-A3F7</code>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-[10px]">GC006</Badge>
          <span className="text-[10px] text-muted-foreground">Session timeout: 14:58 remaining</span>
        </div>
      </div>

      {/* Session management note — answers the user's question about 100,000
          concurrent donations. The Unique Session ID + GC014 idempotency key
          is sufficient. */}
      <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-[9px] text-blue-900 leading-relaxed">
        <strong>Session management under concurrent load:</strong> The Unique Session ID (UUID v4) generated
        at the start of each contribution attempt, combined with the <strong>GC014 idempotency key</strong>{' '}
        at the payment gateway layer, is sufficient to maintain session integrity even under high-concurrency
        events (e.g. a &quot;big bang&quot; charity drive with 100,000 simultaneous donations). The flow is push/pull —
        the client <em>pushes</em> the request, the server <em>pulls</em> and processes each session independently
        and statelessly. Duplicate pushes (double-clicks, retries, duplicate webhooks) cannot create duplicate
        charges because of the idempotency key. Horizontal scaling (multiple server instances) is safe; no
        donor session is lost.
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2 px-4">
        {['Gift Details', 'Your Info', 'Payment', 'Confirmation'].map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${i < step ? 'bg-emerald-600 text-white' : i === step - 1 ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-600' : 'bg-muted text-muted-foreground'}`}>
              {i < step ? '✓' : i + 1}
            </div>
            <span className={`text-[10px] ${i === step - 1 ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>{s}</span>
            {i < 3 && <div className={`flex-1 h-px ${i < step - 1 ? 'bg-emerald-600' : 'bg-muted'}`} />}
          </div>
        ))}
      </div>

      {/* Step 1: Gift Details — GC004, Appendix A */}
      {step === 1 && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <Card className="border-dashed">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">How would you like to give?</CardTitle>
                <p className="text-[10px] text-muted-foreground">GC004 — Category is optional; undesignated is the default path.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* §B — Prominent "I want to donate anonymously" checkbox.
                    When ticked, the donor's personal details are NOT collected
                    (Step 2 is skipped) — clicking "Continue" goes directly to
                    Step 3 (Payment). The tax receipt option is automatically
                    disabled (a tax receipt requires contactable donor info). */}
                <div className={`border-2 rounded-lg p-4 transition-colors ${donateAnonymously ? 'border-emerald-400 bg-emerald-50/40' : 'border-amber-300 bg-amber-50/30'}`}>
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="donate-anonymously"
                      checked={donateAnonymously}
                      onChange={e => {
                        setDonateAnonymously(e.target.checked);
                        if (e.target.checked) {
                          // Disable the tax receipt option — anonymous donations
                          // cannot receive a tax receipt (no contactable donor info).
                          setRequestTaxReceipt(false);
                        }
                      }}
                      className="w-5 h-5 mt-0.5 accent-emerald-600 flex-shrink-0"
                    />
                    <div className="flex-1">
                      <label htmlFor="donate-anonymously" className="text-sm font-semibold cursor-pointer text-foreground">
                        I want to donate anonymously
                      </label>
                      <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                        Your personal details will <strong>not</strong> be collected. You will skip the &quot;Your Info&quot; step
                        and go directly to the payment gateway. Your contribution will be recorded as &quot;Anonymous&quot; on
                        public recognition. <strong>Note:</strong> an anonymous donation cannot receive an income tax-deductible
                        receipt (a receipt requires contactable donor information).
                      </p>
                    </div>
                  </div>
                </div>

                {/* Primary CTA — Appendix A default */}
                <div className="border-2 border-emerald-400 rounded-lg p-4 bg-emerald-50/50 cursor-pointer">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="designation"
                      defaultChecked
                      onChange={() => { setSelectedCategory(null); setSelectedCampaign(null); }}
                      className="w-4 h-4 accent-emerald-600"
                    />
                    <div>
                      <Label className="text-sm font-semibold">Give Wherever Most Needed</Label>
                      <p className="text-[10px] text-muted-foreground">Your gift supports UTP&apos;s highest-priority needs. One-tap giving — no category required.</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 py-1">
                  <div className="flex-1 h-px bg-muted" />
                  <span className="text-[10px] text-muted-foreground">OR choose a specific category</span>
                  <div className="flex-1 h-px bg-muted" />
                </div>

                {/* Category Selection — Secondary Optional Path.
                    §B — Clicking a category updates the "Active campaigns in
                    this category" section below dynamically. */}
                <div className="grid grid-cols-2 gap-2">
                  {categories.map(cat => (
                    <div
                      key={cat}
                      className={`border rounded-lg p-3 cursor-pointer transition-colors ${selectedCategory === cat ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/50'}`}
                      onClick={() => { setSelectedCategory(cat); setSelectedCampaign(null); }}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="designation"
                          checked={selectedCategory === cat}
                          onChange={() => { setSelectedCategory(cat); setSelectedCampaign(null); }}
                          className="w-3.5 h-3.5 accent-emerald-600"
                        />
                        <Label className="text-[11px] cursor-pointer">{cat}</Label>
                      </div>
                    </div>
                  ))}

                  {/* §B — Zakat option: clicking opens a modal popup that explains
                      the redirect to the TAZU page (different process route). */}
                  <div
                    className={`border-2 rounded-lg p-3 cursor-pointer transition-colors ${selectedCategory === 'Zakat' ? 'border-amber-400 bg-amber-50/50' : 'border-amber-200 hover:bg-amber-50/30'}`}
                    onClick={() => setShowZakatRedirect(true)}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="designation"
                        checked={selectedCategory === 'Zakat'}
                        onChange={() => setShowZakatRedirect(true)}
                        className="w-3.5 h-3.5 accent-amber-600"
                      />
                      <Label className="text-[11px] cursor-pointer font-medium text-amber-800">Zakat (TAZU)</Label>
                    </div>
                    <div className="text-[9px] text-amber-700 mt-1">Opens a separate Zakat process</div>
                  </div>
                </div>

                {/* Active campaigns in the selected category — §B — updates dynamically.
                    Includes focal person details per campaign. */}
                <div className="border rounded-lg p-3 bg-muted/20">
                  <Label className="text-[10px] text-muted-foreground">
                    Active campaigns in this category{selectedCategory ? `: ${selectedCategory}` : ' (select a category above)'}:
                  </Label>
                  {selectedCategory === null ? (
                    <div className="mt-2 text-[10px] text-muted-foreground italic p-3 border rounded-md bg-white">
                      Select a category above to see the active campaigns and their focal persons.
                    </div>
                  ) : activeCampaigns.length === 0 ? (
                    <div className="mt-2 text-[10px] text-muted-foreground italic p-3 border rounded-md bg-white">
                      No active campaigns in {selectedCategory} at the moment. Please choose &quot;Give Wherever Most Needed&quot; or another category.
                    </div>
                  ) : (
                    <div className="mt-2 space-y-3">
                      {activeCampaigns.map(c => (
                        <div key={c.name} className={`p-3 bg-white rounded-md border ${selectedCampaign === c.name ? 'border-emerald-400 ring-1 ring-emerald-200' : ''}`}>
                          <div
                            className="flex items-center justify-between cursor-pointer"
                            onClick={() => setSelectedCampaign(c.name)}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="radio"
                                checked={selectedCampaign === c.name}
                                onChange={() => setSelectedCampaign(c.name)}
                                className="w-3.5 h-3.5 accent-emerald-600"
                              />
                              <div>
                                <div className="text-[11px] font-medium">{c.name}</div>
                                <div className="w-32 h-1.5 bg-muted rounded-full mt-1">
                                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${c.progress}%` }} />
                                </div>
                              </div>
                            </div>
                            <Badge variant="secondary" className="text-[9px]">{c.progress}%</Badge>
                          </div>
                          {/* §B — Focal person face + position + contact number + email */}
                          {c.focal && (
                            <div className="mt-2.5">
                              <FocalPersonCard focal={c.focal} />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Amount Selection — GC016 Recurring */}
                <div>
                  <Label className="text-sm font-semibold">Gift Amount (RM)</Label>
                  <div className="grid grid-cols-4 gap-2 mt-2">
                    {['50', '100', '250', '500', '1,000', '5,000'].map(a => (
                      <div key={a} className="border rounded-md p-2 text-center text-xs cursor-pointer hover:bg-muted/50">RM {a}</div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Input placeholder="Custom amount" className="h-9 text-sm" />
                  </div>
                </div>

                {/* Recurring / Pledge — GC016 */}
                <div className="border rounded-lg p-3 space-y-2">
                  <Label className="text-xs font-semibold">GC016 — Recurring / Pledge Giving</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="border rounded-md p-2 text-center text-[10px] bg-muted/50 font-medium">One-Time</div>
                    <div className="border rounded-md p-2 text-center text-[10px] cursor-pointer hover:bg-muted/50">Monthly</div>
                    <div className="border rounded-md p-2 text-center text-[10px] cursor-pointer hover:bg-muted/50">Multi-Year Pledge</div>
                  </div>
                  <p className="text-[9px] text-muted-foreground">Monthly auto-charge, pledge balance tracking, and reminders supported.</p>
                </div>

                {/* Fee Coverage — GC008 */}
                <div className="flex items-center gap-3 p-3 border rounded-lg">
                  <Checkbox id="fee-cover" />
                  <Label htmlFor="fee-cover" className="text-[11px]">
                    <span className="font-medium">Cover the processing fee</span>
                    <span className="text-muted-foreground"> (GC008) — I want 100% of my gift to reach the initiative.</span>
                  </Label>
                  <span className="ml-auto text-[10px] text-muted-foreground">+RM 3.50</span>
                </div>
              </CardContent>
            </Card>
          </div>
          {/* Sidebar Summary */}
          <div className="space-y-4">
            <Card className="border-dashed">
              <CardContent className="p-4 space-y-3">
                <h4 className="text-xs font-semibold">Gift Summary</h4>
                <Separator />
                <div className="space-y-2 text-[11px]">
                  <div className="flex justify-between"><span className="text-muted-foreground">Designation</span><span>{selectedCampaign ?? 'Where Most Needed'}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span>RM 500.00</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Frequency</span><span>One-Time</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Processing Fee</span><span>RM 3.50</span></div>
                  {/* §B — Show anonymous mode in summary */}
                  {donateAnonymously && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Donor mode</span>
                      <span className="text-emerald-700 font-medium">Anonymous</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between font-semibold"><span>Total</span><span>RM 503.50</span></div>
                </div>
                {/* §B — When "I want to donate anonymously" is ticked, Continue
                    skips Step 2 (Your Info) and goes directly to Step 3 (Payment). */}
                <Button
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => setStep(donateAnonymously ? 3 : 2)}
                >
                  {donateAnonymously ? 'Continue to Payment →' : 'Continue'}
                </Button>
                {donateAnonymously && (
                  <p className="text-[9px] text-emerald-700 text-center leading-relaxed">
                    Anonymous mode — your info step will be skipped.
                  </p>
                )}
              </CardContent>
            </Card>
            <Card className="border-dashed">
              <CardContent className="p-3">
                <div className="text-[9px] text-muted-foreground space-y-1">
                  <p><strong>GC005:</strong> Unique transaction ref generated at session start</p>
                  <p><strong>GC014:</strong> Payment idempotency at gateway layer — duplicate clicks/webhooks cannot create double charges</p>
                  <p><strong>CS001:</strong> SSL/TLS encrypted, PDPA-compliant, PETRONAS CSF aligned</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Step 2: Donor Info — DP017 Alumni ID, GC011 */}
      {step === 2 && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <Card className="border-dashed">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Your Information</CardTitle>
                <p className="text-[10px] text-muted-foreground">GC011 — Centralised data, no duplicate identity stores. DP017 — Alumni self-ID reuses Entra ID.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Alumni Self-Identification — DP017 + Points Collection */}
                <div className={`border-2 rounded-lg p-4 transition-colors ${alumniChecked ? 'border-amber-400 bg-amber-50/30' : 'border-muted bg-muted/10'}`}>
                  <div className="flex items-center gap-3">
                    <Checkbox checked={alumniChecked} onCheckedChange={(checked) => setAlumniChecked(checked === true)} />
                    <div>
                      <Label className="text-xs font-semibold cursor-pointer" onClick={() => setAlumniChecked(!alumniChecked)}>I am a UTP Alumnus</Label>
                      <p className="text-[10px] text-muted-foreground">DP017 — Link this gift to your alumni profile. Earn alumni reward points for every contribution.</p>
                    </div>
                  </div>
                  {alumniChecked && (
                    <div className="mt-3 ml-6 space-y-3 border-t border-amber-200 pt-3">
                      <p className="text-[9px] text-amber-700 font-medium">Verify your alumni identity to earn reward points</p>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <Label className="text-[10px] text-muted-foreground">Student / Matrix No.</Label>
                          <Input className="h-8 mt-1 text-[10px]" placeholder="e.g. 12345" />
                        </div>
                        <div>
                          <Label className="text-[10px] text-muted-foreground">Phone Number</Label>
                          <Input className="h-8 mt-1 text-[10px]" placeholder="+60 12-345 6789" />
                        </div>
                        <div>
                          <Label className="text-[10px] text-muted-foreground">NRIC / Passport</Label>
                          <Input className="h-8 mt-1 text-[10px]" placeholder="Last 4 digits" />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="text-[10px]">Sign in with Entra ID</Button>
                        <Button variant="outline" size="sm" className="text-[10px]">Verify via OTP</Button>
                      </div>
                      <div className="flex items-center gap-2 p-2 bg-amber-100 rounded-md">
                        <Badge className="bg-amber-600 text-white text-[8px]">POINTS</Badge>
                        <span className="text-[9px] text-amber-800">This RM 500 gift = <strong>500 Alumni Points</strong>. Points can be redeemed for in-kind services, event access, and exclusive alumni benefits.</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-[11px]">Full Name *</Label><Input className="h-9 mt-1 text-sm" placeholder="As per IC/Passport" /></div>
                  <div><Label className="text-[11px]">Email *</Label><Input className="h-9 mt-1 text-sm" placeholder="donor@email.com" /></div>
                  <div><Label className="text-[11px]">Phone</Label><Input className="h-9 mt-1 text-sm" placeholder="+60" /></div>
                  <div><Label className="text-[11px]">Company / Organisation</Label><Input className="h-9 mt-1 text-sm" placeholder="Optional" /></div>
                </div>

                <div>
                  <Label className="text-[11px]">Anonymous Giving</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Checkbox id="anon" />
                    <Label htmlFor="anon" className="text-[10px] text-muted-foreground">Show my name as &quot;Anonymous&quot; on public recognition (Section D — PDPA default disclosure)</Label>
                  </div>
                </div>

                <div>
                  <Label className="text-[11px]">Communication Consent</Label>
                  <div className="space-y-1 mt-1">
                    <div className="flex items-center gap-2"><Checkbox /><Label className="text-[10px]">Receive campaign progress updates (GC013)</Label></div>
                    <div className="flex items-center gap-2"><Checkbox /><Label className="text-[10px]">Receive outcome &amp; impact reports</Label></div>
                    <div className="flex items-center gap-2"><Checkbox /><Label className="text-[10px]">Subscribe to &quot;Writing Home&quot; cultivation newsletter (DP012)</Label></div>
                  </div>
                </div>

                {/* §3 — Taxable Receipt Option (within Contribution Journey → Your Information) */}
                <div className="border-2 border-emerald-200 rounded-lg p-3 bg-emerald-50/40">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="tax-receipt"
                      checked={requestTaxReceipt}
                      onCheckedChange={(checked) => setRequestTaxReceipt(checked === true)}
                      className="mt-0.5"
                    />
                    <div className="flex-1">
                      <Label htmlFor="tax-receipt" className="text-[11px] font-medium cursor-pointer">
                        I would like to receive instructions for redeeming my eligible tax receipt.
                      </Label>
                      <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                        Subject to eligibility and applicable requirements. Where applicable, you will receive
                        instructions on how to redeem or obtain your income tax-deductible / taxable contribution
                        receipt after your contribution is confirmed.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="space-y-4">
            <Card className="border-dashed">
              <CardContent className="p-4 space-y-3">
                <h4 className="text-xs font-semibold">Gift Summary</h4>
                <Separator />
                <div className="space-y-2 text-[11px]">
                  <div className="flex justify-between"><span className="text-muted-foreground">Designation</span><span>{selectedCampaign ?? 'Where Most Needed'}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span>RM 500.00</span></div>
                  <Separator />
                  <div className="flex justify-between font-semibold"><span>Total</span><span>RM 503.50</span></div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
                  <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => setStep(3)}>Continue</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Step 3: Payment — GC014 Idempotency */}
      {step === 3 && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <Card className="border-dashed">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Payment</CardTitle>
                <p className="text-[10px] text-muted-foreground">GC014 — Idempotency key at gateway layer. Double-click / duplicate webhook = single charge. GC003 — No unnecessary CAPTCHA where payment gateway already provides fraud prevention.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[10px] text-amber-800">
                  <strong>GC006 — Session Inactivity:</strong> Your session will expire in 14:58. Incomplete sessions are automatically terminated to prevent unintended transactions.
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="border-2 border-emerald-400 rounded-lg p-3 text-center cursor-pointer">
                    <div className="text-[11px] font-semibold">Credit / Debit Card</div>
                    <div className="text-[9px] text-muted-foreground mt-1">Visa, Mastercard</div>
                  </div>
                  <div className="border rounded-lg p-3 text-center cursor-pointer hover:bg-muted/50">
                    <div className="text-[11px] font-semibold">Online Banking</div>
                    <div className="text-[9px] text-muted-foreground mt-1">FPX, JomPAY</div>
                  </div>
                  <div className="border rounded-lg p-3 text-center cursor-pointer hover:bg-muted/50">
                    <div className="text-[11px] font-semibold">Bank Transfer</div>
                    <div className="text-[9px] text-muted-foreground mt-1">For amounts &gt; RM 10K</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Input placeholder="Card Number" className="text-sm" />
                  <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="MM / YY" className="text-sm" />
                    <Input placeholder="CVV" className="text-sm" />
                  </div>
                </div>
                <div className="p-3 bg-muted/30 border rounded-lg text-[10px] text-muted-foreground space-y-1">
                  <p><strong>GC014 — Idempotency:</strong> A unique idempotency key (separate from the session reference) is sent with this payment request. Even if you click &quot;Pay&quot; twice or the gateway sends a duplicate webhook, only one charge will be created.</p>
                  <p><strong>GC003 — No CAPTCHA:</strong> The payment gateway provides its own fraud prevention. No additional CAPTCHA is imposed on the donor.</p>
                </div>
                <div className="flex gap-2">
                  {/* §B — In anonymous mode, Back goes to Step 1 (not Step 2,
                      which is skipped). */}
                  <Button variant="outline" className="flex-1" onClick={() => setStep(donateAnonymously ? 1 : 2)}>← Back</Button>
                  <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-sm" onClick={() => setStep(4)}>Pay RM 503.50</Button>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="space-y-4">
            <Card className="border-dashed">
              <CardContent className="p-4 space-y-3">
                <h4 className="text-xs font-semibold">Order Summary</h4>
                <Separator />
                <div className="space-y-2 text-[11px]">
                  <div className="flex justify-between"><span className="text-muted-foreground">Ref</span><code className="text-[9px]">SES-2026-00912-A3F7</code></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Donor</span><span>{donateAnonymously ? 'Anonymous' : 'Ahmad bin Ismail'}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Gift</span><span>RM 500.00</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Fee Coverage</span><span>RM 3.50</span></div>
                  <Separator />
                  <div className="flex justify-between font-semibold"><span>Total</span><span>RM 503.50</span></div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Step 4: Confirmation — GC015 Receipt, GC009 NPS */}
      {step === 4 && (
        <div className="max-w-lg mx-auto space-y-4">
          <Card className="border-emerald-200 bg-emerald-50/30">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl">✓</div>
              <h3 className="text-lg font-bold text-foreground">Thank You{donateAnonymously ? '!' : ', Ahmad!'}</h3>
              <p className="text-sm text-muted-foreground mt-2">Your contribution of <strong>RM 500.00</strong> to &quot;{selectedCampaign ?? 'Give Wherever Most Needed'}&quot; has been received{donateAnonymously ? ' as an anonymous donor.' : '.'}</p>
              <div className="mt-4 p-3 bg-white border rounded-lg text-left space-y-2 text-[11px]">
                <div className="flex justify-between"><span className="text-muted-foreground">Transaction ID</span><code className="font-mono">TXN-2026-00912</code></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Receipt No.</span><code className="font-mono">RCP-2026-00912</code></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Date</span><span>1 Sep 2026, 16:04 MYT</span></div>
                <Separator />
                <p className="text-[9px] text-muted-foreground"><strong>GC015:</strong> Tax-deductible receipt generated automatically. Sequentially numbered. Available for download.</p>
              </div>
              <Button variant="outline" className="mt-4 text-[10px]">Download Receipt (PDF)</Button>
            </CardContent>
          </Card>

          {/* §3 — Tax Receipt Redemption Note (when option is selected) */}
          {requestTaxReceipt ? (
            <Card className="border-2 border-emerald-300 bg-emerald-50/40">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 bg-emerald-600 text-white rounded-full flex items-center justify-center flex-shrink-0 font-bold">★</div>
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-emerald-900">Your Tax Receipt — How to Redeem</h4>
                    <p className="text-[11px] text-emerald-900 leading-relaxed mt-1">
                      You indicated you would like to receive instructions for redeeming your eligible tax receipt.
                      <strong> Subject to eligibility and applicable requirements</strong>, follow the steps below to obtain
                      your income tax-deductible / taxable contribution receipt:
                    </p>
                    <ol className="list-decimal pl-5 mt-2 space-y-1 text-[11px] text-emerald-900 leading-relaxed">
                      <li>Check your registered email for an automated message containing your tax receipt redemption link.</li>
                      <li>Click the <strong>&quot;Redeem Tax Receipt&quot;</strong> button in the email to open the receipt portal.</li>
                      <li>Verify your contribution details and download the official tax receipt (PDF format).</li>
                      <li>Retain the receipt for your income tax filing — it is eligible for tax rebate / deduction under applicable laws.</li>
                    </ol>
                    <div className="flex flex-col sm:flex-row gap-2 mt-3">
                      <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px]" onClick={() => alert('Wireframe: Email with redemption link sent (simulated).')}>
                        Resend Redemption Email
                      </Button>
                      <Button size="sm" variant="outline" className="text-[10px] border-emerald-300 text-emerald-700 hover:bg-emerald-50" onClick={() => alert('Wireframe: Opens tax receipt redemption portal.')}>
                        Open Receipt Portal →
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed">
              <CardContent className="p-3">
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  <strong>Note:</strong> You did not request a tax receipt for this contribution. If you wish to obtain an
                  income tax-deductible receipt later, please contact <span className="underline">giving@utp.edu.my</span>
                  with your Receipt No. (RCP-2026-00912).
                </p>
              </CardContent>
            </Card>
          )}

          {/* NPS Modal — GC009 / C.1 */}
          <Card className="border-dashed">
            <CardContent className="p-6 text-center">
              <Badge variant="outline" className="mb-3 text-[10px]">C.1 — NPS Collection (Success State)</Badge>
              <h4 className="text-sm font-semibold">How was your giving experience?</h4>
              <p className="text-[10px] text-muted-foreground mt-1">Your feedback helps us improve. Score tagged per-campaign and site-wide.</p>
              <div className="flex justify-center gap-1 mt-4">
                {[0,1,2,3,4,5,6,7,8,9,10].map(n => (
                  <div key={n} className={`w-8 h-8 rounded border flex items-center justify-center text-xs cursor-pointer ${n >= 9 ? 'bg-emerald-100 border-emerald-300' : n >= 7 ? 'bg-amber-50 border-amber-200' : 'bg-muted'}`}>
                    {n}
                  </div>
                ))}
              </div>
              <div className="flex justify-center gap-6 mt-2 text-[9px] text-muted-foreground">
                <span>Detractors (0-6)</span><span>Passives (7-8)</span><span>Promoters (9-10)</span>
              </div>
              <textarea placeholder="Optional comment (blank is a valid submission)" className="w-full mt-3 border rounded-md p-2 text-[11px] h-16 resize-none" />
              <Button variant="outline" className="mt-3 text-[10px]">Submit Feedback</Button>
              <p className="text-[9px] text-muted-foreground mt-2">Reports: Per-campaign NPS + Site-wide NPS. Exportable on demand &amp; scheduled monthly.</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* §B — Shared site footer */}
      <SharedSiteFooter />

      {/* §B — Zakat redirect modal popup. Opens when user clicks the Zakat
          category option in Step 1. Explains that this will redirect to the
          TAZU page since Zakat is a different process route entirely. */}
      {showZakatRedirect && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          onClick={() => setShowZakatRedirect(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-5 pb-3 flex items-center justify-between border-b">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-700 font-bold">Z</div>
                <h3 className="text-sm font-bold">Zakat — Separate Process Route</h3>
              </div>
              <button onClick={() => setShowZakatRedirect(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">{'\u2715'}</button>
            </div>
            <div className="p-5 space-y-3 text-[11px] leading-relaxed">
              <p className="text-muted-foreground">
                You selected <strong>Zakat (TAZU)</strong>. Zakat contributions follow a different process
                route entirely — they are managed by <strong>Tabung Amanah Zakat UTP (TAZU)</strong> under
                separate governance, and are not processed through this general contribution journey.
              </p>
              <p className="text-muted-foreground">
                You will be redirected to the TAZU page to continue. If you wish to make a non-Zakat
                contribution instead, close this dialog and select a different category.
              </p>
              <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[9px] text-amber-800">
                <strong>Eligible for tax rebate</strong>, subject to applicable requirements.
              </div>
            </div>
            <div className="p-5 pt-3 border-t flex gap-2">
              <Button variant="outline" className="text-[10px] flex-1" onClick={() => setShowZakatRedirect(false)}>
                Stay on this page
              </Button>
              <Button className="bg-amber-600 hover:bg-amber-700 text-white text-[10px] flex-1" onClick={() => { setShowZakatRedirect(false); navigateTo('tazu'); }}>
                Go to TAZU page →
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
