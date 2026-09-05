'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { categories } from '@/lib/wireframe-data';

export function WFContribution() {
  const [step, setStep] = useState(1);
  const [alumniChecked, setAlumniChecked] = useState(false);

  // §3 — Taxable Receipt Option (within the Contribution Journey → Your Information)
  // Contributors can indicate whether they wish to receive/redeem an income
  // tax-deductible / taxable contribution receipt, where applicable.
  const [requestTaxReceipt, setRequestTaxReceipt] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Contribution Journey</h2>
        <Badge variant="secondary" className="text-xs">GC004 · GC005 · GC006 · GC008 · GC014</Badge>
      </div>

      {/* Transaction Reference Bar — GC005 */}
      <div className="flex items-center justify-between p-3 bg-muted/30 border rounded-lg">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-[10px]">GC005</Badge>
          <span className="text-[10px] text-muted-foreground">Session Reference:</span>
          <code className="text-xs font-mono font-semibold text-foreground">SES-2026-00912-A3F7</code>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-[10px]">GC006</Badge>
          <span className="text-[10px] text-muted-foreground">Session timeout: 14:58 remaining</span>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2 px-4">
        {['Gift Details', 'Your Info', 'Payment', 'Confirmation'].map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${i < step ? 'bg-emerald-600 text-white' : i === step - 1 ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-600' : 'bg-muted text-muted-foreground'}`}>
              {i < step ? '✓' : i + 1}
            </div>
            <span className={`text-[10px] ${i === step - 1 ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>{s}</span>
            {i < 3 && <div className={`flex-1 h-px ${i < step - 1 ? 'bg-emerald-600' : 'bg-muted'}`} />}
          </div>
        ))}
      </div>

      {/* Step 1: Gift Details — GC004, Appendix A */}
      {step === 1 && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <Card className="border-dashed">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">How would you like to give?</CardTitle>
                <p className="text-[10px] text-muted-foreground">GC004 — Category is optional; undesignated is the default path.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <RadioGroup defaultValue="undesignated">
                {/* Primary CTA — Appendix A default */}
                <div className="border-2 border-emerald-400 rounded-lg p-4 bg-emerald-50/50 cursor-pointer">
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="undesignated" className="data-[state=checked]:border-emerald-600" />
                    <div>
                      <Label className="text-sm font-semibold">Give Wherever Most Needed</Label>
                      <p className="text-[10px] text-muted-foreground">Your gift supports UTP&apos;s highest-priority needs. One-tap giving — no category required.</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 py-1">
                  <div className="flex-1 h-px bg-muted" />
                  <span className="text-[10px] text-muted-foreground">OR choose a specific category</span>
                  <div className="flex-1 h-px bg-muted" />
                </div>

                {/* Category Selection — Secondary Optional Path */}
                <div className="grid grid-cols-2 gap-2">
                  {categories.map(cat => (
                    <div key={cat} className="border rounded-lg p-3 hover:bg-muted/50 cursor-pointer transition-colors">
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value={cat} />
                        <Label className="text-[11px] cursor-pointer">{cat}</Label>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Campaign Selector — if category chosen */}
                <div className="border rounded-lg p-3 bg-muted/20">
                  <Label className="text-[10px] text-muted-foreground">Active campaigns in this category:</Label>
                  <div className="mt-2 space-y-2">
                    {[{ name: 'Endowed Chair in AI & Data Science', progress: 72 }, { name: 'Digital Futures Scholarship', progress: 45 }].map(c => (
                      <div key={c.name} className="flex items-center justify-between p-2 bg-white rounded-md border">
                        <div className="flex items-center gap-2">
                          <RadioGroupItem value={c.name} />
                          <div>
                            <div className="text-[11px] font-medium">{c.name}</div>
                            <div className="w-32 h-1.5 bg-muted rounded-full mt-1">
                              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${c.progress}%` }} />
                            </div>
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-[9px]">{c.progress}%</Badge>
                      </div>
                    ))}
                  </div>
                </div>
                </RadioGroup>

                {/* Amount Selection — GC016 Recurring */}
                <div>
                  <Label className="text-sm font-semibold">Gift Amount (RM)</Label>
                  <div className="grid grid-cols-4 gap-2 mt-2">
                    {['50', '100', '250', '500', '1,000', '5,000'].map(a => (
                      <div key={a} className="border rounded-md p-2 text-center text-xs cursor-pointer hover:bg-muted/50">RM {a}</div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Input placeholder="Custom amount" className="h-9 text-sm" />
                  </div>
                </div>

                {/* Recurring / Pledge — GC016 */}
                <div className="border rounded-lg p-3 space-y-2">
                  <Label className="text-xs font-semibold">GC016 — Recurring / Pledge Giving</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="border rounded-md p-2 text-center text-[10px] bg-muted/50 font-medium">One-Time</div>
                    <div className="border rounded-md p-2 text-center text-[10px] cursor-pointer hover:bg-muted/50">Monthly</div>
                    <div className="border rounded-md p-2 text-center text-[10px] cursor-pointer hover:bg-muted/50">Multi-Year Pledge</div>
                  </div>
                  <p className="text-[9px] text-muted-foreground">Monthly auto-charge, pledge balance tracking, and reminders supported.</p>
                </div>

                {/* Fee Coverage — GC008 */}
                <div className="flex items-center gap-3 p-3 border rounded-lg">
                  <Checkbox id="fee-cover" />
                  <Label htmlFor="fee-cover" className="text-[11px]">
                    <span className="font-medium">Cover the processing fee</span>
                    <span className="text-muted-foreground"> (GC008) — I want 100% of my gift to reach the initiative.</span>
                  </Label>
                  <span className="ml-auto text-[10px] text-muted-foreground">+RM 3.50</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar Summary */}
          <div className="space-y-4">
            <Card className="border-dashed">
              <CardContent className="p-4 space-y-3">
                <h4 className="text-xs font-semibold">Gift Summary</h4>
                <Separator />
                <div className="space-y-2 text-[11px]">
                  <div className="flex justify-between"><span className="text-muted-foreground">Designation</span><span>Where Most Needed</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span>RM 500.00</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Frequency</span><span>One-Time</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Processing Fee</span><span>RM 3.50</span></div>
                  <Separator />
                  <div className="flex justify-between font-semibold"><span>Total</span><span>RM 503.50</span></div>
                </div>
                <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => setStep(2)}>Continue</Button>
              </CardContent>
            </Card>
            <Card className="border-dashed">
              <CardContent className="p-3">
                <div className="text-[9px] text-muted-foreground space-y-1">
                  <p><strong>GC005:</strong> Unique transaction ref generated at session start</p>
                  <p><strong>GC014:</strong> Payment idempotency at gateway layer — duplicate clicks/webhooks cannot create double charges</p>
                  <p><strong>CS001:</strong> SSL/TLS encrypted, PDPA-compliant, PETRONAS CSF aligned</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Step 2: Donor Info — DP017 Alumni ID, GC011 */}
      {step === 2 && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <Card className="border-dashed">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Your Information</CardTitle>
                <p className="text-[10px] text-muted-foreground">GC011 — Centralised data, no duplicate identity stores. DP017 — Alumni self-ID reuses Entra ID.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Alumni Self-Identification — DP017 + Points Collection */}
                <div className={`border-2 rounded-lg p-4 transition-colors ${alumniChecked ? 'border-amber-400 bg-amber-50/30' : 'border-muted bg-muted/10'}`}>
                  <div className="flex items-center gap-3">
                    <Checkbox checked={alumniChecked} onCheckedChange={(checked) => setAlumniChecked(checked === true)} />
                    <div>
                      <Label className="text-xs font-semibold cursor-pointer" onClick={() => setAlumniChecked(!alumniChecked)}>I am a UTP Alumnus</Label>
                      <p className="text-[10px] text-muted-foreground">DP017 — Link this gift to your alumni profile. Earn alumni reward points for every contribution.</p>
                    </div>
                  </div>
                  {alumniChecked && (
                    <div className="mt-3 ml-6 space-y-3 border-t border-amber-200 pt-3">
                      <p className="text-[9px] text-amber-700 font-medium">Verify your alumni identity to earn reward points</p>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <Label className="text-[10px] text-muted-foreground">Student / Matrix No.</Label>
                          <Input className="h-8 mt-1 text-[10px]" placeholder="e.g. 12345" />
                        </div>
                        <div>
                          <Label className="text-[10px] text-muted-foreground">Phone Number</Label>
                          <Input className="h-8 mt-1 text-[10px]" placeholder="+60 12-345 6789" />
                        </div>
                        <div>
                          <Label className="text-[10px] text-muted-foreground">NRIC / Passport</Label>
                          <Input className="h-8 mt-1 text-[10px]" placeholder="Last 4 digits" />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="text-[10px]">Sign in with Entra ID</Button>
                        <Button variant="outline" size="sm" className="text-[10px]">Verify via OTP</Button>
                      </div>
                      <div className="flex items-center gap-2 p-2 bg-amber-100 rounded-md">
                        <Badge className="bg-amber-600 text-white text-[8px]">POINTS</Badge>
                        <span className="text-[9px] text-amber-800">This RM 500 gift = <strong>500 Alumni Points</strong>. Points can be redeemed for in-kind services, event access, and exclusive alumni benefits.</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-[11px]">Full Name *</Label><Input className="h-9 mt-1 text-sm" placeholder="As per IC/Passport" /></div>
                  <div><Label className="text-[11px]">Email *</Label><Input className="h-9 mt-1 text-sm" placeholder="donor@email.com" /></div>
                  <div><Label className="text-[11px]">Phone</Label><Input className="h-9 mt-1 text-sm" placeholder="+60" /></div>
                  <div><Label className="text-[11px]">Company / Organisation</Label><Input className="h-9 mt-1 text-sm" placeholder="Optional" /></div>
                </div>

                <div>
                  <Label className="text-[11px]">Anonymous Giving</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Checkbox id="anon" />
                    <Label htmlFor="anon" className="text-[10px] text-muted-foreground">Show my name as &quot;Anonymous&quot; on public recognition (Section D — PDPA default disclosure)</Label>
                  </div>
                </div>

                <div>
                  <Label className="text-[11px]">Communication Consent</Label>
                  <div className="space-y-1 mt-1">
                    <div className="flex items-center gap-2"><Checkbox /><Label className="text-[10px]">Receive campaign progress updates (GC013)</Label></div>
                    <div className="flex items-center gap-2"><Checkbox /><Label className="text-[10px]">Receive outcome &amp; impact reports</Label></div>
                    <div className="flex items-center gap-2"><Checkbox /><Label className="text-[10px]">Subscribe to &quot;Writing Home&quot; cultivation newsletter (DP012)</Label></div>
                  </div>
                </div>

                {/* §3 — Taxable Receipt Option (within Contribution Journey → Your Information) */}
                <div className="border-2 border-emerald-200 rounded-lg p-3 bg-emerald-50/40">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="tax-receipt"
                      checked={requestTaxReceipt}
                      onCheckedChange={(checked) => setRequestTaxReceipt(checked === true)}
                      className="mt-0.5"
                    />
                    <div className="flex-1">
                      <Label htmlFor="tax-receipt" className="text-[11px] font-medium cursor-pointer">
                        I would like to receive instructions for redeeming my eligible tax receipt.
                      </Label>
                      <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                        Subject to eligibility and applicable requirements. Where applicable, you will receive
                        instructions on how to redeem or obtain your income tax-deductible / taxable contribution
                        receipt after your contribution is confirmed.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="space-y-4">
            <Card className="border-dashed">
              <CardContent className="p-4 space-y-3">
                <h4 className="text-xs font-semibold">Gift Summary</h4>
                <Separator />
                <div className="space-y-2 text-[11px]">
                  <div className="flex justify-between"><span className="text-muted-foreground">Designation</span><span>Where Most Needed</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span>RM 500.00</span></div>
                  <Separator />
                  <div className="flex justify-between font-semibold"><span>Total</span><span>RM 503.50</span></div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
                  <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => setStep(3)}>Continue</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Step 3: Payment — GC014 Idempotency */}
      {step === 3 && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <Card className="border-dashed">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Payment</CardTitle>
                <p className="text-[10px] text-muted-foreground">GC014 — Idempotency key at gateway layer. Double-click / duplicate webhook = single charge. GC003 — No unnecessary CAPTCHA where payment gateway already provides fraud prevention.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[10px] text-amber-800">
                  <strong>GC006 — Session Inactivity:</strong> Your session will expire in 14:58. Incomplete sessions are automatically terminated to prevent unintended transactions.
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="border-2 border-emerald-400 rounded-lg p-3 text-center cursor-pointer">
                    <div className="text-[11px] font-semibold">Credit / Debit Card</div>
                    <div className="text-[9px] text-muted-foreground mt-1">Visa, Mastercard</div>
                  </div>
                  <div className="border rounded-lg p-3 text-center cursor-pointer hover:bg-muted/50">
                    <div className="text-[11px] font-semibold">Online Banking</div>
                    <div className="text-[9px] text-muted-foreground mt-1">FPX, JomPAY</div>
                  </div>
                  <div className="border rounded-lg p-3 text-center cursor-pointer hover:bg-muted/50">
                    <div className="text-[11px] font-semibold">Bank Transfer</div>
                    <div className="text-[9px] text-muted-foreground mt-1">For amounts &gt; RM 10K</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Input placeholder="Card Number" className="text-sm" />
                  <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="MM / YY" className="text-sm" />
                    <Input placeholder="CVV" className="text-sm" />
                  </div>
                </div>
                <div className="p-3 bg-muted/30 border rounded-lg text-[10px] text-muted-foreground space-y-1">
                  <p><strong>GC014 — Idempotency:</strong> A unique idempotency key (separate from the session reference) is sent with this payment request. Even if you click &quot;Pay&quot; twice or the gateway sends a duplicate webhook, only one charge will be created.</p>
                  <p><strong>GC003 — No CAPTCHA:</strong> The payment gateway provides its own fraud prevention. No additional CAPTCHA is imposed on the donor.</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>← Back</Button>
                  <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-sm" onClick={() => setStep(4)}>Pay RM 503.50</Button>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="space-y-4">
            <Card className="border-dashed">
              <CardContent className="p-4 space-y-3">
                <h4 className="text-xs font-semibold">Order Summary</h4>
                <Separator />
                <div className="space-y-2 text-[11px]">
                  <div className="flex justify-between"><span className="text-muted-foreground">Ref</span><code className="text-[9px]">SES-2026-00912-A3F7</code></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Donor</span><span>Ahmad bin Ismail</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Gift</span><span>RM 500.00</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Fee Coverage</span><span>RM 3.50</span></div>
                  <Separator />
                  <div className="flex justify-between font-semibold"><span>Total</span><span>RM 503.50</span></div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Step 4: Confirmation — GC015 Receipt, GC009 NPS */}
      {step === 4 && (
        <div className="max-w-lg mx-auto space-y-4">
          <Card className="border-emerald-200 bg-emerald-50/30">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl">✓</div>
              <h3 className="text-lg font-bold text-foreground">Thank You, Ahmad!</h3>
              <p className="text-sm text-muted-foreground mt-2">Your contribution of <strong>RM 500.00</strong> to &quot;Give Wherever Most Needed&quot; has been received.</p>
              <div className="mt-4 p-3 bg-white border rounded-lg text-left space-y-2 text-[11px]">
                <div className="flex justify-between"><span className="text-muted-foreground">Transaction ID</span><code className="font-mono">TXN-2026-00912</code></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Receipt No.</span><code className="font-mono">RCP-2026-00912</code></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Date</span><span>1 Sep 2026, 16:04 MYT</span></div>
                <Separator />
                <p className="text-[9px] text-muted-foreground"><strong>GC015:</strong> Tax-deductible receipt generated automatically. Sequentially numbered. Available for download.</p>
              </div>
              <Button variant="outline" className="mt-4 text-[10px]">Download Receipt (PDF)</Button>
            </CardContent>
          </Card>

          {/* §3 — Tax Receipt Redemption Note (when option is selected) */}
          {requestTaxReceipt ? (
            <Card className="border-2 border-emerald-300 bg-emerald-50/40">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 bg-emerald-600 text-white rounded-full flex items-center justify-center flex-shrink-0 font-bold">★</div>
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-emerald-900">Your Tax Receipt — How to Redeem</h4>
                    <p className="text-[11px] text-emerald-900 leading-relaxed mt-1">
                      You indicated you would like to receive instructions for redeeming your eligible tax receipt.
                      <strong> Subject to eligibility and applicable requirements</strong>, follow the steps below to obtain
                      your income tax-deductible / taxable contribution receipt:
                    </p>
                    <ol className="list-decimal pl-5 mt-2 space-y-1 text-[11px] text-emerald-900 leading-relaxed">
                      <li>Check your registered email for an automated message containing your tax receipt redemption link.</li>
                      <li>Click the <strong>&quot;Redeem Tax Receipt&quot;</strong> button in the email to open the receipt portal.</li>
                      <li>Verify your contribution details and download the official tax receipt (PDF format).</li>
                      <li>Retain the receipt for your income tax filing — it is eligible for tax rebate / deduction under applicable laws.</li>
                    </ol>
                    <div className="flex flex-col sm:flex-row gap-2 mt-3">
                      <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px]" onClick={() => alert('Wireframe: Email with redemption link sent (simulated).')}>
                        Resend Redemption Email
                      </Button>
                      <Button size="sm" variant="outline" className="text-[10px] border-emerald-300 text-emerald-700 hover:bg-emerald-50" onClick={() => alert('Wireframe: Opens tax receipt redemption portal.')}>
                        Open Receipt Portal →
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed">
              <CardContent className="p-3">
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  <strong>Note:</strong> You did not request a tax receipt for this contribution. If you wish to obtain an
                  income tax-deductible receipt later, please contact <span className="underline">giving@utp.edu.my</span>
                  with your Receipt No. (RCP-2026-00912).
                </p>
              </CardContent>
            </Card>
          )}

          {/* NPS Modal — GC009 / C.1 */}
          <Card className="border-dashed">
            <CardContent className="p-6 text-center">
              <Badge variant="outline" className="mb-3 text-[10px]">C.1 — NPS Collection (Success State)</Badge>
              <h4 className="text-sm font-semibold">How was your giving experience?</h4>
              <p className="text-[10px] text-muted-foreground mt-1">Your feedback helps us improve. Score tagged per-campaign and site-wide.</p>
              <div className="flex justify-center gap-1 mt-4">
                {[0,1,2,3,4,5,6,7,8,9,10].map(n => (
                  <div key={n} className={`w-8 h-8 rounded border flex items-center justify-center text-xs cursor-pointer ${n >= 9 ? 'bg-emerald-100 border-emerald-300' : n >= 7 ? 'bg-amber-50 border-amber-200' : 'bg-muted'}`}>
                    {n}
                  </div>
                ))}
              </div>
              <div className="flex justify-center gap-6 mt-2 text-[9px] text-muted-foreground">
                <span>Detractors (0-6)</span><span>Passives (7-8)</span><span>Promoters (9-10)</span>
              </div>
              <textarea placeholder="Optional comment (blank is a valid submission)" className="w-full mt-3 border rounded-md p-2 text-[11px] h-16 resize-none" />
              <Button variant="outline" className="mt-3 text-[10px]">Submit Feedback</Button>
              <p className="text-[9px] text-muted-foreground mt-2">Reports: Per-campaign NPS + Site-wide NPS. Exportable on demand &amp; scheduled monthly.</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
