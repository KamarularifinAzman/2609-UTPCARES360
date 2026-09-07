'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { alumniEvents } from '@/lib/wireframe-data';
import { useNav } from '@/app/page';
import { SharedSiteFooter as SharedSiteFooterImpl } from '@/components/wireframe/wf-shared';

// Shared set of languages — matches the homepage.
const LANGUAGES = [
  { code: 'bm', label: 'Bahasa Melayu' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文 (Chinese)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ta', label: 'தமிழ் (Indian/Tamil)' },
];

/*
 * §D — Shared site nav banner for the Alumni Portal.
 * The "Alumni Sign In" button is replaced with the logged-in user's profile
 * (Ahmad Faisal bin Ismail, Class of 2015, BSc Computer Engineering) with a
 * profile image placeholder and an "Entra ID SSO" footnote badge.
 * "Alumni" is highlighted as the current selection.
 */
function SharedSiteNavAlumni({ activeScreen }: { activeScreen: string }) {
  const { navigateTo } = useNav();
  const [langOpen, setLangOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState(LANGUAGES.find(l => l.code === 'en')!);
  const [langDisplayCode, setLangDisplayCode] = useState<string | null>(null);
  const startLangDisplay = (code: string) => {
    setLangDisplayCode(code.toUpperCase());
    setTimeout(() => setLangDisplayCode(null), 5000);
  };

  // §D — Search button: clicking expands to a search box.
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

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

          {/* §D — Search button (expands to search box on click) */}
          <div className="relative">
            {!searchOpen ? (
              <button
                onClick={() => setSearchOpen(true)}
                className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
                aria-label="Search"
                title="Search"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { alert(`Wireframe: Search for "${searchQuery}"`); setSearchOpen(false); setSearchQuery(''); } }}
                  placeholder="Search UTP..."
                  className="w-32 sm:w-40 h-7 text-[10px] border rounded-md px-2 outline-none focus:ring-1 focus:ring-emerald-400"
                />
                <button
                  onClick={() => { alert(`Wireframe: Search for "${searchQuery}"`); setSearchOpen(false); setSearchQuery(''); }}
                  className="flex items-center justify-center w-7 h-7 rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
                  aria-label="Submit search"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </button>
                <button
                  onClick={() => { setSearchOpen(false); setSearchQuery(''); }}
                  className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
                  aria-label="Close search"
                >
                  <span className="text-[12px]">{'\u2715'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Language selector — globe icon only, with 5-pulse on selection */}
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

          {/* §D — Logged-in user profile (replaces "Alumni Sign In" button).
              Shows: profile image placeholder, name, class + programme,
              and an "Entra ID SSO" footnote badge. */}
          <div className="flex items-center gap-2 px-2 py-1 rounded-md border bg-muted/20">
            {/* Profile image placeholder */}
            <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-emerald-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21v-1a8 8 0 0 1 16 0v1" />
              </svg>
            </div>
            <div className="hidden sm:block">
              <div className="text-[10px] font-semibold leading-tight">Ahmad Faisal bin Ismail</div>
              <div className="text-[8px] text-muted-foreground leading-tight">Class of 2015 · BSc Computer Engineering</div>
              <div className="text-[7px] text-emerald-600 leading-tight">Entra ID SSO</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// SharedSiteFooter — delegates to the shared module's footer (which embeds
// the TCC modal popup, the shield + "Privacy, Data & AI" link, and the
// cookie icon — both open the TCC).
function SharedSiteFooter() {
  return <SharedSiteFooterImpl />;
}

export function WFAlumniPortal() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Alumni Portal</h2>
        <Badge variant="secondary" className="text-xs">BR011-1 to BR011-11</Badge>
      </div>

      {/* §D — Shared site navigation banner (Alumni selection active). The
          "Alumni Sign In" button is replaced with the logged-in user's
          profile (Ahmad Faisal + Class of 2015 + BSc Computer Engineering +
          Entra ID SSO footnote). */}
      <SharedSiteNavAlumni activeScreen="alumni" />

      {/* Alumni Header — BR011-1 */}
      <Card className="border-dashed">
        <CardContent className="p-0">
          <div className="bg-gradient-to-r from-slate-100 to-slate-50 p-6 rounded-t-lg">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-foreground">UTP Alumni Portal</h1>
                <p className="text-xs text-muted-foreground mt-1">BR011-1 — Seamlessly integrated with core website. Microsoft Entra ID authentication (BR011-10, DP017).</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-muted rounded-full" />
                  <div>
                    <div className="text-xs font-semibold">Ahmad Faisal bin Ismail</div>
                    <div className="text-[9px] text-muted-foreground">Class of 2015 · BSc Computer Engineering</div>
                  </div>
                </div>
                <Badge variant="outline" className="text-[10px]">Entra ID SSO</Badge>
              </div>
              </div>
            </div>

            {/* Alumni Points Summary */}
            <div className="px-6 pb-4 grid grid-cols-4 gap-3">
              <div className="text-center p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="text-2xl font-bold text-amber-700">2,450</div>
                <div className="text-[9px] text-muted-foreground">Available Points</div>
              </div>
              <div className="text-center p-3 bg-muted/30 border rounded-lg">
                <div className="text-2xl font-bold text-foreground">8,200</div>
                <div className="text-[9px] text-muted-foreground">Lifetime Earned</div>
              </div>
              <div className="text-center p-3 bg-muted/30 border rounded-lg">
                <div className="text-2xl font-bold text-foreground">5,750</div>
                <div className="text-[9px] text-muted-foreground">Redeemed</div>
              </div>
              <div className="text-center p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                <div className="text-[10px] font-semibold text-emerald-700">View Rewards</div>
                <div className="text-[9px] text-muted-foreground mt-0.5">Convert to in-kind services</div>
              </div>
            </div>

          {/* Portal Navigation — BR011-2 to BR011-11 */}
          <Tabs defaultValue="events" className="p-4">
            <TabsList className="mb-4 w-full justify-start flex-wrap h-auto gap-1">
              <TabsTrigger value="events" className="text-[10px]">Events & RSVP (BR011-3)</TabsTrigger>
              <TabsTrigger value="directory" className="text-[10px]">Directory (BR011-4)</TabsTrigger>
              <TabsTrigger value="news" className="text-[10px]">News & Highlights (BR011-2)</TabsTrigger>
              <TabsTrigger value="careers" className="text-[10px]">Job Board (BR011-6)</TabsTrigger>
              <TabsTrigger value="profile" className="text-[10px]">My Profile (BR011-5)</TabsTrigger>
              <TabsTrigger value="suggestions" className="text-[10px]">Feedback (BR011-9)</TabsTrigger>
              <TabsTrigger value="points" className="text-[10px]">My Points & Rewards</TabsTrigger>
              <TabsTrigger value="proximity" className="text-[10px]">Nearby (Future)</TabsTrigger>
            </TabsList>

            {/* Events Tab — BR011-3 */}
            <TabsContent value="events" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Upcoming Alumni Events</h3>
                  <p className="text-[10px] text-muted-foreground">RSVP registration, QR code generation, exportable attendee lists.</p>
                </div>
                <div className="flex gap-2">
                  <Input placeholder="Search events..." className="h-8 w-48 text-[10px]" />
                  <Button size="sm" className="text-[10px] h-8">+ Create Event</Button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                {alumniEvents.map(ev => (
                  <Card key={ev.id} className="border-dashed">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <Badge variant={ev.status === 'Full' ? 'secondary' : ev.status === 'Closing Soon' ? 'outline' : 'default'} className="text-[9px]">{ev.status}</Badge>
                          <Badge variant="outline" className="text-[9px] ml-1">{ev.type}</Badge>
                          <h4 className="text-xs font-semibold mt-1">{ev.title}</h4>
                          <div className="text-[10px] text-muted-foreground">
                            <div>📅 {ev.date} · 📍 UTP Campus</div>
                            <div>RSVP: {ev.rsvp}/{ev.capacity} ({Math.round(ev.rsvp / ev.capacity * 100)}%)</div>
                          </div>
                        </div>
                        <Button variant={ev.status === 'Full' ? 'secondary' : 'outline'} size="sm" className="text-[10px]" disabled={ev.status === 'Full'}>
                          {ev.status === 'Full' ? 'Waitlist' : 'RSVP'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <p className="text-[9px] text-muted-foreground">Event types include: Volunteering, Mentorship, Engagement, Homecoming (BR011-3). QR code generated per event for check-in.</p>
            </TabsContent>

            {/* Directory Tab — BR011-4, BR011-11 */}
            <TabsContent value="directory" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Alumni Directory</h3>
                  <p className="text-[10px] text-muted-foreground">BR011-4 — Secure, filterable. BR011-11 — Employment visibility & peer discovery. Registered users only. PDPA-compliant.</p>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <Input placeholder="Name" className="h-8 text-[10px]" />
                <Input placeholder="Graduation Year" className="h-8 text-[10px]" />
                <Input placeholder="Programme" className="h-8 text-[10px]" />
                <Input placeholder="Faculty" className="h-8 text-[10px]" />
                <Input placeholder="Current Employer" className="h-8 text-[10px]" />
              </div>
              <div className="border rounded-lg p-3 bg-muted/20 text-[10px] text-muted-foreground text-center">
                <p>Secure alumni dataset integration. 35,000+ records. BR011-11: Employment visibility shared by alumni with discovery by shared sector/company/expertise.</p>
              </div>
              {/* Sample directory entries */}
              <div className="space-y-2">
                {[{ name: 'Ahmad Faisal b. Ismail', year: 2015, role: 'AI Lead, PETRONAS', company: 'PETRONAS' },
                  { name: 'Siti Aminah b. Othman', year: 2018, role: 'Data Engineer', company: 'Shell' },
                  { name: 'Rajesh Kumar a/l Muniandy', year: 2012, role: 'CTO', company: 'MIMOS' },
                ].map((a, i) => (
                  <Card key={i} className="border-dashed">
                    <CardContent className="p-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-muted rounded-full" />
                        <div>
                          <div className="text-xs font-semibold">{a.name}</div>
                          <div className="text-[10px] text-muted-foreground">Class of {a.year} · {a.role} @ {a.company}</div>
                          <div className="flex gap-1 mt-1">
                            <Badge variant="outline" className="text-[8px]">{a.company}</Badge>
                            <Badge variant="outline" className="text-[8px]">AI & Data</Badge>
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" className="text-[10px]">Connect</Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* News Tab — BR011-2 */}
            <TabsContent value="news" className="space-y-4">
              <h3 className="text-sm font-semibold">News & Highlights</h3>
              <p className="text-[10px] text-muted-foreground mb-4">BR011-2 — Tags (Faculty, Graduation Year), scheduling, editorial workflow.</p>
              {[
                { title: 'UTP Alumni Wins ASEAN Energy Award', tag: 'Achievement', date: '28 Aug 2026' },
                { title: 'Homecoming 2026: Save the Date!', tag: 'Event', date: '25 Aug 2026' },
                { title: '10 Alumni Named in Forbes 30 Under 30', tag: 'Achievement', date: '20 Aug 2026' },
              ].map((n, i) => (
                <Card key={i} className="border-dashed">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="w-20 h-16 bg-muted rounded-md flex-shrink-0" />
                    <div className="flex-1">
                      <Badge variant="outline" className="text-[9px] mb-1">{n.tag}</Badge>
                      <h4 className="text-xs font-semibold">{n.title}</h4>
                      <span className="text-[10px] text-muted-foreground">{n.date}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            {/* Job Board — BR011-6 */}
            <TabsContent value="careers" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Career Board</h3>
                  <p className="text-[10px] text-muted-foreground">BR011-6 — Job posts from UTP and partners. Expiry dates, PDP uploads, contact info.</p>
                </div>
                <Button size="sm" className="text-[10px] h-8">+ Post a Job</Button>
              </div>
              {[
                { title: 'Senior Data Scientist', company: 'PETRONAS Digital', location: 'Kuala Lumpur', expiry: '15 Oct 2026' },
                { title: 'Lecturer in Chemical Engineering', company: 'UTP', location: 'Seri Iskandar', expiry: '30 Sep 2026' },
                { title: 'Sustainability Analyst', company: 'Shell Malaysia', location: 'Miri', expiry: '20 Oct 2026' },
              ].map((j, i) => (
                <Card key={i} className="border-dashed">
                  <CardContent className="p-3 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold">{j.title}</h4>
                      <div className="text-[10px] text-muted-foreground">{j.company} · {j.location} · Expires: {j.expiry}</div>
                    </div>
                    <Button variant="outline" size="sm" className="text-[10px]">View</Button>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            {/* Profile Tab — BR011-5 */}
            <TabsContent value="profile" className="space-y-4">
              <h3 className="text-sm font-semibold">My Profile</h3>
              <p className="text-[10px] text-muted-foreground mb-4">BR011-5 — Update personal/professional details with backend approval workflow before publishing.</p>
              <Card className="border-dashed">
                <CardContent className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="text-[10px] text-muted-foreground">Full Name</label><Input className="h-8 mt-1 text-[11px]" defaultValue="Ahmad Faisal bin Ismail" /></div>
                    <div><label className="text-[10px] text-muted-foreground">Email</label><Input className="h-8 mt-1 text-[11px]" defaultValue="ahmad.faisal@petronas.com" /></div>
                    <div><label className="text-[10px] text-muted-foreground">Current Employer</label><Input className="h-8 mt-1 text-[11px]" defaultValue="PETRONAS" /></div>
                    <div><label className="text-[10px] text-muted-foreground">Job Title</label><Input className="h-8 mt-1 text-[11px]" defaultValue="AI Lead" /></div>
                    <div><label className="text-[10px] text-muted-foreground">LinkedIn URL</label><Input className="h-8 mt-1 text-[11px]" defaultValue="linkedin.com/in/ahmadfaiz" /></div>
                    <div><label className="text-[10px] text-muted-foreground">Industry</label><Input className="h-8 mt-1 text-[11px]" defaultValue="Oil & Gas / AI" /></div>
                  </div>
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px]">Submit for Approval</Button>
                  <p className="text-[9px] text-muted-foreground">Updates follow BR003 Content Governance Framework — review & approval before publishing.</p>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Points & Rewards Tab */}
            <TabsContent value="points" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Alumni Points & Rewards</h3>
                  <p className="text-[10px] text-muted-foreground">Earn points through contributions, event participation, and engagement. Redeem for in-kind services.</p>
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <Card className="border-dashed">
                  <CardContent className="p-4 text-center space-y-2">
                    <div className="text-3xl font-bold text-amber-700">2,450</div>
                    <div className="text-xs font-medium">Available Points</div>
                    <Progress value={30} className="h-2 mt-1" />
                    <div className="text-[9px] text-muted-foreground">2,450 of 8,200 total</div>
                  </CardContent>
                </Card>
                <Card className="border-dashed">
                  <CardHeader className="pb-1"><CardTitle className="text-xs">Points History</CardTitle></CardHeader>
                  <CardContent className="space-y-1.5">
                    {[{ action: 'Donation: Endowed Chair', pts: 500, date: 'Aug 2026' }, { action: 'Homecoming 2025 RSVP', pts: 100, date: 'Oct 2025' }, { action: 'Mentorship Programme', pts: 200, date: 'Jul 2025' }, { action: 'Redeemed: Campus Tour', pts: -150, date: 'Jun 2025' }].map((h, i) => (
                      <div key={i} className="flex items-center justify-between text-[10px]">
                        <div><div className="font-medium">{h.action}</div><div className="text-[8px] text-muted-foreground">{h.date}</div></div>
                        <span className={h.pts > 0 ? 'text-emerald-600 font-medium' : 'text-red-500'}>{h.pts > 0 ? '+' : ''}{h.pts}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
                <Card className="border-dashed">
                  <CardHeader className="pb-1"><CardTitle className="text-xs">Redeem for In-Kind Services</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {[{ name: 'Campus Tour Pass', pts: 150, available: true }, { name: 'Library Access (1 month)', pts: 300, available: true }, { name: 'Event VIP Seating', pts: 500, available: true }, { name: 'UTP Merchandise Voucher', pts: 1000, available: true }, { name: 'Executive Mentorship Session', pts: 2000, available: false }].map(r => (
                      <div key={r.name} className="flex items-center justify-between p-2 border rounded-md">
                        <div className="text-[10px]"><div className="font-medium">{r.name}</div><div className="text-[8px] text-muted-foreground">{r.pts} points</div></div>
                        <Button variant={r.available ? 'outline' : 'secondary'} size="sm" className="text-[9px] h-6" disabled={!r.available}>{r.available ? 'Redeem' : 'Not enough'}</Button>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Proximity / Nearby Alumni — Future App Concept */}
            <TabsContent value="proximity" className="space-y-4">
              <Card className="border-2 border-dashed border-blue-200 bg-blue-50/20">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="text-[9px] border-blue-300 text-blue-700">FUTURE — PHASE 3</Badge>
                    <h3 className="text-sm font-semibold">Nearby Alumni & Proximity Discovery</h3>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-relaxed mb-4">
                    A location-aware feature (mobile app / PWA) that lets alumni discover when they are near other alumni, UTP partner offices, or event venues — enabling spontaneous coffee meetups, networking opportunities, and event invitations. Inspired by the Nespresso app proximity model.
                  </p>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="border rounded-lg p-4 space-y-2 bg-white">
                      <h4 className="text-[11px] font-semibold">Use Case: Impromptu Meetups</h4>
                      <p className="text-[9px] text-muted-foreground leading-relaxed">You are at KLCC for a meeting. The app notifies you that 3 alumni are within 500m. You can send a casual coffee invitation — saving travel time and strengthening the network.</p>
                      <div className="flex items-center gap-2 p-2 bg-muted/30 rounded">
                        <div className="w-6 h-6 bg-emerald-100 rounded-full" />
                        <div><div className="text-[9px] font-medium">Siti Aminah (Class of 2018)</div><div className="text-[8px] text-muted-foreground">120m away · Shell Malaysia</div></div>
                      </div>
                      <div className="flex items-center gap-2 p-2 bg-muted/30 rounded">
                        <div className="w-6 h-6 bg-emerald-100 rounded-full" />
                        <div><div className="text-[9px] font-medium">Rajesh K. (Class of 2012)</div><div className="text-[8px] text-muted-foreground">350m away · MIMOS</div></div>
                      </div>
                      <Button variant="outline" size="sm" className="text-[10px]">Invite for Coffee</Button>
                    </div>
                    <div className="border rounded-lg p-4 space-y-2 bg-white">
                      <h4 className="text-[11px] font-semibold">Use Case: Event Planning</h4>
                      <p className="text-[9px] text-muted-foreground leading-relaxed">Organising a networking dinner in Penang? See which alumni are in the area and send targeted invitations based on proximity rather than broadcasting to the entire database.</p>
                      <div className="p-2 bg-muted/30 rounded text-[9px] space-y-1">
                        <div className="font-medium">Alumni in Penang area (50km):</div>
                        <div className="text-muted-foreground">• 23 alumni with location services on</div>
                        <div className="text-muted-foreground">• 8 have opted in to event invitations</div>
                        <div className="text-muted-foreground">• 3 are P70+ tier prospects</div>
                      </div>
                      <Button variant="outline" size="sm" className="text-[10px]">Send Proximity Invites</Button>
                    </div>
                  </div>
                  <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded text-[9px] text-amber-800 space-y-1">
                    <p><strong>Implementation Notes:</strong></p>
                    <p>• Requires mobile app or PWA with geolocation permission (PDPA consent required)</p>
                    <p>• Location data processed on-device; only proximity signals shared (not raw coordinates)</p>
                    <p>• Alumni must opt-in to proximity discovery — not enabled by default</p>
                    <p>• AI suggests optimal meeting times/locations based on mutual calendars</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Suggestions — BR011-9 */}
            <TabsContent value="suggestions" className="space-y-4">
              <h3 className="text-sm font-semibold">Feedback & Suggestions</h3>
              <p className="text-[10px] text-muted-foreground mb-4">BR011-9 — Routed to designated UTP inbox for follow-up and action.</p>
              <Card className="border-dashed">
                <CardContent className="p-4 space-y-3">
                  <Input placeholder="Subject" className="text-[11px]" />
                  <textarea placeholder="Your feedback or suggestion..." className="w-full border rounded-md p-2 text-[11px] h-24 resize-none" />
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px]">Submit Feedback</Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Social Media — BR010, BR011-7 */}
      <Card className="border-dashed">
        <CardContent className="p-4">
          <h4 className="text-xs font-semibold mb-2">Social Media Integration</h4>
          <p className="text-[10px] text-muted-foreground">BR010/BR011-7 — Live feeds from Facebook, Instagram, LinkedIn, X, YouTube. Mobile-responsive, brand-aligned, linked to original posts.</p>
          <div className="grid grid-cols-5 gap-2 mt-3">
            {['Facebook', 'Instagram', 'LinkedIn', 'X', 'YouTube'].map(s => (
              <div key={s} className="border rounded-md p-3 text-center text-[10px] text-muted-foreground bg-muted/20 h-24 flex flex-col items-center justify-center">
                <div className="w-8 h-8 bg-muted rounded-full mb-1" />
                {s} Feed
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Analytics Note — BR011-8 */}
      <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground">
        <strong>BR011-8 — Analytics & Engagement:</strong> Event participation, profile updates, job clicks tracked via GA4. Engagement reports provided to UTP admins.
      </div>

      {/* §D — Shared site footer */}
      <SharedSiteFooter />
    </div>
  );
}
