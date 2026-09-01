// Mock data for wireframe screens

export const campaigns = [
  { id: 'C001', name: 'Endowed Chair in AI & Data Science', category: 'Endowed Chairs', goal: 2000000, raised: 1450000, donors: 87, status: 'Active', endDate: '2026-12-31' },
  { id: 'C002', name: 'Student Emergency Fund', category: 'Student Affairs Programs', goal: 500000, raised: 500000, donors: 234, status: 'Completed', endDate: '2026-06-30' },
  { id: 'C003', name: 'Green Campus Research Initiative', category: 'Research', goal: 1200000, raised: 680000, donors: 45, status: 'Active', endDate: '2027-03-31' },
  { id: 'C004', name: 'Library Digital Transformation', category: 'Library', goal: 800000, raised: 320000, donors: 56, status: 'Active', endDate: '2026-09-30' },
  { id: 'C005', name: 'Cultural Diversity Grant Programme', category: 'Grants', goal: 300000, raised: 175000, donors: 38, status: 'Active', endDate: '2027-01-15' },
  { id: 'C006', name: 'Engineering Lab Upgrade', category: 'Capital Projects', goal: 3500000, raised: 890000, donors: 12, status: 'Active', endDate: '2027-06-30' },
];

export const donations = [
  { id: 'TXN-2026-00847', donor: 'Ahmad bin Ismail', email: 'a.ismail@petronas.com', amount: 50000, campaign: 'Endowed Chair in AI & Data Science', date: '2026-08-28', status: 'Confirmed', method: 'Credit Card', tier: 'P90', receipt: 'RCP-2026-00847' },
  { id: 'TXN-2026-00846', donor: 'Siti Nurhaliza binti Abdullah', email: 'siti.n@gmail.com', amount: 500, campaign: 'Student Emergency Fund', date: '2026-08-28', status: 'Confirmed', method: 'Online Banking', tier: 'P30', receipt: 'RCP-2026-00846' },
  { id: 'TXN-2026-00845', donor: 'Anonymous', email: 'anon@anon.com', amount: 10000, campaign: 'Green Campus Research Initiative', date: '2026-08-27', status: 'Confirmed', method: 'Bank Transfer', tier: 'P50', receipt: 'RCP-2026-00845' },
  { id: 'TXN-2026-00844', donor: 'Tan Wei Ming', email: 'twm@shell.com', amount: 250000, campaign: 'Endowed Chair in AI & Data Science', date: '2026-08-27', status: 'Pending Finance', method: 'Corporate Transfer', tier: 'P90', receipt: '-' },
  { id: 'TXN-2026-00843', donor: 'Nurul Aini binti Hassan', email: 'nurul@utp.edu.my', amount: 200, campaign: 'Library Digital Transformation', date: '2026-08-26', status: 'Confirmed', method: 'Debit Card', tier: 'P10', receipt: 'RCP-2026-00843' },
  { id: 'TXN-2026-00842', donor: 'Mohamed Rizal bin Ali', email: 'rizal@exxonmobil.com', amount: 15000, campaign: 'Student Emergency Fund', date: '2026-08-26', status: 'Confirmed', method: 'Credit Card', tier: 'P70', receipt: 'RCP-2026-00842' },
];

export const kanbanData = {
  'New Prospect': [
    { id: 'P001', name: 'Petronas Chemicals Group', contact: 'Dato Razif', value: 500000, lastAction: 'Initial contact via LinkedIn', pyramid: 'P90' },
    { id: 'P002', name: 'Tenaga Nasional Berhad', contact: 'Encik Kamal', value: 200000, lastAction: 'Event introduction', pyramid: 'P70' },
  ],
  'Contacted': [
    { id: 'P003', name: 'Shell Malaysia', contact: 'Ms. Sarah Lim', value: 300000, lastAction: 'Meeting scheduled Sep 5', pyramid: 'P90' },
    { id: 'P004', name: 'Malaysia Airports Holdings', contact: 'Encik Hafiz', value: 100000, lastAction: 'Proposal sent Aug 20', pyramid: 'P50' },
  ],
  'Proposal': [
    { id: 'P005', name: 'Sime Darby Plantation', contact: 'Mr. James Tan', value: 150000, lastAction: 'MOU draft under legal review', pyramid: 'P70' },
  ],
  'Committed': [
    { id: 'P006', name: 'ExxonMobil Malaysia', contact: 'Dato Farid', value: 250000, lastAction: 'Pledge signed, first instalment received', pyramid: 'P90' },
  ],
};

