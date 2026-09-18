'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';

/* ============================================================ */
/* LOCAL SEED DATA                                              */
/* §Replaces `import { campaigns, donations } from              */
/* '@/lib/wireframe-data'`. The wireframe-data module is part  */
/* of the host Next.js project; when this file is dropped in,   */
/* you can switch back to the import if you want a single       */
/* source of truth. For the standalone wireframe preview, the   */
/* local arrays below keep the page self-contained.             */
/* ============================================================ */
interface Campaign { id: string; name: string; category: string; goal: number; raised: number; donors: number; endDate: string; status: 'Active' | 'Completed'; }
interface Donation { id: string; donor: string; amount: number; status: 'Confirmed' | 'Pending Finance' | 'Failed' | 'Refunded'; }

const campaigns: Campaign[] = [
  { id: 'C001', name: 'Endowed Chair in AI & Data Science',   category: 'Endowed Chairs',    goal: 2500000, raised: 1800000, donors: 12,  endDate: '31 Jul 2027', status: 'Active' },
  { id: 'C002', name: 'Student Emergency Fund',               category: 'Student Affairs',   goal:  200000, raised:  110000, donors: 156, endDate: '31 Dec 2026', status: 'Active' },
  { id: 'C003', name: 'Green Campus Research Initiative',     category: 'Research',          goal:  500000, raised:  250000, donors: 41,  endDate: '31 Dec 2027', status: 'Active' },
  { id: 'C004', name: 'Library Digital Transformation',        category: 'Library',          goal:  400000, raised:  112000, donors: 38,  endDate: '31 Mar 2028', status: 'Active' },
  { id: 'C005', name: 'Digital Futures Scholarship',          category: 'Scholarships',      goal:  500000, raised:  225000, donors: 412, endDate: '31 Dec 2026', status: 'Active' },
  { id: 'C006', name: '2025 Year-End Scholarship Drive',       category: 'Scholarships',      goal:  400000, raised:  400000, donors: 521, endDate: '31 Dec 2025', status: 'Completed' },
];

const donations: Donation[] = [
  { id: 'TXN-2026-00847', donor: 'Ahmad bin Ismail',  amount:  50000, status: 'Confirmed' },
  { id: 'TXN-2026-00846', donor: 'Siti binti Rahman', amount:   5000, status: 'Confirmed' },
  { id: 'TXN-2026-00845', donor: 'Lim Wei Ming',      amount:   1000, status: 'Confirmed' },
  { id: 'TXN-2026-00844', donor: 'Priya Menon',       amount:  25000, status: 'Pending Finance' },
  { id: 'TXN-2026-00843', donor: 'Tan Boon Kiat',     amount:  10000, status: 'Confirmed' },
];

const apiServices = [
  { name: 'Marketing Website', status: 'Operational', uptime: '99.98%', latency: '142ms', sparkline: [98, 99, 100, 99, 98, 100, 99, 100, 100, 99] },
  { name: 'Admin Dashboard', status: 'Operational', uptime: '99.99%', latency: '96ms', sparkline: [100, 100, 99, 100, 100, 99, 100, 100, 100, 100] },
  { name: 'Donation API', status: 'Operational', uptime: '99.95%', latency: '188ms', sparkline: [99, 98, 99, 100, 97, 98, 99, 100, 99, 100] },
  { name: 'Payment Gateway', status: 'Degraded', uptime: '99.90%', latency: '5,204ms', sparkline: [98, 99, 100, 99, 95, 88, 72, 60, 45, 20] },
  { name: 'Database (PostgreSQL)', status: 'Operational', uptime: '100%', latency: '12ms', sparkline: [100, 100, 100, 100, 100, 100, 100, 100, 100, 100] },
  { name: 'CDN / Static Assets', status: 'Operational', uptime: '99.99%', latency: '23ms', sparkline: [100, 99, 100, 100, 100, 99, 100, 100, 100, 100] },
];

