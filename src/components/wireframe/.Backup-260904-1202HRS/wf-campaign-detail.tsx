'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { campaigns } from '@/lib/wireframe-data';
import { useNav } from '@/app/page';

// Shared set of languages — matches the homepage.
const LANGUAGES = [
  { code: 'bm', label: 'Bahasa Melayu' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文 (Chinese)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ta', label: 'தமிழ் (Indian/Tamil)' },
];

/*
 * §D — Shared site navigation banner + footer (same as landing page).
 * The campaign detail page also shows the focal person face/position/
 * contact number/email at the top of the campaign header.
 */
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
            className="text-[10px] h-7 hidden sm:inline-flex"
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

/*
 * Focal Person Card — used in the campaign header to show the campaign's
 * focal person: face (placeholder image icon), name, position, contact
 * number, and email (per §D / §B).
 */
interface FocalPerson {
  name: string;
  position: string;
  phone: string;
  email: string;
}
function FocalPersonCard({ focal }: { focal: FocalPerson }) {
  return (
    <div className="border rounded-lg p-3 bg-emerald-50/30">
      <div className="flex items-start gap-3">
        {/* Focal person face — placeholder image icon */}
        <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
          <svg className="w-7 h-7 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21v-1a8 8 0 0 1 16 0v1" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wide">Focal Person</div>
          <div className="text-[12px] font-semibold text-foreground">{focal.name}</div>
          <div className="text-[10px] text-muted-foreground leading-relaxed">{focal.position}</div>
          <div className="mt-1.5 space-y-0.5 text-[10px] text-muted-foreground">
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

export function WFCampaignDetail() {
  const { navigateTo } = useNav();
  const c = campaigns[0]; // Endowed Chair
  const progress = Math.round((c.raised / c.goal) * 100);

  // §D — Show/Hide toggle for the contact person (focal person) card
  // inside the "About This Campaign" section. Hidden by default.
  const [showFocalPerson, setShowFocalPerson] = useState(false);

  // §D — Focal person for the Endowed Chair in AI & Data Science campaign
  const focal: FocalPerson = {
    name: 'Prof. Dr. Ahmad Faisal bin Ismail',
    position: 'Chairholder, Endowed Chair in AI & Data Science',
    phone: '+605-368-8000 ext. 8301',
    email: 'ahmad.faisal@utp.edu.my',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Campaign Detail Page</h2>
        <Badge variant="secondary" className="text-xs">GC009 · DP002 · GC012</Badge>
      </div>

      {/* §D — Shared site navigation banner */}
      <SharedSiteNav activeScreen="campaign" />

      {/* Campaign Header — DP002 Campaign Front Page.
          §D — Focal person face/position/contact number/email shown here. */}
      <Card className="border-dashed">
        <CardContent className="p-0">
          <div className="bg-gradient-to-r from-slate-100 to-slate-50 p-6 md:p-8 rounded-t-lg">
            <div className="flex items-start gap-2 mb-3">
              <Badge variant="secondary" className="text-[10px]">{c.category}</Badge>
              <Badge className="bg-emerald-600 text-white text-[10px]">{c.status}</Badge>
              <Badge variant="outline" className="text-[10px] font-mono">DP002</Badge>
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-foreground">{c.name}</h1>
            <p className="text-xs text-muted-foreground mt-2 max-w-2xl leading-relaxed">
              Establish a permanently endowed chair to attract world-class faculty in artificial intelligence and data science,
              ensuring UTP remains at the forefront of technology education and research.
            </p>

            {/* §D refinement: focal person card removed from the campaign header.
                The focal person (contact person) is now shown in the "About This
                Campaign" section below, with a show/hide toggle button. */}
          </div>

          {/* Progress — GC012 Campaign Monitoring */}
          <div className="p-6 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold">Progress to Goal</span>
                <span className="text-xs font-bold text-emerald-600">{progress}%</span>
              </div>
              <Progress value={progress} className="h-3" />
              <div className="flex justify-between mt-1 text-[10px] text-muted-foreground">
                <span>RM {c.raised.toLocaleString()} raised</span>
                <span>Goal: RM {c.goal.toLocaleString()}</span>
              </div>
            </div>

            {/* KPIs — GC012 */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="text-center p-2 bg-muted/30 rounded-lg">
                <div className="text-lg font-bold">{c.donors}</div>
                <div className="text-[9px] text-muted-foreground">Total Donors</div>
              </div>
              <div className="text-center p-2 bg-muted/30 rounded-lg">
                <div className="text-lg font-bold">RM 16.7K</div>
                <div className="text-[9px] text-muted-foreground">Avg Gift Size</div>
              </div>
              <div className="text-center p-2 bg-muted/30 rounded-lg">
                <div className="text-lg font-bold">RM 12.5K</div>
                <div className="text-[9px] text-muted-foreground">Median Gift</div>
              </div>
              <div className="text-center p-2 bg-muted/30 rounded-lg">
                <div className="text-lg font-bold">78 days</div>
                <div className="text-[9px] text-muted-foreground">Est. Time to Goal</div>
              </div>
              <div className="text-center p-2 bg-muted/30 rounded-lg">
                <div className="text-lg font-bold">NPS 71</div>
                <div className="text-[9px] text-muted-foreground">Campaign NPS</div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() => navigateTo('contribution')}
              >
                Contribute to This Campaign
              </Button>
              <Button variant="outline">Share Campaign</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Campaign Description / Impact — GC009 */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <CardTitle className="text-sm">About This Campaign</CardTitle>
                  <p className="text-[10px] text-muted-foreground">GC009 — Contribution lifecycle management: active fundraising → completion → outcomes &amp; impact communication</p>
                </div>
                {/* §D — Show/Hide button for the contact person (focal person).
                    Toggles the FocalPersonCard visibility. */}
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[10px] h-7"
                  onClick={() => setShowFocalPerson(!showFocalPerson)}
                >
                  {showFocalPerson ? 'Hide Contact Person' : 'Show Contact Person'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-[11px] text-muted-foreground leading-relaxed">
              {/* §D — Image placeholder in About section — friendly visual. */}
              <div className="w-full h-40 md:h-48 rounded-lg bg-muted flex items-center justify-center border">
                <svg className="w-16 h-16 text-muted-foreground/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
              </div>
              <p>The Endowed Chair in AI &amp; Data Science represents a cornerstone of UTP&apos;s strategy to build sustainable academic leadership. Endowed chairs provide permanent funding for distinguished faculty, enabling long-term research programmes that attract top-tier students and industry collaboration.</p>
              <p><strong className="text-foreground">Expected Impact:</strong></p>
              <ul className="list-disc ml-4 space-y-1">
                <li>Attract and retain a world-class AI/Data Science faculty member</li>
                <li>Launch 3 new research streams in applied AI for energy</li>
                <li>Generate 15+ peer-reviewed publications annually</li>
                <li>Create supervised opportunities for 20+ postgraduate students</li>
              </ul>

              {/* §D — Focal person (contact person) — shown inside About This Campaign
                  with a show/hide toggle. Hidden by default per user request. */}
              {showFocalPerson && (
                <div className="pt-2 border-t">
                  <FocalPersonCard focal={focal} />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Outcome / Success Stories — GC009 */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Impact &amp; Outcomes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="border rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline" className="text-[9px]">Milestone</Badge>
                  <span className="text-[10px] text-muted-foreground">August 2026</span>
                </div>
                <h4 className="text-xs font-semibold">First Research Paper Published Under Chair Funding</h4>
                <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">Dr. Aisha Rahman&apos;s paper on &quot;Neural Network Optimization for Reservoir Characterization&quot; accepted in a Q1 journal.</p>
              </div>
              <div className="border rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline" className="text-[9px]">Success Story</Badge>
                  <span className="text-[10px] text-muted-foreground">July 2026</span>
                </div>
                <h4 className="text-xs font-semibold">3 Postgraduate Scholarships Funded</h4>
                <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">Thanks to early donors, three PhD candidates began their research in sustainable energy systems this semester.</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar — Donor Recognition, Recent Donors */}
        <div className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Recent Donors</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[8px]">Content Moderation</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-3">
              {/* Admin Controls: Hide List + Name Moderation */}
              <div className="flex items-center gap-3 p-2 bg-muted/30 rounded border">
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="hide-names" className="rounded" />
                  <label htmlFor="hide-names" className="text-[10px] font-medium cursor-pointer">Hide donor name list entirely</label>
                </div>
                <span className="text-[8px] text-muted-foreground ml-auto">Admin toggle</span>
              </div>
              <div className="p-2 bg-amber-50 border border-amber-200 rounded space-y-1">
                <div className="text-[9px] font-medium text-amber-800">Name Moderation Script (Backend)</div>
                <div className="text-[8px] text-amber-700">Submitted names are checked against an obscene/prohibited language filter before being published. Admins can also manually amend or delete entries.</div>
                <div className="flex gap-1 mt-1">
                  <Badge variant="outline" className="text-[8px] border-red-300 text-red-700">Block list</Badge>
                  <Badge variant="outline" className="text-[8px] border-red-300 text-red-700">Regex patterns</Badge>
                  <Badge variant="outline" className="text-[8px] border-red-300 text-red-700">AI detection</Badge>
                </div>
              </div>
              {/* Sample: Flagged Entry */}
              <div className="border border-red-200 bg-red-50/30 rounded p-2">
                <div className="flex items-center justify-between text-[10px]">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-red-100 rounded-full flex items-center justify-center text-[8px]">!</div>
                    <div>
                      <div className="line-through text-muted-foreground">F***k You Corp</div>
                      <div className="text-[8px] text-red-600">FLAGGED: Obscene language detected</div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" className="text-[8px] h-5 px-1.5">Amend</Button>
                    <Button variant="outline" size="sm" className="text-[8px] h-5 px-1.5 text-red-600 border-red-200">Delete</Button>
                    <Button variant="outline" size="sm" className="text-[8px] h-5 px-1.5 text-emerald-600 border-emerald-200">Approve</Button>
                  </div>
                </div>
              </div>
              <Separator />
              <div className="space-y-2">
                {['Anonymous', 'Ahmad bin Ismail', 'Tan Wei Ming', 'Anonymous'].map((d, i) => (
                  <div key={i} className="flex items-center justify-between text-[10px]">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-muted rounded-full" />
                      <span>{d}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{['2 hours ago', 'Yesterday', '3 days ago', '1 week ago'][i]}</span>
                      {d !== 'Anonymous' && <button className="text-[8px] text-red-500 hover:underline">Edit</button>}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[9px] text-muted-foreground">PDPA: Name display follows Legal&apos;s disclosure default decision. All names pass through moderation script before publishing.</p>
            </CardContent>
          </Card>

          <Card className="border-dashed">
            <CardContent className="p-4 space-y-2">
              <h4 className="text-xs font-semibold">Campaign Timeline</h4>
              <Separator />
              <div className="space-y-2 text-[10px]">
                <div className="flex gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1 flex-shrink-0" /><div><strong>Launched</strong> — Jan 2026</div></div>
                <div className="flex gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1 flex-shrink-0" /><div><strong>50% milestone</strong> — May 2026</div></div>
                <div className="flex gap-2"><div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1 flex-shrink-0" /><div><strong>Current</strong> — Sep 2026 ({progress}%)</div></div>
                <div className="flex gap-2"><div className="w-1.5 h-1.5 rounded-full bg-muted mt-1 flex-shrink-0" /><div><strong>End Date</strong> — Dec 2026</div></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* §D — Shared site footer */}
      <SharedSiteFooter />
    </div>
  );
}
