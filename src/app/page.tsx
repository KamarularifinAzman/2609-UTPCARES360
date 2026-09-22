'use client';

import { useState, createContext, useContext, useCallback, useEffect } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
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
  Moon, // zakat icon
  Gift // yutp / foundation icon
  // Headset removed — Executive Dashboard removed per user spec.
} from 'lucide-react';

import { WFHomepage } from '@/components/wireframe/wf-homepage';
import { WFContribution } from '@/components/wireframe/wf-contribution';
import { WFCampaignDetail } from '@/components/wireframe/wf-campaign-detail';
import { WFAlumniPortal } from '@/components/wireframe/wf-alumni-portal';
import { WFTazu } from '@/components/wireframe/wf-tazu';
import { WFYutp } from '@/components/wireframe/wf-yutp';
import { WFDonationLedger } from '@/components/wireframe/wf-donation-ledger';
import { WFCRMKanban } from '@/components/wireframe/wf-crm-kanban';
import { WFCRMTools } from '@/components/wireframe/wf-crm-tools';
import { WFReports } from '@/components/wireframe/wf-reports';
import { WFCompliance } from '@/components/wireframe/wf-compliance';
import { WFContributionBackend } from '@/components/wireframe/wf-contribution-backend';
// WFStaffDashboard removed — Executive Dashboard removed per user spec.
import { WFAccountManagement } from '@/components/wireframe/wf-account-management';

// Shared navigation context so child components can navigate between screens
interface NavContextType {
  activeScreen: string;
  navigateTo: (id: string) => void;
  isBackend: boolean;
}
export const NavContext = createContext<NavContextType>({ activeScreen: 'homepage', navigateTo: () => {}, isBackend: false });
export const useNav = () => useContext(NavContext);

interface Screen {
  id: string;
  label: string;
  group: 'frontend' | 'backend' | 'tbc';
  icon: React.ElementType;
  component: React.ComponentType;
  refTags: string;
}

const screens: Screen[] = [
  { id: 'homepage', label: 'Donor Landing Page', group: 'frontend', icon: Globe, component: WFHomepage, refTags: 'GC004 · Appendix A · DP006' },
  { id: 'contribution', label: 'Contribution Journey (4-Step)', group: 'frontend', icon: Heart, component: WFContribution, refTags: 'GC004 · GC005 · GC006 · GC008 · GC014 · GC015 · GC016' },
  { id: 'tazu', label: 'TAZU Zakat Portal', group: 'frontend', icon: Moon, component: WFTazu, refTags: 'Zakat · TAZU · Section D' },
  { id: 'yutp', label: 'Yayasan UTP (YUTP) Portal', group: 'frontend', icon: Gift, component: WFYutp, refTags: 'YUTP · Foundation · Scholarships · Research' },
  { id: 'campaign', label: 'Campaign Detail Page', group: 'frontend', icon: Target, component: WFCampaignDetail, refTags: 'GC009 · GC012 · DP002' },
  // §Alumni Portal moved to "To be Confirmed" section per user spec.
  // §Admin Dashboard screen removed per spec — its content (KPI tiles,
  // Campaign Performance Management table, Channel Attribution) is now
  // merged into the Fund-Raising Ledger above the tabs.
  // §Executive Dashboard removed per user spec.
  { id: 'ledger', label: 'Fund-Raising Ledger', group: 'backend', icon: Table2, component: WFDonationLedger, refTags: 'DP003 · GC005 · GC012 · GC014 · GC015 · GC017' },
  { id: 'contribution-backend', label: 'Contribution Management', group: 'backend', icon: Heart, component: WFContributionBackend, refTags: 'GC014 · GC015 · DP005 · Campaigns · Focal · Changemakers' },
  { id: 'compliance', label: 'Compliance & Data Governance', group: 'backend', icon: Shield, component: WFCompliance, refTags: 'Section D · CS001 · DP013 · DP014' },
  { id: 'reports', label: 'Reports & Analytics', group: 'backend', icon: BarChart3, component: WFReports, refTags: 'C.1 NPS · C.2 Freq · C.3 Pyramid' },
  { id: 'account-management', label: 'Account Management', group: 'backend', icon: Shield, component: WFAccountManagement, refTags: 'Admin · Manager · Executive · Access Control' },
  // §"To be Confirmed" section — CRM tools + Alumni Portal moved here
  // per user spec. These are pending final placement decisions.
  { id: 'crm-tools', label: 'CRM Tools (Clause/Memo/News)', group: 'tbc', icon: Wrench, component: WFCRMTools, refTags: 'DP005 · DP006 · DP007 · DP010 · App B' },
  { id: 'kanban', label: 'Prospect CRM (Kanban)', group: 'tbc', icon: Kanban, component: WFCRMKanban, refTags: 'DP004 · DP009 · C.3' },
  { id: 'alumni', label: 'Alumni Portal', group: 'tbc', icon: Users, component: WFAlumniPortal, refTags: 'BR011-1 to BR011-11' },
];

