'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { campaigns } from '@/lib/wireframe-data';
import { useNav } from '@/app/page';
// §D — Reuse the shared module's footer modals (UTP company info, Disclaimer,
// Whistleblowing) so the homepage's inline footer matches the shared module.
import { FooterInfoModal, DisclaimerModal, WhistleblowingModal } from '@/components/wireframe/wf-shared';

const sdgActivities = [
  { id: 1, title: 'STEM Workshop for Underprivileged Youth', sdg: 'SDG 4: Quality Education', date: '2026-08-15', spots: 20, enrolled: 14, location: 'UTP Campus' },
  { id: 2, title: 'Sustainable Energy Awareness Camp', sdg: 'SDG 7: Clean Energy', date: '2026-09-20', spots: 12, enrolled: 8, location: 'UTP Campus' },
  { id: 3, title: 'Cultural Diversity Festival', sdg: 'SDG 10: Reduced Inequalities', date: '2026-10-05', spots: 30, enrolled: 22, location: 'UTP Grand Hall' },
  { id: 4, title: 'Water Conservation Hackathon', sdg: 'SDG 6: Clean Water', date: '2026-10-10', spots: 15, enrolled: 5, location: 'UTP Lab C' },
  { id: 5, title: 'Alumni Homecoming Gala', sdg: 'SDG 17: Partnerships', date: '2026-11-12', spots: 200, enrolled: 145, location: 'UTP Grand Hall' },
  { id: 6, title: 'Coding for All Bootcamp', sdg: 'SDG 4: Quality Education', date: '2026-11-25', spots: 25, enrolled: 12, location: 'UTP Lab A' },
  { id: 7, title: 'Renewable Energy Symposium', sdg: 'SDG 7: Clean Energy', date: '2026-08-22', spots: 80, enrolled: 54, location: 'UTP Auditorium' },
  { id: 8, title: 'Community Health Drive', sdg: 'SDG 3: Good Health', date: '2026-09-08', spots: 40, enrolled: 28, location: 'UTP Concourse' },
];

const languages = [
  { code: 'en', label: 'English' },
  { code: 'bm', label: 'Bahasa Melayu' },
  { code: 'ar', label: '\u0627\u0644\u0639\u0631\u0628\u064a\u0629' },
  { code: 'zh', label: '\u4e2d\u6587 (\u9a6c\u6765\u897f\u4e9a)' },
  { code: 'ta', label: '\u0ba4\u0bae\u0bbf\u0bb4\u0bcd' },
];

// Privacy Policy Statement (used in the Privacy Summary modal).
// The "Last Updated" date is intentionally a placeholder for backend configuration
// (do not hard-code 2 January 2025 — backend-managed).
const PRIVACY_POLICY_LAST_UPDATED = '[Configurable Date — managed via backend]';

// Cookie / Technology detail table data (per category). Realistic dummy data for wireframe.
// Each entry has: name, domain, description, expiration, service (link to cookieServices entry).
type CookieRow = {
  name: string;
  domain: string;
  description: string;
  expiration: string;
  // Optional link to a service in cookieServices. When present, an (i) icon is shown
  // next to the cookie row — clicking it opens the full service detail view
  // (Description, Processing Company, DPO, Data Purposes, Technologies, Data Collected,
  // Legal Basis, Location, Retention, Recipients, Privacy Policy + Cookie Policy links).
  service?: string;
};

type CookieCategoryDetail = {
  key: string;
  label: string;
  alwaysActive: boolean;
  description: string;
  cookies: CookieRow[];
};

const cookieCategoryDetails: CookieCategoryDetail[] = [
  {
    key: 'Essential',
    label: 'Strictly Necessary / Essential Technologies',
    alwaysActive: true,
    description:
      'Required to support core website functionality, security, accessibility, session management and the storage of user privacy preferences. Always active — these cannot be disabled.',
    cookies: [
      { name: 'uc_session', domain: 'utpcares360.com', description: 'Stores the Usercentrics consent session identifier and consent state.', expiration: 'Session', service: 'Usercentrics Consent Management Platform' },
      { name: 'uc_settings', domain: 'utpcares360.com', description: 'Stores the user\'s cookie consent preferences across visits.', expiration: '12 months', service: 'Usercentrics Consent Management Platform' },
      { name: 'cf_clearance', domain: '.cloudflare.com', description: 'Cloudflare bot protection and security challenge clearance token.', expiration: '30 days' },
      { name: 'PHPSESSID', domain: 'utpcares360.com', description: 'Server-side session identifier used to maintain user session state.', expiration: 'Session' },
      { name: 'cookie_consent', domain: 'utpcares360.com', description: 'Records the user\'s cookie consent decision (accept/reject/partial).', expiration: '6 months', service: 'Usercentrics Consent Management Platform' },
    ],
  },
  {
    key: 'Functional',
    label: 'Functional Technologies',
    alwaysActive: false,
    description:
      'Enable special functions on the website such as playing embedded YouTube videos and using contact forms. Only active when consent is provided.',
    cookies: [
      { name: 'PREF', domain: '.youtube.com', description: 'Stores user preferences for embedded YouTube video player (volume, quality).', expiration: '2 years', service: 'YouTube Video' },
      { name: 'VISITOR_INFO1_LIVE', domain: '.youtube.com', description: 'YouTube session token used to track embedded video player state.', expiration: '180 days', service: 'YouTube Video' },
      { name: 'YSC', domain: '.youtube.com', description: 'YouTube session cookie — set when an embedded video player is loaded.', expiration: 'Session', service: 'YouTube Video' },
      { name: 'recaptcha_token', domain: '.google.com', description: 'reCAPTCHA anti-bot token used to secure form submissions.', expiration: '180 days', service: 'reCAPTCHA' },
    ],
  },
  {
    key: 'Analytics',
    label: 'Analytics Technologies (Optional)',
    alwaysActive: false,
    description:
      'Used to understand aggregated website usage, performance and reliability in order to improve the user experience and digital services. Optional — disabled by default.',
    cookies: [
      { name: '_ga', domain: '.utpcares360.com', description: 'Google Analytics — primary visitor identifier (pseudonymised).', expiration: '13 months', service: 'Google Analytics' },
      { name: '_ga_<container-id>', domain: '.utpcares360.com', description: 'Google Analytics 4 — session state maintenance.', expiration: '13 months', service: 'Google Analytics' },
      { name: '_gid', domain: '.utpcares360.com', description: 'Google Analytics — daily visitor identifier (pseudonymised).', expiration: '24 hours', service: 'Google Analytics' },
      { name: 'clarity', domain: '.clarity.ms', description: 'Microsoft Clarity — session identifier for heatmap and recording analysis.', expiration: '13 months', service: 'Microsoft Clarity' },
      { name: 'CLID', domain: '.clarity.ms', description: 'Microsoft Clarity — first-party identifier for returning visitors.', expiration: '13 months', service: 'Microsoft Clarity' },
      { name: 'ai_session', domain: 'utpcares360.com', description: 'Azure Application Insights — session telemetry identifier.', expiration: '30 minutes' },
      { name: 'ai_user', domain: 'utpcares360.com', description: 'Azure Application Insights — anonymous user identifier.', expiration: '365 days' },
    ],
  },
  {
    key: 'Marketing',
    label: 'Marketing Technologies',
    alwaysActive: false,
    description:
      'Used to measure the effectiveness of job-advertising campaigns and attribute visits to specific job-ad mediation channels. Disabled by default.',
    cookies: [
      { name: 'appcast_xcelerates_pixel', domain: '.stepstone.de', description: 'AppCast Xcelerates (Stepstone) image pixel — determines whether you reached our website via a job advertisement mediated by AppCast Xcelerates, for Stepstone billing purposes.', expiration: 'Session', service: 'AppCast Xcelerates (Stepstone)' },
    ],
  },
];

