'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { useNav } from '@/app/page';
// §D — Reuse the shared module's footer modals (UTP company info, Disclaimer,
// Whistleblowing) so the homepage's inline footer matches the shared module.
import { SharedSiteNav, SharedSiteFooter as SharedSiteFooterImpl, FooterInfoModal, DisclaimerModal, WhistleblowingModal } from '@/components/wireframe/wf-shared';

/* ============================================================ */
/* LOCAL CAMPAIGN SEED DATA                                      */
/* §Replaces the previous `import { campaigns } from '@/lib/wireframe-data'`.  */
/* The wireframe-data module is part of the host Next.js project;   */
/* when this file is dropped into the project, you can switch back   */
/* to the import if you want a single source of truth. For the       */
/* standalone wireframe preview, the local array below keeps the      */
/* page self-contained and lets us add more than 5 options as the     */
/* user requested.                                                  */
/*                                                                  */
/* Shape (matches the imported data): { id, name, category, goal,    */
/* raised, donors, endDate, status, sdg? }                          */
/* status values: 'Active' | 'Closed' | 'Draft'                     */
/* ============================================================ */
interface Campaign {
  id: string;
  name: string;
  category: string;
  goal: number;
  raised: number;
  donors: number;
  endDate: string;
  status: 'Active' | 'Closed' | 'Draft';
  sdg?: string; // comma-separated SDG keys, e.g. "SDG 4,SDG 9"
}

const campaigns: Campaign[] = [
  // === Scholarships ===
  { id: 'c1',  name: 'Digital Futures Scholarship',                     category: 'Scholarships',       goal: 500000,   raised: 225000,  donors: 412,  endDate: '31 Dec 2026', status: 'Active', sdg: 'SDG 4,SDG 9' },
  { id: 'c2',  name: 'Merit Scholarship for Underprivileged Students', category: 'Scholarships',       goal: 300000,   raised: 180000,  donors: 327,  endDate: '31 Jan 2027', status: 'Active', sdg: 'SDG 4,SDG 1,SDG 10' },
  { id: 'c3',  name: 'PETRONAS-YTP Scholarship Top-Up',                category: 'Scholarships',       goal: 200000,   raised:  85000,  donors: 184,  endDate: '31 Dec 2026', status: 'Active', sdg: 'SDG 4,SDG 10' },

  // === Endowed Chairs ===
  { id: 'c4',  name: 'Endowed Chair in AI & Data Science',             category: 'Endowed Chairs',     goal: 2500000,  raised: 1800000, donors: 12,   endDate: '31 Jul 2027', status: 'Active', sdg: 'SDG 9,SDG 4' },
  { id: 'c5',  name: 'Endowed Chair in Sustainable Energy',            category: 'Endowed Chairs',     goal: 2500000,  raised:  750000, donors: 6,    endDate: '30 Jun 2028', status: 'Active', sdg: 'SDG 7,SDG 13' },

  // === Research ===
  { id: 'c6',  name: 'Carbon Capture Research Initiative',            category: 'Research',           goal: 1000000,  raised:  500000, donors: 41,   endDate: '31 Dec 2027', status: 'Active', sdg: 'SDG 13,SDG 9,SDG 7' },
  { id: 'c7',  name: 'Hydrogen Pilot Plant Fund',                      category: 'Research',           goal:  800000,  raised:  280000, donors: 23,   endDate: '31 Dec 2027', status: 'Active', sdg: 'SDG 7,SDG 13' },

  // === Academic Programs ===
  { id: 'c8',  name: 'Petroleum Engineering Excellence Fund',         category: 'Academic Programs',  goal:  500000,  raised:  190000, donors: 88,   endDate: '28 Feb 2027', status: 'Active', sdg: 'SDG 9' },
  { id: 'c9',  name: 'Industry Adjunct Lecturer Fund',                category: 'Academic Programs',  goal:  250000,  raised:   90000, donors: 52,   endDate: '31 Dec 2026', status: 'Active', sdg: 'SDG 4,SDG 8' },

  // === Student Affairs ===
  { id: 'c10', name: 'Student Wellness & Counselling Fund',          category: 'Student Affairs',    goal:  200000,  raised:  110000, donors: 156,  endDate: '31 Dec 2026', status: 'Active', sdg: 'SDG 3,SDG 10' },
  { id: 'c11', name: 'Cultural Diversity Festival Fund',             category: 'Student Affairs',    goal:   80000,  raised:   42000, donors:  78,  endDate: '30 Nov 2026', status: 'Active', sdg: 'SDG 10' },
  { id: 'c12', name: 'STEM Outreach for Schools',                    category: 'Student Affairs',    goal:  120000,  raised:   54000, donors:  94,  endDate: '31 Dec 2026', status: 'Active', sdg: 'SDG 4,SDG 10' },

  // === Grants ===
  { id: 'c13', name: 'Faculty Research Grant Pool',                 category: 'Grants',             goal:  800000,  raised:  336000, donors:  67,  endDate: '14 Feb 2027', status: 'Active', sdg: 'SDG 9,SDG 4' },
  { id: 'c14', name: 'Women in STEM Travel Grant',                  category: 'Grants',             goal:  150000,  raised:   60000, donors:  41,  endDate: '31 Dec 2026', status: 'Active', sdg: 'SDG 5,SDG 4' },

  // === Library ===
  { id: 'c15', name: 'Library Digital Transformation',              category: 'Library',           goal:  400000,  raised:  112000, donors:  38,  endDate: '31 Mar 2028', status: 'Active', sdg: 'SDG 4' },

  // === Capital Projects ===
  { id: 'c16', name: 'New Research Laboratory Building',           category: 'Capital Projects',  goal: 10000000, raised: 1500000, donors:  19,  endDate: '31 May 2029', status: 'Active', sdg: 'SDG 9,SDG 11' },
  { id: 'c17', name: 'Green Campus Solar Rooftop Project',         category: 'Capital Projects',  goal:  1500000, raised:  180000, donors:  44,  endDate: '30 Jun 2027', status: 'Active', sdg: 'SDG 7,SDG 13' },

  // === Past (Closed) campaign for the "Past" toggle ===
  // §Per user spec: "add some past post to just verify the links" — enough
  // past campaigns across every category so the View More / status-note
  // logic in Past mode can be exercised against each category.
  { id: 'c18', name: '2025 Year-End Scholarship Drive',            category: 'Scholarships',      goal:  400000,  raised:  400000, donors: 521,  endDate: '31 Dec 2025', status: 'Closed', sdg: 'SDG 4' },
  { id: 'c19', name: '2025 Renewable Energy Symposium',            category: 'Research',           goal:  150000,  raised:  150000, donors: 88,   endDate: '15 Nov 2025', status: 'Closed', sdg: 'SDG 7' },
  { id: 'c20', name: '2025 Cultural Diversity Festival',           category: 'Student Affairs',    goal:   60000,  raised:   60000, donors: 142,  endDate: '12 Oct 2025', status: 'Closed', sdg: 'SDG 10' },
  { id: 'c21', name: '2025 Library Modernisation Drive',           category: 'Library',           goal:  200000,  raised:  200000, donors: 76,   endDate: '30 Sep 2025', status: 'Closed', sdg: 'SDG 4' },
  { id: 'c22', name: '2024 Alumni Homecoming Gala Fund',           category: 'Student Affairs',    goal:  100000,  raised:  100000, donors: 318,  endDate: '15 Dec 2024', status: 'Closed', sdg: 'SDG 17' },
  { id: 'c23', name: '2024 Petroleum Engineering Field Trip',      category: 'Academic Programs',  goal:   80000,  raised:   80000, donors:  45,  endDate: '20 Nov 2024', status: 'Closed', sdg: 'SDG 9' },
  { id: 'c24', name: '2024 Women in STEM Conference Sponsorship',  category: 'Grants',             goal:   50000,  raised:   50000, donors:  29,  endDate: '05 Oct 2024', status: 'Closed', sdg: 'SDG 5,SDG 4' },
  { id: 'c25', name: '2023 Carbon Capture Pilot Phase 1',         category: 'Research',           goal:  500000,  raised:  500000, donors:  17,  endDate: '20 Dec 2023', status: 'Closed', sdg: 'SDG 13,SDG 9' },
  // §Additional past campaigns so every category has at least one Closed
  // campaign and Past + All total > 6 (so View More exercises the same
  // logic as Current mode).
  { id: 'c26', name: '2024 Founders Day Scholarship',             category: 'Scholarships',      goal:  250000,  raised:  250000, donors: 287,  endDate: '10 Dec 2024', status: 'Closed', sdg: 'SDG 4' },
  { id: 'c27', name: '2023 Endowed Chair in Data Engineering',    category: 'Endowed Chairs',     goal: 1500000,  raised: 1500000, donors:   5,  endDate: '30 Jun 2023', status: 'Closed', sdg: 'SDG 9' },
  { id: 'c28', name: '2023 Industry-Linked Curriculum Refresh',   category: 'Academic Programs',  goal:  120000,  raised:  120000, donors:  33,  endDate: '15 Aug 2023', status: 'Closed', sdg: 'SDG 4,SDG 8' },
  { id: 'c29', name: '2023 Wellness Peer Support Pilot',          category: 'Student Affairs',    goal:   40000,  raised:   40000, donors:  61,  endDate: '20 May 2023', status: 'Closed', sdg: 'SDG 3' },
  { id: 'c30', name: '2022 Library Rare Archives Digitisation',   category: 'Library',           goal:   90000,  raised:   90000, donors:  22,  endDate: '30 Nov 2022', status: 'Closed', sdg: 'SDG 4' },
  { id: 'c31', name: '2022 Capital Lab Refurbishment',            category: 'Capital Projects',  goal:  800000,  raised:  800000, donors:   8,  endDate: '31 Dec 2022', status: 'Closed', sdg: 'SDG 9' },
  { id: 'c32', name: '2022 Early-Career Research Seed Grants',    category: 'Grants',             goal:   75000,  raised:   75000, donors:  18,  endDate: '15 Oct 2022', status: 'Closed', sdg: 'SDG 9' },
  { id: 'c33', name: '2021 Hydrogen Storage Feasibility Study',  category: 'Research',           goal:  300000,  raised:  300000, donors:  11,  endDate: '20 Dec 2021', status: 'Closed', sdg: 'SDG 7,SDG 13' },
  { id: 'c34', name: '2021 Endowed Chair in Geosciences',         category: 'Endowed Chairs',     goal: 1200000,  raised: 1200000, donors:   3,  endDate: '30 Sep 2021', status: 'Closed', sdg: 'SDG 9' },
];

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

