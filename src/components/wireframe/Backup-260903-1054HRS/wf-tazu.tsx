'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNav } from '@/app/page';

// Zakat application data from the user's paste
const zakatApplications = [
  // Foundation & Undergraduate January 2026 Semester
  { semester: 'Foundation & Undergraduate January 2026 Semester', type: 'Full Foundation & Special Scheme Sponsorship (January 2026 Intake, NEW Students Only)', dates: '10 October 2025 - UTP application close', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate January 2026 Semester', type: 'TAZU Laptop Assistance', dates: '5 January - 15 January 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate January 2026 Semester', type: 'TAZU Academic Grant', dates: '5 January - 15 January 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate January 2026 Semester', type: 'Stipend Allowance (Tabung Kebajikan Zakat)', dates: '29 December 2025 - 18 January 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate January 2026 Semester', type: 'TAZU Ghorimin Assistance', dates: '15 April 2026 - 24 April 2026', status: 'Closed' as const },
  // Foundation & Undergraduate May 2026 Semester
  { semester: 'Foundation & Undergraduate May 2026 Semester', type: 'Full Foundation Program & Academic Grant (May 2026 Intake, NEW Students Only)', dates: '6 February 2026 - 17 April 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate May 2026 Semester', type: 'TAZU Laptop Assistance', dates: 'TBA', status: 'Upcoming' as const },
  { semester: 'Foundation & Undergraduate May 2026 Semester', type: 'TAZU Academic Grant', dates: '11 May 2026 - 25 May 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate May 2026 Semester', type: 'Stipend Allowance (Tabung Kebajikan Zakat)', dates: '27 April 2026 - 10 May 2026', status: 'Closed' as const },
  { semester: 'Foundation & Undergraduate May 2026 Semester', type: 'Ghorimin Assistance', dates: '14 August 2026 - 21 August 2026', status: 'Open' as const },
  // Foundation & Undergraduate September 2026 Semester
  { semester: 'Foundation & Undergraduate September 2026 Semester', type: 'Full Foundation Program & Academic Grant (September 2026 Intake, NEW Students Only)', dates: 'TBA', status: 'Upcoming' as const },
  { semester: 'Foundation & Undergraduate September 2026 Semester', type: 'Stipend Allowance (Tabung Kebajikan Zakat)', dates: 'TBA', status: 'Upcoming' as const },
  { semester: 'Foundation & Undergraduate September 2026 Semester', type: 'TAZU Laptop Assistance', dates: 'TBA', status: 'Upcoming' as const },
  { semester: 'Foundation & Undergraduate September 2026 Semester', type: 'TAZU Academic Grant', dates: 'TBA', status: 'Upcoming' as const },
  { semester: 'Foundation & Undergraduate September 2026 Semester', type: 'Ghorimin Assistance', dates: 'TBA', status: 'Upcoming' as const },
];

const semesters = [...new Set(zakatApplications.map(a => a.semester))];

export function WFTazu() {
  const { navigateTo } = useNav();
  const [activeTab, setActiveTab] = useState<'payment' | 'application' | 'contribution'>('payment');
  const [selectedSemester, setSelectedSemester] = useState(semesters[semesters.length - 1]); // latest
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);
  const [showMyCareerX, setShowMyCareerX] = useState(false);

  const filteredApps = zakatApplications.filter(a => a.semester === selectedSemester);

  return (
    <div className="space-y-6">
      {/* Wireframe Label */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Tabung Amanah Zakat UTP (TAZU)</h2>
        <Badge className="text-xs bg-amber-100 text-amber-800 border-0">Zakat Contribution Option</Badge>
        <Badge variant="secondary" className="text-xs">Zakat Payment & Application Portal</Badge>
      </div>

      {/* TAZU Header Card — clearly identified as a Zakat contribution option */}
      <Card className="border-2 border-amber-200 overflow-hidden">
        <CardContent className="p-0">
          <div className="bg-amber-600 text-white p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center text-xl font-bold">T</div>
              <div>
                <h1 className="text-base font-bold">Tabung Amanah Zakat UTP</h1>
                <p className="text-[11px] text-amber-100">TAZU — Fulfil your Zakat obligation through UTP&apos;s dedicated Zakat fund. Managed separately under TAZU governance.</p>
              </div>
            </div>
          </div>
          <div className="p-4 bg-amber-50/50 border-b">
            <p className="text-[10px] text-amber-800 leading-relaxed">
              This is a <strong>Zakat contribution option</strong>. All Zakat payments are eligible for <strong>individual tax rebate under Income Tax Act 1967 Section 6A(3)</strong>.
              We welcome Muslim PETRONAS &amp; UTP Staff, UTP Alumni, and Parents of UTP Students to contribute to TAZU.
              Your meaningful contribution will go a long way in helping UTP Asnaf students to achieve their dreams at UTP.
            </p>
          </div>
          {/* Required note per §2.1: "Eligible for tax rebate, subject to applicable requirements." */}
          <div className="px-4 py-3 bg-white border-b">
            <div className="flex items-center gap-2 text-[10px]">
              <svg className="w-4 h-4 text-amber-600 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 12l2 2 4-4" /><circle cx="12" cy="12" r="10" /></svg>
              <span className="text-amber-900">
                <strong>Eligible for tax rebate</strong>, subject to applicable requirements.
              </span>
              <Button
                variant="link"
                size="sm"
                className="ml-auto text-[10px] h-6 p-0 text-amber-700 hover:text-amber-800"
                onClick={() => alert('Wireframe: Opens the TAZU portal (https://tazu.utp.edu.my) for further information and details regarding Zakat contributions.')}
              >
                Visit TAZU Portal →
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Tabs: Payment / Application / Contribution */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'payment' | 'application' | 'contribution')}>
        <TabsList className="mb-4 w-full justify-start flex-wrap h-auto gap-1">
          <TabsTrigger value="payment" className="text-[10px]">Zakat Payment Methods</TabsTrigger>
          <TabsTrigger value="application" className="text-[10px]">Apply for Zakat Benefits</TabsTrigger>
          <TabsTrigger value="contribution" className="text-[10px]">Make a Zakat Contribution</TabsTrigger>
        </TabsList>

        {/* ============================================================ */}
        {/* TAB 1: PAYMENT METHODS                                       */}
        {/* ============================================================ */}
        <TabsContent value="payment" className="space-y-4">
          <p className="text-[10px] text-muted-foreground">There are three (3) methods of payment for zakat:</p>

          <div className="grid md:grid-cols-3 gap-4">
            {/* Method 1: myCareerX */}
            <Card className={`border-2 overflow-hidden cursor-pointer transition-all ${paymentMethod === 'mycareerx' ? 'border-amber-400 ring-2 ring-amber-200' : 'border-amber-200 hover:border-amber-300'}`}
              onClick={() => setPaymentMethod('mycareerx')}>
              <CardContent className="p-0">
                <div className="bg-amber-500 text-white p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center text-lg font-bold">1</div>
                    <div>
                      <h3 className="text-sm font-bold">myCareerX</h3>
                      <p className="text-[9px] text-amber-100">Salary Deduction</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Pay zakat through <strong>monthly salary deduction</strong> via myCareerX.
                  </p>
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[9px] text-amber-800 leading-relaxed">
                    <strong>Eligibility:</strong> This option is available exclusively for <strong>UTP, PETRONAS, and its subsidiary personnel</strong> only.
                  </div>
                  <Button
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white text-[11px]"
                    onClick={(e) => { e.stopPropagation(); setShowMyCareerX(true); }}
                  >
                    Step-by-Step Guide &rarr;
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Method 2: Cash via Amil */}
            <Card className={`border-2 overflow-hidden cursor-pointer transition-all ${paymentMethod === 'amil' ? 'border-amber-400 ring-2 ring-amber-200' : 'border-amber-200 hover:border-amber-300'}`}
              onClick={() => setPaymentMethod('amil')}>
              <CardContent className="p-0">
                <div className="bg-amber-500 text-white p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center text-lg font-bold">2</div>
                    <div>
                      <h3 className="text-sm font-bold">Payment by Cash</h3>
                      <p className="text-[9px] text-amber-100">via Appointed Amil</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Contribute to TAZU via cash payment through our <strong>appointed Amil</strong> (authorised zakat collection representatives).
                  </p>
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[9px] text-amber-800 leading-relaxed">
                    <strong>Open to:</strong> Muslim PETRONAS & UTP Staff, UTP Alumni, and Parents of UTP Students.
                  </div>
                  <div className="text-[9px] text-muted-foreground leading-relaxed">
                    <p className="font-semibold text-foreground mb-1">Contact our appointed Amil:</p>
                    <p>For zakat payment via Amil, please contact the TAZU office to arrange a meeting with an appointed representative.</p>
                  </div>
                  <Button variant="outline" className="w-full border-amber-300 text-amber-700 hover:bg-amber-50 text-[11px]" disabled>
                    Contact Amil (TBA)
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Method 3: Online Transfer */}
            <Card className={`border-2 overflow-hidden cursor-pointer transition-all ${paymentMethod === 'online' ? 'border-amber-400 ring-2 ring-amber-200' : 'border-amber-200 hover:border-amber-300'}`}
              onClick={() => setPaymentMethod('online')}>
              <CardContent className="p-0">
                <div className="bg-amber-500 text-white p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center text-lg font-bold">3</div>
                    <div>
                      <h3 className="text-sm font-bold">Online Transfer</h3>
                      <p className="text-[9px] text-amber-100">DuitNow QR & Online Banking</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Transfer directly to TAZU&apos;s bank account via <strong>DuitNow QR</strong> or <strong>Online Banking</strong>.
                  </p>

                  <Separator />

                  {/* DuitNow QR */}
                  <div>
                    <h4 className="text-[10px] font-semibold mb-2">DuitNow QR</h4>
                    <div className="border rounded-lg p-3 flex items-center justify-center bg-white">
                      <div className="w-32 h-32 bg-muted rounded-lg flex items-center justify-center text-[10px] text-muted-foreground text-center leading-relaxed">
                        DUITNOW QR<br />Placeholder<br /><span className="text-[8px]">Scan to pay</span>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Online Banking Details */}
                  <div>
                    <h4 className="text-[10px] font-semibold mb-2">Online Banking</h4>
                    <div className="p-3 bg-muted/30 rounded-lg space-y-1.5 text-[10px]">
                      <div className="flex justify-between"><span className="text-muted-foreground">Bank</span><span className="font-semibold">Bank Islam Berhad</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Account Name</span><span className="font-semibold">TABUNG AMANAH ZAKAT UTP</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Account No.</span><span className="font-mono font-bold text-amber-700">08086010016936</span></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tax Rebate Notice */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[9px] text-amber-800 leading-relaxed">
            <strong>Important:</strong> Kindly email your <strong>Full Name, NRIC, Phone Number, Home Address</strong> and <strong>Proof of Payment</strong> to <span className="font-semibold underline">zakat@utp.edu.my</span> for tax rebate purposes.
          </div>

          {/* Action / information button linking to TAZU portal (§2.1) */}
          <div className="flex flex-col sm:flex-row gap-2 p-3 bg-amber-50/60 border border-amber-300 rounded-lg">
            <div className="text-[10px] text-amber-900 leading-relaxed flex-1">
              <strong>Need more information about Zakat contributions?</strong>
              Visit the TAZU portal for further information and details regarding Zakat contributions, eligibility, and the application process.
            </div>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white text-[11px] h-9"
              onClick={() => alert('Wireframe: Opens the TAZU portal (https://tazu.utp.edu.my) for further information.')}
            >
              Open TAZU Portal &rarr;
            </Button>
          </div>

          {/* TAZU Scope Note */}
          <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground space-y-1">
            <p><strong>TAZU Scope Decision (Section D):</strong></p>
            <p>&#8226; Zakat payment &rarr; out of scope for this platform (redirect to mycareerX, Amil, or bank transfer)</p>
            <p>&#8226; Non-Zakat endowment &rarr; tracked in the main contribution platform</p>
            <Badge variant="outline" className="text-[8px] border-amber-300 text-amber-700">PENDING: Legal confirmation required</Badge>
          </div>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 2: ZAKAT APPLICATION                                     */}
        {/* ============================================================ */}
        <TabsContent value="application" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Zakat Application Openings</h3>
              <p className="text-[10px] text-muted-foreground">Below are the openings for zakat application. Eligible UTP students may apply to receive zakat disbursement for financial support.</p>
            </div>
          </div>

          {/* Semester Selector */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-semibold">Semester:</span>
            <div className="flex border rounded-md overflow-hidden">
              {semesters.map(s => (
                <button
                  key={s}
                  onClick={() => setSelectedSemester(s)}
                  className={`px-3 py-1.5 text-[9px] transition-colors border-r last:border-r-0 whitespace-nowrap ${selectedSemester === s ? 'bg-amber-600 text-white font-medium' : 'bg-white text-muted-foreground hover:bg-muted/50'}`}
                >
                  {s.replace('Foundation & Undergraduate ', '').replace(' Semester', '')}
                </button>
              ))}
            </div>
          </div>

          {/* Application Table */}
          <Card className="border-dashed">
            <CardContent className="p-0">
              <table className="w-full text-[10px]">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-3 text-left font-medium">Type of Financial Aid</th>
                    <th className="p-3 text-left font-medium">Date Application</th>
                    <th className="p-3 text-center font-medium">Status</th>
                    <th className="p-3 text-center font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApps.map((app, i) => (
                    <tr key={i} className="border-b last:border-b-0 hover:bg-muted/20">
                      <td className="p-3">
                        <div className="font-medium">{app.type}</div>
                        {app.type.includes('NEW Students Only') && (
                          <div className="text-[8px] text-muted-foreground mt-0.5">New intake students only</div>
                        )}
                      </td>
                      <td className="p-3 text-muted-foreground">{app.dates}</td>
                      <td className="p-3 text-center">
                        <Badge
                          variant={app.status === 'Open' ? 'default' : app.status === 'Upcoming' ? 'outline' : 'secondary'}
                          className={`text-[8px] ${
                            app.status === 'Open' ? 'bg-emerald-600' :
                            app.status === 'Upcoming' ? 'border-blue-300 text-blue-700' :
                            'bg-muted text-muted-foreground'
                          }`}
                        >
                          {app.status === 'Open' ? 'Apply Now' : app.status}
                        </Badge>
                      </td>
                      <td className="p-3 text-center">
                        {app.status === 'Open' ? (
                          <Button className="bg-amber-600 hover:bg-amber-700 text-white text-[9px] h-7 px-3">Apply</Button>
                        ) : app.status === 'Upcoming' ? (
                          <Button variant="outline" className="text-[9px] h-7 px-3" disabled>Not Yet Open</Button>
                        ) : (
                          <Button variant="ghost" className="text-[9px] h-7 px-3 text-muted-foreground">Closed</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <div className="p-2 text-right text-[8px] text-muted-foreground">
            Updated: 14 August 2026
          </div>

          <div className="p-3 bg-muted/20 border rounded-lg text-[9px] text-muted-foreground leading-relaxed">
            <strong>Note:</strong> Applications are reviewed by the TAZU committee. Eligibility criteria apply. Students must be registered UTP students and meet the asnaf criteria as defined by TAZU governance. For enquiries, contact <span className="underline">zakat@utp.edu.my</span>.
          </div>
        </TabsContent>

        {/* ============================================================ */}
        {/* TAB 3: ZAKAT CONTRIBUTION (links to main contribution journey) */}
        {/* ============================================================ */}
        <TabsContent value="contribution" className="space-y-4">
          <Card className="border-2 border-amber-200 bg-amber-50/30">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-amber-600 text-white rounded-lg flex items-center justify-center text-base font-bold flex-shrink-0">T</div>
                <div>
                  <h3 className="text-sm font-semibold text-amber-900">Make a Zakat Contribution</h3>
                  <p className="text-[10px] text-amber-800 mt-0.5 leading-relaxed">
                    This option clearly identifies your contribution as a <strong>Zakat contribution</strong> within the main contribution journey.
                    You may also obtain an income tax-deductible receipt where eligible.
                  </p>
                </div>
              </div>

              {/* Tax rebate note (required) */}
              <div className="p-3 bg-amber-100 border border-amber-300 rounded-lg text-[10px] text-amber-900 leading-relaxed">
                <strong>Eligible for tax rebate</strong>, subject to applicable requirements. After your contribution is confirmed, you will receive instructions for redeeming your eligible tax receipt through the confirmation screen and email receipt.
              </div>

              {/* Action: proceed to contribution journey */}
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  className="bg-amber-600 hover:bg-amber-700 text-white text-[11px] flex-1 h-9"
                  onClick={() => navigateTo('contribution')}
                >
                  Start Zakat Contribution Journey →
                </Button>
                <Button
                  variant="outline"
                  className="border-amber-300 text-amber-700 hover:bg-amber-50 text-[11px] flex-1 h-9"
                  onClick={() => alert('Wireframe: Opens the TAZU portal (https://tazu.utp.edu.my) for further information.')}
                >
                  Open TAZU Portal &rarr;
                </Button>
              </div>

              <Separator />

              {/* Information / FAQ block */}
              <div className="space-y-1.5 text-[10px] text-muted-foreground leading-relaxed">
                <p><strong>What is Zakat?</strong> An obligatory act of charity for eligible Muslims, calculated as a portion of one&apos;s wealth.</p>
                <p><strong>Who can contribute?</strong> Muslim PETRONAS & UTP Staff, UTP Alumni, and Parents of UTP Students.</p>
                <p><strong>How are funds used?</strong> TAZU funds are managed separately under TAZU governance to support UTP Asnaf students and related assistance schemes.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* myCareerX Step-by-Step Guide Modal */}
      {showMyCareerX && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowMyCareerX(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-5 pb-3 flex items-center justify-between border-b">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-600 text-sm font-bold">1</div>
                <h3 className="text-sm font-bold">Pay Zakat via myCareerX</h3>
              </div>
              <button onClick={() => setShowMyCareerX(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[10px] text-amber-800 leading-relaxed">
                <strong>Note:</strong> This option is available exclusively for <strong>UTP, PETRONAS, and its subsidiary personnel</strong>. Choose to pay zakat through monthly salary deduction via myCareerX.
              </div>
              <h4 className="text-[11px] font-semibold">Step-by-Step Guide to Fill in the Form at myCareerX</h4>
              <p className="text-[10px] text-muted-foreground leading-relaxed">For <strong>New Deduction</strong> or <strong>Increase Deduction</strong>:</p>
              <div className="space-y-2">
                {[
                  'Log in to myCareerX using your PETRONAS/UTP credentials.',
                  'Navigate to the Salary Deduction section.',
                  'Select "Zakat" from the deduction type dropdown.',
                  'Enter the monthly deduction amount (or increase amount for existing deduction).',
                  'Select "Tabung Amanah Zakat UTP (TAZU)" as the recipient.',
                  'Review and submit your deduction request.',
                  'Your zakat will be deducted monthly from your salary and channelled to TAZU.',
                ].map((step, i) => (
                  <div key={i} className="flex items-start gap-3 p-2 bg-muted/20 rounded-lg">
                    <div className="w-6 h-6 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0">{i + 1}</div>
                    <p className="text-[10px] text-foreground leading-relaxed pt-0.5">{step}</p>
                  </div>
                ))}
              </div>
              <p className="text-[9px] text-muted-foreground leading-relaxed">
                For changes to existing deductions or to stop a deduction, follow similar steps in myCareerX under the Salary Deduction management section.
              </p>
            </div>
            <div className="p-5 pt-3 border-t">
              <Button variant="outline" className="w-full h-9 text-[10px]" onClick={() => setShowMyCareerX(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
