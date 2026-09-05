'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { clauseLibrary, newsTracker } from '@/lib/wireframe-data';

export function WFCRMTools() {
  const [selectedClauses, setSelectedClauses] = useState<string[]>(['CL-01', 'CL-04']);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Phase 2 CRM Tools</h2>
        <Badge variant="secondary" className="text-xs">DP005 · DP006 · DP007 · DP010 · Appendix B</Badge>
      </div>

      <Tabs defaultValue="clause" className="w-full">
        <TabsList className="mb-4 w-full justify-start flex-wrap h-auto gap-1">
          <TabsTrigger value="clause" className="text-[10px]">Clause Library (DP005, App B)</TabsTrigger>
          <TabsTrigger value="memo" className="text-[10px]">Exec Engagement (DP007)</TabsTrigger>
          <TabsTrigger value="news" className="text-[10px]">News Tracker (DP010)</TabsTrigger>
          <TabsTrigger value="calendar" className="text-[10px]">CSR/SDG Calendar (DP006)</TabsTrigger>
          <TabsTrigger value="ticketing" className="text-[10px]">AI Ticketing (DP005)</TabsTrigger>
        </TabsList>

        {/* Clause Library — Appendix B, DP005 */}
        <TabsContent value="clause" className="space-y-4">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <Card className="border-dashed">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm">MOU / Contract Clause Library</CardTitle>
                      <p className="text-[10px] text-muted-foreground">Appendix B — Clause-assembly from pre-approved standard blocks. Never generates novel legal language.</p>
                    </div>
                    <Button variant="outline" size="sm" className="text-[10px]">+ Add Clause</Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <table className="w-full text-[10px]">
                    <thead>
                      <tr className="border-b bg-muted/30">
                        <th className="p-2 text-left"><input type="checkbox" checked disabled className="mr-1" /> Select</th>
                        <th className="p-2 text-left font-medium">ID</th>
                        <th className="p-2 text-left font-medium">Clause Name</th>
                        <th className="p-2 text-left font-medium">Description</th>
                        <th className="p-2 text-center font-medium">Status</th>
                        <th className="p-2 text-center font-medium">Last Review</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clauseLibrary.map(cl => (
                        <tr key={cl.id} className={`border-b hover:bg-muted/20 ${selectedClauses.includes(cl.id) ? 'bg-emerald-50/50' : ''}`}>
                          <td className="p-2">
                            <input
                              type="checkbox"
                              checked={selectedClauses.includes(cl.id)}
                              onChange={() => setSelectedClauses(prev =>
                                prev.includes(cl.id) ? prev.filter(x => x !== cl.id) : [...prev, cl.id]
                              )}
                            />
                          </td>
                          <td className="p-2 font-mono">{cl.id}</td>
                          <td className="p-2 font-medium">{cl.name}</td>
                          <td className="p-2 text-muted-foreground max-w-[240px] truncate">{cl.description}</td>
                          <td className="p-2 text-center"><Badge variant={cl.status === 'Active' ? 'secondary' : 'outline'} className="text-[9px]">{cl.status}</Badge></td>
                          <td className="p-2 text-center text-muted-foreground">{cl.lastReview}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[9px] text-amber-800">
                <strong>Appendix B — Legal Guard:</strong> Every assembled draft routes to Legal for verification before being finalised or sent externally. The system NEVER generates novel legal language outside the pre-approved clause set.
              </div>
            </div>

            {/* Assembly Preview */}
            <div className="space-y-4">
              <Card className="border-dashed">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Draft Assembly Preview</CardTitle>
                  <p className="text-[10px] text-muted-foreground">Selected: {selectedClauses.length} clauses</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="text-[10px] text-muted-foreground">Parties</label>
                    <Textarea placeholder="Yayasan UTP and [Counterparty]" className="text-[11px] h-12 mt-1" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground">Agreement Title</label>
                    <Textarea placeholder="Deed of Gift — [Campaign Name]" className="text-[11px] h-12 mt-1" />
                  </div>
                  <Separator />
                  <div className="space-y-2">
                    <p className="text-[10px] font-semibold">Included Clauses:</p>
                    {clauseLibrary.filter(c => selectedClauses.includes(c.id)).map(cl => (
                      <div key={cl.id} className="border rounded p-2 text-[10px]">
                        <div className="font-medium">{cl.id}: {cl.name}</div>
                        <div className="text-muted-foreground mt-1">[Pre-approved clause text appears here — auto-assembled]</div>
                      </div>
                    ))}
                  </div>
                  <Button className="w-full bg-amber-600 hover:bg-amber-700 text-white text-[10px]">
                    Route to Legal for Review
                  </Button>
                  <p className="text-[9px] text-muted-foreground text-center">DP005 — AI-assisted assembly from clause library, not free-text generation.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Executive Engagement Memo — DP007 */}
        <TabsContent value="memo" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm">DP007 — Executive Engagement Request & Memo Generation</CardTitle>
                  <p className="text-[10px] text-muted-foreground">Structured request flow for President&apos;s Office engagement. Compiled into internal memo — not a freeform note.</p>
                </div>
                <Button variant="outline" size="sm" className="text-[10px]">+ New Request</Button>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="border rounded-lg p-4 space-y-3">
                  <h4 className="text-xs font-semibold text-foreground">1. Engagement Details</h4>
                  <div className="space-y-2 text-[10px]">
                    <div><label className="text-muted-foreground">Prospect / Organisation</label><div className="border rounded p-1.5 mt-1 bg-white">PETRONAS Chemicals Group</div></div>
                    <div><label className="text-muted-foreground">Contact Person</label><div className="border rounded p-1.5 mt-1 bg-white">Dato Razif bin Ahmad</div></div>
                    <div><label className="text-muted-foreground">Proposed Engagement Date</label><div className="border rounded p-1.5 mt-1 bg-white">15 September 2026</div></div>
                    <div><label className="text-muted-foreground">Donor Pyramid Tier</label><Badge variant="outline" className="font-mono text-[9px]">P90</Badge></div>
                  </div>
                </div>
                <div className="border rounded-lg p-4 space-y-3">
                  <h4 className="text-xs font-semibold text-foreground">2. Executive Summary</h4>
                  <Textarea placeholder="AI-assisted: auto-generates from prospect profile, prior engagement history, and news tracker data..." className="text-[10px] h-32" defaultValue="PETRONAS Chemicals Group (P90 tier) has expressed interest in endowing a research chair in sustainable chemistry. Prior engagement includes a facility tour (March 2025) and a preliminary proposal discussion (June 2025). Recent news: Q2 2026 profit of RM2.1B suggests strong capacity for a major gift." />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="border rounded-lg p-4 space-y-3">
                  <h4 className="text-xs font-semibold text-foreground">3. Situation Analysis</h4>
                  <Textarea placeholder="Strengths, opportunities, risks, alignment with UTP priorities..." className="text-[10px] h-24" defaultValue="- Strong alignment with UTP's sustainability research focus&#10;- PCG has CSR budget allocation for education&#10;- Risk: Competing proposal from another university&#10;- Opportunity: Joint research programme leverage" />
                </div>
                <div className="border rounded-lg p-4 space-y-3">
                  <h4 className="text-xs font-semibold text-foreground">4. Post-Engagement Strategy</h4>
                  <Textarea placeholder="Follow-up actions, communication plan, escalation path..." className="text-[10px] h-24" defaultValue="- Send thank-you note within 24 hours&#10;- Draft formal proposal within 2 weeks&#10;- Schedule follow-up meeting with Dean of Research&#10;- Escalate to Corporate & Foundation Prospects if RM 50K+ committed (DP015)" />
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px]">Generate Memo Package</Button>
                <Button variant="outline" className="text-[10px]">Save as Draft</Button>
                <span className="text-[9px] text-muted-foreground">DP007 — Output: Official request package with executive summary, situation analysis, and post-engagement strategy/observation note.</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* News Tracker — DP010 */}
        <TabsContent value="news" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm">DP010 — News Tracker</CardTitle>
                  <p className="text-[10px] text-muted-foreground">Tracks news on engaged companies, weighted by donor pyramid priority tier (C.3). Informs outreach timing and content.</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[9px]">Auto-crawl: Firmographic Only</Badge>
                  <Button variant="outline" size="sm" className="text-[10px]">+ Manual Entry</Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-[10px]">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-2 text-left font-medium">Priority</th>
                    <th className="p-2 text-left font-medium">Company</th>
                    <th className="p-2 text-left font-medium">Headline</th>
                    <th className="p-2 text-center font-medium">Date</th>
                    <th className="p-2 text-center font-medium">Sentiment</th>
                    <th className="p-2 text-center font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {newsTracker.map((n, i) => (
                    <tr key={i} className={`border-b hover:bg-muted/20 ${n.priority === 'P90' ? 'bg-amber-50/30' : ''}`}>
                      <td className="p-2"><Badge variant="outline" className={`font-mono text-[8px] ${n.priority === 'P90' ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : ''}`}>{n.priority}</Badge></td>
                      <td className="p-2 font-medium">{n.company}</td>
                      <td className="p-2 max-w-[280px]">{n.headline}</td>
                      <td className="p-2 text-center text-muted-foreground">{n.date}</td>
                      <td className="p-2 text-center"><Badge variant={n.sentiment === 'Positive' ? 'default' : 'secondary'} className="text-[9px]">{n.sentiment}</Badge></td>
                      <td className="p-2 text-center"><Button variant="ghost" size="sm" className="text-[9px] h-6">Create Touchpoint</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
          <p className="text-[9px] text-muted-foreground">P90 companies surfaced first. Section D: Automated crawl restricted to public firmographic data — not personnel.</p>
        </TabsContent>

        {/* CSR/SDG Calendar — DP006 */}
        <TabsContent value="calendar" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">DP006 — CSR / SDG Activity Calendar</CardTitle>
              <p className="text-[10px] text-muted-foreground">Donors assign gifts to specific CSR activities mapped to SDG goals, run by Student Affairs. Donors receive event receipts on completion.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-3 gap-3">
                {[
                  { title: 'STEM Workshop for Underprivileged Youth', sdg: 'SDG 4: Quality Education', date: '20 Sep 2026', org: 'Student Affairs', donors: 5, status: 'Upcoming' },
                  { title: 'Sustainable Energy Awareness Camp', sdg: 'SDG 7: Affordable & Clean Energy', date: '15 Oct 2026', org: 'Student Affairs', donors: 3, status: 'Planning' },
                  { title: 'Cultural Diversity Festival', sdg: 'SDG 10: Reduced Inequalities', date: '5 Nov 2026', org: 'Student Affairs', donors: 8, status: 'Planning' },
                ].map((ev, i) => (
                  <Card key={i} className="border-dashed">
                    <CardContent className="p-3 space-y-2">
                      <div className="flex items-center gap-1">
                        <Badge variant="outline" className="text-[8px]">{ev.sdg}</Badge>
                        <Badge variant="secondary" className="text-[8px]">{ev.status}</Badge>
                      </div>
                      <h4 className="text-[11px] font-semibold">{ev.title}</h4>
                      <div className="text-[10px] text-muted-foreground">
                        <div>📅 {ev.date} · {ev.org}</div>
                        <div>{ev.donors} donors linked</div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="text-[9px] flex-1">Submit Event Report</Button>
                        <Button variant="outline" size="sm" className="text-[9px] flex-1">Generate Event Receipt</Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground">
                <strong>DP006 Flow:</strong> Student Affairs submits event report → Donors receive event receipt on completion. DP016: Cultural Diversity Grant tracked as distinct grant-support type.
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI Ticketing — DP005 */}
        <TabsContent value="ticketing" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm">DP005 — AI Communication & Ticketing</CardTitle>
                  <p className="text-[10px] text-muted-foreground">AI-assisted communication: lead-to-ticket, confirmation letters, boilerplate clauses, scope-of-work requests.</p>
                </div>
                <Button variant="outline" size="sm" className="text-[10px]">+ New Ticket</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-[10px]">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-2 text-left font-medium">Ticket</th>
                    <th className="p-2 text-left font-medium">Type</th>
                    <th className="p-2 text-left font-medium">Subject</th>
                    <th className="p-2 text-center font-medium">Priority</th>
                    <th className="p-2 text-center font-medium">Assigned To</th>
                    <th className="p-2 text-center font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { id: 'TK-101', type: 'Lead Follow-up', subject: 'Follow up with Shell Malaysia re: proposal', priority: 'High', assignee: 'Nora', status: 'In Progress' },
                    { id: 'TK-102', type: 'Confirmation Letter', subject: 'Generate thank-you letter for Tan Wei Ming (RM 250K)', priority: 'Medium', assignee: 'AI Draft', status: 'Draft Ready' },
                    { id: 'TK-103', type: 'Boilerplate Request', subject: 'Assemble MOU clauses for Sime Darby (CL-01, CL-03, CL-05)', priority: 'High', assignee: 'AI Draft', status: 'Legal Review' },
                    { id: 'TK-104', type: 'SOW Request', subject: 'Scope of work for Corporate & Foundation Prospects visit', priority: 'Low', assignee: 'Farid', status: 'Open' },
                  ].map(t => (
                    <tr key={t.id} className="border-b hover:bg-muted/20">
                      <td className="p-2 font-mono">{t.id}</td>
                      <td className="p-2"><Badge variant="outline" className="text-[9px]">{t.type}</Badge></td>
                      <td className="p-2 max-w-[200px]">{t.subject}</td>
                      <td className="p-2 text-center"><Badge variant={t.priority === 'High' ? 'default' : 'secondary'} className="text-[9px]">{t.priority}</Badge></td>
                      <td className="p-2 text-center">{t.assignee}</td>
                      <td className="p-2 text-center"><Badge variant="outline" className="text-[9px]">{t.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
