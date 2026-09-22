'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNav } from '@/app/page';

/*
 * WFCompliance — Backend Compliance, Identity & Data Governance
 *
 * The original four tabs (Data Governance · Security & Infra · Identity &
 * Access · Special Features) are preserved verbatim. Two new tabs are added
 * to support the backend administration of privacy & compliance content
 * per §6 of the user spec:
 *
 *   §6.1 — Category-Level Editing  (Privacy, Data, AI, Security, Cookies, Your Rights)
 *   §6.2 — Full Privacy Policy Editing (structured document editing)
 *
 * The backend mirrors the structure used in the frontend Privacy Policy
 * modal and the Trust & Compliance Centre so administrators see the same
 * shape they manage.
 */

interface CookieEntry {
  name: string;
  domain: string;
  description: string;
  expiration: string;
  // Optional link to a CookieService by its `name`. When set, the (i) icon
  // is shown on this cookie row in the frontend TCC, and clicking it opens
  // the full service detail view.
  service?: string;
}

// Full cookie-service definition. This mirrors the `cookieServices` array
// in the frontend Trust & Compliance Centre (wf-homepage.tsx) — so admins
// can edit every field that users see when they click the (i) icon.
interface CookieService {
  name: string;
  category: string; // 'Essential' | 'Functional' | 'Analytics' | 'Marketing'
  locked: boolean;  // always-active services (e.g. Essential)
  description: string;            // Description of Service
  company: string;                // Processing Company
  dpo: string;                     // Data Protection Officer email
  purposes: string[];             // Data Purposes
  technologies: string[];          // Technologies Used
  dataCollected: string[];         // Data Collected
  legalBasis: string;              // Legal Basis
  retention: string;               // Retention Period
  location: string;                // Location of Processing
  recipients: string;              // Data Recipients
  privacyPolicy?: string;          // Privacy Policy URL (optional)
  cookiePolicy?: string;           // Cookie Policy URL (optional)
}

interface ComplianceCategory {
  key: string;
  label: string;
  title: string;
  shortDescription: string;
  detailedContent: string;
  services: string[];
  cookieTable: CookieEntry[];
  links: { label: string; url: string; }[];
  lastUpdated: string;
}

interface PolicySection {
  id: string;
  title: string;
  body: string;
}

const initialCategories: ComplianceCategory[] = [
  {
    key: 'privacy',
    label: 'Privacy',
    title: 'Privacy',
    shortDescription: 'How we collect, use and protect personal information.',
    detailedContent: 'The website operates with minimal personal data collection while providing appropriate transparency and control. Personal information may include analytics information, contact information, and cookie and preference information. Each is described in detail in the summary view.',
    services: ['Usercentrics Consent Management Platform'],
    cookieTable: [],
    links: [
      { label: 'Privacy Policy Summary', url: '#' },
      { label: 'Full Privacy Policy (PDF)', url: '#' },
      { label: 'Dedicated Privacy Policy Page', url: '/privacy' },
    ],
    lastUpdated: '[Configurable Date — managed via backend]',
  },
  {
    key: 'data',
    label: 'Data',
    title: 'Data',
    shortDescription: 'How data is accessed, used, shared and controlled.',
    detailedContent: 'A high-level transparency statement covering types of data handled, data access controls, permitted uses, data sharing, data retention, and governance. Designed to be understandable by non-technical users rather than an overly technical legal document.',
    services: ['Microsoft Azure Application Insights'],
    cookieTable: [
      { name: 'ai_session', domain: 'utpcares360.com', description: 'Azure Application Insights — session telemetry identifier.', expiration: '30 minutes' },
      { name: 'ai_user', domain: 'utpcares360.com', description: 'Azure Application Insights — anonymous user identifier.', expiration: '365 days' },
    ],
    links: [{ label: 'Data Retention Schedule', url: '#' }],
    lastUpdated: '[Configurable Date — managed via backend]',
  },
  {
    key: 'ai',
    label: 'AI',
    title: 'AI',
    shortDescription: 'How we use AI, what it does and the safeguards we apply.',
    detailedContent: 'A high-level AI transparency statement covering where AI may be used, the purpose of AI functionality, the type of information processed, the role of human oversight, safeguards and responsible AI principles, and limitations. Editable through the backend.',
    services: ['UTP Platform AI Assistant', 'CRM Boilerplate Suggestion', 'Prospect Screening Model'],
    cookieTable: [],
    links: [{ label: 'Responsible AI Policy', url: '#' }],
    lastUpdated: '[Configurable Date — managed via backend]',
  },
  {
    key: 'security',
    label: 'Security',
    title: 'Security',
    shortDescription: 'Technical and organisational measures supporting security and reliability.',
    detailedContent: 'Encryption (HTTPS/TLS in transit; AES-256 at rest), role-based access control (RBAC), multi-factor authentication (MFA) for administrators, secure transmission via PCI-DSS compliant payment gateways, security monitoring, incident management, and data retention and protection practices. Wireframe-level placeholder content where final organisational policies have not yet been confirmed.',
    services: ['Azure Application Insights', 'Cloudflare WAF', 'Microsoft Entra ID (SSO)'],
    cookieTable: [
      { name: 'cf_clearance', domain: '.cloudflare.com', description: 'Cloudflare bot protection and security challenge clearance token.', expiration: '30 days' },
    ],
    links: [{ label: 'Security Whitepaper', url: '#' }],
    lastUpdated: '[Configurable Date — managed via backend]',
  },
  {
    key: 'cookies',
    label: 'Cookies',
    title: 'Cookies',
    shortDescription: 'Cookie and consent management information.',
    detailedContent: 'Cookie categories and consent status. Necessary cookies are always active. Analytics cookies are optional. Marketing cookies are not currently used. Users can manage cookie preferences via the Usercentrics consent management platform.',
    services: ['Usercentrics CMP', 'Google Analytics 4', 'Google Tag Manager', 'Microsoft Clarity'],
    cookieTable: [
      { name: 'uc_session', domain: 'utpcares360.com', description: 'Usercentrics consent session identifier.', expiration: 'Session' },
      { name: '_ga', domain: '.utpcares360.com', description: 'Google Analytics — primary visitor identifier (pseudonymised).', expiration: '13 months' },
      { name: 'clarity', domain: '.clarity.ms', description: 'Microsoft Clarity session identifier for heatmap analysis.', expiration: '13 months' },
    ],
    links: [
      { label: 'Cookie Policy', url: '#' },
      { label: 'Manage Cookie Preferences', url: '#' },
    ],
    lastUpdated: '[Configurable Date — managed via backend]',
  },
  {
    key: 'rights',
    label: 'Your Rights',
    title: 'Your Rights',
    shortDescription: 'How users can submit requests relating to their personal information.',
    detailedContent: 'Users can submit requests for: access, correction, deletion, withdrawal of consent, or another privacy-related enquiry. Privacy and data requests are subject to applicable verification, approval, legal requirements, organisational policies and data retention obligations. A request may not result in immediate deletion or amendment where the organisation is required or permitted to retain certain information.',
    services: ['Privacy Request Form (in-app)', 'Data Privacy Representative Mailbox'],
    cookieTable: [],
    links: [{ label: 'Submit a Privacy Request', url: '#' }],
    lastUpdated: '[Configurable Date — managed via backend]',
  },
];

const initialPolicySections: PolicySection[] = [
  { id: 'intro', title: 'Introduction', body: 'This Privacy Policy explains how personal information is collected, used, protected and managed when you access and interact with this website and its digital services. The website is designed to operate with minimal personal data collection, while providing appropriate transparency and control over information relating to users.' },
  { id: 'info-collect', title: '1. Information We Collect', body: 'Depending on how you interact with the website, information may include: Analytics Information (aggregated or pseudonymised), Contact Information (voluntarily provided), and Cookie and Preference Information.' },
  { id: 'cookies', title: '2. Cookies and Similar Technologies', body: 'Cookies and similar technologies may be used to support essential website functionality and, where consent is provided, to understand website performance and usage. Categories include Necessary/Essential (Always Active), Analytics (Optional), and Marketing (Not currently used unless specifically identified).' },
  { id: 'data-sharing', title: '3. Data Sharing', body: 'Personal information is not sold, traded or rented to third parties. Where analytics or other optional technologies are enabled, relevant information may be processed by authorised third-party service providers for purposes such as website performance monitoring, reliability and availability improvement, security monitoring, usage analysis, and service optimisation.' },
  { id: 'rights', title: '4. Your Data Protection Rights', body: 'Subject to applicable laws, data retention obligations and organisational requirements, users may have the right to: request access, request correction, request deletion, withdraw consent, object to or restrict processing, and request further information.' },
  { id: 'security', title: '5. Data Security', body: 'Appropriate technical and organisational safeguards are implemented to protect personal information against unauthorised access, disclosure, alteration, loss or destruction. Measures may include HTTPS encryption, access controls, security monitoring, technical and organisational safeguards, and data retention and information management controls.' },
  { id: 'contact', title: '6. Contact and Privacy Enquiries', body: 'Users may contact the relevant organisation or data privacy representative for enquiries relating to this Privacy Policy or to submit a request concerning their personal information.' },
  { id: 'updates', title: '7. Updates to This Policy', body: 'This Privacy Policy may be reviewed and updated periodically to reflect changes in legal, regulatory, technical or operational requirements.' },
];

