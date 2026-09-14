'use client';

import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNav } from '@/app/page';

/*
 * wf-shared.tsx — shared components used across all front-end wireframe pages.
 *
 * Contains:
 *   - Cookie / technology data (cookieCategoryDetails, cookieServices)
 *   - TrustComplianceCentre modal component
 *   - SharedSiteNav component (public site navigation banner)
 *   - SharedSiteFooter component (with shield + "Privacy Data & AI" link and
 *     cookie icon — both open the TCC modal)
 *
 * The footer embeds its own TCC state, so each front-end page that uses
 * <SharedSiteFooter /> automatically gets the Trust & Compliance Centre
 * modal popup when users click the shield + "Privacy Data & AI" link or
 * the cookie icon.
 */

// Shared set of languages — matches the homepage.
const LANGUAGES = [
  { code: 'bm', label: 'Bahasa Melayu' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文 (Chinese)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ta', label: 'தமிழ் (Indian/Tamil)' },
];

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

  // §Cookie category toggle state — per user spec.
  // Strictly Necessary (Essential) is locked ON (green, greyed out to indicate
  // disabled state); Functional / Analytics / Marketing are toggleable
  // (default OFF = grey, ON = green).
  const [cookieToggleState, setCookieToggleState] = useState<Record<string, boolean>>({
    Essential: true,    // always on, locked
    Functional: false,
    Analytics: false,
    Marketing: false,
  });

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

  // §Theme toggle (iOS-style sun/moon) — mirrors the cookie statement modal
  // theme toggle so all TCC entry points (footer link on any page) have a
  // consistent language + theme control set in the header.
  const tccThemes = [
    { code: 'light', label: 'Light', icon: 'sun' },
    { code: 'dark', label: 'Dark', icon: 'moon' },
    { code: 'system', label: 'Follow System', icon: 'auto' },
  ];
  const [tccThemeOpen, setTccThemeOpen] = useState(false);
  const [tccSelectedTheme, setTccSelectedTheme] = useState(tccThemes[2]);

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

            {/* §Theme toggle — iOS-style sun/moon icon. Mirrors the cookie
                statement modal theme toggle so the TCC has the same set of
                header controls (language + theme) on every page where the
                TCC is opened from the footer. */}
            <div className="relative">
              <button
                onClick={() => setTccThemeOpen(!tccThemeOpen)}
                className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
                aria-label="Change theme"
                title={`Theme: ${tccSelectedTheme.label}`}
              >
                {tccSelectedTheme.icon === 'sun' && (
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
                {tccSelectedTheme.icon === 'moon' && (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                )}
                {tccSelectedTheme.icon === 'auto' && (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" />
                  </svg>
                )}
              </button>
              {tccThemeOpen && (
                <div className="absolute right-0 top-full mt-1 w-44 bg-white border rounded-lg shadow-lg z-50 py-1">
                  {tccThemes.map(t => (
                    <button
                      key={t.code}
                      onClick={() => { setTccSelectedTheme(t); setTccThemeOpen(false); }}
                      className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center gap-2 ${tccSelectedTheme.code === t.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
                    >
                      {t.icon === 'sun' && <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>}
                      {t.icon === 'moon' && <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>}
                      {t.icon === 'auto' && <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" /></svg>}
                      <span>{t.label}</span>
                      {tccSelectedTheme.code === t.code && <span className="ml-auto text-blue-600">{'\u2713'}</span>}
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
                    AI-generated recommendations are reviewed by authorised human operators before action is taken. AI does not autonomously finalise decisions affecting donor relationships, financial transactions, or legal commitments.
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
                  // §Toggle state per category — Strictly Necessary is locked ON
                  // (alwaysActive = true → disabled toggle). Others are clickable.
                  const isOn = cat.alwaysActive ? true : (cookieToggleState[cat.key] ?? false);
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
                          {/* §Status label — small green "On" / grey "Off" text
                              so the toggle's on/off state is visually obvious. */}
                          <span className={`text-[9px] font-semibold ${isOn ? 'text-emerald-700' : 'text-muted-foreground'}`}>
                            {isOn ? 'On' : 'Off'}
                          </span>
                          {cat.alwaysActive ? (
                            /* §Strictly Necessary (alwaysActive) — the toggle is
                               slightly green and greyed out (opacity-70), with the
                               thumb locked in the ON (right) position. The
                               cursor is `not-allowed`. On hover, a small red ✕
                               "cancel" badge appears to the RIGHT of the toggle
                               to signal it cannot be turned off (per user spec
                               "slightly green greyed out mouseover cancel icon"). */
                            <div className="flex items-center gap-1 group">
                              <div
                                className="relative w-10 h-5 rounded-full bg-emerald-500/60 border border-emerald-500/60 opacity-70 cursor-not-allowed"
                                title="Always active — cannot be disabled"
                                aria-label="Always active — cannot be disabled"
                              >
                                {/* Thumb locked in the ON position — uses the same
                                    left-0.5 + translate-x-5 pattern as the interactive
                                    toggle so the visual position matches exactly. */}
                                <span className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transform translate-x-5" />
                              </div>
                              {/* §Hover ✕ badge — only visible when hovering the
                                  locked-ON toggle wrapper. Sits to the right of the
                                  toggle (between the toggle and the chevron). */}
                              <span
                                className="hidden group-hover:inline-block text-[10px] text-red-600 font-bold leading-none"
                                title="Cannot be disabled"
                              >{'\u2715'}</span>
                            </div>
                          ) : (
                            /* §Interactive toggle switch — clickable for the
                               other categories. ON = emerald-500 with thumb on
                               the right, OFF = gray-200 with thumb on the left. */
                            <button
                              type="button"
                              disabled={cat.alwaysActive}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (cat.alwaysActive) return;
                                setCookieToggleState(prev => ({ ...prev, [cat.key]: !prev[cat.key] }));
                              }}
                              aria-label={`Toggle ${cat.label}`}
                              title={`Click to turn ${isOn ? 'off' : 'on'} ${cat.label}`}
                              className={`relative inline-flex items-center w-10 h-5 rounded-full transition-colors flex-shrink-0 border ${
                                isOn
                                  ? 'bg-emerald-500 border-emerald-500 hover:bg-emerald-600 cursor-pointer'
                                  : 'bg-gray-200 border-gray-300 hover:bg-gray-300 cursor-pointer'
                              }`}
                            >
                              {/* Sliding thumb — left-aligned (OFF) or right-aligned (ON) */}
                              <span
                                className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transform transition-transform ${
                                  isOn ? 'translate-x-5' : 'translate-x-0'
                                }`} />
                            </button>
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


/* ============================================================ */
/* SharedSiteNav — public site navigation banner.               */
/* Used across all front-end wireframe pages so they share the  */
/* same navigation as the landing page. Selection is maintained  */
/* (the current screen is highlighted).                          */
/* ============================================================ */
export function SharedSiteNav({ activeScreen }: { activeScreen: string }) {
  const { navigateTo } = useNav();
  const [langOpen, setLangOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState(LANGUAGES.find(l => l.code === 'en')!);
  // Globe-only language toggle with 5-second language-code display (matches homepage §A.1)
  const [langDisplayCode, setLangDisplayCode] = useState<string | null>(null);
  const startLangDisplay = (code: string) => {
    setLangDisplayCode(code.toUpperCase());
    setTimeout(() => setLangDisplayCode(null), 5000);
  };

  // §D — Search button: clicking expands to a search box.
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // §D — Sign-in modal: clicking the person icon opens a prompt with
  // Alumni sign-in (left) and Admin sign-in (right), both using Entra ID SSO.
  const [signInModalOpen, setSignInModalOpen] = useState(false);

  return (
    <div className="border rounded-lg p-3 bg-muted/30">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src="/logo.svg"
            alt="UTP"
            className="h-6 w-auto flex-shrink-0"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden'); }}
          />
          <span className="w-20 h-6 bg-muted rounded flex items-center justify-center text-[10px] text-muted-foreground font-medium hidden">UTP Logo</span>
          <div className="hidden md:flex items-center gap-4">
            {['Education', 'About UTP', 'Partnership', 'Sustainability', 'Alumni'].map(item => {
              const target = item === 'Alumni' ? 'alumni' : 'homepage';
              const isActive = (item === 'Alumni' && activeScreen === 'alumni') ||
                               (item !== 'Alumni' && activeScreen === 'homepage');
              return (
                <span
                  key={item}
                  onClick={() => navigateTo(target)}
                  className={`text-xs cursor-pointer ${isActive ? 'text-emerald-600 font-medium' : 'text-muted-foreground hover:text-foreground'}`}
                >{item}</span>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <Button
            size="sm"
            className={`text-[10px] h-7 ${activeScreen === 'homepage' ? 'bg-emerald-700 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'} hidden sm:inline-flex`}
            onClick={() => navigateTo('homepage')}
          >
            Giving to UTP
          </Button>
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

          {/* §D — Language selector (globe icon only, with 5-pulse on selection).
              Moved next to the search button. */}
          <div className="relative">
            <button
              onClick={() => setLangOpen(!langOpen)}
              className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
              aria-label="Change language"
              title={`Language: ${selectedLang.label}`}
            >
              {langDisplayCode ? (
                <span className="text-[10px] font-bold text-emerald-600 animate-pulse">{langDisplayCode}</span>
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
                {LANGUAGES.map(lang => (
                  <button
                    key={lang.code}
                    onClick={() => { setSelectedLang(lang); setLangOpen(false); startLangDisplay(lang.code); }}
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
    </div>
  );
}

/* ============================================================ */
/* SharedSiteFooter — public site footer.                       */
/* Restructured to a 3-column layout (matches UTP site style):  */
/*   LEFT:   UTP logo + contact info (phone, address)            */
/*   MIDDLE: Quick Links (Give / About / Alumni / Trust)         */
/*   RIGHT:  Connect with UTP — social icons (Facebook,          */
/*           Instagram, X, YouTube, TikTok, LinkedIn)            */
/* Bottom bar: copyright text with sup tags + shield +          */
/* "Privacy, Data & AI" + cookie icon (both open TCC).           */
/* ============================================================ */
export function SharedSiteFooter() {
  const { navigateTo } = useNav();
  // TCC modal state — opens when user clicks the shield + "Privacy Data & AI"
  // link or the cookie icon.
  const [tccView, setTccView] = useState<TCCView>(null);
  // §D — Footer modals: clicking the © Universiti Teknologi PETRONAS link
  // opens the UTP company/CAPE/contact/registrar info modal; "Disclaimer"
  // opens the disclaimer modal; "Whistleblowing" opens the whistleblowing
  // modal.
  const [copyrightModalOpen, setCopyrightModalOpen] = useState(false);
  const [disclaimerModalOpen, setDisclaimerModalOpen] = useState(false);
  const [whistleblowingModalOpen, setWhistleblowingModalOpen] = useState(false);

  // §Cross-component TCC bridge — listens for window CustomEvents so other
  // components on the page (e.g. the homepage's inline cookie modal) can
  // open the footer's TCC modal at a specific tab. Per user spec: "the
  // modal pop-up settings button does not link to the cookie setting tab
  // in the trust and compliance centre" and "the text hyperlink in the
  // modal pop up Trust & Compliance Centre in the privacy and transparency,
  // Cookies, tracking and consent is also not linked to footer TCC".
  // Events:
  //   'open-tcc-cookies'  → open TCC at Cookies tab
  //   'open-tcc-privacy'  → open TCC at Privacy tab
  //   'open-tcc-data'     → open TCC at Data tab
  //   'open-tcc-ai'       → open TCC at AI tab
  //   'open-tcc-security' → open TCC at Security tab
  //   'open-tcc-rights'   → open TCC at Rights tab
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { tab?: TCCView } | undefined;
      const tab = detail?.tab ?? 'cookies';
      setTccView(tab);
    };
    window.addEventListener('open-tcc-cookies', handler as EventListener);
    window.addEventListener('open-tcc-privacy', handler as EventListener);
    window.addEventListener('open-tcc-data',    handler as EventListener);
    window.addEventListener('open-tcc-ai',      handler as EventListener);
    window.addEventListener('open-tcc-security',handler as EventListener);
    window.addEventListener('open-tcc-rights',  handler as EventListener);
    return () => {
      window.removeEventListener('open-tcc-cookies',  handler as EventListener);
      window.removeEventListener('open-tcc-privacy',  handler as EventListener);
      window.removeEventListener('open-tcc-data',     handler as EventListener);
      window.removeEventListener('open-tcc-ai',       handler as EventListener);
      window.removeEventListener('open-tcc-security',  handler as EventListener);
      window.removeEventListener('open-tcc-rights',    handler as EventListener);
    };
  }, []);

  return (
    <>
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
              onClick={() => setTccView('privacy')}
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
              onClick={() => setTccView('cookies')}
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
          "© Universiti Teknologi PETRONAS" link. Shows the full UTP company
          information (CAPE address, contact, registrar approval, copyright). */}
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

      {/* Trust & Compliance Centre modal — embedded in the footer so each
          front-end page that uses SharedSiteFooter gets the TCC popup. The
          onOpenPrivacySummary callback shows a wireframe alert for cross-page
          privacy summary access (the full privacy summary modal is on the
          homepage only). */}
      {tccView && (
        <TrustComplianceCentre
          initialTab={tccView}
          onClose={() => setTccView(null)}
          onOpenPrivacySummary={() => alert('Wireframe: Open the homepage to view the Privacy Policy Summary modal.')}
          onOpenCookieSettings={() => setTccView('cookies')}
          cookieCategoryDetails={cookieCategoryDetails}
          cookieServices={cookieServices}
        />
      )}
    </>
  );
}

/* ============================================================ */
/* FooterInfoModal — opens when the user clicks the            */
/* "© Universiti Teknologi PETRONAS" link. Shows UTP company    */
/* info, CAPE address, contact lines, registrar approval, and  */
/* copyright notice.                                            */
/* Exported so the homepage (and other pages) can reuse it.     */
/* ============================================================ */
export function FooterInfoModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header — standardized icon matching footer link */}
        <div className="p-5 pb-3 flex items-center justify-between border-b">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 flex-shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" />
              </svg>
            </div>
            <h3 className="text-sm font-bold">Company Information</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
        </div>

        {/* Body — UTP company info */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-[11px] leading-relaxed">
          {/* Summary block (shown on the footer copyright line, expanded here) */}
          <div className="p-3 bg-muted/30 rounded-lg">
            <p className="text-muted-foreground">
              <strong>Universiti Teknologi PETRONAS</strong>, Seri Iskandar, Perak
            </p>
            <p className="text-muted-foreground mt-1">
              Tel: <span className="font-mono">1-300-22-8887</span> &middot; Enquiries:{' '}
              <a href="https://utp.microsoftcrmportals.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 underline">UCS Portal</a>
            </p>
            <p className="text-muted-foreground mt-1">
              Approval by Registrar of MOHE: <span className="font-mono">KP(JPS)5195/US/7(9)</span>
            </p>
            <p className="text-muted-foreground mt-1">
              MOHE Registration Certification No: <span className="font-mono">DU003(A)</span>
            </p>
            <p className="text-muted-foreground mt-1">
              Copyright {'\u00a9'} Universiti Teknologi PETRONAS 2026
            </p>
          </div>

          {/* Full registered company info */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-1">Registered Company Information</h4>
            <div className="space-y-1 text-muted-foreground">
              <p><strong>UNIVERSITI TEKNOLOGI PETRONAS</strong></p>
              <p>INSTITUTE OF TECHNOLOGY PETRONAS SDN. BHD.<sup className="ml-0.5">[199501023672(352875-U)]</sup></p>
              <p>Wholly owned subsidiary of PETRONAS</p>
              <p>32610 Seri Iskandar, Perak Darul Ridzuan, Malaysia &middot; Level 8, Permata Sapura, Kuala Lumpur City Centre, 50088 Kuala Lumpur</p>
              <p>Tel: <span className="font-mono">1 300 22 8887</span> &middot; Fax: <span className="font-mono">605-355 4075</span> &middot; Website: <a href="https://www.utp.edu.my" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 underline">www.utp.edu.my</a></p>
            </div>
          </div>

          {/* CAPE block */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-1">CAPE (Kuala Lumpur City Centre)</h4>
            <div className="space-y-1 text-muted-foreground">
              <p>Level 8, Permata Sapura, Kuala Lumpur City Centre, 50088 Kuala Lumpur</p>
              <p>Tel: <span className="font-mono">+605 368 8485</span> / <span className="font-mono">+605 368 7558</span> / <span className="font-mono">+605 368 8183</span></p>
              <p>Hotline: <span className="font-mono">1-300-22-8887</span></p>
            </div>
          </div>

          {/* Email / General Line */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-1">Email &amp; General Line</h4>
            <div className="space-y-1 text-muted-foreground">
              <p>Enquiries / Email: <a href="https://utp.microsoftcrmportals.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 underline">UCS Portal</a></p>
              <p>General Line: as above</p>
            </div>
          </div>

          {/* Registered in */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-1">Registered In</h4>
            <div className="space-y-1 text-muted-foreground">
              <p>Malaysia</p>
              <p>Registered under the Laws of Malaysia &middot; Under Companies Act 2016</p>
            </div>
          </div>

          {/* Leadership — President and Provost */}
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <h4 className="text-xs font-semibold text-foreground mb-1">President</h4>
              <p className="text-muted-foreground">Ir. Mohamed Firouz Asnan</p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-foreground mb-1">Provost</h4>
              <p className="text-muted-foreground">Prof. Dr. Benjamin Colin Cosh</p>
            </div>
          </div>

          {/* §D — A Member of Alliance of Government-Linked Universities.
              Logo placeholder for the Alliance, then 4 university logos
              with their names (UTP, MMU, UNITEN, UNIKL). */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-2">A Member of Alliance of Government-Linked Universities</h4>
            {/* Alliance logo placeholder */}
            <div className="flex items-center justify-center p-3 mb-3 border rounded-lg bg-muted/20">
              <div className="flex flex-col items-center gap-1">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                  <svg className="w-8 h-8 text-muted-foreground/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                </div>
                <div className="text-[9px] text-muted-foreground text-center font-medium">Alliance of Government-Linked Universities</div>
              </div>
            </div>
            {/* 4 member university logos with names */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { code: 'UTP', name: 'Universiti Teknologi PETRONAS' },
                { code: 'MMU', name: 'Multimedia University' },
                { code: 'UNITEN', name: 'Universiti Tenaga Nasional' },
                { code: 'UNIKL', name: 'Universiti Kuala Lumpur' },
              ].map(uni => (
                <div key={uni.code} className="flex flex-col items-center text-center gap-1.5 p-2 border rounded-lg bg-white">
                  {/* University logo placeholder */}
                  <div className="w-14 h-14 rounded-md bg-muted flex items-center justify-center">
                    <span className="text-[10px] font-bold text-muted-foreground">{uni.code}</span>
                  </div>
                  <div className="text-[9px] text-muted-foreground leading-tight">{uni.name}</div>
                </div>
              ))}
            </div>
          </div>

          {/* §D — Accreditation & Recognition.
              4 categories of accreditation bodies that recognise UTP. */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-2">Accreditation &amp; Recognition</h4>
            <div className="space-y-3">
              {/* 1. National Academic & Professional Licensing Bodies */}
              <div className="border rounded-lg p-3 bg-muted/10">
                <div className="text-[10px] font-semibold text-foreground mb-1.5">
                  1. National Academic &amp; Professional Licensing Bodies
                </div>
                <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                  These bodies provide institutional status, programmatic approval, and individual graduate registration pathways:
                </p>
                <ul className="space-y-1.5 text-[10px] text-muted-foreground">
                  <li>
                    <strong>Ministry of Higher Education (MOHE) Malaysia:</strong> Granted UTP official Self-Accreditation Status, empowering the university to internally validate its own non-professional programs.
                  </li>
                  <li>
                    <strong>Malaysian Qualifications Agency (MQA):</strong> Oversees the final listing of all UTP undergraduate and postgraduate degrees on the Malaysian Qualifications Register (MQR).
                  </li>
                  <li>
                    <strong>Board of Engineers Malaysia (BEM):</strong> Recognizes all UTP core engineering degrees through the Engineering Accreditation Council (EAC). UTP holds a direct MoU with BEM for automated graduate e-bulk registrations.
                  </li>
                  <li>
                    <strong>Malaysia Board of Technologists (MBOT):</strong> Evaluates and accredits technology, computing, and applied science degrees for graduate technologist certifications.
                  </li>
                </ul>
              </div>

              {/* 2. International Professional & Academic Bodies */}
              <div className="border rounded-lg p-3 bg-muted/10">
                <div className="text-[10px] font-semibold text-foreground mb-1.5">
                  2. International Professional &amp; Academic Bodies
                </div>
                <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                  These elite global institutions independently benchmark and certify UTP&apos;s specialized programs:
                </p>
                <ul className="space-y-1.5 text-[10px] text-muted-foreground">
                  <li>
                    <strong>The Geological Society of London:</strong> Internationally accredits UTP&apos;s Bachelor of Science (Hons) in Petroleum Geoscience. (UTP was the first university in Southeast Asia to achieve this.)
                  </li>
                  <li>
                    <strong>Royal Society of Chemistry (RSC):</strong> Internationally accredits the Bachelor of Science (Hons) in Applied Chemistry program.
                  </li>
                  <li>
                    <strong>Institute of Asset Management (IAM):</strong> Provides academic program endorsement for UTP asset-related engineering management modules.
                  </li>
                </ul>
              </div>

              {/* 3. Laboratory, Quality Management & Safety Standards */}
              <div className="border rounded-lg p-3 bg-muted/10">
                <div className="text-[10px] font-semibold text-foreground mb-1.5">
                  3. Laboratory, Quality Management &amp; Safety Standards
                </div>
                <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                  These bodies assess UTP&apos;s extensive operational infrastructure, commercial labs, and campus safety standards:
                </p>
                <ul className="space-y-1.5 text-[10px] text-muted-foreground">
                  <li>
                    <strong>Department of Standards Malaysia (Standards Malaysia):</strong> Awards official accreditation to UTP&apos;s central laboratory facilities under ISO/IEC 17025 (Testing and Calibration Competence) and ISO/IEC 17043 (MyPTP Proficiency Testing Provider Scheme).
                  </li>
                  <li>
                    <strong>SIRIM QAS International:</strong> The primary third-party registrar verifying UTP&apos;s conformity to global corporate standards, notably ISO 9001:2015 (Quality Management Systems).
                  </li>
                  <li>
                    <strong>Malaysian Productivity Corporation (MPC):</strong> Evaluates UTP&apos;s laboratory workspaces, awarding them the maximum 5-Star Quality Environment (QE 5.0 / 5S) workplace certification.
                  </li>
                </ul>
              </div>

              {/* 4. Internal Governance Authority */}
              <div className="border rounded-lg p-3 bg-muted/10">
                <div className="text-[10px] font-semibold text-foreground mb-1.5">
                  4. Internal Governance Authority
                </div>
                <ul className="space-y-1.5 text-[10px] text-muted-foreground">
                  <li>
                    <strong>UTP Accreditation Council (UTPAC):</strong> An independent internal board composed of senior academics and external industry experts. Operating under the authority of MOHE&apos;s self-accreditation structure, UTPAC acts as the definitive certification entity for UTP&apos;s postgraduate and non-professional degree pathways.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 pt-3 border-t flex items-center justify-between text-[9px] text-muted-foreground">
          <span>Copyright {'\u00a9'} Universiti Teknologi PETRONAS 2026</span>
          <Button variant="outline" size="sm" className="text-[10px] h-7" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* DisclaimerModal — opens when the user clicks "Disclaimer".  */
/* Shows the responsibility-for-this-website sections:           */
/* Liability for Content, Liability for Links, Copyright Notice.*/
/* Exported so the homepage (and other pages) can reuse it.     */
/* ============================================================ */
export function DisclaimerModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header — standardized icon matching footer link */}
        <div className="p-5 pb-3 flex items-center justify-between border-b">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 flex-shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
            </div>
            <h3 className="text-sm font-bold">Disclaimer — Responsibility for this Website</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-[11px] leading-relaxed">
          {/* Liability for Content */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-1">Liability for Content</h4>
            <p className="text-muted-foreground">
              N.B: This website has been designed with utmost care. Nevertheless, we cannot guarantee the accuracy
              of all services and information contained herein. We assume no liability of any kind for direct or
              indirect damage resulting from the use of this website, unless such liability is compulsory under
              statute law.
            </p>
          </div>

          {/* Liability for Links */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-1">Liability for Links</h4>
            <p className="text-muted-foreground">
              UTP has no influence on the contents of third-party sites that can be accessed from the UTP website
              via hyperlinks and does not assume any responsibility for such contents. It expressly distances
              itself from any unlawful or ambiguous third-party contents.
            </p>
          </div>

          {/* Copyright Notice */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-1">Copyright Notice</h4>
            <p className="text-muted-foreground">
              All content on this website, including text, images, graphics and other materials, is the property of
              Universiti Teknologi PETRONAS and is protected by copyright laws. Unauthorised use of any content from
              this website is prohibited.
            </p>
            <p className="text-muted-foreground mt-2">
              Copyright {'\u00a9'} Universiti Teknologi PETRONAS 2026. All rights reserved.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 pt-3 border-t flex items-center justify-between text-[9px] text-muted-foreground">
          <span>Copyright {'\u00a9'} Universiti Teknologi PETRONAS 2026</span>
          <Button variant="outline" size="sm" className="text-[10px] h-7" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* WhistleblowingModal — opens when the user clicks             */
/* "Whistleblowing". Wireframe-level reporting form for         */
/* whistleblowing concerns.                                     */
/* Exported so the homepage (and other pages) can reuse it.     */
/* ============================================================ */
export function WhistleblowingModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header — standardized icon matching footer link (flag icon) */}
        <div className="p-5 pb-3 flex items-center justify-between border-b">
          <div className="flex items-center gap-2">
            {/* Standardized icon: matches the footer link icon (flag) */}
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 flex-shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                <line x1="4" y1="22" x2="4" y2="15" />
              </svg>
            </div>
            <h3 className="text-sm font-bold">Whistleblowing</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 text-[11px] leading-relaxed">
          <p className="text-muted-foreground">
            UTP is committed to the highest standards of integrity, transparency, and accountability. If you
            are aware of or suspect any misconduct, fraud, corruption, abuse of power, or other wrongdoing
            involving UTP personnel or operations, you may report it through this confidential whistleblowing
            channel.
          </p>
          <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[10px] text-amber-900 leading-relaxed">
            <strong>Confidentiality:</strong> Reports may be submitted anonymously. UTP treats all reports with
            strict confidentiality and prohibits retaliation against any person who reports a concern in good
            faith.
          </div>

          {/* Whistleblowing report form (wireframe) */}
          <div className="space-y-3 pt-2 border-t">
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Report Category</label>
                <select className="w-full h-9 text-[11px] border rounded-md px-2 bg-white">
                  <option>Fraud / Financial Misconduct</option>
                  <option>Corruption / Bribery</option>
                  <option>Abuse of Power / Authority</option>
                  <option>Harassment / Misconduct</option>
                  <option>Safety / Environmental Concern</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Location / Department (optional)</label>
                <input className="w-full h-9 text-[11px] border rounded-md px-2" placeholder="e.g. Finance Department" />
              </div>
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Description of Concern</label>
              <textarea
                placeholder="Please provide a clear and detailed description of the concern, including dates, names (if known), and any supporting evidence."
                className="w-full border rounded-md p-2 text-[11px] h-28 resize-y"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Your Name (optional — leave blank for anonymous)</label>
                <input className="w-full h-9 text-[11px] border rounded-md px-2" placeholder="Optional" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Your Email (optional)</label>
                <input type="email" className="w-full h-9 text-[11px] border rounded-md px-2" placeholder="Optional" />
              </div>
            </div>
            <div className="flex items-center gap-2 p-2 border rounded-md bg-muted/30">
              <input type="checkbox" id="wb-consent" className="w-3.5 h-3.5 accent-amber-600" />
              <label htmlFor="wb-consent" className="text-[10px] text-muted-foreground cursor-pointer">
                I am submitting this report in good faith and the information provided is true to the best of my knowledge.
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 pt-3 border-t flex items-center justify-between gap-2">
          <span className="text-[9px] text-muted-foreground">
            Reports are reviewed by the UTP Integrity &amp; Governance Office.
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="text-[10px] h-8" onClick={onClose}>Cancel</Button>
            <Button size="sm" className="text-[10px] h-8 bg-amber-600 hover:bg-amber-700 text-white" onClick={() => { alert('Wireframe: Whistleblowing report submitted. You will be contacted if you provided contact details.'); onClose(); }}>
              Submit Report
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
