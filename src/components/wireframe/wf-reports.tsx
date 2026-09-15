'use client';

import { useState } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';

/* ============================================================ */
/* LOCAL REPORT SEED DATA                                       */
/* §Replaces `import { npsData, frequencyData, donorPyramid }  */
/* from '@/lib/wireframe-data'`. The wireframe-data module is  */
/* part of the host Next.js project; when this file is dropped */
/* in, you can switch back to the import if you want a single  */
/* source of truth. For the standalone wireframe preview, the   */
/* local objects below keep the page self-contained and link   */
/* the reports to the same 8 categories used by the homepage   */
/* and contribution-backend (Scholarships, Academic Programs,   */
/* Endowed Chairs, Research, Student Affairs, Grants, Library,  */
/* Capital Projects).                                            */
/* ============================================================ */

// §Categories mirror the homepage + contribution-backend
const REPORT_CATEGORIES = [
  'Scholarships', 'Academic Programs', 'Endowed Chairs', 'Research',
  'Student Affairs', 'Grants', 'Library', 'Capital Projects',
];

// §NPS data — site-wide + per-campaign. Per-campaign NPS uses the
// same campaign names as wf-contribution-backend.tsx's initialCampaigns
// (cmp-1 through cmp-10 — published campaigns) plus the closed past
// campaigns (cmp-11 onwards) so reports can be filtered by status too.
const npsData = {
  siteWide: {
    score: 62,
    total: 1248,
    promoters: 68,
    passives: 22,
    detractors: 10,
  },
  byCampaign: [
    { campaign: 'Digital Futures Scholarship',                     category: 'Scholarships',       score: 78, responses: 312 },
    { campaign: 'Merit Scholarship for Underprivileged Students', category: 'Scholarships',       score: 65, responses: 218 },
    { campaign: 'Endowed Chair in AI & Data Science',              category: 'Endowed Chairs',     score: 72, responses:  48 },
    { campaign: 'Endowed Chair in Sustainable Energy',             category: 'Endowed Chairs',     score: 58, responses:  24 },
    { campaign: 'Carbon Capture Research Initiative',              category: 'Research',           score: 81, responses:  96 },
    { campaign: 'Petroleum Engineering Excellence Fund',            category: 'Academic Programs',  score: 54, responses:  72 },
    { campaign: 'Student Wellness & Counselling Fund',             category: 'Student Affairs',    score: 75, responses: 142 },
    { campaign: 'Faculty Research Grant Pool',                     category: 'Grants',             score: 60, responses:  58 },
    { campaign: 'Library Digital Transformation',                   category: 'Library',           score: 67, responses:  44 },
    { campaign: 'New Research Laboratory Building',                 category: 'Capital Projects',   score: 70, responses:  36 },
    // §Past closed campaigns — lower response counts but still tracked.
    { campaign: '2025 Year-End Scholarship Drive',                category: 'Scholarships',       score: 80, responses: 188 },
    { campaign: '2025 Renewable Energy Symposium',                 category: 'Research',           score: 76, responses:  62 },
    { campaign: '2025 Cultural Diversity Festival',                category: 'Student Affairs',    score: 71, responses: 104 },
    { campaign: '2024 Alumni Homecoming Gala Fund',               category: 'Student Affairs',    score: 73, responses: 218 },
    { campaign: '2023 Carbon Capture Pilot Phase 1',               category: 'Research',           score: 68, responses:  41 },
  ],
};

