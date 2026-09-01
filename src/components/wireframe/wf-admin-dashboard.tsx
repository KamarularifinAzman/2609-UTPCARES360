'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { campaigns, donations } from '@/lib/wireframe-data';

export function WFAdminDashboard() {
  const totalRaised = campaigns.reduce((s, c) => s + c.raised, 0);
  const totalGoal = campaigns.reduce((s, c) => s + c.goal, 0);
  const totalDonors = campaigns.reduce((s, c) => s + c.donors, 0);
  const activeCampaigns = campaigns.filter(c => c.status === 'Active').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Admin Dashboard</h2>
        <Badge variant="secondary" className="text-xs">GC012 · GC002 · DP002 · DP003</Badge>
      </div>

      {/* Platform Status Bar — GC002 OneUptime */}
      <div className="flex items-center gap-4 p-3 bg-muted/30 border rounded-lg">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-[10px] font-medium">All Systems Operational</span>
        </div>
        <span className="text-[9px] text-muted-foreground">GC002 — OneUptime-opensource: Website, APIs, Payment Gateway, Database, CDN</span>
        <div className="ml-auto flex gap-3 text-[9px] text-muted-foreground">
          <span>Uptime: 99.97%</span>
          <span>API Latency: 45ms</span>
          <span>Last incident: 14 days ago</span>
        </div>
      </div>

      {/* KPI Tiles — GC012 Campaign Monitoring */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <Card className="border-dashed">
          <CardContent className="p-4">
            <div className="text-[10px] text-muted-foreground">Total Raised (YTD)</div>
            <div className="text-xl font-bold text-foreground">RM {(totalRaised / 1000000).toFixed(1)}M</div>
            <div className="text-[9px] text-emerald-600">+12.3% vs last year</div>
          </CardContent>
        </Card>
        <Card className="border-dashed">
          <CardContent className="p-4">
            <div className="text-[10px] text-muted-foreground">Overall Progress</div>
            <div className="text-xl font-bold text-foreground">{Math.round(totalRaised / totalGoal * 100)}%</div>
            <Progress value={totalRaised / totalGoal * 100} className="h-1.5 mt-1" />
          </CardContent>
        </Card>
        <Card className="border-dashed">
          <CardContent className="p-4">
            <div className="text-[10px] text-muted-foreground">Total Donors</div>
            <div className="text-xl font-bold text-foreground">{totalDonors}</div>
            <div className="text-[9px] text-muted-foreground">472 unique</div>
          </CardContent>
        </Card>
        <Card className="border-dashed">
          <CardContent className="p-4">
            <div className="text-[10px] text-muted-foreground">Active Campaigns</div>
            <div className="text-xl font-bold text-foreground">{activeCampaigns}</div>
            <div className="text-[9px] text-muted-foreground">of {campaigns.length} total</div>
          </CardContent>
        </Card>
        <Card className="border-dashed">
          <CardContent className="p-4">
            <div className="text-[10px] text-muted-foreground">Avg Gift Size</div>
            <div className="text-xl font-bold text-foreground">RM 8.4K</div>
            <div className="text-[9px] text-emerald-600">↑ from RM 7.1K</div>
          </CardContent>
        </Card>
        <Card className="border-dashed">
          <CardContent className="p-4">
            <div className="text-[10px] text-muted-foreground">Site-wide NPS</div>
            <div className="text-xl font-bold text-foreground">62</div>
            <div className="text-[9px] text-emerald-600">Good (50-70)</div>
          </CardContent>
        </Card>
      </div>

      {/* Two-column: Campaign Overview + Recent Transactions */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Campaign Performance Table — GC012, DP002 */}
        <div className="md:col-span-2">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm">Campaign Performance Management</CardTitle>
                  <p className="text-[10px] text-muted-foreground">GC012 — Progress-to-goal, donor acquisition/retention, source attribution, gift-size trends, time-to-goal projection</p>
                </div>
                <Badge variant="outline" className="text-[9px]">Appendix C Table</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-[10px]">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left p-2 font-medium">Campaign</th>
                      <th className="text-right p-2 font-medium">Raised</th>
                      <th className="text-right p-2 font-medium">Goal</th>
                      <th className="text-center p-2 font-medium">%</th>
                      <th className="text-right p-2 font-medium">Donors</th>
                      <th className="text-center p-2 font-medium">NPS</th>
                      <th className="text-center p-2 font-medium">Status</th>
                      <th className="text-right p-2 font-medium">Est. Days to Goal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaigns.map(c => {
                      const pct = Math.round(c.raised / c.goal * 100);
                      return (
                        <tr key={c.id} className="border-b hover:bg-muted/20">
                          <td className="p-2 font-medium max-w-[200px] truncate">{c.name}</td>
                          <td className="p-2 text-right">RM {c.raised.toLocaleString()}</td>
                          <td className="p-2 text-right text-muted-foreground">RM {c.goal.toLocaleString()}</td>
                          <td className="p-2 text-center"><div className="flex items-center gap-1"><Progress value={pct} className="w-12 h-1.5" /><span className="font-mono">{pct}%</span></div></td>
                          <td className="p-2 text-right">{c.donors}</td>
                          <td className="p-2 text-center"><Badge variant={c.id === 'C001' ? 'default' : 'secondary'} className="text-[9px]">{[71, 58, 65, 54, 60, 48][campaigns.indexOf(c)]}</Badge></td>
                          <td className="p-2 text-center"><Badge variant={c.status === 'Completed' ? 'secondary' : 'outline'} className="text-[9px]">{c.status}</Badge></td>
                          <td className="p-2 text-right text-muted-foreground">{c.status === 'Completed' ? '—' : [78, '—', 120, 45, 90, 180][campaigns.indexOf(c)]}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions — DP003 */}
        <div className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Recent Transactions</CardTitle>
              <p className="text-[10px] text-muted-foreground">DP003 — Donation Ledger</p>
            </CardHeader>
            <CardContent className="p-0">
              <div className="space-y-0">
                {donations.slice(0, 5).map(d => (
                  <div key={d.id} className="flex items-center justify-between p-2 border-b last:border-0 hover:bg-muted/20">
                    <div className="min-w-0">
                      <div className="text-[10px] font-medium truncate max-w-[140px]">{d.donor}</div>
                      <div className="text-[9px] text-muted-foreground">{d.id}</div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-2">
                      <div className="text-[10px] font-semibold">RM {d.amount.toLocaleString()}</div>
                      <Badge variant={d.status === 'Confirmed' ? 'secondary' : 'outline'} className="text-[8px]">{d.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Source Attribution — GC012 */}
          <Card className="border-dashed">
            <CardContent className="p-4 space-y-2">
              <h4 className="text-xs font-semibold">Channel / Source Attribution</h4>
              <p className="text-[9px] text-muted-foreground">GC012 — Which page, email, or campaign drove the gift</p>
              <div className="space-y-2">
                {[{ channel: 'Homepage CTA', pct: 35 }, { channel: 'Email Campaign', pct: 28 }, { channel: 'Social Media', pct: 18 }, { channel: 'Direct / Alumni Portal', pct: 12 }, { channel: 'Other', pct: 7 }].map(ch => (
                  <div key={ch.channel} className="flex items-center gap-2">
                    <span className="text-[10px] w-32 truncate">{ch.channel}</span>
                    <div className="flex-1 h-2 bg-muted rounded-full"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${ch.pct}%` }} /></div>
                    <span className="text-[9px] text-muted-foreground w-8 text-right">{ch.pct}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* GC007 Analytics Note */}
      <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground">
        <strong>GC007 — User Journey Analytics:</strong> Microsoft Clarity integrated (privacy/data governance compliant). Identifies navigation patterns, drop-off points, friction in contribution journey.
      </div>
    </div>
  );
}
