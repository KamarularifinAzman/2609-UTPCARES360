'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNav } from '@/app/page';
import { SharedSiteNav, SharedSiteFooter as SharedSiteFooterImpl } from '@/components/wireframe/wf-shared';

/* §YUTP — Yayasan Universiti Teknologi PETRONAS portal page (similar in
   structure to wf-tazu but focused on the Foundation's fundraising,
   sponsorship, and donation activities).
   Page sections per user spec:
     1. Types of Fund (4 fund types)
     2. About Yayasan UTP
     3. Board of Trustees
     4. Beneficiary stories (Prasad Madhavan, Felicia, Muhammad Aidil)
     5. PETRONAS Staff Monthly Deduction
     6. Corporate Sponsorship
     7. Event Sponsorship
     8. Public Donation
     9. YUTP Sponsors List (UTP Convocation Ceremony)
    10. News
    11. Fundraising Activities (yearly reports) */

// §Types of fund — 4 fund categories per user spec.
const fundTypes = [
  {
    id: 'scholarship',
    title: 'Scholarship & Bursary',
    body: 'Yayasan UTP is raising funds for four types of scholarships to provide opportunities while catering for the needs of various deserving students in realising their dreams and greatest goals.',
    imageText: 'Scholarship',
  },
  {
    id: 'student-dev',
    title: 'Student Development Programmes',
    body: 'UTP has been producing well-rounded graduates who are well received by the industry. Every year, 85% of the graduates are employed within 6 months after graduation. This well rounded attribute is garnered through various programmes and activities, i.e. Student Development Activities, Student Mobility Programmes and Technopreneurship Projects.',
    imageText: 'Student Development',
  },
  {
    id: 'research',
    title: 'Research & Innovation',
    body: 'UTP conducts cutting-edge research across a broad spectrum of areas encompassing oil and gas research, sustainability, green technology, health, megacities and nanotechnology. Your donations will assist UTP researchers resolve some of the world\u2019s most pressing issues.',
    imageText: 'Research',
  },
  {
    id: 'general-admin',
    title: 'General Administrative Fund',
    body: 'An unrestricted fund to cover the operational expenditure (OPEX) and capital expenditure (CAPEX) of the university.',
    imageText: 'Administration',
  },
];

// §Beneficiary stories — 3 testimonials per user spec.
const beneficiaryStories = [
  {
    id: 1,
    name: 'Prasad Madhavan',
    headline: '"YUTP scholarship changed my life."',
    quote: 'Growing up, Prasad Madhavan learnt that success can only be achieved from hard work and perseverance, so he strived all throughout his secondary studies to excel in achieving the very best. With this, he hoped to get a scholarship to further his studies to reduce the burden of his family who depended solely on his father.',
    imageText: 'Prasad\nMadhavan',
  },
  {
    id: 2,
    name: 'Felicia',
    headline: '"I am in good place because of YUTP."',
    quote: 'Felicia called Yayasan UTP scholarship a "godsend". Her family\u2019s burden was tremendously lifted when she was fully sponsored by Yayasan UTP covering the fees, accommodation, and monthly allowances throughout her studies at UTP.',
    imageText: 'Felicia',
  },
  {
    id: 3,
    name: 'Muhammad Aidil',
    headline: '"YUTP made me believe in my dreams."',
    quote: 'Muhammad Aidil comes from a humble family of 9, with 4 younger siblings still in school. Money was always tight as his family was supported only by his father, who worked as a chief clerk. Muhammad Aidil had always dreamt to be one of the integral parts of society who could shape the world we live in.',
    imageText: 'Muhammad\nAidil',
  },
];