// §Frequency distribution — RM 10K bands. Linked to category so the
// admin can filter the table by category (per user spec: "look into
// the donor pyramid, frequency distribution and NPS data" and
// "to link with the wf-contribution and contribution-backend to link
// the category and reporting").
const frequencyData = [
  { band: 'RM 0 – 999',           count:  612, total:    244_800, categories: { Scholarships: 102, 'Academic Programs':  48, 'Endowed Chairs':   0, Research:  24, 'Student Affairs': 218, Grants:  64, Library: 142, 'Capital Projects':   0 } },
  { band: 'RM 1K – 9.9K',         count:  384, total: 1_152_000, categories: { Scholarships:  92, 'Academic Programs':  58, 'Endowed Chairs':   2, Research:  38, 'Student Affairs':  84, Grants:  42, Library:  44, 'Capital Projects':  24 } },
  { band: 'RM 10K – 49.9K',       count:  142, total: 3_412_000, categories: { Scholarships:  38, 'Academic Programs':  18, 'Endowed Chairs':   8, Research:  22, 'Student Affairs':  12, Grants:  18, Library:   6, 'Capital Projects':  20 } },
  { band: 'RM 50K – 99.9K',       count:   58, total: 3_968_000, categories: { Scholarships:  12, 'Academic Programs':   6, 'Endowed Chairs':  10, Research:   8, 'Student Affairs':   2, Grants:   4, Library:   2, 'Capital Projects':  14 } },
  { band: 'RM 100K – 249.9K',     count:   24, total: 3_840_000, categories: { Scholarships:   6, 'Academic Programs':   2, 'Endowed Chairs':   6, Research:   4, 'Student Affairs':   0, Grants:   2, Library:   0, 'Capital Projects':   4 } },
  { band: 'RM 250K – 499.9K',     count:   12, total: 4_200_000, categories: { Scholarships:   2, 'Academic Programs':   0, 'Endowed Chairs':   4, Research:   2, 'Student Affairs':   0, Grants:   0, Library:   0, 'Capital Projects':   4 } },
  { band: 'RM 500K – 999.9K',     count:    6, total: 4_080_000, categories: { Scholarships:   0, 'Academic Programs':   0, 'Endowed Chairs':   4, Research:   0, 'Student Affairs':   0, Grants:   0, Library:   0, 'Capital Projects':   2 } },
  { band: 'RM 1M +',              count:    4, total: 6_400_000, categories: { Scholarships:   0, 'Academic Programs':   0, 'Endowed Chairs':   2, Research:   0, 'Student Affairs':   0, Grants:   0, Library:   0, 'Capital Projects':   2 } },
];

// §Donor pyramid — P10 (highest-value, fewest donors) at top, P90
// (broadest base) at bottom. Linked to category so the admin can see
// which categories contribute most to each tier.
const donorPyramid = [
  { tier: 'P10', label: 'Major Gift Prospects',       range: 'RM 100K+',           count:   14, percentage:  1, topCategories: ['Endowed Chairs', 'Capital Projects'] },
  { tier: 'P20', label: 'Principal Giving',          range: 'RM 50K – 99.9K',     count:   42, percentage:  3, topCategories: ['Endowed Chairs', 'Capital Projects', 'Research'] },
  { tier: 'P30', label: 'Leadership Circle',          range: 'RM 25K – 49.9K',     count:   88, percentage:  6, topCategories: ['Scholarships', 'Endowed Chairs'] },
  { tier: 'P50', label: 'Sustaining Donors',          range: 'RM 5K – 24.9K',      count:  244, percentage: 18, topCategories: ['Scholarships', 'Research', 'Grants'] },
  { tier: 'P70', label: 'Annual Fund Donors',          range: 'RM 1K – 4.9K',       count:  482, percentage: 36, topCategories: ['Scholarships', 'Student Affairs', 'Library'] },
  { tier: 'P90', label: 'Broad Base / Crowdfunding',  range: 'Up to RM 999',        count:  612, percentage: 46, topCategories: ['Student Affairs', 'Library', 'Scholarships'] },
];