export function WFAdminDashboard() {
  const totalRaised = campaigns.reduce((s, c) => s + c.raised, 0);
  const totalGoal = campaigns.reduce((s, c) => s + c.goal, 0);
  const totalDonors = campaigns.reduce((s, c) => s + c.donors, 0);
  const activeCampaigns = campaigns.filter(c => c.status === 'Active').length;
  const [uptimeOpen, setUptimeOpen] = useState(false);
  const [expandedApi, setExpandedApi] = useState<string | null>(null);
  const [digitOpen, setDigitOpen] = useState(false);
  const [aiChatOpen, setAiChatOpen] = useState(false);

  // §Push uptime status to sessionStorage on mount so other backend pages
  // (e.g. Donation Ledger's "Server Uptime & Payment Correlation" card)
  // can read the same data. Per user spec: "Server Uptime & Payment
  // Correlation this pull the main wf-admin-dashboard.tsx".
  useEffect(() => {
    try {
      const overallUptime = '99.97%';
      const apiLatency = '45ms';
      const lastIncident = '14 days ago';
      const allOperational = apiServices.every(s => s.status === 'Operational');
      const activeAlerts = apiServices.filter(s => s.status !== 'Operational').length;
      sessionStorage.setItem('admin_uptime_status', JSON.stringify({
        services: apiServices,
        overallUptime,
        apiLatency,
        lastIncident,
        allOperational,
        activeAlerts,
        timestamp: new Date().toISOString(),
      }));
    } catch (e) {}
  }, []);
  const [chatMessages, setChatMessages] = useState<
    { role: 'user' | 'assistant'; text: string }[]
  >([
    { role: 'assistant', text: 'Hello! I am the UTP Platform AI assistant. I can help you manage the site, generate reports, process refund requests, and more. How can I help you today?' },
  ]);
  const [chatInput, setChatInput] = useState('');

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    // Simulate AI response
    setTimeout(() => {
      setChatMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: `I understand your request: "${userMsg}". As a wireframe demo, I cannot perform real actions, but in the live system I would execute this task and report back. Would you like me to explain the steps involved?`,
        },
      ]);
    }, 800);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Admin Dashboard</h2>
        <Badge variant="secondary" className="text-xs">GC002 · GC007 · GC012 · DP002 · DP003</Badge>
      </div>

      {/* Platform Status Bar — GC002 OneUptime with dropdown */}
      <div className="relative">
        <div
          className={`flex items-center gap-4 p-3 bg-muted/30 border rounded-lg cursor-pointer hover:bg-muted/40 transition-colors ${uptimeOpen ? 'ring-2 ring-blue-200' : ''}`}
          onClick={() => setUptimeOpen(!uptimeOpen)}
        >
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${apiServices.every(s => s.status === 'Operational') ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span className="text-[10px] font-medium">
              {apiServices.every(s => s.status === 'Operational') ? 'All Systems Operational' : 'Some Systems Degraded'}
            </span>
          </div>
          <span className="text-[9px] text-muted-foreground">GC002 — OneUptime-opensource</span>
          <div className="ml-auto flex gap-3 text-[9px] text-muted-foreground">
            <span>Uptime: 99.97%</span>
            <span>API Latency: 45ms</span>
            <span>Last incident: 14 days ago</span>
            <svg className={`w-4 h-4 transition-transform ${uptimeOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
          </div>
        </div>

        {/* OneUptime Dropdown — Waterfall API Details */}
        {uptimeOpen && (
          <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-lg shadow-xl z-40 max-h-[70vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-bold">Monitoring — OneUptime</h3>
                <Badge variant="outline" className="text-[9px]">Last 30 min</Badge>
                <span className="text-[9px] text-muted-foreground">12 probes · global</span>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="text-[10px] h-7" onClick={() => setDigitOpen(true)}>
                  Contact DigIT
                </Button>
                <Button variant="outline" size="sm" className="text-[10px] h-7">
                  Manage
                </Button>
              </div>
            </div>

            {/* KPI Bar */}
            <div className="grid grid-cols-3 gap-3 p-4 border-b bg-muted/20">
              <div className="text-center">
                <div className="text-lg font-bold text-emerald-600">99.98%</div>
                <div className="text-[9px] text-muted-foreground">Overall Uptime (30d)</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold">184ms</div>
                <div className="text-[9px] text-muted-foreground">Avg Response</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-red-600">1</div>
                <div className="text-[9px] text-muted-foreground">Active Alerts</div>
              </div>
            </div>

            {/* Service List with Waterfall */}
            <div className="divide-y">
              {apiServices.map(svc => (
                <div key={svc.name}>
                  <div
                    className="flex items-center gap-4 px-4 py-3 hover:bg-muted/20 cursor-pointer"
                    onClick={() => setExpandedApi(expandedApi === svc.name ? null : svc.name)}
                  >
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${svc.status === 'Operational' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-medium truncate">{svc.name}</div>
                      <div className="text-[9px] text-muted-foreground">{svc.uptime} · {svc.latency}</div>
                    </div>
                    {/* Sparkline */}
                    <div className="flex items-end gap-px h-4 w-20">
                      {svc.sparkline.map((v, i) => (
                        <div
                          key={i}
                          className={`flex-1 rounded-sm ${v >= 95 ? 'bg-emerald-400' : v >= 80 ? 'bg-amber-400' : 'bg-red-400'}`}
                          style={{ height: `${v}%` }}
                        />
                      ))}
                    </div>
                    <Badge variant={svc.status === 'Operational' ? 'secondary' : 'outline'} className={`text-[8px] ${svc.status === 'Degraded' ? 'border-amber-300 text-amber-700' : ''}`}>
                      {svc.status}
                    </Badge>
                    <svg className={`w-4 h-4 text-muted-foreground transition-transform flex-shrink-0 ${expandedApi === svc.name ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                  </div>

                  {/* Expanded Waterfall Detail */}
                  {expandedApi === svc.name && (
                    <div className="px-4 pb-4 border-t bg-muted/10">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                        <div>
                          <div className="text-[9px] text-muted-foreground">Uptime (30d)</div>
                          <div className="text-sm font-bold">{svc.uptime}</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-muted-foreground">Current Latency</div>
                          <div className={`text-sm font-bold ${svc.status === 'Degraded' ? 'text-red-600' : ''}`}>{svc.latency}</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-muted-foreground">p50 Latency</div>
                          <div className="text-sm font-semibold">{svc.status === 'Degraded' ? '2,847ms' : Math.round(parseInt(svc.latency) * 0.7) + 'ms'}</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-muted-foreground">p95 Latency</div>
                          <div className={`text-sm font-semibold ${svc.status === 'Degraded' ? 'text-red-600' : ''}`}>{svc.status === 'Degraded' ? '4,891ms' : Math.round(parseInt(svc.latency) * 1.3) + 'ms'}</div>
                        </div>
                      </div>
                      {/* Response Time Chart Placeholder */}
                      <div className="mt-3 border rounded-lg p-3 bg-white">
                        <div className="text-[9px] font-medium mb-2">Response Time — Last 30 minutes</div>
                        <div className="flex items-end gap-px h-16 w-full">
                          {svc.sparkline.concat(svc.sparkline).map((v, i) => (
                            <div
                              key={i}
                              className={`flex-1 rounded-sm min-w-0 ${v >= 95 ? 'bg-emerald-300' : v >= 80 ? 'bg-amber-300' : 'bg-red-400'}`}
                              style={{ height: `${Math.max(v / 5, 5)}%` }}
                            />
                          ))}
                        </div>
                        <div className="flex justify-between mt-1 text-[8px] text-muted-foreground">
                          <span>30 min ago</span>
                          <span>Now</span>
                        </div>
                      </div>
                      {svc.status === 'Degraded' && (
                        <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-lg text-[9px] text-red-800">
                          <strong>Alert:</strong> HTTP timeout &gt;5s detected from 4 of 12 global probes (Frankfurt, Virginia, Singapore, São Paulo). Incident auto-created. <span className="text-blue-600 underline cursor-pointer">View incident timeline</span>
                        </div>
                      )}
                      <div className="mt-2 flex gap-2">
                        <Button variant="outline" size="sm" className="text-[9px] h-7">View Logs</Button>
                        <Button variant="outline" size="sm" className="text-[9px] h-7">Run Diagnostics</Button>
                        <Button variant="outline" size="sm" className="text-[9px] h-7" onClick={() => setDigitOpen(true)}>Report to DigIT</Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Footer — Dot matrix status overview */}
            <div className="p-4 border-t bg-muted/10">
              <div className="text-[9px] font-medium mb-2">90-Day Status Overview</div>
              <div className="flex gap-1 flex-wrap">
                {Array.from({ length: 90 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-3 h-3 rounded-sm ${i === 72 ? 'bg-amber-400' : i === 73 ? 'bg-red-400' : 'bg-emerald-400'}`}
                    title={`Day ${i + 1}`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-4 mt-2 text-[8px] text-muted-foreground">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-emerald-400" /> Operational</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-amber-400" /> Degraded</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-red-400" /> Down</span>
              </div>
            </div>
          </div>
        )}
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
        {/* Campaign Performance Table */}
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

        {/* Recent Transactions */}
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

          {/* Source Attribution */}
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

      {/* ============================================================ */}
      {/* DigIT Contact Modal — In-app platform to contact DigIT        */}
      {/* ============================================================ */}
      {digitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setDigitOpen(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Contact DigIT</h3>
                <p className="text-[9px] text-muted-foreground">Internal IT Service Desk — they will receive your request via email</p>
              </div>
              <button onClick={() => setDigitOpen(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">✕</button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-medium">Subject *</label>
                <Input className="h-8 mt-1 text-[11px]" placeholder="e.g. Payment Gateway latency issue" />
              </div>
              <div>
                <label className="text-[10px] font-medium">Related Service</label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {['Payment Gateway', 'Donation API', 'Admin Dashboard', 'Website', 'Database', 'CDN', 'Other'].map(s => (
                    <Badge key={s} variant="outline" className="text-[9px] cursor-pointer hover:bg-muted/50">{s}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[10px] font-medium">Priority</label>
                <div className="flex gap-2 mt-1">
                  <Badge variant="outline" className="text-[9px] cursor-pointer">Low</Badge>
                  <Badge className="bg-amber-100 text-amber-800 text-[9px] cursor-pointer hover:bg-amber-200">Medium</Badge>
                  <Badge className="bg-red-100 text-red-800 text-[9px] cursor-pointer hover:bg-red-200">High</Badge>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-medium">Description *</label>
                <Textarea className="mt-1 text-[11px] min-h-[100px]" placeholder="Describe the issue or request in detail..." />
              </div>
              <div>
                <label className="text-[10px] font-medium">Attachment (optional)</label>
                <div className="border-2 border-dashed rounded-lg p-6 text-center mt-1 cursor-pointer hover:bg-muted/30">
                  <p className="text-[10px] text-muted-foreground">Click or drag to upload screenshots, logs, etc.</p>
                </div>
              </div>
            </div>
            <div className="p-5 pt-0 flex gap-2">
              <Button variant="outline" className="flex-1 text-[10px]" onClick={() => setDigitOpen(false)}>Cancel</Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-[10px]" onClick={() => setDigitOpen(false)}>Submit to DigIT</Button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* AI Chat Assistant — Floating button + chat window              */}
      {/* ============================================================ */}
      {aiChatOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-96 h-[500px] bg-white border rounded-xl shadow-2xl flex flex-col overflow-hidden">
          {/* Chat Header */}
          <div className="p-4 border-b bg-emerald-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-sm">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a10 10 0 0 1 10 10c0 5.52-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2z" /><circle cx="12" cy="12" r="3" /></svg>
              </div>
              <div>
                <div className="text-xs font-bold">UTP Platform AI</div>
                <div className="text-[9px] text-emerald-100">Connected · Ready to help</div>
              </div>
            </div>
            <button onClick={() => setAiChatOpen(false)} className="text-white/80 hover:text-white text-sm">✕</button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {chatMessages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-lg px-3 py-2 text-[11px] leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-muted border'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          {/* Chat Input */}
          <div className="p-3 border-t">
            <div className="flex gap-2">
              <Input
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendChat()}
                placeholder="Ask me anything about the platform..."
                className="text-[11px] h-9"
              />
              <Button onClick={handleSendChat} className="bg-emerald-600 hover:bg-emerald-700 text-white h-9 px-3">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2L11 13" /><path d="M22 2L15 22L11 13L2 9L22 2Z" /></svg>
              </Button>
            </div>
            <div className="flex gap-2 mt-2">
              {['Generate report', 'Process refund', 'Check NPS', 'View logs'].map(q => (
                <button
                  key={q}
                  onClick={() => { setChatInput(q); }}
                  className="text-[8px] px-2 py-1 border rounded-full text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                >{q}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Chat Floating Button */}
      {!aiChatOpen && (
        <button
          onClick={() => setAiChatOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105"
          title="AI Assistant"
        >
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a10 10 0 0 1 10 10c0 5.52-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2z" /><circle cx="12" cy="12" r="3" /></svg>
        </button>
      )}
    </div>
  );
}