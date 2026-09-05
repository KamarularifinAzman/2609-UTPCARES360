'use client';

import { useState } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { npsData, frequencyData, donorPyramid } from '@/lib/wireframe-data';

// Recurring indicator component
function RecurringBadge({ sum, times }: { sum: string; times: number }) {
  return (
    <div className="flex items-center gap-1.5 inline-flex">
      <svg className="w-4 h-4 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 1l4 4-4 4" />
        <path d="M3 11V9a4 4 0 0 1 4-4h14" />
        <path d="M7 23l-4-4 4-4" />
        <path d="M21 13v2a4 4 0 0 1-4 4H3" />
      </svg>
      <div className="flex flex-col leading-none">
        <span className="text-[8px] text-blue-600 font-semibold">{sum}</span>
        <span className="text-[7px] text-muted-foreground">{times}x</span>
      </div>
    </div>
  );
}

export function WFReports() {
  const [reportPeriod, setReportPeriod] = useState<'campaign' | 'year'>('campaign');
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedCampaign, setSelectedCampaign] = useState('all');

  const availableYears = ['2026', '2025', '2024'];
  const campaignYears = {
    'Endowed Chair in AI & Data Science': '2025 – 2026',
    'Student Emergency Fund': '2026',
    'Green Campus Research Initiative': '2026 – 2027',
    'Library Digital Transformation': '2026',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Reports & Analytics</h2>
        <Badge variant="secondary" className="text-xs">C.1 NPS · C.2 Frequency · C.3 Pyramid</Badge>
      </div>

      {/* Report Period Selector */}
      <Card className="border-dashed">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold">Report Scope:</span>
              <div className="flex border rounded-md overflow-hidden">
                <button
                  onClick={() => setReportPeriod('campaign')}
                  className={`px-3 py-1.5 text-[10px] transition-colors ${reportPeriod === 'campaign' ? 'bg-emerald-600 text-white font-medium' : 'bg-white text-muted-foreground hover:bg-muted/50'}`}
                >By Campaign</button>
                <button
                  onClick={() => setReportPeriod('year')}
                  className={`px-3 py-1.5 text-[10px] transition-colors ${reportPeriod === 'year' ? 'bg-emerald-600 text-white font-medium' : 'bg-white text-muted-foreground hover:bg-muted/50'}`}
                >By Calendar Year</button>
              </div>
            </div>

            {reportPeriod === 'year' ? (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground">Fiscal/Calendar Year:</span>
                <div className="flex border rounded-md overflow-hidden">
                  {availableYears.map(y => (
                    <button
                      key={y}
                      onClick={() => setSelectedYear(y)}
                      className={`px-3 py-1.5 text-[10px] transition-colors border-r last:border-r-0 ${selectedYear === y ? 'bg-blue-600 text-white font-medium' : 'bg-white text-muted-foreground hover:bg-muted/50'}`}
                    >{y}</button>
                  ))}
                </div>
                {selectedYear !== '2026' && (
                  <Badge variant="outline" className="text-[8px] border-amber-300 text-amber-700">ARCHIVED SNAPSHOT</Badge>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground">Campaign:</span>
                <div className="flex border rounded-md overflow-hidden">
                  <button
                    onClick={() => setSelectedCampaign('all')}
                    className={`px-3 py-1.5 text-[10px] transition-colors border-r ${selectedCampaign === 'all' ? 'bg-blue-600 text-white font-medium' : 'bg-white text-muted-foreground hover:bg-muted/50'}`}
                  >All Campaigns</button>
                  {npsData.byCampaign.map(c => (
                    <button
                      key={c.campaign}
                      onClick={() => setSelectedCampaign(c.campaign)}
                      className={`px-3 py-1.5 text-[10px] transition-colors border-r last:border-r-0 ${selectedCampaign === c.campaign ? 'bg-blue-600 text-white font-medium' : 'bg-white text-muted-foreground hover:bg-muted/50'}`}
                      title={c.campaign}
                    >{c.campaign.length > 20 ? c.campaign.substring(0, 20) + '…' : c.campaign}</button>
                  ))}
                </div>
              </div>
            )}

            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" className="text-[9px] h-7">
                <svg className="w-3 h-3 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                Export
              </Button>
              <Button variant="outline" size="sm" className="text-[9px] h-7">
                <svg className="w-3 h-3 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                Schedule Monthly
              </Button>
            </div>
          </div>

          {/* Context info based on selection */}
          <div className="mt-3 p-2 bg-muted/20 rounded-lg text-[9px] text-muted-foreground flex items-start gap-2">
            <svg className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></svg>
            {reportPeriod === 'year' ? (
              <span>
                <strong>Calendar Year mode:</strong> Reports are frozen as point-in-time snapshots at year-end. {selectedYear === '2026' ? 'Current year data is live and updates in real-time. ' : ''}
                Past year reports ({availableYears.filter(y => y !== '2026').join(', ')}) are archived and immutable — they reflect the data as of 31 December of that year. Campaigns spanning multiple years are split proportionally (pledge pro-rating, C.2).
              </span>
            ) : (
              <span>
                <strong>Campaign mode:</strong> Reports follow the campaign lifecycle from launch to close. {selectedCampaign === 'all' ? 'Showing aggregated data across all campaigns. ' : `Filtered to: ${selectedCampaign}. `}
                Campaigns that cross calendar years (e.g., {Object.entries(campaignYears).filter(([,v]) => v.includes('–')).map(([k,v]) => `${k} (${v})`).join(', ')}) report across the full campaign period. Year-end snapshots are still generated for compliance.
              </span>
            )}
          </div>
        </CardContent>
      </Card>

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
                    NPS = {npsData.siteWide.promoters}% − {npsData.siteWide.detractors}% = <strong>{npsData.siteWide.promoters - npsData.siteWide.detractors}</strong>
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

        {/* Frequency Distribution — C.2 with recurring indicators */}
        <TabsContent value="frequency" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Frequency Distribution of Funds Raised</h3>
              <p className="text-[10px] text-muted-foreground">C.2 — Top-down report by RM 10K bands. Filterable by category. In-kind indicator. Pledge pro-rating support. Recurring gifts shown with sum and frequency.</p>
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
                    <th className="p-2 text-center font-medium">Recurring</th>
                  </tr>
                </thead>
                <tbody>
                  {frequencyData.map((b, i) => {
                    const grandTotal = frequencyData.reduce((s, x) => s + x.total, 0);
                    const pct = Math.round(b.total / grandTotal * 100);
                    // Sample recurring data: some bands have recurring gifts
                    const recurringInfo = [
                      { sum: 'RM 85K', times: 12 },
                      { sum: 'RM 42K', times: 6 },
                      null,
                      { sum: 'RM 320K', times: 24 },
                      null,
                      { sum: 'RM 18K', times: 3 },
                      null,
                      null,
                    ];
                    const recurring = recurringInfo[i];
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
                        <td className="p-2 text-center">
                          {recurring ? <RecurringBadge sum={recurring.sum} times={recurring.times} /> : '—'}
                        </td>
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
                    <td className="p-2 text-center">
                      <RecurringBadge sum="RM 465K" times={45} />
                    </td>
                  </tr>
                </tfoot>
              </table>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-3">
            <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground">
              <strong>Pledge Pro-Rating:</strong> Where a pledge spans multiple years, the report shows both total pledge value and current-year recognised portion. E.g., RM 500K pledge over 5 years = RM 100K recognised this year.
            </div>
            <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground">
              <strong>In-Kind Indicator:</strong> Each entry carries an indicator where the gift is in-kind or in-kind-equivalent value. Shown in the In-Kind column above.
            </div>
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-[9px] text-blue-800">
              <strong className="flex items-center gap-1">Recurring Indicator:</strong> The <svg className="w-3 h-3 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><path d="M7 23l-4-4 4-4" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg> icon shows the total recurring sum and the number of payment cycles (times). E.g., RM 85K over 12 monthly payments.
            </div>
          </div>
        </TabsContent>

        {/* Donor Pyramid — C.3 — FIXED: widest at bottom (P90), narrowest at top (P10) */}
        <TabsContent value="pyramid" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Donor Pyramid Prioritisation (P10–P90)</h3>
              <p className="text-[10px] text-muted-foreground">C.3 — Tags feed: prospect-screening view, news tracker prioritisation (DP010), and boilerplate/clause suggestion logic in CRM (DP005).</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Visual Pyramid — FIXED: P10 (major) at top/narrow, P90 (broad) at bottom/wide */}
            <Card className="border-dashed">
              <CardContent className="p-6">
                <div className="flex flex-col-reverse items-center space-y-reverse gap-0">
                  {donorPyramid.map((t, i) => {
                    // P90 at bottom (widest), P10 at top (narrowest)
                    const widthPct = 40 + i * 15;
                    const colours = ['bg-emerald-300', 'bg-emerald-400', 'bg-emerald-500', 'bg-emerald-600', 'bg-emerald-700'];
                    return (
                      <div
                        key={t.tier}
                        className={`${colours[i]} text-white rounded-md p-3 text-center my-0.5`}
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
                <div className="flex items-center gap-2 mt-4 text-[8px] text-muted-foreground">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 19V5" /><path d="M5 12l7-7 7 7" /></svg>
                  <span>Top = P10 (fewest, highest value) · Bottom = P90 (most donors, broadest base)</span>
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