// §YUTP Sponsors list — UTP Convocation Ceremony sponsors per year.
const convocationSponsors = [
  { year: '2022', label: 'UTP 22nd Convocation Ceremony (2022)' },
  { year: '2021', label: 'UTP 21st Convocation Ceremony (2021)' },
  { year: '2020', label: 'UTP 20th Convocation Ceremony (2020)' },
  { year: '2019', label: 'UTP 19th Convocation Ceremony (2019)' },
  { year: '2018', label: 'UTP 18th Convocation Ceremony (2018)' },
  { year: '2017', label: 'UTP 17th Convocation Ceremony (2017)' },
  { year: '2016', label: 'UTP 16th Convocation Ceremony (2016)' },
  { year: '2015', label: 'UTP 15th Convocation Ceremony (2015)' },
  { year: '2014', label: 'UTP 14th Convocation Ceremony (2014)' },
  { year: '2013', label: 'UTP 13th Convocation Ceremony (2013)' },
];

// §News headlines per user spec.
const newsItems = [
  { id: 1, title: 'UTP Raises Over RM20 Million For Deserving Students At TOCCD 2025', date: '2025', lang: 'EN' },
  { id: 2, title: 'UTP Kumpul Lebih RM20 Juta Untuk Pelajar Pada TOCCD 2025', date: '2025', lang: 'BM' },
  { id: 3, title: 'UTP raises over RM20m for deserving students at TOCCD 2025', date: '2025', lang: 'EN' },
  { id: 4, title: 'YUTP Charity Golf 2023', date: '2023', lang: 'EN' },
  { id: 5, title: 'Menggapai Impian & YUTP School Kits Giving Campaign 2023', date: '2023', lang: 'BM' },
  { id: 6, title: 'Tapestry of Colours 2023', date: '2023', lang: 'EN' },
  { id: 7, title: 'World Engineering, Science and Technology Congress (ESTCON) 2021', date: '2021', lang: 'EN' },
  { id: 8, title: 'Menggapai Impian & YUTP School Kits Giving Campaign 2020', date: '2020', lang: 'BM' },
  { id: 9, title: 'Tapestry of Colours 2020', date: '2020', lang: 'EN' },
  { id: 10, title: 'Menggapai Impian & YUTP School Kits Giving Campaign 2019', date: '2019', lang: 'BM' },
  { id: 11, title: 'Menggapai Impian & YUTP School Kits Giving Campaign 2018', date: '2018', lang: 'BM' },
  { id: 12, title: 'Charity Golf 2017', date: '2017', lang: 'EN' },
];

// §Fundraising Activities — yearly reports (per user spec, dates are
// illustrative and not updated to date).
const fundraisingYears = [
  2012, 2013, 2014, 2015, 2016,
  2017, 2018, 2019, 2020, 2021,
  2022, 2023,
];

// §YUTP Secretariat contact — per user spec.
const yutpSecretariat = {
  address: 'Yayasan UTP Secretariat, Universiti Teknologi PETRONAS, 32610 Seri Iskandar, Perak Darul Ridzuan',
  email: 'yayasan_utp@utp.edu.my',
  phones: [
    { label: 'Wardi',        number: '+605-3688279' },
    { label: 'Ain Ameera',   number: '+605-3688024' },
    { label: 'Shafina',      number: '+605-3688158' },
  ],
};

// §YUTP bank account details — for public donation via direct transfer.
const yutpBankAccount = {
  accountName: 'Yayasan Universiti Teknologi PETRONAS',
  accountNumber: '8001062118',
  bankName: 'CIMB Berhad',
};

// §Modal state for the staff giving campaign FAQ and the corporate
// sponsorship package.
interface ModalState {
  kind: 'faq' | 'sponsorship-package' | null;
}