const initialSummaryStatement =
  'This Privacy Policy explains how personal information is collected, used, protected and managed when you access and interact with this website and its digital services. The website is designed to operate with minimal personal data collection, while providing appropriate transparency and control over information relating to users.';

const initialPolicyLinks = {
  pdfUrl: '/documents/privacy-policy.pdf',
  pageUrl: '/privacy',
  contactEmail: 'privacy@utp.edu.my',
  lastUpdated: '[Configurable Date — managed via backend]',
};

// Full cookie-services list — mirrors the frontend `cookieServices` array in
// wf-homepage.tsx. Every field here is editable through §6.3 below, so admins
// can manage the full detail view shown when a user clicks the (i) icon on a
// cookie row in the Trust & Compliance Centre.
const initialCookieServices: CookieService[] = [
  {
    name: 'Usercentrics Consent Management Platform',
    category: 'Essential',
    locked: true,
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
    name: 'reCAPTCHA',
    category: 'Functional',
    locked: false,
    description: 'reCAPTCHA is a security service that protects websites from spam and abuse. It uses an advanced risk analysis engine and adaptive challenges.',
    company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
    dpo: 'data-protection@google.com',
    purposes: ['Spam protection', 'Bot detection', 'Form security'],
    technologies: ['Cookie', 'Pixel', 'JavaScript'],
    dataCollected: ['IP address', 'Browser type', 'Referrer URL', 'Mouse movements', 'Time spent on page', 'User interactions'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. f GDPR; § 25 para. 1 s. 1 TTDSG',
    retention: 'Data is automatically deleted after a short period. IP address is anonymised after 9 months.',
    location: 'USA (with EU-US DPF)',
    recipients: 'Google LLC',
  },
  {
    name: 'YouTube Video',
    category: 'Functional',
    locked: false,
    description: 'YouTube is a video hosting platform used to embed video content on this website. Videos are only loaded after explicit consent.',
    company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
    dpo: 'data-protection@google.com',
    purposes: ['Video playback', 'Content delivery'],
    technologies: ['Cookie', 'Pixel', 'JavaScript', 'Local storage'],
    dataCollected: ['IP address', 'Browser information', 'Referrer URL', 'Device information', 'Viewing behaviour', 'Interaction with video player'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; § 25 para. 1 s. 1 TTDSG',
    retention: 'Data is processed for the duration of the video interaction. Cookies are deleted after session or after consent is withdrawn.',
    location: 'USA (with EU-US DPF)',
    recipients: 'Google LLC',
  },
  {
    name: 'Google Analytics',
    category: 'Analytics',
    locked: false,
    description: 'Google Analytics is a web analytics service that measures website traffic and user behaviour. Requires Google Tag Manager to function.',
    company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
    dpo: 'data-protection@google.com',
    purposes: ['Website usage analysis', 'Performance measurement', 'User journey tracking'],
    technologies: ['Cookie', 'Pixel', 'JavaScript'],
    dataCollected: ['IP address (anonymised)', 'Browser type', 'Operating system', 'Referrer URL', 'Pages visited', 'Time on page', 'Device type', 'Screen resolution'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; § 25 para. 1 s. 1 TTDSG',
    retention: 'Data is retained for 14 months. IP address is anonymised after collection.',
    location: 'USA (with EU-US DPF)',
    recipients: 'Google LLC',
  },
  {
    name: 'Google Tag Manager',
    category: 'Analytics',
    locked: false,
    description: 'Google Tag Manager is a tag management system that allows deployment and management of analytics and measurement tags.',
    company: 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland',
    dpo: 'data-protection@google.com',
    purposes: ['Tag management', 'Tracking deployment'],
    technologies: ['Cookie', 'JavaScript', 'Local storage'],
    dataCollected: ['Cookie IDs', 'Page views', 'Click events', 'Form submissions'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; § 25 para. 1 s. 1 TTDSG',
    retention: 'Data is retained for the duration required to manage tags. Maximum 13 months.',
    location: 'USA (with EU-US DPF)',
    recipients: 'Google LLC',
  },
  {
    name: 'Microsoft Clarity',
    category: 'Analytics',
    locked: false,
    description: 'Microsoft Clarity is a user behaviour analytics tool that provides heatmaps, session recordings, and insights into how users interact with the website.',
    company: 'Microsoft Corporation, One Microsoft Way, Redmond, WA 98052, USA',
    dpo: 'dpo@microsoft.com',
    purposes: ['User behaviour analysis', 'Heatmap generation', 'Session recording'],
    technologies: ['Cookie', 'Pixel', 'JavaScript'],
    dataCollected: ['IP address (anonymised)', 'Browser type', 'Device type', 'Screen resolution', 'Mouse movements', 'Click patterns', 'Scroll behaviour', 'Session recordings (no PII)'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; § 25 para. 1 s. 1 TTDSG',
    retention: 'Data is retained for 30 days for session recordings. Aggregate data retained for 13 months.',
    location: 'USA (with EU-US DPF)',
    recipients: 'Microsoft Corporation',
  },
  {
    name: 'AppCast Xcelerates (Stepstone)',
    category: 'Marketing',
    locked: false,
    description: 'This image pixel can be used to determine whether you have reached our website via a job advertisement mediated by AppCast Xcelerates (Stepstone). This serves the billing according to our mediation service provider Stepstone Deutschland GmbH.',
    company: 'Stepstone Deutschland GmbH, Völklinger Straße 1, 40219 Düsseldorf',
    dpo: 'datenschutz@stepstone.de',
    purposes: ['Determine whether a visitor comes to our website via a job advertisement placed by Appcast (Stepstone) (for billing purposes)'],
    technologies: ['Image pixel (conversion pixel)'],
    dataCollected: ['IP address', 'Referrer URL', 'Browser information', 'Date and time of visit'],
    legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR; § 25 para. 1 s. 1 TTDSG',
    retention: 'The personal reference to the data (IP address) is removed immediately after Stepstone collects it by hashing the last octet of the IP address (anonymization).',
    location: 'European Union',
    recipients: 'Stepstone Deutschland GmbH; The Stepstone Group GmbH',
    privacyPolicy: 'https://www.stepstone.de/e-recruiting/en/rechtliches/privacy-policy-for-candidates/',
    cookiePolicy: 'https://www.stepstone.de/e-recruiting/en/rechtliches/legal/cookie-policy/',
  },
];

export function WFCompliance() {
  // §6.1 + §6.2 — Backend administration state
  const [categories, setCategories] = useState<ComplianceCategory[]>(initialCategories);
  const [policySections, setPolicySections] = useState<PolicySection[]>(initialPolicySections);
  const [summaryStatement, setSummaryStatement] = useState(initialSummaryStatement);
  const [policyLinks, setPolicyLinks] = useState(initialPolicyLinks);
  /* §Role state — supports 5 roles per user spec: "create new user
     manager to access manager YUTP manager TAZU and Executives in
     both YUTP and TAZU and Admin." Used in the top header (similar
     to Fund-Raising Ledger) so the welcome banner shows the right
     user name + role-aware subtitle. */
  const [role, setRole] = useState<'Manager YUTP' | 'Manager TAZU' | 'Executive YUTP' | 'Executive TAZU' | 'Admin'>('Manager YUTP');
  const { navigateTo } = useNav();
  const [gearMenuOpen, setGearMenuOpen] = useState(false);
  const roleConfig: Record<string, { name: string; adminId: string; subtitle: string; icon: string }> = {
    'Manager YUTP':    { name: 'Ahmad Wardi',  adminId: 'admin-005', subtitle: 'YUTP Compliance Manager — full access: edit privacy policies, manage cookies, audit logs, identity & access for YUTP donations.', icon: 'purple' },
    'Manager TAZU':    { name: 'Fatimah Yusof', adminId: 'admin-006', subtitle: 'TAZU Compliance Manager — full access: edit privacy policies, manage cookies, audit logs, identity & access for zakat transactions.', icon: 'amber' },
    'Executive YUTP':  { name: 'Sara Ahmad',    adminId: 'admin-001', subtitle: 'YUTP Compliance Officer — view privacy policies, cookie registry, audit logs for YUTP donations.', icon: 'blue' },
    'Executive TAZU':  { name: 'Nurul Aina',    adminId: 'admin-003', subtitle: 'TAZU Compliance Officer — view privacy policies, cookie registry, audit logs for zakat transactions.', icon: 'emerald' },
    'Admin':           { name: 'Hassan Rahman', adminId: 'admin-004', subtitle: 'System Administrator — full access to all compliance, identity & data governance functions across YUTP and TAZU.', icon: 'red' },
  };
  const rc = roleConfig[role];
  const iconColor = rc.icon === 'purple' ? 'text-purple-700' : rc.icon === 'red' ? 'text-red-700' : rc.icon === 'amber' ? 'text-amber-700' : rc.icon === 'emerald' ? 'text-emerald-700' : 'text-blue-700';

  // §6.3 — Cookie services administration state. Every field here is editable
  // through the §6.3 tab; the values mirror the frontend Trust & Compliance
  // Centre (the (i) icon detail view).
  const [cookieServices, setCookieServices] = useState<CookieService[]>(initialCookieServices);
  const [activeServiceName, setActiveServiceName] = useState<string | null>(initialCookieServices[0]?.name ?? null);
  const [expandedServiceName, setExpandedServiceName] = useState<string | null>(initialCookieServices[0]?.name ?? null);

  const [activeCategoryKey, setActiveCategoryKey] = useState('privacy');
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);

  // §6 — Language toggle for editing content in each language. Admins can
  // switch between the same 5 languages used across the site (BM, ENG, ZH,
  // AR, TA) and edit content for the selected language. Each text field
  // in §6.1, §6.2, and §6.3 is edited for the currently-selected language;
  // in production, content is stored per-language-code.
  const LANGS = [
    { code: 'bm', label: 'Bahasa Melayu' },
    { code: 'en', label: 'English' },
    { code: 'zh', label: '中文 (Chinese)' },
    { code: 'ar', label: 'العربية (Arabic)' },
    { code: 'ta', label: 'தமிழ் (Indian/Tamil)' },
  ];
  const [adminLang, setAdminLang] = useState(LANGS.find(l => l.code === 'en')!);
  const [adminLangOpen, setAdminLangOpen] = useState(false);
  const [adminLangDisplayCode, setAdminLangDisplayCode] = useState<string | null>(null);
  const startAdminLangDisplay = (code: string) => {
    setAdminLangDisplayCode(code.toUpperCase());
    setTimeout(() => setAdminLangDisplayCode(null), 5000);
  };

  const activeCategory = categories.find(c => c.key === activeCategoryKey)!;
  const activeService = cookieServices.find(s => s.name === activeServiceName) ?? null;

  const updateCategory = (key: string, patch: Partial<ComplianceCategory>) => {
    setCategories(prev => prev.map(c => c.key === key ? { ...c, ...patch } : c));
  };

  const updateSection = (id: string, patch: Partial<PolicySection>) => {
    setPolicySections(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));
  };

  const addSection = () => {
    const newId = 'section-' + Math.random().toString(36).slice(2, 6);
    setPolicySections(prev => [...prev, { id: newId, title: 'New Section', body: 'Section content...' }]);
    setEditingSectionId(newId);
  };

  const removeSection = (id: string) => {
    setPolicySections(prev => prev.filter(s => s.id !== id));
    if (editingSectionId === id) setEditingSectionId(null);
  };

  // §6.3 — Update a single cookie service by name.
  const updateService = (name: string, patch: Partial<CookieService>) => {
    setCookieServices(prev => prev.map(s => s.name === name ? { ...s, ...patch } : s));
  };

  // §6.3 — Add a new cookie service (with a generated unique name).
  const addService = () => {
    let baseName = 'New Cookie Service';
    let newName = baseName;
    let counter = 1;
    while (cookieServices.some(s => s.name === newName)) {
      counter++;
      newName = `${baseName} ${counter}`;
    }
    const newService: CookieService = {
      name: newName,
      category: 'Analytics',
      locked: false,
      description: 'Description of service.',
      company: 'Processing Company',
      dpo: 'dpo@example.com',
      purposes: [],
      technologies: [],
      dataCollected: [],
      legalBasis: 'Art. 6 para. 1 s. 1 lit. a GDPR',
      retention: 'Retention period description.',
      location: 'European Union',
      recipients: 'Recipient organisations',
    };
    setCookieServices(prev => [...prev, newService]);
    setActiveServiceName(newName);
    setExpandedServiceName(newName);
  };

  // §6.3 — Remove a cookie service. Also clears any cookie-table `service`
  // links that pointed to it in §6.1 (so the (i) icon doesn't try to open a
  // deleted service).
  const removeService = (name: string) => {
    setCookieServices(prev => prev.filter(s => s.name !== name));
    setCategories(prev => prev.map(cat => ({
      ...cat,
      cookieTable: cat.cookieTable.map(c => c.service === name ? { ...c, service: undefined } : c),
    })));
    if (activeServiceName === name) {
      const remaining = cookieServices.filter(s => s.name !== name);
      setActiveServiceName(remaining[0]?.name ?? null);
      setExpandedServiceName(remaining[0]?.name ?? null);
    }
  };

  return (
    <div className="space-y-4">
      {/* §Standardized top navigation header — same single-row pattern
          as the Fund-Raising Ledger. Combines BACK-END badge + title +
          Good morning + Online + date + role dropdown + gear icon
          (with page navigation + audit log + account management).
          Per user spec: "standardise the backend navigation header to
          all related wf-reports, wf-account-management, wf-compliance." */}
      <div className="flex items-center gap-3 flex-wrap border rounded-lg p-3 bg-card">
        {/* §LEFT — BACK-END badge + title */}
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">Compliance, Identity & Data Governance</h2>

        {/* §CENTER — Welcome + Online + date (inline) */}
        <div className="flex items-center gap-2 min-w-0">
          <svg className={`w-4 h-4 flex-shrink-0 ${iconColor}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11v2a4 4 0 0 1-4 4H3"/></svg>
          <span className="text-[12px] font-semibold text-foreground truncate">Good morning, {rc.name}</span>
          <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline">({rc.adminId} · {role})</span>
          <Badge variant="outline" className="text-[10px] bg-white inline-flex items-center gap-1 flex-shrink-0">
            <span className="relative inline-flex items-center justify-center w-1.5 h-1.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping"/>
              <span className="relative inline-flex rounded-full h-1 w-1 bg-emerald-500"/>
            </span>
            Online
          </Badge>
          <Badge variant="outline" className="text-[10px] bg-white flex-shrink-0 hidden md:inline-flex">
            {new Date().toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Badge>
        </div>

        {/* §RIGHT — Role dropdown + Gear icon */}
        <div className="ml-auto flex items-center gap-2">
          <select
            value={role}
            onChange={e=>setRole(e.target.value as 'Manager YUTP' | 'Manager TAZU' | 'Executive YUTP' | 'Executive TAZU' | 'Admin')}
            className="h-8 text-[11px] border rounded-md px-2 bg-white"
            title="Switch user role"
          >
            <option value="Manager YUTP">Manager YUTP</option>
            <option value="Manager TAZU">Manager TAZU</option>
            <option value="Executive YUTP">Executive YUTP</option>
            <option value="Executive TAZU">Executive TAZU</option>
            <option value="Admin">Admin</option>
          </select>
          {/* §Gear icon — standardized dropdown with page navigation +
              audit log + account management */}
          <div className="relative">
            <button type="button" onClick={()=>setGearMenuOpen(o=>!o)} className="p-1.5 border rounded-md hover:bg-muted/40 text-foreground" title="Account menu — navigate, audit log, manage access">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            </button>
            {gearMenuOpen && (
              <div className="absolute right-0 top-full mt-1 z-50 w-72 border rounded-md bg-white shadow-lg" onClick={()=>setGearMenuOpen(false)}>
                <div className="p-3 border-b bg-muted/20">
                  <div className="text-[12px] font-semibold flex items-center gap-1.5">
                    <svg className={`w-3.5 h-3.5 ${iconColor}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                    {rc.name}
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono mt-0.5">{rc.adminId} · {role}</div>
                </div>
                <div className="p-2 border-b">
                  <div className="text-[10px] text-muted-foreground px-1 pb-1">Navigate to</div>
                  <div className="space-y-0.5">
                    <button onClick={()=>navigateTo('ledger')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded flex items-center gap-1.5"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>Fund-Raising Ledger</button>
                    {/* §Audit Log — nested under Fund-Raising Ledger */}
                    <button onClick={()=>navigateTo('ledger')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded flex items-center gap-1.5 pl-5">↳ Audit Log</button>
                    <button onClick={()=>navigateTo('contribution-backend')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded flex items-center gap-1.5"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>Contribution Management</button>
                    {/* §Current page — Compliance & Data Governance (with bookmark) */}
                    <div className="flex items-center gap-0 text-[11px]">
                      <span className="w-1 h-6 bg-blue-500 rounded-l-sm flex-shrink-0"/>
                      <span className="w-full px-2 py-1.5 bg-blue-50 rounded-r flex items-center gap-1.5"><svg className="w-3 h-3 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>Compliance & Data Governance<Badge variant="outline" className="text-[8px] ml-auto border-blue-300 text-blue-700 bg-blue-50">here</Badge></span>
                    </div>
                    <button onClick={()=>navigateTo('reports')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded flex items-center gap-1.5"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 17 9 11 13 15 21 7"/></svg>Reports & Analytics</button>
                    <button onClick={()=>navigateTo('account-management')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded flex items-center gap-1.5"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>Account Management</button>
                  </div>
                </div>
                {/* §Log out */}
                <div className="p-2">
                  <button onClick={()=>{ setGearMenuOpen(false); alert('Wireframe: Log out.'); }} className="w-full text-left px-2 py-1.5 hover:bg-red-50 text-[11px] rounded flex items-center gap-1.5 text-red-600">
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>Log out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* §6 — Language toggle for editing content in each language.
          Admins use this to switch which language they're editing in §6.1,
          §6.2, and §6.3. The selector uses a globe-only icon with the same
          5-pulse language-code display behavior as the rest of the site.
          A prominent "Editing in: [Language]" badge appears at the top of
          each editing tab to remind the admin which language is active. */}
      <div className="flex items-center justify-between p-3 bg-amber-50/40 border border-amber-200 rounded-lg">
        <div className="text-[10px] text-amber-800 leading-relaxed">
          <strong>Multi-language content editing:</strong> Use the language toggle on the right to edit the same content in
          different languages. All text fields in §6.1, §6.2, and §6.3 are stored per-language. The current editing language
          is shown in the badge next to each section heading.
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700">
            Editing in: {adminLang.label}
          </Badge>
          {/* Language selector — globe icon only, with 5-pulse on selection */}
          <div className="relative">
            <button
              onClick={() => setAdminLangOpen(!adminLangOpen)}
              className="flex items-center justify-center w-7 h-7 rounded-md border hover:bg-muted/50 text-muted-foreground"
              aria-label="Change editing language"
              title={`Editing language: ${adminLang.label}`}
            >
              {adminLangDisplayCode ? (
                <span className="text-[10px] font-bold text-amber-600 animate-pulse">{adminLangDisplayCode}</span>
              ) : (
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              )}
            </button>
            {adminLangOpen && (
              <div className="absolute right-0 top-full mt-1 w-52 bg-white border rounded-lg shadow-lg z-50 py-1">
                {LANGS.map(lang => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      setAdminLang(lang);
                      setAdminLangOpen(false);
                      startAdminLangDisplay(lang.code);
                    }}
                    className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center justify-between ${adminLang.code === lang.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
                  >
                    <span>{lang.label}</span>
                    {adminLang.code === lang.code && <span className="text-amber-600">{'\u2713'}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Tabs defaultValue="data-gov" className="w-full">
        <TabsList className="mb-4 w-full justify-start flex-wrap h-auto gap-1">
          {/* Original tabs — preserved as-is */}
          <TabsTrigger value="data-gov" className="text-[10px]">Data Governance (Section D)</TabsTrigger>
          <TabsTrigger value="security" className="text-[10px]">Security & Infra (CS001, GC001)</TabsTrigger>
          <TabsTrigger value="identity" className="text-[10px]">Identity & Access (DP013, CS002)</TabsTrigger>
          <TabsTrigger value="special" className="text-[10px]">Special Features (DP014-016)</TabsTrigger>
          {/* New tabs — §6 backend privacy & compliance content management */}
          <TabsTrigger value="cat-edit" className="text-[10px]">§6.1 Category-Level Editing</TabsTrigger>
          <TabsTrigger value="policy-edit" className="text-[10px]">§6.2 Full Privacy Policy Editing</TabsTrigger>
          <TabsTrigger value="service-edit" className="text-[10px]">§6.3 Cookie Services Management</TabsTrigger>
        </TabsList>

        {/* ============================================================ */}
        {/* TAB 1: Data Governance Decisions — Section D                */}
        {/* ============================================================ */}
        <TabsContent value="data-gov" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Section D — Open Decisions & Confirmed Settings</CardTitle>
              <p className="text-[10px] text-muted-foreground">These decisions must be confirmed before SOW finalisation.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* TAZU Scope */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[9px]">PENDING DECISION</Badge>
                    <h4 className="text-xs font-semibold">TAZU / Zakat Scope</h4>
                  </div>
                  <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700">Legal</Badge>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed">Confirm whether TAZU is limited to Zakat administration (handled in mycareerX, out of scope) or carries non-Zakat endowment activity requiring tracking in this platform. Do not assume TAZU = Zakat.</p>
              </div>

              {/* Zakat Button */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[9px]">CONFIRMED</Badge>
                  <h4 className="text-xs font-semibold">Zakat Button Behaviour</h4>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed">If TAZU/Zakat is excluded: &quot;Pay Zakat&quot; CTA is an <strong>explicit external redirect</strong> to mycareerX — not a native button. Prevents unexplained drop-offs in admin funnel reporting.</p>
                <div className="flex items-center gap-2 p-2 bg-amber-50 border border-amber-200 rounded text-[9px]">
                  <span className="text-amber-700">⚠️</span>
                  <span className="text-amber-800">Native-looking Zakat button = broken funnel analytics (successful payments counted as drop-offs)</span>
                </div>
              </div>

              {/* PDPA Default */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700">PENDING — LEGAL DECISION</Badge>
                  <h4 className="text-xs font-semibold">PDPA Default Disclosure</h4>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed">Default for donor name visibility: abbreviated/anonymised unless donor opts in, OR full name unless opted out? This is a <strong>Legal decision on consent default</strong>, not an engineering default.</p>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="border rounded-md p-3 text-center text-[10px] cursor-pointer hover:bg-muted/50">
                    <div className="font-semibold">Option A</div>
                    <div className="text-muted-foreground">Default: Anonymous</div>
                    <div className="text-[9px]">Opt-in for full name</div>
                  </div>
                  <div className="border-2 border-emerald-400 rounded-md p-3 text-center text-[10px] bg-emerald-50/30 cursor-pointer">
                    <div className="font-semibold">Option B</div>
                    <div className="text-muted-foreground">Default: Full Name</div>
                    <div className="text-[9px]">Opt-out for anonymity</div>
                  </div>
                </div>
              </div>

              {/* Data Residency — GC018 */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[9px] border-red-300 text-red-700">REQUIRED — WRITTEN CONFIRMATION</Badge>
                  <h4 className="text-xs font-semibold">GC018 — Data Residency</h4>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed">TR001 permits SaaS/PaaS hosting. CS001 invokes PETRONAS Cybersecurity Framework. This addendum requires <strong>explicit written confirmation</strong> of where donor and payment data physically resides.</p>
                <div className="grid md:grid-cols-3 gap-2 mt-2">
                  {['Donor PII Data', 'Payment Transaction Data', 'Campaign & Content Data'].map(d => (
                    <div key={d} className="border rounded-md p-2 text-center">
                      <div className="text-[10px] font-medium">{d}</div>
                      <div className="text-[9px] text-muted-foreground mt-1">Physical location: [TBD]</div>
                      <Badge variant="outline" className="text-[8px] mt-1">Pending confirmation</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 2: Security & Infrastructure                            */}
        {/* ============================================================ */}
        <TabsContent value="security" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">GC001 — Secure Communications & Cryptographic Readiness</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                <div className="border rounded-lg p-3 space-y-2">
                  <h4 className="text-[11px] font-semibold">SSL/TLS Encryption</h4>
                  <div className="space-y-1 text-[10px] text-muted-foreground">
                    <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> NIST-compliant TLS 1.3</div>
                    <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Wildcard subdomain cert: *.utp.edu.my</div>
                    <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Automated cert replacement on key rotation</div>
                  </div>
                </div>
                <div className="border rounded-lg p-3 space-y-2">
                  <h4 className="text-[11px] font-semibold">Post-Quantum Cryptography (PQC)</h4>
                  <div className="space-y-1 text-[10px] text-muted-foreground">
                    <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-amber-500" /> PQC readiness: Technology monitoring</div>
                    <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-muted" /> Migration path planned (standards pending)</div>
                    <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-muted" /> Crypto-agile key management architecture</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">CS001 · CS003 · CS005 — Cybersecurity Compliance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { id: 'CS001', title: 'Regulatory Compliance', items: ['GDPR', 'PDPA', 'PETRONAS CSF'], status: 'active' },
                  { id: 'CS003', title: 'Secure Development', items: ['Secure coding', 'Hardening', 'Security headers'], status: 'active' },
                  { id: 'CS004', title: 'Backup & Recovery', items: ['Daily auto-backup', 'RPO/RTO defined', 'DR tested 6-monthly'], status: 'active' },
                  { id: 'CS005', title: 'Penetration Testing', items: ['3rd-party pen test', 'Pre-launch critical fix', 'Periodic re-test'], status: 'active' },
                ].map(c => (
                  <div key={c.id} className="border rounded-lg p-3">
                    <div className="flex items-center gap-1 mb-2">
                      <Badge variant="outline" className="text-[8px] font-mono">{c.id}</Badge>
                    </div>
                    <h4 className="text-[10px] font-semibold mb-2">{c.title}</h4>
                    <div className="space-y-1">
                      {c.items.map(item => (
                        <div key={item} className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
                          <div className="w-1 h-1 rounded-full bg-emerald-500" />{item}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* GC002 OneUptime */}
          <Card className="border-dashed">
            <CardContent className="p-4">
              <h4 className="text-xs font-semibold mb-2">GC002 — Platform Monitoring (OneUptime-opensource)</h4>
              <p className="text-[10px] text-muted-foreground">Centralised monitoring for: Website, APIs, Payment Integrations, Database, CDN, Email Services. Automated alerts, SLA tracking, incident management.</p>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mt-3">
                {['Website', 'APIs', 'Payments', 'Database', 'CDN', 'Email'].map(s => (
                  <div key={s} className="border rounded-md p-2 text-center">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 mx-auto mb-1" />
                    <div className="text-[9px]">{s}</div>
                    <div className="text-[8px] text-emerald-600">Operational</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 3: Identity & Access                                     */}
        {/* ============================================================ */}
        <TabsContent value="identity" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Identity System — No Duplicate Store</CardTitle>
              <p className="text-[10px] text-muted-foreground">Section D — Alumni sign-in reuses Microsoft Entra ID (BR011-10, DP013). Two identity stores defeats GC011&apos;s anti-duplication goal.</p>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="border-2 border-emerald-400 rounded-lg p-4 bg-emerald-50/30">
                  <h4 className="text-xs font-semibold text-emerald-800">Single Identity Architecture</h4>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2 text-[10px]">
                      <div className="w-8 h-8 bg-emerald-200 rounded flex items-center justify-center text-[8px] font-bold">IDP</div>
                      <span>Microsoft Entra ID (Azure AD)</span>
                    </div>
                    <div className="ml-10 border-l-2 border-emerald-300 pl-3 space-y-1.5">
                      <div className="text-[10px]">→ Alumni Portal (BR011-10)</div>
                      <div className="text-[10px]">→ Donation Platform (DP017)</div>
                      <div className="text-[10px]">→ Admin Dashboard (CS002 RBAC)</div>
                      <div className="text-[10px]">→ CMS Content Editors (BR003)</div>
                    </div>
                  </div>
                </div>
                <div className="border-2 border-red-200 rounded-lg p-4 bg-red-50/30">
                  <h4 className="text-xs font-semibold text-red-800">Anti-Pattern: Duplicate Store</h4>
                  <div className="mt-3 text-[10px] text-red-700 space-y-1">
                    <p>❌ Separate alumni login = data duplication</p>
                    <p>❌ Separate admin credentials = audit gaps</p>
                    <p>❌ Cannot reconcile donor identity across systems</p>
                    <p className="font-semibold">Result: GC011 &quot;avoiding data duplication&quot; is defeated</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* DP013 PDPA Contact List */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">DP013 — PDPA-Compliant Contact List & Suppression</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                <div className="border rounded-lg p-3 space-y-2 text-[10px]">
                  <h4 className="text-[11px] font-semibold">Name Display Defaults</h4>
                  <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-amber-500" /><span>Pending Legal decision (Section D)</span></div>
                  <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /><span>Full-name communication authorisation tracked</span></div>
                  <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /><span>Full list expunction on request supported</span></div>
                </div>
                <div className="border rounded-lg p-3 space-y-2 text-[10px]">
                  <h4 className="text-[11px] font-semibold">Suppression & Consent</h4>
                  <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /><span>Communication preferences respected</span></div>
                  <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /><span>GC013: Targeted outreach only with consent</span></div>
                  <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /><span>DP011: Re-engagement invitations to opted-in groups</span></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 4: Special Features — DP014, DP015, DP016               */}
        {/* ============================================================ */}
        <TabsContent value="special" className="space-y-4">
          {/* DP014 Anti-Phishing Honeypot */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm">DP014 — Anti-Phishing Honeypot</CardTitle>
                  <p className="text-[10px] text-muted-foreground">Decoy subdomain with plausible names/contacts to flag phishing attempts against donor contact list.</p>
                </div>
                <Badge variant="outline" className="text-[9px] border-red-300 text-red-700">Security Ops Asset</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-[9px] text-red-800">
                <strong>Critical:</strong> Ownership and monitoring must sit with UTP&apos;s cybersecurity function, NOT the CRM/web vendor. Built-once-and-orphaned honeypots are useless.
              </div>
              <div className="grid md:grid-cols-3 gap-2">
                <div className="border rounded-md p-3 text-center">
                  <div className="text-[10px] font-semibold">Decoy Subdomain</div>
                  <code className="text-[9px] text-muted-foreground">donors.utp.edu.my</code>
                  <div className="text-[8px] text-muted-foreground mt-1">Plausible decoy contacts</div>
                </div>
                <div className="border rounded-md p-3 text-center">
                  <div className="text-[10px] font-semibold">Alert Mechanism</div>
                  <div className="text-[8px] text-muted-foreground mt-1">Any email to decoy = phishing flag</div>
                </div>
                <div className="border rounded-md p-3 text-center">
                  <div className="text-[10px] font-semibold">Monitoring Owner</div>
                  <div className="text-[8px] text-muted-foreground mt-1">UTP Cybersecurity (not vendor)</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* DP015 Major Gift Escalation */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">DP015 — Major-Gift Escalation Threshold</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-emerald-300 rounded-lg p-4 bg-emerald-50/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-semibold">Threshold: RM 50,000 (adjustable)</h4>
                    <p className="text-[10px] text-muted-foreground">Donors who consent to contact AND whose engagement exceeds this threshold are escalated.</p>
                  </div>
                  <Badge variant="outline" className="text-[9px] font-mono">GC019: KYC-AML</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  <div className="border rounded-md px-2 py-1 bg-white">1. Flagged: ≥ RM 50K</div>
                  <span>→</span>
                  <div className="border rounded-md px-2 py-1 bg-white">2. KYC-AML Check</div>
                  <span>→</span>
                  <div className="border rounded-md px-2 py-1 bg-white">3. Personalised Letter</div>
                  <span>→</span>
                  <div className="border rounded-md px-2 py-1 bg-white">4. Personal Call</div>
                  <span>→</span>
                  <div className="border rounded-md px-2 py-1 bg-white">5. Thank-You Call</div>
                </div>
                <p className="text-[9px] text-muted-foreground">Gates a compliance/KYC-AML check (GC019), not just personal outreach.</p>
              </div>
            </CardContent>
          </Card>

          {/* DP016 Cultural Diversity */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">DP016 — Cultural Diversity Grant Support</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[10px] text-muted-foreground leading-relaxed">Under Grants / Student Affairs: raising representation of underrepresented students and faculty, compensatory education, co-curricular participation, and campus-culture initiatives — tracked as a distinct grant-support type.</p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* §6.1 — CATEGORY-LEVEL EDITING (NEW TAB)                      */}
        {/* ============================================================ */}
        <TabsContent value="cat-edit" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <CardTitle className="text-sm">§6.1 — Category-Level Editing</CardTitle>
                  <p className="text-[10px] text-muted-foreground">Edit content by category. Each category supports title, short description, detailed content, relevant services/technologies, cookie/technology tables (where applicable), links and references, and last-updated date. These values feed the frontend Trust &amp; Compliance Centre.</p>
                </div>
                {/* §6 — Editing-in-language badge */}
                <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700 flex-shrink-0">
                  Editing in: {adminLang.label}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Category picker */}
              <div className="flex flex-wrap gap-1.5">
                {categories.map(c => (
                  <button
                    key={c.key}
                    onClick={() => setActiveCategoryKey(c.key)}
                    className={`px-3 py-1.5 text-[10px] border rounded-md transition-colors ${
                      activeCategoryKey === c.key ? 'bg-amber-600 text-white border-amber-600 font-medium' : 'bg-white text-muted-foreground border-muted-foreground/30 hover:bg-muted/50'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <Separator />

              {/* Editable fields for the active category */}
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Title</label>
                  <Input
                    value={activeCategory.title}
                    onChange={e => updateCategory(activeCategoryKey, { title: e.target.value })}
                    className="h-9 text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Short Description</label>
                  <Input
                    value={activeCategory.shortDescription}
                    onChange={e => updateCategory(activeCategoryKey, { shortDescription: e.target.value })}
                    className="h-9 text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Detailed Content</label>
                  <textarea
                    value={activeCategory.detailedContent}
                    onChange={e => updateCategory(activeCategoryKey, { detailedContent: e.target.value })}
                    className="w-full border rounded-md p-2 text-[11px] h-28 resize-y leading-relaxed"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Relevant Services or Technologies (one per line)</label>
                  <textarea
                    value={activeCategory.services.join('\n')}
                    onChange={e => updateCategory(activeCategoryKey, { services: e.target.value.split('\n').map(s => s.trim()).filter(Boolean) })}
                    className="w-full border rounded-md p-2 text-[11px] h-20 resize-y"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {activeCategory.services.map(s => (
                      <Badge key={s} variant="outline" className="text-[8px]">{s}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">
                    Cookie or Technology Table
                    <span className="ml-1 text-[8px] text-blue-600">
                      (use the &quot;Service link&quot; column to connect a row to a service managed in §6.3 — this enables the (i) icon in the frontend)
                    </span>
                  </label>
                  {activeCategory.cookieTable.length === 0 ? (
                    <div className="text-[9px] text-muted-foreground italic p-2 border rounded-md bg-muted/10">
                      No cookie table for this category. Add rows below to enable.
                    </div>
                  ) : (
                    <div className="border rounded-md overflow-x-auto">
                      <table className="w-full text-[9px]">
                        <thead>
                          <tr className="bg-muted/30 text-muted-foreground">
                            <th className="p-1.5 text-left font-medium border-r">Cookie / Technology Name</th>
                            <th className="p-1.5 text-left font-medium border-r">Domain</th>
                            <th className="p-1.5 text-left font-medium border-r">Description</th>
                            <th className="p-1.5 text-left font-medium border-r">Expiration</th>
                            <th className="p-1.5 text-left font-medium border-r">Service link</th>
                            <th className="p-1.5 text-center font-medium">Remove</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeCategory.cookieTable.map((c, i) => (
                            <tr key={i} className="border-t align-top">
                              <td className="p-1.5 font-mono border-r">
                                <input
                                  value={c.name}
                                  onChange={e => {
                                    const next = [...activeCategory.cookieTable];
                                    next[i] = { ...next[i], name: e.target.value };
                                    updateCategory(activeCategoryKey, { cookieTable: next });
                                  }}
                                  className="w-full bg-transparent text-[9px] outline-none"
                                />
                              </td>
                              <td className="p-1.5 border-r">
                                <input
                                  value={c.domain}
                                  onChange={e => {
                                    const next = [...activeCategory.cookieTable];
                                    next[i] = { ...next[i], domain: e.target.value };
                                    updateCategory(activeCategoryKey, { cookieTable: next });
                                  }}
                                  className="w-full bg-transparent text-[9px] outline-none"
                                />
                              </td>
                              <td className="p-1.5 border-r">
                                <input
                                  value={c.description}
                                  onChange={e => {
                                    const next = [...activeCategory.cookieTable];
                                    next[i] = { ...next[i], description: e.target.value };
                                    updateCategory(activeCategoryKey, { cookieTable: next });
                                  }}
                                  className="w-full bg-transparent text-[9px] outline-none"
                                />
                              </td>
                              <td className="p-1.5 border-r">
                                <input
                                  value={c.expiration}
                                  onChange={e => {
                                    const next = [...activeCategory.cookieTable];
                                    next[i] = { ...next[i], expiration: e.target.value };
                                    updateCategory(activeCategoryKey, { cookieTable: next });
                                  }}
                                  className="w-full bg-transparent text-[9px] outline-none"
                                />
                              </td>
                              <td className="p-1.5 border-r">
                                {/* Service link dropdown — populated from §6.3 services */}
                                <select
                                  value={c.service ?? ''}
                                  onChange={e => {
                                    const next = [...activeCategory.cookieTable];
                                    const newService = e.target.value || undefined;
                                    next[i] = { ...next[i], service: newService };
                                    updateCategory(activeCategoryKey, { cookieTable: next });
                                  }}
                                  className="w-full bg-white text-[9px] border rounded px-1 py-0.5 outline-none"
                                >
                                  <option value="">— (no service link)</option>
                                  {cookieServices.map(s => (
                                    <option key={s.name} value={s.name}>{s.name}</option>
                                  ))}
                                </select>
                                {c.service && (
                                  <div className="text-[7px] text-blue-600 mt-0.5 leading-tight">
                                    (i) icon enabled
                                  </div>
                                )}
                              </td>
                              <td className="p-1.5 text-center">
                                <button
                                  onClick={() => {
                                    const next = activeCategory.cookieTable.filter((_, idx) => idx !== i);
                                    updateCategory(activeCategoryKey, { cookieTable: next });
                                  }}
                                  className="text-red-500 hover:text-red-700 text-[12px]"
                                  title="Remove row"
                                >
                                  ×
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-[9px] h-7 mt-1.5"
                    onClick={() => {
                      const next = [...activeCategory.cookieTable, { name: 'new_cookie', domain: 'utpcares360.com', description: 'Description', expiration: 'Session' }];
                      updateCategory(activeCategoryKey, { cookieTable: next });
                    }}
                  >
                    + Add Cookie Row
                  </Button>
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Links and References</label>
                  <div className="space-y-1.5">
                    {activeCategory.links.map((link, i) => (
                      <div key={i} className="flex gap-2">
                        <Input
                          value={link.label}
                          onChange={e => {
                            const next = [...activeCategory.links];
                            next[i] = { ...next[i], label: e.target.value };
                            updateCategory(activeCategoryKey, { links: next });
                          }}
                          placeholder="Link label"
                          className="h-8 text-[10px] flex-1"
                        />
                        <Input
                          value={link.url}
                          onChange={e => {
                            const next = [...activeCategory.links];
                            next[i] = { ...next[i], url: e.target.value };
                            updateCategory(activeCategoryKey, { links: next });
                          }}
                          placeholder="URL"
                          className="h-8 text-[10px] flex-1"
                        />
                        <button
                          onClick={() => updateCategory(activeCategoryKey, { links: activeCategory.links.filter((_, idx) => idx !== i) })}
                          className="text-red-500 hover:text-red-700 px-2"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-[9px] h-7"
                      onClick={() => updateCategory(activeCategoryKey, { links: [...activeCategory.links, { label: 'New Link', url: '#' }] })}
                    >
                      + Add Link
                    </Button>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Last Updated Date</label>
                  <Input
                    value={activeCategory.lastUpdated}
                    onChange={e => updateCategory(activeCategoryKey, { lastUpdated: e.target.value })}
                    className="h-9 text-[11px]"
                    placeholder="[Configurable Date — managed via backend]"
                  />
                  <p className="text-[9px] text-muted-foreground mt-1">
                    Do not hard-code the previous date of 2 January 2025 — the date should be manageable through the backend.
                  </p>
                </div>
                <div className="flex gap-2 pt-2 border-t">
                  <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white text-[10px]">
                    Save &amp; Publish Category
                  </Button>
                  <Button size="sm" variant="outline" className="text-[10px]">
                    Preview on Frontend
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* §6.2 — FULL PRIVACY POLICY EDITING (NEW TAB)                */}
        {/* ============================================================ */}
        <TabsContent value="policy-edit" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <CardTitle className="text-sm">§6.2 — Full Privacy Policy Editing</CardTitle>
                  <p className="text-[10px] text-muted-foreground">Edit the complete Privacy Policy as a structured document. Add or remove sections, update the summary statement, update the full Privacy Policy, update links to the PDF or dedicated Privacy Policy page, update contact information, and update the &quot;Last Updated&quot; date.</p>
                </div>
                {/* §6 — Editing-in-language badge */}
                <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700 flex-shrink-0">
                  Editing in: {adminLang.label}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Privacy Policy Summary Statement</label>
                <textarea
                  value={summaryStatement}
                  onChange={e => setSummaryStatement(e.target.value)}
                  className="w-full border rounded-md p-2 text-[11px] h-20 resize-y leading-relaxed"
                />
                <p className="text-[9px] text-muted-foreground mt-1">
                  This is the high-level summary shown first when a user clicks the Privacy Policy link (§5).
                </p>
              </div>

              <Separator />

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] text-muted-foreground font-medium">Privacy Policy Sections</label>
                  <Button size="sm" variant="outline" className="text-[9px] h-7" onClick={addSection}>+ Add Section</Button>
                </div>

                <div className="space-y-2">
                  {policySections.map(section => (
                    <div key={section.id} className={`border rounded-md p-3 ${editingSectionId === section.id ? 'border-amber-400 bg-amber-50/30' : 'border-muted-foreground/20'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 flex-1">
                          <span className="text-[10px] text-muted-foreground font-mono">#{section.id}</span>
                          <input
                            value={section.title}
                            onChange={e => updateSection(section.id, { title: e.target.value })}
                            className="flex-1 text-[11px] font-semibold bg-transparent border-b border-transparent focus:border-amber-400 outline-none px-1"
                          />
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => setEditingSectionId(editingSectionId === section.id ? null : section.id)}
                            className="text-[9px] px-2 py-1 border rounded hover:bg-muted/50"
                          >
                            {editingSectionId === section.id ? 'Done' : 'Edit body'}
                          </button>
                          <button
                            onClick={() => removeSection(section.id)}
                            className="text-red-500 hover:text-red-700 text-[12px] px-2"
                            title="Remove section"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                      {editingSectionId === section.id ? (
                        <textarea
                          value={section.body}
                          onChange={e => updateSection(section.id, { body: e.target.value })}
                          className="w-full border rounded-md p-2 text-[11px] h-24 resize-y leading-relaxed"
                        />
                      ) : (
                        <p className="text-[10px] text-muted-foreground leading-relaxed">{section.body}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Full Privacy Policy PDF URL</label>
                  <Input
                    value={policyLinks.pdfUrl}
                    onChange={e => setPolicyLinks({ ...policyLinks, pdfUrl: e.target.value })}
                    className="h-9 text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Dedicated Privacy Policy Page URL</label>
                  <Input
                    value={policyLinks.pageUrl}
                    onChange={e => setPolicyLinks({ ...policyLinks, pageUrl: e.target.value })}
                    className="h-9 text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Contact Email</label>
                  <Input
                    value={policyLinks.contactEmail}
                    onChange={e => setPolicyLinks({ ...policyLinks, contactEmail: e.target.value })}
                    className="h-9 text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium mb-1 block">&quot;Last Updated&quot; Date</label>
                  <Input
                    value={policyLinks.lastUpdated}
                    onChange={e => setPolicyLinks({ ...policyLinks, lastUpdated: e.target.value })}
                    className="h-9 text-[11px]"
                    placeholder="[Configurable Date — managed via backend]"
                  />
                  <p className="text-[9px] text-muted-foreground mt-1">
                    Do not hard-code the previous date of 2 January 2025.
                  </p>
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white text-[10px]">
                  Save &amp; Publish Full Privacy Policy
                </Button>
                <Button size="sm" variant="outline" className="text-[10px]">
                  Preview on Frontend
                </Button>
                <Button size="sm" variant="ghost" className="text-[10px] ml-auto">
                  Restore Previous Version
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* §6.3 — COOKIE SERVICES MANAGEMENT (NEW TAB)                 */}
        {/* Manage every cookie/technology service shown when a user    */}
        {/* clicks the (i) icon in the frontend Trust & Compliance      */}
        {/* Centre (Cookies tab). Every field the user sees in the (i)   */}
        {/* detail view is editable here.                               */}
        {/* ============================================================ */}
        <TabsContent value="service-edit" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <CardTitle className="text-sm">§6.3 — Cookie Services Management</CardTitle>
                  <p className="text-[10px] text-muted-foreground">
                    Manage every cookie / technology service displayed in the frontend Trust &amp; Compliance Centre
                    (Cookies tab). Each service corresponds to the detail view shown when a user clicks the (i) icon on
                    a cookie row. Every field the user sees in that detail view is editable here. Add new services,
                    edit existing services, or remove services no longer used. Removing a service also clears any
                    cookie-table &quot;Service link&quot; references that pointed to it in §6.1.
                  </p>
                </div>
                {/* §6 — Editing-in-language badge */}
                <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700 flex-shrink-0">
                  Editing in: {adminLang.label}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Top toolbar — add new service */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-[10px] text-muted-foreground">
                  <strong>{cookieServices.length}</strong> service{cookieServices.length === 1 ? '' : 's'} configured.
                </div>
                <Button size="sm" variant="outline" className="text-[10px] h-7" onClick={addService}>
                  + Add Cookie Service
                </Button>
              </div>

              <Separator />

              {/* Services list — click to expand and edit. */}
              <div className="space-y-2">
                {cookieServices.length === 0 && (
                  <div className="text-[10px] text-muted-foreground italic p-3 border rounded-md bg-muted/10">
                    No cookie services configured. Click &quot;+ Add Cookie Service&quot; to create one.
                  </div>
                )}

                {cookieServices.map(svc => {
                  const isExpanded = expandedServiceName === svc.name;
                  return (
                    <div key={svc.name} className={`border rounded-md overflow-hidden ${isExpanded ? 'border-amber-400' : 'border-muted-foreground/20'}`}>
                      {/* Collapsed row — service name + category + (i) indicator */}
                      <div
                        className="flex items-center justify-between p-3 hover:bg-muted/30 cursor-pointer"
                        onClick={() => {
                          setExpandedServiceName(isExpanded ? null : svc.name);
                          setActiveServiceName(svc.name);
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <button
                            className="w-5 h-5 rounded-full border border-muted-foreground/30 flex items-center justify-center flex-shrink-0 hover:bg-muted/50"
                            title="Service details indicator (matches the (i) icon shown to users on this service)"
                            aria-label="Service details indicator"
                          >
                            <span className="text-[9px] text-muted-foreground font-bold">i</span>
                          </button>
                          <div className="min-w-0">
                            <div className="text-[11px] font-medium truncate">{svc.name}</div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <Badge variant={svc.category === 'Essential' ? 'secondary' : 'outline'} className="text-[8px]">{svc.category}</Badge>
                              {svc.locked && (
                                <Badge variant="secondary" className="text-[7px] bg-emerald-100 text-emerald-700 border-0">Always Active</Badge>
                              )}
                              <span className="text-[8px] text-muted-foreground truncate">
                                {svc.company}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            onClick={(e) => { e.stopPropagation(); removeService(svc.name); }}
                            className="text-red-500 hover:text-red-700 text-[12px] px-2"
                            title="Remove service"
                            aria-label={`Remove ${svc.name}`}
                          >
                            ×
                          </button>
                          <svg className={`w-4 h-4 text-muted-foreground transition-transform ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                        </div>
                      </div>

                      {/* Expanded editor — all fields the user sees in the (i) detail view */}
                      {isExpanded && (
                        <div className="border-t bg-muted/10 p-4 space-y-3">
                          {/* Service Name + Category + Locked */}
                          <div className="grid md:grid-cols-3 gap-3">
                            <div className="md:col-span-2">
                              <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Service Name</label>
                              <Input
                                value={svc.name}
                                onChange={e => {
                                  const oldName = svc.name;
                                  const newName = e.target.value;
                                  // Update the service name AND any cookie-table links that point to it
                                  setCookieServices(prev => prev.map(s => s.name === oldName ? { ...s, name: newName } : s));
                                  setCategories(prev => prev.map(cat => ({
                                    ...cat,
                                    cookieTable: cat.cookieTable.map(c => c.service === oldName ? { ...c, service: newName } : c),
                                  })));
                                  if (activeServiceName === oldName) setActiveServiceName(newName);
                                  if (expandedServiceName === oldName) setExpandedServiceName(newName);
                                }}
                                className="h-9 text-[11px]"
                              />
                              <p className="text-[8px] text-muted-foreground mt-1">
                                Renaming a service also updates any &quot;Service link&quot; references in §6.1 that point to it.
                              </p>
                            </div>
                            <div>
                              <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Category</label>
                              <select
                                value={svc.category}
                                onChange={e => updateService(svc.name, { category: e.target.value })}
                                className="w-full h-9 text-[11px] border rounded-md px-2 bg-white"
                              >
                                <option value="Essential">Essential</option>
                                <option value="Functional">Functional</option>
                                <option value="Analytics">Analytics</option>
                                <option value="Marketing">Marketing</option>
                              </select>
                            </div>
                          </div>

                          {/* Always Active toggle */}
                          <div className="flex items-center gap-2 p-2 border rounded-md bg-white">
                            <input
                              type="checkbox"
                              checked={svc.locked}
                              onChange={e => updateService(svc.name, { locked: e.target.checked })}
                              className="w-3.5 h-3.5 accent-emerald-600"
                              id={`locked-${svc.name}`}
                            />
                            <label htmlFor={`locked-${svc.name}`} className="text-[10px] text-foreground cursor-pointer">
                              Always Active (Essential) — cannot be disabled by users
                            </label>
                          </div>

                          {/* Description of Service */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Description of Service</label>
                            <textarea
                              value={svc.description}
                              onChange={e => updateService(svc.name, { description: e.target.value })}
                              className="w-full border rounded-md p-2 text-[11px] h-16 resize-y leading-relaxed"
                            />
                          </div>

                          {/* Processing Company */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Processing Company</label>
                            <Input
                              value={svc.company}
                              onChange={e => updateService(svc.name, { company: e.target.value })}
                              className="h-9 text-[11px]"
                            />
                          </div>

                          {/* Data Protection Officer */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Data Protection Officer (DPO) Email</label>
                            <Input
                              type="email"
                              value={svc.dpo}
                              onChange={e => updateService(svc.name, { dpo: e.target.value })}
                              className="h-9 text-[11px]"
                            />
                          </div>

                          {/* Data Purposes */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Data Purposes (one per line)</label>
                            <textarea
                              value={svc.purposes.join('\n')}
                              onChange={e => updateService(svc.name, { purposes: e.target.value.split('\n').map(s => s.trim()).filter(Boolean) })}
                              className="w-full border rounded-md p-2 text-[11px] h-16 resize-y"
                            />
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {svc.purposes.map(p => (
                                <Badge key={p} variant="outline" className="text-[8px]">{p}</Badge>
                              ))}
                            </div>
                          </div>

                          {/* Technologies Used */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Technologies Used (one per line)</label>
                            <textarea
                              value={svc.technologies.join('\n')}
                              onChange={e => updateService(svc.name, { technologies: e.target.value.split('\n').map(s => s.trim()).filter(Boolean) })}
                              className="w-full border rounded-md p-2 text-[11px] h-16 resize-y"
                            />
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {svc.technologies.map(t => (
                                <Badge key={t} variant="outline" className="text-[8px]">{t}</Badge>
                              ))}
                            </div>
                          </div>

                          {/* Data Collected */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Data Collected (one per line)</label>
                            <textarea
                              value={svc.dataCollected.join('\n')}
                              onChange={e => updateService(svc.name, { dataCollected: e.target.value.split('\n').map(s => s.trim()).filter(Boolean) })}
                              className="w-full border rounded-md p-2 text-[11px] h-20 resize-y"
                            />
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {svc.dataCollected.map(d => (
                                <Badge key={d} variant="outline" className="text-[8px]">{d}</Badge>
                              ))}
                            </div>
                          </div>

                          {/* Legal Basis */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Legal Basis</label>
                            <Input
                              value={svc.legalBasis}
                              onChange={e => updateService(svc.name, { legalBasis: e.target.value })}
                              className="h-9 text-[11px]"
                            />
                          </div>

                          {/* Location of Processing */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Location of Processing</label>
                            <Input
                              value={svc.location}
                              onChange={e => updateService(svc.name, { location: e.target.value })}
                              className="h-9 text-[11px]"
                            />
                          </div>

                          {/* Retention Period */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Retention Period</label>
                            <textarea
                              value={svc.retention}
                              onChange={e => updateService(svc.name, { retention: e.target.value })}
                              className="w-full border rounded-md p-2 text-[11px] h-20 resize-y leading-relaxed"
                            />
                          </div>

                          {/* Data Recipients */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Data Recipients</label>
                            <Input
                              value={svc.recipients}
                              onChange={e => updateService(svc.name, { recipients: e.target.value })}
                              className="h-9 text-[11px]"
                            />
                          </div>

                          {/* Privacy Policy URL */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Privacy Policy URL (optional)</label>
                            <Input
                              type="url"
                              value={svc.privacyPolicy ?? ''}
                              onChange={e => updateService(svc.name, { privacyPolicy: e.target.value || undefined })}
                              placeholder="https://..."
                              className="h-9 text-[11px]"
                            />
                            <p className="text-[8px] text-muted-foreground mt-1">
                              Shown as &quot;Click here to read the privacy policy of the data processor&quot; in the (i) detail view.
                            </p>
                          </div>

                          {/* Cookie Policy URL */}
                          <div>
                            <label className="text-[10px] text-muted-foreground font-medium mb-1 block">Cookie Policy URL (optional)</label>
                            <Input
                              type="url"
                              value={svc.cookiePolicy ?? ''}
                              onChange={e => updateService(svc.name, { cookiePolicy: e.target.value || undefined })}
                              placeholder="https://..."
                              className="h-9 text-[11px]"
                            />
                            <p className="text-[8px] text-muted-foreground mt-1">
                              Shown as &quot;Click here to read the cookie policy of the data processor&quot; in the (i) detail view.
                            </p>
                          </div>

                          {/* Save / Remove */}
                          <div className="flex gap-2 pt-2 border-t">
                            <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white text-[10px]">
                              Save &amp; Publish Service
                            </Button>
                            <Button size="sm" variant="outline" className="text-[10px]">
                              Preview on Frontend
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-[10px] ml-auto text-red-600 border-red-200 hover:bg-red-50"
                              onClick={() => removeService(svc.name)}
                            >
                              Remove Service
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Helper note linking §6.1 and §6.3 together */}
              <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-lg text-[9px] text-blue-900 leading-relaxed space-y-1">
                <strong>How §6.1 and §6.3 work together:</strong>
                <p>
                  Use <strong>§6.1</strong> to manage the cookie/technology table shown when a user expands a category
                  (Cookie Name, Domain, Description, Expiration). Use the <strong>Service link</strong> column in §6.1
                  to connect a cookie row to a service managed here in §6.3. When a service link is set, the frontend
                  Trust &amp; Compliance Centre shows an <strong>(i)</strong> icon next to the cookie row — clicking it
                  opens the full service detail view defined here.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