// §SDG goals — full 17-goal list per UN spec. Each goal has a number,
// name, and colour. Used for colour dots on calendar/campaign cards +
// hover balloon tooltips showing the full goal name.
const sdgGoals: { num: number; name: string; color: string }[] = [
  { num: 1,  name: 'No Poverty',                         color: 'bg-[#E5243B]' },
  { num: 2,  name: 'Zero Hunger',                       color: 'bg-[#DDA63A]' },
  { num: 3,  name: 'Good Health and Well-Being',        color: 'bg-[#4C9F38]' },
  { num: 4,  name: 'Quality Education',                 color: 'bg-[#C5192D]' },
  { num: 5,  name: 'Gender Equality',                   color: 'bg-[#FF3A21]' },
  { num: 6,  name: 'Clean Water and Sanitation',         color: 'bg-[#26BDE2]' },
  { num: 7,  name: 'Affordable and Clean Energy',       color: 'bg-[#FCC30B]' },
  { num: 8,  name: 'Decent Work and Economic Growth',    color: 'bg-[#A21942]' },
  { num: 9,  name: 'Industry, Innovation and Infrastructure', color: 'bg-[#FD6925]' },
  { num: 10, name: 'Reduced Inequalities',              color: 'bg-[#DD1367]' },
  { num: 11, name: 'Sustainable Cities and Communities', color: 'bg-[#FD9D24]' },
  { num: 12, name: 'Responsible Consumption and Production', color: 'bg-[#BF8B2E]' },
  { num: 13, name: 'Climate Action',                    color: 'bg-[#3F7E44]' },
  { num: 14, name: 'Life Below Water',                 color: 'bg-[#1A98CA]' },
  { num: 15, name: 'Life on Land',                      color: 'bg-[#56C02A]' },
  { num: 16, name: 'Peace Justice and Strong Institutions', color: 'bg-[#00689D]' },
  { num: 17, name: 'Partnerships for the Goals',        color: 'bg-[#19486A]' },
];
const sdgColorMap: Record<string, string> = Object.fromEntries(sdgGoals.map(g => [`SDG ${g.num}`, g.color]));
const sdgNameMap: Record<string, string> = Object.fromEntries(sdgGoals.map(g => [`SDG ${g.num}`, g.name]));
function getSdgColor(sdg: string): string {
  const key = sdg.split(':')[0].trim();
  return sdgColorMap[key] ?? 'bg-emerald-500';
}
function getSdgShort(sdg: string): string {
  return sdg.split(':')[0].trim();
}
function getSdgName(sdg: string): string {
  const key = sdg.split(':')[0].trim();
  return sdgNameMap[key] ?? sdg;
}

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

