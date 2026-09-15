'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';

/* ============================================================ */
/* LOCAL DONATIONS SEED DATA                                    */
/* §Replaces `import { donations } from '@/lib/wireframe-data'`.   */
/* The wireframe-data module is part of the host Next.js       */
/* project; when this file is dropped in, you can switch back  */
/* to the import if you want a single source of truth. For    */
/* the standalone wireframe preview, the local array below     */
/* keeps the page self-contained and lets the same Filter UI   */
/* + Current/Past + Year/Month logic exercise the ledger.      */
/*                                                              */
/* Each donation is tagged with a `category` matching the      */
/* 8 categories from wf-contribution-backend + wf-homepage     */
/* (Scholarships, Academic Programs, Endowed Chairs, Research,  */
/* Student Affairs, Grants, Library, Capital Projects) plus    */
/* `isZakat` flag for Zakat-tagged donations.                   */
/* ============================================================ */

interface Donation {
  id: string;
  donor: string;
  email: string;
  amount: number;
  category: string;       // matches homepage / backend categories
  campaign: string;
  date: string;           // ISO yyyy-mm-dd
  gatewayStatus: 'Pass' | 'Fail' | 'Pending';
  financeStatus: 'Confirmed' | 'Pending Finance' | 'Failed' | 'Refunded';
  method: string;
  tier: string;           // P10 / P20 / ... / P90
  receipt: string;
  isZakat?: boolean;
}

