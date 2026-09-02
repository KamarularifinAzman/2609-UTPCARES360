'use client';

import { useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Globe,
  Heart,
  Target,
  Users,
  Table2,
  Kanban,
  Wrench,
  BarChart3,
  Shield,
  Menu,
  X,
  ChevronRight,
  FileText,
} from 'lucide-react';

import { WFHomepage } from '@/components/wireframe/wf-homepage';
import { WFContribution } from '@/components/wireframe/wf-contribution';
import { WFCampaignDetail } from '@/components/wireframe/wf-campaign-detail';
import { WFAlumniPortal } from '@/components/wireframe/wf-alumni-portal';
import { WFAdminDashboard } from '@/components/wireframe/wf-admin-dashboard';
import { WFDonationLedger } from '@/components/wireframe/wf-donation-ledger';
import { WFCRMKanban } from '@/components/wireframe/wf-crm-kanban';
import { WFCRMTools } from '@/components/wireframe/wf-crm-tools';
import { WFReports } from '@/components/wireframe/wf-reports';
import { WFCompliance } from '@/components/wireframe/wf-compliance';

interface Screen {
  id: string;
  label: string;
  group: 'frontend' | 'backend';
  icon: React.ElementType;
  component: React.ComponentType;
  refTags: string;
}

const screens: Screen[] = [
  // Front-end
  { id: 'homepage', label: 'Donor Landing Page', group: 'frontend', icon: Globe, component: WFHomepage, refTags: 'GC004 · Appendix A · DP006' },
  { id: 'contribution', label: 'Contribution Journey (4-Step)', group: 'frontend', icon: Heart, component: WFContribution, refTags: 'GC004 · GC005 · GC006 · GC008 · GC014 · GC015 · GC016' },
  { id: 'campaign', label: 'Campaign Detail Page', group: 'frontend', icon: Target, component: WFCampaignDetail, refTags: 'GC009 · GC012 · DP002' },
  { id: 'alumni', label: 'Alumni Portal', group: 'frontend', icon: Users, component: WFAlumniPortal, refTags: 'BR011-1 to BR011-11' },
  // Back-end
  { id: 'dashboard', label: 'Admin Dashboard', group: 'backend', icon: LayoutDashboard, component: WFAdminDashboard, refTags: 'GC002 · GC007 · GC012 · DP002 · DP003' },
  { id: 'ledger', label: 'Donation Ledger', group: 'backend', icon: Table2, component: WFDonationLedger, refTags: 'DP003 · GC005 · GC014 · GC015 · GC017' },
  { id: 'kanban', label: 'Prospect CRM (Kanban)', group: 'backend', icon: Kanban, component: WFCRMKanban, refTags: 'DP004 · DP009 · C.3' },
  { id: 'crm-tools', label: 'CRM Tools (Clause/Memo/News)', group: 'backend', icon: Wrench, component: WFCRMTools, refTags: 'DP005 · DP006 · DP007 · DP010 · App B' },
  { id: 'reports', label: 'Reports & Analytics', group: 'backend', icon: BarChart3, component: WFReports, refTags: 'C.1 NPS · C.2 Freq · C.3 Pyramid' },
  { id: 'compliance', label: 'Compliance & Data Governance', group: 'backend', icon: Shield, component: WFCompliance, refTags: 'Section D · CS001 · DP013 · DP014' },
];