// §SDG goal mapping for campaigns — the imported campaigns data from
// @/lib/wireframe-data may not have an `sdg` field, so we map known
// campaign names to their SDG goals here. Per user spec: "Current Campaigns
// Placard does not have SDG goals dots with the hover."
const campaignSdgMap: Record<string, string[]> = {
  'Digital Futures Scholarship': ['SDG 4', 'SDG 9'],
  'Merit Scholarship for Underprivileged Students': ['SDG 4', 'SDG 1', 'SDG 10'],
  'Endowed Chair in AI & Data Science': ['SDG 9', 'SDG 4'],
  'Endowed Chair in Sustainable Energy': ['SDG 7', 'SDG 13'],
  'Carbon Capture Research Initiative': ['SDG 13', 'SDG 9', 'SDG 7'],
  'Petroleum Engineering Excellence Fund': ['SDG 9'],
  'Student Wellness & Counselling Fund': ['SDG 3', 'SDG 10'],
  'Faculty Research Grant Pool': ['SDG 9', 'SDG 4'],
  'Library Digital Transformation': ['SDG 4'],
  'New Research Laboratory Building': ['SDG 9', 'SDG 11'],
};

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
  quote?: string;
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
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // §Per user spec: "the cards are not showing? probably because front-end
  // its past the backend its closed?" — the previous implementation filtered
  // the passed campaigns to `c.status === 'Active'` only, which meant that
  // when the parent (Giving Options section) passed Closed past campaigns
  // to render in "Past" mode, this grid silently dropped them all. The
  // parent already does the Current vs Past filter via the campaignSort
  // logic (`campaignSort === 'current' && c.status !== 'Active'` /
  // `campaignSort === 'past' && c.status === 'Active'`), so this component
  // must NOT re-filter by status — it must render exactly what the parent
  // passes. Fix: use `campaigns` directly (no status filter).
  // §Also defensively handle the case where the parent might pass backend-
  // pushed campaigns that use status values 'published' / 'closed' instead
  // of 'Active' / 'Closed'. The current homepage uses local seed data with
  // 'Active' / 'Closed', but if the host project ever wires the homepage
  // to read from sessionStorage 'contribution_campaign_configs' (which
  // the backend writes with 'published' / 'closed'), this component would
  // silently break. The fix below is status-agnostic — it renders whatever
  // is passed.
  const visibleCampaigns = campaigns;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
        {visibleCampaigns.map(c => {
          const pct = Math.round(c.raised / c.goal * 100);
          const cm = campaignChangemakers[c.name] ?? defaultChangemaker;
          const sdgs = c.sdg ? c.sdg.split(',') : (campaignSdgMap[c.name] ?? []);
          const isExpanded = expandedId === c.id;
          return (
            <div
              key={c.id}
              onClick={() => setExpandedId(isExpanded ? null : c.id)}
              className={`border rounded-lg overflow-hidden hover:shadow-md transition-all duration-300 cursor-pointer flex flex-col bg-white ${isExpanded ? 'ring-2 ring-emerald-300 shadow-md' : ''}`}
            >
              {/* §Campaign image holder — stays same size, no layout shift */}
              <div className="aspect-video bg-gradient-to-br from-emerald-100 to-blue-100 flex items-center justify-center text-[10px] text-emerald-700 font-semibold uppercase tracking-wide relative">
                <div className="text-center">
                  <svg className="w-8 h-8 mx-auto mb-1 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></svg>
                  <div>Campaign Image</div>
                </div>
                {/* §Status badge — dynamic. Shows "Active" for Active
                    campaigns, "Closed" for Closed past campaigns, and
                    the raw status for any other value (e.g. 'Draft'). */}
                <Badge variant="secondary" className={`absolute top-2 right-2 text-[8px] border-0 ${c.status === 'Active' || c.status === 'published' ? 'bg-emerald-100 text-emerald-700' : c.status === 'Closed' || c.status === 'closed' ? 'bg-gray-200 text-gray-600' : 'bg-amber-100 text-amber-700'}`}>
                  {c.status === 'Active' || c.status === 'published' ? 'Active' : c.status === 'Closed' || c.status === 'closed' ? 'Closed' : c.status}
                </Badge>
                {/* §Year bookmark — only for past (Closed) campaigns. Per
                    user spec: "in the past add a book mark to each card and
                    that book mark is the year of the campaign instead of
                    having the year in text in the title". A ribbon-style
                    badge at the top-left corner showing the year extracted
                    from the endDate. */}
                {(c.status === 'Closed' || c.status === 'closed') && (() => {
                  const yr = c.endDate ? c.endDate.split(' ').pop() : '';
                  return yr ? (
                    <div className="absolute top-0 left-0 bg-blue-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-br-md shadow-sm" title={`Campaign year: ${yr}`}>
                      {yr}
                    </div>
                  ) : null;
                })()}
              </div>

              <div className="p-3 flex-1 flex flex-col gap-2">
                {/* §Category badge + SDG dots */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge variant="outline" className="text-[8px]">{c.category}</Badge>
                  {sdgs.length > 0 && sdgs.slice(0, 4).map((s: string, si: number) => (
                    <span key={si} className="relative group inline-flex items-center gap-0.5">
                      <span className={`inline-block w-2 h-2 rounded-full ${getSdgColor(s)}`} />
                      <span className="text-[7px] text-muted-foreground">{getSdgShort(s)}</span>
                      <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block whitespace-nowrap px-2 py-1 bg-foreground text-background text-[8px] rounded shadow-lg z-50">
                        {getSdgName(s)}
                      </span>
                    </span>
                  ))}
                </div>

                {/* §Title — 2-row top-aligned block. When collapsed: line-clamp-2
                    shows up to 2 lines and appends "..." on overflow. When the
                    card is expanded (isExpanded=true), the clamp is removed so
                    the full title renders. min-h reserves the 2-line height so
                    single-line titles align top-to-top with multi-line titles,
                    maintaining grid aesthetics. Per user spec: "for the options
                    card title to use 2 row of text with top aligned when long
                    text the title goes to two line if more than space it shows
                    ' ...' on click expand it shows the full length of title as
                    to maintain aesthetics".
                    §Per user spec follow-up: "in the past add a book mark to
                    each card and that book mark is the year of the campaign
                    instead of having the year in text in the title" — for
                    past (Closed) campaigns whose title starts with a 4-digit
                    year prefix (e.g. "2025 Year-End Scholarship Drive"), the
                    leading "YYYY " is stripped from the displayed title
                    because the year is now shown as a bookmark badge on the
                    card image. */}
                <h4 className={`text-xs font-semibold leading-snug min-h-[2.5rem] ${isExpanded ? '' : 'line-clamp-2'}`}>{(() => {
                  const isClosed = c.status === 'Closed' || c.status === 'closed';
                  if (isClosed && /^\d{4}\s+/.test(c.name)) {
                    return c.name.replace(/^\d{4}\s+/, '');
                  }
                  return c.name;
                })()}</h4>

                {/* Progress */}
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-muted-foreground">RM {c.raised.toLocaleString()} of RM {c.goal.toLocaleString()}</span>
                    <span className="font-medium text-emerald-600">{pct}%</span>
                  </div>
                  <Progress value={pct} className="h-1.5" />
                  <div className="text-[9px] text-muted-foreground mt-1">{c.donors} donors · Ends {c.endDate}</div>
                </div>

                {/* §Changemaker row */}
                <div className="flex items-center gap-2 pt-2 border-t">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold flex-shrink-0">{cm.initials}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-medium text-foreground truncate">{cm.name}</div>
                    <div className="text-[9px] text-muted-foreground truncate">{cm.role}</div>
                  </div>
                </div>

                {/* §Expanded content — card grows taller in place (no grid
                    column span change). Per user spec: "the expand and
                    stretch is good but its not seamless ... if I expand the
                    middle and the most right it expands weirdly as it pushes
                    the other details". Fix: don't change col-span; just grow
                    the card height. Other cards in the same row stretch too
                    (grid row height), but they don't change position. */}
                {isExpanded && (
                  <div className="border rounded-lg p-3 bg-muted/10 space-y-2 mt-1 animate-in fade-in slide-in-from-bottom-1 duration-200">
                    <div className="text-[10px] text-muted-foreground leading-relaxed">
                      {cm.quote || `This campaign supports ${c.category.toLowerCase()} at UTP. Your contribution helps advance this important initiative and directly impacts the lives of students, researchers, and the broader community.`}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[9px] text-muted-foreground">
                      <div><strong>Goal:</strong> RM {c.goal.toLocaleString()}</div>
                      <div><strong>Raised:</strong> RM {c.raised.toLocaleString()}</div>
                      <div><strong>Donors:</strong> {c.donors}</div>
                      <div><strong>Ends:</strong> {c.endDate}</div>
                    </div>
                    {/* §"view more" link → wf-campaign-detail page */}
                    <div className="flex items-center justify-between pt-1">
                      <button
                        className="text-[10px] text-blue-600 underline font-medium"
                        onClick={(e) => { e.stopPropagation(); navigateTo('campaign'); }}
                      >
                        view more →
                      </button>
                      <Button
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] h-7"
                        onClick={(e) => {
                          e.stopPropagation();
                          try {
                            sessionStorage.setItem('contribution_preselect', JSON.stringify({
                              supportType: 'campaign',
                              category: c.category,
                              campaign: c.name,
                            }));
                          } catch (err) {}
                          navigateTo('contribution');
                        }}
                      >
                        Contribute
                      </Button>
                    </div>
                  </div>
                )}

                {/* §Contribute button — shown when collapsed only */}
                {!isExpanded && (
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] h-7 w-full mt-auto"
                    onClick={(e) => {
                      e.stopPropagation();
                      try {
                        sessionStorage.setItem('contribution_preselect', JSON.stringify({
                          supportType: 'campaign',
                          category: c.category,
                          campaign: c.name,
                        }));
                      } catch (err) {}
                      navigateTo('contribution');
                    }}
                  >
                    Contribute
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function WFHomepage() {
  const { navigateTo } = useNav();
  const [videoExpanded, setVideoExpanded] = useState(false);
  // §Homepage main section restructure state — per user spec:
  // Category filter bar + Current/Past toggle + Search + Student Affairs scroll.
  // §Multi-select category filter (per user spec: "next to all Categories add
  // filter so I can select 1 or more categories"). Empty array = All Categories.
  const [selectedCatFilters, setSelectedCatFilters] = useState<string[]>([]);
  // §Legacy single-filter state kept for backward-compat references elsewhere
  // in the file (selectedCatFilter === cat checks). Derived from the multi-select.
  const selectedCatFilter: string | null = selectedCatFilters.length === 1 ? selectedCatFilters[0] : null;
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
  const [campaignSort, setCampaignSort] = useState<'current' | 'past'>('current');
  const [campaignSearch, setCampaignSearch] = useState('');
  // §Year + Month filter — per user spec: "add the year month filter next to
  // past and push the squeeze the search bar a bit". Applied to the campaign
  // list based on the campaign's endDate (format "DD Mon YYYY"). When the
  // user picks a year/month, only campaigns whose endDate falls in that
  // year/month show. 'all' = no year/month filter.
  const [campaignYearFilter, setCampaignYearFilter] = useState<string>('all');
  const [campaignMonthFilter, setCampaignMonthFilter] = useState<string>('all');
  // §View More — when false, only the first 6 filtered campaigns show; when
  // true, all filtered campaigns show. Per user spec: "next to the search add
  // view more to expand giving options".
  const [givingViewAll, setGivingViewAll] = useState(false);
  const calendarRef = useRef<HTMLDivElement>(null);
  const [expandedActivityId, setExpandedActivityId] = useState<number | null>(null);
  // §Student Activities — search + View All toggle. Per user spec:
  // "Similar to the homepage Giving Options. add a search icon and view all
  // Support Student Activities that expands the right list to view all instead
  // of current month, on click it expands as per and navigates the calendar."
  const [activitySearch, setActivitySearch] = useState('');
  const [activityViewAll, setActivityViewAll] = useState(false);
  // §Dynamic SDG activities — read from sessionStorage (written by the
  // Contribution Management backend when a Student Affairs campaign with
  // a calendarDate is saved). Merges with the hardcoded sdgActivities.
  const [dynamicSdgActivities, setDynamicSdgActivities] = useState(sdgActivities);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('contribution_calendar_activities');
      if (raw) {
        const activities = JSON.parse(raw);
        if (Array.isArray(activities) && activities.length > 0) {
          // §Merge: replace hardcoded activities with the same ID, add new ones
          const merged = [...sdgActivities];
          activities.forEach((a: any) => {
            const idx = merged.findIndex(m => m.id === a.id || m.title === a.title);
            if (idx >= 0) {
              merged[idx] = a;
            } else {
              merged.push(a);
            }
          });
          setDynamicSdgActivities(merged);
        }
      }
    } catch (e) {}
  }, []);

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

  // §Homepage categories — read order from sessionStorage (written by the
  // Contribution Management backend when admin saves + pushes). Falls back
  // to the default 8-category list. Per user spec: "also reflected in
  // payment and main page".
  const DEFAULT_HOMEPAGE_CATS = ['Scholarships', 'Academic Programs', 'Endowed Chairs', 'Research', 'Student Affairs', 'Grants', 'Library', 'Capital Projects'];
  const [homepageCategories, setHomepageCategories] = useState<string[]>(DEFAULT_HOMEPAGE_CATS);
  useEffect(() => {
    try {
      // §Read category configs (includes active flag + order). Per user spec:
      // "donor landing page category not yet reflective of contribution and
      // contribution-backend". The homepage should reflect which categories
      // are active (not hidden) and in what order.
      const ccRaw = sessionStorage.getItem('contribution_category_configs');
      if (ccRaw) {
        const cc = JSON.parse(ccRaw);
        if (Array.isArray(cc)) {
          const activeCats = cc.filter((c: any) => c.active).map((c: any) => c.label);
          if (activeCats.length > 0) {
            setHomepageCategories(activeCats);
            return;
          }
        }
      }
      // §Fallback: read just the order array (labels only)
      const raw = sessionStorage.getItem('contribution_category_order');
      if (raw) {
        const order = JSON.parse(raw);
        if (Array.isArray(order) && order.length > 0) setHomepageCategories(order);
      }
    } catch (e) {}
  }, []);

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

  // §Year/Month helpers — parse endDate ("DD Mon YYYY" e.g. "31 Dec 2026")
  // into a numeric year + 0-indexed month. Used by the Giving Options
  // year/month filter AND by the past-campaign year bookmark badge.
  const MONTH_ABBR = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function getYearFromEndDate(endDate: string): number {
    if (!endDate) return 0;
    const parts = endDate.split(' ');
    const y = Number(parts[parts.length - 1]);
    return isNaN(y) ? 0 : y;
  }
  function getMonthFromEndDate(endDate: string): number {
    if (!endDate) return -1;
    const parts = endDate.split(' ');
    if (parts.length < 2) return -1;
    const m = MONTH_ABBR.indexOf(parts[parts.length - 2]);
    return m; // 0-indexed, or -1 if not found
  }
  // §Available years — computed from the campaigns list so the year
  // dropdown only shows years that actually exist in the data.
  const availableCampaignYears = Array.from(new Set(campaigns.map(c => getYearFromEndDate(c.endDate)))).filter(y => y > 0).sort((a, b) => b - a);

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
  const monthActivities = dynamicSdgActivities.filter(a => a.date.startsWith(calMonthPrefix));

  // §Helper — navigate the calendar to the month/year containing the given
  // ISO date string (e.g. '2026-09-20'). Per user spec: "on click and expand
  // of student activities it doesn't navigate the calendar to the date only
  // the first 2 does". The fix: when an activity card is clicked, the calendar
  // must step to the activity's month so the highlight ring shows on the
  // correct day cell. Only navigates if the date is within the Aug–Nov 2026
  // window; otherwise leaves the calendar where it is.
  const navigateCalendarToDate = (dateStr: string) => {
    if (!dateStr) return;
    const parts = dateStr.split('-');
    if (parts.length < 2) return;
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1; // 0-indexed
    if (isNaN(year) || isNaN(month)) return;
    if (year !== CALENDAR_YEAR) return;
    if (month < CALENDAR_START_MONTH || month > CALENDAR_END_MONTH) return;
    if (calYear !== year) setCalYear(year);
    if (calMonth !== month) setCalMonth(month);
  };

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
              <div className="relative bg-gradient-to-br from-emerald-800 via-emerald-600 to-emerald-700 text-white p-8 md:p-12 text-left">
                {/* Image/video backdrop placeholder — large centered icon */}
                <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none">
                  <svg className="w-40 h-40 md:w-56 md:h-56 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                </div>
                {/* Text overlay — left-aligned per user spec */}
                <div className="relative z-10 max-w-2xl space-y-4">
                  <h2 className="text-xl md:text-2xl font-bold leading-tight">
                    Energising Futures: changemakers and industry
                  </h2>
                  <p className="text-base md:text-lg leading-relaxed">
                    Your gift supports UTP&apos;s highest-priority needs
                  </p>
                  <Button
                    className="bg-white text-emerald-700 hover:bg-emerald-50 px-10 text-sm font-semibold shadow-lg"
                    onClick={() => navigateTo('contribution')}
                  >
                    Give Now
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

      {/* ============================================================ */}
      {/* GIVING OPTIONS (Campaign filter bar + Zakat + Campaign cards) */}
      {/* Per user spec: combine Zakat with Campaigns, rename to          */}
      {/* "Giving Options". Updated subtitle.                            */}
      {/* ============================================================ */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">Giving Options</CardTitle>
              <p className="text-[10px] text-muted-foreground">Browse and select your preferred giving options or direct your contribution to Zakat.</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* §Category filter bar — per user spec: "since we have the filter
              the all categories should be in here and no longer require all
              categories". The standalone "All Categories" button is removed;
              "All Categories" now lives inside the Filter dropdown as the top
              radio-style option (mutually exclusive with individual category
              selections: checking All clears the others, checking a specific
              category unchecks All). */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* §Multi-select Filter dropdown — opens a popover with an
                "All Categories" option at the top + a checkbox per
                category. Per user spec: "next to all Categories add filter
                so I can select 1 or more categories". */}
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
                    {/* §"All Categories" — top option inside the Filter dropdown.
                        Checked when no specific category is selected. Clicking
                        it clears the individual selections (which in turn
                        re-checks "All Categories"). Mutually exclusive with
                        the per-category checkboxes below. */}
                    <label
                      className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[10px] hover:bg-muted/50 ${selectedCatFilters.length === 0 ? 'bg-emerald-50 font-medium' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedCatFilters.length === 0}
                        onChange={() => setSelectedCatFilters([])}
                        className="w-3 h-3 accent-emerald-600"
                      />
                      <span className="flex-1">All Categories</span>
                      {selectedCatFilters.length === 0 && (
                        <span className="text-[8px] text-emerald-700">default</span>
                      )}
                    </label>
                    <div className="border-t my-0.5" />
                    {homepageCategories.map(cat => (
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
                        {selectedCatFilters.includes(cat) && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        )}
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
            {/* §Quick-toggle category chips — SINGLE-SELECT. Per user spec:
                "the button Scholarships, Endowed Chairs, Research, on click
                of each it doesn't select it to one category it somehow
                filters them I think the filter option is group with the
                button to filter by type". The chips should behave as
                quick single-category selectors (radio-button style):
                clicking a chip selects ONLY that category; clicking the
                same chip again clears it back to All. The multi-select
                Filter dropdown above remains the way to select 2+ categories
                at once. Both write to the same `selectedCatFilters` state,
                so a chip click will replace any multi-select that was set
                via the Filter dropdown. */}
            {homepageCategories.map(cat => (
              <button
                key={cat}
                onClick={() => {
                  if (cat === 'Student Affairs') {
                    // §Single-select: set to [cat] or clear if already selected.
                    setSelectedCatFilters(prev => prev.length === 1 && prev[0] === cat ? [] : [cat]);
                    setTimeout(() => {
                      calendarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 100);
                  } else {
                    // §Single-select toggle: replace current selection with
                    // [cat]; if the same chip is clicked again, clear to [].
                    setSelectedCatFilters(prev => prev.length === 1 && prev[0] === cat ? [] : [cat]);
                  }
                }}
                className={`px-2.5 py-1 rounded-md text-[9px] border transition-colors ${selectedCatFilters.includes(cat) ? 'bg-emerald-600 text-white border-emerald-600' : 'hover:bg-muted/50'}`}
              >
                {cat}
              </button>
            ))}
            {/* §Zakat button — goes to contribution page with Zakat mode
                pre-activated. Per user spec: "the zakat category here goes
                to contribution zakat payment route". */}
            <button
              onClick={() => {
                try {
                  sessionStorage.setItem('contribution_preselect', JSON.stringify({
                    supportType: 'campaign',
                    zakatMode: true,
                  }));
                } catch (e) {}
                navigateTo('contribution');
              }}
              className="px-2.5 py-1 rounded-md text-[9px] border-2 border-amber-300 text-amber-700 hover:bg-amber-50 font-medium"
            >
              Zakat
            </button>
          </div>

          {/* §Status + (Past only: Year + Month) + Search + View More row.
              §Per user spec follow-up: "for current there should not be any
              button next to it for years and months. just the search to width
              and the view more and view less. for past keep it 5 years.
              stretch the search bar to width of screen or adjust a bit
              instead of fix".
              - Current mode: only Current/Past select + search (flex-1, full
                width) + View More button. No Year/Month dropdowns.
              - Past mode: Current/Past select + Year dropdown (limited to 5
                most recent past years) + Month dropdown + search (flex-1)
                + View More button. */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1">
              <select
                value={campaignSort}
                onChange={e => setCampaignSort(e.target.value as 'current' | 'past')}
                className="h-7 text-[10px] border rounded-md px-2 bg-white"
              >
                <option value="current">Current</option>
                <option value="past">Past</option>
              </select>
            </div>
            {/* §Year filter — only in Past mode. Limited to 5 most recent
                past years per user spec: "for past keep it 5 years". */}
            {campaignSort === 'past' && (
              <select
                value={campaignYearFilter}
                onChange={e => setCampaignYearFilter(e.target.value)}
                className="h-7 text-[10px] border rounded-md px-2 bg-white"
              >
                <option value="all">All Years</option>
                {availableCampaignYears.filter(y => y < 2026).slice(0, 5).map(y => (
                  <option key={y} value={String(y)}>{y}</option>
                ))}
              </select>
            )}
            {/* §Month filter — only in Past mode. */}
            {campaignSort === 'past' && (
              <select
                value={campaignMonthFilter}
                onChange={e => setCampaignMonthFilter(e.target.value)}
                className="h-7 text-[10px] border rounded-md px-2 bg-white"
              >
                <option value="all">All Months</option>
                {MONTH_NAMES.map((m, i) => (
                  <option key={i} value={String(i)}>{m}</option>
                ))}
              </select>
            )}
            {/* §Search bar — stretched to fill remaining width (flex-1, no
                max-w cap) per user spec: "stretch the search bar to width of
                screen or adjust a bit instead of fix". */}
            <div className="relative flex-1 min-w-[120px]">
              <svg className="w-3.5 h-3.5 text-muted-foreground absolute left-2 top-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>
              <Input
                type="text"
                value={campaignSearch}
                onChange={e => setCampaignSearch(e.target.value)}
                className="h-7 text-[10px] pl-7"
                placeholder="Search giving options..."
              />
            </div>
            {/* §View More button — expands giving options from the default
                6-card preview to all matching campaigns. Per user spec:
                "next to the search add view more to expand giving options".
                §Per user spec follow-up: "the current pass filter does not
                have the view more/view less button and the note" — the
                button now shows whenever filteredCount > visibleCount
                (i.e., whenever there is something to expand), AND the
                status note below the grid always renders when there is at
                least 1 match so the user sees a count indicator regardless
                of mode (Current or Past). */}
            {(() => {
              // §Compute the filtered set so we can decide whether View More
              // is meaningful. Per user spec follow-up: "the current view
              // more button in the homepage once clicked sort of disappears
              // the show less is no longer there". The previous condition
              // `filteredCount <= visibleCount` meant that when the user
              // clicked View More (givingViewAll=true → visibleCount =
              // filteredCount), the button disappeared, so the user had no
              // way to collapse back to "View less". Fix: only hide the
              // button when there's no point in having it (filteredCount ≤ 6,
              // i.e., not enough to need expanding). When filteredCount > 6,
              // keep the button visible at all times — its label toggles
              // between "View more" (collapsed) and "View less" (expanded).
              const filteredCount = campaigns.filter(c => {
                if (campaignSort === 'current' && c.status !== 'Active') return false;
                if (campaignSort === 'past' && c.status === 'Active') return false;
                if (selectedCatFilters.length > 0 && !selectedCatFilters.includes(c.category)) return false;
                if (campaignSearch && !c.name.toLowerCase().includes(campaignSearch.toLowerCase())) return false;
                // §Year + Month filter — per user spec: "add the year month
                // filter next to past". Applied to both Current and Past modes
                // based on the campaign's endDate.
                if (campaignYearFilter !== 'all' && String(getYearFromEndDate(c.endDate)) !== campaignYearFilter) return false;
                if (campaignMonthFilter !== 'all' && String(getMonthFromEndDate(c.endDate)) !== campaignMonthFilter) return false;
                return true;
              }).length;
              if (filteredCount <= 6) return null;
              return (
                <button
                  onClick={() => setGivingViewAll(v => !v)}
                  className="px-2.5 py-1 h-7 rounded-md text-[10px] border border-emerald-300 text-emerald-700 hover:bg-emerald-50 inline-flex items-center gap-1 font-medium"
                >
                  {givingViewAll ? 'View less' : 'View more'}
                  <svg className={`w-2.5 h-2.5 transition-transform ${givingViewAll ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
                </button>
              );
            })()}
          </div>

          {/* §Campaign cards — filtered by selectedCatFilters + campaignSort +
              campaignSearch. SDG dots with hover balloon are on each card
              via the CurrentCampaignsGrid component.
              §View More: when false, only the first 6 filtered campaigns
              show; when true, all show.
              §Status note — always shows when there is at least 1 match so
              the user has a count indicator in both Current and Past modes.
              The "View more" link inside the note only renders when there
              are hidden items. Per user spec: "To fix the Click \"View
              more\" link to \"view more\" only for the link to view more"
              — the link text is now just "View more" (no "Click" prefix,
              no surrounding quotes). */}
          {(() => {
            const filtered = campaigns.filter(c => {
              if (campaignSort === 'current' && c.status !== 'Active') return false;
              if (campaignSort === 'past' && c.status === 'Active') return false;
              if (selectedCatFilters.length > 0 && !selectedCatFilters.includes(c.category)) return false;
              if (campaignSearch && !c.name.toLowerCase().includes(campaignSearch.toLowerCase())) return false;
              // §Year + Month filter — same logic as the View More button's
              // filteredCount above.
              if (campaignYearFilter !== 'all' && String(getYearFromEndDate(c.endDate)) !== campaignYearFilter) return false;
              if (campaignMonthFilter !== 'all' && String(getMonthFromEndDate(c.endDate)) !== campaignMonthFilter) return false;
              return true;
            });
            if (filtered.length === 0) {
              return (
                <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">
                  No campaigns found matching your filters.
                </div>
              );
            }
            // §View More — slice to first 6 unless expanded
            const visible = givingViewAll ? filtered : filtered.slice(0, 6);
            const hiddenCount = filtered.length - visible.length;
            return (
              <>
                <CurrentCampaignsGrid campaigns={visible} navigateTo={navigateTo} />
                {/* §Status note — always render when there is at least 1
                    match. The "View more" link only renders when there are
                    hidden items; otherwise the note just shows the count. */}
                <p className="text-[9px] text-muted-foreground text-center pt-1">
                  Showing {visible.length} of {filtered.length} matching giving options.
                  {hiddenCount > 0 && (
                    <>
                      {' '}
                      <button
                        onClick={() => setGivingViewAll(true)}
                        className="text-emerald-700 underline font-medium hover:text-emerald-800"
                      >
                        View more
                      </button>{' '}
                      to see {hiddenCount} more.
                    </>
                  )}
                </p>
              </>
            );
          })()}
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* SDG / Student Affairs Activities — Calendar Aug–Nov         */}
      {/* §Calendar ref added for Student Affairs scroll-to.           */}
      {/* ============================================================ */}
      <Card className="border-dashed" ref={calendarRef}>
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
                    const isSelected = sdgSelected !== null && dynamicSdgActivities[sdgSelected]?.date === fullDate;
                    return (
                      <div
                        key={day}
                        onClick={() => {
                          const idx = dynamicSdgActivities.findIndex(a => a.date === fullDate);
                          if (idx >= 0) setSdgSelected(idx);
                        }}
                        className={`p-1.5 rounded cursor-pointer ${hasActivity ? 'bg-emerald-100 text-emerald-700 font-bold' : 'hover:bg-muted/50'} ${isSelected ? 'ring-2 ring-emerald-500' : ''}`}
                      >
                        {day}
                        {hasActivity && (() => {
                          const act = dynamicSdgActivities.find(a => a.date === fullDate)!;
                          return (
                            <span className="relative block mx-auto mt-0.5 group">
                              <span className={`block w-1.5 h-1.5 rounded-full ${getSdgColor(act.sdg)}`} />
                              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block whitespace-nowrap px-2 py-1 bg-foreground text-background text-[8px] rounded shadow-lg z-50">
                                {getSdgName(act.sdg)}
                              </span>
                            </span>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="text-[8px] text-muted-foreground mt-2">{'<'} / {'>'} arrows navigate months within the Aug–Nov window. Green dates have SDG-linked activities.</p>
            </div>

            {/* Activity List */}
            <div className="md:col-span-2 space-y-2">
              {/* §Search + View All header — per user spec:
                  "Similar to the homepage Giving Options. add a search icon
                  and view all Support Student Activities that expands the
                  right list to view all instead of current month, on click
                  it expands as per and navigates the calendar." */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative flex-1 min-w-[140px]">
                  <svg className="w-3.5 h-3.5 text-muted-foreground absolute left-2 top-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>
                  <Input
                    type="text"
                    value={activitySearch}
                    onChange={e => setActivitySearch(e.target.value)}
                    className="h-7 text-[10px] pl-7"
                    placeholder="Search student activities..."
                  />
                </div>
                <button
                  onClick={() => {
                    // §Toggle View All — when ON, show all activities across
                    // the Aug–Nov window (not just the current month). When
                    // OFF, show only the current month. Per user spec:
                    // "expands the right list to view all instead of current
                    // month, on click it expands as per and navigates the
                    // calendar".
                    setActivityViewAll(v => !v);
                    // §When turning View All ON, also step the calendar back
                    // to the first month in the window so the calendar view
                    // aligns with the start of the activity list.
                    if (!activityViewAll) {
                      setCalYear(CALENDAR_YEAR);
                      setCalMonth(CALENDAR_START_MONTH);
                      setSdgSelected(null);
                    }
                  }}
                  className={`px-2.5 py-1 h-7 rounded-md text-[10px] border inline-flex items-center gap-1 font-medium transition-colors ${activityViewAll ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700' : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'}`}
                  title={activityViewAll ? 'Showing all activities in the Aug–Nov window. Click to show only this month.' : 'Showing only this month. Click to show all activities in the Aug–Nov window.'}
                >
                  {activityViewAll ? 'View current month' : 'View all activities'}
                  <svg className={`w-2.5 h-2.5 transition-transform ${activityViewAll ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
                </button>
              </div>

              {/* §List source — when activityViewAll is ON, show ALL
                  dynamicSdgActivities across the window; when OFF, show only
                  the current month's activities. Apply the search filter to
                  whichever list is active. */}
              {(() => {
                const sourceList = activityViewAll
                  ? dynamicSdgActivities
                  : monthActivities;
                const filteredActivities = activitySearch
                  ? sourceList.filter(a =>
                      a.title.toLowerCase().includes(activitySearch.toLowerCase()) ||
                      a.location.toLowerCase().includes(activitySearch.toLowerCase()) ||
                      a.sdg.toLowerCase().includes(activitySearch.toLowerCase()))
                  : sourceList;
                // §Sort by date ascending so the list reads chronologically.
                const sortedActivities = [...filteredActivities].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

                if (sortedActivities.length === 0) {
                  return (
                    <div className="border rounded-lg p-4 text-center text-[10px] text-muted-foreground">
                      {activityViewAll
                        ? 'No SDG-linked activities match your search across the Aug–Nov window.'
                        : `No SDG-linked activities scheduled in ${MONTH_NAMES[calMonth]} ${calYear}.${activitySearch ? ' Try clearing your search.' : ' Use the calendar arrows or click "View all activities" to see other months.'}`}
                    </div>
                  );
                }
                return (
                  <>
                    {sortedActivities.map((a, i) => {
                      const globalIdx = dynamicSdgActivities.findIndex(x => x.id === a.id);
                      const isActExpanded = expandedActivityId === a.id;
                      // §Show a small month badge when View All is ON so the
                      // user can see which month each activity belongs to.
                      const actMonth = a.date ? Number(a.date.split('-')[1]) - 1 : -1;
                      const actMonthLabel = actMonth >= 0 ? MONTH_NAMES[actMonth] : '';
                      return (
                        <div
                          key={a.id}
                          onClick={() => {
                            // §Navigate the calendar to the activity's month
                            // so the highlight ring shows on the correct day
                            // cell. Per user spec: "on click and expand of
                            // student activities it doesn't navigate the
                            // calendar to the date only the first 2 does".
                            // The first 2 sorted activities happened to be in
                            // August (the default month) so they appeared to
                            // work; activities in Sep/Oct/Nov were highlighted
                            // against an August calendar where their date
                            // doesn't exist.
                            navigateCalendarToDate(a.date);
                            setSdgSelected(globalIdx);
                            setExpandedActivityId(isActExpanded ? null : a.id);
                          }}
                          className={`border rounded-lg p-3 cursor-pointer transition-all duration-300 ${sdgSelected === globalIdx ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/50'} ${isActExpanded ? 'ring-1 ring-emerald-200' : ''}`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className={`inline-block w-2 h-2 rounded-full ${getSdgColor(a.sdg)}`} />
                                <Badge variant="outline" className="text-[9px]">{a.sdg}</Badge>
                                <span className="text-[9px] text-muted-foreground">{a.date} · {a.location}</span>
                                {activityViewAll && actMonthLabel && (
                                  <Badge variant="secondary" className="text-[8px] bg-blue-100 text-blue-700 border-0">{actMonthLabel}</Badge>
                                )}
                              </div>
                              <h4 className="text-xs font-semibold">{a.title}</h4>
                              <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                                <span>{a.enrolled}/{a.spots} spots filled</span>
                                <Progress value={a.enrolled / a.spots * 100} className="w-20 h-1.5" />
                              </div>
                              {/* §Expanded content — click the activity to toggle.
                                  Per user spec: "instead of more info on click it
                                  will view info of the placeholder". Same pattern
                                  as campaign cards: click = expand in place,
                                  click again = collapse. */}
                              {isActExpanded && (
                                <div className="mt-2 p-2 border rounded bg-muted/10 space-y-1.5 animate-in fade-in slide-in-from-bottom-1 duration-200">
                                  <p className="text-[9px] text-muted-foreground leading-relaxed">
                                    This activity supports {getSdgName(a.sdg)} and is part of UTP&apos;s Student Affairs.
                                    Your contribution funds student participation, materials, and logistics for this event.
                                  </p>
                                  <div className="text-[9px] text-muted-foreground">
                                    <strong>Location:</strong> {a.location} · <strong>Spots:</strong> {a.enrolled}/{a.spots} ({Math.round(a.enrolled / a.spots * 100)}% filled)
                                  </div>
                                  <div className="flex items-center justify-between pt-1">
                                    <button
                                      className="text-[10px] text-blue-600 underline font-medium"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        try {
                                          sessionStorage.setItem('contribution_preselect', JSON.stringify({
                                            supportType: 'campaign',
                                            category: 'Student Affairs',
                                            campaign: a.title,
                                          }));
                                        } catch (err) {}
                                        navigateTo('contribution');
                                      }}
                                    >
                                      view more →
                                    </button>
                                    <Button
                                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] h-7"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        try {
                                          sessionStorage.setItem('contribution_preselect', JSON.stringify({
                                            supportType: 'campaign',
                                            category: 'Student Affairs',
                                            campaign: a.title,
                                          }));
                                        } catch (err) {}
                                        navigateTo('contribution');
                                      }}
                                    >
                                      Contribute
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                            {/* §Contribute button — shown when collapsed only */}
                            {!isActExpanded && (
                              <Button variant="outline" size="sm" className="text-[10px] h-7 ml-3 flex-shrink-0" onClick={(e) => {
                                e.stopPropagation();
                                try {
                                  sessionStorage.setItem('contribution_preselect', JSON.stringify({
                                    supportType: 'campaign',
                                    category: 'Student Affairs',
                                    campaign: a.title,
                                  }));
                                } catch (err) {}
                                navigateTo('contribution');
                              }}>Contribute</Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {/* §Status line — summarises what's being shown. */}
                    <p className="text-[9px] text-muted-foreground pt-1">
                      {activityViewAll
                        ? `Showing all ${sortedActivities.length} activities across the Aug–Nov window.`
                        : `Showing ${sortedActivities.length} ${MONTH_NAMES[calMonth]} ${calYear} activit${sortedActivities.length === 1 ? 'y' : 'ies'}. Click "View all activities" to see the full window.`}
                    </p>
                  </>
                );
              })()}
              <p className="text-[9px] text-muted-foreground">DP006: Student Affairs submits event report post-activity. Donors receive event receipt. DP016: Cultural Diversity tracked as distinct grant-support type.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* IMPACT VIDEO (Collapsible YouTube)                           */}
      {/* §Moved here from above the campaign cards — per user spec:    */}
      {/* "Then place the current Impact Video with its cookie details  */}
      {/* and Then followed by the Impact Stories."                    */}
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
      {/* SHARED FOOTER — uses the shared module's SharedSiteFooter     */}
      {/* which embeds the TCC with working cookie toggle switches.    */}
      {/* Per user spec: "link the homepage cookie footer link to the  */}
      {/* main footer since the Trust and Compliance Centre cookie     */}
      {/* here cannot toggle the on off".                              */}
      {/* ============================================================ */}
      <SharedSiteFooterImpl />

      {/* §Cookie Statement Modal — still opens on page load. */}
      {cookieStatementOpen && (
        <CookieStatementModal
          onClose={() => setCookieStatementOpen(false)}
          onOpenSettings={() => {
            // §Per user spec: "the modal pop-up settings button does not
            // link to the cookie setting tab in the trust and compliance
            // centre". The actual TCC modal lives in the SharedSiteFooter
            // component (from wf-shared.tsx) with its OWN separate tccView
            // state. The homepage's local tccView state has no TCC modal
            // wired to it, so calling setTccView('cookies') directly does
            // nothing. Fix: dispatch a window CustomEvent that the shared
            // footer now listens for (see wf-shared.tsx SharedSiteFooter
            // useEffect). The footer's listener opens its TCC at the tab
            // specified in event.detail.tab.
            setCookieStatementOpen(false);
            window.dispatchEvent(new CustomEvent('open-tcc-cookies', { detail: { tab: 'cookies' } }));
          }}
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
