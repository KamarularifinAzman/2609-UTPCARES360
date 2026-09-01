'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function WFCompliance() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Compliance, Identity & Data Governance</h2>
        <Badge variant="secondary" className="text-xs">Section D · CS001 · DP013 · DP014</Badge>
      </div>

      <Tabs defaultValue="data-gov" className="w-full">
        <TabsList className="mb-4 w-full justify-start flex-wrap h-auto gap-1">
          <TabsTrigger value="data-gov" className="text-[10px]">Data Governance (Section D)</TabsTrigger>
          <TabsTrigger value="security" className="text-[10px]">Security & Infra (CS001, GC001)</TabsTrigger>
          <TabsTrigger value="identity" className="text-[10px]">Identity & Access (DP013, CS002)</TabsTrigger>
          <TabsTrigger value="special" className="text-[10px]">Special Features (DP014-016)</TabsTrigger>
        </TabsList>

        {/* Data Governance Decisions — Section D */}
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

        {/* Security & Infrastructure */}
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

        {/* Identity & Access */}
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

        {/* Special Features — DP014, DP015, DP016 */}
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
      </Tabs>
    </div>
  );
}