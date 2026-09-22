'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNav } from '@/app/page';
// §SharedSiteNav removed — replaced by the standardized backend header.

// §SDG goal list — all 17 UN Sustainable Development Goals with official
// colours. Used in the campaign edit form's multi-select.
const SDG_GOAL_LIST = [
  { key: 'SDG 1',  name: 'No Poverty',                           color: 'bg-[#E5243B]' },
  { key: 'SDG 2',  name: 'Zero Hunger',                          color: 'bg-[#DDA63A]' },
  { key: 'SDG 3',  name: 'Good Health and Well-Being',           color: 'bg-[#4C9F38]' },
  { key: 'SDG 4',  name: 'Quality Education',                    color: 'bg-[#C5192D]' },
  { key: 'SDG 5',  name: 'Gender Equality',                      color: 'bg-[#FF3A21]' },
  { key: 'SDG 6',  name: 'Clean Water and Sanitation',           color: 'bg-[#26BDE2]' },
  { key: 'SDG 7',  name: 'Affordable and Clean Energy',          color: 'bg-[#FCC30B]' },
  { key: 'SDG 8',  name: 'Decent Work and Economic Growth',      color: 'bg-[#A21942]' },
  { key: 'SDG 9',  name: 'Industry, Innovation and Infrastructure', color: 'bg-[#FD6925]' },
  { key: 'SDG 10', name: 'Reduced Inequalities',                 color: 'bg-[#DD1367]' },
  { key: 'SDG 11', name: 'Sustainable Cities and Communities',   color: 'bg-[#FD9D24]' },
  { key: 'SDG 12', name: 'Responsible Consumption and Production', color: 'bg-[#BF8B2E]' },
  { key: 'SDG 13', name: 'Climate Action',                       color: 'bg-[#3F7E44]' },
  { key: 'SDG 14', name: 'Life Below Water',                     color: 'bg-[#1A9790]' },
  { key: 'SDG 15', name: 'Life on Land',                         color: 'bg-[#56C02B]' },
  { key: 'SDG 16', name: 'Peace Justice and Strong Institutions', color: 'bg-[#00689D]' },
  { key: 'SDG 17', name: 'Partnerships for the Goals',           color: 'bg-[#19486A]' },
];

/* ============================================================ */
/* TYPES                                                        */
/* ============================================================ */

interface CategoryMinConfig {
  key: string;
  label: string;
  minAmount: number;
  presets: number[];
  currency: string;
  active: boolean;
}

interface FocalPerson {
  id: string;
  name: string;
  position: string;
  phone: string;
  email: string;
}

interface Changemaker {
  id: string;
  name: string;
  role: string;
  affiliation: string;
  quote: string;
  visible: boolean;
}

interface CampaignRecord {
  id: string;
  name: string;
  category: string;
  goal: number;
  raised: number;
  progress: number;
  startDate: string;
  endDate: string;
  status: 'draft' | 'published' | 'paused' | 'closed';
  focalId: string;
  changemakerIds: string[];
  narrative: string;
  // §SDG goals — min 1, max 4 per user spec. If more than 4 are selected,
  // they only show on the campaign detail page (not the homepage calendar).
  // Linked to the main calendar if the campaign is in "Student Affairs".
  sdgGoals: string[];
  // §Date — used for calendar linking if category is "Student Affairs".
  calendarDate?: string;
}

interface EmailTemplate {
  id: string;
  key: string;
  label: string;
  subject: string;
  body: string;
  audience: 'donor' | 'admin' | 'fundraising' | 'all';
  lastUpdated: string;
  active: boolean;
}

interface NoticeRecord {
  id: string;
  key: string;
  label: string;
  type: 'banner' | 'modal' | 'inline';
  message: string;
  placement: 'top' | 'footer' | 'modal' | 'inline';
  active: boolean;
}

/* ============================================================ */
/* INITIAL SEED DATA                                            */
/* ============================================================ */

const initialCategoryConfigs: CategoryMinConfig[] = [
  { key: 'Scholarships',              label: 'Scholarships',                minAmount: 5000,  presets: [20000, 40000, 60000, 80000],       currency: 'MYR', active: true  },
  { key: 'Endowed Chairs',            label: 'Endowed Chairs',              minAmount: 50000, presets: [50000, 100000, 250000, 500000],    currency: 'MYR', active: true  },
  { key: 'Research',                  label: 'Research',                    minAmount: 5000,  presets: [10000, 25000, 50000, 100000],       currency: 'MYR', active: true  },
  { key: 'Academic Programs',         label: 'Academic Programs',          minAmount: 1000,  presets: [5000, 10000, 25000, 50000],         currency: 'MYR', active: true  },
  { key: 'Student Affairs',         label: 'Student Affairs',            minAmount: 500,   presets: [1000, 2500, 5000, 10000],           currency: 'MYR', active: true  },
  { key: 'Grants',                    label: 'Grants',                       minAmount: 5000,  presets: [5000, 10000, 25000, 50000],         currency: 'MYR', active: true  },
  { key: 'Library',                   label: 'Library',                     minAmount: 500,   presets: [1000, 5000, 10000, 25000],          currency: 'MYR', active: true  },
  { key: 'Capital Projects',          label: 'Capital Projects',           minAmount: 50000, presets: [50000, 100000, 250000, 500000],     currency: 'MYR', active: true  },
];

const initialFocalPersons: FocalPerson[] = [
  { id: 'fp-1', name: 'Dr. Aisha Rahman',         position: 'Dean of Admissions & Scholarship Chair', phone: '+605-368-8000 ext. 8501', email: 'aisha.rahman@utp.edu.my' },
  { id: 'fp-2', name: 'Ms. Nurul Huda',           position: 'Scholarship Office Manager',             phone: '+605-368-8000 ext. 8502', email: 'nurul.huda@utp.edu.my' },
  { id: 'fp-3', name: 'Prof. Dr. Ahmad Faisal',   position: 'Chairholder, AI & Data Science',         phone: '+605-368-8000 ext. 8301', email: 'ahmad.faisal@utp.edu.my' },
  { id: 'fp-4', name: 'Prof. Dr. Siti Khadijah',  position: 'Chairholder, Sustainable Energy',        phone: '+605-368-8000 ext. 8302', email: 'siti.khadijah@utp.edu.my' },
  { id: 'fp-5', name: 'Dr. Rajesh Kumar',         position: 'Principal Investigator, CCUS',           phone: '+605-368-8000 ext. 8401', email: 'rajesh.kumar@utp.edu.my' },
  { id: 'fp-6', name: 'Dr. Mohd Azrin',           position: 'Head, Petroleum Engineering',            phone: '+605-368-8000 ext. 8210', email: 'azrin@utp.edu.my' },
  { id: 'fp-7', name: 'Ms. Lim Wei Ming',         position: 'Director, Student Affairs',             phone: '+605-368-8000 ext. 8601', email: 'weiming.lim@utp.edu.my' },
  { id: 'fp-8', name: 'Dr. Tan Boon Kiat',        position: 'Research Grant Coordinator',            phone: '+605-368-8000 ext. 8405', email: 'boon.kiat@utp.edu.my' },
  { id: 'fp-9', name: 'Ms. Siti Aminah',          position: 'University Librarian',                   phone: '+605-368-8000 ext. 8701', email: 'siti.aminah@utp.edu.my' },
  { id: 'fp-10', name: 'Ir. Hassan bin Othman',   position: 'Director, Facilities & Capital Projects', phone: '+605-368-8000 ext. 8801', email: 'hassan.othman@utp.edu.my' },
];

const initialChangemakers: Changemaker[] = [
  { id: 'cm-1', name: 'Yusuf bin Ahmad',     role: 'Scholarship Recipient, Class of 2024',     affiliation: 'Faculty of Computing & Informatics',  quote: 'The Digital Futures Scholarship gave me the chance to focus fully on my studies without financial worry.',           visible: true  },
  { id: 'cm-2', name: 'Aishah binti Karim', role: 'Alumna Sponsor',                            affiliation: 'Class of 2010, Petrochemical Engineer', quote: 'I benefited from a UTP scholarship — now I want to pay it forward so the next generation has the same opportunity.', visible: true  },
  { id: 'cm-3', name: 'Dr. Looi Jing Yang', role: 'Endowed Chair Beneficiary',                  affiliation: 'AI & Data Science Research Cluster',  quote: 'The Endowed Chair let us build a world-class AI research group in just three years.',                                visible: true  },
  { id: 'cm-4', name: 'Dr. Priya Menon',    role: 'CCUS Lead Researcher',                       affiliation: 'Carbon Capture Research Initiative', quote: 'Funding from donors let us move from lab-scale to pilot-scale carbon capture in eighteen months.',                  visible: true  },
  { id: 'cm-5', name: 'Lim Chee Wah',      role: 'Student Wellness Volunteer',                 affiliation: 'Student Affairs Wellness Council',    quote: 'The Wellness Fund supports counselling, mental-health workshops, and peer support groups across campus.',           visible: false },
];