// §Sample recurring gift data — for the Frequency Distribution tab's
// Recurring column. Sum + frequency (times) per band.
const recurringByBand = [
  { sum: 'RM 85K',  times: 12 },
  { sum: 'RM 42K',  times:  6 },
  null,
  { sum: 'RM 320K', times: 24 },
  null,
  { sum: 'RM 18K',  times:  3 },
  null,
  null,
];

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
  // §Report scope — By Campaign or By Calendar Year (kept from the
  // original implementation).
  const [reportPeriod, setReportPeriod] = useState<'campaign' | 'year'>('campaign');
  const [selectedYear, setSelectedYear] = useState('2026');
  // §Category filter — per user spec: "link with the wf-contribution and
  // contribution-backend to link the category and reporting". Empty
  // array = All Categories.
  const [selectedCatFilter, setSelectedCatFilter] = useState<string | null>(null);
  const [catFilterOpen, setCatFilterOpen] = useState(false);

  const availableYears = ['2026', '2025', '2024', '2023'];

  // §Filter NPS by selected category — if selectedCatFilter is null,
  // show all; otherwise show only campaigns in that category.
  const filteredNpsByCampaign = selectedCatFilter
    ? npsData.byCampaign.filter(c => c.category === selectedCatFilter)
    : npsData.byCampaign;

  // §Filter frequency data by selected category — when a category is
  // selected, the count + total columns are recomputed using only the
  // donations in that category (using the per-category breakdown in
  // frequencyData).
  const filteredFrequencyData = selectedCatFilter
    ? frequencyData.map(b => ({
        band: b.band,
        count: b.categories[selectedCatFilter as keyof typeof b.categories] ?? 0,
        total: (b.categories[selectedCatFilter as keyof typeof b.categories] ?? 0) * (b.total / Math.max(b.count, 1)),
        // §Keep original count/total for percentage calculation against grand total.
        _origCount: b.count,
        _origTotal: b.total,
      }))
    : frequencyData.map(b => ({ ...b, _origCount: b.count, _origTotal: b.total }));

  const grandTotalForPct = frequencyData.reduce((s, x) => s + x.total, 0);

  // §Donor pyramid — when a category is selected, show only the tiers
  // where that category is in topCategories. When no category selected,
  // show all tiers.
  const filteredDonorPyramid = selectedCatFilter
    ? donorPyramid.filter(t => t.topCategories.includes(selectedCatFilter))
    : donorPyramid;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Reports & Analytics</h2>
        <Badge variant="secondary" className="text-xs">C.1 NPS · C.2 Frequency · C.3 Pyramid</Badge>
      </div>

      {/* ============================================================ */}
      {/* REPORT SCOPE + CATEGORY FILTER                              */}
      {/* §Per user spec: "to link with the wf-contribution and         */}
      {/* contribution-backend to link the category and reporting".    */}
      {/* The category filter dropdown mirrors the homepage Giving      */}
      {/* Options Filter UI pattern so admins can slice NPS /         */}
      {/* frequency / pyramid by category.                            */}
      {/* ============================================================ */}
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

            {reportPeriod === 'year' && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground">Calendar Year:</span>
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
            )}

            {/* §Category filter — single-select dropdown mirroring the
                homepage Filter UI. */}
            <div className="relative">
              <button
                onClick={() => setCatFilterOpen(o => !o)}
                className={`px-2.5 py-1.5 rounded-md text-[10px] border transition-colors inline-flex items-center gap-1 ${catFilterOpen || selectedCatFilter ? 'bg-emerald-50 border-emerald-400 text-emerald-700' : 'bg-white text-muted-foreground hover:bg-muted/50'}`}
                title="Filter by category"
              >
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></svg>
                Category: {selectedCatFilter ?? 'All'}
                <svg className={`w-2.5 h-2.5 transition-transform ${catFilterOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
              </button>
              {catFilterOpen && (
                <div className="absolute left-0 top-full mt-1 z-50 w-56 border rounded-md bg-white shadow-lg p-2 space-y-1">
                  <div className="flex items-center justify-between px-1 pb-1 border-b">
                    <span className="text-[9px] font-medium text-muted-foreground uppercase tracking-wide">Filter by category</span>
                    <button
                      onClick={() => setSelectedCatFilter(null)}
                      className="text-[9px] text-blue-600 underline"
                    >Clear</button>
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-0.5">
                    <label className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[10px] hover:bg-muted/50 ${!selectedCatFilter ? 'bg-emerald-50 font-medium' : ''}`}>
                      <input type="checkbox" checked={!selectedCatFilter} onChange={() => setSelectedCatFilter(null)} className="w-3 h-3 accent-emerald-600" />
                      <span className="flex-1">All Categories</span>
                      {!selectedCatFilter && <span className="text-[8px] text-emerald-700">default</span>}
                    </label>
                    <div className="border-t my-0.5" />
                    {REPORT_CATEGORIES.map(cat => (
                      <label
                        key={cat}
                        className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[10px] hover:bg-muted/50 ${selectedCatFilter === cat ? 'bg-emerald-50' : ''}`}
                      >
                        <input type="checkbox" checked={selectedCatFilter === cat} onChange={() => setSelectedCatFilter(cat)} className="w-3 h-3 accent-emerald-600" />
                        <span className="flex-1">{cat}</span>
                      </label>
                    ))}
                  </div>
                  <div className="text-[8px] text-muted-foreground px-1 pt-1 border-t">
                    {selectedCatFilter ? `Filtered to: ${selectedCatFilter}` : 'Showing all categories.'}
                  </div>
                </div>
              )}
            </div>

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
            <span>
              <strong>Report scope:</strong> {reportPeriod === 'year' ? `Calendar Year ${selectedYear}${selectedYear !== '2026' ? ' (archived, immutable)' : ' (live)'}` : 'By Campaign (full lifecycle)'}.
              {' '}<strong>Category filter:</strong> {selectedCatFilter ? `Filtered to ${selectedCatFilter}.` : 'Showing all categories.'}
              {' '}<strong>Linked data:</strong> Categories mirror the 8 categories from the Contribution Management backend (Scholarships, Academic Programs, Endowed Chairs, Research, Student Affairs, Grants, Library, Capital Projects). Campaign names match the homepage + backend campaign records.
            </span>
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
              <p className="text-[10px] text-muted-foreground">C.1 — Collected via post-transaction modal (success or failure). Blank comment = valid. Tagged per-campaign AND site-wide. {selectedCatFilter ? `Currently filtered to ${selectedCatFilter}.` : 'Showing all categories.'}</p>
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
              <CardTitle className="text-sm">Per-Campaign NPS {selectedCatFilter && <Badge variant="secondary" className="ml-2 text-[8px] bg-emerald-100 text-emerald-700 border-0">{selectedCatFilter}</Badge>}</CardTitle>
              <p className="text-[10px] text-muted-foreground">Attributed to the specific campaign the donation was made against. Filterable by category, exportable.</p>
            </CardHeader>
            <CardContent>
              {filteredNpsByCampaign.length === 0 ? (
                <div className="border rounded-lg p-4 text-center text-[11px] text-muted-foreground">
                  No NPS data for {selectedCatFilter} campaigns.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredNpsByCampaign.map(c => (
                    <div key={c.campaign} className="flex items-center gap-4">
                      <div className="w-48 text-[10px] truncate" title={c.campaign}>{c.campaign}</div>
                      <Badge variant="outline" className="text-[8px] flex-shrink-0">{c.category}</Badge>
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
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Frequency Distribution — C.2 */}
        <TabsContent value="frequency" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Frequency Distribution of Funds Raised</h3>
              <p className="text-[10px] text-muted-foreground">C.2 — Top-down report by RM 10K bands. {selectedCatFilter ? `Currently filtered to ${selectedCatFilter}.` : 'Filterable by category.'} In-kind indicator. Pledge pro-rating support. Recurring gifts shown with sum and frequency.</p>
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
                  {filteredFrequencyData.map((b, i) => {
                    // §When a category is selected, the row shows the per-category
                    // count and an approximated total. % is computed against the
                    // grand total of all categories (so the user sees what share
                    // this band+category has of the overall donations).
                    const count = (b as any).count ?? (b as any)._origCount;
                    const total = (b as any).total ?? (b as any)._origTotal;
                    const pct = grandTotalForPct > 0 ? Math.round(total / grandTotalForPct * 100) : 0;
                    const recurring = recurringByBand[i];
                    return (
                      <tr key={i} className="border-b hover:bg-muted/20">
                        <td className="p-2 font-medium">{b.band}</td>
                        <td className="p-2 text-right">{count}</td>
                        <td className="p-2 text-right font-semibold">{Math.round(total).toLocaleString()}</td>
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
                    <td className="p-2">Total {selectedCatFilter && <Badge variant="secondary" className="ml-2 text-[8px] bg-emerald-100 text-emerald-700 border-0">{selectedCatFilter}</Badge>}</td>
                    <td className="p-2 text-right">{filteredFrequencyData.reduce((s, x) => s + ((x as any).count ?? (x as any)._origCount), 0)}</td>
                    <td className="p-2 text-right">{filteredFrequencyData.reduce((s, x) => s + Math.round((x as any).total ?? (x as any)._origTotal), 0).toLocaleString()}</td>
                    <td className="p-2 text-right">{selectedCatFilter ? Math.round(filteredFrequencyData.reduce((s, x) => s + ((x as any).total ?? (x as any)._origTotal), 0) / grandTotalForPct * 100) : 100}%</td>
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

        {/* Donor Pyramid — C.3 */}
        <TabsContent value="pyramid" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Donor Pyramid Prioritisation (P10–P90) {selectedCatFilter && <Badge variant="secondary" className="ml-2 text-[8px] bg-emerald-100 text-emerald-700 border-0">{selectedCatFilter}</Badge>}</h3>
              <p className="text-[10px] text-muted-foreground">C.3 — Tags feed: prospect-screening view, news tracker prioritisation (DP010), and boilerplate/clause suggestion logic in CRM (DP005). {selectedCatFilter ? `Currently filtered to ${selectedCatFilter} — only tiers where ${selectedCatFilter} is a top-contributing category are shown.` : ''}</p>
            </div>
          </div>

          {filteredDonorPyramid.length === 0 ? (
            <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">
              No pyramid tiers where {selectedCatFilter} is a top-contributing category.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Visual Pyramid — P90 at bottom (widest), P10 at top (narrowest) */}
              <Card className="border-dashed">
                <CardContent className="p-6">
                  <div className="flex flex-col-reverse items-center space-y-reverse gap-0">
                    {filteredDonorPyramid.map((t, i) => {
                      const widthPct = 40 + (donorPyramid.indexOf(t)) * 15;
                      const colours = ['bg-emerald-300', 'bg-emerald-400', 'bg-emerald-500', 'bg-emerald-600', 'bg-emerald-700', 'bg-emerald-800'];
                      const colourIdx = donorPyramid.indexOf(t);
                      return (
                        <div
                          key={t.tier}
                          className={`${colours[colourIdx] ?? 'bg-emerald-500'} text-white rounded-md p-3 text-center my-0.5`}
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
                        <th className="p-2 text-left font-medium">Top Categories</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDonorPyramid.map(t => (
                        <tr key={t.tier} className="border-b hover:bg-muted/20">
                          <td className="p-2 font-mono"><Badge variant="outline" className="text-[9px] font-mono">{t.tier}</Badge></td>
                          <td className="p-2 font-medium">{t.label}</td>
                          <td className="p-2 text-muted-foreground">{t.range}</td>
                          <td className="p-2 text-right">{t.count}</td>
                          <td className="p-2 text-right">{t.percentage}%</td>
                          <td className="p-2 text-[9px] text-muted-foreground">{t.topCategories.join(', ')}</td>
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
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
