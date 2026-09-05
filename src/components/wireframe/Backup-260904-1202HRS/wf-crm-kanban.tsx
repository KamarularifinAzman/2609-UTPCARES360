'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { kanbanData } from '@/lib/wireframe-data';

export function WFCRMKanban() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Leads / Prospect CRM — Kanban Board</h2>
        <Badge variant="secondary" className="text-xs">DP004 · DP009 · C.3</Badge>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" className="text-[10px]">+ Add Prospect</Button>
          <Button variant="outline" size="sm" className="text-[10px]">Import Excel</Button>
          <Button variant="outline" size="sm" className="text-[10px]">Crawl Company URL</Button>
          <span className="text-[9px] text-muted-foreground">DP004 — Crawl restricted to public firmographic data only (Section D). Personnel entered manually from consented engagement.</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[9px] font-mono">DP009 — AI Prospect Screening</Badge>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="grid grid-cols-4 gap-3 min-h-[500px]">
        {Object.entries(kanbanData).map(([stage, prospects]) => (
          <div key={stage} className="flex flex-col">
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-semibold">{stage}</h3>
                <Badge variant="secondary" className="text-[9px]">{prospects.length}</Badge>
              </div>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">+</Button>
            </div>
            <ScrollArea className="flex-1">
              <div className="space-y-2 pb-4">
                {prospects.map(p => (
                  <Card key={p.id} className="border-dashed cursor-pointer hover:border-foreground/30 transition-colors">
                    <CardContent className="p-3 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-[11px] font-semibold">{p.name}</h4>
                          <div className="text-[10px] text-muted-foreground">{p.contact}</div>
                        </div>
                        <Badge variant="outline" className="text-[8px] font-mono bg-emerald-50 border-emerald-300 text-emerald-700">{p.pyramid}</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold">RM {p.value.toLocaleString()}</span>
                        <Badge variant="secondary" className="text-[8px]">C.3 Pyramid</Badge>
                      </div>
                      <p className="text-[9px] text-muted-foreground leading-relaxed">{p.lastAction}</p>
                      {/* DP009 Screening Hint */}
                      <div className="pt-1 border-t">
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 bg-emerald-100 rounded-full flex items-center justify-center text-[7px]">✓</div>
                          <span className="text-[8px] text-emerald-700">DP009: Previously engaged — proposal sent Jun 2025</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </div>
        ))}
      </div>

      {/* Calendar / Team Assignment Hint */}
      <Card className="border-dashed">
        <CardContent className="p-4">
          <h4 className="text-xs font-semibold mb-2">Team Calendar & Assignment</h4>
          <div className="grid grid-cols-7 gap-2">
            {['Mon 1', 'Tue 2', 'Wed 3', 'Thu 4', 'Fri 5', 'Sat 6', 'Sun 7'].map((d, i) => (
              <div key={d} className={`p-2 border rounded text-center text-[9px] ${i === 4 ? 'bg-emerald-50 border-emerald-200' : ''}`}>
                <div className="font-medium">{d}</div>
                {i === 4 && <div className="mt-1 text-emerald-700 font-semibold">Meeting: Shell Malaysia</div>}
                {i === 2 && <div className="mt-1 text-muted-foreground">Proposal due: SDP</div>}
              </div>
            ))}
          </div>
          <p className="text-[9px] text-muted-foreground mt-2">DP004 — Calendar-based team assignment and reminders. Kanban: Prospect → Contacted → Proposal → Committed.</p>
        </CardContent>
      </Card>
    </div>
  );
}