const initialCampaigns: CampaignRecord[] = [
  // === Active / Published campaigns (cmp-1 … cmp-10) ===
  { id: 'cmp-1', name: 'Digital Futures Scholarship',     category: 'Scholarships',             goal: 500000, raised: 225000, progress: 45, startDate: '2026-01-15', endDate: '2026-12-31', status: 'published', focalId: 'fp-1', changemakerIds: ['cm-1', 'cm-2'], narrative: 'Support 50 underprivileged students in computing, AI, and digital technology programs over the next 3 years.', sdgGoals: ['SDG 4', 'SDG 9'], calendarDate: '' },
  { id: 'cmp-2', name: 'Merit Scholarship for Underprivileged Students', category: 'Scholarships', goal: 300000, raised: 180000, progress: 60, startDate: '2026-02-01', endDate: '2027-01-31', status: 'published', focalId: 'fp-2', changemakerIds: ['cm-2'], narrative: 'Need-based merit scholarships for top-performing students from low-income households across all UTP faculties.', sdgGoals: ['SDG 4', 'SDG 1', 'SDG 10'], calendarDate: '' },
  { id: 'cmp-3', name: 'Endowed Chair in AI & Data Science', category: 'Endowed Chairs',        goal: 2500000, raised: 1800000, progress: 72, startDate: '2025-08-01', endDate: '2027-07-31', status: 'published', focalId: 'fp-3', changemakerIds: ['cm-3'], narrative: 'Establish a permanent endowed chair to lead UTP\'s AI research cluster and mentor post-graduate scholars.', sdgGoals: ['SDG 9', 'SDG 4'], calendarDate: '' },
  { id: 'cmp-4', name: 'Endowed Chair in Sustainable Energy', category: 'Endowed Chairs',      goal: 2500000, raised: 750000,  progress: 30, startDate: '2026-01-01', endDate: '2028-06-30', status: 'published', focalId: 'fp-4', changemakerIds: [], narrative: 'Establish a permanent endowed chair focused on sustainable energy transition — hydrogen, biofuels, and renewables.', sdgGoals: ['SDG 7', 'SDG 13'], calendarDate: '' },
  { id: 'cmp-5', name: 'Carbon Capture Research Initiative', category: 'Research',           goal: 1000000, raised: 500000,  progress: 50, startDate: '2026-01-15', endDate: '2027-12-31', status: 'published', focalId: 'fp-5', changemakerIds: ['cm-4'], narrative: 'Advance pilot-scale carbon capture, utilisation, and storage (CCUS) research with industry partners.', sdgGoals: ['SDG 13', 'SDG 9', 'SDG 7'], calendarDate: '' },
  { id: 'cmp-6', name: 'Petroleum Engineering Excellence Fund', category: 'Academic Programs', goal: 500000, raised: 190000,  progress: 38, startDate: '2026-03-01', endDate: '2027-02-28', status: 'published', focalId: 'fp-6', changemakerIds: [], narrative: 'Modernise petroleum engineering labs, sponsor field trips, and bring in industry adjunct professors.', sdgGoals: ['SDG 9'], calendarDate: '' },
  { id: 'cmp-7', name: 'Student Wellness & Counselling Fund', category: 'Student Affairs', goal: 200000, raised: 110000, progress: 55, startDate: '2026-01-10', endDate: '2026-12-31', status: 'published', focalId: 'fp-7', changemakerIds: ['cm-5'], narrative: 'Fund professional counselling, peer-support training, and mental-health awareness workshops on campus.', sdgGoals: ['SDG 3', 'SDG 10'], calendarDate: '2026-09-08' },
  { id: 'cmp-8', name: 'Faculty Research Grant Pool', category: 'Grants',                    goal: 800000, raised: 336000,  progress: 42, startDate: '2026-02-15', endDate: '2027-02-14', status: 'published', focalId: 'fp-8', changemakerIds: [], narrative: 'A flexible pool that funds early-career faculty research — seed grants, conference travel, and equipment.', sdgGoals: ['SDG 9', 'SDG 4'], calendarDate: '' },
  { id: 'cmp-9', name: 'Library Digital Transformation', category: 'Library',                goal: 400000, raised: 112000,  progress: 28, startDate: '2026-04-01', endDate: '2028-03-31', status: 'published', focalId: 'fp-9', changemakerIds: [], narrative: 'Digitise archives, expand e-journal subscriptions, and create collaborative study spaces with new technology.', sdgGoals: ['SDG 4'], calendarDate: '' },
  { id: 'cmp-10', name: 'New Research Laboratory Building', category: 'Capital Projects',   goal: 10000000, raised: 1500000, progress: 15, startDate: '2026-06-01', endDate: '2029-05-31', status: 'published', focalId: 'fp-10', changemakerIds: [], narrative: 'Construct a new 5-storey interdisciplinary research laboratory building on the UTP campus.', sdgGoals: ['SDG 9', 'SDG 11'], calendarDate: '' },

  // === Past / Closed campaigns (cmp-11 … cmp-27) ===
  // §Per user spec: "the data of past is not there. its also linked to
  // contribution-backend and contribution page, probably the logic is not
  // synced". The homepage now has 17 Closed past campaigns (c18–c34); the
  // backend's campaign list mirrors those entries as cmp-11–cmp-27 with
  // status='closed' so the admin Campaigns tab shows them and so the
  // donor Contribution page picks them up when the admin saves (pushes
  // contribution_campaign_configs to sessionStorage).
  { id: 'cmp-11', name: '2025 Year-End Scholarship Drive',            category: 'Scholarships',       goal:  400000, raised:  400000, progress: 100, startDate: '2025-09-01', endDate: '2025-12-31', status: 'closed', focalId: 'fp-1', changemakerIds: [], narrative: 'Year-end scholarship drive that fully funded 8 scholarships for the 2026 intake.', sdgGoals: ['SDG 4'], calendarDate: '' },
  { id: 'cmp-12', name: '2025 Renewable Energy Symposium',            category: 'Research',          goal:  150000, raised:  150000, progress: 100, startDate: '2025-06-01', endDate: '2025-11-15', status: 'closed', focalId: 'fp-5', changemakerIds: [], narrative: 'Symposium on renewable energy transition — hydrogen, biofuels, and solar research outcomes.', sdgGoals: ['SDG 7'], calendarDate: '' },
  { id: 'cmp-13', name: '2025 Cultural Diversity Festival',           category: 'Student Affairs',   goal:   60000, raised:   60000, progress: 100, startDate: '2025-08-01', endDate: '2025-10-12', status: 'closed', focalId: 'fp-7', changemakerIds: [], narrative: 'On-campus cultural festival celebrating UTP\'s international student community.', sdgGoals: ['SDG 10'], calendarDate: '' },
  { id: 'cmp-14', name: '2025 Library Modernisation Drive',           category: 'Library',           goal:  200000, raised:  200000, progress: 100, startDate: '2025-03-01', endDate: '2025-09-30', status: 'closed', focalId: 'fp-9', changemakerIds: [], narrative: 'Modernised study spaces, expanded e-journal subscriptions, and new collaborative tech.', sdgGoals: ['SDG 4'], calendarDate: '' },
  { id: 'cmp-15', name: '2024 Alumni Homecoming Gala Fund',           category: 'Student Affairs',   goal:  100000, raised:  100000, progress: 100, startDate: '2024-09-01', endDate: '2024-12-15', status: 'closed', focalId: 'fp-7', changemakerIds: [], narrative: 'Alumni homecoming gala funding venue, catering, and student performance support.', sdgGoals: ['SDG 17'], calendarDate: '' },
  { id: 'cmp-16', name: '2024 Petroleum Engineering Field Trip',      category: 'Academic Programs', goal:   80000, raised:   80000, progress: 100, startDate: '2024-08-01', endDate: '2024-11-20', status: 'closed', focalId: 'fp-6', changemakerIds: [], narrative: 'Field trip to PETRONAS operational sites for petroleum engineering students.', sdgGoals: ['SDG 9'], calendarDate: '' },
  { id: 'cmp-17', name: '2024 Women in STEM Conference Sponsorship',  category: 'Grants',            goal:   50000, raised:   50000, progress: 100, startDate: '2024-06-01', endDate: '2024-10-05', status: 'closed', focalId: 'fp-8', changemakerIds: [], narrative: 'Sponsorship for 10 female UTP students to attend the regional Women in STEM conference.', sdgGoals: ['SDG 5', 'SDG 4'], calendarDate: '' },
  { id: 'cmp-18', name: '2023 Carbon Capture Pilot Phase 1',         category: 'Research',           goal:  500000, raised:  500000, progress: 100, startDate: '2023-01-01', endDate: '2023-12-20', status: 'closed', focalId: 'fp-5', changemakerIds: [], narrative: 'Phase 1 of the carbon capture pilot — lab-scale validation of solvent-based capture.', sdgGoals: ['SDG 13', 'SDG 9'], calendarDate: '' },
  { id: 'cmp-19', name: '2024 Founders Day Scholarship',             category: 'Scholarships',      goal:  250000, raised:  250000, progress: 100, startDate: '2024-06-01', endDate: '2024-12-10', status: 'closed', focalId: 'fp-1', changemakerIds: [], narrative: 'Founders Day scholarship drive that funded 5 merit scholarships for the 2025 intake.', sdgGoals: ['SDG 4'], calendarDate: '' },
  { id: 'cmp-20', name: '2023 Endowed Chair in Data Engineering',    category: 'Endowed Chairs',     goal: 1500000, raised: 1500000, progress: 100, startDate: '2022-01-01', endDate: '2023-06-30', status: 'closed', focalId: 'fp-3', changemakerIds: [], narrative: 'Established the endowed chair in data engineering (now succeeded by the AI & Data Science chair).', sdgGoals: ['SDG 9'], calendarDate: '' },
  { id: 'cmp-21', name: '2023 Industry-Linked Curriculum Refresh',   category: 'Academic Programs', goal:  120000, raised:  120000, progress: 100, startDate: '2023-01-01', endDate: '2023-08-15', status: 'closed', focalId: 'fp-6', changemakerIds: [], narrative: 'Refreshed petroleum engineering curriculum with industry-adjunct input.', sdgGoals: ['SDG 4', 'SDG 8'], calendarDate: '' },
  { id: 'cmp-22', name: '2023 Wellness Peer Support Pilot',          category: 'Student Affairs',   goal:   40000, raised:   40000, progress: 100, startDate: '2023-01-01', endDate: '2023-05-20', status: 'closed', focalId: 'fp-7', changemakerIds: [], narrative: 'Pilot peer-support training program — basis for the current Wellness Fund.', sdgGoals: ['SDG 3'], calendarDate: '' },
  { id: 'cmp-23', name: '2022 Library Rare Archives Digitisation',   category: 'Library',           goal:   90000, raised:   90000, progress: 100, startDate: '2022-01-01', endDate: '2022-11-30', status: 'closed', focalId: 'fp-9', changemakerIds: [], narrative: 'Digitised the UTP rare archives collection with high-resolution scanning equipment.', sdgGoals: ['SDG 4'], calendarDate: '' },
  { id: 'cmp-24', name: '2022 Capital Lab Refurbishment',            category: 'Capital Projects',  goal:  800000, raised:  800000, progress: 100, startDate: '2022-01-01', endDate: '2022-12-31', status: 'closed', focalId: 'fp-10', changemakerIds: [], narrative: 'Refurbished the undergraduate chemistry and fluid mechanics labs.', sdgGoals: ['SDG 9'], calendarDate: '' },
  { id: 'cmp-25', name: '2022 Early-Career Research Seed Grants',    category: 'Grants',            goal:   75000, raised:   75000, progress: 100, startDate: '2022-01-01', endDate: '2022-10-15', status: 'closed', focalId: 'fp-8', changemakerIds: [], narrative: 'Seed grants for 6 early-career faculty members to kick-start research programs.', sdgGoals: ['SDG 9'], calendarDate: '' },
  { id: 'cmp-26', name: '2021 Hydrogen Storage Feasibility Study',  category: 'Research',           goal:  300000, raised:  300000, progress: 100, startDate: '2021-01-01', endDate: '2021-12-20', status: 'closed', focalId: 'fp-5', changemakerIds: [], narrative: 'Feasibility study for metal-organic-framework hydrogen storage on campus.', sdgGoals: ['SDG 7', 'SDG 13'], calendarDate: '' },
  { id: 'cmp-27', name: '2021 Endowed Chair in Geosciences',         category: 'Endowed Chairs',    goal: 1200000, raised: 1200000, progress: 100, startDate: '2020-01-01', endDate: '2021-09-30', status: 'closed', focalId: 'fp-4', changemakerIds: [], narrative: 'Established the endowed chair in geosciences — predecessor to the Sustainable Energy chair.', sdgGoals: ['SDG 9'], calendarDate: '' },
];

const initialEmailTemplates: EmailTemplate[] = [
  {
    id: 'tpl-1',
    key: 'help.email',
    label: 'Help — Contact Fundraising Team',
    subject: 'Enquiry to UTP Fundraising Team',
    body: `Dear UTP Fundraising Team,

I would like to discuss a contribution I am planning to make to Universiti Teknologi PETRONAS.

**Intended contribution / area of interest:**
[Please describe your intended contribution, proposed amount, and any specific area, campaign, or cause you would like to support.]

**Preferred contact method:**
[ ] Email
[ ] Mobile call
[ ] WhatsApp
[ ] Text message

Thank you. I look forward to hearing from the team.

Kind regards,
[Name]`,
    audience: 'fundraising',
    lastUpdated: '2026-09-08',
    active: true,
  },
  {
    id: 'tpl-2',
    key: 'help.virtual',
    label: 'Help — Arrange Virtual Meeting',
    subject: 'Request a Virtual Meeting Appointment',
    body: `Dear UTP Fundraising Team,

I would like to arrange a virtual meeting to discuss a potential contribution to Universiti Teknologi PETRONAS.

**Preferred date / time:**
[Insert preferred date and time]

**Agenda / topic for discussion:**
[Please describe the contribution or matters you would like to discuss.]

**Preferred contact method:**
[ ] Email
[ ] Mobile call
[ ] WhatsApp
[ ] Text message

Thank you. I look forward to your confirmation and discussing this further with the team.

Kind regards,
[Name]`,
    audience: 'fundraising',
    lastUpdated: '2026-09-08',
    active: true,
  },
  {
    id: 'tpl-3',
    key: 'help.visit',
    label: 'Help — Schedule a Visit',
    subject: 'Schedule a Visit — Ipoh Campus or KLCC CAPE Office',
    body: `Dear UTP Fundraising Team,

I would like to schedule a visit to discuss and learn more about potential contribution opportunities with Universiti Teknologi PETRONAS.

**Preferred location:**
[ ] Ipoh Campus
[ ] KLCC CAPE Office

**Preferred date / time:**
[Insert preferred date and time]

**Number of guests:**
[Insert number]

**Agenda / purpose of visit:**
[Please describe the purpose of your visit or any specific areas you would like to discuss.]

**Preferred contact method:**
[ ] Email
[ ] Mobile call
[ ] WhatsApp
[ ] Text message

Thank you. I look forward to your confirmation.

Kind regards,
[Name]`,
    audience: 'fundraising',
    lastUpdated: '2026-09-08',
    active: true,
  },
  {
    id: 'tpl-4',
    key: 'donation.confirmation',
    label: 'Donation — Payment Confirmation',
    subject: 'Thank you for your contribution to UTP',
    body: `Dear [Donor Name],

Thank you for your contribution to Universiti Teknologi PETRONAS.

**Transaction details:**
- Campaign: [Campaign Name]
- Amount: MYR [Amount]
- Frequency: [Frequency]
- Transaction ID: [Transaction ID]
- Receipt No.: [Receipt No.]

A formal receipt will be issued within 3-5 business days. If you opted in for tax exemption, our team will follow up with the relevant instructions.

Thank you for your generosity.

Warm regards,
UTP Development Office
giving@utp.edu.my`,
    audience: 'donor',
    lastUpdated: '2026-09-08',
    active: true,
  },
  {
    id: 'tpl-5',
    key: 'donation.receipt',
    label: 'Donation — Tax Exemption Receipt',
    subject: 'UTP Tax Exemption Receipt — [Transaction ID]',
    body: `Dear [Donor Name],

Please find attached the official tax exemption receipt for your contribution to Universiti Teknologi PETRONAS.

**Receipt details:**
- Receipt No.: [Receipt No.]
- Transaction ID: [Transaction ID]
- Amount: MYR [Amount]
- Date: [Date]
- TIN: [TIN]
- Issued under: Section 44(6A) Income Tax Act 1967 (Approved by IRB)

Please retain this receipt for your tax filing records.

Warm regards,
UTP Development Office
giving@utp.edu.my`,
    audience: 'donor',
    lastUpdated: '2026-09-08',
    active: true,
  },
  {
    id: 'tpl-6',
    key: 'recurring.confirmation',
    label: 'Donation — Recurring Setup Confirmation',
    subject: 'Your recurring contribution to UTP is now active',
    body: `Dear [Donor Name],

Your recurring contribution to Universiti Teknologi PETRONAS has been successfully set up.

**Recurring details:**
- Campaign: [Campaign Name]
- Amount: MYR [Amount] / [Frequency]
- Duration: [Count] [Frequency units]
- First debit date: [First debit date]
- Payment method: [FPX bank / Card ending XXXX]

You can amend or extend your arrangement at any time via the Manage My Donation tab on the Contribution page.

Warm regards,
UTP Development Office
giving@utp.edu.my`,
    audience: 'donor',
    lastUpdated: '2026-09-08',
    active: true,
  },
  {
    id: 'tpl-7',
    key: 'admin.refund.notice',
    label: 'Admin — Refund Approval Notice',
    subject: 'Refund approved — [Transaction ID]',
    body: `Refund request for transaction [Transaction ID] has been approved.

**Refund details:**
- Donor: [Donor Name]
- Original amount: MYR [Original Amount]
- Refund amount: MYR [Refund Amount]
- Refund reason: [Reason]
- Processed by: [Admin Name]
- Date processed: [Date]

The funds will be returned to the donor's original payment method within 5-7 business days.`,
    audience: 'admin',
    lastUpdated: '2026-09-08',
    active: true,
  },
  {
    id: 'tpl-8',
    key: 'help.thankyou',
    label: 'Help — Thank-you / Acknowledgement Note',
    subject: 'Thank you for reaching out to UTP Fundraising',
    body: `Thank you.

We will reply back to your request in 3-5 business days at our earliest convenience.

Warm regards,
UTP Development Office
giving@utp.edu.my`,
    audience: 'donor',
    lastUpdated: '2026-09-08',
    active: true,
  },
];

const initialNotices: NoticeRecord[] = [
  { id: 'ntc-1', key: 'cookie.banner',          label: 'Cookie Consent Banner',          type: 'banner',  message: 'We use necessary cookies to keep this website secure, accessible and functioning properly. With your permission, we may also use optional analytics technologies to understand how the website is used.', placement: 'top',   active: true  },
  { id: 'ntc-2', key: 'session.warning',        label: 'Session Expiry Warning',         type: 'modal',   message: 'Your donation session will expire in 5 minutes due to inactivity. Please complete your contribution or restart the session.', placement: 'modal',  active: true  },
  { id: 'ntc-3', key: 'tax.fine.note',           label: 'Tax Form — Optional Fields Note', type: 'inline',  message: 'The fields below are optional. If you\'d like to receive relevant updates and communications from UTP in the future, feel free to provide your details where applicable.', placement: 'inline', active: true },
  { id: 'ntc-4', key: 'anonymous.disclaimer',    label: 'Anonymous Donation Disclaimer',  type: 'inline',  message: 'You will not receive a tax exemption receipt for anonymous donations.', placement: 'inline', active: true },
  { id: 'ntc-5', key: 'direct.debit.tc',         label: 'Direct Debit RM1 Authorisation', type: 'inline',  message: 'I fully understand and agree to the Terms & Conditions of Direct Debit services and I acknowledge upon successful completion, RM1.00 shall be debited from my selected account for the purpose of this application and the amount shall be refunded by Yayasan UTP.', placement: 'inline', active: true },
  { id: 'ntc-6', key: 'form.expiry',              label: 'Form Expiry Notice',             type: 'inline',  message: 'Form expires in 24 hours.', placement: 'footer', active: true },
];