// Shared AI Chat — available on every screen
function AIChatAssistant({ isBackend }: { isBackend: boolean }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<
    { role: 'user' | 'assistant'; text: string }[]
  >([
    { role: 'assistant', text: isBackend
      ? 'Hello! I am the UTP Platform AI assistant. I can help you manage the site, generate reports, process refund requests, and more. How can I help you today?'
      : 'Hello! I am the UTP donation assistant. I can help you find the right campaign, answer questions about giving options, or guide you through the contribution process. How can I help?'
    },
  ]);
  const [input, setInput] = useState('');

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setTimeout(() => {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: `I understand your request: "${userMsg}". As a wireframe demo, I cannot perform real actions, but in the live system I would execute this task and report back. Would you like me to explain the steps involved?`,
        },
      ]);
    }, 800);
  }, [input]);

  // Frontend: slightly opaque to indicate later phase
  const containerOpacity = isBackend ? '' : 'opacity-70';
  const phaseBadge = !isBackend;

  return (
    <>
      {open && (
        <div className={`fixed bottom-6 right-6 z-50 w-96 h-[500px] bg-white border rounded-xl shadow-2xl flex flex-col overflow-hidden ${containerOpacity}`}>
          {/* Header */}
          <div className="p-4 border-b bg-emerald-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-sm font-bold">AI</div>
              <div>
                <div className="text-xs font-bold">UTP Platform {isBackend ? 'Admin' : 'Donor'} AI</div>
                <div className="text-[9px] text-emerald-100">Connected · Ready to help</div>
              </div>
              {phaseBadge && (
                <Badge className="bg-white/20 text-white text-[7px] ml-1 border-0">Phase 2</Badge>
              )}
            </div>
            <button onClick={() => setOpen(false)} className="text-white/80 hover:text-white text-sm">{'\u2715'}</button>
          </div>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-lg px-3 py-2 text-[11px] leading-relaxed ${
                  msg.role === 'user' ? 'bg-emerald-600 text-white' : 'bg-muted border'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}
          </div>
          {/* Input */}
          <div className="p-3 border-t">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder={isBackend ? 'Ask me anything about the platform...' : 'Ask about campaigns, giving options...'}
                className="text-[11px] h-9"
              />
              <Button onClick={handleSend} className="bg-emerald-600 hover:bg-emerald-700 text-white h-9 px-3">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2L11 13" /><path d="M22 2L15 22L11 13L2 9L22 2Z" /></svg>
              </Button>
            </div>
            <div className="flex gap-2 mt-2">
              {(isBackend
                ? ['Generate report', 'Process refund', 'Check NPS', 'View logs']
                : ['Find a campaign', 'Zakat info', 'Donation receipt', 'Alumni benefits']
              ).map(q => (
                <button key={q} onClick={() => setInput(q)} className="text-[8px] px-2 py-1 border rounded-full text-muted-foreground hover:bg-muted/50 hover:text-foreground">{q}</button>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* FAB */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className={`fixed bottom-6 right-6 z-50 w-14 h-14 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105 ${containerOpacity}`}
          title={`AI Assistant${!isBackend ? ' (Phase 2)' : ''}`}
        >
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="3" /></svg>
        </button>
      )}
    </>
  );
}

export default function Home() {
  const [activeScreen, setActiveScreen] = useState('homepage');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const current = screens.find(s => s.id === activeScreen)!;
  const frontendScreens = screens.filter(s => s.group === 'frontend');
  const backendScreens = screens.filter(s => s.group === 'backend');
  /* §"To be Confirmed" section — CRM tools + Alumni Portal moved here
     per user spec. Sits below the backend section, after a divider
     line. */
  const tbcScreens = screens.filter(s => s.group === 'tbc');
  const isBackend = current.group === 'backend';

  const ScreenComponent = current.component;

  const navigateTo = useCallback((id: string) => {
    setActiveScreen(id);
    setSidebarOpen(false);
  }, []);

  // Scroll-to-top visibility — appears when user scrolls near the bottom
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = document.querySelector('main')?.scrollTop ?? window.scrollY;
      const scrollHeight = document.querySelector('main')?.scrollHeight ?? document.body.scrollHeight;
      const clientHeight = document.querySelector('main')?.clientHeight ?? window.innerHeight;
      // Show button when scrolled past 60% of the page
      setShowScrollTop(scrollTop > (scrollHeight - clientHeight) * 0.4 && scrollTop > 200);
    };

    const mainEl = document.querySelector('main');
    if (mainEl) {
      mainEl.addEventListener('scroll', handleScroll);
    } else {
      window.addEventListener('scroll', handleScroll);
    }
    return () => {
      if (mainEl) mainEl.removeEventListener('scroll', handleScroll);
      else window.removeEventListener('scroll', handleScroll);
    };
  }, [activeScreen]);

  const scrollToTop = () => {
    const mainEl = document.querySelector('main');
    if (mainEl) {
      mainEl.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <NavContext.Provider value={{ activeScreen, navigateTo, isBackend }}>
    <div className="min-h-screen flex bg-background">
      {/* Sidebar — Desktop */}
      <aside className="hidden lg:flex flex-col w-72 border-r bg-card flex-shrink-0">
        <div className="p-4 border-b">
          {/* UTP logo — inline SVG placeholder (no external image load → avoids
              `webkit-masked-url` console error in sandboxed browsers) */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-md flex items-center justify-center flex-shrink-0">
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

            {/* §"To be Confirmed" section — sits below the Back-End section,
                after a divider line. CRM tools + Alumni Portal moved here
                per user spec ("place on line under the compliance & data
                Governance in navigate Screens put it as To be Confirmed.
                move the CRM tools Alumni Portal here."). */}
            <Separator className="my-2" />
            <div className="px-2 py-1.5 flex items-center gap-1.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">To be Confirmed</span>
              <Badge variant="outline" className="text-[8px] border-amber-300 text-amber-700 bg-amber-50">TBC</Badge>
            </div>
            {tbcScreens.map(s => (
              <button
                key={s.id}
                onClick={() => setActiveScreen(s.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-left transition-colors ${activeScreen === s.id ? 'bg-amber-50 text-amber-700' : 'hover:bg-muted/50 text-muted-foreground'}`}
              >
                <s.icon className="w-4 h-4 flex-shrink-0 opacity-70" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-medium truncate">{s.label}</div>
                </div>
                <ChevronRight className={`w-3 h-3 flex-shrink-0 ${activeScreen === s.id ? 'text-amber-600' : 'text-muted-foreground/70'}`} />
              </button>
            ))}
          </div>
        </ScrollArea>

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
                {/* §"To be Confirmed" section — mobile sidebar */}
                <Separator className="my-2" />
                <div className="px-2 py-1.5 flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">To be Confirmed</span>
                  <Badge variant="outline" className="text-[8px] border-amber-300 text-amber-700 bg-amber-50">TBC</Badge>
                </div>
                {tbcScreens.map(s => (
                  <button
                    key={s.id}
                    onClick={() => { setActiveScreen(s.id); setSidebarOpen(false); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-left transition-colors ${activeScreen === s.id ? 'bg-amber-50 text-amber-700' : 'hover:bg-muted/50 text-muted-foreground'}`}
                  >
                    <s.icon className="w-4 h-4 flex-shrink-0 opacity-70" />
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
        {/* Header — Reverted: standard UTP logo on left, hamburger on right (per screenshot) */}
        <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur-sm">
          <div className="flex items-center justify-between px-4 py-3">
            {/* LEFT: UTP site logo + screen title — inline SVG placeholder (no
                external image load → avoids `webkit-masked-url` console error) */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-16 h-7 bg-muted rounded flex items-center justify-center text-[9px] text-muted-foreground font-medium">UTP Logo</div>
              </div>
              <Separator orientation="vertical" className="h-6 hidden md:block" />
              <div className="hidden md:flex items-center gap-2">
                <Badge variant={isBackend ? 'outline' : 'default'} className={`text-[9px] ${isBackend ? 'bg-amber-50 border-amber-300 text-amber-700' : 'bg-emerald-600'}`}>
                  {isBackend ? 'BACK-END' : 'FRONT-END'}
                </Badge>
                <h1 className="text-sm font-semibold">{current.label}</h1>
                <Badge variant="secondary" className="text-[8px] hidden sm:inline-flex">{current.refTags}</Badge>
              </div>
            </div>

            {/* RIGHT: Prev / Next navigation + hamburger (reverted to right side per screenshot) */}
            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-1 text-[9px] text-muted-foreground mr-2">
                <span>Screen {screens.indexOf(current) + 1} of {screens.length}</span>
              </div>
              {screens.indexOf(current) > 0 && (
                <Button variant="outline" size="sm" className="text-[10px] h-7" onClick={() => setActiveScreen(screens[screens.indexOf(current) - 1].id)}>{'\u2190'} Prev</Button>
              )}
              {screens.indexOf(current) < screens.length - 1 && (
                <Button variant="outline" size="sm" className="text-[10px] h-7" onClick={() => setActiveScreen(screens[screens.indexOf(current) + 1].id)}>Next {'\u2192'}</Button>
              )}
              {/* Reverted hamburger menu — right side, toggles sidebar overlay on all viewports */}
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
                title="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </header>

        <div className="flex-1 p-4 md:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">
            <ScreenComponent key={activeScreen} />
          </div>
        </div>
      </main>

      {/* Scroll-to-top button — appears when user scrolls near the bottom */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-24 right-6 z-50 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105"
          aria-label="Scroll to top"
          title="Scroll to top"
        >
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="19" x2="12" y2="5" />
            <polyline points="5 12 12 5 19 12" />
          </svg>
        </button>
      )}

      {/* AI Chat — available on ALL screens */}
      <AIChatAssistant isBackend={isBackend} />
    </div>
    </NavContext.Provider>
  );
}