// Full-service descriptions (for the "Services" tab inside Cookie Settings)
const cookieServices = [
  {
    name: 'Usercentrics Consent Management Platform', category: 'Essential', locked: true,
    description: 'This service is a consent management platform. Usercentrics GmbH acts as a processor for consent management on websites/apps.',
    company: 'Usercentrics GmbH, Sendlinger Str. 7, 80331 Munich, Germany',
    dpo: 'datenschutz@usercentrics.com',
    purposes: ['Compliance with legal obligations', 'Consent storage'],
    technologies: ['Local storage', 'Pixel'],
    dataCollected: ['Opt-in and opt-out data', 'Referrer URL', 'User agent', 'User settings', 'Consent ID', 'Time of consent', 'Consent type', 'Template version', 'Banner language'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. c GDPR; Art. 6 para. 1 s. 1 lit. a GDPR',
    retention: 'Consent data is stored for the duration required to demonstrate lawful consent. Data is automatically deleted after 24 months of inactivity.',
    location: 'European Union',
    recipients: 'Usercentrics GmbH',
  },
  {
    name: 'reCAPTCHA', category: 'Functional', locked: false,
    description: 'reCAPTCHA is a security service that protects websites from spam and abuse. It uses an advanced risk analysis engine and adaptive challenges.',
    company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
    dpo: 'data-protection@google.com',
    purposes: ['Spam protection', 'Bot detection', 'Form security'],
    technologies: ['Cookie', 'Pixel', 'JavaScript'],
    dataCollected: ['IP address', 'Browser type', 'Referrer URL', 'Mouse movements', 'Time spent on page', 'User interactions'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. f GDPR; \u00a7 25 para. 1 s. 1 TTDSG',
    retention: 'Data is automatically deleted after a short period. IP address is anonymised after 9 months.',
    location: 'USA (with EU-US DPF)',
    recipients: 'Google LLC',
  },
  {
    name: 'YouTube Video', category: 'Functional', locked: false,
    description: 'YouTube is a video hosting platform used to embed video content on this website. Videos are only loaded after explicit consent.',
    company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
    dpo: 'data-protection@google.com',
    purposes: ['Video playback', 'Content delivery'],
    technologies: ['Cookie', 'Pixel', 'JavaScript', 'Local storage'],
    dataCollected: ['IP address', 'Browser information', 'Referrer URL', 'Device information', 'Viewing behaviour', 'Interaction with video player'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; \u00a7 25 para. 1 s. 1 TTDSG',
    retention: 'Data is processed for the duration of the video interaction. Cookies are deleted after session or after consent is withdrawn.',
    location: 'USA (with EU-US DPF)',
    recipients: 'Google LLC',
  },
  {
    name: 'Google Analytics', category: 'Analytics', locked: false,
    description: 'Google Analytics is a web analytics service that measures website traffic and user behaviour. Requires Google Tag Manager to function.',
    company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
    dpo: 'data-protection@google.com',
    purposes: ['Website usage analysis', 'Performance measurement', 'User journey tracking'],
    technologies: ['Cookie', 'Pixel', 'JavaScript'],
    dataCollected: ['IP address (anonymised)', 'Browser type', 'Operating system', 'Referrer URL', 'Pages visited', 'Time on page', 'Device type', 'Screen resolution'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; \u00a7 25 para. 1 s. 1 TTDSG',
    retention: 'Data is retained for 14 months. IP address is anonymised after collection.',
    location: 'USA (with EU-US DPF)',
    recipients: 'Google LLC',
  },
  {
    name: 'Google Tag Manager', category: 'Analytics', locked: false,
    description: 'Google Tag Manager is a tag management system that allows deployment and management of analytics and measurement tags.',
    company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
    dpo: 'data-protection@google.com',
    purposes: ['Tag management', 'Tracking deployment'],
    technologies: ['Cookie', 'JavaScript', 'Local storage'],
    dataCollected: ['Cookie IDs', 'Page views', 'Click events', 'Form submissions'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; \u00a7 25 para. 1 s. 1 TTDSG',
    retention: 'Data is retained for the duration required to manage tags. Maximum 13 months.',
    location: 'USA (with EU-US DPF)',
    recipients: 'Google LLC',
  },
  {
    name: 'Microsoft Clarity', category: 'Analytics', locked: false,
    description: 'Microsoft Clarity is a user behaviour analytics tool that provides heatmaps, session recordings, and insights into how users interact with the website.',
    company: 'Microsoft Corporation, One Microsoft Way, Redmond, WA 98052, USA',
    dpo: 'dpo@microsoft.com',
    purposes: ['User behaviour analysis', 'Heatmap generation', 'Session recording'],
    technologies: ['Cookie', 'Pixel', 'JavaScript'],
    dataCollected: ['IP address (anonymised)', 'Browser type', 'Device type', 'Screen resolution', 'Mouse movements', 'Click patterns', 'Scroll behaviour', 'Session recordings (no PII)'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; \u00a7 25 para. 1 s. 1 TTDSG',
    retention: 'Data is retained for 30 days for session recordings. Aggregate data retained for 13 months.',
    location: 'USA (with EU-US DPF)',
    recipients: 'Microsoft Corporation',
  },
  {
    name: 'AppCast Xcelerates (Stepstone)', category: 'Marketing', locked: false,
    description: 'This image pixel can be used to determine whether you have reached our website via a job advertisement mediated by AppCast Xcelerates (Stepstone). This serves the billing according to our mediation service provider Stepstone Deutschland GmbH.',
    company: 'Stepstone Deutschland GmbH, Völklinger Straße 1, 40219 Düsseldorf',
    dpo: 'datenschutz@stepstone.de',
    purposes: ['Determine whether a visitor comes to our website via a job advertisement placed by Appcast (Stepstone) (for billing purposes)'],
    technologies: ['Image pixel (conversion pixel)'],
    dataCollected: ['IP address', 'Referrer URL', 'Browser information', 'Date and time of visit'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; \u00a7 25 para. 1 s. 1 TTDSG',
    retention: 'The personal reference to the data (IP address) is removed immediately after Stepstone collects it by hashing the last octet of the IP address (anonymization).',
    location: 'European Union',
    recipients: 'Stepstone Deutschland GmbH; The Stepstone Group GmbH',
    privacyPolicy: 'https://www.stepstone.de/e-recruiting/en/rechtliches/privacy-policy-for-candidates/',
    cookiePolicy: 'https://www.stepstone.de/e-recruiting/en/rechtliches/legal/cookie-policy/',
  },
];

type CookieView = null; // standalone cookie modal removed; cookie settings now open the TCC
type PrivacyView = 'summary' | 'full' | null;
type TCCView = 'privacy' | 'data' | 'ai' | 'security' | 'cookies' | 'rights' | null;

// Calendar helpers
function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfWeek(year: number, month: number) {
  return new Date(year, month, 1).getDay(); // 0=Sun
}
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

/* ============================================================ */
/* CHANGEMAKER SEED DATA — used by CurrentCampaignsGrid below   */
/* to render the image holder + changemaker name on each card.  */
/* Each entry is keyed by the campaign name (matches `c.name`   */
/* from the imported campaigns array). For campaigns without a  */
/* matching entry, a default placeholder is used.              */
/* ============================================================ */
interface CampaignChangemaker {
  name: string;
  role: string;
  initials: string;
}
const campaignChangemakers: Record<string, CampaignChangemaker> = {
  'Digital Futures Scholarship':           { name: 'Yusuf bin Ahmad',     role: 'Scholarship Recipient, Class of 2024', initials: 'YA' },
  'Merit Scholarship for Underprivileged Students': { name: 'Aishah binti Karim', role: 'Alumna Sponsor, Class of 2010', initials: 'AK' },
  'Endowed Chair in AI & Data Science':    { name: 'Dr. Looi Jing Yang',  role: 'Endowed Chair Beneficiary',          initials: 'LJ' },
  'Endowed Chair in Sustainable Energy':   { name: 'Dr. Priya Menon',     role: 'Sustainable Energy Research Lead',   initials: 'PM' },
  'Carbon Capture Research Initiative':    { name: 'Dr. Rajesh Kumar',    role: 'CCUS Lead Researcher',               initials: 'RK' },
  'Petroleum Engineering Excellence Fund': { name: 'Dr. Mohd Azrin',      role: 'Head, Petroleum Engineering',        initials: 'MA' },
  'Student Wellness & Counselling Fund':   { name: 'Lim Chee Wah',        role: 'Student Wellness Volunteer',        initials: 'LC' },
  'Faculty Research Grant Pool':           { name: 'Dr. Tan Boon Kiat',   role: 'Research Grant Coordinator',        initials: 'TB' },
  'Library Digital Transformation':        { name: 'Ms. Siti Aminah',     role: 'University Librarian',               initials: 'SA' },
  'New Research Laboratory Building':      { name: 'Ir. Hassan bin Othman', role: 'Director, Facilities & Capital Projects', initials: 'HO' },
};
const defaultChangemaker: CampaignChangemaker = { name: 'UTP Beneficiary', role: 'Changemaker', initials: 'UT' };

/* ============================================================ */
/* SUB-COMPONENT: CurrentCampaignsGrid                          */
/*                                                              */
/* Renders the campaigns as a 6-9 placecard grid per user spec. */
/* Each card has:                                                */
/*   - Campaign image holder (16:9 placeholder at the top)       */
/*   - Category badge + Active badge                             */
/*   - Campaign title                                            */
/*   - Progress bar (raised / goal + %)                          */
/*   - Donor count + end date                                    */
/*   - Changemaker image (small circular avatar) + name + role  */
/*   - Contribute button                                         */
/*                                                              */
/* "Show more options" toggle expands from 6 to 9 cards.        */
/* ============================================================ */
function CurrentCampaignsGrid({ campaigns, navigateTo }: { campaigns: any[]; navigateTo: (id: string) => void }) {
  const [showAll, setShowAll] = useState(false);
  // §Active campaigns — slice to 6 by default, 9 when "Show more options"
  // is clicked. Per user spec the grid is 6-9 placecards.
  const activeCampaigns = campaigns.filter(c => c.status === 'Active');
  const visibleCampaigns = showAll ? activeCampaigns.slice(0, 9) : activeCampaigns.slice(0, 6);
  const hasMore = activeCampaigns.length > 6;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {visibleCampaigns.map(c => {
          const pct = Math.round(c.raised / c.goal * 100);
          const cm = campaignChangemakers[c.name] ?? defaultChangemaker;
          return (
            <div key={c.id} className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow cursor-pointer flex flex-col bg-white">
              {/* §Campaign image holder — 16:9 placeholder at the top of the card */}
              <div className="aspect-video bg-gradient-to-br from-emerald-100 to-blue-100 flex items-center justify-center text-[10px] text-emerald-700 font-semibold uppercase tracking-wide relative">
                <div className="text-center">
                  <svg className="w-8 h-8 mx-auto mb-1 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></svg>
                  <div>Campaign Image</div>
                  <div className="text-[8px] text-emerald-600 mt-0.5">{c.category}</div>
                </div>
                {/* Status badge in the top-right of the image */}
                <Badge variant="secondary" className="absolute top-2 right-2 text-[8px] bg-emerald-100 text-emerald-700 border-0">Active</Badge>
              </div>

              <div className="p-3 flex-1 flex flex-col gap-2">
                {/* Category badge */}
                <Badge variant="outline" className="text-[8px] w-fit">{c.category}</Badge>
                {/* Title */}
                <h4 className="text-xs font-semibold leading-snug line-clamp-2">{c.name}</h4>
                {/* Progress */}
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-muted-foreground">RM {c.raised.toLocaleString()} of RM {c.goal.toLocaleString()}</span>
                    <span className="font-medium text-emerald-600">{pct}%</span>
                  </div>
                  <Progress value={pct} className="h-1.5" />
                  <div className="text-[9px] text-muted-foreground mt-1">{c.donors} donors · Ends {c.endDate}</div>
                </div>

                {/* §Changemaker row — small circular avatar + name + role */}
                <div className="flex items-center gap-2 pt-2 border-t">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold flex-shrink-0">{cm.initials}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-medium text-foreground truncate">{cm.name}</div>
                    <div className="text-[9px] text-muted-foreground truncate">{cm.role}</div>
                  </div>
                </div>

                {/* Contribute button */}
                <Button
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] h-7 w-full mt-auto"
                  onClick={() => navigateTo('contribution')}
                >
                  Contribute
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* §Show more options toggle — expands from 6 to 9 cards per user spec */}
      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            size="sm"
            className="text-[10px] h-8 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
            onClick={() => setShowAll(s => !s)}
          >
            {showAll ? 'Show less ↑' : `Show more options (${activeCampaigns.length - 6} more) ↓`}
          </Button>
        </div>
      )}
    </div>
  );
}

export function WFHomepage() {
  const { navigateTo } = useNav();
  const [videoExpanded, setVideoExpanded] = useState(false);

  // Cookie consent: standalone cookie modal removed. Cookie settings now open
  // the unified Trust & Compliance Centre (TCC) at the "Cookies" tab.
  const [cookieTab, setCookieTab] = useState<'categories' | 'services'>('categories');
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<string | null>(null);

  // Privacy Policy modal state — clicking "Privacy Policy" first opens a SUMMARY
  const [privacyView, setPrivacyView] = useState<PrivacyView>(null);

  // Trust & Compliance Centre modal state
  const [tccView, setTccView] = useState<TCCView>(null);

  // §A.3 — Simplified on-page-opening cookie statement modal (with language option
  // and PDPA Act 709 reference). Opens automatically when the landing page loads.
  // Clicking "Settings" opens the full Trust & Compliance Centre at the Cookies tab.
  // Clicking "Only necessary cookie" or "Accept all" dismisses the modal.
  const [cookieStatementOpen, setCookieStatementOpen] = useState(true);

  // §D — Footer modals: clicking the © Universiti Teknologi PETRONAS link
  // opens the UTP company/CAPE/contact/registrar info modal; "Disclaimer"
  // opens the disclaimer modal; "Whistleblowing" opens the whistleblowing
  // modal. (The TCC modal uses `tccView` state declared above.)
  const [copyrightModalOpen, setCopyrightModalOpen] = useState(false);
  const [disclaimerModalOpen, setDisclaimerModalOpen] = useState(false);
  const [whistleblowingModalOpen, setWhistleblowingModalOpen] = useState(false);

  // §D — Search button: clicking expands to a search box.
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // §D — Sign-in modal: clicking the person icon opens a prompt with
  // Alumni sign-in (left) and Admin sign-in (right), both using Entra ID SSO.
  const [signInModalOpen, setSignInModalOpen] = useState(false);

  const [sdgSelected, setSdgSelected] = useState<number | null>(null);
  const [langOpen, setLangOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState(languages[0]);
  const langRef = useRef<HTMLDivElement>(null);

  // §A.1 — Language selector: globe-only icon. On selection, the globe
  // temporarily shows the language code (e.g. "EN") for ~5 seconds, then
  // reverts to the globe icon. We use a 5-pulse animation effect — the
  // language code pulses 5 times during that window before reverting.
  const [langDisplayCode, setLangDisplayCode] = useState<string | null>(null);
  const langPulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startLangDisplay = (code: string) => {
    setLangDisplayCode(code.toUpperCase());
    if (langPulseTimer.current) clearTimeout(langPulseTimer.current);
    // ~5 seconds (5 pulses at ~1s each)
    langPulseTimer.current = setTimeout(() => setLangDisplayCode(null), 5000);
  };

  // Calendar — extended to August → November (4-month view window)
  // Anchor year is 2026. Aug=7, Sep=8, Oct=9, Nov=10.
  // User can step through these 4 months; earlier/later months are out-of-window.
  const CALENDAR_START_MONTH = 7; // August (0-indexed)
  const CALENDAR_END_MONTH = 10;   // November (0-indexed)
  const CALENDAR_YEAR = 2026;

  const [calYear, setCalYear] = useState(CALENDAR_YEAR);
  const [calMonth, setCalMonth] = useState(CALENDAR_START_MONTH);

  const canGoBack = calMonth > CALENDAR_START_MONTH;
  const canGoForward = calMonth < CALENDAR_END_MONTH;

  const calDaysInMonth = getDaysInMonth(calYear, calMonth);
  const calFirstDay = getFirstDayOfWeek(calYear, calMonth);
  const calMonthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;
  const calMonthLabel = `${MONTH_NAMES[calMonth]} ${calYear}`;
  const monthActivities = sdgActivities.filter(a => a.date.startsWith(calMonthPrefix));

  // Close language dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Cookie settings and the standalone cookie banner now both open the
  // unified Trust & Compliance Centre (TCC) at the "Cookies" tab. The TCC
  // contains all compliance content (Privacy, Data, AI, Security, Cookies,
  // Your Rights) in a single modal.
  const openCookie = () => setTccView('cookies');
  // Open the Privacy SUMMARY first (not the full policy). The full policy is reachable
  // from inside the summary via the "View Full Privacy Policy" action.
  const openPrivacySummary = () => setPrivacyView('summary');
  const openTrustCompliance = () => setTccView('privacy');

  // detailService is kept for compatibility but is now displayed inside the TCC Cookies tab.
  const detailService = selectedService
    ? cookieServices.find(s => s.name === selectedService)
    : null;

  return (
    <div className="space-y-6">
      {/* Wireframe Label */}
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Donor Landing Page</h2>
        <Badge variant="secondary" className="text-xs">GC004 · Appendix A · DP006 · BR011</Badge>
      </div>

      {/* ============================================================ */}
      {/* TOP NAV — UTP public site navigation                         */}
      {/* §A.1 — Main menu: Education | About UTP | Partnership |     */}
      {/*         Sustainability | Alumni. Giving to UTP + U-Nexus    */}
      {/*         moved to the right side (near language + Sign In).  */}
      {/*         Language selector: globe icon only (no text).       */}
      {/* ============================================================ */}
      <div className="border rounded-lg p-3 bg-muted/30">
        <div className="flex items-center justify-between gap-4">
          {/* LEFT: UTP logo + main public navigation */}
          <div className="flex items-center gap-4 min-w-0">
            <img src="/logo.svg" alt="UTP" className="h-6 w-auto flex-shrink-0" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden'); }} />
            <span className="w-20 h-6 bg-muted rounded flex items-center justify-center text-[10px] text-muted-foreground font-medium hidden">UTP Logo</span>
            <div className="hidden md:flex items-center gap-4">
              {['Education', 'About UTP', 'Partnership', 'Sustainability', 'Alumni'].map(item => (
                <span
                  key={item}
                  onClick={item === 'Alumni' ? () => navigateTo('alumni') : undefined}
                  className={`text-xs ${item === 'Alumni' ? 'text-foreground hover:text-emerald-600 cursor-pointer font-medium' : 'text-muted-foreground hover:text-foreground cursor-pointer'}`}
                >{item}</span>
              ))}
            </div>
          </div>

          {/* RIGHT: Giving to UTP + U-Nexus + Search + Language (globe only) + Person icon (sign in) */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {/* Giving to UTP — moved here per §A.1 */}
            <Button
              size="sm"
              className="text-[10px] h-7 bg-emerald-600 hover:bg-emerald-700 text-white hidden sm:inline-flex"
              onClick={() => navigateTo('contribution')}
            >
              Giving to UTP
            </Button>
            {/* U-Nexus — moved here per §A.1 */}
            <Button
              variant="outline"
              size="sm"
              className="text-[10px] h-7 hidden sm:inline-flex"
              onClick={() => alert('Wireframe: U-Nexus portal (Phase 2).')}
            >
              U-Nexus
            </Button>

            {/* §D — Search button (expands to search box on click) */}
            <div className="relative">
              {!searchOpen ? (
                <button
                  onClick={() => setSearchOpen(true)}
                  className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
                  aria-label="Search"
                  title="Search"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { alert(`Wireframe: Search for "${searchQuery}"`); setSearchOpen(false); setSearchQuery(''); } }}
                    placeholder="Search UTP..."
                    className="w-32 sm:w-40 h-7 text-[10px] border rounded-md px-2 outline-none focus:ring-1 focus:ring-emerald-400"
                  />
                  <button
                    onClick={() => { alert(`Wireframe: Search for "${searchQuery}"`); setSearchOpen(false); setSearchQuery(''); }}
                    className="flex items-center justify-center w-7 h-7 rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
                    aria-label="Submit search"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                  </button>
                  <button
                    onClick={() => { setSearchOpen(false); setSearchQuery(''); }}
                    className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
                    aria-label="Close search"
                  >
                    <span className="text-[12px]">{'\u2715'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Language Selector — globe icon only (no text label) per §A.1.
                On selection, the globe shows the language code (e.g. "EN")
                for ~5 seconds with a 5-pulse animation, then reverts to the globe. */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
                aria-label="Change language"
                title={`Language: ${selectedLang.label}`}
              >
                {langDisplayCode ? (
                  // Show the language code (e.g. "EN") for ~5 seconds after selection,
                  // with a 5-pulse animation. After 5 seconds, reverts to the globe icon.
                  <span
                    key={langDisplayCode + '-' + Date.now()}
                    className="text-[10px] font-bold text-emerald-600 animate-pulse"
                  >
                    {langDisplayCode}
                  </span>
                ) : (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                )}
              </button>
              {langOpen && (
                <div className="absolute right-0 top-full mt-1 w-44 bg-white border rounded-lg shadow-lg z-50 py-1">
                  {languages.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setSelectedLang(lang);
                        setLangOpen(false);
                        // Trigger the 5-pulse language code display
                        startLangDisplay(lang.code);
                      }}
                      className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center justify-between ${selectedLang.code === lang.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
                    >
                      <span>{lang.label}</span>
                      {selectedLang.code === lang.code && <span className="text-emerald-600">{'\u2713'}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* §D — Person icon (replaces "Alumni Sign In" text button).
                On click, opens a sign-in modal with Alumni (left) and Admin (right),
                both using Microsoft Entra ID SSO. */}
            <button
              onClick={() => setSignInModalOpen(true)}
              className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
              aria-label="Sign In"
              title="Sign In (Alumni / Admin)"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* §D — Sign-in modal — opens when the person icon is clicked.
          Alumni sign-in on the left, Admin sign-in on the right. Both use
          Microsoft Entra ID SSO. */}
      {signInModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setSignInModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 pb-3 flex items-center justify-between border-b">
              <h3 className="text-sm font-bold">Sign In to UTP</h3>
              <button onClick={() => setSignInModalOpen(false)} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
            </div>

            {/* Body — 2-column: Alumni (left) | Admin (right) */}
            <div className="p-5 grid grid-cols-2 gap-4">
              {/* Alumni sign-in */}
              <div className="flex flex-col items-center text-center gap-3 p-4 border rounded-lg hover:border-emerald-300 hover:bg-emerald-50/30 cursor-pointer transition-colors" onClick={() => { alert('Wireframe: Alumni sign-in with Microsoft Entra ID SSO.'); setSignInModalOpen(false); }}>
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-foreground">Alumni Sign In</div>
                  <div className="text-[9px] text-muted-foreground mt-0.5">Microsoft Entra ID SSO</div>
                </div>
              </div>

              {/* Admin sign-in */}
              <div className="flex flex-col items-center text-center gap-3 p-4 border rounded-lg hover:border-amber-300 hover:bg-amber-50/30 cursor-pointer transition-colors" onClick={() => { alert('Wireframe: Admin sign-in with Microsoft Entra ID SSO.'); setSignInModalOpen(false); }}>
                <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-foreground">Admin Sign In</div>
                  <div className="text-[9px] text-muted-foreground mt-0.5">Microsoft Entra ID SSO</div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 pt-3 border-t">
              <p className="text-[9px] text-muted-foreground text-center leading-relaxed">
                Both sign-in options use Microsoft Entra ID (Azure AD) Single Sign-On.
                Alumni sign-in connects to the Alumni Portal; Admin sign-in connects
                to the UTP Platform Admin Dashboard.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* DONATION STREAM SELECTOR                                     */}
      {/* Per user instruction: the right-side TAZU option has been    */}
      {/* removed from the main banner. TAZU remains accessible via    */}
      {/* the left-hand navigation AND as a dedicated option surfaced  */}
      {/* underneath the eight YUTP categories below.                  */}
      {/* §A.2 — Removed "Yayasan UTP (YUTP) Contribution Platform"    */}
      {/*         wording — public landing page doesn't need to know. */}
      {/* ============================================================ */}
      <div>
        {/* Hero banner — image/video backdrop with text overlay.
            §A.2 refinement: removed "YUTP Header" branding bar (the "Y" icon
            + "Give Wherever It's Needed Most" title row). The hero now opens
            directly with the backdrop image, the call-to-action text, and the
            "Give Now" button — encouraging users to navigate and pick. */}
        <Card className="border-2 border-emerald-200 overflow-hidden">
            <CardContent className="p-0">
              {/* Backdrop hero — image/video placeholder with text overlay.
                  In production this is a looping video or hero image; the
                  wireframe shows a placeholder gradient + image icon. */}
              <div className="relative bg-gradient-to-br from-emerald-800 via-emerald-600 to-emerald-700 text-white p-8 md:p-12 text-center">
                {/* Image/video backdrop placeholder — large centered icon */}
                <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none">
                  <svg className="w-40 h-40 md:w-56 md:h-56 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                </div>
                {/* Text overlay — the actual call-to-action, sits on top of the backdrop.
                    §A.2 refinement: added main title "Energising Futures: changemakers and industry" */}
                <div className="relative z-10 max-w-2xl mx-auto space-y-4">
                  <h2 className="text-xl md:text-2xl font-bold leading-tight">
                    Energising Futures: changemakers and industry
                  </h2>
                  <p className="text-base md:text-lg leading-relaxed">
                    Your gift supports UTP&apos;s highest-priority needs — scholarships, research, student welfare, and more.
                  </p>
                  <Button
                    className="bg-white text-emerald-700 hover:bg-emerald-50 px-10 text-sm font-semibold shadow-lg"
                    onClick={() => navigateTo('contribution')}
                  >
                    Give Now
                  </Button>
                  <p className="text-[10px] text-emerald-100">
                    One-tap giving, no category required · or pick a specific area below
                  </p>
                </div>
              </div>

              {/* Divider — "or" between undesignated and category-based giving.
                  Kept as "or" per §A.2 (label can be refined later). */}
              <div className="flex items-center gap-4 px-6 py-2">
                <div className="flex-1 h-px bg-muted" />
                <span className="text-xs text-muted-foreground font-medium">or</span>
                <div className="flex-1 h-px bg-muted" />
              </div>

              {/* Choose Where Your Gift Goes */}
              <div className="p-6">
                <h3 className="text-sm font-semibold text-foreground mb-1 text-center">
                  Choose Where Your Gift Goes
                </h3>
                <p className="text-[10px] text-muted-foreground mb-4 text-center">
                  Direct your contribution to a specific area of UTP
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {['Scholarships', 'Academic Programs', 'Endowed Chairs', 'Research', 'Student Affairs Programs', 'Grants', 'Library', 'Capital Projects'].map(cat => (
                    <div key={cat} className="border rounded-lg p-3 hover:bg-emerald-50 hover:border-emerald-300 cursor-pointer transition-colors group" onClick={() => navigateTo('contribution')}>
                      <div className="text-[11px] font-medium group-hover:text-emerald-700">{cat}</div>
                      <div className="text-[9px] text-muted-foreground mt-0.5">{[12, 8, 3, 15, 10, 6, 4, 2][['Scholarships', 'Academic Programs', 'Endowed Chairs', 'Research', 'Student Affairs Programs', 'Grants', 'Library', 'Capital Projects'].indexOf(cat)]} campaigns</div>
                    </div>
                  ))}
                </div>

                {/* TAZU — also surfaced here as a dedicated option underneath the eight categories.
                    §A.2 — Label simplified to "Zakat" (was "Tabung Amanah Zakat UTP (TAZU)"). */}
                <Separator className="my-4" />
                <div
                  className="border-2 border-amber-200 rounded-lg p-3 bg-amber-50/40 hover:bg-amber-50 hover:border-amber-400 cursor-pointer transition-colors"
                  onClick={() => navigateTo('tazu')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-amber-500 text-white rounded flex items-center justify-center text-[10px] font-bold">Z</div>
                      <div>
                        <div className="text-[11px] font-semibold text-amber-800">Zakat</div>
                        <div className="text-[9px] text-muted-foreground">Tabung Amanah Zakat UTP (TAZU) — dedicated Zakat contribution option</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-amber-100 text-amber-800 text-[8px] border-0">Eligible for tax rebate</Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-[9px] h-6 border-amber-300 text-amber-700 hover:bg-amber-100"
                        onClick={(e) => { e.stopPropagation(); navigateTo('tazu'); }}
                      >
                        Contribute via TAZU →
                      </Button>
                    </div>
                  </div>
                  <p className="text-[9px] text-muted-foreground mt-2 leading-relaxed">
                    Fulfil your Zakat obligation through UTP&apos;s dedicated Zakat fund.
                    Eligible for tax rebate, subject to applicable requirements.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

      {/* ============================================================ */}
      {/* COLLAPSIBLE YOUTUBE                                          */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardContent className="p-4">
          <button
            onClick={() => setVideoExpanded(!videoExpanded)}
            className="w-full flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center text-red-600 text-lg">{'\u25b6'}</div>
              <div className="text-left">
                <h3 className="text-sm font-semibold text-foreground">See Your Impact in Action</h3>
                <p className="text-[10px] text-muted-foreground">Latest contribution impact story from UTP</p>
              </div>
            </div>
            <span className="text-muted-foreground text-xs">{videoExpanded ? '\u25b2 Collapse' : '\u25bc Expand'}</span>
          </button>

          {videoExpanded && (
            <div className="mt-4 border rounded-lg overflow-hidden">
              <div className="bg-black aspect-video flex items-center justify-center relative">
                <div className="text-center text-white">
                  <div className="w-16 h-16 bg-red-600 rounded-full mx-auto flex items-center justify-center text-2xl mb-2">{'\u25b6'}</div>
                  <p className="text-sm">YouTube Video Player</p>
                  <p className="text-[10px] text-gray-400">Latest UTP contribution impact video</p>
                </div>
                <div className="absolute bottom-0 left-0 right-0 bg-gray-900/90 p-2 text-center">
                  <p className="text-[9px] text-gray-300">
                    <strong>Cookie Notice:</strong> Playing this video requires YouTube cookies (Functional category).
                    {' '}Consent must be given via the cookie banner below. {' '}
                    <span onClick={() => setTccView('cookies')} className="text-blue-400 cursor-pointer underline">Manage cookie settings</span>
                  </p>
                </div>
              </div>
              <div className="p-3 bg-muted/30 text-[9px] text-muted-foreground">
                <strong>Cookie Linkage:</strong> YouTube Video is categorised under <strong>Functional</strong> cookies. If user has not consented to Functional cookies, the video placeholder is shown with a consent prompt instead of auto-loading the YouTube embed. This prevents cookies from being set until explicit consent is given (GDPR Art. 6(1)(a)).
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* CURRENT CAMPAIGNS                                            */}
      {/* §Per user spec: 6–9 placecard grid (instead of the previous 3-  */}
      {/* item list). Each card shows: image holder, campaign image       */}
      {/* placeholder, focal/changemaker image + name, category badge,   */}
      {/* title, progress bar, donor count + end date, Contribute button.*/}
      {/* "Show more options" toggle expands from 6 to 9 cards.          */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">Current Campaigns</CardTitle>
              <p className="text-[10px] text-muted-foreground">GC012 — Campaign-level monitoring with progress-to-goal tracking</p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs">View All Campaigns</Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* §Helper state for the show-more toggle — show 6 cards by
              default, expand to 9 when "Show more options" is clicked.
              The state lives in the parent component (see below) but
              here we read from the inline state declaration. */}
          <CurrentCampaignsGrid campaigns={campaigns} navigateTo={navigateTo} />
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* SDG / Student Affairs Activities — Calendar Aug–Nov         */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">Support Student Activities by Date</CardTitle>
              <p className="text-[10px] text-muted-foreground">DP006 · DP016 — Contribute to specific Student Affairs activities mapped to SDG goals. Calendar window: August → November 2026.</p>
            </div>
            <Badge variant="outline" className="text-[9px]">DP006 · DP016</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {/* Calendar — navigation via the month arrows below. The month chip
              bar has been removed per user instruction; the calendar arrows
              provide the same month navigation. Window: Aug → Nov 2026. */}

          <div className="grid md:grid-cols-3 gap-4">
            {/* Calendar */}
            <div className="border rounded-lg p-3">
              {/* Month navigation header */}
              <div className="flex items-center justify-between mb-2">
                <button
                  onClick={() => {
                    if (!canGoBack) return;
                    if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); }
                    else setCalMonth(calMonth - 1);
                    setSdgSelected(null);
                  }}
                  disabled={!canGoBack}
                  className={`p-1 rounded hover:bg-muted/50 ${canGoBack ? 'text-foreground cursor-pointer' : 'text-muted-foreground/30 cursor-not-allowed'}`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
                </button>
                <p className="text-[10px] font-medium">{calMonthLabel}</p>
                <button
                  onClick={() => {
                    if (!canGoForward) return;
                    if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); }
                    else setCalMonth(calMonth + 1);
                    setSdgSelected(null);
                  }}
                  disabled={!canGoForward}
                  className={`p-1 rounded hover:bg-muted/50 ${canGoForward ? 'text-foreground cursor-pointer' : 'text-muted-foreground/30 cursor-not-allowed'}`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
                </button>
              </div>
              <div className="border rounded-md p-2">
                <div className="grid grid-cols-7 gap-1 text-center text-[9px]">
                  <div className="font-medium text-muted-foreground">S</div>
                  <div className="font-medium text-muted-foreground">M</div>
                  <div className="font-medium text-muted-foreground">T</div>
                  <div className="font-medium text-muted-foreground">W</div>
                  <div className="font-medium text-muted-foreground">T</div>
                  <div className="font-medium text-muted-foreground">F</div>
                  <div className="font-medium text-muted-foreground">S</div>
                  {/* Empty cells before first day */}
                  {Array.from({ length: calFirstDay }, (_, i) => (
                    <div key={`empty-${i}`} className="p-1.5" />
                  ))}
                  {/* Day cells */}
                  {Array.from({ length: calDaysInMonth }, (_, i) => {
                    const day = i + 1;
                    const fullDate = `${calMonthPrefix}-${String(day).padStart(2, '0')}`;
                    const hasActivity = monthActivities.some(a => a.date === fullDate);
                    const isSelected = sdgSelected !== null && sdgActivities[sdgSelected]?.date === fullDate;
                    return (
                      <div
                        key={day}
                        onClick={() => {
                          const idx = sdgActivities.findIndex(a => a.date === fullDate);
                          if (idx >= 0) setSdgSelected(idx);
                        }}
                        className={`p-1.5 rounded cursor-pointer ${hasActivity ? 'bg-emerald-100 text-emerald-700 font-bold' : 'hover:bg-muted/50'} ${isSelected ? 'ring-2 ring-emerald-500' : ''}`}
                      >
                        {day}
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="text-[8px] text-muted-foreground mt-2">{'<'} / {'>'} arrows navigate months within the Aug–Nov window. Green dates have SDG-linked activities.</p>
            </div>

            {/* Activity List */}
            <div className="md:col-span-2 space-y-2">
              {monthActivities.length === 0 ? (
                <div className="border rounded-lg p-4 text-center text-[10px] text-muted-foreground">
                  No SDG-linked activities scheduled in {MONTH_NAMES[calMonth]} {calYear}. Use the month chips above to view other months.
                </div>
              ) : (
                monthActivities.map((a, i) => {
                  const globalIdx = sdgActivities.findIndex(x => x.id === a.id);
                  return (
                    <div
                      key={a.id}
                      onClick={() => setSdgSelected(globalIdx)}
                      className={`border rounded-lg p-3 cursor-pointer transition-colors ${sdgSelected === globalIdx ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/50'}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className="text-[9px]">{a.sdg}</Badge>
                            <span className="text-[9px] text-muted-foreground">{a.date} · {a.location}</span>
                          </div>
                          <h4 className="text-xs font-semibold">{a.title}</h4>
                          <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                            <span>{a.enrolled}/{a.spots} spots filled</span>
                            <Progress value={a.enrolled / a.spots * 100} className="w-20 h-1.5" />
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="text-[10px] h-7 ml-3" onClick={() => navigateTo('contribution')}>Contribute</Button>
                      </div>
                    </div>
                  );
                })
              )}
              <p className="text-[9px] text-muted-foreground">DP006: Student Affairs submits event report post-activity. Donors receive event receipt. DP016: Cultural Diversity tracked as distinct grant-support type.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* IMPACT STORIES                                              */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">Impact Stories & Industry Testimonials</CardTitle>
              <p className="text-[10px] text-muted-foreground">BR001 — Real case studies, measurable outcomes & industry partnerships</p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs">See All</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="border rounded-lg p-4 flex gap-4">
              <div className="w-24 h-24 bg-muted rounded-md flex-shrink-0 flex items-center justify-center text-[9px] text-muted-foreground">Photo</div>
              <div className="space-y-1">
                <Badge variant="outline" className="text-[9px]">Partnership</Badge>
                <h4 className="text-xs font-semibold">PETRONAS-UTP Collaborative Research Centre</h4>
                <p className="text-[10px] text-muted-foreground leading-relaxed">Joint research yielding 8 patents and 25 publications in 2025. Your donations made this possible.</p>
              </div>
            </div>
            <div className="border rounded-lg p-4 flex gap-4">
              <div className="w-24 h-24 bg-muted rounded-md flex-shrink-0 flex items-center justify-center text-[9px] text-muted-foreground">Photo</div>
              <div className="space-y-1">
                <Badge variant="outline" className="text-[9px]">Alumni Success</Badge>
                <h4 className="text-xs font-semibold">3 PhD Scholars Funded by Donations</h4>
                <p className="text-[10px] text-muted-foreground leading-relaxed">Thanks to early donors, three PhD candidates began sustainable energy research this semester.</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* FOOTER — 2-column layout (matches shared module):
          LEFT: UTP logo + UCS Portal + contact info
          RIGHT: Quick Links (Contact Us, Campus Map, Career, Procurement, Sitemap)
          Bottom bar: copyright + standardized links
          Very bottom: Connect @UTPOFFICIAL social icons */}
      {/* ============================================================ */}
      <div className="border rounded-lg bg-muted/20 overflow-hidden">
        {/* Top section — UTP logo + contact info on the LEFT, Quick Links on the RIGHT (inline with address) */}
        <div className="flex items-start justify-between gap-6 p-5 flex-wrap">
          {/* LEFT — UTP logo + contact info (with UCS Portal messenger link on top) */}
          <div className="space-y-3 flex-1 min-w-[200px]">
            <div className="flex items-center gap-2">
              <img
                src="/logo.svg"
                alt="UTP"
                className="h-7 w-auto"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden'); }}
              />
              <span className="w-16 h-7 bg-muted rounded flex items-center justify-center text-[9px] text-muted-foreground font-medium hidden">UTP Logo</span>
            </div>
            <div className="space-y-1.5 text-[10px] text-muted-foreground">
              {/* §D — UCS Portal messenger link (above phone number) */}
              <a
                href="https://ucs.utp.edu.my"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-blue-600 transition-colors"
              >
                {/* Messenger/chat icon */}
                <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
                <span className="font-medium">UCS Portal</span>
                <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
              </a>
              <div className="flex items-center gap-2">
                <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                <span>1-300-22-8887</span>
              </div>
              <div className="flex items-start gap-2">
                <svg className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                <span>Bandar Seri Iskandar, 32610, Perak, Malaysia</span>
              </div>
            </div>
          </div>

          {/* RIGHT — Quick Links (inline with address, same row) */}
          <div className="flex-1 min-w-[180px]">
            <div className="text-[10px] font-semibold text-foreground uppercase tracking-wider mb-2">Quick Links</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              {['Contact Us', 'Campus Map', 'Career', 'Procurement', 'Sitemap'].map((item: string) => (
                <div
                  key={item}
                  className="text-[9px] text-muted-foreground cursor-pointer hover:text-foreground"
                  onClick={() => alert(`Wireframe: ${item}`)}
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar — standardized, seamless footer links.
            Single copyright line (clickable, opens Company Information modal)
            containing the full registered company info. Below it, a single
            row of standardized footer links separated by middle dots, each
            with a small leading icon for visual consistency:
              Company Information · Disclaimer · Whistleblowing ·
              Privacy, Data & AI · Cookie Settings */}
        <div className="px-5 py-3 border-t space-y-2">
          {/* §D — Copyright line (clickable © link → Company Information modal).
              The entire line is the clickable link so users can click anywhere
              on the company name to open the modal. */}
          <button
            onClick={() => setCopyrightModalOpen(true)}
            className="block w-full text-left text-[9px] text-muted-foreground leading-relaxed hover:text-foreground transition-colors cursor-pointer"
            aria-label="Company Information — Universiti Teknologi PETRONAS"
            title="Company Information — Universiti Teknologi PETRONAS"
          >
            {'\u00a9'} 2026 UNIVERSITI TEKNOLOGI PETRONAS &middot; INSTITUTE OF TECHNOLOGY PETRONAS SDN. BHD.
            <sup className="ml-0.5">[199501023672(352875-U)]</sup>
            {' '}&middot; Wholly owned subsidiary of PETRONAS
          </button>

          {/* §D — Standardized footer links row — all 5 links use the same
              styling (small icon + label, blue hover) and are separated by
              middle dots for a seamless look. */}
          <div className="flex items-center gap-2 flex-wrap text-[9px]">
            {/* Company Information (building/info icon) */}
            <button
              onClick={() => setCopyrightModalOpen(true)}
              className="flex items-center gap-1 text-muted-foreground hover:text-blue-600 cursor-pointer transition-colors"
              aria-label="Company Information"
              title="Company Information"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" />
              </svg>
              <span>Company Information</span>
            </button>
            <span className="text-muted-foreground/30">&middot;</span>
            {/* Disclaimer (info-circle icon) */}
            <button
              onClick={() => setDisclaimerModalOpen(true)}
              className="flex items-center gap-1 text-muted-foreground hover:text-blue-600 cursor-pointer transition-colors"
              aria-label="Disclaimer"
              title="Disclaimer"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <span>Disclaimer</span>
            </button>
            <span className="text-muted-foreground/30">&middot;</span>
            {/* Whistleblowing (flag/whistle icon) */}
            <button
              onClick={() => setWhistleblowingModalOpen(true)}
              className="flex items-center gap-1 text-muted-foreground hover:text-blue-600 cursor-pointer transition-colors"
              aria-label="Whistleblowing"
              title="Whistleblowing"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                <line x1="4" y1="22" x2="4" y2="15" />
              </svg>
              <span>Whistleblowing</span>
            </button>
            <span className="text-muted-foreground/30">&middot;</span>
            {/* Privacy, Data & AI (shield icon) */}
            <button
              onClick={openTrustCompliance}
              className="flex items-center gap-1 text-muted-foreground hover:text-blue-600 cursor-pointer transition-colors"
              aria-label="Privacy, Data & AI — Trust & Compliance Centre"
              title="Privacy, Data & AI — Trust & Compliance Centre"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <span>Privacy, Data &amp; AI</span>
            </button>
            <span className="text-muted-foreground/30">&middot;</span>
            {/* Cookie Settings (cookie icon) */}
            <button
              onClick={openCookie}
              className="flex items-center gap-1 text-muted-foreground hover:text-blue-600 cursor-pointer transition-colors"
              aria-label="Cookie Settings"
              title="Cookie Settings"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-9-9c1.66 0 3 1.34 3 3v1.5a1.5 1.5 0 0 0 1.5 1.5H18a3 3 0 0 1 3 3z" />
                <circle cx="9" cy="10" r="0.5" fill="currentColor" />
                <circle cx="14" cy="14" r="0.5" fill="currentColor" />
                <circle cx="9" cy="15" r="0.5" fill="currentColor" />
              </svg>
              <span>Cookie Settings</span>
            </button>
          </div>
        </div>

        {/* §D — Connect @UTPOFFICIAL — moved to the bottom of the footer.
            6 social icons (Facebook, Instagram, X, YouTube, TikTok, LinkedIn). */}
        <div className="px-5 py-3 border-t bg-muted/30">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="text-[10px] font-semibold text-foreground uppercase tracking-wider">Connect @UTPOFFICIAL</div>
            <div className="flex flex-wrap gap-2">
              {/* Facebook */}
              <a href="#" onClick={(e) => { e.preventDefault(); alert('Wireframe: Facebook'); }} aria-label="Facebook" title="Facebook" className="w-8 h-8 rounded-full border border-muted-foreground/30 flex items-center justify-center text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07c0 6.02 4.39 11.01 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8v8.44C19.61 23.08 24 18.09 24 12.07z" /></svg>
              </a>
              {/* Instagram */}
              <a href="#" onClick={(e) => { e.preventDefault(); alert('Wireframe: Instagram'); }} aria-label="Instagram" title="Instagram" className="w-8 h-8 rounded-full border border-muted-foreground/30 flex items-center justify-center text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg>
              </a>
              {/* X (Twitter) */}
              <a href="#" onClick={(e) => { e.preventDefault(); alert('Wireframe: X'); }} aria-label="X (Twitter)" title="X (Twitter)" className="w-8 h-8 rounded-full border border-muted-foreground/30 flex items-center justify-center text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
              </a>
              {/* YouTube */}
              <a href="#" onClick={(e) => { e.preventDefault(); alert('Wireframe: YouTube'); }} aria-label="YouTube" title="YouTube" className="w-8 h-8 rounded-full border border-muted-foreground/30 flex items-center justify-center text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.19a3 3 0 0 0-2.12-2.13C19.5 3.56 12 3.56 12 3.56s-7.5 0-9.38.5A3 3 0 0 0 .5 6.19 31.4 31.4 0 0 0 0 12.06a31.4 31.4 0 0 0 .5 5.88 3 3 0 0 0 2.12 2.13c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3 3 0 0 0 2.12-2.13 31.4 31.4 0 0 0 .5-5.88 31.4 31.4 0 0 0-.5-5.87zM9.55 15.56V8.5l6.27 3.53z" /></svg>
              </a>
              {/* TikTok */}
              <a href="#" onClick={(e) => { e.preventDefault(); alert('Wireframe: TikTok'); }} aria-label="TikTok" title="TikTok" className="w-8 h-8 rounded-full border border-muted-foreground/30 flex items-center justify-center text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.94v15.67a2.96 2.96 0 0 1-5.46 1.36 2.96 2.96 0 0 1 2.18-4.4V11.6a6.83 6.83 0 0 0-1.32 13.53 6.83 6.83 0 0 0 6.83-6.83V8.69a8.78 8.78 0 0 0 5.48 1.89V6.69z" /></svg>
              </a>
              {/* LinkedIn */}
              <a href="#" onClick={(e) => { e.preventDefault(); alert('Wireframe: LinkedIn'); }} aria-label="LinkedIn" title="LinkedIn" className="w-8 h-8 rounded-full border border-muted-foreground/30 flex items-center justify-center text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.13 1.44-2.13 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.78C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.78 24h20.44c.99 0 1.78-.77 1.78-1.73V1.73C24 .77 23.21 0 22.22 0z" /></svg>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* §D — Copyright / Company Info modal — opens when user clicks the
          "© Universiti Teknologi PETRONAS" link. Reuses the shared module's
          FooterInfoModal component for the same content across all pages. */}
      {copyrightModalOpen && (
        <FooterInfoModal onClose={() => setCopyrightModalOpen(false)} />
      )}

      {/* §D — Disclaimer modal — opens when user clicks "Disclaimer". */}
      {disclaimerModalOpen && (
        <DisclaimerModal onClose={() => setDisclaimerModalOpen(false)} />
      )}

      {/* §D — Whistleblowing modal — opens when user clicks "Whistleblowing". */}
      {whistleblowingModalOpen && (
        <WhistleblowingModal onClose={() => setWhistleblowingModalOpen(false)} />
      )}

      {/* COOKIE CONSENT MODAL — REMOVED.
          Cookie settings now open the unified Trust & Compliance Centre (TCC)
          modal below at the "Cookies" tab. See the TCC component for the
          cookie/tech tables and Accept/Reject/Save consent actions. */}

      {/* ============================================================ */}
      {/* §A.3 — SIMPLIFIED ON-PAGE-OPENING COOKIE STATEMENT          */}
      {/* Opens automatically when the landing page loads. Includes a  */}
      {/* language option (same set as the homepage), a PDPA Act 709   */}
      {/* reference, the cookie consent text, and 3 buttons:           */}
      {/*   • Settings → opens the TCC at the Cookies tab              */}
      {/*   • Only necessary cookie → dismisses with essential-only    */}
      {/*   • Accept all → dismisses with all-categories-accepted      */}
      {/* ============================================================ */}
      {cookieStatementOpen && (
        <CookieStatementModal
          onClose={() => setCookieStatementOpen(false)}
          onOpenSettings={() => {
            setCookieStatementOpen(false);
            setTccView('cookies');
          }}
        />
      )}

      {/* ============================================================ */}
      {/* PRIVACY POLICY SUMMARY MODAL (opens first — §5)             */}
      {/* ============================================================ */}
      {privacyView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setPrivacyView(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-5 pb-3 flex items-center justify-between border-b">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                </div>
                <div>
                  <h3 className="text-sm font-bold">Privacy Policy Statement</h3>
                  <p className="text-[9px] text-muted-foreground">A high-level summary of how we handle your personal information.</p>
                </div>
              </div>
              <button onClick={() => setPrivacyView(null)} className="text-muted-foreground hover:text-foreground text-sm p-1">{'\u2715'}</button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-[10px] leading-relaxed">
              {/* Introduction */}
              <section>
                <h4 className="text-xs font-semibold text-foreground mb-1">Introduction</h4>
                <p className="text-muted-foreground">
                  This Privacy Policy explains how personal information is collected, used, protected and managed when you access and interact with this website and its digital services. The website is designed to operate with minimal personal data collection, while providing appropriate transparency and control over information relating to users.
                </p>
              </section>

              {/* 1. Information We Collect */}
              <section>
                <h4 className="text-xs font-semibold text-foreground mb-1">1. Information We Collect</h4>
                <p className="text-muted-foreground mb-1">Depending on how you interact with the website, information may include:</p>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  <li><strong>Analytics Information</strong> — Aggregated or pseudonymised information such as page views, session duration, browser or device information and approximate location at city or country level, where consent has been provided for analytics technologies.</li>
                  <li><strong>Contact Information</strong> — Personal information voluntarily provided through direct communication or other contact channels, including email address and message content.</li>
                  <li><strong>Cookie and Preference Information</strong> — Records relating to cookie and consent preferences, including selections made through the consent management platform.</li>
                </ul>
              </section>

              {/* 2. Cookies and Similar Technologies */}
              <section>
                <h4 className="text-xs font-semibold text-foreground mb-1">2. Cookies and Similar Technologies</h4>
                <p className="text-muted-foreground">
                  Cookies and similar technologies may be used to support essential website functionality and, where consent is provided, to understand website performance and usage. Users retain control over optional cookie preferences and may update their selections at any time. Categories include <strong>Necessary / Essential Technologies (Always Active)</strong>, <strong>Analytics Technologies (Optional)</strong>, and <strong>Marketing Technologies (Not currently used unless specifically identified and made available for user consent)</strong>.
                </p>
              </section>

              {/* 3. Data Sharing */}
              <section>
                <h4 className="text-xs font-semibold text-foreground mb-1">3. Data Sharing</h4>
                <p className="text-muted-foreground">
                  Personal information is not sold, traded or rented to third parties. Where analytics or other optional technologies are enabled, relevant information may be processed by authorised third-party service providers for purposes such as website performance monitoring, reliability and availability improvement, security monitoring, usage analysis, and service optimisation. Service providers may include cloud or technology providers such as Microsoft Azure Application Insights.
                </p>
              </section>

              {/* 4. Your Data Protection Rights */}
              <section>
                <h4 className="text-xs font-semibold text-foreground mb-1">4. Your Data Protection Rights</h4>
                <p className="text-muted-foreground mb-1">Subject to applicable laws, data retention obligations and organisational requirements, users may have the right to:</p>
                <ul className="list-disc pl-5 space-y-0.5 text-muted-foreground">
                  <li>Request access to personal information relating to them.</li>
                  <li>Request correction of inaccurate or incomplete information.</li>
                  <li>Request deletion of personal information.</li>
                  <li>Withdraw consent for optional cookies or analytics technologies.</li>
                  <li>Object to or restrict certain processing activities.</li>
                  <li>Request further information regarding how their data is processed.</li>
                </ul>
              </section>

              {/* 5. Data Security */}
              <section>
                <h4 className="text-xs font-semibold text-foreground mb-1">5. Data Security</h4>
                <p className="text-muted-foreground mb-1">Appropriate technical and organisational safeguards are implemented to protect personal information against unauthorised access, disclosure, alteration, loss or destruction. Measures may include:</p>
                <ul className="list-disc pl-5 space-y-0.5 text-muted-foreground">
                  <li>HTTPS encryption for information transmitted over networks.</li>
                  <li>Access controls.</li>
                  <li>Security monitoring.</li>
                  <li>Appropriate technical and organisational safeguards.</li>
                  <li>Data retention and information management controls.</li>
                </ul>
              </section>

              {/* 6. Contact and Privacy Enquiries */}
              <section>
                <h4 className="text-xs font-semibold text-foreground mb-1">6. Contact and Privacy Enquiries</h4>
                <p className="text-muted-foreground">
                  Users may contact the relevant organisation or data privacy representative for enquiries relating to this Privacy Policy or to submit a request concerning their personal information. A placeholder contact method is provided within the wireframe and can be configured through the backend.
                </p>
                <div className="mt-2 p-2 bg-muted/30 border rounded text-[9px] text-muted-foreground">
                  <strong>Contact (placeholder — backend-configurable):</strong> privacy@utp.edu.my
                </div>
              </section>

              {/* 7. Updates to This Policy */}
              <section>
                <h4 className="text-xs font-semibold text-foreground mb-1">7. Updates to This Policy</h4>
                <p className="text-muted-foreground">
                  This Privacy Policy may be reviewed and updated periodically to reflect changes in legal, regulatory, technical or operational requirements.
                </p>
                <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded text-[9px] text-amber-800">
                  <strong>Last Updated:</strong> {PRIVACY_POLICY_LAST_UPDATED}
                </div>
              </section>
            </div>

            {/* Two clear actions (§5) */}
            <div className="p-5 pt-3 border-t flex flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                className="text-[10px] flex-1 h-9"
                onClick={() => setPrivacyView('full')}
              >
                View Full Privacy Policy (Modal / PDF)
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] flex-1 h-9"
                onClick={() => {
                  setPrivacyView(null);
                  alert('Wireframe: Navigate to the dedicated Privacy Policy page.');
                }}
              >
                View Privacy Policy Page →
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* FULL PRIVACY POLICY (Modal / PDF-style viewer)               */}
      {/* ============================================================ */}
      {privacyView === 'full' && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setPrivacyView(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-5 pb-3 flex items-center justify-between border-b">
              <div className="flex items-center gap-2">
                <button onClick={() => setPrivacyView('summary')} className="text-muted-foreground hover:text-foreground">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
                </button>
                <h3 className="text-sm font-bold">Full Privacy Policy</h3>
                <Badge variant="secondary" className="text-[8px]">PDF-style viewer · Last Updated: {PRIVACY_POLICY_LAST_UPDATED}</Badge>
              </div>
              <button onClick={() => setPrivacyView(null)} className="text-muted-foreground hover:text-foreground text-sm p-1">{'\u2715'}</button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 prose prose-sm max-w-none text-[10px] leading-relaxed">
              <p className="text-muted-foreground italic">
                [This is a wireframe representation of the full Privacy Policy document. In production, this view presents the complete Privacy Policy text as it would appear in a PDF or modal viewer. The structure mirrors the sections shown in the summary above, with each section expanded to its full legal detail. The content is fully editable through the backend Trust & Compliance Centre administration interface.]
              </p>
              <h4 className="text-xs font-bold mt-4 mb-1">1. Introduction</h4>
              <p className="text-muted-foreground">This Privacy Policy explains how personal information is collected, used, protected and managed when you access and interact with this website and its digital services. The website is designed to operate with minimal personal data collection, while providing appropriate transparency and control over information relating to users.</p>
              <h4 className="text-xs font-bold mt-4 mb-1">2. Information We Collect</h4>
              <p className="text-muted-foreground">Depending on how you interact with the website, information may include Analytics Information, Contact Information, and Cookie and Preference Information. Each is described in detail in the summary view.</p>
              <h4 className="text-xs font-bold mt-4 mb-1">3. Cookies and Similar Technologies</h4>
              <p className="text-muted-foreground">Detailed description of the categories of cookies and similar technologies used, including Necessary / Essential Technologies (always active), Analytics Technologies (optional), and Marketing Technologies (not currently used unless specifically identified).</p>
              <h4 className="text-xs font-bold mt-4 mb-1">4. Data Sharing</h4>
              <p className="text-muted-foreground">Personal information is not sold, traded or rented to third parties. Where analytics or other optional technologies are enabled, relevant information may be processed by authorised third-party service providers.</p>
              <h4 className="text-xs font-bold mt-4 mb-1">5. Your Data Protection Rights</h4>
              <p className="text-muted-foreground">Subject to applicable laws, data retention obligations and organisational requirements, users may have the right to request access, correction, deletion, withdraw consent, object to or restrict processing, and request further information.</p>
              <h4 className="text-xs font-bold mt-4 mb-1">6. Data Security</h4>
              <p className="text-muted-foreground">Appropriate technical and organisational safeguards are implemented, including HTTPS encryption, access controls, security monitoring, and data retention controls.</p>
              <h4 className="text-xs font-bold mt-4 mb-1">7. Contact and Privacy Enquiries</h4>
              <p className="text-muted-foreground">For enquiries relating to this Privacy Policy or to submit a request concerning personal information, users may contact the data privacy representative at privacy@utp.edu.my (placeholder, backend-configurable).</p>
              <h4 className="text-xs font-bold mt-4 mb-1">8. Updates to This Policy</h4>
              <p className="text-muted-foreground">This Privacy Policy may be reviewed and updated periodically. Last Updated: {PRIVACY_POLICY_LAST_UPDATED}.</p>
            </div>
            <div className="p-5 pt-3 border-t flex gap-2">
              <Button variant="outline" className="text-[10px] flex-1 h-9" onClick={() => setPrivacyView('summary')}>← Back to Summary</Button>
              <Button variant="outline" className="text-[10px] flex-1 h-9" onClick={() => alert('Wireframe: Download PDF version of the Privacy Policy.')}>⬇ Download as PDF</Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] flex-1 h-9" onClick={() => { setPrivacyView(null); alert('Wireframe: Navigate to the dedicated Privacy Policy page.'); }}>View Privacy Policy Page →</Button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TRUST & COMPLIANCE CENTRE (Unified modal — §8)               */}
      {/* ============================================================ */}
      {tccView && (
        <TrustComplianceCentre
          initialTab={tccView}
          onClose={() => setTccView(null)}
          onOpenPrivacySummary={() => { setTccView(null); setPrivacyView('summary'); }}
          onOpenCookieSettings={() => setTccView('cookies')}
          cookieCategoryDetails={cookieCategoryDetails}
          cookieServices={cookieServices}
        />
      )}
    </div>
  );
}

/* ============================================================ */
/* §A.3 — COOKIE STATEMENT MODAL                                */
/* Simplified on-page-opening cookie statement. Opens           */
/* automatically when the landing page loads. Includes:         */
/*   • A language option (same set as the homepage)             */
/*   • A reference to PDPA Act 709 (Personal Data Protection    */
/*     Act 2010, Act 709)                                        */
/*   • The full cookie consent text                              */
/*   • 3 buttons: Settings / Only necessary cookie / Accept all  */
/* "Settings" opens the Trust & Compliance Centre at the       */
/* Cookies tab; the other two buttons dismiss the modal.        */
/* ============================================================ */
function CookieStatementModal({
  onClose,
  onOpenSettings,
}: {
  onClose: () => void;
  onOpenSettings: () => void;
}) {
  // Same language set as the homepage language picker (per §A.3).
  const statementLangs = [
    { code: 'bm', label: 'Bahasa Melayu' },
    { code: 'en', label: 'English' },
    { code: 'zh', label: '中文 (Chinese)' },
    { code: 'ar', label: 'العربية (Arabic)' },
    { code: 'ta', label: 'தமிழ் (Indian/Tamil)' },
  ];
  const [langOpen, setLangOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState(statementLangs.find(l => l.code === 'en')!);

  // Language pulse-display — matches footer TCC pattern: after selecting a
  // language, the button shows the language code (e.g. "EN") with a 5-pulse
  // animation for ~5 seconds, then reverts to the globe icon.
  const [langDisplayCode, setLangDisplayCode] = useState<string | null>(null);
  const langPulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startLangDisplay = (code: string) => {
    setLangDisplayCode(code.toUpperCase());
    if (langPulseTimer.current) clearTimeout(langPulseTimer.current);
    langPulseTimer.current = setTimeout(() => setLangDisplayCode(null), 5000);
  };

  // Theme toggle (iOS-style sun/moon) — follows system light/dark
  const themes = [
    { code: 'light', label: 'Light', icon: 'sun' },
    { code: 'dark', label: 'Dark', icon: 'moon' },
    { code: 'system', label: 'Follow System', icon: 'auto' },
  ];
  const [themeOpen, setThemeOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(themes[2]); // default: follow system

  // (i) balloon tooltip for "Only necessary" button — triggered on HOVER
  // over the (i) span INSIDE the Button. The (i) is rendered as a <span>
  // (not a nested <button>) to avoid invalid HTML + hydration errors.
  const [showNecessaryInfo, setShowNecessaryInfo] = useState(false);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header — title + language selector (globe-only, TCC style) + theme toggle + × close */}
        <div className="p-5 pb-3 flex items-center justify-between border-b">
          <div className="flex items-center gap-2 min-w-0">
            {/* Cookie icon */}
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 flex-shrink-0">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-9-9c1.66 0 3 1.34 3 3v1.5a1.5 1.5 0 0 0 1.5 1.5H18a3 3 0 0 1 3 3z" />
                <circle cx="9" cy="10" r="0.5" fill="currentColor" />
                <circle cx="14" cy="14" r="0.5" fill="currentColor" />
                <circle cx="9" cy="15" r="0.5" fill="currentColor" />
              </svg>
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">Cookies, tracking and consent</h3>
              <p className="text-[9px] text-muted-foreground">In accordance with PDPA Act 701 with amendment Act A1727, GDPR, TDDDG, and Art. 49 (1) (a).</p>
            </div>
          </div>

          {/* Right side: language selector (globe-only, TCC style) + theme toggle + × close */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Language selector — matches footer TCC pattern: globe icon,
                but on selection shows the language code (e.g. "EN") for ~5
                seconds with a 5-pulse animation, then reverts to the globe. */}
            <div className="relative">
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
                aria-label="Change language"
                title={`Language: ${selectedLang.label}`}
              >
                {langDisplayCode ? (
                  <span
                    key={langDisplayCode + '-' + Date.now()}
                    className="text-[10px] font-bold text-emerald-600 animate-pulse"
                  >
                    {langDisplayCode}
                  </span>
                ) : (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                )}
              </button>
              {langOpen && (
                <div className="absolute right-0 top-full mt-1 w-52 bg-white border rounded-lg shadow-lg z-50 py-1">
                  {statementLangs.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setSelectedLang(lang);
                        setLangOpen(false);
                        startLangDisplay(lang.code);
                      }}
                      className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center justify-between ${selectedLang.code === lang.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
                    >
                      <span>{lang.label}</span>
                      {selectedLang.code === lang.code && <span className="text-emerald-600">{'\u2713'}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Theme toggle — iOS-style sun/moon icon */}
            <div className="relative">
              <button
                onClick={() => setThemeOpen(!themeOpen)}
                className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
                aria-label="Change theme"
                title={`Theme: ${selectedTheme.label}`}
              >
                {selectedTheme.icon === 'sun' && (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" />
                    <line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                  </svg>
                )}
                {selectedTheme.icon === 'moon' && (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                )}
                {selectedTheme.icon === 'auto' && (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" />
                  </svg>
                )}
              </button>
              {themeOpen && (
                <div className="absolute right-0 top-full mt-1 w-44 bg-white border rounded-lg shadow-lg z-50 py-1">
                  {themes.map(t => (
                    <button
                      key={t.code}
                      onClick={() => { setSelectedTheme(t); setThemeOpen(false); }}
                      className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center gap-2 ${selectedTheme.code === t.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
                    >
                      {t.icon === 'sun' && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>}
                      {t.icon === 'moon' && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>}
                      {t.icon === 'auto' && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" /></svg>}
                      <span>{t.label}</span>
                      {selectedTheme.code === t.code && <span className="ml-auto text-blue-600">{'\u2713'}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
          </div>
        </div>

        {/* Body — cookie statement text (minimal, per user spec) */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 text-[11px] leading-relaxed">
          <p className="text-muted-foreground">
            We use necessary cookies to keep this website secure, accessible and functioning properly.
          </p>
          <p className="text-muted-foreground">
            With your permission, we may also use optional analytics technologies to understand how the website is used and improve your experience with us.
          </p>
          <p className="text-muted-foreground">
            You are in control. You can accept all cookies, continue with necessary cookies only, or review and customise your preferences. You can change your choices at any time through Cookie Settings.
          </p>

          {/* Privacy & Transparency section */}
          <div className="p-3 bg-muted/20 border rounded-lg space-y-1.5">
            <div className="text-[10px] font-semibold text-foreground">Privacy &amp; Transparency</div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Learn how we collect, use, protect, and govern your information with us in our{' '}
              <span onClick={onOpenSettings} className="text-blue-600 cursor-pointer underline">Trust &amp; Compliance Centre</span>
              {' '}(accessible via the footer link — Privacy, Data, &amp; AI)
            </p>
          </div>

          {/* Consent ID */}
          <p className="text-[8px] text-muted-foreground">Consent ID: fff53acfc4ef248184d4e8746346beb543350daee80c688b270ef58dfcb098f8</p>
        </div>

        {/* Footer — 3 buttons. The (i) is rendered INSIDE the "Only necessary"
            Button as a styled <span> (NOT a nested <button> — that would be
            invalid HTML and cause a hydration error). Hovering the (i) span
            triggers the balloon tooltip above the button. Clicking the (i)
            only stops propagation so it does not dismiss the modal. */}
        <div className="p-5 pt-3 border-t flex gap-2 items-center">
          <Button variant="outline" onClick={onOpenSettings} className="text-[10px] flex-1 h-9">
            Settings
          </Button>
          <div className="relative flex-1">
            <Button
              variant="outline"
              onClick={onClose}
              className="text-[10px] w-full h-9 flex items-center justify-center gap-1.5"
            >
              <span>Only necessary</span>
              {/* (i) span INSIDE the Button — hover triggers balloon. */}
              <span
                onMouseEnter={() => setShowNecessaryInfo(true)}
                onMouseLeave={() => setShowNecessaryInfo(false)}
                onClick={(e) => e.stopPropagation()}
                className="w-4 h-4 rounded-full border border-muted-foreground/40 flex items-center justify-center flex-shrink-0 hover:bg-muted/50 bg-white cursor-help"
                title="What are necessary cookies?"
                aria-label="What are necessary cookies?"
              >
                <span className="text-[9px] text-muted-foreground font-bold">i</span>
              </span>
            </Button>
            {/* Balloon tooltip — anchored above the "Only necessary" button. */}
            {showNecessaryInfo && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-[9px] text-blue-900 leading-relaxed shadow-lg z-50">
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-blue-50 border-r border-b border-blue-200 transform rotate-45"></div>
                Necessary technologies support essential functions such as security, accessibility, session management and remembering your privacy preferences. They cannot be disabled through this consent interface.
              </div>
            )}
          </div>
          <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] flex-1 h-9">
            Accept all
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* TRUST & COMPLIANCE CENTRE COMPONENT                          */
/* Unified modal with 6 tabs: Privacy · Data · AI · Security ·  */
/* Cookies · Your Rights.                                       */
/* ============================================================ */
function TrustComplianceCentre({
  initialTab,
  onClose,
  onOpenPrivacySummary,
  onOpenCookieSettings,
  cookieCategoryDetails,
  cookieServices,
}: {
  initialTab: TCCView;
  onClose: () => void;
  onOpenPrivacySummary: () => void;
  onOpenCookieSettings: () => void;
  cookieCategoryDetails: CookieCategoryDetail[];
  // Cookie services list — used by the (i) icon on each cookie row to open the
  // full service detail view (Description, Processing Company, DPO, Data Purposes,
  // Technologies, Data Collected, Legal Basis, Location, Retention, Recipients,
  // Privacy Policy + Cookie Policy links).
  // We use `any[]` here to keep the prop signature simple without exporting a
  // separate service type.
  cookieServices: any[];
}) {
  const [tab, setTab] = useState<TCCView>(initialTab);
  const [expandedCookieCat, setExpandedCookieCat] = useState<string | null>('Essential');

  // (i) icon state — selected service name for the detail modal.
  const [selectedServiceName, setSelectedServiceName] = useState<string | null>(null);
  const detailService = selectedServiceName
    ? cookieServices.find(s => s.name === selectedServiceName)
    : null;

  // Language selector state — same set of languages as the homepage language picker.
  // (BM = Bahasa Melayu, ENG = English, ZH = Chinese, AR = Arabic, TA = Indian/Tamil)
  const tccLangs = [
    { code: 'bm', label: 'Bahasa Melayu' },
    { code: 'en', label: 'English' },
    { code: 'zh', label: '中文 (Chinese)' },
    { code: 'ar', label: 'العربية (Arabic)' },
    { code: 'ta', label: 'தமிழ் (Indian/Tamil)' },
  ];
  const [tccLangOpen, setTccLangOpen] = useState(false);
  const [tccLang, setTccLang] = useState(tccLangs.find(l => l.code === 'en')!);

  // §A.1 — Language pulse: globe-only icon, on selection shows the language
  // code (e.g. "EN") for ~5 seconds with a 5-pulse animation, then reverts
  // to the globe icon. Mirrors the homepage language selector behavior.
  const [tccLangDisplayCode, setTccLangDisplayCode] = useState<string | null>(null);
  const startTccLangDisplay = (code: string) => {
    setTccLangDisplayCode(code.toUpperCase());
    setTimeout(() => setTccLangDisplayCode(null), 5000);
  };

  // Theme toggle (iOS-style sun/moon) — same as cookie statement modal
  const tccThemes = [
    { code: 'light', label: 'Light', icon: 'sun' },
    { code: 'dark', label: 'Dark', icon: 'moon' },
    { code: 'system', label: 'Follow System', icon: 'auto' },
  ];
  const [tccThemeOpen, setTccThemeOpen] = useState(false);
  const [tccTheme, setTccTheme] = useState(tccThemes[2]);

  const tabs: { id: TCCView; label: string }[] = [
    { id: 'privacy', label: 'Privacy' },
    { id: 'data', label: 'Data' },
    { id: 'ai', label: 'AI' },
    { id: 'security', label: 'Security' },
    { id: 'cookies', label: 'Cookies' },
    { id: 'rights', label: 'Your Rights' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col relative" onClick={e => e.stopPropagation()}>
        {/* Header — TCC modal title on the left, language selector + × close on the right */}
        <div className="p-5 pb-3 flex items-center justify-between border-b">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-700 rounded-lg flex items-center justify-center text-white flex-shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold truncate">Trust &amp; Compliance Centre</h3>
              <p className="text-[10px] text-muted-foreground truncate">Trust &amp; Compliance — Understand how we handle your privacy, data and AI.</p>
            </div>
          </div>

          {/* Right side: world-icon language selector (globe-only, with 5-pulse on selection) + × close */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Language selector — globe icon only with 5-pulse language-code display on selection */}
            <div className="relative">
              <button
                onClick={() => setTccLangOpen(!tccLangOpen)}
                className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
                aria-label="Change language"
                title={`Language: ${tccLang.label}`}
              >
                {tccLangDisplayCode ? (
                  <span className="text-[10px] font-bold text-blue-600 animate-pulse">{tccLangDisplayCode}</span>
                ) : (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                )}
              </button>
              {tccLangOpen && (
                <div className="absolute right-0 top-full mt-1 w-52 bg-white border rounded-lg shadow-lg z-50 py-1">
                  {tccLangs.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setTccLang(lang);
                        setTccLangOpen(false);
                        // Trigger the 5-pulse language code display
                        startTccLangDisplay(lang.code);
                      }}
                      className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center justify-between ${tccLang.code === lang.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
                    >
                      <span>{lang.label}</span>
                      {tccLang.code === lang.code && <span className="text-blue-600">{'\u2713'}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* Theme toggle — iOS-style sun/moon icon */}
            <div className="relative">
              <button
                onClick={() => setTccThemeOpen(!tccThemeOpen)}
                className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
                aria-label="Change theme"
                title={`Theme: ${tccTheme.label}`}
              >
                {tccTheme.icon === 'sun' && (<svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>)}
                {tccTheme.icon === 'moon' && (<svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>)}
                {tccTheme.icon === 'auto' && (<svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" /></svg>)}
              </button>
              {tccThemeOpen && (
                <div className="absolute right-0 top-full mt-1 w-44 bg-white border rounded-lg shadow-lg z-50 py-1">
                  {tccThemes.map(t => (
                    <button key={t.code} onClick={() => { setTccTheme(t); setTccThemeOpen(false); }} className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center gap-2 ${tccTheme.code === t.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
                      {t.icon === 'sun' && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>}
                      {t.icon === 'moon' && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>}
                      {t.icon === 'auto' && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" /></svg>}
                      <span>{t.label}</span>
                      {tccTheme.code === t.code && <span className="ml-auto text-blue-600">{'\u2713'}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* × close button */}
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 border-b">
          <div className="flex gap-1 overflow-x-auto">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 text-[11px] border-b-2 transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'border-blue-600 text-blue-600 font-semibold'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 text-[10px] leading-relaxed">

          {/* ===== TAB 1 — PRIVACY (full content from the Privacy Policy spec) ===== */}
          {tab === 'privacy' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-foreground">How we collect, use and protect personal information</h4>
                <p className="text-muted-foreground mt-1">
                  The website is designed to operate with minimal personal data collection, while providing appropriate
                  transparency and control over information relating to users. The full Privacy Policy content is shown below.
                </p>
              </div>

              {/* Privacy Policy Statement — Introduction */}
              <div className="border rounded-lg p-3 bg-muted/10">
                <h5 className="text-[11px] font-semibold text-foreground mb-1">Privacy Policy Statement — Introduction</h5>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  This Privacy Policy explains how personal information is collected, used, protected and managed when
                  you access and interact with this website and its digital services. The website is designed to operate
                  with minimal personal data collection, while providing appropriate transparency and control over
                  information relating to users.
                </p>
              </div>

              {/* 1. Information We Collect */}
              <div className="border rounded-lg p-3">
                <h5 className="text-[11px] font-semibold text-foreground mb-1">1. Information We Collect</h5>
                <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                  Depending on how you interact with the website, information may include:
                </p>
                <ul className="text-[10px] text-muted-foreground space-y-1.5 list-disc pl-5">
                  <li>
                    <strong>Analytics Information</strong> — Aggregated or pseudonymised information such as page views,
                    session duration, browser or device information and approximate location at city or country level,
                    where consent has been provided for analytics technologies.
                  </li>
                  <li>
                    <strong>Contact Information</strong> — Personal information voluntarily provided through direct
                    communication or other contact channels, including email address and message content.
                  </li>
                  <li>
                    <strong>Cookie and Preference Information</strong> — Records relating to cookie and consent
                    preferences, including selections made through the consent management platform.
                  </li>
                </ul>
              </div>

              {/* 2. Cookies and Similar Technologies */}
              <div className="border rounded-lg p-3">
                <h5 className="text-[11px] font-semibold text-foreground mb-1">2. Cookies and Similar Technologies</h5>
                <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                  Cookies and similar technologies may be used to support essential website functionality and, where
                  consent is provided, to understand website performance and usage. Users retain control over optional
                  cookie preferences and may update their selections at any time. The website may use the following
                  categories:
                </p>
                <ul className="text-[10px] text-muted-foreground space-y-1.5 list-disc pl-5">
                  <li>
                    <strong>Necessary / Essential Technologies – Always Active</strong> — Required to support core
                    website functionality, security, accessibility, session management and the storage of user privacy
                    preferences.
                  </li>
                  <li>
                    <strong>Analytics Technologies – Optional</strong> — Used to understand aggregated website usage,
                    performance and reliability in order to improve the user experience and digital services.
                  </li>
                  <li>
                    <strong>Marketing Technologies</strong> — Not currently used unless specifically identified and made
                    available for user consent.
                  </li>
                </ul>
              </div>

              {/* 3. Data Sharing */}
              <div className="border rounded-lg p-3">
                <h5 className="text-[11px] font-semibold text-foreground mb-1">3. Data Sharing</h5>
                <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                  Personal information is not sold, traded or rented to third parties. Where analytics or other optional
                  technologies are enabled, relevant information may be processed by authorised third-party service
                  providers for purposes such as:
                </p>
                <ul className="text-[10px] text-muted-foreground space-y-1 list-disc pl-5">
                  <li>Website performance monitoring.</li>
                  <li>Reliability and availability improvement.</li>
                  <li>Security monitoring.</li>
                  <li>Usage analysis.</li>
                  <li>Service optimisation.</li>
                </ul>
                <p className="text-[10px] text-muted-foreground mt-2 leading-relaxed">
                  Where applicable, service providers may include cloud or technology providers such as
                  <strong> Microsoft Azure Application Insights</strong>.
                </p>
              </div>

              {/* 4. Your Data Protection Rights */}
              <div className="border rounded-lg p-3">
                <h5 className="text-[11px] font-semibold text-foreground mb-1">4. Your Data Protection Rights</h5>
                <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                  Subject to applicable laws, data retention obligations and organisational requirements, users may
                  have the right to:
                </p>
                <ul className="text-[10px] text-muted-foreground space-y-1 list-disc pl-5">
                  <li>Request access to personal information relating to them.</li>
                  <li>Request correction of inaccurate or incomplete information.</li>
                  <li>Request deletion of personal information.</li>
                  <li>Withdraw consent for optional cookies or analytics technologies.</li>
                  <li>Object to or restrict certain processing activities.</li>
                  <li>Request further information regarding how their data is processed.</li>
                </ul>
              </div>

              {/* 5. Data Security */}
              <div className="border rounded-lg p-3">
                <h5 className="text-[11px] font-semibold text-foreground mb-1">5. Data Security</h5>
                <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                  Appropriate technical and organisational safeguards are implemented to protect personal information
                  against unauthorised access, disclosure, alteration, loss or destruction. Measures may include:
                </p>
                <ul className="text-[10px] text-muted-foreground space-y-1 list-disc pl-5">
                  <li>HTTPS encryption for information transmitted over networks.</li>
                  <li>Access controls.</li>
                  <li>Security monitoring.</li>
                  <li>Appropriate technical and organisational safeguards.</li>
                  <li>Data retention and information management controls.</li>
                </ul>
              </div>

              {/* 6. Contact and Privacy Enquiries */}
              <div className="border rounded-lg p-3">
                <h5 className="text-[11px] font-semibold text-foreground mb-1">6. Contact and Privacy Enquiries</h5>
                <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                  Users may contact the relevant organisation or data privacy representative for enquiries relating to
                  this Privacy Policy or to submit a request concerning their personal information. A placeholder
                  contact method is included within the wireframe and can be configured through the backend.
                </p>
                <div className="p-2 bg-muted/30 border rounded text-[10px] text-muted-foreground">
                  <strong>Contact (placeholder — backend-configurable):</strong> privacy@utp.edu.my
                </div>
              </div>

              {/* 7. Updates to This Policy */}
              <div className="border rounded-lg p-3">
                <h5 className="text-[11px] font-semibold text-foreground mb-1">7. Updates to This Policy</h5>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  This Privacy Policy may be reviewed and updated periodically to reflect changes in legal,
                  regulatory, technical or operational requirements.
                </p>
                <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded text-[10px] text-amber-800">
                  <strong>Last Updated:</strong> [Configurable Date — managed via backend]
                </div>
              </div>

              {/* Quick-reference summary cards + Privacy Policy links */}
              <div className="grid md:grid-cols-2 gap-3">
                <div className="border rounded-lg p-3 bg-blue-50/40">
                  <div className="text-[10px] font-semibold mb-1">Privacy Policy Summary</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    Read the high-level Privacy Policy Statement (the summary modal that opens first when a user
                    clicks the &quot;Privacy&quot; link).
                  </p>
                  <Button variant="outline" size="sm" className="text-[9px] h-7 mt-2 w-full" onClick={onOpenPrivacySummary}>
                    View Summary →
                  </Button>
                </div>
                <div className="border rounded-lg p-3 bg-blue-50/40">
                  <div className="text-[10px] font-semibold mb-1">Privacy Policy Links</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    Open the full Privacy Policy in a modal/PDF-style viewer, or navigate to the dedicated
                    Privacy Policy page.
                  </p>
                  <div className="flex flex-col gap-1.5 mt-2">
                    <Button variant="outline" size="sm" className="text-[9px] h-7 w-full" onClick={onOpenPrivacySummary}>
                      View Full Privacy Policy (Modal/PDF)
                    </Button>
                    <Button variant="outline" size="sm" className="text-[9px] h-7 w-full" onClick={() => alert('Wireframe: Navigate to dedicated Privacy Policy page.')}>
                      View Privacy Policy Page →
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===== TAB 2 — DATA ===== */}
          {tab === 'data' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-foreground">How data is accessed, used, shared and controlled</h4>
                <p className="text-muted-foreground mt-1">
                  A high-level transparency statement covering data types, access controls, permitted uses, sharing, retention, and governance. This is a user-friendly overview rather than an overly technical legal document.
                </p>
              </div>
              <div className="space-y-3">
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Types of Data Handled</div>
                  <ul className="text-[9px] text-muted-foreground space-y-0.5 list-disc pl-4">
                    <li><strong>Analytics data</strong> — Aggregated, pseudonymised usage metrics (page views, sessions, device info).</li>
                    <li><strong>Contact data</strong> — Information provided voluntarily via contact channels (name, email, message).</li>
                    <li><strong>Consent data</strong> — Cookie and consent preferences recorded via the consent management platform.</li>
                    <li><strong>Contribution data</strong> — Donation records, campaign participation, alumni profile information (when authenticated).</li>
                  </ul>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Data Access Controls</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    Access to personal information is restricted to authorised personnel with a legitimate business need. Role-based access controls (RBAC) are applied, and access events are logged. Administrative access requires multi-factor authentication (MFA).
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Permitted Uses of Data</div>
                  <ul className="text-[9px] text-muted-foreground space-y-0.5 list-disc pl-4">
                    <li>Operating and securing the platform</li>
                    <li>Processing donations and issuing receipts</li>
                    <li>Responding to user enquiries and requests</li>
                    <li>Aggregated, anonymised reporting on platform usage</li>
                  </ul>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Data Sharing</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    Personal information is not sold, traded or rented. Sharing with third parties is limited to: (a) authorised service providers under data processing agreements, (b) legal compliance, (c) where the user has provided explicit consent.
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Data Retention</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    Personal information is retained only for as long as necessary to fulfil the purposes described in this policy, or as required by applicable laws, regulations and organisational data retention schedules. After the retention period, data is securely deleted or anonymised.
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Data Governance and Management</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    Data handling is governed by internal policies aligned to recognised frameworks (e.g., ISO 27001 controls, PDPA Malaysia). A designated data privacy representative is responsible for overseeing compliance. Regular reviews and audits are conducted.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ===== TAB 3 — AI ===== */}
          {tab === 'ai' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-foreground">How we use AI, what it does and the safeguards we apply</h4>
                <p className="text-muted-foreground mt-1">
                  A high-level AI transparency statement describing where AI is used, its purpose, what information it processes, the role of human oversight, safeguards, and limitations. This content is editable through the backend.
                </p>
              </div>
              <div className="space-y-3">
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Where AI May Be Used</div>
                  <ul className="text-[9px] text-muted-foreground space-y-0.5 list-disc pl-4">
                    <li>AI Chat Assistant — answers donor and admin questions about the platform.</li>
                    <li>Donor prospect screening — assists admins with prioritising outreach.</li>
                    <li>Boilerplate / clause suggestion — assists CRM users with content drafts.</li>
                    <li>Aggregated engagement pattern analysis — surfaces trends in reports.</li>
                  </ul>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Purpose of AI Functionality</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    AI features are designed to enhance user experience, improve operational efficiency, and provide insights — not to make autonomous decisions about individuals without human review.
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Type of Information Processed</div>
                  <ul className="text-[9px] text-muted-foreground space-y-0.5 list-disc pl-4">
                    <li>Anonymous or pseudonymised interaction data (e.g., queries, page views).</li>
                    <li>Donor and campaign metadata for prospect screening.</li>
                    <li>Text content for boilerplate and clause suggestion.</li>
                    <li>AI features do <strong>not</strong> process special category personal data.</li>
                  </ul>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Human Oversight</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    AI does not independently make final decisions affecting donor relationships, financial transactions or legal commitments.
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Purpose of AI Functionality</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    AI features are designed to enhance user experience, improve operational efficiency, provide insights and not to process special category personal data. Controls are applied (anonymisation) to minimise the information made available to AI services.
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Safeguards and Responsible AI Principles</div>
                  <ul className="text-[9px] text-muted-foreground space-y-0.5 list-disc pl-4">
                    <li>Transparency — AI use is disclosed, and users can opt out of optional AI features.</li>
                    <li>Fairness — Models are reviewed to mitigate bias in donor screening.</li>
                    <li>Accountability — AI outputs are logged and attributable to a human reviewer.</li>
                    <li>Privacy — AI processes only the minimum data necessary for each task.</li>
                    <li>Security — AI services are subject to the same security safeguards as the rest of the platform.</li>
                  </ul>
                </div>
                <div className="border rounded-lg p-3 bg-amber-50/50">
                  <div className="text-[10px] font-semibold mb-1">Limitations and Important Considerations</div>
                  <ul className="text-[9px] text-amber-800 space-y-0.5 list-disc pl-4">
                    <li>AI outputs are advisory and may be incomplete or inaccurate.</li>
                    <li>Users should not rely solely on AI-generated content for legal or financial decisions.</li>
                    <li>AI features are continuously improved; behaviour may change over time.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* ===== TAB 4 — SECURITY ===== */}
          {tab === 'security' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-foreground">Technical and organisational measures for security and reliability</h4>
                <p className="text-muted-foreground mt-1">
                  The following measures support the security and reliability of the platform. Wireframe-level content and realistic placeholder details are used where final organisational policies have not yet been confirmed.
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Encryption</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    HTTPS/TLS for all data in transit. Sensitive data at rest is encrypted using industry-standard algorithms (e.g., AES-256). Key management follows organisational policies.
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Access Controls</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    Role-based access control (RBAC) limits administrative and backend access. Multi-factor authentication (MFA) is required for administrative logins. Privileged access events are logged.
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Secure Transmission</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    All user-facing data exchanges occur over HTTPS. Payment and contribution data is processed through PCI-DSS compliant third-party payment gateways; card data is not stored on UTP infrastructure.
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Security Monitoring</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    Cloud and application-level monitoring (e.g., Azure Application Insights, security information and event management) tracks availability, anomalies, and potential security events. Alerts are reviewed by the security team.
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Incident Management</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    Security incidents follow a documented response process: detect, contain, investigate, remediate, and review. Affected users are notified in accordance with applicable legal requirements.
                  </p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-[10px] font-semibold mb-1">Data Retention and Protection</div>
                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                    Data retention schedules align with applicable laws and organisational policies. Personal data is securely deleted or anonymised at the end of its retention period.
                  </p>
                </div>
              </div>
              <div className="p-2 bg-muted/30 rounded text-[8px] text-muted-foreground italic">
                Note: The above measures are wireframe-level descriptions. Final organisational security policies and certifications will be confirmed and reflected through backend administration.
              </div>
            </div>
          )}

          {/* ===== TAB 5 — COOKIES ===== */}
          {tab === 'cookies' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-foreground">Cookie and consent management</h4>
                <p className="text-muted-foreground mt-1">
                  The existing cookie and consent management information has been reorganised into this section. Categories are expandable; each category reveals a detailed table of cookies and technologies. The presentation is powered by the Usercentrics Consent Management Platform.
                </p>
              </div>

              {/* Categories with expandable cookie tables */}
              <div className="space-y-2">
                {cookieCategoryDetails.map(cat => {
                  const isExpanded = expandedCookieCat === cat.key;
                  return (
                    <div key={cat.key} className="border rounded-lg overflow-hidden">
                      <div
                        className="flex items-center justify-between p-3 hover:bg-muted/30 cursor-pointer"
                        onClick={() => setExpandedCookieCat(isExpanded ? null : cat.key)}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <div className="text-xs font-semibold">{cat.label}</div>
                            {cat.alwaysActive && (
                              <Badge variant="secondary" className="text-[7px] bg-emerald-100 text-emerald-700 border-0">Always Active</Badge>
                            )}
                          </div>
                          <div className="text-[9px] text-muted-foreground mt-0.5 leading-relaxed">{cat.description}</div>
                        </div>
                        <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                          {cat.alwaysActive ? (
                            <div className="w-9 h-5 rounded-full relative bg-emerald-500 cursor-default">
                              <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow" />
                              <span className="absolute inset-0 flex items-center justify-center text-[7px] text-white">{'\u2713'}</span>
                            </div>
                          ) : (
                            <div className="w-9 h-5 rounded-full relative bg-gray-200">
                              <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow" />
                              <span className="absolute inset-0 flex items-center justify-center text-[7px] text-gray-400">{'\u2715'}</span>
                            </div>
                          )}
                          <svg className={`w-4 h-4 text-muted-foreground transition-transform ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="border-t bg-muted/10">
                          {cat.cookies.length === 0 ? (
                            <div className="p-3 text-[10px] text-muted-foreground italic">
                              No cookies or technologies currently used in this category.
                            </div>
                          ) : (
                            <table className="w-full text-[9px]">
                              <thead>
                                <tr className="bg-muted/30 text-muted-foreground">
                                  <th className="p-2 text-left font-medium border-r w-8">i</th>
                                  <th className="p-2 text-left font-medium border-r">Cookie / Technology Name</th>
                                  <th className="p-2 text-left font-medium border-r">Domain</th>
                                  <th className="p-2 text-left font-medium border-r">Description</th>
                                  <th className="p-2 text-left font-medium">Expiration</th>
                                </tr>
                              </thead>
                              <tbody>
                                {cat.cookies.map((c, i) => {
                                  // The (i) icon is only shown when the cookie is linked to a
                                  // parent service (via the optional `service` field). Clicking
                                  // it opens the full service detail modal — Description of
                                  // Service, Processing Company, DPO, Data Purposes,
                                  // Technologies Used, Data Collected, Legal Basis, Location
                                  // of Processing, Retention Period, Data Recipients, plus
                                  // Privacy Policy and Cookie Policy links where applicable.
                                  const hasServiceLink = !!(c.service && cookieServices.some(s => s.name === c.service));
                                  return (
                                    <tr key={i} className="border-b last:border-b-0 align-top">
                                      <td className="p-2 text-center border-r">
                                        {hasServiceLink ? (
                                          <button
                                            className="w-5 h-5 rounded-full border border-muted-foreground/30 flex items-center justify-center flex-shrink-0 hover:bg-muted/50"
                                            title={`View service details for ${c.service}`}
                                            aria-label={`View service details for ${c.service}`}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedServiceName(c.service!);
                                            }}
                                          >
                                            <span className="text-[9px] text-muted-foreground font-bold">i</span>
                                          </button>
                                        ) : (
                                          <span className="text-muted-foreground/30">—</span>
                                        )}
                                      </td>
                                      <td className="p-2 font-mono font-medium text-foreground border-r">{c.name}</td>
                                      <td className="p-2 text-muted-foreground border-r">{c.domain}</td>
                                      <td className="p-2 text-muted-foreground leading-relaxed border-r">{c.description}</td>
                                      <td className="p-2 text-muted-foreground whitespace-nowrap">{c.expiration}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t">
                <Button
                  variant="outline"
                  className="text-[10px] flex-1 h-9"
                  onClick={onClose}
                >
                  Save my preferences
                </Button>
                <Button
                  variant="outline"
                  className="text-[10px] flex-1 h-9"
                  onClick={onClose}
                >
                  Reject all
                </Button>
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] flex-1 h-9"
                  onClick={onClose}
                >
                  Accept all
                </Button>
              </div>
              <p className="text-[8px] text-muted-foreground text-center">
                Consent ID: fff53acfc4ef248184d4e8746346beb543350daee80c688b270ef58dfcb098f8
              </p>
            </div>
          )}

          {/* ===== TAB 6 — YOUR RIGHTS ===== */}
          {tab === 'rights' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-foreground">Your data protection rights</h4>
                <p className="text-muted-foreground mt-1">
                  Use the form below to submit a request relating to your personal information. Select the request type and provide the relevant information.
                </p>
              </div>

              <div className="border rounded-lg p-4 space-y-3 bg-muted/20">
                <div>
                  <label className="text-[10px] font-semibold mb-1.5 block">Request Type</label>
                  <div className="grid md:grid-cols-2 gap-2">
                    {[
                      'Request access to my data',
                      'Request correction or amendment of my data',
                      'Request deletion or removal of my data',
                      'Withdraw consent',
                      'Submit another privacy-related enquiry',
                    ].map((opt, i) => (
                      <label key={i} className="flex items-center gap-2 p-2 border rounded-md hover:bg-muted/30 cursor-pointer text-[10px]">
                        <input type="radio" name="requestType" defaultChecked={i === 0} className="w-3.5 h-3.5 accent-blue-600" />
                        <span className="text-foreground">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold mb-1 block">Full Name</label>
                    <Input placeholder="Your full name" className="h-8 text-[10px]" />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold mb-1 block">Email Address</label>
                    <Input type="email" placeholder="your.email@example.com" className="h-8 text-[10px]" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-semibold mb-1 block">Details of Request</label>
                  <textarea
                    placeholder="Please provide the relevant information for your request..."
                    className="w-full border rounded-md p-2 text-[10px] h-20 resize-none"
                  />
                </div>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] h-9 w-full sm:w-auto sm:px-6">
                  Submit Request
                </Button>
              </div>

              {/* Important principle (§8 — Tab 6) */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[9px] text-amber-900 leading-relaxed">
                <strong>Important:</strong> Privacy and data requests are subject to applicable verification, approval, legal requirements, organisational policies and data retention obligations. A request may not result in immediate deletion or amendment where the organisation is required or permitted to retain certain information. Requests are reviewed and assessed before action is taken.
              </div>
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* (i) — Cookie / Service Detail Modal                          */}
        {/* Opened when a user clicks the (i) icon on a cookie row in    */}
        {/* the Cookies tab. Shows the full service description,         */}
        {/* processing company, DPO, data purposes, technologies, data   */}
        {/* collected, legal basis, location, retention, recipients,     */}
        {/* and privacy/cookie policy links.                             */}
        {/* ============================================================ */}
        {detailService && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setSelectedServiceName(null)}
          >
            <div
              className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col relative"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-5 pb-3 flex items-center justify-between border-b">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    onClick={() => setSelectedServiceName(null)}
                    className="text-muted-foreground hover:text-foreground flex-shrink-0"
                    aria-label="Back to cookie list"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
                  </button>
                  <h3 className="text-sm font-bold truncate">{detailService.name}</h3>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge
                    variant={detailService.category === 'Essential' ? 'secondary' : 'outline'}
                    className="text-[9px]"
                  >
                    {detailService.category}
                  </Badge>
                  <button
                    onClick={() => setSelectedServiceName(null)}
                    className="text-muted-foreground hover:text-foreground text-sm p-1"
                    aria-label="Close"
                  >
                    {'\u2715'}
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                <div>
                  <div className="text-[9px] text-muted-foreground font-medium mb-1">Description of Service</div>
                  <div className="text-[11px] text-foreground leading-relaxed">{detailService.description}</div>
                </div>
                <div>
                  <div className="text-[9px] text-muted-foreground font-medium mb-1">Processing Company</div>
                  <div className="text-[11px] text-foreground">{detailService.company}</div>
                </div>
                <div>
                  <div className="text-[9px] text-muted-foreground font-medium mb-1">Data Protection Officer of Processing Company</div>
                  <div className="text-[11px] text-foreground">
                    <span className="text-blue-600 underline cursor-pointer">{detailService.dpo}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[9px] text-muted-foreground font-medium mb-1">Data Purposes</div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {detailService.purposes.map((p: string) => (
                      <span key={p} className="inline-flex items-center px-2.5 py-1 border rounded-full text-[9px] text-muted-foreground bg-white">{p}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] text-muted-foreground font-medium mb-1">Technologies Used</div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {detailService.technologies.map((t: string) => (
                      <span key={t} className="inline-flex items-center px-2.5 py-1 border rounded-full text-[9px] text-muted-foreground bg-white">{t}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] text-muted-foreground font-medium mb-1">Data Collected</div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {detailService.dataCollected.map((d: string) => (
                      <span key={d} className="inline-flex items-center px-2.5 py-1 border rounded-full text-[9px] text-muted-foreground bg-white">{d}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] text-muted-foreground font-medium mb-1">Legal Basis</div>
                  <div className="text-[11px] text-foreground">{detailService.legalBasis}</div>
                </div>
                <div>
                  <div className="text-[9px] text-muted-foreground font-medium mb-1">Location of Processing</div>
                  <div className="text-[11px] text-foreground">{detailService.location}</div>
                </div>
                <div>
                  <div className="text-[9px] text-muted-foreground font-medium mb-1">Retention Period</div>
                  <div className="text-[11px] text-foreground leading-relaxed">{detailService.retention}</div>
                </div>
                <div>
                  <div className="text-[9px] text-muted-foreground font-medium mb-1">Data Recipients</div>
                  <div className="text-[11px] text-foreground">{detailService.recipients}</div>
                </div>
                <div className="flex flex-col gap-1.5 pt-1">
                  {detailService.privacyPolicy && (
                    <a
                      href={detailService.privacyPolicy}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 underline text-[10px] truncate"
                    >
                      Click here to read the privacy policy of the data processor
                      <span className="ml-1 text-muted-foreground no-underline">({detailService.privacyPolicy})</span>
                    </a>
                  )}
                  {detailService.cookiePolicy && (
                    <a
                      href={detailService.cookiePolicy}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 underline text-[10px] truncate"
                    >
                      Click here to read the cookie policy of the data processor
                      <span className="ml-1 text-muted-foreground no-underline">({detailService.cookiePolicy})</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="p-5 pt-3 border-t">
                <Button
                  variant="outline"
                  className="w-full h-9 text-[10px]"
                  onClick={() => setSelectedServiceName(null)}
                >
                  {'\u2190'} Back
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 pt-3 border-t flex items-center justify-between text-[9px] text-muted-foreground">
          <span>Trust &amp; Compliance Centre · Last Updated: [Configurable Date — managed via backend]</span>
          <Button variant="outline" size="sm" className="text-[10px] h-7" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}