export default function Home() {
  const [activeScreen, setActiveScreen] = useState('homepage');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const current = screens.find(s => s.id === activeScreen)!;
  const frontendScreens = screens.filter(s => s.group === 'frontend');
  const backendScreens = screens.filter(s => s.group === 'backend');

  const ScreenComponent = current.component;

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar — Desktop */}
      <aside className="hidden lg:flex flex-col w-72 border-r bg-card flex-shrink-0">
        <div className="p-4 border-b">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-md flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold">UTP Platform</div>
              <div className="text-[9px] text-muted-foreground">Interactive Wireframe Draft</div>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-1">
            {/* Front-end Group */}
            <div className="px-2 py-1.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Front-End (Public)</span>
            </div>
            {frontendScreens.map(s => (
              <button
                key={s.id}
                onClick={() => setActiveScreen(s.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-left transition-colors ${activeScreen === s.id ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-muted/50 text-foreground'}`}
              >
                <s.icon className="w-4 h-4 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-medium truncate">{s.label}</div>
                </div>
                <ChevronRight className={`w-3 h-3 flex-shrink-0 ${activeScreen === s.id ? 'text-emerald-600' : 'text-muted-foreground'}`} />
              </button>
            ))}

            <Separator className="my-2" />

            {/* Back-end Group */}
            <div className="px-2 py-1.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Back-End (Admin)</span>
            </div>
            {backendScreens.map(s => (
              <button
                key={s.id}
                onClick={() => setActiveScreen(s.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-left transition-colors ${activeScreen === s.id ? 'bg-amber-50 text-amber-700' : 'hover:bg-muted/50 text-foreground'}`}
              >
                <s.icon className="w-4 h-4 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-medium truncate">{s.label}</div>
                </div>
                <ChevronRight className={`w-3 h-3 flex-shrink-0 ${activeScreen === s.id ? 'text-amber-600' : 'text-muted-foreground'}`} />
              </button>
            ))}
          </div>
        </ScrollArea>

        {/* Sidebar Footer */}
        <div className="p-3 border-t">
          <div className="text-[8px] text-muted-foreground leading-relaxed">
            <p>UTP Contribution Platform & Alumni Portal — Wireframe Draft</p>
            <p className="mt-0.5">Attachment I + Contribution Addendum (18 BRs + 17 Phase 2 DPs)</p>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-card border-r z-50 flex flex-col">
            <div className="p-4 border-b flex items-center justify-between">
              <div className="text-sm font-bold">Navigate Screens</div>
              <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(false)} className="h-6 w-6 p-0">
                <X className="w-4 h-4" />
              </Button>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-3 space-y-1">
                <div className="px-2 py-1.5">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Front-End (Public)</span>
                </div>
                {frontendScreens.map(s => (
                  <button
                    key={s.id}
                    onClick={() => { setActiveScreen(s.id); setSidebarOpen(false); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-left transition-colors ${activeScreen === s.id ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-muted/50'}`}
                  >
                    <s.icon className="w-4 h-4 flex-shrink-0" />
                    <span className="text-[11px] font-medium">{s.label}</span>
                  </button>
                ))}
                <Separator className="my-2" />
                <div className="px-2 py-1.5">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Back-End (Admin)</span>
                </div>
                {backendScreens.map(s => (
                  <button
                    key={s.id}
                    onClick={() => { setActiveScreen(s.id); setSidebarOpen(false); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-left transition-colors ${activeScreen === s.id ? 'bg-amber-50 text-amber-700' : 'hover:bg-muted/50'}`}
                  >
                    <s.icon className="w-4 h-4 flex-shrink-0" />
                    <span className="text-[11px] font-medium">{s.label}</span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur-sm">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" className="lg:hidden h-8 w-8 p-0" onClick={() => setSidebarOpen(true)}>
                <Menu className="w-4 h-4" />
              </Button>
              <div className="flex items-center gap-2">
                <Badge variant={current.group === 'frontend' ? 'default' : 'outline'} className={`text-[9px] ${current.group === 'frontend' ? 'bg-emerald-600' : 'bg-amber-50 border-amber-300 text-amber-700'}`}>
                  {current.group === 'frontend' ? 'FRONT-END' : 'BACK-END'}
                </Badge>
                <h1 className="text-sm font-semibold">{current.label}</h1>
                <Badge variant="secondary" className="text-[8px] hidden sm:inline-flex">{current.refTags}</Badge>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-1 text-[9px] text-muted-foreground">
                <span>Screen {screens.indexOf(current) + 1} of {screens.length}</span>
              </div>
              {screens.indexOf(current) > 0 && (
                <Button variant="outline" size="sm" className="text-[10px] h-7" onClick={() => setActiveScreen(screens[screens.indexOf(current) - 1].id)}>← Prev</Button>
              )}
              {screens.indexOf(current) < screens.length - 1 && (
                <Button variant="outline" size="sm" className="text-[10px] h-7" onClick={() => setActiveScreen(screens[screens.indexOf(current) + 1].id)}>Next →</Button>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 p-4 md:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">
            <ScreenComponent key={activeScreen} />
          </div>
        </div>
      </main>
    </div>
  );
}