/* ============================================================ */
/* MAIN COMPONENT                                                */
/* ============================================================ */

export function WFContributionBackend() {
  const { navigateTo } = useNav();
  const [gearMenuOpen, setGearMenuOpen] = useState(false);
  // ── Category min amounts ──
  const [categoryConfigs, setCategoryConfigs] = useState<CategoryMinConfig[]>(initialCategoryConfigs);
  const [categoryDirty, setCategoryDirty] = useState(false);

  // §Drag-and-drop reorder state for category configs. Per user spec:
  // "instead of the order up down can we do the click and drag?"
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  // ── Focal persons ──
  const [focalPersons, setFocalPersons] = useState<FocalPerson[]>(initialFocalPersons);
  const [focalEdit, setFocalEdit] = useState<FocalPerson | null>(null);
  const [focalFormOpen, setFocalFormOpen] = useState(false);

  // ── Campaigns ──
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>(initialCampaigns);

  // ── Changemakers ──
  const [changemakers, setChangemakers] = useState<Changemaker[]>(initialChangemakers);

  // ── Emails & Notices ── (managed inside their own sub-components for simplicity)

  return (
    <div className="space-y-4">
      {/* §Standardized top navigation header — same pattern as the
          Fund-Raising Ledger. Per user spec: "standardise the header
          back-end form donation-ledger to the all backend page." This
          replaces the old front-end header (SharedSiteNav) which was
          inherited from the front-end layout. */}
      <div className="flex items-center gap-3 flex-wrap border rounded-lg p-3 bg-card">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">Contribution Management</h2>
        <div className="flex items-center gap-2 min-w-0">
          <svg className="w-4 h-4 text-red-700 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11v2a4 4 0 0 1-4 4H3"/></svg>
          <span className="text-[12px] font-semibold text-foreground">Good morning, Hassan Rahman</span>
          <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline">(admin-004 · Admin)</span>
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
        <div className="ml-auto flex items-center gap-2">
          {/* §Gear icon — standardized dropdown */}
          <div className="relative">
            <button type="button" onClick={()=>setGearMenuOpen(o=>!o)} className="p-1.5 border rounded-md hover:bg-muted/40 text-foreground" title="Account menu — navigate, audit log, log out">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            </button>
            {gearMenuOpen && (
              <div className="absolute right-0 top-full mt-1 z-50 w-72 border rounded-md bg-white shadow-lg" onClick={()=>setGearMenuOpen(false)}>
                <div className="p-3 border-b bg-muted/20">
                  <div className="text-[12px] font-semibold">Hassan Rahman</div>
                  <div className="text-[10px] text-muted-foreground font-mono mt-0.5">admin-004 · Admin</div>
                </div>
                <div className="p-2 border-b">
                  <div className="text-[10px] text-muted-foreground px-1 pb-1">Navigate to</div>
                  <div className="space-y-0.5">
                    <button onClick={()=>navigateTo('ledger')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded">Fund-Raising Ledger</button>
                    <button onClick={()=>navigateTo('ledger')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded pl-5">↳ Audit Log</button>
                    {/* §Current page — Contribution Management (with bookmark) */}
                    <div className="flex items-center gap-0 text-[11px]">
                      <span className="w-1 h-6 bg-blue-500 rounded-l-sm flex-shrink-0"/>
                      <span className="w-full px-2 py-1.5 bg-blue-50 rounded-r flex items-center gap-1.5">Contribution Management<Badge variant="outline" className="text-[8px] ml-auto border-blue-300 text-blue-700 bg-blue-50">here</Badge></span>
                    </div>
                    <button onClick={()=>navigateTo('compliance')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded">Compliance & Data Governance</button>
                    <button onClick={()=>navigateTo('reports')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded">Reports & Analytics</button>
                    <button onClick={()=>navigateTo('account-management')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded">Account Management</button>
                  </div>
                </div>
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

      <div className="flex items-center justify-between p-3 bg-amber-50/40 border border-amber-200 rounded-lg">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-[10px]">GC014 · GC015 · DP005</Badge>
          <span className="text-[10px] text-muted-foreground">Backend scope: configure campaign minimums, post/edit campaigns, manage focal persons & changemakers, edit default email + notice copy.</span>
        </div>
        <Badge variant="secondary" className="text-[10px]">Admin role required</Badge>
      </div>

      <Tabs defaultValue="categories" className="w-full">
        <TabsList className="mb-4 w-full justify-start flex-wrap h-auto gap-1">
          <TabsTrigger value="categories"    className="text-[10px]">1. Category Min Amounts</TabsTrigger>
          <TabsTrigger value="priority"      className="text-[10px]">2. Current Priority Campaign</TabsTrigger>
          <TabsTrigger value="campaigns"     className="text-[10px]">3. Campaigns</TabsTrigger>
          <TabsTrigger value="focal"         className="text-[10px]">4. Focal Persons</TabsTrigger>
          <TabsTrigger value="changemakers" className="text-[10px]">5. Changemakers</TabsTrigger>
          <TabsTrigger value="emails"       className="text-[10px]">6. Default Emails</TabsTrigger>
          <TabsTrigger value="notices"      className="text-[10px]">7. Notices & Banners</TabsTrigger>
          <TabsTrigger value="zakat-calc"   className="text-[10px]">8. Zakat Calculator Presets</TabsTrigger>
        </TabsList>

        {/* ============================================================ */}
        {/* TAB 1 — CATEGORY MIN AMOUNTS                                  */}
        {/* ============================================================ */}
        <TabsContent value="categories" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Per-Category Minimum Contribution &amp; Preset Amounts</CardTitle>
              <p className="text-[10px] text-muted-foreground">Each campaign category has its own minimum contribution amount and 4 preset quick-pick amounts shown on the donor contribution form.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] text-muted-foreground">{categoryConfigs.length} categories · {categoryConfigs.filter(c => c.active).length} active</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="text-[10px] h-8" onClick={() => { setCategoryConfigs(initialCategoryConfigs); setCategoryDirty(false); }} disabled={!categoryDirty}>Reset</Button>
                  <Button size="sm" className="text-[10px] h-8 bg-emerald-600 hover:bg-emerald-700" onClick={() => {
                    // §Push category configs to sessionStorage so the donor
                    // contribution page reflects the updated categories +
                    // presets on next mount. Also push the category order
                    // (labels array) for the homepage category grid.
                    try {
                      sessionStorage.setItem('contribution_category_configs', JSON.stringify(categoryConfigs));
                      // §Category order for the homepage — just the labels
                      // in the current order, so the homepage grid reflects
                      // the same ordering.
                      sessionStorage.setItem('contribution_category_order', JSON.stringify(categoryConfigs.map(c => c.label)));
                    } catch (e) {}
                    alert('Wireframe: Saved category configuration. The donor Contribution page and homepage category grid will reflect the updated categories + order on next visit/refresh.');
                    setCategoryDirty(false);
                  }} disabled={!categoryDirty}>{categoryDirty ? 'Save & Push to Frontend' : 'No changes'}</Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="bg-muted/30 text-muted-foreground border-b">
                      <th className="p-2 text-left font-medium w-8">↕</th>
                      <th className="p-2 text-left font-medium">Category</th>
                      <th className="p-2 text-left font-medium">Currency</th>
                      <th className="p-2 text-left font-medium">Minimum (MYR)</th>
                      <th className="p-2 text-left font-medium">Preset amounts (comma-separated)</th>
                      <th className="p-2 text-left font-medium">Active</th>
                      <th className="p-2 text-left font-medium">Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoryConfigs.map((c, idx) => (
                      <tr
                        key={c.key}
                        draggable
                        onDragStart={() => setDraggedIdx(idx)}
                        onDragOver={(e) => { e.preventDefault(); setDragOverIdx(idx); }}
                        onDragEnd={() => {
                          if (draggedIdx !== null && draggedIdx !== idx && dragOverIdx !== null) {
                            setCategoryConfigs(prev => {
                              const next = [...prev];
                              const [moved] = next.splice(draggedIdx, 1);
                              next.splice(dragOverIdx, 0, moved);
                              return next;
                            });
                            setCategoryDirty(true);
                          }
                          setDraggedIdx(null);
                          setDragOverIdx(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (draggedIdx !== null && draggedIdx !== idx) {
                            setCategoryConfigs(prev => {
                              const next = [...prev];
                              const [moved] = next.splice(draggedIdx, 1);
                              next.splice(idx, 0, moved);
                              return next;
                            });
                            setCategoryDirty(true);
                          }
                          setDraggedIdx(null);
                          setDragOverIdx(null);
                        }}
                        className={`border-b last:border-b-0 hover:bg-muted/10 cursor-move ${draggedIdx === idx ? 'opacity-40' : ''} ${dragOverIdx === idx && draggedIdx !== null && draggedIdx !== idx ? 'border-t-2 border-t-emerald-400' : ''}`}
                      >
                        {/* §Drag handle — leftmost column, before Category.
                            Entire row is draggable. */}
                        <td className="p-2 whitespace-nowrap">
                          <svg className="w-4 h-4 text-muted-foreground cursor-move" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="6" r="1" /><circle cx="9" cy="12" r="1" /><circle cx="9" cy="18" r="1" /><circle cx="15" cy="6" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="15" cy="18" r="1" /></svg>
                        </td>
                        <td className="p-2 font-medium">{c.label}</td>
                        <td className="p-2">{c.currency}</td>
                        <td className="p-2 w-40">
                          <Input
                            type="number"
                            min={0}
                            value={c.minAmount}
                            onChange={e => {
                              const next = Number(e.target.value);
                              setCategoryConfigs(prev => prev.map((x, i) => i === idx ? { ...x, minAmount: next } : x));
                              setCategoryDirty(true);
                            }}
                            className="h-8 text-[11px]"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            value={c.presets.join(', ')}
                            onChange={e => {
                              const arr = e.target.value.split(',').map(s => Number(s.trim())).filter(n => !isNaN(n) && n > 0);
                              setCategoryConfigs(prev => prev.map((x, i) => i === idx ? { ...x, presets: arr } : x));
                              setCategoryDirty(true);
                            }}
                            className="h-8 text-[11px] font-mono"
                          />
                        </td>
                        <td className="p-2">
                          <button
                            onClick={() => { setCategoryConfigs(prev => prev.map((x, i) => i === idx ? { ...x, active: !x.active } : x)); setCategoryDirty(true); }}
                            className={`relative inline-flex items-center w-9 h-5 rounded-full transition-colors ${c.active ? 'bg-emerald-500' : 'bg-gray-300'}`}
                            title={c.active ? 'Active — click to deactivate' : 'Inactive — click to activate'}
                          >
                            <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transform transition-transform ${c.active ? 'translate-x-4' : 'translate-x-0'}`} />
                          </button>
                        </td>
                        <td className="p-2">
                          <button
                            onClick={() => {
                              if (!confirm(`Remove category "${c.label}"? Campaigns linked to this category will need reassignment.`)) return;
                              setCategoryConfigs(prev => prev.filter((x, i) => i !== idx));
                              setCategoryDirty(true);
                            }}
                            className="text-[10px] text-red-600 hover:text-red-700 underline"
                            title={`Remove ${c.label}`}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* §Add Category — per user spec, allow adding new categories so
                  the donor contribution page dynamically adjusts. */}
              <div className="flex items-center gap-2 pt-2">
                <Input
                  type="text"
                  placeholder="New category name..."
                  className="h-8 text-[11px] flex-1"
                  id="new-category-name"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="text-[10px] h-8"
                  onClick={() => {
                    const input = document.getElementById('new-category-name') as HTMLInputElement;
                    const name = input?.value?.trim();
                    if (!name) { alert('Please enter a category name.'); return; }
                    if (categoryConfigs.some(c => c.key === name || c.label === name)) { alert('Category already exists.'); return; }
                    setCategoryConfigs(prev => [...prev, {
                      key: name,
                      label: name,
                      minAmount: 100,
                      presets: [100, 500, 1000, 5000],
                      currency: 'MYR',
                      active: true,
                    }]);
                    setCategoryDirty(true);
                    input.value = '';
                  }}
                >
                  + Add Category
                </Button>
              </div>
              <p className="text-[9px] text-muted-foreground">Changes here are reflected on the donor Contribution page (category buttons, preset amounts, minimum). Category order (↑/↓) is also pushed to the homepage category grid on next visit/refresh.</p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 2 — CURRENT PRIORITY CAMPAIGN MANAGEMENT                  */}
        {/* ============================================================ */}
        <TabsContent value="priority" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Current Priority Campaign — Selection Management</CardTitle>
              <p className="text-[10px] text-muted-foreground">
                Select three (or more) categories that represent UTP&apos;s current highest-priority funding needs. This selection is shown to donors on the Contribution page Help tab as the &quot;Current priority funding needs&quot; list. Whenever the selection changes — categories added, removed, or maintained as-is — click <strong>Push refresh selection</strong> to update the displayed list and the &quot;Last updated on&quot; timestamp on the donor-facing Help tab.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <CurrentPriorityTab categories={categoryConfigs.map(c => c.label)} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 3 — CAMPAIGNS CRUD                                        */}
        {/* ============================================================ */}
        <TabsContent value="campaigns" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Campaigns — Post / Edit / Manage</CardTitle>
              <p className="text-[10px] text-muted-foreground">Each campaign is tied to a category, a focal person, and one or more changemakers. Status controls visibility on the donor contribution page.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <CampaignsTab
                campaigns={campaigns}
                setCampaigns={setCampaigns}
                categoryConfigs={categoryConfigs}
                focalPersons={focalPersons}
                changemakers={changemakers}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 3 — FOCAL PERSONS                                         */}
        {/* ============================================================ */}
        <TabsContent value="focal" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Focal Persons</CardTitle>
              <p className="text-[10px] text-muted-foreground">Each campaign has a designated focal person shown on the donor contribution page (Contact card) and the campaign detail page.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <FocalTab
                focalPersons={focalPersons}
                setFocalPersons={setFocalPersons}
                focalEdit={focalEdit}
                setFocalEdit={setFocalEdit}
                focalFormOpen={focalFormOpen}
                setFocalFormOpen={setFocalFormOpen}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 4 — CHANGEMAKERS                                          */}
        {/* ============================================================ */}
        <TabsContent value="changemakers" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Changemakers</CardTitle>
              <p className="text-[10px] text-muted-foreground">Beneficiaries, alumni sponsors, researchers, and partners featured on campaign pages. Each has a name, role, affiliation, and a short testimonial quote.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ChangemakerTab
                changemakers={changemakers}
                setChangemakers={setChangemakers}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 5 — DEFAULT EMAILS                                        */}
        {/* ============================================================ */}
        <TabsContent value="emails" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Default Email Templates</CardTitle>
              <p className="text-[10px] text-muted-foreground">All outgoing emails triggered by the contribution journey — donor confirmations, receipts, recurring-setup notices, help-enquiry templates, admin refund notices. Edit subject and body inline.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <EmailsTab initialTemplates={initialEmailTemplates} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 6 — NOTICES & BANNERS                                     */}
        {/* ============================================================ */}
        <TabsContent value="notices" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">In-Page Notices &amp; Banners</CardTitle>
              <p className="text-[10px] text-muted-foreground">Manage all default copy that appears on the contribution page: cookie banner, session warning, anonymous disclaimer, direct-debit authorisation, tax-form optional note, form-expiry notice.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <NoticesTab initialNotices={initialNotices} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 8 — ZAKAT CALCULATOR PRESETS                              */}
        {/* §Per Task 6, also includes a "Nisab Rate Configuration"      */}
        {/* section at the top of the ZakatCalcPresetsTab sub-component    */}
        {/* for managing JAWHAR gold rates (Gold & Silver Zakat).          */}
        {/* ============================================================ */}
        <TabsContent value="zakat-calc" className="space-y-4">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Zakat Calculator Presets (KIRAAN ZAKAT PENDAPATAN)</CardTitle>
              <p className="text-[10px] text-muted-foreground">
                Configure both the Nisab Rate Configuration (JAWHAR gold rates for Gold &amp; Silver Zakat, pushed to the donor-facing Nisab calculator) AND the default amounts + caps used in the donor-facing Zakat Earnings Calculator (sections A–I per JAWHAR / MAIPk formula). The calculator pyscript definition (formulas + per-child amounts + Zakat rate) is also editable here. Click <strong>Save &amp; Push to Frontend</strong> (Nisab) or <strong>Push refresh presets</strong> (Zakat Earnings) to write the current configuration to sessionStorage — the donor-facing calculators will reflect the new values on their next mount.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ZakatCalcPresetsTab />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* §SharedSiteFooter removed — backend pages don't use the front-end footer. */}
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: CampaignsTab                                  */
/* ============================================================ */

function CampaignsTab({
  campaigns,
  setCampaigns,
  categoryConfigs,
  focalPersons,
  changemakers,
}: {
  campaigns: CampaignRecord[];
  setCampaigns: React.Dispatch<React.SetStateAction<CampaignRecord[]>>;
  categoryConfigs: CategoryMinConfig[];
  focalPersons: FocalPerson[];
  changemakers: Changemaker[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(campaigns[0]?.id ?? null);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<CampaignRecord> | null>(null);

  const selected = campaigns.find(c => c.id === selectedId);
  const focalById = (id: string) => focalPersons.find(f => f.id === id);
  const cmById = (id: string) => changemakers.find(c => c.id === id);

  const startNew = () => {
    const id = 'cmp-' + Date.now();
    setDraft({ id, name: '', category: categoryConfigs[0]?.key ?? '', goal: 0, raised: 0, progress: 0, startDate: new Date().toISOString().slice(0, 10), endDate: '', status: 'draft', focalId: focalPersons[0]?.id ?? '', changemakerIds: [], narrative: '', sdgGoals: [], calendarDate: '' });
    setFormOpen(true);
  };

  const startEdit = (c: CampaignRecord) => {
    setDraft({ ...c });
    setFormOpen(true);
  };

  const saveDraft = () => {
    if (!draft) return;
    setCampaigns(prev => {
      const exists = prev.some(c => c.id === draft.id);
      const updated = exists ? prev.map(c => c.id === draft.id ? (draft as CampaignRecord) : c) : [...prev, draft as CampaignRecord];
      // §Push campaign list to sessionStorage so the donor Contribution
      // page reflects the updated campaigns on next mount.
      try {
        sessionStorage.setItem('contribution_campaign_configs', JSON.stringify(updated));
      } catch (e) {}
      // §Push Student Affairs calendar-linked campaigns to a separate
      // sessionStorage key so the homepage calendar can read them. Per
      // user spec: "for student affairs category should have the option
      // add to calendar ... linked to the main calendar in student affairs".
      try {
        const calendarActivities = updated
          .filter(c => c.category === 'Student Affairs' && c.calendarDate && c.status === 'published')
          .map(c => ({
            id: c.id,
            title: c.name,
            sdg: c.sdgGoals[0] ? `${c.sdgGoals[0]}: ${SDG_GOAL_LIST.find(g => g.key === c.sdgGoals[0])?.name ?? ''}` : 'SDG 4: Quality Education',
            date: c.calendarDate,
            spots: 100,
            enrolled: Math.round((c.raised / c.goal) * 100),
            location: 'UTP Campus',
          }));
        sessionStorage.setItem('contribution_calendar_activities', JSON.stringify(calendarActivities));
      } catch (e) {}
      return updated;
    });
    setFormOpen(false);
    setDraft(null);
  };

  const deleteCampaign = (id: string) => {
    if (!confirm('Delete this campaign? This cannot be undone.')) return;
    setCampaigns(prev => prev.filter(c => c.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] text-muted-foreground">{campaigns.length} campaigns · {campaigns.filter(c => c.status === 'published').length} published · {campaigns.filter(c => c.status === 'draft').length} draft</p>
        <Button size="sm" className="text-[10px] h-8 bg-emerald-600 hover:bg-emerald-700" onClick={startNew}>+ New campaign</Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* LEFT — list */}
        <div className="lg:col-span-1 space-y-2 max-h-[480px] overflow-y-auto pr-1">
          {campaigns.map(c => {
            const focal = focalById(c.focalId);
            return (
              <div
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`p-3 border rounded-lg cursor-pointer transition-colors ${selectedId === c.id ? 'border-emerald-400 bg-emerald-50/30 ring-1 ring-emerald-200' : 'hover:bg-muted/30'}`}
              >
                <div className="flex items-center justify-between">
                  <Badge variant={c.status === 'published' ? 'secondary' : 'outline'} className={`text-[8px] ${c.status === 'published' ? 'bg-emerald-100 text-emerald-700' : c.status === 'draft' ? 'border-amber-300 text-amber-700' : 'border-red-300 text-red-700'}`}>{c.status}</Badge>
                  <span className="text-[9px] text-muted-foreground">{c.progress}%</span>
                </div>
                <div className="text-[11px] font-medium mt-1">{c.name}</div>
                <div className="text-[9px] text-muted-foreground mt-0.5">{c.category}</div>
                <div className="text-[9px] text-muted-foreground mt-0.5">Focal: {focal?.name ?? '—'}</div>
              </div>
            );
          })}
        </div>

        {/* RIGHT — detail / form */}
        <div className="lg:col-span-2">
          {formOpen && draft ? (
            <div className="border-2 border-emerald-200 rounded-lg p-4 bg-emerald-50/20 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-semibold">{campaigns.some(c => c.id === draft.id) ? 'Edit campaign' : 'New campaign'}</div>
                <button onClick={() => { setFormOpen(false); setDraft(null); }} className="text-[10px] text-blue-600 underline">Cancel</button>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <Label className="text-[10px] text-muted-foreground">Campaign Name</Label>
                  <Input value={draft.name ?? ''} onChange={e => setDraft({ ...draft, name: e.target.value })} className="h-9 text-[11px] mt-1" />
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">Category</Label>
                  <select value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
                    {categoryConfigs.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">Status</Label>
                  <select value={draft.status} onChange={e => setDraft({ ...draft, status: e.target.value as CampaignRecord['status'] })} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="paused">Paused</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">Goal (MYR)</Label>
                  <Input type="number" value={draft.goal ?? 0} onChange={e => setDraft({ ...draft, goal: Number(e.target.value) })} className="h-9 text-[11px] mt-1" />
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">Raised (MYR)</Label>
                  <Input type="number" value={draft.raised ?? 0} onChange={e => setDraft({ ...draft, raised: Number(e.target.value) })} className="h-9 text-[11px] mt-1" />
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">Start Date</Label>
                  <Input type="date" value={draft.startDate ?? ''} onChange={e => setDraft({ ...draft, startDate: e.target.value })} className="h-9 text-[11px] mt-1" />
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">End Date</Label>
                  <Input type="date" value={draft.endDate ?? ''} onChange={e => setDraft({ ...draft, endDate: e.target.value })} className="h-9 text-[11px] mt-1" />
                </div>
                <div className="md:col-span-2">
                  <Label className="text-[10px] text-muted-foreground">Focal Person</Label>
                  <select value={draft.focalId} onChange={e => setDraft({ ...draft, focalId: e.target.value })} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
                    <option value="">— Select focal —</option>
                    {focalPersons.map(f => <option key={f.id} value={f.id}>{f.name} ({f.position})</option>)}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <Label className="text-[10px] text-muted-foreground">Changemakers (visible on campaign page)</Label>
                  <div className="grid md:grid-cols-2 gap-2 mt-1 max-h-40 overflow-y-auto p-2 border rounded-md bg-white">
                    {changemakers.map(cm => {
                      const checked = (draft.changemakerIds ?? []).includes(cm.id);
                      return (
                        <label key={cm.id} className="flex items-start gap-2 p-2 rounded hover:bg-muted/30 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const next = checked
                                ? (draft.changemakerIds ?? []).filter(x => x !== cm.id)
                                : [...(draft.changemakerIds ?? []), cm.id];
                              setDraft({ ...draft, changemakerIds: next });
                            }}
                            className="mt-0.5 w-3.5 h-3.5 accent-emerald-600"
                          />
                          <div className="min-w-0">
                            <div className="text-[10px] font-medium">{cm.name}</div>
                            <div className="text-[9px] text-muted-foreground">{cm.role} · {cm.affiliation}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div className="md:col-span-2">
                  <Label className="text-[10px] text-muted-foreground">Narrative / Description</Label>
                  <textarea
                    value={draft.narrative ?? ''}
                    onChange={e => setDraft({ ...draft, narrative: e.target.value })}
                    className="w-full mt-1 min-h-[100px] p-2 text-[10px] border rounded-md resize-y bg-white"
                    placeholder="Short paragraph describing the campaign's purpose and impact."
                  />
                </div>
                {/* §SDG multi-select — min 1, max 4 per user spec. If more
                    than 4 are selected they only show on the campaign detail
                    page (not the homepage calendar). */}
                <div className="md:col-span-2">
                  <Label className="text-[10px] text-muted-foreground">SDG Goals (min 1, max 4 shown on homepage/calendar; all shown on campaign detail)</Label>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-1.5 mt-1 max-h-32 overflow-y-auto p-1.5 border rounded-md bg-white">
                    {SDG_GOAL_LIST.map(g => {
                      const checked = (draft.sdgGoals ?? []).includes(g.key);
                      const canSelect = (draft.sdgGoals ?? []).length < 4 || checked;
                      return (
                        <label key={g.key} className={`flex items-center gap-1 p-1 rounded text-[9px] cursor-pointer ${checked ? 'bg-emerald-50 border border-emerald-300' : canSelect ? 'hover:bg-muted/30 border border-transparent' : 'opacity-40 cursor-not-allowed border border-transparent'}`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!canSelect}
                            onChange={() => {
                              const next = checked
                                ? (draft.sdgGoals ?? []).filter(x => x !== g.key)
                                : [...(draft.sdgGoals ?? []), g.key];
                              if (next.length === 0) { alert('Minimum 1 SDG goal required.'); return; }
                              if (next.length > 4 && !confirm('More than 4 SDG goals selected — these will only show on the campaign detail page, not on the homepage/calendar. Continue?')) return;
                              setDraft({ ...draft, sdgGoals: next });
                            }}
                            className="w-3 h-3 accent-emerald-600"
                          />
                          <span className={`inline-block w-2 h-2 rounded-full ${g.color} flex-shrink-0`} />
                          <span className="truncate">{g.key}</span>
                        </label>
                      );
                    })}
                  </div>
                  {(draft.sdgGoals ?? []).length > 4 && <p className="text-[8px] text-amber-700 mt-0.5">Note: {draft.sdgGoals.length} SDG goals selected — only the first 4 will show on the homepage calendar/cards. All {draft.sdgGoals.length} will show on the campaign detail page.</p>}
                </div>
                {/* §Calendar date — shown only for "Student Affairs" category.
                    Links the campaign to the main calendar on the homepage. */}
                {draft.category === 'Student Affairs' && (
                  <div className="md:col-span-2">
                    <Label className="text-[10px] text-muted-foreground">Calendar Date (links this campaign to the homepage SDG calendar)</Label>
                    <Input type="date" value={draft.calendarDate ?? ''} onChange={e => setDraft({ ...draft, calendarDate: e.target.value })} className="h-9 text-[11px] mt-1 w-48" />
                  </div>
                )}
              </div>
              <div className="flex gap-2 pt-2 border-t">
                <Button variant="outline" size="sm" className="text-[10px] h-8 flex-1" onClick={() => { setFormOpen(false); setDraft(null); }}>Cancel</Button>
                <Button size="sm" className="text-[10px] h-8 flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={saveDraft}>Save campaign</Button>
              </div>
            </div>
          ) : selected ? (
            <div className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Badge variant={selected.status === 'published' ? 'secondary' : 'outline'} className={`text-[8px] ${selected.status === 'published' ? 'bg-emerald-100 text-emerald-700' : 'border-amber-300 text-amber-700'}`}>{selected.status}</Badge>
                  <h3 className="text-sm font-semibold mt-1">{selected.name}</h3>
                  <p className="text-[10px] text-muted-foreground">{selected.category}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="text-[10px] h-8" onClick={() => startEdit(selected)}>Edit</Button>
                  <Button variant="outline" size="sm" className="text-[10px] h-8 border-red-300 text-red-700 hover:bg-red-50" onClick={() => deleteCampaign(selected.id)}>Delete</Button>
                </div>
              </div>
              <Separator />
              <div className="grid md:grid-cols-2 gap-3 text-[11px]">
                <div><span className="text-muted-foreground">Goal:</span> <strong>MYR {selected.goal.toLocaleString()}</strong></div>
                <div><span className="text-muted-foreground">Raised:</span> <strong className="text-emerald-700">MYR {selected.raised.toLocaleString()}</strong></div>
                <div><span className="text-muted-foreground">Progress:</span> <strong>{selected.progress}%</strong></div>
                <div><span className="text-muted-foreground">Date range:</span> {selected.startDate} → {selected.endDate || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground mb-1">Narrative</div>
                <p className="text-[11px] leading-relaxed">{selected.narrative}</p>
              </div>
              <Separator />
              <div>
                <div className="text-[10px] text-muted-foreground mb-2">Focal Person</div>
                {(() => {
                  const f = focalById(selected.focalId);
                  if (!f) return <div className="text-[10px] text-muted-foreground italic">No focal assigned.</div>;
                  return (
                    <div className="border rounded-lg p-2.5 bg-emerald-50/30">
                      <div className="text-[11px] font-semibold">{f.name}</div>
                      <div className="text-[9px] text-muted-foreground">{f.position}</div>
                      <div className="text-[9px] text-muted-foreground mt-1">{f.phone} · {f.email}</div>
                    </div>
                  );
                })()}
              </div>
              <Separator />
              <div>
                <div className="text-[10px] text-muted-foreground mb-2">Changemakers ({selected.changemakerIds.length})</div>
                {selected.changemakerIds.length === 0 ? (
                  <div className="text-[10px] text-muted-foreground italic">No changemakers linked.</div>
                ) : (
                  <div className="space-y-2">
                    {selected.changemakerIds.map(id => {
                      const cm = cmById(id);
                      if (!cm) return null;
                      return (
                        <div key={id} className="border rounded-lg p-2.5">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-[11px] font-semibold">{cm.name}</div>
                              <div className="text-[9px] text-muted-foreground">{cm.role} · {cm.affiliation}</div>
                            </div>
                            <Badge variant="outline" className="text-[8px]">{cm.visible ? 'Visible' : 'Hidden'}</Badge>
                          </div>
                          {cm.quote && <p className="text-[10px] italic text-muted-foreground mt-1.5 leading-relaxed">"{cm.quote}"</p>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">Select a campaign on the left to view its details, or click "+ New campaign" to create one.</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: FocalTab                                       */
/* ============================================================ */

function FocalTab({
  focalPersons,
  setFocalPersons,
  focalEdit,
  setFocalEdit,
  focalFormOpen,
  setFocalFormOpen,
}: {
  focalPersons: FocalPerson[];
  setFocalPersons: React.Dispatch<React.SetStateAction<FocalPerson[]>>;
  focalEdit: FocalPerson | null;
  setFocalEdit: (p: FocalPerson | null) => void;
  focalFormOpen: boolean;
  setFocalFormOpen: (b: boolean) => void;
}) {
  const startNew = () => {
    setFocalEdit({ id: 'fp-' + Date.now(), name: '', position: '', phone: '+605-368-8000 ext. ', email: '@utp.edu.my' });
    setFocalFormOpen(true);
  };
  const startEdit = (f: FocalPerson) => { setFocalEdit({ ...f }); setFocalFormOpen(true); };
  const save = () => {
    if (!focalEdit) return;
    setFocalPersons(prev => {
      const exists = prev.some(f => f.id === focalEdit.id);
      if (exists) return prev.map(f => f.id === focalEdit.id ? focalEdit : f);
      return [...prev, focalEdit];
    });
    setFocalFormOpen(false);
    setFocalEdit(null);
  };
  const del = (id: string) => {
    if (!confirm('Delete this focal person? Campaigns linked to this person will need reassignment.')) return;
    setFocalPersons(prev => prev.filter(f => f.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] text-muted-foreground">{focalPersons.length} focal persons</p>
        <Button size="sm" className="text-[10px] h-8 bg-emerald-600 hover:bg-emerald-700" onClick={startNew}>+ Add focal person</Button>
      </div>
      {focalFormOpen && focalEdit && (
        <div className="border-2 border-emerald-200 rounded-lg p-4 bg-emerald-50/20 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-semibold">{focalPersons.some(f => f.id === focalEdit.id) ? 'Edit focal' : 'New focal'}</div>
            <button onClick={() => { setFocalFormOpen(false); setFocalEdit(null); }} className="text-[10px] text-blue-600 underline">Cancel</button>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div><Label className="text-[10px] text-muted-foreground">Name</Label><Input value={focalEdit.name} onChange={e => setFocalEdit({ ...focalEdit, name: e.target.value })} className="h-9 text-[11px] mt-1" /></div>
            <div><Label className="text-[10px] text-muted-foreground">Position</Label><Input value={focalEdit.position} onChange={e => setFocalEdit({ ...focalEdit, position: e.target.value })} className="h-9 text-[11px] mt-1" /></div>
            <div><Label className="text-[10px] text-muted-foreground">Phone</Label><Input value={focalEdit.phone} onChange={e => setFocalEdit({ ...focalEdit, phone: e.target.value })} className="h-9 text-[11px] mt-1" /></div>
            <div><Label className="text-[10px] text-muted-foreground">Email</Label><Input type="email" value={focalEdit.email} onChange={e => setFocalEdit({ ...focalEdit, email: e.target.value })} className="h-9 text-[11px] mt-1" /></div>
          </div>
          <div className="flex gap-2 pt-2 border-t">
            <Button variant="outline" size="sm" className="text-[10px] h-8 flex-1" onClick={() => { setFocalFormOpen(false); setFocalEdit(null); }}>Cancel</Button>
            <Button size="sm" className="text-[10px] h-8 flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={save}>Save focal</Button>
          </div>
        </div>
      )}
      <div className="grid md:grid-cols-2 gap-3">
        {focalPersons.map(f => (
          <div key={f.id} className="border rounded-lg p-3 space-y-1.5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold flex-shrink-0">{f.name.split(' ').slice(-2, -1)[0]?.[0] ?? '?'}{f.name.split(' ').slice(-1)[0]?.[0] ?? ''}</div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold truncate">{f.name}</div>
                  <div className="text-[9px] text-muted-foreground">{f.position}</div>
                </div>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <button onClick={() => startEdit(f)} className="text-[9px] text-blue-600 underline">Edit</button>
                <button onClick={() => del(f.id)} className="text-[9px] text-red-600 underline ml-1">Del</button>
              </div>
            </div>
            <div className="text-[9px] text-muted-foreground font-mono">{f.phone}</div>
            <div className="text-[9px] text-blue-600 underline">{f.email}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: ChangemakerTab                                */
/* ============================================================ */

function ChangemakerTab({
  changemakers,
  setChangemakers,
}: {
  changemakers: Changemaker[];
  setChangemakers: React.Dispatch<React.SetStateAction<Changemaker[]>>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<Changemaker | null>(null);

  const startNew = () => {
    setDraft({ id: 'cm-' + Date.now(), name: '', role: '', affiliation: '', quote: '', visible: true });
    setFormOpen(true);
  };
  const startEdit = (c: Changemaker) => { setDraft({ ...c }); setFormOpen(true); };
  const save = () => {
    if (!draft) return;
    setChangemakers(prev => {
      const exists = prev.some(c => c.id === draft.id);
      if (exists) return prev.map(c => c.id === draft.id ? draft : c);
      return [...prev, draft];
    });
    setFormOpen(false);
    setDraft(null);
  };
  const del = (id: string) => {
    if (!confirm('Delete this changemaker?')) return;
    setChangemakers(prev => prev.filter(c => c.id !== id));
  };
  const toggleVisible = (id: string) => {
    setChangemakers(prev => prev.map(c => c.id === id ? { ...c, visible: !c.visible } : c));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] text-muted-foreground">{changemakers.length} changemakers · {changemakers.filter(c => c.visible).length} visible</p>
        <Button size="sm" className="text-[10px] h-8 bg-emerald-600 hover:bg-emerald-700" onClick={startNew}>+ Add changemaker</Button>
      </div>
      {formOpen && draft && (
        <div className="border-2 border-emerald-200 rounded-lg p-4 bg-emerald-50/20 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-semibold">{changemakers.some(c => c.id === draft.id) ? 'Edit changemaker' : 'New changemaker'}</div>
            <button onClick={() => { setFormOpen(false); setDraft(null); }} className="text-[10px] text-blue-600 underline">Cancel</button>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div><Label className="text-[10px] text-muted-foreground">Name</Label><Input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} className="h-9 text-[11px] mt-1" /></div>
            <div><Label className="text-[10px] text-muted-foreground">Role</Label><Input value={draft.role} onChange={e => setDraft({ ...draft, role: e.target.value })} className="h-9 text-[11px] mt-1" placeholder="e.g. Scholarship Recipient, Alumna Sponsor" /></div>
            <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Affiliation</Label><Input value={draft.affiliation} onChange={e => setDraft({ ...draft, affiliation: e.target.value })} className="h-9 text-[11px] mt-1" placeholder="e.g. Faculty of Computing & Informatics, Class of 2010" /></div>
            <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Quote (testimonial)</Label><textarea value={draft.quote} onChange={e => setDraft({ ...draft, quote: e.target.value })} className="w-full mt-1 min-h-[80px] p-2 text-[10px] border rounded-md resize-y bg-white" placeholder="Short testimonial quote (1-2 sentences)." /></div>
            <div className="md:col-span-2 flex items-center gap-2">
              <input type="checkbox" id="cm-visible" checked={draft.visible} onChange={e => setDraft({ ...draft, visible: e.target.checked })} className="w-3.5 h-3.5 accent-emerald-600" />
              <Label htmlFor="cm-visible" className="text-[10px] cursor-pointer">Visible on campaign pages</Label>
            </div>
          </div>
          <div className="flex gap-2 pt-2 border-t">
            <Button variant="outline" size="sm" className="text-[10px] h-8 flex-1" onClick={() => { setFormOpen(false); setDraft(null); }}>Cancel</Button>
            <Button size="sm" className="text-[10px] h-8 flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={save}>Save changemaker</Button>
          </div>
        </div>
      )}
      <div className="grid md:grid-cols-2 gap-3">
        {changemakers.map(c => (
          <div key={c.id} className={`border rounded-lg p-3 space-y-1.5 ${c.visible ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold">{c.name}</div>
                <div className="text-[9px] text-muted-foreground">{c.role}</div>
                <div className="text-[9px] text-muted-foreground">{c.affiliation}</div>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <button onClick={() => startEdit(c)} className="text-[9px] text-blue-600 underline">Edit</button>
                <button onClick={() => del(c.id)} className="text-[9px] text-red-600 underline ml-1">Del</button>
              </div>
            </div>
            {c.quote && <p className="text-[10px] italic text-muted-foreground leading-relaxed border-l-2 border-muted pl-2.5">"{c.quote}"</p>}
            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => toggleVisible(c.id)}
                className={`relative inline-flex items-center w-9 h-5 rounded-full transition-colors ${c.visible ? 'bg-emerald-500' : 'bg-gray-300'}`}
                title={c.visible ? 'Visible — click to hide' : 'Hidden — click to show'}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transform transition-transform ${c.visible ? 'translate-x-4' : 'translate-x-0'}`} />
              </button>
              <Badge variant="outline" className="text-[8px]">{c.visible ? 'Visible' : 'Hidden'}</Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: EmailsTab                                     */
/* ============================================================ */

function EmailsTab({ initialTemplates }: { initialTemplates: EmailTemplate[] }) {
  const [templates, setTemplates] = useState<EmailTemplate[]>(initialTemplates);
  const [editId, setEditId] = useState<string | null>(templates[0]?.id ?? null);
  const [dirty, setDirty] = useState(false);

  const selected = templates.find(t => t.id === editId);

  const updateField = (field: 'subject' | 'body' | 'audience' | 'active', value: any) => {
    if (!selected) return;
    setTemplates(prev => prev.map(t => t.id === selected.id ? { ...t, [field]: value, lastUpdated: new Date().toISOString().slice(0, 10) } : t));
    setDirty(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] text-muted-foreground">{templates.length} email templates · {templates.filter(t => t.active).length} active</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="text-[10px] h-8" onClick={() => { setTemplates(initialTemplates); setDirty(false); }} disabled={!dirty}>Reset</Button>
          <Button size="sm" className="text-[10px] h-8 bg-emerald-600 hover:bg-emerald-700" onClick={() => { alert('Wireframe: Saved email templates.'); setDirty(false); }} disabled={!dirty}>{dirty ? 'Save changes' : 'No changes'}</Button>
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        {/* LEFT — list */}
        <div className="lg:col-span-1 space-y-2 max-h-[500px] overflow-y-auto pr-1">
          {templates.map(t => (
            <div
              key={t.id}
              onClick={() => setEditId(t.id)}
              className={`p-2.5 border rounded-lg cursor-pointer transition-colors ${editId === t.id ? 'border-emerald-400 bg-emerald-50/30 ring-1 ring-emerald-200' : 'hover:bg-muted/30'} ${!t.active ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="text-[8px]">{t.audience}</Badge>
                <span className="text-[8px] text-muted-foreground">{t.lastUpdated}</span>
              </div>
              <div className="text-[10px] font-medium mt-1 truncate">{t.label}</div>
              <div className="text-[9px] text-muted-foreground font-mono truncate">{t.key}</div>
            </div>
          ))}
        </div>
        {/* RIGHT — editor */}
        <div className="lg:col-span-2">
          {selected ? (
            <div className="border rounded-lg p-4 space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <Label className="text-[10px] text-muted-foreground">Template Key</Label>
                  <Input value={selected.key} disabled className="h-9 text-[11px] mt-1 font-mono bg-muted/30" />
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">Audience</Label>
                  <select value={selected.audience} onChange={e => updateField('audience', e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
                    <option value="donor">Donor</option>
                    <option value="admin">Admin</option>
                    <option value="fundraising">Fundraising team</option>
                    <option value="all">All</option>
                  </select>
                </div>
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground">Label (internal name)</Label>
                <Input value={selected.label} disabled className="h-9 text-[11px] mt-1 bg-muted/30" />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground">Subject Line</Label>
                <Input value={selected.subject} onChange={e => updateField('subject', e.target.value)} className="h-9 text-[11px] mt-1" />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground">Body</Label>
                <textarea
                  value={selected.body}
                  onChange={e => updateField('body', e.target.value)}
                  className="w-full mt-1 min-h-[280px] p-3 text-[10px] leading-relaxed font-mono border rounded-md resize-y bg-white"
                  spellCheck={false}
                />
                <p className="text-[9px] text-muted-foreground mt-1">Placeholders like [Donor Name], [Campaign Name], [Amount], [Transaction ID] are substituted at send time.</p>
              </div>
              <div className="flex items-center gap-2 p-2 border rounded-md bg-muted/20">
                <input type="checkbox" id="tpl-active" checked={selected.active} onChange={e => updateField('active', e.target.checked)} className="w-3.5 h-3.5 accent-emerald-600" />
                <Label htmlFor="tpl-active" className="text-[10px] cursor-pointer">Active (sends when triggered)</Label>
                <span className="text-[9px] text-muted-foreground ml-auto">Last updated: {selected.lastUpdated}</span>
              </div>
            </div>
          ) : (
            <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">Select a template on the left to edit it.</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: NoticesTab                                    */
/* ============================================================ */

function NoticesTab({ initialNotices }: { initialNotices: NoticeRecord[] }) {
  const [notices, setNotices] = useState<NoticeRecord[]>(initialNotices);
  const [editId, setEditId] = useState<string | null>(notices[0]?.id ?? null);
  const [dirty, setDirty] = useState(false);

  const selected = notices.find(n => n.id === editId);

  const updateField = (field: keyof NoticeRecord, value: any) => {
    if (!selected) return;
    setNotices(prev => prev.map(n => n.id === selected.id ? { ...n, [field]: value } : n));
    setDirty(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] text-muted-foreground">{notices.length} notices · {notices.filter(n => n.active).length} active</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="text-[10px] h-8" onClick={() => { setNotices(initialNotices); setDirty(false); }} disabled={!dirty}>Reset</Button>
          <Button size="sm" className="text-[10px] h-8 bg-emerald-600 hover:bg-emerald-700" onClick={() => { alert('Wireframe: Saved notices.'); setDirty(false); }} disabled={!dirty}>{dirty ? 'Save changes' : 'No changes'}</Button>
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        {/* LEFT — list */}
        <div className="lg:col-span-1 space-y-2 max-h-[500px] overflow-y-auto pr-1">
          {notices.map(n => (
            <div
              key={n.id}
              onClick={() => setEditId(n.id)}
              className={`p-2.5 border rounded-lg cursor-pointer transition-colors ${editId === n.id ? 'border-emerald-400 bg-emerald-50/30 ring-1 ring-emerald-200' : 'hover:bg-muted/30'} ${!n.active ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="text-[8px]">{n.type}</Badge>
                <span className="text-[8px] text-muted-foreground">{n.placement}</span>
              </div>
              <div className="text-[10px] font-medium mt-1 truncate">{n.label}</div>
              <div className="text-[9px] text-muted-foreground font-mono truncate">{n.key}</div>
            </div>
          ))}
        </div>
        {/* RIGHT — editor */}
        <div className="lg:col-span-2">
          {selected ? (
            <div className="border rounded-lg p-4 space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <Label className="text-[10px] text-muted-foreground">Notice Key</Label>
                  <Input value={selected.key} disabled className="h-9 text-[11px] mt-1 font-mono bg-muted/30" />
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">Type</Label>
                  <select value={selected.type} onChange={e => updateField('type', e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
                    <option value="banner">Banner</option>
                    <option value="modal">Modal</option>
                    <option value="inline">Inline</option>
                  </select>
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">Label (internal name)</Label>
                  <Input value={selected.label} onChange={e => updateField('label', e.target.value)} className="h-9 text-[11px] mt-1" />
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">Placement</Label>
                  <select value={selected.placement} onChange={e => updateField('placement', e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
                    <option value="top">Top of page</option>
                    <option value="footer">Footer</option>
                    <option value="modal">Modal popup</option>
                    <option value="inline">Inline (context-specific)</option>
                  </select>
                </div>
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground">Message (copy)</Label>
                <textarea
                  value={selected.message}
                  onChange={e => updateField('message', e.target.value)}
                  className="w-full mt-1 min-h-[140px] p-3 text-[10px] leading-relaxed border rounded-md resize-y bg-white"
                  spellCheck={false}
                />
                <p className="text-[9px] text-muted-foreground mt-1">Markdown-like **bold** and [ ] checkbox syntax supported in modals.</p>
              </div>
              <div className="flex items-center gap-2 p-2 border rounded-md bg-muted/20">
                <input type="checkbox" id="ntc-active" checked={selected.active} onChange={e => updateField('active', e.target.checked)} className="w-3.5 h-3.5 accent-emerald-600" />
                <Label htmlFor="ntc-active" className="text-[10px] cursor-pointer">Active (shows on the contribution page)</Label>
              </div>
              {/* Preview */}
              <div>
                <Label className="text-[10px] text-muted-foreground">Preview</Label>
                <div className={`mt-1 p-3 rounded-md border ${selected.type === 'banner' ? 'bg-blue-50 border-blue-200 text-blue-900' : selected.type === 'modal' ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-muted/20 border-muted text-foreground'}`}>
                  <div className="text-[8px] text-muted-foreground uppercase mb-1">{selected.type} · {selected.placement}</div>
                  <div className="text-[11px] leading-relaxed">{selected.message}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">Select a notice on the left to edit it.</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: CurrentPriorityTab                            */
/* ============================================================ */

function CurrentPriorityTab({ categories }: { categories: string[] }) {
  // §Default seed list — matches the donor-facing Help tab fallback.
  const DEFAULT_NEEDS = ['Library', 'Grants', 'Special Projects'];

  // §Read the existing selection + last-updated timestamp from
  // sessionStorage on mount. If none, fall back to the default seed list
  // and an empty timestamp. The "Push refresh selection" button writes
  // the current selection + a fresh timestamp back to sessionStorage so
  // the donor-facing Contribution page Help tab can pick it up.
  const [selected, setSelected] = useState<string[]>(() => {
    try {
      const raw = sessionStorage.getItem('contribution_priority_needs');
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.needs)) return d.needs;
      }
    } catch (e) {}
    return DEFAULT_NEEDS;
  });
  const [lastUpdated, setLastUpdated] = useState<string>(() => {
    try {
      const raw = sessionStorage.getItem('contribution_priority_needs');
      if (raw) {
        const d = JSON.parse(raw);
        if (typeof d.lastUpdated === 'string') return d.lastUpdated;
      }
    } catch (e) {}
    return '—';
  });
  const [justPushed, setJustPushed] = useState(false);

  // §Format timestamp as "ddd-mmm-yyyy HH:MM AM/PM" — e.g. "10-Sep-2026 08:49 PM".
  const formatTimestamp = (d: Date) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = days[d.getDay()];
    const date = String(d.getDate()).padStart(2, '0');
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${day}-${month}-${year} ${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  };

  const toggle = (cat: string) => {
    setSelected(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);
  };

  // §Push refresh selection — write the current selection + a fresh
  // timestamp to sessionStorage. The donor-facing Contribution page Help
  // tab reads this on its next mount and displays the updated list + date.
  // This applies whether the selection changed OR was maintained as-is —
  // per user spec "whenever the category are changed or maintained as is
  // a refresh selection can be pushed to update the date".
  const pushRefresh = () => {
    const ts = formatTimestamp(new Date());
    const payload = JSON.stringify({ needs: selected, lastUpdated: ts });
    try { sessionStorage.setItem('contribution_priority_needs', payload); } catch (e) {}
    setLastUpdated(ts);
    setJustPushed(true);
    setTimeout(() => setJustPushed(false), 2500);
  };

  const resetDefaults = () => {
    if (!confirm('Reset to default priority needs (Library, Grants, Special Projects)? This does NOT push the refresh — click "Push refresh selection" afterwards to update the donor-facing page.')) return;
    setSelected(DEFAULT_NEEDS);
  };

  return (
    <div className="space-y-4">
      {/* Status row */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <p className="text-[10px] text-muted-foreground">
          {selected.length} categor{selected.length === 1 ? 'y' : 'ies'} selected · Last updated: <span className="font-mono font-semibold">{lastUpdated}</span>
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="text-[10px] h-8" onClick={resetDefaults}>Reset to defaults</Button>
          <Button
            size="sm"
            className="text-[10px] h-8 bg-emerald-600 hover:bg-emerald-700"
            onClick={pushRefresh}
          >
            {justPushed ? ' Refresh pushed' : 'Push refresh selection'}
          </Button>
        </div>
      </div>

      {/* Selection grid — checkbox list of all categories */}
      <div>
        <Label className="text-[10px] text-muted-foreground mb-2 block">
          Select the categories that represent UTP&apos;s current priority funding needs (shown to donors on the Help tab):
        </Label>
        <div className="grid md:grid-cols-3 gap-2">
          {categories.map(cat => {
            const checked = selected.includes(cat);
            return (
              <label
                key={cat}
                className={`flex items-center gap-2 p-2.5 rounded-md border text-[11px] cursor-pointer transition-colors ${
                  checked
                    ? 'border-emerald-400 bg-emerald-50/40 font-medium'
                    : 'border-muted hover:bg-muted/30'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(cat)}
                  className="w-3.5 h-3.5 accent-emerald-600"
                />
                <span className="flex-1">{cat}</span>
                {checked && <span className="text-emerald-600 text-[10px]">{'\u2713'}</span>}
              </label>
            );
          })}
        </div>
      </div>

      {/* Current selection preview */}
      <div className="p-3 border rounded-lg bg-muted/20 space-y-2">
        <div className="text-[11px] font-semibold text-foreground">Current selection preview (donor-facing)</div>
        <div className="flex flex-wrap gap-1.5">
          {selected.length > 0 ? (
            selected.map((n, i) => (
              <span key={n + i} className="px-2 py-1 rounded-full border border-emerald-300 text-emerald-700 bg-emerald-50/40 text-[10px] font-medium">
                {n}
              </span>
            ))
          ) : (
            <span className="text-[10px] text-muted-foreground italic">No categories selected — the donor-facing Help tab will fall back to its default list.</span>
          )}
        </div>
        <p className="text-[9px] text-muted-foreground italic">Priorities are reviewed and updated by the University as needs evolve.</p>
        <p className="text-[9px] text-muted-foreground">Last updated on: <span className="font-mono">{lastUpdated}</span></p>
      </div>

      {/* Info note */}
      <div className="p-2.5 border-l-2 border-emerald-300 bg-emerald-50/30 text-[10px] text-emerald-900 leading-relaxed">
        <strong>How this works.</strong> The donor-facing Contribution page Help tab reads <code className="font-mono">contribution_priority_needs</code> from sessionStorage on mount. Clicking <em>Push refresh selection</em> writes the current selection + a fresh timestamp to sessionStorage — this applies whether the selection changed OR was maintained as-is. The donor will see the updated list + timestamp the next time they open the Contribution page (or after a page refresh).
      </div>
    </div>
  );
}

/* ============================================================ */
/* SUB-COMPONENT: ZakatCalcPresetsTab                            */
/*                                                              */
/* Backend editor for the Zakat Calculator presets. Admin can   */
/* edit:                                                        */
/*   - Section A defaults (gaji pokok, elaun, komisyen, bonus,   */
/*     lain-lain)                                                */
/*   - Section B caps (diri max, isteri, ibu bapa, rawatan,      */
/*     kesihatan kronik, kwsp/ltat default)                     */
/*   - Section D (Nisab threshold)                              */
/*   - Section F (Tabung Haji default)                          */
/*   - Section H (Zakat rate, e.g. 2.5%)                        */
/*   - Per-child amounts (anak bawah tanggungan × RM2,300; anak  */
/*     IPT × RM2,800) — editable for future changes              */
/*   - Calculator pyscript — a code-block editor that defines    */
/*     the formula as a Python-like script (for future-proofing  */
/*     when the formula needs to be updated without code changes)*/
/*                                                              */
/* All presets are written to sessionStorage (key:               */
/* 'contribution_zakat_calc_presets') on "Push refresh presets"  */
/* click — the donor-facing ZakatCalculator reads it on mount.  */
/* ============================================================ */

function ZakatCalcPresetsTab() {
  // §Default presets — match the JAWHAR / MAIPk formula provided in the
  // user spec. Read from sessionStorage on initial render so admin sees
  // the same configuration the donor sees.
  const DEFAULT_PRESETS = {
    // §gajiPokok defaults to 0 per user spec — should not be pre-filled with 120000.
    gajiPokok: 0, elaun: 0, komisyen: 0, bonus: 0, lainLain: 0,
    diriMax: 10800, isteri: 5000,
    anakBawahTanggungan: 0, anakIPT: 0,
    ibuBapaMax: 3000, rawatanMax: 500, kesihatanKronikMax: 2400,
    kwspLtat: 2800, nisab: 45385.90, tabungHaji: 111, zakatRate: 0.025,
    // §Per-child amounts — editable in case JAWHAR revises the formula.
    anakBawahPerChild: 2300, anakIPTPerChild: 2800,
  };

  // §Nisab Rate Configuration (Task 6) — JAWHAR gold rates for the
  // current Islamic month. The donor-facing Nisab Calculator (Gold &
  // Silver Zakat sub-type on the contribution page) reads this snapshot
  // from sessionStorage ('contribution_zakat_nisab_config') on mount.
  // Falls back to the JAWHAR Safar 1448H sample data from the user spec.
  const ISLAMIC_MONTHS = ['Muharram', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jamadilawal', 'Jamadilakhir', 'Rejab', 'Syaaban', 'Ramadan', 'Syawal', 'Zulkaedah', 'Zulhijah'];
  const DEFAULT_NISAB_RATES: number[] = [519.44, 525.50, 530.20, 528.75, 535.00, 540.10, 538.20, 545.30, 550.00, 548.50, 552.00, 558.40, 560.20, 555.80, 548.90, 544.30, 542.00, 538.50, 535.20, 540.80, 571.28];
  const [nisabMonth, setNisabMonth] = useState('Safar');
  const [nisabYear, setNisabYear] = useState('1448H');
  const [nisabRates, setNisabRates] = useState<number[]>(() => {
    try {
      const raw = sessionStorage.getItem('contribution_zakat_nisab_config');
      if (raw) {
        const d = JSON.parse(raw);
        if (d && Array.isArray(d.rates) && d.rates.length === 21) return d.rates.map((r: any) => Number(r) || 0);
      }
    } catch (e) {}
    return DEFAULT_NISAB_RATES;
  });
  const [nisabDirty, setNisabDirty] = useState(false);
  const [nisabJustPushed, setNisabJustPushed] = useState(false);

  // §Auto-calculated Nisab fields (read-only). Recomputed on every render
  // from the current nisabRates snapshot. Total = sum of 21 rates,
  // Monthly Average = Total / 21, Nisab = Monthly Average × 85.
  const nisabTotal = Number(nisabRates.reduce((s, r) => s + (Number(r) || 0), 0).toFixed(2));
  const nisabLowest = nisabRates.length > 0 ? Math.min(...nisabRates.map(r => Number(r) || 0)) : 0;
  const nisabHighest = nisabRates.length > 0 ? Math.max(...nisabRates.map(r => Number(r) || 0)) : 0;
  const nisabTradingDays = nisabRates.length || 21;
  const nisabAverage = nisabTradingDays > 0 ? Number((nisabTotal / nisabTradingDays).toFixed(2)) : 0;
  const nisabThreshold = Number((nisabAverage * 85).toFixed(2));

  const updateNisabRate = (idx: number, value: number) => {
    setNisabRates(prev => prev.map((r, i) => i === idx ? Math.max(0, value) : r));
    setNisabDirty(true);
  };

  // §Per Task 8 — excel-style editable table. Admin can add a new row
  // at the bottom when a new trading day's rate comes in (instead of
  // re-entering all 21 rows). Each row has a remove (×) button. The
  // Total + Average + Nisab auto-recalculate live as rows change.
  const addNisabRow = () => {
    setNisabRates(prev => [...prev, 0]);
    setNisabDirty(true);
  };
  const removeNisabRow = (idx: number) => {
    setNisabRates(prev => prev.filter((_, i) => i !== idx));
    setNisabDirty(true);
  };

  // §Save & Push to Frontend — writes the nisab config snapshot to
  // sessionStorage so the donor-facing Nisab Calculator (Gold & Silver
  // Zakat sub-type) reads it on its next mount.
  const pushNisabConfig = () => {
    try {
      sessionStorage.setItem('contribution_zakat_nisab_config', JSON.stringify({
        month: nisabMonth,
        year: nisabYear,
        rates: nisabRates,
        total: nisabTotal,
        lowest: nisabLowest,
        highest: nisabHighest,
        average: nisabAverage,
        tradingDays: nisabTradingDays,
        nisab: nisabThreshold,
      }));
    } catch (e) {}
    setNisabDirty(false);
    setNisabJustPushed(true);
    setTimeout(() => setNisabJustPushed(false), 2500);
  };

  const resetNisabDefaults = () => {
    if (!confirm('Reset the Nisab gold rates to the JAWHAR Safar 1448H sample defaults? This does NOT push the refresh — click "Save & Push to Frontend" afterwards to update the donor-facing Nisab calculator.')) return;
    setNisabMonth('Safar');
    setNisabYear('1448H');
    setNisabRates(DEFAULT_NISAB_RATES);
    setNisabDirty(true);
  };

  // §Fitrah Rate Configuration (Task 9) — drives the donor-facing
  // Zakat Fitrah calculator on the contribution page. Three editable
  // rates: basic (8.00), moderate (15.00), premium (25.00). Pushed to
  // sessionStorage 'contribution_zakat_fitrah_rates' on Save. Falls
  // back to the MAIS defaults if no entry exists.
  const DEFAULT_FITRAH_RATES = { basic: 8.00, moderate: 15.00, premium: 25.00 };
  const [fitrahRates, setFitrahRates] = useState(() => {
    try {
      const raw = sessionStorage.getItem('contribution_zakat_fitrah_rates');
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          return {
            basic: Number(d.basic) || DEFAULT_FITRAH_RATES.basic,
            moderate: Number(d.moderate) || DEFAULT_FITRAH_RATES.moderate,
            premium: Number(d.premium) || DEFAULT_FITRAH_RATES.premium,
          };
        }
      }
    } catch (e) {}
    return DEFAULT_FITRAH_RATES;
  });
  const [fitrahDirty, setFitrahDirty] = useState(false);
  const [fitrahJustPushed, setFitrahJustPushed] = useState(false);

  const updateFitrahRate = (tier: 'basic' | 'moderate' | 'premium', value: number) => {
    setFitrahRates(prev => ({ ...prev, [tier]: Math.max(0, value) }));
    setFitrahDirty(true);
  };

  const pushFitrahRates = () => {
    try {
      sessionStorage.setItem('contribution_zakat_fitrah_rates', JSON.stringify({
        basic: fitrahRates.basic,
        moderate: fitrahRates.moderate,
        premium: fitrahRates.premium,
      }));
    } catch (e) {}
    setFitrahDirty(false);
    setFitrahJustPushed(true);
    setTimeout(() => setFitrahJustPushed(false), 2500);
  };

  const resetFitrahDefaults = () => {
    if (!confirm('Reset the Fitrah rates to the MAIS defaults (RM 8.00 / 15.00 / 25.00)? This does NOT push the refresh — click "Save & Push to Frontend" afterwards to update the donor-facing Zakat Fitrah calculator.')) return;
    setFitrahRates(DEFAULT_FITRAH_RATES);
    setFitrahDirty(true);
  };

  const [presets, setPresets] = useState(() => {
    try {
      const raw = sessionStorage.getItem('contribution_zakat_calc_presets');
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') return { ...DEFAULT_PRESETS, ...d };
      }
    } catch (e) {}
    return DEFAULT_PRESETS;
  });
  const [pyscript, setPyscript] = useState(() => {
    try {
      const raw = sessionStorage.getItem('contribution_zakat_calc_pyscript');
      if (raw) return raw;
    } catch (e) {}
    return `# Zakat Pendapatan calculator — pyscript definition
# Used by the donor-facing Zakat Calculator (sections A-I).
# Edit this script when the formula needs to be updated without
# code changes. The live system evaluates this script server-side
# and returns the computed Zakat amount.

def calculate_zakat(income_a, deductions_b, nisab, tabung_haji, rate, anak_bawah_count, anak_ipt_count, anak_bawah_per_child, anak_ipt_per_child):
    # A — total annual income
    A = income_a
    # B — total allowed deductions
    B = deductions_b
    # C — net income
    C = A - B
    # D — current Nisab
    D = nisab
    # E — eligible Zakat income (only if C >= D)
    E = C if C >= D else 0
    # F — Tabung Haji annual contribution
    F = tabung_haji
    # G — net income after Tabung Haji deduction
    G = E - F
    # H — annual Zakat (UNROUNDED — kept as float for monthly division)
    H_unrounded = G * rate
    annual_zakat = round(H_unrounded, 2)
    # I — monthly Zakat (computed from UNROUNDED H value, per user spec)
    monthly_zakat = round(H_unrounded / 12, 2)
    return {
        'A': A, 'B': B, 'C': C, 'D': D, 'E': E, 'F': F, 'G': G,
        'H_unrounded': H_unrounded, 'annual_zakat': annual_zakat,
        'monthly_zakat': monthly_zakat,
    }`;
  });
  const [dirty, setDirty] = useState(false);
  const [justPushed, setJustPushed] = useState(false);

  const updateField = (field: string, value: number) => {
    setPresets(prev => ({ ...prev, [field]: value }));
    setDirty(true);
  };

  // §Push refresh presets — write the current preset snapshot + pyscript
  // to sessionStorage. The donor-facing ZakatCalculator reads it on next
  // mount, so the admin's changes appear after the donor refreshes the
  // page.
  const pushRefresh = () => {
    try {
      sessionStorage.setItem('contribution_zakat_calc_presets', JSON.stringify(presets));
      sessionStorage.setItem('contribution_zakat_calc_pyscript', pyscript);
    } catch (e) {}
    setDirty(false);
    setJustPushed(true);
    setTimeout(() => setJustPushed(false), 2500);
  };

  const resetDefaults = () => {
    if (!confirm('Reset all calculator presets to JAWHAR / MAIPk defaults? This does NOT push the refresh — click "Push refresh presets" afterwards to update the donor-facing calculator.')) return;
    setPresets(DEFAULT_PRESETS);
    setDirty(true);
  };

  const fmt = (n: number) => `RM ${Number(n).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="space-y-4">
      {/* ============================================================ */}
      {/* §NISAB RATE CONFIGURATION (Task 6) — JAWHAR gold rates for   */}
      {/* the current Islamic month. Drives the donor-facing Nisab      */}
      {/* Calculator (Gold & Silver Zakat sub-type). Pushed to          */}
      {/* sessionStorage 'contribution_zakat_nisab_config'.             */}
      {/* ============================================================ */}
      <div className="p-4 border-2 border-amber-300 rounded-lg bg-amber-50/20 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <div className="text-[11px] font-bold text-amber-900 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[9px] font-bold">N</span>
              Nisab Rate Configuration
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">JAWHAR gold rates for the current Islamic month — drives the Gold &amp; Silver Zakat Nisab calculator on the contribution page (Kadar Nisab = Monthly Average × 85g).</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="text-[10px] h-8 border-amber-300 text-amber-700 hover:bg-amber-50" onClick={resetNisabDefaults}>Reset to defaults</Button>
            <Button size="sm" className="text-[10px] h-8 bg-amber-600 hover:bg-amber-700 text-white" onClick={pushNisabConfig} disabled={!nisabDirty}>
              {nisabJustPushed ? ' Pushed to frontend' : 'Save & Push to Frontend'}
            </Button>
          </div>
        </div>

        {/* §Task 6 — Saturday/Sunday NA note + business-days clarification. */}
        <div className="p-2.5 border-l-2 border-amber-400 bg-amber-50/40 text-[10px] text-amber-900 leading-relaxed">
          <strong>Weekend handling.</strong> Saturday and Sunday rates are marked as <strong>NA</strong> and are <strong>NOT</strong> included in the 21 business-day calculation. Only Monday–Friday trading days count toward the monthly average. If a weekend falls inside the Islamic month, simply skip that day in the grid below — the 21 rows correspond to the 21 business (Mon–Fri) trading days.
        </div>

        {/* §Islamic Month + Year + Trading Days summary — larger inputs + clearer labels per Task 6. */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label className="text-[11px] font-semibold text-amber-900">Islamic Month (Hijri)</Label>
            <select value={nisabMonth} onChange={e => { setNisabMonth(e.target.value); setNisabDirty(true); }} className="w-full h-10 text-[12px] border-2 border-amber-200 rounded-md px-3 mt-1 bg-white font-medium">
              {ISLAMIC_MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <p className="text-[9px] text-muted-foreground mt-0.5">Pick the Islamic month these rates apply to.</p>
          </div>
          <div>
            <Label className="text-[11px] font-semibold text-amber-900">Year (Hijri)</Label>
            <Input value={nisabYear} onChange={e => { setNisabYear(e.target.value); setNisabDirty(true); }} className="h-10 text-[12px] mt-1 border-2 border-amber-200 px-3 font-medium" placeholder="1448H" />
            <p className="text-[9px] text-muted-foreground mt-0.5">Enter the Hijri year (e.g. 1448H).</p>
          </div>
          <div>
            <Label className="text-[11px] font-semibold text-amber-900">Trading Days (Business Days)</Label>
            <Input value={nisabTradingDays} disabled className="h-10 text-[12px] mt-1 border-2 border-amber-200 px-3 bg-amber-50 cursor-not-allowed text-amber-900 font-mono font-semibold" />
            <p className="text-[9px] text-muted-foreground mt-0.5">Auto-updates as rows are added/removed. Default = 21 business days per JAWHAR formula (excludes Sat &amp; Sun).</p>
          </div>
        </div>

        {/* §Excel-style editable gold-rate table (Task 8) — replaces
            the old 21 fixed input grid. Admin can add a new row at
            the bottom when a new trading day's rate comes in (instead
            of re-entering all 21 rows), or remove obsolete rows. The
            Total + Average + Nisab auto-recalculate live as rows
            change. Each row has a remove (×) button. */}
        <div>
          <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
            <div className="text-[11px] font-semibold text-amber-900">Gold Rates per Gram (Excel-style — add/remove rows)</div>
            <div className="text-[9px] text-muted-foreground italic">Edit any row below. Saturday &amp; Sunday are excluded — only Mon–Fri trading days count. Click "+ Add Row" to append a new trading day; click the red × to remove a row.</div>
          </div>
          {/* §Running total + average display — shown above the table so
              the admin sees the live values as they edit. */}
          <div className="mb-2 p-2 border-2 border-amber-200 rounded-md bg-amber-50/40 flex items-center justify-between flex-wrap gap-3 text-[11px]">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-amber-900"><strong>Rows:</strong> <span className="font-mono font-bold">{nisabRates.length}</span></span>
              <span className="text-muted-foreground">|</span>
              <span className="text-amber-900"><strong>Running Total:</strong> <span className="font-mono font-bold">RM {nisabTotal.toFixed(2)}</span></span>
              <span className="text-muted-foreground">|</span>
              <span className="text-amber-900"><strong>Running Average:</strong> <span className="font-mono font-bold">RM {nisabAverage.toFixed(2)}</span></span>
            </div>
            <span className="text-amber-900 font-mono font-bold">Nisab = RM {nisabThreshold.toFixed(2)}</span>
          </div>
          {/* §Table header + rows. */}
          <div className="border-2 border-amber-200 rounded-md overflow-hidden bg-white">
            <div className="grid grid-cols-[40px_1fr_140px_40px] gap-0 bg-amber-100 border-b border-amber-300">
              <div className="p-2 text-[10px] font-bold text-amber-900 text-center">#</div>
              <div className="p-2 text-[10px] font-bold text-amber-900">Day Label</div>
              <div className="p-2 text-[10px] font-bold text-amber-900 text-right">RM per gram</div>
              <div className="p-2 text-[10px] font-bold text-amber-900 text-center">×</div>
            </div>
            {nisabRates.map((r, i) => (
              <div key={i} className="grid grid-cols-[40px_1fr_140px_40px] gap-0 border-b border-amber-100 last:border-b-0 hover:bg-amber-50/30">
                <div className="p-2 text-[11px] text-muted-foreground font-mono text-center self-center">{i + 1}</div>
                <div className="p-2 text-[11px] text-foreground self-center">
                  Day {i + 1}
                  <span className="text-[9px] text-muted-foreground italic ml-2">({i < 5 ? 'Week 1' : i < 10 ? 'Week 2' : i < 15 ? 'Week 3' : 'Week 4+'})</span>
                </div>
                <div className="p-2">
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={r}
                    onChange={e => updateNisabRate(i, Math.max(0, Number(e.target.value)))}
                    className="h-9 text-[12px] font-mono font-semibold text-right border-2 border-amber-200 focus:border-amber-400 px-2"
                  />
                </div>
                <div className="p-2 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => removeNisabRow(i)}
                    disabled={nisabRates.length <= 1}
                    title={nisabRates.length <= 1 ? 'Cannot remove the last row' : 'Remove this row'}
                    aria-label="Remove this row"
                    className="w-7 h-7 flex items-center justify-center rounded-md border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addNisabRow}
            className="w-full mt-2 flex items-center justify-center gap-1.5 py-2 border-2 border-dashed border-amber-300 rounded-md text-[10px] font-medium text-amber-700 hover:bg-amber-50"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Add Row (new trading day)
          </button>
        </div>

        {/* §Auto-calculated fields (read-only) — clearer labels per Task 6. */}
        <div>
          <div className="text-[11px] font-semibold text-amber-900 mb-2">Auto-calculated (read-only)</div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            <div>
              <Label className="text-[10px] font-semibold text-amber-900">Total (Jumlah Harga)</Label>
              <Input value={nisabTotal.toFixed(2)} disabled className="h-10 text-[12px] mt-0.5 bg-amber-50 border-2 border-amber-200 cursor-not-allowed font-mono font-semibold text-amber-900 text-right" />
            </div>
            <div>
              <Label className="text-[10px] font-semibold text-amber-900">Lowest (Harga Terendah)</Label>
              <Input value={nisabLowest.toFixed(2)} disabled className="h-10 text-[12px] mt-0.5 bg-amber-50 border-2 border-amber-200 cursor-not-allowed font-mono font-semibold text-amber-900 text-right" />
            </div>
            <div>
              <Label className="text-[10px] font-semibold text-amber-900">Highest (Harga Tertinggi)</Label>
              <Input value={nisabHighest.toFixed(2)} disabled className="h-10 text-[12px] mt-0.5 bg-amber-50 border-2 border-amber-200 cursor-not-allowed font-mono font-semibold text-amber-900 text-right" />
            </div>
            <div>
              <Label className="text-[10px] font-semibold text-amber-900">Monthly Average (Purata Bulanan)</Label>
              <Input value={nisabAverage.toFixed(2)} disabled className="h-10 text-[12px] mt-0.5 bg-amber-100 border-2 border-amber-300 cursor-not-allowed font-mono font-semibold text-amber-900 text-right" />
            </div>
            <div>
              <Label className="text-[10px] font-bold text-amber-900">Nisab Threshold (× 85g)</Label>
              <Input value={nisabThreshold.toFixed(2)} disabled className="h-10 text-[13px] mt-0.5 bg-amber-200 border-2 border-amber-400 cursor-not-allowed font-mono font-bold text-amber-900 text-right" />
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2 font-mono">Formula: Nisab = (Monthly Average × 85g) = ({nisabAverage.toFixed(2)} × 85) = <span className="font-bold text-amber-900 text-[12px]">{nisabThreshold.toFixed(2)}</span></p>
        </div>

        <div className="p-2.5 border-l-2 border-amber-300 bg-amber-50/30 text-[10px] text-amber-900 leading-relaxed">
          <strong>How this works.</strong> The donor-facing Nisab Calculator (Gold &amp; Silver Zakat sub-type on the contribution page) reads <code className="font-mono">contribution_zakat_nisab_config</code> from sessionStorage on mount. Clicking <em>Save &amp; Push to Frontend</em> writes the current snapshot (month + year + 21 rates + computed fields) to sessionStorage — the donor will see the updated rates the next time they open the Gold &amp; Silver Zakat calculator (or after a page refresh).
        </div>
      </div>

      {/* ============================================================ */}
      {/* §FITRAH RATE CONFIGURATION (Task 9) — drives the donor-facing */}
      {/* Zakat Fitrah calculator on the contribution page. 3 editable  */}
      {/* rates: basic / moderate / premium. Pushed to sessionStorage   */}
      {/* 'contribution_zakat_fitrah_rates' on Save.                   */}
      {/* ============================================================ */}
      <div className="p-4 border-2 border-amber-300 rounded-lg bg-amber-50/20 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <div className="text-[11px] font-bold text-amber-900 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[9px] font-bold">F</span>
              Fitrah Rate Configuration
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Zakat Fitrah per-person rates — set by the State Religious Council (MAIS). Drives the Zakat Fitrah calculator on the contribution page (Total = number of people × selected rate).</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="text-[10px] h-8 border-amber-300 text-amber-700 hover:bg-amber-50" onClick={resetFitrahDefaults}>Reset to defaults</Button>
            <Button size="sm" className="text-[10px] h-8 bg-amber-600 hover:bg-amber-700 text-white" onClick={pushFitrahRates} disabled={!fitrahDirty}>
              {fitrahJustPushed ? ' Pushed to frontend' : 'Save & Push to Frontend'}
            </Button>
          </div>
        </div>

        {/* §3 editable rate tiers. */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {([
            { key: 'basic',    label: 'Basic (Staple)',   hint: 'Standard staple food rate (e.g. rice)' },
            { key: 'moderate', label: 'Moderate',          hint: 'Mid-tier staple food rate' },
            { key: 'premium',  label: 'Premium',           hint: 'Higher-tier staple food rate' },
          ] as const).map(t => (
            <div key={t.key} className="p-3 border-2 border-amber-200 rounded-md bg-white">
              <Label className="text-[11px] font-semibold text-amber-900">{t.label}</Label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-2.5 text-[11px] font-semibold text-muted-foreground pointer-events-none">RM</span>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={fitrahRates[t.key]}
                  onChange={e => updateFitrahRate(t.key, Math.max(0, Number(e.target.value)))}
                  className="h-10 text-[12px] font-mono font-semibold text-right border-2 border-amber-200 focus:border-amber-400 pl-10"
                />
              </div>
              <p className="text-[9px] text-muted-foreground mt-1">{t.hint}</p>
            </div>
          ))}
        </div>

        {/* §Preview — total at each tier for a family of 4. */}
        <div className="p-3 border rounded-lg bg-muted/20 space-y-1">
          <div className="text-[11px] font-semibold text-foreground">Preview — Fitrah payable for a family of 4</div>
          <div className="grid grid-cols-3 gap-2 text-[10px] text-amber-900">
            <div>Basic (4 × RM {fitrahRates.basic.toFixed(2)}): <span className="font-mono font-bold">RM {(4 * fitrahRates.basic).toFixed(2)}</span></div>
            <div>Moderate (4 × RM {fitrahRates.moderate.toFixed(2)}): <span className="font-mono font-bold">RM {(4 * fitrahRates.moderate).toFixed(2)}</span></div>
            <div>Premium (4 × RM {fitrahRates.premium.toFixed(2)}): <span className="font-mono font-bold">RM {(4 * fitrahRates.premium).toFixed(2)}</span></div>
          </div>
        </div>

        <div className="p-2.5 border-l-2 border-amber-300 bg-amber-50/30 text-[10px] text-amber-900 leading-relaxed">
          <strong>How this works.</strong> The donor-facing Zakat Fitrah calculator (Zakat Fitrah sub-type on the contribution page) reads <code className="font-mono">contribution_zakat_fitrah_rates</code> from sessionStorage on mount. Clicking <em>Save &amp; Push to Frontend</em> writes the current 3-tier snapshot (basic + moderate + premium) to sessionStorage — the donor will see the updated rates the next time they open the Zakat Fitrah calculator (or after a page refresh).
        </div>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-2">
        <p className="text-[10px] text-muted-foreground">{Object.keys(presets).length} preset fields · {dirty ? 'Unsaved changes' : 'No changes'}</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="text-[10px] h-8" onClick={resetDefaults}>Reset to defaults</Button>
          <Button size="sm" className="text-[10px] h-8 bg-emerald-600 hover:bg-emerald-700" onClick={pushRefresh} disabled={!dirty}>
            {justPushed ? ' Refresh pushed' : 'Push refresh presets'}
          </Button>
        </div>
      </div>

      {/* §Section A — Income source defaults */}
      <div>
        <div className="text-[11px] font-semibold text-foreground mb-2">A. Pendapatan dari semua sumber — defaults</div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {[
            { key: 'gajiPokok', label: 'Gaji Pokok' },
            { key: 'elaun',     label: 'Elaun' },
            { key: 'komisyen',  label: 'Komisyen' },
            { key: 'bonus',     label: 'Bonus' },
            { key: 'lainLain',  label: 'Lain-Lain' },
          ].map(f => (
            <div key={f.key}>
              <Label className="text-[10px] text-muted-foreground">{f.label}</Label>
              <Input type="number" min={0} step="0.01" value={presets[f.key as keyof typeof presets] as number} onChange={e => updateField(f.key, Math.max(0, Number(e.target.value)))} className="h-8 text-[11px] mt-1" />
            </div>
          ))}
        </div>
      </div>

      {/* §Section B — Allowed deduction caps */}
      <div>
        <div className="text-[11px] font-semibold text-foreground mb-2">B. Tolak perbelanjaan yang dibenarkan — caps &amp; defaults</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {[
            { key: 'diriMax',           label: 'Diri max (setahun)' },
            { key: 'isteri',            label: 'Isteri default' },
            { key: 'ibuBapaMax',        label: 'Ibu Bapa max (setahun)' },
            { key: 'rawatanMax',        label: 'Rawatan max' },
            { key: 'kesihatanKronikMax', label: 'Kesihatan Kronik max' },
            { key: 'kwspLtat',          label: 'KWSP / LTAT default' },
            { key: 'anakBawahPerChild', label: 'Anak bawah tanggungan per child' },
            { key: 'anakIPTPerChild',   label: 'Anak IPT per child' },
          ].map(f => (
            <div key={f.key}>
              <Label className="text-[10px] text-muted-foreground">{f.label}</Label>
              <Input type="number" min={0} step="0.01" value={presets[f.key as keyof typeof presets] as number} onChange={e => updateField(f.key, Math.max(0, Number(e.target.value)))} className="h-8 text-[11px] mt-1" />
            </div>
          ))}
        </div>
      </div>

      {/* §Sections D, F, H — Nisab, Tabung Haji, Zakat rate */}
      <div>
        <div className="text-[11px] font-semibold text-foreground mb-2">D / F / H — Nisab, Tabung Haji, Zakat rate</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <div>
            <Label className="text-[10px] text-muted-foreground">D. Nisab Semasa (current threshold)</Label>
            <Input type="number" min={0} step="0.01" value={presets.nisab} onChange={e => updateField('nisab', Math.max(0, Number(e.target.value)))} className="h-8 text-[11px] mt-1" />
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground">F. Tabung Haji (annual default)</Label>
            <Input type="number" min={0} step="0.01" value={presets.tabungHaji} onChange={e => updateField('tabungHaji', Math.max(0, Number(e.target.value)))} className="h-8 text-[11px] mt-1" />
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground">H. Zakat rate (e.g. 0.025 for 2.5%)</Label>
            <Input type="number" min={0} step="0.001" value={presets.zakatRate} onChange={e => updateField('zakatRate', Math.max(0, Number(e.target.value)))} className="h-8 text-[11px] mt-1" />
          </div>
        </div>
      </div>

      {/* §Preview — computed Zakat with current presets */}
      <div className="p-3 border rounded-lg bg-muted/20 space-y-1">
        <div className="text-[11px] font-semibold text-foreground">Preview — default calculation with current presets</div>
        <p className="text-[10px] text-muted-foreground">Income A: <span className="font-mono">{fmt(presets.gajiPokok + presets.elaun + presets.komisyen + presets.bonus + presets.lainLain)}</span> · Deductions B: <span className="font-mono">{fmt(presets.diriMax + presets.isteri + presets.ibuBapaMax + presets.kesihatanKronikMax + presets.kwspLtat)}</span> · Nisab: <span className="font-mono">{fmt(presets.nisab)}</span></p>
        {(() => {
          const A = presets.gajiPokok + presets.elaun + presets.komisyen + presets.bonus + presets.lainLain;
          const B = presets.diriMax + presets.isteri + presets.ibuBapaMax + presets.kesihatanKronikMax + presets.kwspLtat;
          const C = A - B;
          const E = C >= presets.nisab ? C : 0;
          const G = E - presets.tabungHaji;
          const H = G * presets.zakatRate;
          const monthly = Number((H / 12).toFixed(2));
          return (
            <p className="text-[10px] text-amber-900">Annual Zakat: <span className="font-mono font-bold">{fmt(Number(H.toFixed(2)))}</span> · Monthly Zakat (from unrounded H): <span className="font-mono font-bold">{fmt(monthly)}</span></p>
          );
        })()}
      </div>

      {/* §Calculator pyscript editor — for future-proofing the formula. */}
      <div>
        <Label className="text-[10px] text-muted-foreground mb-1.5 block">Calculator Pyscript (Python definition)</Label>
        <textarea
          value={pyscript}
          onChange={e => { setPyscript(e.target.value); setDirty(true); }}
          className="w-full min-h-[280px] p-3 text-[10px] leading-relaxed font-mono border rounded-md resize-y bg-white"
          spellCheck={false}
        />
        <p className="text-[9px] text-muted-foreground mt-1 italic">This script is evaluated server-side when computing Zakat for the donor. Edit it only when the formula needs to be revised (e.g. when JAWHAR updates the per-child amounts or the Zakat rate).</p>
      </div>

      <div className="p-2.5 border-l-2 border-emerald-300 bg-emerald-50/30 text-[10px] text-emerald-900 leading-relaxed">
        <strong>How this works.</strong> The donor-facing Zakat Calculator reads <code className="font-mono">contribution_zakat_calc_presets</code> from sessionStorage on mount. Clicking <em>Push refresh presets</em> writes the current preset snapshot + pyscript to sessionStorage — the donor will see the updated values the next time they open the Zakat Calculator (or after a page refresh).
      </div>
    </div>
  );
}
