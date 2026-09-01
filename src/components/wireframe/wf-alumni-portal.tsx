'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { alumniEvents } from '@/lib/wireframe-data';

export function WFAlumniPortal() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Alumni Portal</h2>
        <Badge variant="secondary" className="text-xs">BR011-1 to BR011-11</Badge>
      </div>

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
                    <div className="text-xs font-semibold">Ahmad Faiz bin Ismail</div>
                    <div className="text-[9px] text-muted-foreground">Class of 2015 · BSc Computer Engineering</div>
                  </div>
                </div>
                <Badge variant="outline" className="text-[10px]">Entra ID SSO</Badge>
              </div>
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
                {[{ name: 'Ahmad Faiz b. Ismail', year: 2015, role: 'AI Lead, PETRONAS', company: 'PETRONAS' },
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
                    <div><label className="text-[10px] text-muted-foreground">Full Name</label><Input className="h-8 mt-1 text-[11px]" defaultValue="Ahmad Faiz bin Ismail" /></div>
                    <div><label className="text-[10px] text-muted-foreground">Email</label><Input className="h-8 mt-1 text-[11px]" defaultValue="ahmad.faiz@petronas.com" /></div>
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
    </div>
  );
}