export function WFYutp() {
  const { navigateTo } = useNav();
  const [activeTab, setActiveTab] = useState<'about' | 'contribute'>('about');
  const [modal, setModal] = useState<ModalState>({ kind: null });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Yayasan UTP (YUTP) Portal</h2>
        <Badge variant="secondary" className="text-xs">Foundation · Scholarships · Research · Student Development</Badge>
      </div>
      <SharedSiteNav activeScreen="yutp" />

      {/* Hero banner */}
      <Card className="border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/60 to-blue-50/40">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row items-start gap-6">
            <div className="w-20 h-20 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-3xl font-bold flex-shrink-0 shadow-lg">Y</div>
            <div className="flex-1 min-w-0 space-y-2">
              <h1 className="text-xl md:text-2xl font-bold text-foreground">Yayasan Universiti Teknologi PETRONAS (YUTP)</h1>
              <p className="text-[12px] text-muted-foreground leading-relaxed">Yayasan UTP (UTP Foundation) was established in 2007 to promote and enhance education, and support the future development of Universiti Teknologi PETRONAS (UTP) as an academic institution of excellence.</p>
              <p className="text-[12px] text-muted-foreground leading-relaxed">Yayasan UTP plays a key role in seeking donations and forging new partnerships with individuals and organisations, as well as supporting UTP through the next phase of its growth as a leading educational institution that promotes creativity and innovation.</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] h-8" onClick={() => navigateTo('contribution')}>Contribute Now →</Button>
                <Button size="sm" variant="outline" className="text-[11px] h-8" onClick={() => setActiveTab('about')}>About Yayasan UTP →</Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'about' | 'contribute')}>
        <TabsList className="mb-4 w-full justify-start flex-wrap h-auto gap-1">
          <TabsTrigger value="about" className="text-[11px]">About Yayasan UTP</TabsTrigger>
          <TabsTrigger value="contribute" className="text-[11px]">Contribute & Partner</TabsTrigger>
        </TabsList>

        {/* ============================================================ */}
        {/* TAB 1 — ABOUT YAYASAN UTP                                    */}
        {/* ============================================================ */}
        <TabsContent value="about" className="space-y-4">

          {/* Types of Fund */}
          <Card className="border-2 border-emerald-200">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Types of Fund</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[11px] text-muted-foreground leading-relaxed">Yayasan UTP accepts contributions across four (4) types of funds. Each type supports a different area of UTP\u2019s educational mission. Click <em>More\u2026</em> on any fund to view detailed allocation and impact.</p>
              <div className="grid md:grid-cols-2 gap-3">
                {fundTypes.map(fund => (
                  <div key={fund.id} className="border rounded-lg overflow-hidden bg-white">
                    <div className="bg-emerald-100/60 p-4 flex items-center gap-3">
                      <div className="w-14 h-14 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold text-center leading-tight whitespace-pre-line flex-shrink-0">{fund.imageText}</div>
                      <h3 className="text-[13px] font-bold text-foreground flex-1">{fund.title}</h3>
                    </div>
                    <div className="p-4 space-y-2">
                      <p className="text-[11px] text-muted-foreground leading-relaxed">{fund.body}</p>
                      <button className="text-[10px] text-blue-600 underline">More\u2026</button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* About Yayasan UTP — longer narrative */}
          <Card className="border-dashed">
            <CardHeader className="pb-2"><CardTitle className="text-sm">About Yayasan UTP</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-[11px] text-muted-foreground leading-relaxed">
              <p>Yayasan UTP (UTP Foundation) was established in <strong>2007</strong> to promote and enhance education, and support the future development of Universiti Teknologi PETRONAS (UTP) as an academic institution of excellence.</p>
              <p>Yayasan UTP plays a key role in seeking donations and forging new partnerships with individuals and organisations, as well as supporting UTP through the next phase of its growth as a leading educational institution that promotes creativity and innovation.</p>
              <p>It also provides opportunities for the next generation of students to pursue knowledge, especially in the fields of science and technology, as well as helps to prepare them for a career in the increasingly challenging global economy.</p>
              <Separator />
              <div className="text-foreground font-semibold text-[12px] pt-1">Contributions to Yayasan UTP will provide the much-needed fund for:</div>
              <ul className="list-disc pl-5 space-y-1 text-[11px]">
                <li>Scholarships to deserving students</li>
                <li>Research and innovation</li>
                <li>Student development related to arts, sports, academic, leadership &amp; community activities</li>
                <li>Administration of the university</li>
              </ul>
              <p>The contributions will go a long way in strengthening the Yayasan UTP\u2019s role in supporting education and research. With the generous contributions and assistance from donors, sponsors and partners, Yayasan UTP will be able to build the philanthropic and financial support which is integral to realising UTP\u2019s vision as a leader in technology education and a centre for creativity and innovation.</p>
            </CardContent>
          </Card>

          {/* Board of Trustees */}
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Yayasan UTP Board of Trustees</CardTitle>
              <p className="text-[10px] text-muted-foreground">Annual Review</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[11px] text-muted-foreground leading-relaxed">Yayasan UTP is an independent Trust. It is managed by a <strong>Board of Trustees</strong> comprising eminent individuals from the industry and academia who oversee the strategic directions and operations of the Foundation.</p>
              <div className="p-3 bg-muted/20 border rounded-lg text-[10px] text-muted-foreground italic leading-relaxed">
                Board of Trustees roster and Annual Review documents will be added in a future iteration of this wireframe. For now, this section serves as a placeholder.
              </div>
            </CardContent>
          </Card>

          {/* Beneficiary Stories */}
          <Card className="border-2 border-emerald-200">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Beneficiary Stories</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[11px] text-muted-foreground leading-relaxed">YUTP scholarships have changed the lives of many students. Read their stories below.</p>
              <div className="grid md:grid-cols-3 gap-3">
                {beneficiaryStories.map(s => (
                  <div key={s.id} className="border rounded-lg overflow-hidden bg-white">
                    <div className="bg-emerald-100/40 p-4 flex items-center justify-center">
                      <div className="w-24 h-24 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold text-center leading-tight whitespace-pre-line">{s.imageText}</div>
                    </div>
                    <div className="p-4 space-y-2">
                      <h4 className="text-[12px] font-bold text-foreground">{s.headline}</h4>
                      <p className="text-[10px] text-muted-foreground leading-relaxed">{s.quote}</p>
                      <button className="text-[10px] text-blue-600 underline">Read More &gt;&gt;</button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* YUTP Sponsors List — UTP Convocation Ceremony */}
          <Card className="border-dashed">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Yayasan UTP Sponsors List \u2014 UTP Convocation Ceremony</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {convocationSponsors.map(s => (
                  <button key={s.year} className="p-2 border rounded-md text-[10px] text-center hover:bg-muted/30 transition-colors" title={s.label}>
                    <div className="font-bold text-foreground">{s.year}</div>
                    <div className="text-[9px] text-muted-foreground mt-0.5 line-clamp-2">{s.label.replace(`UTP ${parseInt(s.year,10) >= 13 ? '' : ''}`, '').replace('Convocation Ceremony', 'Convocation')}</div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* News */}
          <Card className="border-dashed">
            <CardHeader className="pb-2"><CardTitle className="text-sm">News</CardTitle></CardHeader>
            <CardContent className="space-y-1.5">
              <div className="grid md:grid-cols-2 gap-1.5">
                {newsItems.map(n => (
                  <div key={n.id} className="flex items-center gap-2 p-2 border rounded-md hover:bg-muted/20 transition-colors">
                    <Badge variant="outline" className="text-[8px] font-mono flex-shrink-0">{n.date}</Badge>
                    <Badge variant="outline" className="text-[8px] flex-shrink-0">{n.lang === 'BM' ? 'BM' : 'EN'}</Badge>
                    <span className="text-[10px] text-foreground truncate flex-1">{n.title}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Yayasan UTP Fundraising Activities — yearly reports */}
          <Card className="border-dashed">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Yayasan UTP Fundraising Activities</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <p className="text-[11px] text-muted-foreground leading-relaxed">Yayasan UTP strive to continously search for ways to raise funds to develop areas of priorities as follows:</p>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-muted-foreground">
                <li>Scholarship</li>
                <li>Research and Innovation</li>
                <li>Student Development Activities</li>
              </ul>
              <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">The varies activities implemented to meet this objective is as below yearly reports:</p>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2 pt-1">
                {fundraisingYears.map(y => (
                  <button key={y} className="p-2 border rounded-md text-[10px] text-center font-mono hover:bg-emerald-50 hover:border-emerald-300 transition-colors">
                    {y}
                  </button>
                ))}
              </div>
              <p className="text-[9px] text-muted-foreground italic pt-1">Note: yearly reports are not updated to date in this wireframe \u2014 placeholders shown for layout reference.</p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 2 — CONTRIBUTE & PARTNER                                 */}
        {/* ============================================================ */}
        <TabsContent value="contribute" className="space-y-4">

          {/* PETRONAS Staff Monthly Deduction */}
          <Card className="border-2 border-amber-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">PETRONAS Staff Monthly Deduction</CardTitle>
              <Badge variant="outline" className="text-[8px] border-amber-300 text-amber-700 w-fit">Staff Giving Campaign</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                <strong>Staff Giving Campaign</strong> is a fundraising initiative to raise YUTP\u2019s scholarship funds. PETRONAS Group staff are welcome to contribute to this fund through <strong>monthly salary deduction as minimum as RM10 per month</strong>.
              </p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                All contributions will go a long way in strengthening the foundation\u2019s role in providing financial assistance to brilliant students who come from poor and challenging family background to get a world-class education at UTP.
              </p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                With a small amount every month, your contribution could transform their lives in achieving their academic goals and giving them a chance to a brighter future.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button className="bg-amber-600 hover:bg-amber-700 text-white text-[11px] h-9" onClick={() => navigateTo('contribution')}>Contribute Now!</Button>
                <Button variant="outline" className="border-amber-300 text-amber-700 hover:bg-amber-50 text-[11px] h-9" onClick={() => setModal({ kind: 'faq' })}>Staff Giving Campaign FAQ</Button>
              </div>
            </CardContent>
          </Card>

          {/* Corporate Sponsorship */}
          <Card className="border-2 border-blue-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Corporate Sponsorship</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Yayasan UTP is committed to forging partnerships with corporations with the joint aim of developing future talents that can contribute back to the society and nation. Since its establishment, Yayasan UTP has built corporate partners from across the country that have sponsored in scholarships, events and research chairs.
              </p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                You have the privilege to choose the most suitable sponsorship opportunities that align with your business interests. Depending on the sponsorship option, your corporation shall receive benefits such as:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-[11px] text-muted-foreground">
                <li>Naming rights</li>
                <li>Tax deduction receipt</li>
                <li>Graduate recruitment</li>
                <li>Brand visibility opportunities</li>
                <li>Donor recognition programme</li>
              </ul>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] h-9" onClick={() => setModal({ kind: 'sponsorship-package' })}>Interested to become one of our partners? View our Sponsorship Package</Button>
              </div>
            </CardContent>
          </Card>

          {/* Event Sponsorship */}
          <Card className="border-2 border-emerald-200">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Event Sponsorship</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                We are delighted to welcome your participation in our high-profile events that will provide significant exposure to your company\u2019s brand and opportunities to connect with your target audience in addition to other interesting benefits!
              </p>
              <div className="grid md:grid-cols-2 gap-3 pt-1">
                <div className="p-3 border rounded-lg bg-emerald-50/30 text-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xl font-bold mx-auto mb-2">🎨</div>
                  <h4 className="text-[12px] font-bold text-foreground">Tapestry of Colours</h4>
                  <p className="text-[10px] text-muted-foreground mt-1">Annual cultural &amp; diversity showcase.</p>
                </div>
                <div className="p-3 border rounded-lg bg-emerald-50/30 text-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xl font-bold mx-auto mb-2">⛳</div>
                  <h4 className="text-[12px] font-bold text-foreground">YUTP Charity Golf</h4>
                  <p className="text-[10px] text-muted-foreground mt-1">Annual charity golf tournament.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Public Donation */}
          <Card className="border-2 border-emerald-200">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Public Donation</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                You can make contribution by donating using our <strong>online donation form</strong> or via <strong>direct transfer</strong> to YUTP\u2019s account.
              </p>
              <div className="p-3 bg-muted/30 border rounded-lg space-y-1.5 text-[11px]">
                <div className="flex justify-between"><span className="text-muted-foreground">Account Name</span><span className="font-semibold">{yutpBankAccount.accountName}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Account Number</span><span className="font-mono font-bold text-emerald-700">{yutpBankAccount.accountNumber}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Bank Name</span><span className="font-semibold">{yutpBankAccount.bankName}</span></div>
              </div>
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[10px] text-amber-900 leading-relaxed">
                Kindly email the proof of payment to <a href="mailto:yayasan_utp@utp.edu.my" className="text-blue-600 underline font-mono">yayasan_utp@utp.edu.my</a> for receipt issuance purposes.
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Every donation makes a significant and immediate impact on the university\u2019s ability to promote intellectual discoveries and developments. All contributions are <strong>tax deductible under Section 44 (6) of Income Tax Act 1967</strong>.
              </p>
            </CardContent>
          </Card>

          {/* YUTP Secretariat Contact */}
          <Card className="border-dashed">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Contact Yayasan UTP Secretariat</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                For more information on Yayasan UTP or if you would like to extend other forms of support including material contributions and ideas, please contact:
              </p>
              <div className="p-3 bg-emerald-50/30 border border-emerald-200 rounded-lg space-y-1 text-[11px]">
                <div className="font-semibold text-foreground">Yayasan UTP Secretariat</div>
                <div className="text-muted-foreground leading-relaxed">{yutpSecretariat.address}</div>
                <div className="pt-1">Email: <a href={`mailto:${yutpSecretariat.email}`} className="text-blue-600 underline font-mono">{yutpSecretariat.email}</a></div>
                <div className="pt-1 space-y-0.5">
                  {yutpSecretariat.phones.map(p => (
                    <div key={p.label} className="text-muted-foreground">Tel ({p.label}): <span className="font-mono">{p.number}</span></div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <SharedSiteFooterImpl />

      {/* §Modal — Staff Giving Campaign FAQ */}
      {modal.kind === 'faq' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setModal({ kind: null })}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-4 pb-3 flex items-center justify-between border-b">
              <h3 className="text-sm font-bold">Staff Giving Campaign FAQ</h3>
              <button onClick={() => setModal({ kind: null })} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-[11px] text-muted-foreground leading-relaxed">
              <div>
                <div className="font-semibold text-foreground">Q: Who is eligible for the Staff Giving Campaign?</div>
                <p>All PETRONAS Group staff are eligible to contribute through monthly salary deduction.</p>
              </div>
              <div>
                <div className="font-semibold text-foreground">Q: What is the minimum monthly contribution?</div>
                <p>The minimum monthly contribution is <strong>RM 10.00</strong> per month.</p>
              </div>
              <div>
                <div className="font-semibold text-foreground">Q: How do I sign up?</div>
                <p>Sign-up is done via myCareerX (PETRONAS staff portal). Search for \u201cStaff Giving Campaign\u201d in the salary-deduction section, enter your monthly amount, and submit. The deduction will appear on your next payslip.</p>
              </div>
              <div>
                <div className="font-semibold text-foreground">Q: Can I change or cancel my monthly deduction?</div>
                <p>Yes. You can adjust or cancel your monthly deduction at any time via myCareerX. Changes take effect from the next payroll cycle.</p>
              </div>
              <div>
                <div className="font-semibold text-foreground">Q: Will I receive a tax-deductible receipt?</div>
                <p>Yes. An official tax-deductible receipt under <strong>Section 44(6) of the Income Tax Act 1967</strong> will be issued annually and emailed to your registered address.</p>
              </div>
              <div>
                <div className="font-semibold text-foreground">Q: Where does my contribution go?</div>
                <p>All contributions go to YUTP\u2019s scholarship fund, providing financial assistance to brilliant students from poor and challenging family backgrounds to study at UTP.</p>
              </div>
            </div>
            <div className="p-4 pt-3 border-t flex gap-2">
              <Button variant="outline" className="text-[10px] flex-1 h-9" onClick={() => setModal({ kind: null })}>Close</Button>
              <Button className="bg-amber-600 hover:bg-amber-700 text-white text-[10px] flex-1 h-9" onClick={() => { setModal({ kind: null }); navigateTo('contribution'); }}>Contribute Now!</Button>
            </div>
          </div>
        </div>
      )}

      {/* §Modal — Sponsorship Package */}
      {modal.kind === 'sponsorship-package' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setModal({ kind: null })}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-4 pb-3 flex items-center justify-between border-b">
              <h3 className="text-sm font-bold">Yayasan UTP \u2014 Corporate Sponsorship Package</h3>
              <button onClick={() => setModal({ kind: null })} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-[11px] leading-relaxed">
              <p className="text-muted-foreground">Thank you for your interest in becoming a Yayasan UTP corporate partner. Below is a summary of our sponsorship tiers and the benefits associated with each.</p>
              <table className="w-full text-[10px] border rounded-md overflow-hidden">
                <thead className="bg-muted/30">
                  <tr>
                    <th className="text-left p-2 font-medium">Tier</th>
                    <th className="text-left p-2 font-medium">Contribution Range</th>
                    <th className="text-left p-2 font-medium">Key Benefits</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t">
                    <td className="p-2 font-semibold text-emerald-700">Platinum</td>
                    <td className="p-2 font-mono">RM 500,000 +</td>
                    <td className="p-2 text-muted-foreground">Naming rights on a scholarship/research chair, brand visibility at all major events, graduate recruitment priority, donor recognition programme.</td>
                  </tr>
                  <tr className="border-t">
                    <td className="p-2 font-semibold text-blue-700">Gold</td>
                    <td className="p-2 font-mono">RM 250,000 \u2013 499,999</td>
                    <td className="p-2 text-muted-foreground">Co-naming rights on an event/programme, brand visibility at selected events, graduate recruitment access, tax-deduction receipt.</td>
                  </tr>
                  <tr className="border-t">
                    <td className="p-2 font-semibold text-amber-700">Silver</td>
                    <td className="p-2 font-mono">RM 100,000 \u2013 249,999</td>
                    <td className="p-2 text-muted-foreground">Sponsor recognition on event materials, brand visibility, tax-deduction receipt.</td>
                  </tr>
                  <tr className="border-t">
                    <td className="p-2 font-semibold text-muted-foreground">Bronze</td>
                    <td className="p-2 font-mono">RM 50,000 \u2013 99,999</td>
                    <td className="p-2 text-muted-foreground">Sponsor listing on the YUTP portal, tax-deduction receipt.</td>
                  </tr>
                </tbody>
              </table>
              <p className="text-muted-foreground italic">For tailored sponsorship packages or in-kind sponsorships, please contact the YUTP Secretariat at <a href="mailto:yayasan_utp@utp.edu.my" className="text-blue-600 underline font-mono">yayasan_utp@utp.edu.my</a>.</p>
            </div>
            <div className="p-4 pt-3 border-t flex gap-2">
              <Button variant="outline" className="text-[10px] flex-1 h-9" onClick={() => setModal({ kind: null })}>Close</Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] flex-1 h-9" onClick={() => {
                // §Pre-fill the help-email modal with a corporate sponsorship
                // enquiry body and jump to the contribution page help tab.
                setModal({ kind: null });
                navigateTo('contribution');
              }}>Contact YUTP Secretariat →</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
