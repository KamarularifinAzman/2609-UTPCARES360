'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { npsData, frequencyData, donorPyramid } from '@/lib/wireframe-data';

export function WFReports() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Reports & Analytics</h2>
        <Badge variant="secondary" className="text-xs">C.1 NPS · C.2 Frequency · C.3 Pyramid</Badge>
      </div>

      <Tabs defaultValue="nps" className="w-full">
        <TabsList className="mb-4 w-full justify-start flex-wrap h-auto gap-1">
          <TabsTrigger value="nps" className="text-[10px]">NPS Tracking (C.1)</TabsTrigger>
          <TabsTrigger value="frequency" className="text-[10px]">Frequency Distribution (C.2)</TabsTrigger>
          <TabsTrigger value="pyramid" className="text-[10px]">Donor Pyramid (C.3)</TabsTrigger>
        </TabsList>

        {/* NPS — C.1 */}
        <TabsContent value="nps" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Net Promoter Score (NPS) — Two-Way Tracking</h3>
              <p className="text-[10px] text-muted-foreground">C.1 — Collected via post-transaction modal (success or failure). Blank comment = valid. Tagged per-campaign AND site-wide.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="text-[10px]">Export Now</Button>
              <Button variant="outline" size="sm" className="text-[10px]">Schedule Monthly</Button>
            </div>
          </div>

          {/* Site-wide NPS */}
          <Card className="border-dashed">
            <CardContent className="p-6">
              <h4 className="text-xs font-semibold mb-4">Site-Wide NPS Score</h4>
              <div className="grid md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className={`text-5xl font-bold ${npsData.siteWide.score >= 50 ? 'text-emerald-600' : 'text-amber-600'}`}>{npsData.siteWide.score}</div>
                  <div className="text-[10px] text-muted-foreground mt-1">of {npsData.siteWide.total} responses</div>
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-[10px] mb-1"><span className="text-emerald-600 font-medium">Promoters (9-10)</span><span>{npsData.siteWide.promoters}%</span></div>
                    <div className="h-3 bg-muted rounded-full"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${npsData.siteWide.promoters}%` }} /></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] mb-1"><span className="text-amber-600 font-medium">Passives (7-8)</span><span>{npsData.siteWide.passives}%</span></div>
                    <div className="h-3 bg-muted rounded-full"><div className="h-full bg-amber-400 rounded-full" style={{ width: `${npsData.siteWide.passives}%` }} /></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] mb-1"><span className="text-red-600 font-medium">Detractors (0-6)</span><span>{npsData.siteWide.detractors}%</span></div>
                    <div className="h-3 bg-muted rounded-full"><div className="h-full bg-red-400 rounded-full" style={{ width: `${npsData.siteWide.detractors}%` }} /></div>
                  </div>
                </div>
                <div className="col-span-2">
                  <h5 className="text-[10px] font-semibold mb-2">NPS Formula</h5>
                  <div className="p-3 bg-muted/30 rounded-lg text-[10px] font-mono">
                    NPS = Promoters% − Detractors%<br />
                    NPS = {npsData.siteWide.promoters}% − {npsData.siteWide.detractors}% = <strong>{npsData.siteWide.prompts - npsData.siteWide.detractors}</strong>
                  </div>
                  <div className="mt-2 p-2 bg-muted/20 rounded text-[9px] text-muted-foreground">
                    Site-wide NPS judges whether the giving system itself is functioning, independent of any single campaign. Used by admins for platform-level UX decisions.
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Per-Campaign NPS */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Per-Campaign NPS</CardTitle>
              <p className="text-[10px] text-muted-foreground">Attributed to the specific campaign the donation was made against. Filterable, exportable.</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {npsData.byCampaign.map(c => (
                  <div key={c.campaign} className="flex items-center gap-4">
                    <div className="w-48 text-[10px] truncate" title={c.campaign}>{c.campaign}</div>
                    <div className="flex-1">
                      <div className="h-4 bg-muted rounded-full relative">
                        <div className={`h-full rounded-full ${c.score >= 70 ? 'bg-emerald-500' : c.score >= 50 ? 'bg-amber-400' : 'bg-red-400'}`} style={{ width: `${((c.score + 100) / 200) * 100}%` }} />
                        <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold">{c.score}</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-muted-foreground w-20 text-right">{c.responses} resp.</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Frequency Distribution — C.2 */}
        <TabsContent value="frequency" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Frequency Distribution of Funds Raised</h3>
              <p className="text-[10px] text-muted-foreground">C.2 — Top-down report by RM 10K bands. Filterable by category. In-kind indicator. Pledge pro-rating support.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="text-[10px]">Filter by Category</Button>
              <Button variant="outline" size="sm" className="text-[10px]">Export</Button>
            </div>
          </div>

          <Card className="border-dashed">
            <CardContent className="p-0">
              <table className="w-full text-[10px]">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-2 text-left font-medium">Gift Band (RM)</th>
                    <th className="p-2 text-right font-medium">No. of Gifts</th>
                    <th className="p-2 text-right font-medium">Total Raised (RM)</th>
                    <th className="p-2 text-right font-medium">% of Total</th>
                    <th className="p-2 text-center font-medium">In-Kind</th>
                  </tr>
                </thead>
                <tbody>
                  {frequencyData.map((b, i) => {
                    const grandTotal = frequencyData.reduce((s, x) => s + x.total, 0);
                    const pct = Math.round(b.total / grandTotal * 100);
                    return (
                      <tr key={i} className="border-b hover:bg-muted/20">
                        <td className="p-2 font-medium">{b.band}</td>
                        <td className="p-2 text-right">{b.count}</td>
                        <td className="p-2 text-right font-semibold">{b.total.toLocaleString()}</td>
                        <td className="p-2 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-2 bg-muted rounded-full"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} /></div>
                            <span className="w-8 text-right">{pct}%</span>
                          </div>
                        </td>
                        <td className="p-2 text-center">{i === 0 ? '2' : i === 3 ? '1' : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-muted/20 font-semibold">
                    <td className="p-2">Total</td>
                    <td className="p-2 text-right">{frequencyData.reduce((s, x) => s + x.count, 0)}</td>
                    <td className="p-2 text-right">{frequencyData.reduce((s, x) => s + x.total, 0).toLocaleString()}</td>
                    <td className="p-2 text-right">100%</td>
                    <td className="p-2 text-center">3</td>
                  </tr>
                </tfoot>
              </table>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-3">
            <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground">
              <strong>Pledge Pro-Rating:</strong> Where a pledge spans multiple years, the report shows both total pledge value and current-year recognised portion. E.g., RM 500K pledge over 5 years = RM 100K recognised this year.
            </div>
            <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground">
              <strong>In-Kind Indicator:</strong> Each entry carries an indicator where the gift is in-kind or in-kind-equivalent value. Shown in the In-Kind column above.
            </div>
          </div>
        </TabsContent>

        {/* Donor Pyramid — C.3 */}
        <TabsContent value="pyramid" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Donor Pyramid Prioritisation (P10–P90)</h3>
              <p className="text-[10px] text-muted-foreground">C.3 — Tags feed: prospect-screening view, news tracker prioritisation (DP010), and boilerplate/clause suggestion logic in CRM (DP005).</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Visual Pyramid */}
            <Card className="border-dashed">
              <CardContent className="p-6">
                <div className="flex flex-col items-center space-y-2">
                  {donorPyramid.map((t, i) => {
                    const widthPct = 100 - i * 18;
                    const colours = ['bg-emerald-700', 'bg-emerald-600', 'bg-emerald-500', 'bg-emerald-400', 'bg-emerald-300'];
                    return (
                      <div
                        key={t.tier}
                        className={`${colours[i]} text-white rounded-md p-3 text-center text-white`}
                        style={{ width: `${widthPct}%` }}
                      >
                        <div className="flex items-center justify-center gap-4">
                          <Badge variant="outline" className="font-mono text-[9px] border-white/50 text-white">{t.tier}</Badge>
                          <div className="text-left">
                            <div className="text-[11px] font-semibold">{t.label}</div>
                            <div className="text-[9px] opacity-80">{t.range} · {t.count} donors · {t.percentage}%</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Detail Table */}
            <Card className="border-dashed">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Pyramid Tier Details</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <table className="w-full text-[10px]">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="p-2 text-left font-medium">Tier</th>
                      <th className="p-2 text-left font-medium">Label</th>
                      <th className="p-2 text-left font-medium">Range</th>
                      <th className="p-2 text-right font-medium">Donors</th>
                      <th className="p-2 text-right font-medium">%</th>
                      <th className="p-2 text-left font-medium">Feeds Into</th>
                    </tr>
                  </thead>
                  <tbody>
                    {donorPyramid.map(t => (
                      <tr key={t.tier} className="border-b hover:bg-muted/20">
                        <td className="p-2 font-mono"><Badge variant="outline" className="text-[9px] font-mono">{t.tier}</Badge></td>
                        <td className="p-2 font-medium">{t.label}</td>
                        <td className="p-2 text-muted-foreground">{t.range}</td>
                        <td className="p-2 text-right">{t.count}</td>
                        <td className="p-2 text-right">{t.percentage}%</td>
                        <td className="p-2 text-[9px] text-muted-foreground">DP009, DP010, DP005</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
              <div className="p-3 border-t">
                <p className="text-[9px] text-muted-foreground">DP015: Donors exceeding RM 50K (adjustable) escalated to Corporate & Foundation Prospects. Triggers compliance/KYC-AML check per GC019.</p>
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}