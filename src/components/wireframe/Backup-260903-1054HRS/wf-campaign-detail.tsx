'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { campaigns } from '@/lib/wireframe-data';

export function WFCampaignDetail() {
  const c = campaigns[0]; // Endowed Chair
  const progress = Math.round((c.raised / c.goal) * 100);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Campaign Detail Page</h2>
        <Badge variant="secondary" className="text-xs">GC009 · DP002 · GC012</Badge>
      </div>

      {/* Campaign Header — DP002 Campaign Front Page */}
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
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">Contribute to This Campaign</Button>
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
              <CardTitle className="text-sm">About This Campaign</CardTitle>
              <p className="text-[10px] text-muted-foreground">GC009 — Contribution lifecycle management: active fundraising → completion → outcomes &amp; impact communication</p>
            </CardHeader>
            <CardContent className="space-y-3 text-[11px] text-muted-foreground leading-relaxed">
              <p>The Endowed Chair in AI &amp; Data Science represents a cornerstone of UTP&apos;s strategy to build sustainable academic leadership. Endowed chairs provide permanent funding for distinguished faculty, enabling long-term research programmes that attract top-tier students and industry collaboration.</p>
              <p><strong className="text-foreground">Expected Impact:</strong></p>
              <ul className="list-disc ml-4 space-y-1">
                <li>Attract and retain a world-class AI/Data Science faculty member</li>
                <li>Launch 3 new research streams in applied AI for energy</li>
                <li>Generate 15+ peer-reviewed publications annually</li>
                <li>Create supervised opportunities for 20+ postgraduate students</li>
              </ul>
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
    </div>
  );
}