export const npsData = {
  siteWide: { score: 62, promoters: 72, passives: 18, detractors: 10, total: 1240 },
  byCampaign: [
    { campaign: 'Endowed Chair in AI & Data Science', score: 71, responses: 87 },
    { campaign: 'Student Emergency Fund', score: 58, responses: 234 },
    { campaign: 'Green Campus Research Initiative', score: 65, responses: 45 },
    { campaign: 'Library Digital Transformation', score: 54, responses: 56 },
  ],
};

export const frequencyData = [
  { band: 'RM 1 – 10,000', count: 312, total: 1560000 },
  { band: 'RM 10,001 – 20,000', count: 89, total: 1340000 },
  { band: 'RM 20,001 – 30,000', count: 45, total: 1125000 },
  { band: 'RM 30,001 – 50,000', count: 28, total: 1120000 },
  { band: 'RM 50,001 – 100,000', count: 18, total: 1350000 },
  { band: 'RM 100,001 – 200,000', count: 8, total: 1200000 },
  { band: 'RM 200,001 – 500,000', count: 4, total: 1200000 },
  { band: 'RM 500,001 and above', count: 2, total: 1500000 },
];

export const donorPyramid = [
  { tier: 'P90', label: 'Transformational', range: 'RM 500K+', count: 6, percentage: 1 },
  { tier: 'P70', label: 'Major', range: 'RM 100K – 500K', count: 24, percentage: 5 },
  { tier: 'P50', label: 'Leadership', range: 'RM 50K – 100K', count: 48, percentage: 10 },
  { tier: 'P30', label: 'Core', range: 'RM 10K – 50K', count: 156, percentage: 32 },
  { tier: 'P10', label: 'Broad Base', range: '< RM 10K', count: 256, percentage: 52 },
];

export const categories = [
  'Scholarships', 'Academic Programs', 'Endowed Chairs', 'Research',
  'Student Affairs Programs', 'Grants', 'Library', 'Capital Projects'
];

export const clauseLibrary = [
  { id: 'CL-01', name: 'Naming Rights', description: 'Defines naming rights for endowed positions, facilities, or programmes in recognition of donor contributions.', status: 'Active', lastReview: '2026-07-15' },
  { id: 'CL-02', name: 'Use Restriction / Reversion', description: 'Specifies permitted use of donated funds and conditions under which remaining funds revert to the institution.', status: 'Active', lastReview: '2026-07-15' },
  { id: 'CL-03', name: 'Reporting Cadence', description: 'Establishes frequency and format of impact reports provided to the donor post-contribution.', status: 'Active', lastReview: '2026-06-01' },
  { id: 'CL-04', name: 'Publicity Rights', description: 'Governs the use of donor name, likeness, and testimonial in university publications and media.', status: 'Active', lastReview: '2026-08-01' },
  { id: 'CL-05', name: 'Tax Receipt Terms', description: 'Outlines terms for issuing tax-deductible receipts per LHDN requirements for approved institutions.', status: 'Active', lastReview: '2026-07-20' },
  { id: 'CL-06', name: 'Clawback Provisions', description: 'Terms for recovery of funds in capital projects where milestones or conditions are not met.', status: 'Under Review', lastReview: '2026-05-10' },
];

export const alumniEvents = [
  { id: 'E001', title: 'UTP Homecoming 2026', date: '2026-10-15', type: 'Homecoming', rsvp: 189, capacity: 300, status: 'Open' },
  { id: 'E002', title: 'Mentorship Programme Kick-off', date: '2026-09-20', type: 'Mentorship', rsvp: 45, capacity: 60, status: 'Open' },
  { id: 'E003', title: 'Industry Networking Night', date: '2026-09-10', type: 'Engagement', rsvp: 78, capacity: 100, status: 'Closing Soon' },
  { id: 'E004', title: 'Volunteer Day — Community Outreach', date: '2026-08-20', type: 'Volunteering', rsvp: 30, capacity: 30, status: 'Full' },
];

export const newsTracker = [
  { company: 'Petronas Chemicals Group', headline: 'PETRONAS Chemicals records RM2.1B quarterly profit', date: '2026-08-29', priority: 'P90', sentiment: 'Positive' },
  { company: 'Shell Malaysia', headline: 'Shell invests RM500M in green energy transition', date: '2026-08-28', priority: 'P90', sentiment: 'Positive' },
  { company: 'Tenaga Nasional Berhad', headline: 'TNB launches sustainability scholarship programme', date: '2026-08-25', priority: 'P70', sentiment: 'Positive' },
  { company: 'Sime Darby Plantation', headline: 'SDP reports mixed results amid commodity volatility', date: '2026-08-22', priority: 'P70', sentiment: 'Neutral' },
  { company: 'ExxonMobil Malaysia', headline: 'ExxonMobil Malaysia appoints new country chairman', date: '2026-08-20', priority: 'P90', sentiment: 'Neutral' },
];
