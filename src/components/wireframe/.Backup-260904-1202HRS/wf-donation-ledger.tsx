'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { donations } from '@/lib/wireframe-data';

export function WFDonationLedger() {
  const [showRefund, setShowRefund] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Donation Ledger</h2>
        <Badge variant="secondary" className="text-xs">DP003 · GC005 · GC014 · GC015 · GC017</Badge>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center gap-3 p-3 bg-muted/30 border rounded-lg">
        <Input placeholder="Search TXN ID, donor, email..." className="h-8 w-64 text-[10px]" />
        <Select>
          <SelectTrigger className="h-8 w-36 text-[10px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="pending">Pending Finance</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="refunded">Refunded</SelectItem>
          </SelectContent>
        </Select>
        <Select>
          <SelectTrigger className="h-8 w-36 text-[10px]"><SelectValue placeholder="Campaign" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Campaigns</SelectItem>
            <SelectItem value="c001">Endowed Chair AI</SelectItem>
            <SelectItem value="c002">Student Emergency</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" className="text-[10px] h-8">Export CSV</Button>
        <Button variant="outline" size="sm" className="text-[10px] h-8">Export PDF</Button>
        <div className="ml-auto flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-[9px] text-muted-foreground">DP003 — Ledger is system of record, not spreadsheet</span>
        </div>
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

      {/* Main Ledger Table */}
      <Card className="border-dashed">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-[10px]">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left p-2 font-medium">Transaction ID</th>
                  <th className="text-left p-2 font-medium">Donor</th>
                  <th className="text-left p-2 font-medium">Email</th>
                  <th className="text-right p-2 font-medium">Amount (RM)</th>
                  <th className="text-left p-2 font-medium">Campaign</th>
                  <th className="text-center p-2 font-medium">Date</th>
                  <th className="text-center p-2 font-medium">Gateway Status</th>
                  <th className="text-center p-2 font-medium">Finance Status</th>
                  <th className="text-left p-2 font-medium">Method</th>
                  <th className="text-center p-2 font-medium">Tier</th>
                  <th className="text-left p-2 font-medium">Receipt</th>
                  <th className="text-center p-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {donations.map(d => (
                  <tr key={d.id} className="border-b hover:bg-muted/20">
                    <td className="p-2 font-mono">{d.id}</td>
                    <td className="p-2">{d.donor}</td>
                    <td className="p-2 text-muted-foreground truncate max-w-[120px]">{d.email}</td>
                    <td className="p-2 text-right font-semibold">{d.amount.toLocaleString()}</td>
                    <td className="p-2 max-w-[140px] truncate">{d.campaign}</td>
                    <td className="p-2 text-center">{d.date}</td>
                    <td className="p-2 text-center"><Badge variant="secondary" className="text-[9px]">Pass</Badge></td>
                    <td className="p-2 text-center">
                      <Badge variant={d.status === 'Confirmed' ? 'default' : 'outline'} className="text-[9px]">
                        {d.status === 'Pending Finance' ? 'Pending' : d.status}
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
        </CardContent>
      </Card>

      {/* GC015 Auto-Receipt Note */}
      <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground">
        <strong>GC015 — Tax-Deductible Receipt:</strong> Sequentially numbered, compliant receipts generated automatically on successful payment. Not a manual finance task. Receipt RCP-2026-XXXXX linked to TXN ID.
      </div>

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
