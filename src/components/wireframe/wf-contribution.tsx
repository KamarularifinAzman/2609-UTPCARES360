'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNav } from '@/app/page';
import { SharedSiteNav, SharedSiteFooter as SharedSiteFooterImpl } from '@/components/wireframe/wf-shared';

const TITLES = [
  'Assoc. Prof.', 'Assoc. Prof. Dr.', 'Assoc. Prof. Ir.', 'Assoc. Prof. Ir. Dr.',
  'Cik', 'Datin', "Dato'", 'Datuk', 'Dr.', 'Encik', 'Family', 'Ir.', 'Ir. Dr.',
  'Mr.', 'Ms.', 'Prof', 'Prof. Ir. Dr.', 'Prof. Ts. Dr.', 'Puan', 'Puan Sri',
  'Tan Sri', 'Tan Sri Dato\' Seri Dr.', 'Tan Sri Dr.', 'Toh Puan', 'Ts.', 'Ts. Dr.',
  'Tuan', 'Tun', 'YM',
];

const FREQUENCIES = [
  { value: 'one-off', label: 'Once-Off' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

const MS_STATES = ['Johor','Kedah','Kelantan','Kuala Lumpur','Labuan','Melaka','Negeri Sembilan','Pahang','Penang','Perak','Perlis','Putrajaya','Sabah','Sarawak','Selangor','Terengganu'];
const COUNTRY_CODES = ['+60','+65','+62','+66','+673','+855','+84','+95','+1','+44','+61','+971','+966','+91','+92','+86','+81','+82','+852','+886','+63','+64'];
const ALL_COUNTRIES = ['Malaysia','Singapore','Indonesia','Thailand','Brunei','Cambodia','Vietnam','Myanmar','Philippines','India','Pakistan','Bangladesh','China','Japan','South Korea','Hong Kong','Taiwan','United Kingdom','United States','Australia','United Arab Emirates','Saudi Arabia'];

interface FocalPerson { name: string; position: string; phone: string; email: string; }
interface Campaign { name: string; progress: number; focal: FocalPerson; }

const CAMPAIGNS_BY_CATEGORY: Record<string, Campaign[]> = {
  'Scholarships': [
    { name: 'Digital Futures Scholarship', progress: 45, focal: { name: 'Dr. Aisha Rahman', position: 'Dean of Admissions & Scholarship Chair', phone: '+605-368-8000 ext. 8501', email: 'aisha.rahman@utp.edu.my' } },
    { name: 'Merit Scholarship for Underprivileged Students', progress: 60, focal: { name: 'Ms. Nurul Huda', position: 'Scholarship Office Manager', phone: '+605-368-8000 ext. 8502', email: 'nurul.huda@utp.edu.my' } },
  ],
  'Endowed Chairs': [
    { name: 'Endowed Chair in AI & Data Science', progress: 72, focal: { name: 'Prof. Dr. Ahmad Faisal', position: 'Chairholder, AI & Data Science', phone: '+605-368-8000 ext. 8301', email: 'ahmad.faisal@utp.edu.my' } },
    { name: 'Endowed Chair in Sustainable Energy', progress: 30, focal: { name: 'Prof. Dr. Siti Khadijah', position: 'Chairholder, Sustainable Energy', phone: '+605-368-8000 ext. 8302', email: 'siti.khadijah@utp.edu.my' } },
  ],
  'Research': [{ name: 'Carbon Capture Research Initiative', progress: 50, focal: { name: 'Dr. Rajesh Kumar', position: 'Principal Investigator, CCUS', phone: '+605-368-8000 ext. 8401', email: 'rajesh.kumar@utp.edu.my' } }],
  'Academic Programs': [{ name: 'Petroleum Engineering Excellence Fund', progress: 38, focal: { name: 'Dr. Mohd Azrin', position: 'Head, Petroleum Engineering', phone: '+605-368-8000 ext. 8210', email: 'azrin@utp.edu.my' } }],
  'Student Affairs Programs': [{ name: 'Student Wellness & Counselling Fund', progress: 55, focal: { name: 'Ms. Lim Wei Ming', position: 'Director, Student Affairs', phone: '+605-368-8000 ext. 8601', email: 'weiming.lim@utp.edu.my' } }],
  'Grants': [{ name: 'Faculty Research Grant Pool', progress: 42, focal: { name: 'Dr. Tan Boon Kiat', position: 'Research Grant Coordinator', phone: '+605-368-8000 ext. 8405', email: 'boon.kiat@utp.edu.my' } }],
  'Library': [{ name: 'Library Digital Transformation', progress: 28, focal: { name: 'Ms. Siti Aminah', position: 'University Librarian', phone: '+605-368-8000 ext. 8701', email: 'siti.aminah@utp.edu.my' } }],
  'Capital Projects': [{ name: 'New Research Laboratory Building', progress: 15, focal: { name: 'Ir. Hassan bin Othman', position: 'Director, Facilities & Capital Projects', phone: '+605-368-8000 ext. 8801', email: 'hassan.othman@utp.edu.my' } }],
};

function FocalPersonCard({ focal }: { focal: FocalPerson }) {
  return (
    <div className="border rounded-lg p-2.5 bg-emerald-50/30">
      <div className="flex items-start gap-2.5">
        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0"><svg className="w-6 h-6 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a8 8 0 0 1 16 0v1" /></svg></div>
        <div className="flex-1 min-w-0"><div className="text-[11px] font-semibold text-foreground">{focal.name}</div><div className="text-[9px] text-muted-foreground">{focal.position}</div>
          <div className="mt-1 space-y-0.5 text-[9px] text-muted-foreground"><div className="flex items-center gap-1"><svg className="w-2.5 h-2.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg><span className="truncate">{focal.phone}</span></div>
          <div className="flex items-center gap-1"><svg className="w-2.5 h-2.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg><span className="truncate text-blue-600 underline cursor-pointer" onClick={() => alert(`Wireframe: email ${focal.email}`)}>{focal.email}</span></div></div></div>
      </div>
    </div>
  );
}

function AddressFields({ prefix, state, setState, country, setCountry, addrLine1, setAddrLine1, addrLine2, setAddrLine2, postcode, setPostcode, city, setCity }: any) {
  return (
    <div className="grid md:grid-cols-2 gap-3">
      <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Address Line 1</Label><Input value={addrLine1} onChange={e => setAddrLine1(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
      <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Address Line 2 (optional)</Label><Input value={addrLine2} onChange={e => setAddrLine2(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
      <div><Label className="text-[10px] text-muted-foreground">Postcode</Label><Input value={postcode} onChange={e => setPostcode(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
      <div><Label className="text-[10px] text-muted-foreground">City</Label><Input value={city} onChange={e => setCity(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
      {prefix !== 'intl' ? <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">State</Label><select value={state} onChange={e => setState(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white"><option value="">Select State</option>{MS_STATES.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      : <><div><Label className="text-[10px] text-muted-foreground">State / Province</Label><Input value={state} onChange={e => setState(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Country</Label><select value={country} onChange={e => setCountry(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{ALL_COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div></>}
    </div>
  );
}

export function WFContribution() {
  const { navigateTo } = useNav();
  const [activeTab, setActiveTab] = useState<'support' | 'manage' | 'help'>('support');

  // §1 Support — 2 options + Zakat under "Select an area"
  const [supportType, setSupportType] = useState<'where-needed' | 'campaign'>('where-needed');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [showZakatRedirect, setShowZakatRedirect] = useState(false);

  // §2 Amount & Frequency
  const [amount, setAmount] = useState(100);
  const [frequency, setFrequency] = useState('one-off');
  const [recurringCount, setRecurringCount] = useState(12);

  // §3 About Me
  const [donorType, setDonorType] = useState<'anonymous' | 'individual' | 'company'>('anonymous');
  const [isAlumni, setIsAlumni] = useState(false);
  const [alumniSignedIn, setAlumniSignedIn] = useState(false);
  const [title, setTitle] = useState(''); const [fullName, setFullName] = useState('');
  const [idType, setIdType] = useState<'nric'|'passport'|'army'>('nric'); const [idNumber, setIdNumber] = useState('');
  const [tinNumber, setTinNumber] = useState(''); const [countryCode, setCountryCode] = useState('+60');
  const [contactNo, setContactNo] = useState(''); const [email, setEmail] = useState('');
  const [addrLine1, setAddrLine1] = useState(''); const [addrLine2, setAddrLine2] = useState('');
  const [postcode, setPostcode] = useState(''); const [city, setCity] = useState(''); const [state, setState] = useState(''); const [country, setCountry] = useState('Malaysia');
  const [companyType, setCompanyType] = useState<'malaysian'|'government'|'non-malaysian'>('malaysian');
  const [companyName, setCompanyName] = useState(''); const [companyTIN, setCompanyTIN] = useState('');
  const [brnNew, setBrnNew] = useState(''); const [brnOld, setBrnOld] = useState('');
  const [salesTax, setSalesTax] = useState(''); const [serviceTax, setServiceTax] = useState(''); const [sicCode, setSicCode] = useState('');
  const [primaryContactName, setPrimaryContactName] = useState(''); const [primaryContactNo, setPrimaryContactNo] = useState('');
  const [secondaryContactName, setSecondaryContactName] = useState(''); const [secondaryContactNo, setSecondaryContactNo] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [govName, setGovName] = useState(''); const [govRegNo, setGovRegNo] = useState(''); const [govContactNo, setGovContactNo] = useState(''); const [govEmail, setGovEmail] = useState('');
  const [intlCompanyName, setIntlCompanyName] = useState(''); const [intlRegNo, setIntlRegNo] = useState('');
  const [intlCountry, setIntlCountry] = useState(''); const [intlContactName, setIntlContactName] = useState(''); const [intlContactNo, setIntlContactNo] = useState(''); const [intlCountryCode, setIntlCountryCode] = useState('+60'); const [intlEmail, setIntlEmail] = useState('');

  // On Behalf Of
  const [behalfMode, setBehalfMode] = useState<'myself'|'org-body'|'behalf'|'honour'>('myself');
  const [behalfName, setBehalfName] = useState('');

  // Tax exemption checkbox — toggles field visibility
  const [requestTaxReceipt, setRequestTaxReceipt] = useState(false);
  const [newsletter, setNewsletter] = useState(false);

  // Payment method (green — selection only)
  const [paymentMethod, setPaymentMethod] = useState<'mastercard'|'fpx'|'qr'>('mastercard');
  const [cardNumber, setCardNumber] = useState(''); const [cardExpiry, setCardExpiry] = useState(''); const [cardCvc, setCardCvc] = useState('');
  const [fpxBank, setFpxBank] = useState(''); const [showFpxModal, setShowFpxModal] = useState(false);
  const [qrBank, setQrBank] = useState('');
  const [showSecurityNote, setShowSecurityNote] = useState(false);
  const [showCvcHelp, setShowCvcHelp] = useState(false);

  // T&C checkbox
  const [agreedToTC, setAgreedToTC] = useState(false);
  const [showTCModal, setShowTCModal] = useState(false);

  // Blue gateway
  const [showGateway, setShowGateway] = useState(false);
  const [gatewayTimer, setGatewayTimer] = useState(900);
  const [showLoading, setShowLoading] = useState(false);
  const [paymentResult, setPaymentResult] = useState<'success'|'failed'|null>(null);

  // Manage tab
  const [manageAction, setManageAction] = useState<'amend'|'extend'|null>(null);
  const [cancelTxnId, setCancelTxnId] = useState(''); const [cancelReceiptNo, setCancelReceiptNo] = useState('');
  const [cancelContactName, setCancelContactName] = useState(''); const [cancelContactEmail, setCancelContactEmail] = useState(''); const [cancelContactPhone, setCancelContactPhone] = useState('');
  const [extendTxnId, setExtendTxnId] = useState(''); const [extendReceiptNo, setExtendReceiptNo] = useState('');
  const [extendContactName, setExtendContactName] = useState(''); const [extendContactEmail, setExtendContactEmail] = useState('');
  const [extendCurrentType, setExtendCurrentType] = useState<'monthly'|'quarterly'|'yearly'>('monthly');
  const [extendCurrentUntil, setExtendCurrentUntil] = useState(''); const [extendFromDate, setExtendFromDate] = useState(''); const [extendToDate, setExtendToDate] = useState('');

  const sessionId = 'SES-2026-00912-A3F7'; const paymentSessionId = 'PAY-2026-00912-B7K2';
  const txnId = 'TXN-2026-00912'; const receiptNo = 'RCP-2026-00912';

  useEffect(() => {
    if (showGateway && !showLoading && paymentResult === null) {
      const i = setInterval(() => setGatewayTimer(p => p <= 1 ? (clearInterval(i), 0) : p - 1), 1000);
      return () => clearInterval(i);
    }
  }, [showGateway, showLoading, paymentResult]);

  useEffect(() => {
    try { const ps = sessionStorage.getItem('contribution_preselect');
      if (ps) { const d = JSON.parse(ps);
        if (d.supportType === 'campaign') { setSupportType('campaign'); if (d.category) setSelectedCategory(d.category); if (d.campaign) setSelectedCampaign(d.campaign); }
        sessionStorage.removeItem('contribution_preselect');
      }
    } catch (e) {}
  }, []);

  const fmtTimer = (s: number) => `${String(Math.floor(s/60)).padStart(2,'0')} min ${String(s%60).padStart(2,'0')} sec`;
  const isRecurring = frequency !== 'one-off';
  const recurringTotal = isRecurring ? amount * recurringCount : amount;
  const freqLabel = FREQUENCIES.find(f => f.value === frequency)?.label ?? 'Once-Off';
  const activeCampaigns = selectedCategory ? (CAMPAIGNS_BY_CATEGORY[selectedCategory] ?? []) : [];
  const donorDisplayName = donorType === 'anonymous' ? 'Anonymous' : donorType === 'individual' ? (fullName || 'Individual') : companyType === 'malaysian' ? (companyName || 'Malaysian Company') : companyType === 'government' ? (govName || 'Government') : (intlCompanyName || 'International Company');
  const getSupportLabel = () => supportType === 'where-needed' ? 'Give Wherever Most Needed' : (selectedCampaign ?? selectedCategory ?? 'Campaign');
  const ctaText = () => { const a = `MYR ${amount.toFixed(2)}`; return !isRecurring ? `Proceed to Contribution — ${a}` : `Proceed to Contribution — ${a}/${frequency === 'monthly' ? 'month' : frequency === 'quarterly' ? 'quarter' : 'year'} × ${recurringCount} = MYR ${recurringTotal.toFixed(2)}`; };

  const handleAlumniSignIn = () => { alert('Wireframe: Entra ID SSO.'); setAlumniSignedIn(true); setTitle('Mr.'); setFullName('Ahmad Faisal bin Ismail'); setIdType('nric'); setIdNumber('901234-56-7890'); setCountryCode('+60'); setContactNo('12-345 6789'); setEmail('ahmad.faisal@petronas.com'); setAddrLine1('Block C, Level 8'); setAddrLine2('Permata Sapura, KLCC'); setPostcode('50088'); setCity('Kuala Lumpur'); setState('Kuala Lumpur'); setCountry('Malaysia'); };

  const processPayment = () => { setShowLoading(true); setTimeout(() => { setShowLoading(false); setPaymentResult('success'); }, 3500); };
  const resetPayment = () => { setShowGateway(false); setShowLoading(false); setPaymentResult(null); setGatewayTimer(900); };

  // Whether to show full or minimal fields based on tax exemption
  const showFullFields = requestTaxReceipt;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6 flex-wrap"><Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge><h2 className="text-lg font-semibold text-foreground">Contribution Journey</h2><Badge variant="secondary" className="text-xs">Streamlined · GC004 · GC005 · GC014</Badge></div>
      <SharedSiteNav activeScreen="contribution" />
      <div className="flex items-center justify-between p-3 bg-muted/30 border rounded-lg"><div className="flex items-center gap-2"><Badge variant="outline" className="font-mono text-[10px]">GC005</Badge><span className="text-[10px] text-muted-foreground">Donation Session Reference:</span><code className="text-xs font-mono font-semibold">{sessionId}</code></div><div className="text-[9px] text-muted-foreground">Form expires in 24 hours.</div></div>

      <Tabs value={activeTab} onValueChange={v => setActiveTab(v as any)}>
        <TabsList className="w-full justify-start flex-wrap h-auto gap-1"><TabsTrigger value="support" className="text-[11px]">1. Support</TabsTrigger><TabsTrigger value="manage" className="text-[11px]">2. Manage My Donation</TabsTrigger><TabsTrigger value="help" className="text-[11px]">3. Help</TabsTrigger></TabsList>

        {/* ============ TAB 1 — SUPPORT ============ */}
        <TabsContent value="support" className="space-y-4">
          {!showGateway && !showLoading && paymentResult === null && (
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">

                {/* §1 — 2 OPTIONS ONLY + ZAKAT UNDER "SELECT AN AREA" */}
                <Card className="border-2 border-emerald-200"><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">1</span>I want to support:</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid md:grid-cols-2 gap-3">
                      <div className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${supportType === 'where-needed' ? 'border-emerald-400 bg-emerald-50/50 ring-2 ring-emerald-200' : 'hover:bg-muted/30'}`} onClick={() => { setSupportType('where-needed'); setSelectedCategory(null); setSelectedCampaign(null); }}>
                        <div className="flex items-center gap-2"><input type="radio" checked={supportType === 'where-needed'} onChange={() => setSupportType('where-needed')} className="w-4 h-4 accent-emerald-600" /><span className="text-xs font-semibold">Wherever Needed Most</span></div><p className="text-[10px] text-muted-foreground mt-1">UTP&apos;s highest-priority needs</p>
                      </div>
                      <div className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${supportType === 'campaign' ? 'border-emerald-400 bg-emerald-50/50 ring-2 ring-emerald-200' : 'hover:bg-muted/30'}`} onClick={() => setSupportType('campaign')}>
                        <div className="flex items-center gap-2"><input type="radio" checked={supportType === 'campaign'} onChange={() => setSupportType('campaign')} className="w-4 h-4 accent-emerald-600" /><span className="text-xs font-semibold">Specific Area / Campaign</span></div><p className="text-[10px] text-muted-foreground mt-1">Direct your contribution</p>
                      </div>
                    </div>
                    {supportType === 'campaign' && (
                      <div className="border rounded-lg p-3 bg-muted/20 space-y-3">
                        <div><Label className="text-[10px] text-muted-foreground">Select an area:</Label>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                            {Object.keys(CAMPAIGNS_BY_CATEGORY).map(cat => <button key={cat} onClick={() => { setSelectedCategory(cat); setSelectedCampaign(null); }} className={`px-3 py-2 rounded-md text-[10px] border transition-colors ${selectedCategory === cat ? 'bg-emerald-600 text-white border-emerald-600' : 'hover:bg-muted/50'}`}>{cat}</button>)}
                          </div>
                          {/* Zakat moved under "Select an area" */}
                          <div className="mt-2">
                            <button onClick={() => setShowZakatRedirect(true)} className="w-full px-3 py-2 rounded-md text-[10px] border-2 border-amber-300 text-amber-700 hover:bg-amber-50 transition-colors font-medium">
                              Zakat (TAZU) — Separate Process →
                            </button>
                          </div>
                        </div>
                        {selectedCategory && activeCampaigns.length > 0 && (
                          <div className="pt-2 border-t"><Label className="text-[10px] text-muted-foreground">Active campaigns in {selectedCategory}:</Label>
                            <div className="mt-2 space-y-2">
                              {activeCampaigns.map(c => (
                                <div key={c.name} className={`p-3 bg-white rounded-md border ${selectedCampaign === c.name ? 'border-emerald-400 ring-1 ring-emerald-200' : ''}`}>
                                  <div className="flex items-center justify-between cursor-pointer" onClick={() => setSelectedCampaign(c.name)}>
                                    <div className="flex items-center gap-2"><input type="radio" checked={selectedCampaign === c.name} onChange={() => setSelectedCampaign(c.name)} className="w-3.5 h-3.5 accent-emerald-600" /><div><div className="text-[11px] font-medium">{c.name}</div><div className="w-32 h-1.5 bg-muted rounded-full mt-1"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${c.progress}%` }} /></div></div></div>
                                    <div className="flex items-center gap-2"><Badge variant="secondary" className="text-[9px]">{c.progress}%</Badge><button onClick={e => { e.stopPropagation(); navigateTo('campaign'); }} className="text-[9px] text-blue-600 underline">View Details →</button></div>
                                  </div>
                                  {selectedCampaign === c.name && <div className="mt-2"><FocalPersonCard focal={c.focal} /></div>}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* §2 — AMOUNT & FREQUENCY */}
                <Card className="border-2 border-emerald-200"><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">2</span>Amount &amp; Frequency</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex gap-1.5">{[50,100,250,500,1000].map(p => <button key={p} onClick={() => setAmount(p)} className={`px-3 py-1.5 text-[10px] border rounded-md ${amount === p ? 'bg-emerald-600 text-white border-emerald-600' : 'hover:bg-muted/50'}`}>RM {p}</button>)}</div>
                      <Input type="number" min={1} value={amount} onChange={e => setAmount(Math.max(0, Number(e.target.value)))} className="h-9 text-sm font-semibold w-28" />
                    </div>
                    <div><Label className="text-[10px] text-muted-foreground mb-1.5 block">Frequency</Label>
                      <div className="flex items-center gap-3 flex-wrap">
                        <select value={frequency} onChange={e => setFrequency(e.target.value)} className="h-9 text-[11px] border rounded-md px-3 bg-white">{FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}</select>
                        {isRecurring && <div className="flex items-center gap-1.5"><span className="text-[10px] text-muted-foreground">for</span><Input type="number" min={1} value={recurringCount} onChange={e => setRecurringCount(Math.max(1, Number(e.target.value)))} className="h-9 text-[11px] w-20" /><span className="text-[10px] text-muted-foreground">{frequency === 'monthly' ? 'months' : frequency === 'quarterly' ? 'quarters' : 'years'}</span></div>}
                      </div>
                      {isRecurring && <div className="flex items-center gap-1.5 mt-2 text-[9px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-1"><svg className="w-3 h-3 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 12l2 2 4-4" /><circle cx="12" cy="12" r="10" /></svg><span>You can adjust or cancel your recurring donation at any time.</span></div>}
                    </div>
                  </CardContent>
                </Card>

                {/* §3 — ABOUT ME */}
                <Card className="border-2 border-emerald-200"><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">3</span>About Me</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    {/* Donor type */}
                    <div><Label className="text-[10px] text-muted-foreground mb-1.5 block">I am donating as:</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {[{v:'anonymous',l:'Anonymous'},{v:'individual',l:'Individual'},{v:'company',l:'Company'}].map(o => <div key={o.v} onClick={() => setDonorType(o.v as any)} className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${donorType === o.v ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`}><div className="flex items-center gap-2"><input type="radio" checked={donorType === o.v} onChange={() => setDonorType(o.v as any)} className="w-3.5 h-3.5 accent-emerald-600" /><span className="text-[11px] font-semibold">{o.l}</span></div></div>)}
                      </div>
                    </div>
                    {donorType === 'anonymous' && <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[10px] text-amber-900"><strong>Note:</strong> You will not receive a tax exemption receipt for anonymous donations.</div>}

                    {/* Tax exemption checkbox — toggles fields */}
                    {donorType !== 'anonymous' && (
                      <div className="flex items-center gap-3 p-3 border-2 rounded-lg bg-emerald-50/30">
                        <Checkbox id="tax-exempt" checked={requestTaxReceipt} onCheckedChange={c => setRequestTaxReceipt(c === true)} />
                        <Label htmlFor="tax-exempt" className="text-[10px] cursor-pointer font-medium">I would like to receive <strong>tax exemption instructions</strong> for this donation.</Label>
                        <span className="text-[8px] text-muted-foreground ml-auto">{requestTaxReceipt ? 'Full details required' : 'Minimal details only'}</span>
                      </div>
                    )}

                    {/* On Behalf Of — different options for Individual vs Company */}
                    {donorType !== 'anonymous' && (
                      <div className="space-y-2"><Label className="text-[10px] text-muted-foreground mb-1 block">This contribution is:</Label>
                        <div className="grid grid-cols-3 gap-2">
                          {(donorType === 'individual'
                            ? [{v:'myself',l:'As myself'},{v:'behalf',l:'On behalf of'},{v:'honour',l:'In honour of'}]
                            : [{v:'org-body',l:'As organisation / body / state'},{v:'behalf',l:'On behalf of'},{v:'honour',l:'In honour of'}]
                          ).map(o => <div key={o.v} onClick={() => setBehalfMode(o.v as any)} className={`border-2 rounded-lg p-2.5 cursor-pointer transition-all ${behalfMode === o.v ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`}><div className="flex items-center gap-1.5"><input type="radio" checked={behalfMode === o.v} onChange={() => setBehalfMode(o.v as any)} className="w-3 h-3 accent-emerald-600" /><span className="text-[10px] font-medium">{o.l}</span></div></div>)}
                        </div>
                        {(behalfMode === 'behalf' || behalfMode === 'honour') && <div><Label className="text-[10px] text-muted-foreground">{behalfMode === 'behalf' ? 'On behalf of — Name:' : 'In honour of — Name:'}</Label><Input value={behalfName} onChange={e => setBehalfName(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="Enter name" /></div>}
                      </div>
                    )}

                    {/* INDIVIDUAL */}
                    {donorType === 'individual' && (
                      <div className="space-y-3 pt-2 border-t">
                        <div className="flex items-center gap-3 p-3 border rounded-lg bg-amber-50/30"><Checkbox id="is-alumni" checked={isAlumni} onCheckedChange={c => { setIsAlumni(c === true); if (!c) setAlumniSignedIn(false); }} /><Label htmlFor="is-alumni" className="text-[11px] font-medium cursor-pointer">I am a UTP Alumnus</Label>{isAlumni && !alumniSignedIn && <Button variant="outline" size="sm" className="text-[10px] h-7 ml-auto" onClick={handleAlumniSignIn}>Sign In (Entra ID)</Button>}{alumniSignedIn && <Badge className="bg-emerald-100 text-emerald-700 border-0 text-[8px] ml-auto">{'\u2713'} Pre-filled</Badge>}</div>

                        {/* Minimal: Title + Name + Email (always shown) */}
                        <div className="grid md:grid-cols-3 gap-3">
                          <div><Label className="text-[10px] text-muted-foreground">Title</Label><select value={title} onChange={e => setTitle(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white"><option value="">Select</option>{TITLES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                          <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Full Name</Label><Input value={fullName} onChange={e => setFullName(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="As per NRIC/Passport" /></div>
                        </div>
                        <div><Label className="text-[10px] text-muted-foreground">Email</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="your@email.com" /></div>

                        {/* Full fields — only if tax exemption is checked */}
                        {showFullFields && (
                          <div className="space-y-3 pt-2 border-t border-emerald-200">
                            <div className="text-[9px] text-emerald-700 font-medium">Tax exemption details:</div>
                            <div className="grid md:grid-cols-3 gap-3">
                              <div><Label className="text-[10px] text-muted-foreground">ID Type</Label><select value={idType} onChange={e => setIdType(e.target.value as any)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white"><option value="nric">NRIC</option><option value="passport">Passport</option><option value="army">Army No.</option></select></div>
                              <div><Label className="text-[10px] text-muted-foreground">ID Number</Label><Input value={idNumber} onChange={e => setIdNumber(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                              <div><Label className="text-[10px] text-muted-foreground">TIN (optional)</Label><Input value={idType === 'passport' && !tinNumber ? 'EI00000000020' : tinNumber} onChange={e => setTinNumber(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                            </div>
                            <div className="grid md:grid-cols-3 gap-3">
                              <div><Label className="text-[10px] text-muted-foreground">Country Code</Label><select value={countryCode} onChange={e => setCountryCode(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{COUNTRY_CODES.map(cc => <option key={cc} value={cc}>{cc}</option>)}</select></div>
                              <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Contact No.</Label><Input value={contactNo} onChange={e => setContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                            </div>
                            <AddressFields prefix="individual" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} />
                          </div>
                        )}
                      </div>
                    )}

                    {/* COMPANY */}
                    {donorType === 'company' && (
                      <div className="space-y-3 pt-2 border-t">
                        <div className="grid grid-cols-3 gap-2">
                          {[{v:'malaysian',l:'Malaysian Co. / NGO'},{v:'government',l:'Government / State'},{v:'non-malaysian',l:'Non-Malaysian Co.'}].map(o => <button key={o.v} onClick={() => setCompanyType(o.v as any)} className={`px-3 py-2 rounded-md text-[10px] border transition-colors ${companyType === o.v ? 'bg-emerald-600 text-white border-emerald-600' : 'hover:bg-muted/50'}`}>{o.l}</button>)}
                        </div>

                        {/* Minimal: Company name + BRN + Primary contact + Email */}
                        {companyType === 'malaysian' && (
                          <div className="space-y-3">
                            <div className="grid md:grid-cols-2 gap-3">
                              <div><Label className="text-[10px] text-muted-foreground">Company Name (SSM/ROS)</Label><Input value={companyName} onChange={e => setCompanyName(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                              <div><Label className="text-[10px] text-muted-foreground">BRN New (12)</Label><Input value={brnNew} onChange={e => setBrnNew(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-3">
                              <div><Label className="text-[10px] text-muted-foreground">Primary Contact Name</Label><Input value={primaryContactName} onChange={e => setPrimaryContactName(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                              <div><Label className="text-[10px] text-muted-foreground">Email (multi, separated by ;)</Label><Input type="email" value={companyEmail} onChange={e => setCompanyEmail(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="email1@co.com; email2@co.com" /></div>
                            </div>
                            {/* Full fields if tax exemption */}
                            {showFullFields && (
                              <div className="space-y-3 pt-2 border-t border-emerald-200">
                                <div className="text-[9px] text-emerald-700 font-medium">Tax exemption details:</div>
                                <div className="grid md:grid-cols-4 gap-3">
                                  <div><Label className="text-[10px] text-muted-foreground">BRN Old (opt.)</Label><Input value={brnOld} onChange={e => setBrnOld(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                  <div><Label className="text-[10px] text-muted-foreground">TIN (C 11)</Label><Input value={companyTIN} onChange={e => setCompanyTIN(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                  <div><Label className="text-[10px] text-muted-foreground">Sales Tax</Label><Input value={salesTax} onChange={e => setSalesTax(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                  <div><Label className="text-[10px] text-muted-foreground">Service Tax</Label><Input value={serviceTax} onChange={e => setServiceTax(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                </div>
                                <div><Label className="text-[10px] text-muted-foreground">SIC/MISC Code (5)</Label><Input value={sicCode} onChange={e => setSicCode(e.target.value)} className="h-9 text-[11px] mt-1 w-40" /></div>
                                <AddressFields prefix="company" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} />
                                <Separator />
                                <div className="grid md:grid-cols-2 gap-3">
                                  <div><Label className="text-[10px] text-muted-foreground">Primary Contact No.</Label><Input value={primaryContactNo} onChange={e => setPrimaryContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                  <div><Label className="text-[10px] text-muted-foreground">Secondary Contact Name</Label><Input value={secondaryContactName} onChange={e => setSecondaryContactName(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                  <div><Label className="text-[10px] text-muted-foreground">Secondary Contact No.</Label><Input value={secondaryContactNo} onChange={e => setSecondaryContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {companyType === 'government' && (
                          <div className="space-y-3">
                            <div className="p-2 bg-muted/30 rounded text-[9px] text-muted-foreground"><strong>TIN Default:</strong> EI00000000040</div>
                            <div><Label className="text-[10px] text-muted-foreground">Name / Ministry / Dept / Agency</Label><Input value={govName} onChange={e => setGovName(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                            <div className="grid md:grid-cols-2 gap-3">
                              <div><Label className="text-[10px] text-muted-foreground">Registered Number</Label><Input value={govRegNo} onChange={e => setGovRegNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                              <div><Label className="text-[10px] text-muted-foreground">Email (multi, separated by ;)</Label><Input type="email" value={govEmail} onChange={e => setGovEmail(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="email1@gov.my; email2@gov.my" /></div>
                            </div>
                            {showFullFields && (
                              <div className="space-y-3 pt-2 border-t border-emerald-200">
                                <div className="text-[9px] text-emerald-700 font-medium">Tax exemption details:</div>
                                <div><Label className="text-[10px] text-muted-foreground">Contact Number</Label><Input value={govContactNo} onChange={e => setGovContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                <AddressFields prefix="government" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} />
                              </div>
                            )}
                          </div>
                        )}

                        {companyType === 'non-malaysian' && (
                          <div className="space-y-3">
                            <div className="p-2 bg-muted/30 rounded text-[9px] text-muted-foreground"><strong>TIN Default:</strong> EI00000000020</div>
                            <div className="grid md:grid-cols-2 gap-3">
                              <div><Label className="text-[10px] text-muted-foreground">Company Name</Label><Input value={intlCompanyName} onChange={e => setIntlCompanyName(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                              <div><Label className="text-[10px] text-muted-foreground">Registration / ID No.</Label><Input value={intlRegNo} onChange={e => setIntlRegNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-3">
                              <div><Label className="text-[10px] text-muted-foreground">Primary Contact Name</Label><Input value={intlContactName} onChange={e => setIntlContactName(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                              <div><Label className="text-[10px] text-muted-foreground">Email (multi, separated by ;)</Label><Input type="email" value={intlEmail} onChange={e => setIntlEmail(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="email1@co.com; email2@co.com" /></div>
                            </div>
                            {showFullFields && (
                              <div className="space-y-3 pt-2 border-t border-emerald-200">
                                <div className="text-[9px] text-emerald-700 font-medium">Tax exemption details:</div>
                                <AddressFields prefix="intl" state={state} setState={setState} country={country} setCountry={setCountry} addrLine1={addrLine1} setAddrLine1={setAddrLine1} addrLine2={addrLine2} setAddrLine2={setAddrLine2} postcode={postcode} setPostcode={setPostcode} city={city} setCity={setCity} />
                                <div className="grid md:grid-cols-3 gap-3">
                                  <div><Label className="text-[10px] text-muted-foreground">Country Code</Label><select value={intlCountryCode} onChange={e => setIntlCountryCode(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">{COUNTRY_CODES.map(cc => <option key={cc} value={cc}>{cc}</option>)}</select></div>
                                  <div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Contact No.</Label><Input value={intlContactNo} onChange={e => setIntlContactNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* PAYMENT METHOD (green — selection only, card fields shown here per screenshot) */}
                    <Separator />
                    <div><Label className="text-sm font-semibold mb-2 block">Payment Method</Label>
                      <div className="grid grid-cols-3 gap-3">
                        <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'mastercard' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('mastercard')}>
                          <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'mastercard'} onChange={() => setPaymentMethod('mastercard')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">Mastercard / Visa</div><div className="text-[9px] text-muted-foreground">Card payment</div></div></div>
                        </div>
                        <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'qr' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('qr')}>
                          <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'qr'} onChange={() => setPaymentMethod('qr')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">QR Payment Slip</div><div className="text-[9px] text-muted-foreground">Scan with bank app</div></div></div>
                        </div>
                        <div className={`border-2 rounded-lg p-3 cursor-pointer transition-all ${paymentMethod === 'fpx' ? 'border-emerald-400 bg-emerald-50/50' : 'hover:bg-muted/30'}`} onClick={() => setPaymentMethod('fpx')}>
                          <div className="flex items-center gap-2"><input type="radio" checked={paymentMethod === 'fpx'} onChange={() => setPaymentMethod('fpx')} className="w-4 h-4 accent-emerald-600" /><div><div className="text-[11px] font-semibold">FPX</div><div className="text-[9px] text-muted-foreground">Online banking</div></div></div>
                        </div>
                      </div>

                      {/* Mastercard fields in green (per screenshot) */}
                      {paymentMethod === 'mastercard' && (
                        <div className="mt-3 p-4 border rounded-lg space-y-3">
                          <div className="flex items-center gap-1 mb-2"><span className="text-[8px] font-bold text-orange-600">Mastercard</span><span className="text-[8px] font-bold text-blue-600">VISA</span></div>
                          <div><Label className="text-[10px] text-muted-foreground">Card Number</Label><div className="relative mt-1"><svg className="w-4 h-4 text-muted-foreground absolute left-2 top-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg><Input value={cardNumber} onChange={e => setCardNumber(e.target.value)} className="h-9 text-[11px] pl-8" placeholder="1111 2222 3333 4444" /></div></div>
                          <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-[10px] text-muted-foreground">Expiration Date</Label><Input value={cardExpiry} onChange={e => setCardExpiry(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="MM/YY" /></div>
                            <div>
                              <div className="flex items-center gap-1"><Label className="text-[10px] text-muted-foreground">Security Code</Label><button onClick={() => setShowCvcHelp(!showCvcHelp)} className="w-3.5 h-3.5 rounded-full border border-muted-foreground/30 flex items-center justify-center text-[8px] text-muted-foreground" title="Where is my security code?">i</button></div>
                              <Input value={cardCvc} onChange={e => setCardCvc(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="3 or 4 digit code" />
                              {showCvcHelp && <div className="mt-1 p-2 bg-blue-50 border border-blue-200 rounded text-[9px] text-blue-900 flex items-start gap-2"><div className="w-12 h-8 bg-muted rounded flex-shrink-0 flex items-center justify-center text-[7px]">[Card<br/>back]</div><span>These are the last 3 or 4 digits in the signature field on the back of your card.</span></div>}
                            </div>
                          </div>
                          {/* (i) Note on paying by card */}
                          <div className="flex items-start gap-2 p-2 bg-muted/30 rounded">
                            <button onClick={() => setShowSecurityNote(!showSecurityNote)} className="w-4 h-4 rounded-full border border-muted-foreground/30 flex items-center justify-center text-[8px] text-muted-foreground flex-shrink-0 mt-0.5">i</button>
                            <div className="flex-1"><span className="text-[9px] text-muted-foreground">Note on paying by card. </span><button onClick={() => setShowSecurityNote(!showSecurityNote)} className="text-[9px] text-blue-600 underline">Click for details</button></div>
                          </div>
                          {showSecurityNote && <div className="p-3 bg-blue-50 border border-blue-200 rounded text-[9px] text-blue-900 leading-relaxed"><strong>Security</strong><br />All information exchanged during card donations is TLS-encrypted. This data can neither be detected, intercepted nor used by third parties. Information is also not stored in our data systems.</div>}
                        </div>
                      )}

                      {/* QR Payment Slip */}
                      {paymentMethod === 'qr' && (
                        <div className="mt-3 p-4 border rounded-lg space-y-2">
                          <p className="text-[10px] text-muted-foreground">You will get an electronic QR payment slip that you can scan with your bank&apos;s mobile app to finish the payment.</p>
                          <div><Label className="text-[10px] text-muted-foreground">Select your bank:</Label>
                            <select value={qrBank} onChange={e => setQrBank(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
                              <option value="">Select a bank...</option>
                              {['Maybank2u','CIMB Clicks','Public Bank PBe','RHB Now','Hong Leong Connect','Bank Islam GO','AmBank Online','Bank Rakyat i-Account','AffinOnline','Alliance Personal Banking'].map(b => <option key={b} value={b}>{b}</option>)}
                            </select>
                          </div>
                          {donorType === 'anonymous' && <p className="text-[9px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">For anonymous donations, a QR payment slip will be shown directly in the payment gateway.</p>}
                        </div>
                      )}

                      {/* FPX */}
                      {paymentMethod === 'fpx' && (
                        <div className="mt-3 p-3 border rounded-lg bg-muted/20">
                          <div className="text-[10px] text-muted-foreground font-medium mb-1">Select your bank:</div>
                          <button onClick={() => setShowFpxModal(true)} className="w-full h-9 text-[11px] border rounded-md px-3 bg-white text-left hover:bg-muted/50">{fpxBank || 'Select a bank...'}</button>
                        </div>
                      )}
                    </div>

                    {/* T&C checkbox (put back) */}
                    <div className="flex items-start gap-3 p-3 border rounded-lg bg-amber-50/30">
                      <Checkbox id="agree-tc" checked={agreedToTC} onCheckedChange={c => setAgreedToTC(c === true)} className="mt-0.5" />
                      <div className="flex-1">
                        <Label htmlFor="agree-tc" className="text-[10px] leading-relaxed cursor-pointer">I fully understand and agree to the Terms &amp; Conditions of Direct Debit services and I acknowledge upon successful completion, RM1.00 shall be debited from my selected account for the purpose of this application and the amount shall be refunded by Yayasan UTP.</Label>
                        <button onClick={() => setShowTCModal(true)} className="text-[9px] text-blue-600 underline mt-1 block">Read Full Terms &amp; Conditions →</button>
                      </div>
                    </div>

                    {/* News + Updates (in green, before Proceed) */}
                    <div className="flex items-center gap-3 p-3 border rounded-lg">
                      <Checkbox id="newsletter-green" checked={newsletter} onCheckedChange={c => setNewsletter(c === true)} />
                      <Label htmlFor="newsletter-green" className="text-[10px] cursor-pointer">Sign me up for news and updates.</Label>
                    </div>

                    {/* Dynamic CTA */}
                    <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-12 text-sm font-semibold" disabled={!agreedToTC} onClick={() => setShowGateway(true)}>
                      {ctaText()}
                    </Button>
                    {!agreedToTC && <p className="text-[9px] text-muted-foreground text-center">Please agree to the Terms &amp; Conditions to proceed.</p>}
                  </CardContent>
                </Card>
              </div>

              {/* RIGHT — Donation Summary (sync only) */}
              <div className="lg:col-span-1">
                <Card className="border-2 border-muted-foreground/20 lg:sticky lg:top-4">
                  <CardContent className="p-4 space-y-3">
                    <h4 className="text-xs font-semibold text-foreground">Donation Summary</h4><Separator />
                    <div className="space-y-2 text-[11px]">
                      <div className="flex justify-between"><span className="text-muted-foreground">Donor</span><span className="font-medium text-right">{donorDisplayName}</span></div>
                      {(behalfMode === 'behalf' || behalfMode === 'honour') && behalfName && <div className="flex justify-between"><span className="text-muted-foreground">{behalfMode === 'behalf' ? 'On behalf of' : 'In honour of'}</span><span className="font-medium">{behalfName}</span></div>}
                      <div className="flex justify-between"><span className="text-muted-foreground">Purpose</span><span className="font-medium text-right">{getSupportLabel()}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-medium">MYR {amount.toFixed(2)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Frequency</span><span className="font-medium">{freqLabel}</span></div>
                      {isRecurring && <div className="flex justify-between"><span className="text-muted-foreground">Duration</span><span className="font-medium">{recurringCount} {frequency === 'monthly' ? 'months' : frequency === 'quarterly' ? 'quarters' : 'years'}</span></div>}
                      {isRecurring && <div className="flex justify-between"><span className="text-muted-foreground">Total</span><span className="font-medium text-emerald-600">MYR {recurringTotal.toFixed(2)}</span></div>}
                      <div className="flex justify-between"><span className="text-muted-foreground">Payment</span><span className="font-medium">{paymentMethod === 'mastercard' ? 'Mastercard/Visa' : paymentMethod === 'qr' ? 'QR Payment' : 'FPX'}</span></div>
                    </div>
                    <Separator />
                    {/* Sync-only checkboxes */}
                    <div className="space-y-1 text-[9px] text-muted-foreground">
                      <div className="flex items-center gap-1.5">{requestTaxReceipt ? <span className="text-emerald-600">{'\u2713'}</span> : <span className="text-muted-foreground/30">{'\u2715'}</span>}<span>Tax exemption {requestTaxReceipt ? 'requested' : 'not requested'}</span></div>
                      <div className="flex items-center gap-1.5">{newsletter ? <span className="text-emerald-600">{'\u2713'}</span> : <span className="text-muted-foreground/30">{'\u2715'}</span>}<span>News &amp; updates {newsletter ? 'subscribed' : 'not subscribed'}</span></div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* ============ BLUE GATEWAY (redirect/QR only, no details) ============ */}
          {showGateway && !showLoading && paymentResult === null && (
            <Card className="border-2 border-blue-300">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between mb-2"><span className="text-[10px] text-muted-foreground">Timeout:</span><span className={`text-[10px] font-mono font-semibold ${gatewayTimer < 60 ? 'text-red-600' : 'text-blue-600'}`}>{fmtTimer(gatewayTimer)}</span></div>
                <CardTitle className="text-sm flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                  Payment Gateway {paymentMethod === 'mastercard' ? 'Mastercard' : paymentMethod === 'qr' ? 'QR Payment' : `FPX — ${fpxBank || 'Select Bank'}`}
                </CardTitle>
                <div className="flex items-center justify-between"><span className="text-[10px] text-muted-foreground">Payment Session: <code className="font-mono font-semibold">{paymentSessionId}</code></span><span className="text-lg font-bold text-blue-600">MYR {amount.toFixed(2)}</span></div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* QR Payment — show QR code in blue */}
                {paymentMethod === 'qr' && (
                  <div className="text-center py-4 space-y-3">
                    <div className="w-48 h-48 bg-muted rounded-lg mx-auto flex items-center justify-center border-2">
                      <svg className="w-32 h-32 text-muted-foreground/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><path d="M14 14h7v7M14 18h3M18 14v3" /></svg>
                    </div>
                    <p className="text-[10px] text-muted-foreground">Scan this QR code with your bank&apos;s mobile app to complete the payment.{qrBank && ` (${qrBank})`}</p>
                    {donorType === 'anonymous' && <p className="text-[9px] text-emerald-700">Anonymous QR — no further details required.</p>}
                  </div>
                )}

                {/* Mastercard — redirect to bank OTP */}
                {paymentMethod === 'mastercard' && (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-[11px] text-muted-foreground">You will be redirected to your card issuer to verify this transaction via OTP.</p>
                    <p className="text-[9px] text-muted-foreground">Card ending: {(cardNumber || '****').slice(-4)}</p>
                  </div>
                )}

                {/* FPX — redirect to bank */}
                {paymentMethod === 'fpx' && (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-[11px] text-muted-foreground">You will be redirected to <strong>{fpxBank || 'your bank'}</strong>&apos;s online banking page to complete the payment securely.</p>
                    {fpxBank && <div className="flex items-center justify-center gap-2 p-2 bg-white border rounded-md w-fit mx-auto"><div className="w-8 h-8 bg-muted rounded-md flex items-center justify-center text-[8px] font-bold">{fpxBank.slice(0, 2).toUpperCase()}</div><span className="text-[10px] font-medium">{fpxBank}</span></div>}
                  </div>
                )}

                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 text-sm font-semibold" onClick={processPayment}>Proceed with Contribution — MYR {isRecurring ? `${amount.toFixed(2)}/${frequency === 'monthly' ? 'month' : frequency === 'quarterly' ? 'quarter' : 'year'}` : amount.toFixed(2)}</Button>
                <Button variant="outline" className="w-full h-9 text-[10px]" onClick={resetPayment}>{'\u2190'} Back to Contribution Form</Button>
              </CardContent>
            </Card>
          )}

          {/* LOADING */}
          {showLoading && (
            <Card className="border-2 border-emerald-300"><CardContent className="p-12 text-center"><div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-600 rounded-full mx-auto mb-4 animate-spin" /><h3 className="text-lg font-bold">Processing your contribution…</h3><p className="text-sm text-muted-foreground mt-2">Please wait while we securely process your payment.</p><p className="text-[9px] text-muted-foreground mt-3">Do not close this window or press back.</p></CardContent></Card>
          )}

          {/* SUCCESS */}
          {paymentResult === 'success' && (
            <div className="max-w-lg mx-auto space-y-4">
              <Card className="border-emerald-200 bg-emerald-50/30"><CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-emerald-100 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl">{'\u2713'}</div>
                <h3 className="text-lg font-bold">Thank you for your contribution.</h3>
                <p className="text-sm text-muted-foreground mt-2">{isRecurring ? <>Your contribution of <strong>MYR {amount.toFixed(2)} per {frequency === 'monthly' ? 'month' : frequency === 'quarterly' ? 'quarter' : 'year'}</strong> to &quot;{getSupportLabel()}&quot;, over {recurringCount} {frequency === 'monthly' ? 'months' : frequency === 'quarterly' ? 'quarters' : 'years'} (MYR {recurringTotal.toFixed(2)}), has been received as a recurring contribution.</> : <>Your contribution of <strong>MYR {amount.toFixed(2)}</strong> to &quot;{getSupportLabel()}&quot; has been received.</>}</p>
                {(behalfMode === 'behalf' || behalfMode === 'honour') && behalfName && <p className="text-[10px] text-muted-foreground mt-1">This contribution is {behalfMode === 'behalf' ? 'on behalf of' : 'in honour of'} <strong>{behalfName}</strong>.</p>}
                <div className="mt-4 p-3 bg-white border rounded-lg text-left space-y-2 text-[11px]">
                  <div className="flex justify-between"><span className="text-muted-foreground">Transaction ID</span><code className="font-mono">{txnId}</code></div><div className="flex justify-between"><span className="text-muted-foreground">Receipt No.</span><code className="font-mono">{receiptNo}</code></div><div className="flex justify-between"><span className="text-muted-foreground">Date</span><span>8 Sep 2026, 16:04 MYT</span></div><div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="text-emerald-600 font-medium">Successful</span></div><Separator /><p className="text-[9px] text-muted-foreground"><strong>GC015:</strong> Tax-deductible receipt generated. Available for download.</p>
                </div>
                <div className="flex gap-2 mt-4"><Button variant="outline" className="text-[10px] flex-1">{'\u2193'} Download Receipt</Button></div>
              </CardContent></Card>
              <Card className="border-dashed"><CardContent className="p-6 text-center"><Badge variant="outline" className="mb-3 text-[10px]">C.1 — NPS</Badge><h4 className="text-sm font-semibold">How was your giving experience?</h4><div className="flex justify-center gap-1 mt-4">{[0,1,2,3,4,5,6,7,8,9,10].map(n => <div key={n} className={`w-8 h-8 rounded border flex items-center justify-center text-xs cursor-pointer ${n >= 9 ? 'bg-emerald-100 border-emerald-300' : n >= 7 ? 'bg-amber-50 border-amber-200' : 'bg-muted'}`}>{n}</div>)}</div><div className="flex justify-center gap-6 mt-2 text-[9px] text-muted-foreground"><span>Detractors (0-6)</span><span>Passives (7-8)</span><span>Promoters (9-10)</span></div><textarea placeholder="Optional comment" className="w-full mt-3 border rounded-md p-2 text-[11px] h-16 resize-none" /><Button variant="outline" className="mt-3 text-[10px]">Submit Feedback</Button></CardContent></Card>
            </div>
          )}

          {/* FAILED */}
          {paymentResult === 'failed' && (
            <div className="max-w-lg mx-auto"><Card className="border-red-200 bg-red-50/30"><CardContent className="p-8 text-center"><div className="w-16 h-16 bg-red-100 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl text-red-600">{'\u2715'}</div><h3 className="text-lg font-bold">Payment was not completed</h3><p className="text-sm text-muted-foreground mt-2">We were unable to process your contribution. No successful contribution has been recorded.</p><div className="flex flex-col sm:flex-row gap-2 mt-4"><Button className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] flex-1" onClick={resetPayment}>Try Again</Button><Button variant="outline" className="text-[10px] flex-1" onClick={resetPayment}>Choose Another Payment Method</Button><Button variant="ghost" className="text-[10px] flex-1" onClick={() => { resetPayment(); }}>Return to Contribution</Button></div></CardContent></Card></div>
          )}
        </TabsContent>

        {/* ============ TAB 2 — MANAGE ============ */}
        <TabsContent value="manage" className="space-y-4">
          <Card className="border-dashed"><CardHeader className="pb-2"><CardTitle className="text-sm">Manage My Donation</CardTitle><p className="text-[10px] text-muted-foreground">Manage an existing contribution or payment arrangement.</p></CardHeader>
            <CardContent className="space-y-3">
              {!manageAction && <div className="grid md:grid-cols-2 gap-3">{[{v:'amend',l:'Amend Recurring Contribution',d:'Update or cancel your recurring donation'},{v:'extend',l:'Extend Payment Arrangement',d:'Extend the duration of your recurring plan'}].map(o => <div key={o.v} onClick={() => setManageAction(o.v as any)} className="border-2 rounded-lg p-4 cursor-pointer hover:bg-muted/30"><div className="text-[11px] font-semibold mb-1">{o.l}</div><div className="text-[9px] text-muted-foreground">{o.d}</div></div>)}</div>}
              {manageAction === 'amend' && (<div className="space-y-3 p-4 border-2 border-amber-200 rounded-lg bg-amber-50/20"><div className="flex items-center justify-between"><div className="text-[10px] font-semibold">Amend Recurring Contribution</div><button onClick={() => setManageAction(null)} className="text-[9px] text-blue-600 underline">{'\u2190'} Back</button></div><div className="grid md:grid-cols-2 gap-3"><div><Label className="text-[10px] text-muted-foreground">Transaction ID</Label><Input value={cancelTxnId} onChange={e => setCancelTxnId(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Receipt No.</Label><Input value={cancelReceiptNo} onChange={e => setCancelReceiptNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Requester Name</Label><Input value={cancelContactName} onChange={e => setCancelContactName(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Requester Email</Label><Input type="email" value={cancelContactEmail} onChange={e => setCancelContactEmail(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div className="md:col-span-2"><Label className="text-[10px] text-muted-foreground">Requester Phone</Label><Input value={cancelContactPhone} onChange={e => setCancelContactPhone(e.target.value)} className="h-9 text-[11px] mt-1" /></div></div><div className="flex items-center gap-2 p-2 border rounded-md bg-white"><Checkbox id="amend-cancel" /><Label htmlFor="amend-cancel" className="text-[10px] cursor-pointer">I want to <strong>cancel</strong> this recurring contribution entirely.</Label></div><Button variant="outline" className="w-full h-9 text-[11px] border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => alert('Wireframe: Amend request submitted.')}>Submit Amend Request</Button></div>)}
              {manageAction === 'extend' && (<div className="space-y-3 p-4 border-2 border-blue-200 rounded-lg bg-blue-50/20"><div className="flex items-center justify-between"><div className="text-[10px] font-semibold">Extend Payment Arrangement</div><button onClick={() => setManageAction(null)} className="text-[9px] text-blue-600 underline">{'\u2190'} Back</button></div><div className="grid md:grid-cols-2 gap-3"><div><Label className="text-[10px] text-muted-foreground">Transaction ID</Label><Input value={extendTxnId} onChange={e => setExtendTxnId(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Receipt No.</Label><Input value={extendReceiptNo} onChange={e => setExtendReceiptNo(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Requester Name</Label><Input value={extendContactName} onChange={e => setExtendContactName(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Requester Email</Label><Input type="email" value={extendContactEmail} onChange={e => setExtendContactEmail(e.target.value)} className="h-9 text-[11px] mt-1" /></div></div><Separator /><div className="p-3 bg-white border rounded-lg"><div className="text-[9px] font-semibold mb-2">Current Recurring Arrangement</div><div className="grid md:grid-cols-2 gap-3"><div><Label className="text-[10px] text-muted-foreground">Current Frequency</Label><select value={extendCurrentType} onChange={e => setExtendCurrentType(e.target.value as any)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white"><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option></select></div><div><Label className="text-[10px] text-muted-foreground">Current Until</Label><Input type="date" value={extendCurrentUntil} onChange={e => setExtendCurrentUntil(e.target.value)} className="h-9 text-[11px] mt-1" /></div></div></div><div className="p-3 bg-white border rounded-lg"><div className="text-[9px] font-semibold mb-2">Extend To</div><div className="grid md:grid-cols-2 gap-3"><div><Label className="text-[10px] text-muted-foreground">From Date</Label><Input type="date" value={extendFromDate} onChange={e => setExtendFromDate(e.target.value)} className="h-9 text-[11px] mt-1" /></div><div><Label className="text-[10px] text-muted-foreground">Until Date</Label><Input type="date" value={extendToDate} onChange={e => setExtendToDate(e.target.value)} className="h-9 text-[11px] mt-1" /></div></div>{extendFromDate && extendToDate && <p className="text-[9px] text-blue-700 mt-2 bg-blue-50 border border-blue-200 rounded px-2 py-1">Your recurring contribution will be extended from <strong>{extendFromDate}</strong> to <strong>{extendToDate}</strong>.</p>}</div><Button variant="outline" className="w-full h-9 text-[11px] border-blue-300 text-blue-700 hover:bg-blue-50" onClick={() => alert('Wireframe: Extension request submitted.')}>Submit Extension Request</Button></div>)}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============ TAB 3 — HELP ============ */}
        <TabsContent value="help" className="space-y-4">
          <Card className="border-dashed"><CardHeader className="pb-2"><CardTitle className="text-sm">Help &amp; Donor Assurance</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-[11px] text-muted-foreground leading-relaxed">
              <div className="p-3 bg-muted/20 border rounded-lg"><h4 className="text-[11px] font-semibold text-foreground mb-1">Audit &amp; Governance Assurance</h4><p>All contributions and payment activities are subject to UTP&apos;s appropriate audit and governance checks. Contributions are processed by Yayasan UTP (YUTP) under the institutional governance framework of Universiti Teknologi PETRONAS, a wholly owned subsidiary of PETRONAS.</p><p className="mt-1.5">UTP is accredited by MOHE, MQA, BEM, and holds ISO 9001:2015 certification. All financial transactions are subject to annual external audit.</p></div>
              <div className="p-3 bg-emerald-50/30 border rounded-lg"><h4 className="text-[11px] font-semibold text-foreground mb-2">Focal Contact — Contribution &amp; Payment Function</h4><FocalPersonCard focal={{ name: 'Ms. Nurul Huda binti Abdullah', position: 'Head, UTP Development Office', phone: '+605-368-8000 ext. 8503', email: 'giving@utp.edu.my' }} /><div className="mt-2 text-[10px]"><p><strong>Office:</strong> UTP Development Office, Block A, Level 3</p><p><strong>Address:</strong> Universiti Teknologi PETRONAS, 32610 Seri Iskandar, Perak Darul Ridzuan, Malaysia</p><p><strong>Office Hours:</strong> Monday – Friday, 8:30 AM – 5:00 PM (MYT)</p></div></div>
              <div className="p-3 border rounded-lg"><h4 className="text-[11px] font-semibold text-foreground mb-1">General Enquiries</h4><p>Email: <span className="text-blue-600 underline cursor-pointer">giving@utp.edu.my</span> | Phone: <span className="font-mono">+605-368-8000</span> (ext. 8503) | UCS Portal: <a href="https://ucs.utp.edu.my" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">ucs.utp.edu.my</a></p></div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <SharedSiteFooterImpl />

      {/* FPX bank modal */}
      {showFpxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowFpxModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-5 pb-3 flex items-center justify-between border-b"><h3 className="text-sm font-bold">Select Your Bank (FPX)</h3><button onClick={() => setShowFpxModal(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">{'\u2715'}</button></div>
            <div className="p-4 space-y-1.5 max-h-[60vh] overflow-y-auto">{['Maybank2u','CIMB Clicks','Public Bank PBe','RHB Now','Hong Leong Connect','Bank Islam GO','AmBank Online','Bank Rakyat i-Account','AffinOnline','Alliance Personal Banking'].map(bank => <button key={bank} onClick={() => { setFpxBank(bank); setShowFpxModal(false); }} className={`w-full text-left px-4 py-3 text-[11px] border rounded-lg hover:bg-muted/50 ${fpxBank === bank ? 'border-emerald-400 bg-emerald-50/50' : ''}`}><div className="flex items-center gap-2"><div className="w-8 h-8 bg-muted rounded-md flex items-center justify-center text-[8px] font-bold">{bank.slice(0, 2).toUpperCase()}</div><span className="font-medium">{bank}</span>{fpxBank === bank && <span className="ml-auto text-emerald-600">{'\u2713'}</span>}</div></button>)}</div>
            <div className="p-4 pt-3 border-t"><Button variant="outline" className="w-full h-9 text-[10px]" onClick={() => setShowFpxModal(false)}>Cancel</Button></div>
          </div>
        </div>
      )}

      {/* Zakat redirect modal */}
      {showZakatRedirect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowZakatRedirect(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-5 pb-3 flex items-center justify-between border-b"><div className="flex items-center gap-2"><div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-700 font-bold">Z</div><h3 className="text-sm font-bold">Zakat — Separate Process Route</h3></div><button onClick={() => setShowZakatRedirect(false)} className="text-muted-foreground hover:text-foreground text-sm p-1">{'\u2715'}</button></div>
            <div className="p-5 space-y-3 text-[11px]"><p className="text-muted-foreground">You selected <strong>Zakat (TAZU)</strong>. Zakat contributions follow a different process route — managed by <strong>Tabung Amanah Zakat UTP (TAZU)</strong> under separate governance.</p><div className="p-2 bg-amber-50 border border-amber-200 rounded text-[9px] text-amber-800"><strong>Eligible for tax rebate</strong>, subject to applicable requirements.</div></div>
            <div className="p-5 pt-3 border-t flex gap-2"><Button variant="outline" className="text-[10px] flex-1" onClick={() => setShowZakatRedirect(false)}>Stay on this page</Button><Button className="bg-amber-600 hover:bg-amber-700 text-white text-[10px] flex-1" onClick={() => { setShowZakatRedirect(false); navigateTo('tazu'); }}>Go to TAZU {'\u2192'}</Button></div>
          </div>
        </div>
      )}

      {/* Direct Debit T&C modal */}
      {showTCModal && <DirectDebitTCModal onClose={() => setShowTCModal(false)} />}
    </div>
  );
}

/* DirectDebitTCModal — bilingual EN/BM, language toggle, download, print */
function DirectDebitTCModal({ onClose }: { onClose: () => void }) {
  const [lang, setLang] = useState({ code: 'en', label: 'English' });
  const [langOpen, setLangOpen] = useState(false);
  const langs = [{ code: 'en', label: 'English' }, { code: 'bm', label: 'Bahasa Melayu' }];

  const sections = [
    {
      n: '1', t: 'Definitions / Definisi',
      e: [
        '“Account” refers to any one or more accounts (current account, savings account, card account) which the Account Holder opens and maintains with the Bank.',
        '“Account Holder” refers to an individual (single or joint account), sole proprietorship, partnership, company or entity named in the Direct Debit Authorization form who applies for the Direct Debit Service with the Bank.',
        '“Bank” refers to the Account Holder\'s financial institution which maintains the Account Holder\'s Account for the purposes of facilitating the Direct Debit collection in accordance with the Account Holder\'s Payment/Deduction Instruction.',
        '“Corporation” refers to a company, private entity, private corporation, public corporation or government body incorporated and registered in Malaysia that subscribes to the Direct Debit Service.',
        '“Direct Debit Authorization” refers to the authorization or mandate given by the Account Holder to the Corporation and Bank to initiate the Direct Debit collection directly from the Account Holder\'s current account, savings account or card account.',
        '“Direct Debit Operator” refers to Payments Network Malaysia Sdn. Bhd. (PayNet).',
        '“Direct Debit Service” refers to the service provided by Direct Debit Operator for the collection of payments directly from the Account Holder\'s Account in accordance with Payment/Deduction Instruction received from the Corporation.',
        '“Payment/Deduction Instruction” refers to an instruction given by the Corporation to its Bank to arrange for a specified amount of funds to be collected from the Account Holder\'s Account in accordance with the authorisation provided by Account Holder when subscribing to the Direct Debit Service.',
        '“Registered Holder” refers to the name of the person/company who subscribes to a specific service with the Corporation.',
        '“Terms and Conditions” refers to the terms and conditions of the Direct Debit Service between the Account Holder and the Bank as specified in the Direct Debit Authorization form.',
      ],
      b: [
        '“Akaun” merujuk kepada mana-mana satu atau lebih dari satu akaun (akaun semasa, akaun simpanan, akaun kad) yang dibuka dan diuruskan oleh Pemegang Akaun dengan Bank.',
        '“Pemegang Akaun” merujuk kepada individu (akaun tunggal atau bersama), pemilik tunggal, perkongsian, syarikat atau entiti yang dinamakan dalam Borang Kebenaran Direct Debit untuk Perkhidmatan Direct Debit dengan Bank.',
        '“Bank” merujuk kepada institusi kewangan Pemegang Akaun yang mengendalikan Akaun milik Pemegang Akaun bagi tujuan urusan kutipan Direct Debit berdasarkan Arahan Pembayaran/Arahan Pemotongan dari Pemegang Akaun.',
        '“Syarikat” merujuk kepada sebuah syarikat, entiti swasta, syarikat swasta, perbadanan awam atau badan kerajaan yang ditubuh dan didaftarkan di Malaysia dan melanggan kepada Perkhidmatan Direct Debit.',
        '“Kebenaran Direct Debit” merujuk kepada kebenaran atau mandat yang diberikan oleh Pemegang Akaun kepada pihak Syarikat dan Bank untuk pengurusan kutipan Direct Debit secara terus dari akaun semasa, akaun simpanan dan/atau akaun kad milik Pemegang Akaun.',
        '“Pengendali Direct Debit” merujuk kepada Payments Network Malaysia Sdn. Bhd. (PayNet).',
        '“Perkhidmatan Direct Debit” merujuk kepada perkhidmatan yang disediakan oleh Pengendali Direct Debit untuk kutipan pembayaran-pembayaran secara terus dari Akaun milik Pemegang Akaun mengikut Arahan Pembayaran/Arahan Pemotongan yang diterima oleh pihak Syarikat.',
        '“Arahan Pembayaran/Arahan Pemotongan” merujuk kepada arahan yang diberikan oleh pihak Syarikat kepada pihak Bank bagi menguruskan kutipan sejumlah dana yang tertentu dari Akaun milik Pemegang Akaun berdasarkan kebenaran yang telah diberikan oleh Pemegang Akaun apabila melanggan kepada Perkhidmatan Direct Debit.',
        '“Pemegang Berdaftar” merujuk kepada nama Individu/syarikat yang melanggan kepada perkhidmatan tertentu dengan pihak Syarikat.',
        '“Terma dan Syarat” merujuk kepada terma dan syarat Perkhidmatan Direct Debit antara Pemegang Akaun dengan pihak Bank seperti yang dinyatakan di dalam Borang Kebenaran Direct Debit.',
      ],
    },
    {
      n: '2', t: 'Account Holder Declaration / Deklarasi Pemegang Akaun',
      e: [
        '2.1 The Account Holder declares that all information provided in the Direct Debit Authorization form is accurate, true and correct to the best of the Account Holder\'s knowledge and the Account Holder is aware of the content and the scope of the Direct Debit Service provided.',
        '2.2 The Account Holder shall ensure and undertakes that the Direct Debit Authorization form is not provided with fraudulent intent or by any person acting on behalf of the Account Holder.',
        '2.3 The Account Holder has read and understood and agrees to be bound by the Terms and Conditions as specified herein.',
      ],
      b: [
        '2.1 Pemegang Akaun mengisytiharkan bahawa semua maklumat yang diberikan di dalam Borang Kebenaran Debit Direct adalah tepat, benar dan betul di dalam pengetahuan Pemegang Akaun dan Pemegang Akaun sedar dengan kandungan dan skop Perkhidmatan Direct Debit yang disediakan.',
        '2.2 Pemegang Akaun hendaklah memastikan dan beraku janji bahawa Borang Kebenaran Direct Debit yang diberikan tidak mengandungi sebarang unsur penipuan atau oleh mana-mana individu yang bertindak bagi pihak Pemegang Akaun.',
        '2.3 Pemegang Akaun telah membaca, memahami dan bersetuju untuk terikat dengan Terma dan Syarat ini.',
      ],
    },
    {
      n: '3', t: 'Account Holder Obligations / Kewajipan Pemegang Akaun',
      e: [
        '3.1 The Account Holder is responsible: (i) to ensure that the name of the Registered Holder stated in the bill corresponds with name in the Corporation\'s record; (ii) to ensure sufficient funds in its Account for the Bank to act in accordance with the Payment/Deduction Instruction when it is due; (iii) to settle any outstanding amounts directly with the Corporation in the event the Payment/Deduction Instruction could not be affected due to situations including, but not limited to, the Payment/Deduction Instruction exceeds the Account Holder\'s Account limit amount or frequency; (iv) to ensure that the Direct Debit Service is not used for any unlawful activity including but not limited to, online betting and/or gambling activities.',
        '3.2 If the Account Holders Account is overdrawn due to insufficient funds: (i) a fee and/or interest may be charged to the Account Holder\'s Account by the Bank; (ii) for future Payment/Deduction Instruction, the Account Holder agrees and authorises the Bank to re-attempt to debit the amount due from the Account Holder\'s Account on any other date(s) subject to further instruction(s) from the Corporation.',
      ],
      b: [
        '3.1 Pemegang Akaun adalah bertanggungjawab: (i) untuk memastikan bahawa nama Pemegang Berdaftar yang dinyatakan dalam bil adalah bertepatan dengan nama dalam rekod pihak Syarikat; (ii) untuk memastikan dana yang mencukupi di dalam Akaun untuk membolehkan pihak Bank mengambil tindakan berdasarkan Arahan Pembayaran/Arahan Pemotongan apabila telah tiba masanya; (iii) untuk menyelesaikan sebarang jumlah tertunggak terus dengan pihak Syarikat apabila Arahan Pembayaran/Arahan Pemotongan tidak boleh dilaksanakan disebabkan keadaan tertentu termasuk, tetapi tidak terhad kepada, Arahan Pembayaran/Arahan Pemotongan telah melebihi jumlah had atau kekerapan yang dibenarkan oleh Akaun milik Pemegang Akaun; (iv) untuk memastikan bahawa Perkhidmatan Direct Debit tidak digunakan untuk sebarang aktiviti yang menyalahi undang-undang termasuk, tetapi tidak terhad kepada, pertaruhan atas talian dan/atau aktiviti perjudian.',
        '3.2 Jika Akaun Pemegang Akaun dikeluarkan melebihi had disebabkan dana yang tidak mencukupi: (i) sebarang bayaran dan/atau faedah boleh dikenakan kepada Akaun milik Pemegang Akaun dengan pihak Bank; (ii) untuk sebarang Arahan Pembayaran/Arahan Pemotongan bagi masa yang akan datang, Pemegang Akaun bersetuju dan membenarkan pihak Bank mencuba kembali untuk mendebitkan amaun yang perlu dibayar dari Akaun milik Pemegang Akaun pada sebarang tarikh lain tertakluk kepada arahan daripada pihak Syarikat.',
      ],
    },
    {
      n: '4', t: 'Bank\'s Obligations / Kewajipan Pihak Bank',
      e: [
        '4.1 The Bank shall be authorised to collect the Direct Debit payment(s) from the Account Holder\'s Account upon receiving the Payment/Deduction Instruction from the Corporation.',
        '4.2 Where there are available funds in the Account Holder\'s Account, but the total funds available in the Account is insufficient to pay for all the Payment/Deduction Instruction(s): (i) the Bank may, in its absolute discretion, decide not to proceed with the Payment/Deduction Instruction(s) and the Bank shall be under no obligation to notify or provide any reason to the Account Holder; (ii) the Bank may, in its absolute discretion, decide to proceed with the Payment/Deduction Instruction(s) and the Bank shall determine the order of priority of the Payment/Deduction Instruction(s) as the Bank deems fit.',
      ],
      b: [
        '4.1 Pihak Bank telah diberi kuasa untuk mengutip sebarang pembayaran Direct Debit dari Akaun milik Pemegang Akaun setelah menerima Arahan Pembayaran/Arahan Pemotongan daripada pihak Syarikat.',
        '4.2 Apabila terdapat dana di dalam Akaun milik Pemegang Akaun, tetapi jumlah dana yang ada di dalam Akaun tersebut tidak mencukupi untuk membayar semua Arahan Pembayaran/Arahan Pemotongan: (i) pihak Bank boleh, mengikut budi bicara mutlaknya, membuat keputusan untuk tidak meneruskan dengan Arahan Pembayaran/Arahan Pemotongan dan pihak Bank tidak akan mempunyai sebarang kewajipan untuk memaklumkan atau memberikan apa-apa alasan kepada Pemegang Akaun; (ii) pihak Bank boleh, mengikut budi bicara mutlaknya, membuat keputusan untuk meneruskan Arahan Pembayaran/Arahan Pemotongan dan pihak Bank akan menentukan susunan keutamaan Arahan Pembayaran/Arahan Pemotongan yang difikirkan sesuai oleh pihak Bank.',
      ],
    },
    {
      n: '5', t: 'Charges / Caj',
      e: ['5.1 The Bank reserves the right to levy a service charge for each successful Direct Debit Service transaction. The Bank also reserves the right to vary such charges from time to time or impose other charges as deemed appropriate in providing the Direct Debit Service upon giving the Account Holder twenty-one (21) calendar day\'s prior notice. Such variation or the imposition of additional charges shall be displayed at the Bank\'s premises or the Bank\'s website.'],
      b: ['5.1 Pihak Bank berhak untuk mengenakan sebarang caj perkhidmatan bagi setiap transaksi Perkhidmatan Direct Debit yang berjaya. Pihak Bank juga berhak untuk mengubah caj tersebut dari semasa ke semasa atau mengenakan sebarang caj lain yang dianggap sesuai dalam menyediakan Perkhidmatan Direct Debit setelah memberi notis selama dua puluh satu (21) hari kalendar kepada Pemegang Akaun. Apa-apa pengubahsuaian atau pengenaan caj tambahan hendaklah dinyatakan di premis atau laman web pihak Bank.'],
    },
    {
      n: '6', t: 'Liability / Liabiliti',
      e: ['6.1 To the fullest extent permitted by Law, the Bank and the Direct Debit Operator shall not be held responsible or liable to the Account Holder or any third party for any claims, loss, damages, cost and expenses (including without limitation any direct, indirect, consequential, incidental loss or damage) arising out of or resulting from any negligent and/or fraudulent act and/or wilful default to this term and condition by the Account Holder.'],
      b: ['6.1 Setakat yang dibenarkan oleh Undang-Undang, pihak Bank dan Pengendali Direct Debit tidak akan bertanggungjawab atau bertanggungan kepada Pemegang Akaun atau mana-mana pihak ketiga di atas sebarang tuntutan, kerugian, kerosakan, kos dan perbelanjaan (termasuk tetapi tidak terhad kepada apa-apa sama ada secara langsung, tidak langsung, berbangkit, kerugian atau kerosakan sampingan) akibat daripada apa-apa kecuaian dan/atau perbuatan fraud dan/atau pelanggaran sengaja terhadap terma dan syarat ini oleh Pemegang Akaun.'],
    },
    {
      n: '7', t: 'Indemnity / Indemniti',
      e: ['7.1 The Account Holder hereby agrees to defend, indemnify and hold harmless the Bank and the Direct Debit Operator (including its affiliates and their respective directors, officers, employees and agents) against all actions, proceedings, claims, damage, cost, expenses, demands and losses howsoever arising out of the wrongful use of the Direct Debit Service including errors or omissions on the Account Holder\'s part and/or the Corporation.'],
      b: ['7.1 Pemegang Akaun dengan ini bersetuju untuk membela, menanggung dan melindungi pihak Bank dan Pengendali Direct Debit (termasuk syarikat-syarikat bersekutu beserta pengarah-pengarah, pegawai-pegawai, pekerja-pekerja dan ejen-ejen) terhadap segala tindakan, prosiding, tuntutan, kerosakan, kos, perbelanjaan, tuntutan dan kerugian yang timbul akibat penyalahgunaan Perkhidmatan Direct Debit termasuk sebarang kesilapan atau ketinggalan oleh Pemegang Akaun dan/atau pihak Syarikat.'],
    },
    {
      n: '8', t: 'Termination / Penamatan',
      e: [
        '8.1 The Account Holder\'s subscription to the Direct Debit Service shall remain in full force and terminate on the expiry date as stated in the Account Holder\'s Direct Debit Authorization form.',
        '8.2 The Account Holder may: (i) terminate its subscription to the Direct Debit Service by giving twenty-one (21) calendar day\'s prior written notice to the Bank and/or the Corporation which shall include submitting the Direct Debit Authorization form for termination or by any other method as advised and agreed by the Bank and/or the Corporation. Notwithstanding the aforesaid, the Account Holder shall be responsible to settle any outstanding amount due to the Corporation prior to termination; (ii) stop payment to be initiated under the Payment/Deduction Instruction by giving twenty-one (21) calendar day\'s written notice to the Bank prior to such Payment/Deduction Instruction being initiated by the Corporation.',
        '8.3 The Bank may: (i) upon being advised by the Corporation, terminate the Account Holder\'s Direct Debit Authorization either with or without notice. In the event a notice is issued, the Bank will give twenty-one (21) calendar day\'s prior written notice to the Account Holder; (ii) without notice, terminate the Account Holder\'s subscription to the Direct Debit Service if the Bank, Corporation, Corporation\'s bank and/or the Direct Debit Operator, in its absolute discretion finds, suspects or has reason to believe that the Account Holder used the Direct Debit Service for any unlawful activity.',
        '8.4 The Account Holder\'s Payment/Deduction Instruction will remain effective (in respect of payments made in good faith) notwithstanding the Account Holder\'s death, bankruptcy, dissolution, winding up or the revocation of the Direct Debit Authorization form by any other means, until actual notice of such event(s) is received by the Bank and/or the Corporation.',
      ],
      b: [
        '8.1 Langganan Pemegang Akaun untuk Perkhidmatan Direct Debit akan kekal berkuat kuasa dan hanya akan tamat tempoh pada tarikh yang dinyatakan di dalam Borang Kebenaran Direct Debit oleh Pemegang Akaun.',
        '8.2 Pemegang Akaun boleh: (i) menamatkan langganan Perkhidmatan Direct Debit dengan memberi notis bertulis selama dua puluh satu (21) hari kalendar kepada pihak Bank dan/atau Syarikat termasuk mengemukakan Borang Kebenaran Direct Debit bagi proses penamatan atau mana-mana kaedah lain seperti yang dimaklum dan dipersetujui oleh pihak Bank dan/atau Syarikat. Walaubagaimanapun, Pemegang Akaun akan bertanggungjawab untuk menyelesaikan sebarang jumlah tertunggak yang perlu dibayar kepada pihak Syarikat sebelum sebarang penamatan; (ii) sebarang pemberhentian pembayaran di bawah Arahan Pembayaran/Arahan Pemotongan hanya akan dilaksanakan dengan memberi dua puluh satu (21) hari kalendar notis bertulis kepada pihak Bank sebelum Arahan Pembayaran/Arahan Pemotongan dilaksanakan oleh pihak Syarikat.',
        '8.3 Pihak Bank boleh: (i) setelah dimaklumkan oleh pihak Syarikat, menamatkan Kebenaran Direct Debit Pemegang Akaun sama ada melalui notis atau tanpa notis. Sekiranya notis dikeluarkan, Bank akan memberi dua puluh satu (21) hari kalendar notis bertulis kepada Pemegang Akaun; (ii) tanpa notis, menamatkan langganan Pemegang Akaun untuk Perkhidmatan Direct Debit jika pihak Bank, Syarikat, bank pihak Syarikat dan/atau Pengendali Direct Debit, mengikut budi bicara mutlaknya mendapati, mengesyaki atau mempunyai sebab untuk mempercayai bahawa Pemegang Akaun telah menggunakan Perkhidmatan Direct Debit untuk sebarang aktiviti yang menyalahi undang-undang.',
        '8.4 Arahan Pembayaran/Arahan Pemotongan oleh Pemegang Akaun akan kekal berkuat kuasa (bagi pembayaran yang dibuat dengan niat yang baik) tanpa mengira jika berlaku kematian pihak Pemegang Akaun, kebankrapan, pembubaran, penggulungan atau pembatalan Borang Kebenaran Direct Debit dengan apa jua kaedah, sehingga notis sah memaklumkan tentang kejadian-kejadian tersebut diterima oleh pihak Bank dan/atau Syarikat.',
      ],
    },
    {
      n: '9', t: 'Amendments by the Account Holder or the Bank / Pindaan oleh Pemegang Akaun atau pihak Bank',
      e: ['9.1 The Account Holder may amend the details provided in the Direct Debit Authorization form by submitting a new Direct Debit Authorization form to the Corporation or by any other method as advised by the Corporation. In any event, any amendment in the Direct Debit Authorization form will only take effect on the date of receipt by the Bank.'],
      b: ['9.1 Pemegang Akaun boleh meminda butiran yang diberikan dalam Borang Kebenaran Direct Debit dengan mengemukakan Borang Kebenaran Direct Debit yang baru kepada pihak Syarikat atau mana-mana kaedah lain seperti yang dimaklumkan oleh pihak Syarikat. Dalam apa jua keadaan, sebarang pindaan kepada Borang Kebenaran Direct Debit hanya akan berkuat kuasa pada tarikh penerimaan oleh pihak Bank.'],
    },
    {
      n: '10', t: 'Discontinuance of the Direct Debit Service / Penamatan Perkhidmatan Direct Debit',
      e: ['10.1 The Bank and/or the Direct Debit Operator reserves the right at any time, by giving the Account Holder prior notice to discontinue, interrupt, withdraw or suspend the Direct Debit Service in whole or in part without assigning any reason whatsoever. The Bank and/or the Direct Debit Operator shall not be held liable for any loss or damage which may be suffered by the Account Holder or any other party as a result of such action by the Bank and/or the Direct Debit Operator.'],
      b: ['10.1 Pihak Bank dan/atau Pengendali Direct Debit berhak pada bila-bila masa dengan memberi notis kepada Pemegang Akaun untuk memberhenti, mengganggu, menarik balik atau menggantung Perkhidmatan Direct Debit secara keseluruhan atau sebahagian tanpa perlu menyatakan sebarang sebab. Pihak Bank dan/atau Pengendali Direct Debit tidak akan bertanggungjawab terhadap sebarang kerugian atau kerosakan yang mungkin dialami oleh Pemegang Akaun atau mana-mana pihak lain akibat daripada tindakan tersebut oleh pihak Bank dan/atau Pengendali Direct Debit.'],
    },
    {
      n: '11', t: 'Confidentiality / Kerahsiaan',
      e: [
        '11.1 The Account Holder acknowledge and understands that the Bank and/or the Corporation may be required to disclose any information provided in the Direct Debit Authorization form, including the Account Holder\'s personal data, as part of subscribing to the Direct Debit Service where it is specifically required or permitted by law, and for the purpose related to the performance of these Terms and Conditions. Where disclosure is required, the Bank and/or Corporation will comply with the Personal Data Protection Act 2010 (hereinafter referred to as the "PDPA"). The term \u2018personal data\u2019 shall have the meaning set out in the PDPA.',
        '11.2 The Account Holder hereby acknowledge and consent that the information provided in the Direct Debit Authorization form will be disclosed or released to its Bank, Corporation, Corporation\'s bank, and Direct Debit Operator for the purpose of the Direct Debit Service.',
      ],
      b: [
        '11.1 Pemegang Akaun mengakui dan memahami bahawa pihak Bank dan/atau Syarikat mungkin dikehendaki untuk mendedahkan sebarang maklumat yang dinyatakan di dalam Borang Kebenaran Direct Debit, termasuk data peribadi Pemegang Akaun, sebagai sebahagian daripada langganan kepada Perkhidmatan Direct Debit seperti yang dikehendaki atau dibenarkan oleh undang-undang secara khusus, dan bagi tujuan yang berkaitan dengan pelaksanaan Terma dan Syarat ini. Jika pendedahan maklumat diperlukan, pihak Bank dan/atau Syarikat akan mematuhi Akta Perlindungan Data Peribadi 2010 (selepas ini dirujuk sebagai "PDPA"). Istilah \u2018Data Peribadi\u2019 adalah mempunyai maksud seperti yang dinyatakan dalam PDPA.',
        '11.2 Pemegang Akaun dengan ini mengakui dan memberi kebenaran bahawa maklumat yang dinyatakan di dalam Borang Kebenaran Direct Debit untuk didedah atau dikongsi kepada pihak Bank, Syarikat, bank pihak Syarikat, dan Pengendali Direct Debit bagi tujuan Perkhidmatan Direct Debit.',
      ],
    },
    {
      n: '12', t: 'Governing Law / Undang-undang',
      e: ['12.1 This Terms and Conditions shall be governed in accordance with the Laws of Malaysia.'],
      b: ['12.1 Terma dan Syarat ini akan ditadbir mengikut undang-undang Malaysia.'],
    },
    {
      n: '13', t: 'Interpretation / Tafsiran',
      e: ['13.1 If there is a conflict of interpretation in this term & conditions, English version shall prevail.'],
      b: ['13.1 Jika terdapat kekeliruan di dalam tafsiran Terma dan Syarat ini, versi Bahasa Inggeris adalah versi yang mutlak.'],
    },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-5 pb-3 flex items-center justify-between border-b">
          <div className="flex items-center gap-2"><div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 flex-shrink-0"><svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg></div><div><h3 className="text-sm font-bold">Guideline for Direct Debit (V1.0) — Doc. Ref. 500-40/1/0012018</h3><p className="text-[9px] text-muted-foreground">Terms and Conditions for Direct Debit Service</p></div></div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative"><button onClick={() => setLangOpen(!langOpen)} className="flex items-center gap-1.5 px-2 py-1.5 rounded-md border hover:bg-muted/50 text-[10px] text-muted-foreground"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg><span>{lang.label}</span><svg className={`w-3 h-3 transition-transform ${langOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg></button>{langOpen && <div className="absolute right-0 top-full mt-1 w-40 bg-white border rounded-lg shadow-lg z-50 py-1">{langs.map(l => <button key={l.code} onClick={() => { setLang(l); setLangOpen(false); }} className={`w-full text-left px-3 py-2 text-[11px] hover:bg-muted/50 flex items-center justify-between ${lang.code === l.code ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}><span>{l.label}</span>{lang.code === l.code && <span className="text-blue-600">{'\u2713'}</span>}</button>)}</div>}</div>
            <button onClick={() => alert('Wireframe: Download PDF.')} className="flex items-center gap-1 px-2 py-1.5 rounded-md border hover:bg-muted/50 text-[10px] text-muted-foreground"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg><span className="hidden sm:inline">Download</span></button>
            <button onClick={() => alert('Wireframe: Print.')} className="flex items-center gap-1 px-2 py-1.5 rounded-md border hover:bg-muted/50 text-[10px] text-muted-foreground"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg><span className="hidden sm:inline">Print</span></button>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm p-1">{'\u2715'}</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-3 text-[10px] leading-relaxed text-muted-foreground">
          <div className="p-3 bg-muted/30 rounded-lg"><p>{lang.code === 'en' ? 'By completing the Direct Debit Authorization and accepting these Terms and Conditions the Account Holder authorises the Bank to arrange for funds to be debited from the Account Holder\'s Account including any relevant transaction fees/charges in using the Direct Debit Service which is not payable by the Corporation.' : 'Dengan melengkapkan Kebenaran Direct Debit dan menerima Terma dan Syarat ini, Pemegang Akaun telah memberi kebenaran kepada pihak Bank untuk menguruskan dana yang akan didebitkan dari Akaun milik Pemegang Akaun termasuk sebarang bayaran/caj transaksi yang berkaitan dengan penggunaan Perkhidmatan Direct Debit yang tidak ditanggung oleh Syarikat.'}</p>
          <p className="mt-2">{lang.code === 'en' ? 'These Terms and Conditions may be superseded by variations, revisions or changes at any time, giving prior written notice to the Account Holder. Such amendments shall become effective on the date of such notice and the Account Holder\'s continued usage of the Direct Debit Service shall constitute an acceptance of the said amendments.' : 'Terma dan Syarat ini boleh digantikan dengan sebarang pengubahsuaian, semakan atau perubahan pada bila-bila masa dengan memberikan notis bertulis kepada Pemegang Akaun. Sebarang pindaan akan berkuat kuasa pada tarikh notis tersebut, dan dengan penggunaan berterusan Perkhidmatan Direct Debit, Pemegang Akaun akan dianggap sebagai telah menerima pindaan tersebut.'}</p></div>
          {sections.map(s => (
            <div key={s.n}>
              <h4 className="text-xs font-semibold text-foreground mb-1">{s.n}. {s.t}</h4>
              <div className="pl-3 space-y-1">
                {(lang.code === 'en' ? s.e : s.b).map((para, i) => <p key={i}>{para}</p>)}
              </div>
            </div>
          ))}
          <div className="pt-2 border-t text-center text-[8px] text-muted-foreground">{'\u00a9'} 2020 PayNet. Confidential. Page 8 of 8.</div>
        </div>
        <div className="p-4 pt-3 border-t flex items-center justify-between"><span className="text-[9px] text-muted-foreground">Doc. Ref. 500-40/1/0012018</span><Button variant="outline" size="sm" className="text-[10px] h-7" onClick={onClose}>Close</Button></div>
      </div>
    </div>
  );
}
