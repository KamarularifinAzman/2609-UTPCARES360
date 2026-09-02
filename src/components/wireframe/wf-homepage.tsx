'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { campaigns } from '@/lib/wireframe-data';

const sdgActivities = [
  { id: 1, title: 'STEM Workshop for Underprivileged Youth', sdg: 'SDG 4: Quality Education', date: '2026-09-20', spots: 12, enrolled: 8, location: 'UTP Campus' },
  { id: 2, title: 'Sustainable Energy Awareness Camp', sdg: 'SDG 7: Clean Energy', date: '2026-10-15', spots: 20, enrolled: 14, location: 'UTP Campus' },
  { id: 3, title: 'Cultural Diversity Festival', sdg: 'SDG 10: Reduced Inequalities', date: '2026-11-05', spots: 30, enrolled: 22, location: 'UTP Grand Hall' },
];

const languages = [
  { code: 'en', label: 'English' },
  { code: 'bm', label: 'Bahasa Melayu' },
  { code: 'ar', label: 'العربية' },
  { code: 'zh', label: '中文 (马来西亚)' },
  { code: 'ta', label: 'தமிழ்' },
];

export function WFHomepage() {
  const [videoExpanded, setVideoExpanded] = useState(false);
  const [cookieOpen, setCookieOpen] = useState(true);
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);
  const [cookieTab, setCookieTab] = useState<'categories' | 'services'>('categories');
  const [expandedService, setExpandedService] = useState<string | null>(null);
  const [sdgSelected, setSdgSelected] = useState<number | null>(null);
  const [langOpen, setLangOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState(languages[0]);
  const langRef = useRef<HTMLDivElement>(null);
  const cookieSettingsRef = useRef<HTMLDivElement>(null);

  // Close language dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Close cookie settings on backdrop click
  const handleCookieBackdropClick = (e: React.MouseEvent) => {
    if (cookieSettingsRef.current && !cookieSettingsRef.current.contains(e.target as Node)) {
      setCookieSettingsOpen(false);
      setCookieOpen(false);
    }
  };

  const cookieServices = [
    {
      name: 'Usercentrics Consent Management Platform', category: 'Essential', locked: true,
      description: 'This service is a consent management platform. Usercentrics GmbH acts as a processor for consent management on websites/apps.',
      company: 'Usercentrics GmbH, Sendlinger Str. 7, 80331 Munich, Germany',
      dpo: 'datenschutz@usercentrics.com',
      purposes: ['Compliance with legal obligations', 'Consent storage'],
      technologies: ['Local storage', 'Pixel'],
      dataCollected: ['Opt-in and opt-out data', 'Referrer URL', 'User agent', 'User settings', 'Consent ID', 'Time of consent', 'Consent type', 'Template version', 'Banner language'],
      legalBasis: 'Art. 6 para. 1 s. 1 lit. c GDPR; Art. 6 para. 1 s. 1 lit. a GDPR',
      retention: 'Consent data is stored for the duration required to demonstrate lawful consent. Data is automatically deleted after 24 months of inactivity.',
      location: 'European Union',
      recipients: 'Usercentrics GmbH',
    },
    {
      name: 'reCAPTCHA', category: 'Functional', locked: false,
      description: 'reCAPTCHA is a security service that protects websites from spam and abuse. It uses an advanced risk analysis engine and adaptive challenges.',
      company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
      dpo: 'data-protection@google.com',
      purposes: ['Spam protection', 'Bot detection', 'Form security'],
      technologies: ['Cookie', 'Pixel', 'JavaScript'],
      dataCollected: ['IP address', 'Browser type', 'Referrer URL', 'Mouse movements', 'Time spent on page', 'User interactions'],
      legalBasis: 'Art. 6 para. 1 s. 1 lit. f GDPR; § 25 para. 1 s. 1 TTDSG',
      retention: 'Data is automatically deleted after a short period. IP address is anonymised after 9 months.',
      location: 'USA (with EU-US DPF)',
      recipients: 'Google LLC',
    },
    {
      name: 'YouTube Video', category: 'Functional', locked: false,
      description: 'YouTube is a video hosting platform used to embed video content on this website. Videos are only loaded after explicit consent.',
      company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
      dpo: 'data-protection@google.com',
      purposes: ['Video playback', 'Content delivery'],
      technologies: ['Cookie', 'Pixel', 'JavaScript', 'Local storage'],
      dataCollected: ['IP address', 'Browser information', 'Referrer URL', 'Device information', 'Viewing behaviour', 'Interaction with video player'],
      legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; § 25 para. 1 s. 1 TTDSG',
      retention: 'Data is processed for the duration of the video interaction. Cookies are deleted after session or after consent is withdrawn.',
      location: 'USA (with EU-US DPF)',
      recipients: 'Google LLC',
    },
    {
      name: 'Google Analytics', category: 'Marketing', locked: false,
      description: 'Google Analytics is a web analytics service that measures website traffic and user behaviour. Requires Google Tag Manager to function.',
      company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
      dpo: 'data-protection@google.com',
      purposes: ['Website usage analysis', 'Performance measurement', 'User journey tracking'],
      technologies: ['Cookie', 'Pixel', 'JavaScript'],
      dataCollected: ['IP address (anonymised)', 'Browser type', 'Operating system', 'Referrer URL', 'Pages visited', 'Time on page', 'Device type', 'Screen resolution'],
      legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; § 25 para. 1 s. 1 TTDSG',
      retention: 'Data is retained for 14 months. IP address is anonymised after collection.',
      location: 'USA (with EU-US DPF)',
      recipients: 'Google LLC',
    },
    {
      name: 'Google Tag Manager', category: 'Marketing', locked: false,
      description: 'Google Tag Manager is a tag management system that allows deployment and management of analytics and measurement tags.',
      company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
      dpo: 'data-protection@google.com',
      purposes: ['Tag management', 'Tracking deployment'],
      technologies: ['Cookie', 'JavaScript', 'Local storage'],
      dataCollected: ['Cookie IDs', 'Page views', 'Click events', 'Form submissions'],
      legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; § 25 para. 1 s. 1 TTDSG',
      retention: 'Data is retained for the duration required to manage tags. Maximum 13 months.',
      location: 'USA (with EU-US DPF)',
      recipients: 'Google LLC',
    },
    {
      name: 'Microsoft Clarity', category: 'Marketing', locked: false,
      description: 'Microsoft Clarity is a user behaviour analytics tool that provides heatmaps, session recordings, and insights into how users interact with the website.',
      company: 'Microsoft Corporation, One Microsoft Way, Redmond, WA 98052, USA',
      dpo: 'dpo@microsoft.com',
      purposes: ['User behaviour analysis', 'Heatmap generation', 'Session recording'],
      technologies: ['Cookie', 'Pixel', 'JavaScript'],
      dataCollected: ['IP address (anonymised)', 'Browser type', 'Device type', 'Screen resolution', 'Mouse movements', 'Click patterns', 'Scroll behaviour', 'Session recordings (no PII)'],
      legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; § 25 para. 1 s. 1 TTDSG',
      retention: 'Data is retained for 30 days for session recordings. Aggregate data retained for 13 months.',
      location: 'USA (with EU-US DPF)',
      recipients: 'Microsoft Corporation',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Wireframe Label */}
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Donor Landing Page</h2>
        <Badge variant="secondary" className="text-xs">GC004 · Appendix A · DP006 · BR011</Badge>
      </div>

      {/* Minimal Top Nav — Donor-specific */}
      <div className="border rounded-lg p-3 bg-muted/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-20 h-6 bg-muted rounded flex items-center justify-center text-[10px] text-muted-foreground font-medium">YUTP Logo</div>
            <div className="hidden md:flex items-center gap-4">
              {['Give Now', 'Campaigns', 'Our Impact', 'Alumni', 'About YUTP'].map(item => (
                <span key={item} className={`text-xs cursor-pointer ${item === 'Give Now' ? 'font-bold text-emerald-600' : 'text-muted-foreground hover:text-foreground'}`}>{item}</span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Language Selector — Globe Icon Dropdown */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded-md border hover:bg-muted/50 text-[10px] text-muted-foreground"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                <span>{selectedLang.label}</span>
                <svg className={`w-3 h-3 transition-transform ${langOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
              </button>
              {langOpen && (
                <div className="absolute right-0 top-full mt-1 w-44 bg-white border rounded-lg shadow-lg z-50 py-1">
                  {languages.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => { setSelectedLang(lang); setLangOpen(false); }}
                      className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center justify-between ${selectedLang.code === lang.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
                    >
                      <span>{lang.label}</span>
                      {selectedLang.code === lang.code && <span className="text-emerald-600">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Button variant="outline" size="sm" className="text-[10px] h-7">Alumni Sign In</Button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* DONATION STREAM SELECTOR — Redesigned per feedback         */}
      {/* ============================================================ */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* LEFT: YUTP Giving Card */}
        <div className="md:col-span-2">
          <Card className="border-2 border-emerald-200 overflow-hidden">
            <CardContent className="p-0">
              {/* YUTP Header */}
              <div className="bg-emerald-600 text-white p-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-white/20 rounded flex items-center justify-center text-xs font-bold">Y</div>
                  <div>
                    <h2 className="text-sm font-bold">Yayasan UTP (YUTP)</h2>
                    <p className="text-[10px] text-emerald-100">Contribution Platform</p>
                  </div>
                </div>
              </div>

              {/* Give Wherever Most Needed — Primary CTA */}
              <div className="p-6 text-center border-b">
                <h3 className="text-lg font-bold text-foreground mb-2">Give Wherever It&apos;s Needed Most</h3>
                <p className="text-xs text-muted-foreground mb-4 max-w-md mx-auto leading-relaxed">
                  Your gift supports UTP&apos;s highest-priority needs — scholarships, research, student welfare, and more.
                  One-tap giving, no category required.
                </p>
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white px-10 text-sm">
                  Give Now
                </Button>
                <p className="text-[9px] text-muted-foreground mt-2">Appendix A: Undesignated giving is the primary, one-tap call to action.</p>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-4 px-6 py-2">
                <div className="flex-1 h-px bg-muted" />
                <span className="text-xs text-muted-foreground font-medium">or</span>
                <div className="flex-1 h-px bg-muted" />
              </div>

              {/* Choose Where Your Gift Goes — Category Selection */}
              <div className="p-6">
                <h3 className="text-sm font-semibold text-foreground mb-1 text-center">
                  Choose Where Your Gift Goes
                </h3>
                <p className="text-[10px] text-muted-foreground mb-4 text-center">
                  Direct your contribution to a specific area of UTP
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {['Scholarships', 'Academic Programs', 'Endowed Chairs', 'Research', 'Student Affairs Programs', 'Grants', 'Library', 'Capital Projects'].map(cat => (
                    <div key={cat} className="border rounded-lg p-3 hover:bg-emerald-50 hover:border-emerald-300 cursor-pointer transition-colors group">
                      <div className="text-[11px] font-medium group-hover:text-emerald-700">{cat}</div>
                      <div className="text-[9px] text-muted-foreground mt-0.5">{[12, 8, 3, 15, 10, 6, 4, 2][['Scholarships', 'Academic Programs', 'Endowed Chairs', 'Research', 'Student Affairs Programs', 'Grants', 'Library', 'Capital Projects'].indexOf(cat)]} campaigns</div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: TAZU Card — Restructured */}
        <div>
          <Card className="border-2 border-amber-200 h-full flex flex-col">
            <CardContent className="p-0 flex flex-col flex-1">
              <div className="bg-amber-600 text-white p-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-white/20 rounded flex items-center justify-center text-xs font-bold">T</div>
                  <div>
                    <h2 className="text-sm font-bold">Tabung Amanah Zakat UTP</h2>
                    <p className="text-[10px] text-amber-100">(TAZU)</p>
                  </div>
                </div>
              </div>
              <div className="p-5 space-y-3 flex-1 flex flex-col">
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Fulfil your Zakat obligation through UTP&apos;s dedicated Zakat fund.
                  Managed separately under TAZU governance.
                </p>

                {/* Option 1: Pay Zakat via mycareerX */}
                <Button
                  variant="outline"
                  className="w-full border-amber-300 text-amber-700 hover:bg-amber-50 text-xs"
                >
                  Pay Zakat via mycareerX →
                </Button>
                <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[9px] text-amber-800 leading-relaxed">
                  <strong>Note:</strong> The mycareerX zakat payment option is available exclusively for <strong>UTP, PETRONAS, and its subsidiary personnel</strong>. For other arrangements — including contributions from external donors — kindly approach our <strong>Zakat Office</strong> or contact <strong>Zakat Negeri Perak</strong> directly to facilitate your zakat obligation.
                </div>

                <Separator />

                {/* Option 2: Zakat Management for Students */}
                <div className="border rounded-lg p-3 bg-amber-50/30">
                  <h4 className="text-[11px] font-semibold text-amber-800">For Students: Apply for Zakat Assistance</h4>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                    Eligible UTP students may apply to receive zakat disbursement for financial support.
                    Applications are reviewed by the TAZU committee.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full border-amber-300 text-amber-700 hover:bg-amber-50 text-[10px]"
                  >
                    Apply for Zakat Benefit →
                  </Button>
                </div>

                <div className="text-[9px] text-muted-foreground space-y-1 mt-auto">
                  <p><strong>TAZU Scope Decision (Section D):</strong></p>
                  <p>• Zakat payment → out of scope (redirect to mycareerX)</p>
                  <p>• Non-Zakat endowment → tracked in this platform</p>
                  <Badge variant="outline" className="text-[8px] border-amber-300 text-amber-700">PENDING: Legal confirmation required</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ============================================================ */}
      {/* COLLAPSIBLE YOUTUBE — See Your Impact in Action              */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardContent className="p-4">
          <button
            onClick={() => setVideoExpanded(!videoExpanded)}
            className="w-full flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center text-red-600 text-lg">▶</div>
              <div className="text-left">
                <h3 className="text-sm font-semibold text-foreground">See Your Impact in Action</h3>
                <p className="text-[10px] text-muted-foreground">Latest contribution impact story from UTP</p>
              </div>
            </div>
            <span className="text-muted-foreground text-xs">{videoExpanded ? '▲ Collapse' : '▼ Expand'}</span>
          </button>

          {videoExpanded && (
            <div className="mt-4 border rounded-lg overflow-hidden">
              <div className="bg-black aspect-video flex items-center justify-center relative">
                <div className="text-center text-white">
                  <div className="w-16 h-16 bg-red-600 rounded-full mx-auto flex items-center justify-center text-2xl mb-2">▶</div>
                  <p className="text-sm">YouTube Video Player</p>
                  <p className="text-[10px] text-gray-400">Latest UTP contribution impact video</p>
                </div>
                <div className="absolute bottom-0 left-0 right-0 bg-gray-900/90 p-2 text-center">
                  <p className="text-[9px] text-gray-300">
                    <strong>Cookie Notice:</strong> Playing this video requires YouTube cookies (Functional category).
                    {' '}Consent must be given via the cookie banner below. {' '}
                    <span className="text-blue-400 cursor-pointer underline">Manage cookie settings</span>
                  </p>
                </div>
              </div>
              <div className="p-3 bg-muted/30 text-[9px] text-muted-foreground">
                <strong>Cookie Linkage:</strong> YouTube Video is categorised under <strong>Functional</strong> cookies. If user has not consented to Functional cookies, the video placeholder is shown with a consent prompt instead of auto-loading the YouTube embed. This prevents cookies from being set until explicit consent is given (GDPR Art. 6(1)(a)).
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* CURRENT CAMPAIGNS — moved BEFORE Student Activities per feedback */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">Current Campaigns</CardTitle>
              <p className="text-[10px] text-muted-foreground">GC012 — Campaign-level monitoring with progress-to-goal tracking</p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs">View All Campaigns</Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {campaigns.filter(c => c.status === 'Active').slice(0, 3).map(c => {
            const pct = Math.round(c.raised / c.goal * 100);
            return (
              <div key={c.id} className="border rounded-lg p-4 hover:bg-muted/30 cursor-pointer">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-[9px]">{c.category}</Badge>
                      <Badge variant="secondary" className="text-[9px]">Active</Badge>
                    </div>
                    <h4 className="text-xs font-semibold">{c.name}</h4>
                    <div className="mt-2">
                      <div className="flex justify-between text-[10px] mb-1">
                        <span className="text-muted-foreground">RM {c.raised.toLocaleString()} of RM {c.goal.toLocaleString()}</span>
                        <span className="font-medium text-emerald-600">{pct}%</span>
                      </div>
                      <Progress value={pct} className="h-2" />
                      <div className="text-[9px] text-muted-foreground mt-1">{c.donors} donors · Ends {c.endDate}</div>
                    </div>
                  </div>
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] h-7 ml-4">Contribute</Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* SDG / Student Affairs Activities — Calendar-based (AFTER Campaigns) */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">Support Student Activities by Date</CardTitle>
              <p className="text-[10px] text-muted-foreground">DP006 — Contribute to specific Student Affairs activities mapped to SDG goals. Pick a date, fund an activity.</p>
            </div>
            <Badge variant="outline" className="text-[9px]">DP006 · DP016</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="border rounded-lg p-3">
              <p className="text-[10px] font-medium mb-2">Select a Date</p>
              <div className="border rounded-md p-2">
                <div className="grid grid-cols-7 gap-1 text-center text-[9px]">
                  <div className="font-medium text-muted-foreground">S</div>
                  <div className="font-medium text-muted-foreground">M</div>
                  <div className="font-medium text-muted-foreground">T</div>
                  <div className="font-medium text-muted-foreground">W</div>
                  <div className="font-medium text-muted-foreground">T</div>
                  <div className="font-medium text-muted-foreground">F</div>
                  <div className="font-medium text-muted-foreground">S</div>
                  {[...Array(30)].map((_, i) => {
                    const day = i + 1;
                    const hasActivity = [15, 20, 5].includes(day);
                    const isSelected = sdgSelected !== null && sdgActivities[sdgSelected]?.date === `2026-09-${String(day).padStart(2, '0')}`;
                    return (
                      <div
                        key={day}
                        onClick={() => {
                          const idx = sdgActivities.findIndex(a => a.date === `2026-09-${String(day).padStart(2, '0')}`);
                          if (idx >= 0) setSdgSelected(idx);
                        }}
                        className={`p-1.5 rounded cursor-pointer ${hasActivity ? 'bg-emerald-100 text-emerald-700 font-bold' : 'hover:bg-muted/50'} ${isSelected ? 'ring-2 ring-emerald-500' : ''}`}
                      >
                        {day}
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="text-[8px] text-muted-foreground mt-2">Green dates have SDG-linked activities</p>
            </div>
            <div className="md:col-span-2 space-y-2">
              {sdgActivities.map((a, i) => (
                <div
                  key={a.id}
                  onClick={() => setSdgSelected(i)}
                  className={`border rounded-lg p-3 cursor-pointer transition-colors ${sdgSelected === i ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/50'}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="text-[9px]">{a.sdg}</Badge>
                        <span className="text-[9px] text-muted-foreground">{a.date} · {a.location}</span>
                      </div>
                      <h4 className="text-xs font-semibold">{a.title}</h4>
                      <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                        <span>{a.enrolled}/{a.spots} spots filled</span>
                        <Progress value={a.enrolled / a.spots * 100} className="w-20 h-1.5" />
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="text-[10px] h-7 ml-3">Contribute</Button>
                  </div>
                </div>
              ))}
              <p className="text-[9px] text-muted-foreground">DP006: Student Affairs submits event report post-activity. Donors receive event receipt. DP016: Cultural Diversity tracked as distinct grant-support type.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* IMPACT STORIES & INDUSTRY TESTIMONIALS                    */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">Impact Stories & Industry Testimonials</CardTitle>
              <p className="text-[10px] text-muted-foreground">BR001 — Real case studies, measurable outcomes & industry partnerships</p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs">See All</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="border rounded-lg p-4 flex gap-4">
              <div className="w-24 h-24 bg-muted rounded-md flex-shrink-0 flex items-center justify-center text-[9px] text-muted-foreground">Photo</div>
              <div className="space-y-1">
                <Badge variant="outline" className="text-[9px]">Partnership</Badge>
                <h4 className="text-xs font-semibold">PETRONAS-UTP Collaborative Research Centre</h4>
                <p className="text-[10px] text-muted-foreground leading-relaxed">Joint research yielding 8 patents and 25 publications in 2025. Your donations made this possible.</p>
              </div>
            </div>
            <div className="border rounded-lg p-4 flex gap-4">
              <div className="w-24 h-24 bg-muted rounded-md flex-shrink-0 flex items-center justify-center text-[9px] text-muted-foreground">Photo</div>
              <div className="space-y-1">
                <Badge variant="outline" className="text-[9px]">Alumni Success</Badge>
                <h4 className="text-xs font-semibold">3 PhD Scholars Funded by Donations</h4>
                <p className="text-[10px] text-muted-foreground leading-relaxed">Thanks to early donors, three PhD candidates began sustainable energy research this semester.</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* COOKIE CONSENT BANNER — Semi-transparent overlay modal      */}
      {/* ============================================================ */}
      {cookieOpen && !cookieSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setCookieOpen(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="p-5 pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 text-sm">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                  </div>
                  <h3 className="text-sm font-bold text-foreground">Cookies, Tracking & Consent</h3>
                </div>
                <button onClick={() => setCookieOpen(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">✕</button>
              </div>
            </div>
            {/* Body */}
            <div className="px-5 pb-4 space-y-3">
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                We attach great importance to transparent information on the subject of data protection. Depending on your individual selection, our website uses cookies and similar functions to process device information and personal data. Some cookies/functions are technically necessary, others help us to improve this website and analyze your usage behavior on the website.
              </p>
              <p className="text-[9px] text-muted-foreground leading-relaxed">
                By clicking &quot;Accept All&quot; you agree to the use of all cookies/functions listed in the data protection information or below, including tracking via Google Analytics/Microsoft Clarity and the use of YouTube or Google cookies/functions. In addition, you agree to the processing of data stored on your device or terminal equipment, such as personal identifiers or IP addresses, for these processing purposes in accordance with Section 25 Para. 1 TDDDG and Art. 6 Para. 1 lit. a GDPR. By making this selection you also expressly consent to your data collected through these cookies/functions being processed by Google/YouTube, Inc./Microsoft in the USA and possibly other countries outside the EU in accordance with Art. 49 Para. 1 lit. a GDPR.
              </p>
              <p className="text-[9px] text-muted-foreground leading-relaxed">
                The European Court of Justice (ECJ) has classified the USA as a country with an inadequate level of data protection according to EU standards. Further information can be found in Google&apos;s data processing.
              </p>
              <p className="text-[9px] text-muted-foreground leading-relaxed">
                By clicking on &quot;Settings&quot; you can then individually select under categories/services which cookies/functions are activated. Here you will also find an overview of all cookies/functions used. Further information can be found in our data protection information.
              </p>
              <p className="text-[9px] text-muted-foreground leading-relaxed">
                You can change your choices at any time (via the cookie button at the bottom of the website, which is designed as a blue &quot;fingerprint icon&quot;). You may need to restart your browser for these changes to take effect.
              </p>
            </div>
            {/* Footer Buttons */}
            <div className="px-5 pb-5 flex gap-2">
              <Button variant="outline" onClick={() => setCookieSettingsOpen(true)} className="text-[10px] flex-1 h-9">Settings</Button>
              <Button variant="outline" onClick={() => setCookieOpen(false)} className="text-[10px] flex-1 h-9">Only Necessary Cookies</Button>
              <Button onClick={() => setCookieOpen(false)} className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] flex-1 h-9">Accept All</Button>
            </div>
            <div className="px-5 pb-3">
              <p className="text-[7px] text-muted-foreground">
                Consent ID: fff53acfc4ef248184d4e8746346beb543350daee80c688b270ef58dfcb098f8
              </p>
            </div>
          </div>
        </div>
      )}

      {/* COOKIE SETTINGS — Semi-transparent overlay, Categories & Services tabs */}
      {cookieSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={handleCookieBackdropClick}>
          <div ref={cookieSettingsRef} className="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="p-5 pb-3 flex items-center justify-between border-b">
              <h3 className="text-sm font-bold">Cookie Settings</h3>
              <button onClick={() => { setCookieSettingsOpen(false); setCookieOpen(false); }} className="text-muted-foreground hover:text-foreground text-sm p-1">✕</button>
            </div>

            {/* Legal preamble text */}
            <div className="px-5 pt-4 space-y-2">
              <p className="text-[9px] text-muted-foreground leading-relaxed">
                Depending on your individual selection, our website uses cookies and similar functions to process device information and personal data. Some cookies/functions are technically necessary, others help us to improve this website and analyze your usage behavior.
              </p>
              <p className="text-[9px] text-muted-foreground leading-relaxed">
                By clicking on &quot;Settings&quot; you can individually select under categories/services which cookies/functions are activated.
              </p>
            </div>

            {/* Tab Navigation */}
            <div className="px-5 pt-3 flex gap-6 border-b">
              <button
                onClick={() => setCookieTab('categories')}
                className={`text-xs pb-2 border-b-2 transition-colors ${cookieTab === 'categories' ? 'border-blue-600 text-blue-600 font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                Categories
              </button>
              <button
                onClick={() => setCookieTab('services')}
                className={`text-xs pb-2 border-b-2 transition-colors ${cookieTab === 'services' ? 'border-blue-600 text-blue-600 font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                Services
              </button>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {cookieTab === 'categories' ? (
                <>
                  {/* Category: Marketing */}
                  <div className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="text-xs font-semibold">Marketing</h4>
                        <p className="text-[9px] text-muted-foreground mt-0.5">These technologies allow us to analyze use of the website in order to measure and improve performance. Google Analytics requires the use of Google Tag Manager. In addition, it is possible to bill our service providers based on cause.</p>
                      </div>
                      <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                        <button className="text-muted-foreground hover:text-foreground">
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                        </button>
                        <div className={`w-9 h-5 rounded-full relative cursor-pointer transition-colors bg-gray-200`}
                          style={{ opacity: 0.6 }}>
                          <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow" />
                          <span className="absolute inset-0 flex items-center justify-center text-[7px] text-gray-400">✕</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Category: Functional */}
                  <div className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="text-xs font-semibold">Functional</h4>
                        <p className="text-[9px] text-muted-foreground mt-0.5">These technologies enable the use of special functions on our website (e.g. playing embedded YouTube videos, use of our contact forms).</p>
                      </div>
                      <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                        <button className="text-muted-foreground hover:text-foreground">
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                        </button>
                        <div className={`w-9 h-5 rounded-full relative cursor-pointer transition-colors bg-gray-200`}
                          style={{ opacity: 0.6 }}>
                          <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow" />
                          <span className="absolute inset-0 flex items-center justify-center text-[7px] text-gray-400">✕</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Category: Essential */}
                  <div className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="text-xs font-semibold">Essential</h4>
                        <p className="text-[9px] text-muted-foreground mt-0.5">These technologies are required to activate the core functionality of the website.</p>
                      </div>
                      <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                        <button className="text-muted-foreground hover:text-foreground">
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                        </button>
                        <div className="w-9 h-5 rounded-full relative bg-emerald-500 cursor-default">
                          <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow" />
                          <span className="absolute inset-0 flex items-center justify-center text-[7px] text-white">✓</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                /* Services Tab — List of all services */
                <>
                  {cookieServices.map((svc) => (
                    <div key={svc.name} className="border rounded-lg overflow-hidden">
                      <div className="flex items-center justify-between p-3 hover:bg-muted/30 cursor-pointer"
                        onClick={() => setExpandedService(expandedService === svc.name ? null : svc.name)}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="text-[11px] font-semibold truncate">{svc.name}</div>
                          <Badge variant={svc.category === 'Essential' ? 'secondary' : 'outline'} className="text-[8px] mt-0.5">{svc.category}</Badge>
                        </div>
                        <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                          {svc.locked ? (
                            <div className="w-9 h-5 rounded-full relative bg-emerald-500">
                              <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow" />
                              <span className="absolute inset-0 flex items-center justify-center text-[7px] text-white">✓</span>
                            </div>
                          ) : (
                            <div className="w-9 h-5 rounded-full relative bg-gray-200">
                              <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow" />
                              <span className="absolute inset-0 flex items-center justify-center text-[7px] text-gray-400">✕</span>
                            </div>
                          )}
                          <svg className={`w-4 h-4 text-muted-foreground transition-transform ${expandedService === svc.name ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                        </div>
                      </div>

                      {/* Expanded Service Details */}
                      {expandedService === svc.name && (
                        <div className="border-t p-4 space-y-3 bg-muted/20">
                          <div className="text-[9px] text-muted-foreground leading-relaxed">
                            <strong>Description of Service:</strong> {svc.description}
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-relaxed">
                            <strong>Processing Company:</strong> {svc.company}
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-relaxed">
                            <strong>Data Protection Officer:</strong> <span className="text-blue-600 underline cursor-pointer">{svc.dpo}</span>
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-relaxed">
                            <strong>Data Purposes:</strong> {svc.purposes.join(', ')}
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {svc.purposes.map(p => (
                              <span key={p} className="inline-flex items-center px-2 py-0.5 border rounded-full text-[8px] text-muted-foreground">{p}</span>
                            ))}
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-relaxed">
                            <strong>Technologies Used:</strong> {svc.technologies.join(', ')}
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {svc.technologies.map(t => (
                              <span key={t} className="inline-flex items-center px-2 py-0.5 border rounded-full text-[8px] text-muted-foreground">{t}</span>
                            ))}
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-relaxed">
                            <strong>Data Collected:</strong> {svc.dataCollected.join(', ')}
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {svc.dataCollected.map(d => (
                              <span key={d} className="inline-flex items-center px-2 py-0.5 border rounded-full text-[8px] text-muted-foreground">{d}</span>
                            ))}
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-relaxed">
                            <strong>Legal Basis:</strong> {svc.legalBasis}
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-relaxed">
                            <strong>Location of Processing:</strong> {svc.location}
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-relaxed">
                            <strong>Retention Period:</strong> {svc.retention}
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-relaxed">
                            <strong>Data Recipients:</strong> {svc.recipients}
                          </div>
                          <div className="flex gap-3 mt-1">
                            <span className="text-blue-600 cursor-pointer underline text-[9px]">Privacy Policy</span>
                            <span className="text-blue-600 cursor-pointer underline text-[9px]">Cookie Policy</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="p-5 pt-3 border-t flex gap-2">
              <Button variant="outline" onClick={() => { setCookieSettingsOpen(false); setCookieOpen(false); }} className="text-[10px] flex-1 h-9">Save Settings</Button>
              <Button variant="outline" onClick={() => { setCookieSettingsOpen(false); setCookieOpen(false); }} className="text-[10px] flex-1 h-9">Only Necessary Cookies</Button>
              <Button onClick={() => { setCookieSettingsOpen(false); setCookieOpen(false); }} className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] flex-1 h-9">Accept All</Button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* FOOTER — Minimal Donor Page Footer                          */}
      {/* ============================================================ */}
      <div className="border rounded-lg p-4 bg-muted/20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[{ h: 'Give', items: ['Give Now', 'Campaigns', 'Zakat (TAZU)', 'SDG Activities'] },
            { h: 'About', items: ['Yayasan UTP', 'Our Impact', 'Annual Report', 'Governance'] },
            { h: 'Alumni', items: ['Alumni Portal', 'Events', 'Directory', 'Career Board'] },
            { h: 'Legal', items: ['Privacy Policy', 'Cookie Settings', 'PDPA Notice', 'Data Residency'] }].map(s => (
            <div key={s.h}>
              <div className="text-[10px] font-semibold text-foreground mb-1">{s.h}</div>
              <div className="space-y-0.5">
                {s.items.map(item => <div key={item} className="text-[9px] text-muted-foreground cursor-pointer hover:text-foreground">{item}</div>)}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t flex items-center justify-between">
          <span className="text-[9px] text-muted-foreground">© 2026 Yayasan Universiti Teknologi PETRONAS (YUTP)</span>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-blue-100 rounded flex items-center justify-center">
              <svg className="w-3 h-3 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <span className="text-[9px] text-muted-foreground">Cookie Settings</span>
          </div>
        </div>
      </div>
    </div>
  );
}