const DONATIONS_SEED: Donation[] = [
  // === 2026 (Current) ===
  { id: 'TXN-2026-00001', donor: 'Ahmad bin Ismail',          email: 'ahmad.ismail@example.com',  amount:  50000, category: 'Endowed Chairs',    campaign: 'Endowed Chair in AI & Data Science',         date: '2026-01-12', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'FPX',          tier: 'P10', receipt: 'RCP-2026-00001' },
  { id: 'TXN-2026-00002', donor: 'Siti binti Rahman',        email: 'siti.rahman@example.com',   amount:   5000, category: 'Scholarships',      campaign: 'Digital Futures Scholarship',                 date: '2026-01-25', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Card',         tier: 'P70', receipt: 'RCP-2026-00002' },
  { id: 'TXN-2026-00003', donor: 'Lim Wei Ming',              email: 'weiming.lim@example.com',   amount:   1000, category: 'Student Affairs',    campaign: 'Student Wellness & Counselling Fund',         date: '2026-02-03', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'TnG',          tier: 'P80', receipt: 'RCP-2026-00003' },
  { id: 'TXN-2026-00004', donor: 'Priya Menon',               email: 'priya.menon@example.com',   amount:  25000, category: 'Research',           campaign: 'Carbon Capture Research Initiative',         date: '2026-02-14', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'FPX',          tier: 'P20', receipt: 'RCP-2026-00004' },
  { id: 'TXN-2026-00005', donor: 'Tan Boon Kiat',             email: 'boon.kiat@example.com',     amount:  10000, category: 'Grants',             campaign: 'Faculty Research Grant Pool',                 date: '2026-02-20', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Card',         tier: 'P50', receipt: 'RCP-2026-00005' },
  { id: 'TXN-2026-00006', donor: 'Hassan bin Othman',         email: 'hassan.othman@example.com',  amount: 100000, category: 'Capital Projects',   campaign: 'New Research Laboratory Building',            date: '2026-03-05', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Bank Transfer', tier: 'P10', receipt: 'RCP-2026-00006' },
  { id: 'TXN-2026-00007', donor: 'Aishah binti Karim',        email: 'aishah.karim@example.com',   amount:   2000, category: 'Library',            campaign: 'Library Digital Transformation',              date: '2026-03-15', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'FPX',          tier: 'P70', receipt: 'RCP-2026-00007' },
  { id: 'TXN-2026-00008', donor: 'Mohd Azrin',                email: 'azrin@example.com',         amount:   5000, category: 'Academic Programs',  campaign: 'Petroleum Engineering Excellence Fund',       date: '2026-03-22', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Card',         tier: 'P60', receipt: 'RCP-2026-00008' },
  { id: 'TXN-2026-00009', donor: 'Nurul Huda',                email: 'nurul.huda@example.com',     amount:  20000, category: 'Scholarships',      campaign: 'Merit Scholarship for Underprivileged',       date: '2026-04-01', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'FPX',          tier: 'P30', receipt: 'RCP-2026-00009' },
  { id: 'TXN-2026-00010', donor: 'Yusuf bin Ahmad',           email: 'yusuf.ahmad@example.com',    amount:    500, category: 'Student Affairs',    campaign: 'Student Wellness & Counselling Fund',         date: '2026-04-08', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'TnG',          tier: 'P90', receipt: 'RCP-2026-00010' },
  { id: 'TXN-2026-00011', donor: 'Chee Wah',                  email: 'chee.wah@example.com',       amount:   1500, category: 'Student Affairs',    campaign: 'Cultural Diversity Festival Fund',            date: '2026-05-02', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Setel',        tier: 'P80', receipt: 'RCP-2026-00011' },
  { id: 'TXN-2026-00012', donor: 'Looi Jing Yang',            email: 'jing.yang@example.com',       amount:  50000, category: 'Endowed Chairs',      campaign: 'Endowed Chair in AI & Data Science',           date: '2026-05-15', gatewayStatus: 'Pass', financeStatus: 'Pending Finance', method: 'Bank Transfer', tier: 'P10', receipt: 'RCP-2026-00012' },
  { id: 'TXN-2026-00013', donor: 'Siti Aminah',               email: 'siti.aminah@example.com',    amount:   2500, category: 'Library',            campaign: 'Library Digital Transformation',              date: '2026-06-10', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'FPX',          tier: 'P70', receipt: 'RCP-2026-00013' },
  { id: 'TXN-2026-00014', donor: 'Rajesh Kumar',               email: 'rajesh.kumar@example.com',    amount:  15000, category: 'Research',           campaign: 'Hydrogen Pilot Plant Fund',                   date: '2026-06-22', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Card',         tier: 'P40', receipt: 'RCP-2026-00014' },
  { id: 'TXN-2026-00015', donor: 'Azlan bin Hashim',           email: 'azlan.hashim@example.com',   amount:  1000, category: 'Student Affairs',    campaign: 'STEM Outreach for Schools',                   date: '2026-07-05', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'TnG',          tier: 'P80', receipt: 'RCP-2026-00015' },
  // §Zakat-tagged donations — flagged separately, also belong to a category.
  { id: 'TXN-2026-Z0001', donor: 'Ismail bin Ali',             email: 'ismail.ali@example.com',     amount:   2500, category: 'Student Affairs',    campaign: 'Zakat — Student Welfare',                      date: '2026-01-20', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'FPX',          tier: 'P70', receipt: 'RCP-2026-Z001', isZakat: true },
  { id: 'TXN-2026-Z0002', donor: 'Fatimah binti Yusof',        email: 'fatimah.yusof@example.com',  amount:   5000, category: 'Scholarships',      campaign: 'Zakat — Scholarship Aid',                     date: '2026-02-15', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Card',         tier: 'P60', receipt: 'RCP-2026-Z002', isZakat: true },
  { id: 'TXN-2026-Z0003', donor: 'Mohamed Rafi',              email: 'm.rafi@example.com',         amount:   1250, category: 'Student Affairs',    campaign: 'Zakat — Asnaf Assistance',                     date: '2026-03-18', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'TnG',          tier: 'P80', receipt: 'RCP-2026-Z003', isZakat: true },
  // Failed / Pending — exercise the Fail + Refund paths.
  { id: 'TXN-2026-00016', donor: 'Kar Weng Hong',             email: 'wenghong@example.com',       amount:   3000, category: 'Grants',             campaign: 'Women in STEM Travel Grant',                  date: '2026-07-15', gatewayStatus: 'Fail', financeStatus: 'Failed',         method: 'Card',         tier: 'P70', receipt: '—' },
  { id: 'TXN-2026-00017', donor: 'Lim Chee Siong',             email: 'chee.siong@example.com',     amount:   7500, category: 'Academic Programs',  campaign: 'Industry Adjunct Lecturer Fund',              date: '2026-08-01', gatewayStatus: 'Pending', financeStatus: 'Pending Finance', method: 'FPX',          tier: 'P50', receipt: '—' },

  // === 2025 (Past — closed campaigns) ===
  { id: 'TXN-2025-00001', donor: 'Aishah binti Karim',        email: 'aishah.karim@example.com',   amount:   5000, category: 'Scholarships',      campaign: '2025 Year-End Scholarship Drive',             date: '2025-12-15', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'FPX',          tier: 'P60', receipt: 'RCP-2025-00001' },
  { id: 'TXN-2025-00002', donor: 'Tan Boon Kiat',             email: 'boon.kiat@example.com',       amount:   3000, category: 'Research',           campaign: '2025 Renewable Energy Symposium',              date: '2025-11-05', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Card',         tier: 'P70', receipt: 'RCP-2025-00002' },
  { id: 'TXN-2025-00003', donor: 'Lim Wei Ming',              email: 'weiming.lim@example.com',     amount:   1000, category: 'Student Affairs',    campaign: '2025 Cultural Diversity Festival',            date: '2025-10-10', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'TnG',          tier: 'P80', receipt: 'RCP-2025-00003' },
  { id: 'TXN-2025-00004', donor: 'Siti Aminah',               email: 'siti.aminah@example.com',     amount:   2000, category: 'Library',            campaign: '2025 Library Modernisation Drive',            date: '2025-09-20', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'FPX',          tier: 'P70', receipt: 'RCP-2025-00004' },
  { id: 'TXN-2025-00005', donor: 'Chee Wah',                  email: 'chee.wah@example.com',       amount:    500, category: 'Student Affairs',    campaign: '2024 Alumni Homecoming Gala Fund',            date: '2025-12-10', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Setel',        tier: 'P90', receipt: 'RCP-2025-00005' },
  // §Refunded past donation — exercises the GC017 refund path.
  { id: 'TXN-2025-00006', donor: 'Hamidah binti Noor',         email: 'hamidah.noor@example.com',   amount:   8000, category: 'Academic Programs',  campaign: '2024 Petroleum Engineering Field Trip',       date: '2025-08-22', gatewayStatus: 'Pass', financeStatus: 'Refunded',       method: 'Card',         tier: 'P50', receipt: 'RCP-2025-00006 (VOID)' },

  // === 2024 (Past — closed campaigns) ===
  { id: 'TXN-2024-00001', donor: 'Yusuf bin Ahmad',           email: 'yusuf.ahmad@example.com',    amount:   2500, category: 'Scholarships',      campaign: '2024 Founders Day Scholarship',               date: '2024-12-05', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'FPX',          tier: 'P70', receipt: 'RCP-2024-00001' },
  { id: 'TXN-2024-00002', donor: 'Lim Wei Ming',              email: 'weiming.lim@example.com',     amount:   1500, category: 'Student Affairs',    campaign: '2024 Alumni Homecoming Gala Fund',            date: '2024-12-15', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'TnG',          tier: 'P80', receipt: 'RCP-2024-00002' },
  { id: 'TXN-2024-00003', donor: 'Mohd Azrin',                email: 'azrin@example.com',           amount:   4000, category: 'Academic Programs',  campaign: '2024 Petroleum Engineering Field Trip',       date: '2024-11-15', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Card',         tier: 'P60', receipt: 'RCP-2024-00003' },
  { id: 'TXN-2024-00004', donor: 'Tan Boon Kiat',             email: 'boon.kiat@example.com',       amount:   2000, category: 'Grants',             campaign: '2024 Women in STEM Conference Sponsorship',   date: '2024-10-01', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'FPX',          tier: 'P70', receipt: 'RCP-2024-00004' },

  // === 2023 (Past — closed campaigns) ===
  { id: 'TXN-2023-00001', donor: 'Rajesh Kumar',              email: 'rajesh.kumar@example.com',    amount:  10000, category: 'Research',           campaign: '2023 Carbon Capture Pilot Phase 1',          date: '2023-12-15', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Bank Transfer', tier: 'P40', receipt: 'RCP-2023-00001' },
  { id: 'TXN-2023-00002', donor: 'Ahmad Faisal',               email: 'ahmad.faisal@example.com',    amount: 50000, category: 'Endowed Chairs',      campaign: '2023 Endowed Chair in Data Engineering',      date: '2023-06-25', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Bank Transfer', tier: 'P10', receipt: 'RCP-2023-00002' },
  { id: 'TXN-2023-00003', donor: 'Lim Wei Ming',              email: 'weiming.lim@example.com',     amount:    500, category: 'Student Affairs',    campaign: '2023 Wellness Peer Support Pilot',            date: '2023-05-15', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'TnG',          tier: 'P90', receipt: 'RCP-2023-00003' },
  { id: 'TXN-2023-00004', donor: 'Mohd Azrin',                email: 'azrin@example.com',           amount:   3000, category: 'Academic Programs',  campaign: '2023 Industry-Linked Curriculum Refresh',      date: '2023-07-20', gatewayStatus: 'Pass', financeStatus: 'Confirmed',     method: 'Card',         tier: 'P70', receipt: 'RCP-2023-00004' },
];

/* ============================================================ */
/* Category list — mirrors the homepage + backend categories.   */
/* Per user spec: "All Scholarships Academic Programs Endowed   */
/* Chairs Research Student Affairs Grants Library Capital       */
/* Projects Zakat (tabs and search like in the main homepage)". */
/* Zakat is included as a 9th category chip so the admin can     */
/* filter to only Zakat-tagged donations.                       */
/* ============================================================ */
const LEDGER_CATEGORIES = [
  'Scholarships', 'Academic Programs', 'Endowed Chairs', 'Research',
  'Student Affairs', 'Grants', 'Library', 'Capital Projects', 'Zakat',
];

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const AVAILABLE_YEARS = ['2026', '2025', '2024', '2023'];

export function WFDonationLedger() {
  // §Filter state — mirrors the homepage Giving Options filter pattern.
  const [timeFilter, setTimeFilter] = useState<'current' | 'past'>('current');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [selectedCatFilters, setSelectedCatFilters] = useState<string[]>([]);
  const [categoryFilterOpen, setCategoryFilterOpen] = useState(false);
  const categoryFilterRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (categoryFilterRef.current && !categoryFilterRef.current.contains(e.target as Node)) {
        setCategoryFilterOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);
  const [search, setSearch] = useState('');
  // §View More — same pattern as homepage: 6 rows by default, View More shows all.
  const [viewAll, setViewAll] = useState(false);
  const [showRefund, setShowRefund] = useState(false);

  // §When the user changes timeFilter or year/month, reset View More so the
  // pagination starts fresh.
  useEffect(() => { setViewAll(false); }, [timeFilter, yearFilter, monthFilter, selectedCatFilters, search]);

  // §Filter logic:
  // - timeFilter='current' → only donations in the current year (2026) and
  //   financeStatus in [Confirmed, Pending Finance, Failed]
  // - timeFilter='past' → only donations in past years (≤ 2025), including
  //   Refunded ones
  // - yearFilter: 'all' or a specific year (only applies in past mode for
  //   past years; in current mode it's implicitly 2026)
  // - monthFilter: 'all' or a 0-indexed month number as string ('0'..'11')
  // - selectedCatFilters: empty = All Categories; non-empty = OR filter by
  //   category; if 'Zakat' is in the set, only show isZakat-tagged donations
  // - search: matches donor / email / id / campaign / receipt
  const filtered = DONATIONS_SEED.filter(d => {
    // §Time filter
    const year = Number(d.date.split('-')[0]);
    const month = Number(d.date.split('-')[1]) - 1; // 0-indexed
    if (timeFilter === 'current') {
      if (year !== 2026) return false;
      // Current = financeStatus in [Confirmed, Pending Finance, Failed]
      if (d.financeStatus === 'Refunded') return false;
    } else {
      // Past
      if (year >= 2026) return false;
      // Past includes Refunded
    }
    // §Year sub-filter — only applies in past mode (in current mode year is
    // always 2026).
    if (timeFilter === 'past' && yearFilter !== 'all' && String(year) !== yearFilter) return false;
    // §Month sub-filter — applies in both modes.
    if (monthFilter !== 'all' && String(month) !== monthFilter) return false;
    // §Category filter (multi-select OR). Empty = All Categories. If 'Zakat'
    // is in the set, only show isZakat-tagged donations.
    if (selectedCatFilters.length > 0) {
      const hasZakatFilter = selectedCatFilters.includes('Zakat');
      const nonZakatCats = selectedCatFilters.filter(c => c !== 'Zakat');
      if (hasZakatFilter && d.isZakat) {
        // Zakat-tagged donation — let it through regardless of category.
      } else if (nonZakatCats.length > 0) {
        // Non-Zakat filter — donation's category must be in nonZakatCats.
        if (!nonZakatCats.includes(d.category)) return false;
        if (d.isZakat && !hasZakatFilter) return false; // exclude zakat donations unless Zakat is in the set
      } else {
        // Only Zakat filter — only show zakat donations.
        if (!d.isZakat) return false;
      }
    } else {
      // No filter — show all, but if Zakat is not in filters, hide Zakat-tagged.
      // Actually no — when no filter is selected (All), show everything
      // including Zakat. The Zakat chip is a separate toggle.
    }
    // §Search filter
    if (search) {
      const q = search.toLowerCase();
      const haystack = `${d.id} ${d.donor} ${d.email} ${d.campaign} ${d.receipt}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  // §Sort by date descending (most recent first)
  const sortedFiltered = [...filtered].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const visible = viewAll ? sortedFiltered : sortedFiltered.slice(0, 6);
  const hiddenCount = sortedFiltered.length - visible.length;

  // §Year/Month sub-filter dropdowns — only show when in past mode for year
  // (current mode = always 2026), month shows in both.
  const showYearFilter = timeFilter === 'past';
  const showMonthFilter = true; // month applies in both modes

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Donation Ledger</h2>
        <Badge variant="secondary" className="text-xs">DP003 · GC005 · GC014 · GC015 · GC017</Badge>
      </div>

      {/* ============================================================ */}
      {/* FILTER BAR — mirrors the homepage Giving Options filter UI.   */}
      {/* Per user spec: "build the same Filter All Scholarships...    */}
      {/* Capital Projects Zakat (tabs and search like in the main     */}
      {/* homepage)".                                                  */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Filter Donations</CardTitle>
          <p className="text-[10px] text-muted-foreground">Filter by time, category, and search. Mirrors the homepage Giving Options filter pattern.</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* §Time filter tabs (Current / Past) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex border rounded-md overflow-hidden">
              <button
                onClick={() => setTimeFilter('current')}
                className={`px-3 py-1.5 text-[10px] transition-colors ${timeFilter === 'current' ? 'bg-emerald-600 text-white font-medium' : 'bg-white text-muted-foreground hover:bg-muted/50'}`}
              >Current</button>
              <button
                onClick={() => setTimeFilter('past')}
                className={`px-3 py-1.5 text-[10px] transition-colors border-l ${timeFilter === 'past' ? 'bg-emerald-600 text-white font-medium' : 'bg-white text-muted-foreground hover:bg-muted/50'}`}
              >Past</button>
            </div>

            {/* §Year sub-filter — only in Past mode (current is always 2026) */}
            {showYearFilter && (
              <select
                value={yearFilter}
                onChange={e => setYearFilter(e.target.value)}
                className="h-8 text-[10px] border rounded-md px-2 bg-white"
              >
                <option value="all">All Years</option>
                {AVAILABLE_YEARS.filter(y => Number(y) < 2026).map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            )}

            {/* §Month sub-filter — applies in both modes */}
            {showMonthFilter && (
              <select
                value={monthFilter}
                onChange={e => setMonthFilter(e.target.value)}
                className="h-8 text-[10px] border rounded-md px-2 bg-white"
              >
                <option value="all">All Months</option>
                {MONTH_NAMES.map((m, i) => (
                  <option key={i} value={String(i)}>{m}</option>
                ))}
              </select>
            )}

            {/* §Multi-select Filter dropdown — All Categories as top option */}
            <div className="relative" ref={categoryFilterRef}>
              <button
                onClick={() => setCategoryFilterOpen(o => !o)}
                className={`px-2.5 py-1 rounded-md text-[9px] border transition-colors inline-flex items-center gap-1 ${categoryFilterOpen || selectedCatFilters.length > 0 ? 'bg-emerald-50 border-emerald-400 text-emerald-700' : 'hover:bg-muted/50'}`}
                title="Filter by one or more categories"
              >
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></svg>
                Filter
                {selectedCatFilters.length > 0 ? (
                  <span className="ml-1 inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-emerald-600 text-white text-[8px] font-bold">{selectedCatFilters.length}</span>
                ) : (
                  <span className="ml-1 text-[8px] text-muted-foreground normal-case">All</span>
                )}
                <svg className={`w-2.5 h-2.5 transition-transform ${categoryFilterOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
              </button>
              {categoryFilterOpen && (
                <div className="absolute left-0 top-full mt-1 z-50 w-56 border rounded-md bg-white shadow-lg p-2 space-y-1">
                  <div className="flex items-center justify-between px-1 pb-1 border-b">
                    <span className="text-[9px] font-medium text-muted-foreground uppercase tracking-wide">Filter by category</span>
                    <button
                      onClick={() => setSelectedCatFilters([])}
                      className="text-[9px] text-blue-600 underline"
                    >Clear</button>
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-0.5">
                    <label className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[10px] hover:bg-muted/50 ${selectedCatFilters.length === 0 ? 'bg-emerald-50 font-medium' : ''}`}>
                      <input type="checkbox" checked={selectedCatFilters.length === 0} onChange={() => setSelectedCatFilters([])} className="w-3 h-3 accent-emerald-600" />
                      <span className="flex-1">All Categories</span>
                      {selectedCatFilters.length === 0 && <span className="text-[8px] text-emerald-700">default</span>}
                    </label>
                    <div className="border-t my-0.5" />
                    {LEDGER_CATEGORIES.map(cat => (
                      <label
                        key={cat}
                        className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[10px] hover:bg-muted/50 ${selectedCatFilters.includes(cat) ? 'bg-emerald-50' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedCatFilters.includes(cat)}
                          onChange={() => {
                            setSelectedCatFilters(prev => prev.includes(cat) ? prev.filter(x => x !== cat) : [...prev, cat]);
                          }}
                          className="w-3 h-3 accent-emerald-600"
                        />
                        <span className="flex-1">{cat}</span>
                        {cat === 'Zakat' && <span className="text-[8px] text-amber-600">tag</span>}
                      </label>
                    ))}
                  </div>
                  <div className="text-[8px] text-muted-foreground px-1 pt-1 border-t">
                    {selectedCatFilters.length === 0
                      ? 'Showing all categories.'
                      : `${selectedCatFilters.length} categor${selectedCatFilters.length === 1 ? 'y' : 'ies'} selected.`}
                  </div>
                </div>
              )}
            </div>

            {/* §Quick-toggle category chips — single-select */}
            {LEDGER_CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCatFilters(prev => prev.length === 1 && prev[0] === cat ? [] : [cat])}
                className={`px-2.5 py-1 rounded-md text-[9px] border transition-colors ${selectedCatFilters.includes(cat) ? 'bg-emerald-600 text-white border-emerald-600' : cat === 'Zakat' ? 'hover:bg-amber-50 border-amber-300 text-amber-700' : 'hover:bg-muted/50'}`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* §Search + View More row */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[180px]">
              <svg className="w-3.5 h-3.5 text-muted-foreground absolute left-2 top-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>
              <Input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="h-7 text-[10px] pl-7"
                placeholder="Search TXN ID, donor, email, campaign, receipt..."
              />
            </div>
            {/* §View More button — only shows when filteredCount > 6 */}
            {sortedFiltered.length > 6 && (
              <button
                onClick={() => setViewAll(v => !v)}
                className="px-2.5 py-1 h-7 rounded-md text-[10px] border border-emerald-300 text-emerald-700 hover:bg-emerald-50 inline-flex items-center gap-1 font-medium"
              >
                {viewAll ? 'View less' : 'View more'}
                <svg className={`w-2.5 h-2.5 transition-transform ${viewAll ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
              </button>
            )}
            <Button variant="outline" size="sm" className="text-[10px] h-7">Export CSV</Button>
            <Button variant="outline" size="sm" className="text-[10px] h-7">Export PDF</Button>
          </div>
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* MAIN LEDGER TABLE — filtered + paginated.                     */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardContent className="p-0">
          {sortedFiltered.length === 0 ? (
            // §Empty state — per user spec: "the text should there be none".
            <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">
              No donations found matching your filters.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-[10px]">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left p-2 font-medium">Transaction ID</th>
                      <th className="text-left p-2 font-medium">Donor</th>
                      <th className="text-left p-2 font-medium">Email</th>
                      <th className="text-right p-2 font-medium">Amount (RM)</th>
                      <th className="text-left p-2 font-medium">Category</th>
                      <th className="text-left p-2 font-medium">Campaign</th>
                      <th className="text-center p-2 font-medium">Date</th>
                      <th className="text-center p-2 font-medium">Gateway</th>
                      <th className="text-center p-2 font-medium">Finance</th>
                      <th className="text-left p-2 font-medium">Method</th>
                      <th className="text-center p-2 font-medium">Tier</th>
                      <th className="text-left p-2 font-medium">Receipt</th>
                      <th className="text-center p-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map(d => (
                      <tr key={d.id} className="border-b hover:bg-muted/20">
                        <td className="p-2 font-mono">
                          {d.id}
                          {d.isZakat && <Badge variant="secondary" className="ml-1 text-[8px] bg-amber-100 text-amber-700 border-0">Zakat</Badge>}
                        </td>
                        <td className="p-2">{d.donor}</td>
                        <td className="p-2 text-muted-foreground truncate max-w-[120px]">{d.email}</td>
                        <td className="p-2 text-right font-semibold">{d.amount.toLocaleString()}</td>
                        <td className="p-2"><Badge variant="outline" className="text-[8px]">{d.category}</Badge></td>
                        <td className="p-2 max-w-[140px] truncate" title={d.campaign}>{d.campaign}</td>
                        <td className="p-2 text-center">{d.date}</td>
                        <td className="p-2 text-center">
                          <Badge variant={d.gatewayStatus === 'Pass' ? 'secondary' : d.gatewayStatus === 'Pending' ? 'outline' : 'destructive'} className={`text-[9px] ${d.gatewayStatus === 'Pass' ? 'bg-emerald-100 text-emerald-700 border-0' : d.gatewayStatus === 'Pending' ? 'border-amber-300 text-amber-700' : 'bg-red-100 text-red-700 border-0'}`}>{d.gatewayStatus}</Badge>
                        </td>
                        <td className="p-2 text-center">
                          <Badge variant={d.financeStatus === 'Confirmed' ? 'default' : 'outline'} className={`text-[9px] ${d.financeStatus === 'Confirmed' ? 'bg-emerald-600 text-white border-0' : d.financeStatus === 'Pending Finance' ? 'border-amber-300 text-amber-700' : d.financeStatus === 'Failed' ? 'bg-red-100 text-red-700 border-0' : 'bg-gray-200 text-gray-600 border-0'}`}>
                            {d.financeStatus === 'Pending Finance' ? 'Pending' : d.financeStatus}
                          </Badge>
                        </td>
                        <td className="p-2">{d.method}</td>
                        <td className="p-2 text-center"><Badge variant="outline" className="text-[9px] font-mono">{d.tier}</Badge></td>
                        <td className="p-2 font-mono text-[9px]">{d.receipt}</td>
                        <td className="p-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button variant="ghost" size="sm" className="text-[9px] h-6 px-2">View</Button>
                            <Button variant="ghost" size="sm" className="text-[9px] h-6 px-2 text-amber-600" onClick={() => setShowRefund(true)}>Refund</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* §Status note — always renders when there is at least 1 match.
                  The "View more" link only renders when there are hidden items.
                  Per user spec: "view more and the text at bottom to view more
                  and X of X and the text should there be none". */}
              <p className="text-[9px] text-muted-foreground text-center p-2 border-t">
                Showing {visible.length} of {sortedFiltered.length} matching donations.
                {hiddenCount > 0 && (
                  <>
                    {' '}
                    <button
                      onClick={() => setViewAll(true)}
                      className="text-emerald-700 underline font-medium hover:text-emerald-800"
                    >
                      View more
                    </button>{' '}
                    to see {hiddenCount} more.
                  </>
                )}
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {/* GC015 Auto-Receipt Note */}
      <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground">
        <strong>GC015 — Tax-Deductible Receipt:</strong> Sequentially numbered, compliant receipts generated automatically on successful payment. Not a manual finance task. Receipt RCP-2026-XXXXX linked to TXN ID.
      </div>

      {/* Excel Import — DP003 */}
      <Card className="border-dashed border-amber-200">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-semibold">Excel Import / Reconciliation</h4>
              <p className="text-[10px] text-muted-foreground">DP003 — Upload external transaction data for reconciliation against the ledger. The ledger remains the system of record.</p>
            </div>
            <Button variant="outline" size="sm" className="text-[10px]">Upload .xlsx</Button>
          </div>
        </CardContent>
      </Card>

      {/* Refund/Reversal Dialog — GC017 */}
      {showRefund && (
        <Card className="border-amber-200 bg-amber-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">GC017 — Refund / Reversal Workflow</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-[11px]">
              <div><span className="text-muted-foreground">Transaction:</span> TXN-2026-00847</div>
              <div><span className="text-muted-foreground">Amount:</span> RM 50,000</div>
              <div><span className="text-muted-foreground">Donor:</span> Ahmad bin Ismail</div>
              <div><span className="text-muted-foreground">Campaign:</span> Endowed Chair in AI</div>
            </div>
            <div className="border rounded-lg p-3 space-y-2 text-[10px]">
              <h4 className="font-semibold">Reversal Impact Assessment</h4>
              <div className="flex items-center gap-2"><Checkbox checked disabled /><span>Campaign total reduced by RM 50,000 (72% → 70%)</span></div>
              <div className="flex items-center gap-2"><Checkbox checked disabled /><span>Receipt RCP-2026-00847 will be marked VOID</span></div>
              <div className="flex items-center gap-2"><Checkbox checked disabled /><span>Donor will receive automated reversal notification</span></div>
              <div className="flex items-center gap-2"><Checkbox /><span>Request chargeback documentation from payment gateway</span></div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="text-[10px]" onClick={() => setShowRefund(false)}>Cancel</Button>
              <Button className="text-[10px] bg-amber-600 hover:bg-amber-700 text-white">Submit Refund Request</Button>
            </div>
            <p className="text-[9px] text-muted-foreground">GC017: Defines the chargeback and donor-requested reversal path, including effect on campaign totals, voided receipts, and donor communication.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
