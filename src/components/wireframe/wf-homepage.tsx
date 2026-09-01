'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function WFHomepage() {
  return (
    <div className="space-y-6">
      {/* Wireframe Label */}
      <div className="flex items-center gap-3 mb-6">
        <Badge variant="outline" className="text-xs font-mono">FRONT-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Main Website — Homepage</h2>
        <Badge variant="secondary" className="text-xs">BR001 · BR007 · UX003</Badge>
      </div>

      {/* Top Bar / Mega Menu Hint */}
      <div className="border rounded-lg p-3 bg-muted/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="w-20 h-6 bg-muted rounded flex items-center justify-center text-[10px] text-muted-foreground font-medium">UTP Logo</div>
            <div className="hidden md:flex items-center gap-4">
              {['About', 'Academic', 'Research', 'Industry', 'Alumni', 'Give Now'].map(item => (
                <span key={item} className={`text-xs ${item === 'Give Now' ? 'font-bold text-emerald-600' : 'text-muted-foreground'}`}>{item}</span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-48 h-7 bg-white border rounded-md flex items-center px-2">
              <span className="text-[10px] text-muted-foreground">Search UTP...</span>
            </div>
            <div className="flex gap-1">
              <div className="w-7 h-7 bg-muted rounded text-[9px] flex items-center justify-center text-muted-foreground">EN</div>
              <div className="w-7 h-7 bg-muted rounded text-[9px] flex items-center justify-center text-muted-foreground">BM</div>
              <div className="w-7 h-7 bg-muted rounded text-[9px] flex items-center justify-center text-muted-foreground">AR</div>
            </div>
          </div>
        </div>
        {/* Mega menu dropdown hint */}
        <div className="mt-2 p-2 bg-white border rounded-md grid grid-cols-4 gap-3">
          <span className="text-[9px] text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Academic</strong><br/>
            Programmes<br/>Faculty<br/>Admissions<br/>Scholarships
          </span>
          <span className="text-[9px] text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Research</strong><br/>
            Institutes<br/>Publications<br/>Grants<br/>Collaboration
          </span>
          <span className="text-[9px] text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Industry</strong><br/>
            Partnerships<br/>Consultancy<br/>Talent<br/>Case Studies
          </span>
          <span className="text-[9px] text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Alumni</strong><br/>
            Directory<br/>Events<br/>Give Back<br/>Career Board
          </span>
        </div>
      </div>

      {/* Hero Section */}
      <Card className="border-dashed">
        <CardContent className="p-0">
          <div className="bg-gradient-to-r from-slate-100 to-slate-50 p-8 md:p-12 rounded-t-lg">
            <div className="max-w-2xl">
              <Badge variant="outline" className="mb-3 text-[10px]">BR001 — Branding & Strategic Alignment</Badge>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                Shaping Tomorrow&apos;s Leaders Through Innovation & Sustainability
              </h1>
              <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
                Universiti Teknologi PETRONAS — where academic excellence meets industry relevance.
                Discover programmes, research impact, and opportunities to make a difference.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">Explore Programmes</Button>
                <Button variant="outline">Our Research Impact</Button>
              </div>
            </div>
          </div>
          {/* Persona tabs hint */}
          <div className="p-4 border-t flex flex-wrap gap-2">
            {['Prospective Student', 'Industry Partner', 'Researcher', 'Alumni', 'Current Student'].map(p => (
              <Badge key={p} variant={p === 'Prospective Student' ? 'default' : 'outline'} className="text-[10px] cursor-pointer">{p}</Badge>
            ))}
            <span className="text-[9px] text-muted-foreground ml-auto self-center">BR007 — Service-Based Navigation</span>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[{ label: 'Students', value: '12,000+' }, { label: 'Research Papers', value: '4,500+' }, { label: 'Industry Partners', value: '200+' }, { label: 'Alumni Worldwide', value: '35,000+' }].map(s => (
          <Card key={s.label} className="border-dashed">
            <CardContent className="p-4 text-center">
              <div className="text-xl font-bold text-foreground">{s.value}</div>
              <div className="text-[10px] text-muted-foreground">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Research Institutes Section - BR001 */}
      <Card className="border-dashed">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Research Institutes</h3>
              <p className="text-[10px] text-muted-foreground">BR001 — Dedicated sections per institute with focus areas, projects & impact</p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs">View All</Button>
          </div>
          <div className="grid md:grid-cols-3 gap-3">
            {['Institute of Hydrocarbon Recovery', 'Institute of Sustainable Energy', 'Institute of Smart Systems & AI'].map(inst => (
              <div key={inst} className="border rounded-lg p-4 space-y-2">
                <div className="w-full h-20 bg-muted rounded-md flex items-center justify-center text-[10px] text-muted-foreground">Institute Visual</div>
                <h4 className="text-xs font-semibold">{inst}</h4>
                <p className="text-[10px] text-muted-foreground leading-relaxed">Focus areas, industry collaboration, measurable research impact showcased here.</p>
                <Badge variant="secondary" className="text-[9px]">12 Active Projects</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Impact Stories / Case Studies - BR001 */}
      <Card className="border-dashed">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Impact Stories & Industry Testimonials</h3>
              <p className="text-[10px] text-muted-foreground">BR001 — Real case studies, research outputs & industry partnerships</p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs">See All</Button>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="border rounded-lg p-4 flex gap-4">
              <div className="w-24 h-24 bg-muted rounded-md flex-shrink-0 flex items-center justify-center text-[9px] text-muted-foreground">Photo</div>
              <div className="space-y-1">
                <Badge variant="outline" className="text-[9px]">Partnership</Badge>
                <h4 className="text-xs font-semibold">PETRONAS-UTP Collaborative Research Centre</h4>
                <p className="text-[10px] text-muted-foreground leading-relaxed">Joint research in upstream technology yielding 8 patents and 25 publications in 2025.</p>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-muted rounded-full" />
                  <span className="text-[9px] text-muted-foreground">VP Technology, PETRONAS</span>
                </div>
              </div>
            </div>
            <div className="border rounded-lg p-4 flex gap-4">
              <div className="w-24 h-24 bg-muted rounded-md flex-shrink-0 flex items-center justify-center text-[9px] text-muted-foreground">Photo</div>
              <div className="space-y-1">
                <Badge variant="outline" className="text-[9px]">Alumni Success</Badge>
                <h4 className="text-xs font-semibold">From UTP Graduate to Industry Leader</h4>
                <p className="text-[10px] text-muted-foreground leading-relaxed">Dr. Ahmad Faiz, Class of 2015, now leads AI innovation at a Fortune 500 energy company.</p>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-muted rounded-full" />
                  <span className="text-[9px] text-muted-foreground">Dr. Ahmad Faiz, UTP Alumnus</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contribution CTA — Primary GC004 + Appendix A */}
      <Card className="border border-emerald-200 bg-emerald-50/30">
        <CardContent className="p-6">
          <div className="text-center max-w-lg mx-auto">
            <Badge className="bg-emerald-600 text-white mb-3 text-[10px]">GC004 — Personalised Contribution Journey</Badge>
            <h3 className="text-lg font-bold text-foreground mb-2">Make a Difference Today</h3>
            <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
              Your contribution empowers the next generation of leaders. Choose where your gift matters most, or give wherever it is needed most.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white px-8">Give Wherever Most Needed</Button>
              <Button variant="outline">Choose a Category</Button>
            </div>
            <div className="flex items-center justify-center gap-4 mt-3">
              <span className="text-[9px] text-muted-foreground">Appendix A: Default path = undesignated (one-tap). Category = optional, never mandatory.</span>
            </div>
            <div className="mt-3 flex justify-center gap-2">
              <span className="text-[9px] text-muted-foreground">Zakat? →</span>
              <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700">External Redirect to mycareerX</Badge>
              <span className="text-[9px] text-muted-foreground">(Section D — not a native button)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Platform Linkages — BR008 */}
      <Card className="border-dashed">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Quick Access</h3>
              <p className="text-[10px] text-muted-foreground">BR008 — Strategic linkages to UCampus, ULearn, UPay, and other UTP systems</p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[{ name: 'UCampus', desc: 'Student portal' }, { name: 'ULearn', desc: 'LMS platform' }, { name: 'UPay', desc: 'Payment services' }, { name: 'Alumni Portal', desc: 'Alumni network' }].map(p => (
              <div key={p.name} className="border rounded-lg p-3 text-center hover:bg-muted/50 cursor-pointer">
                <div className="w-10 h-10 bg-muted rounded-full mx-auto mb-2 flex items-center justify-center text-[10px] text-muted-foreground">
                  {p.name[0]}
                </div>
                <div className="text-xs font-semibold">{p.name}</div>
                <div className="text-[9px] text-muted-foreground">{p.desc}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Footer Hint */}
      <div className="border rounded-lg p-4 bg-muted/20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['About UTP', 'Academic', 'Research', 'Connect'].map(h => (
            <div key={h}>
              <div className="text-[10px] font-semibold text-foreground mb-1">{h}</div>
              <div className="space-y-0.5">
                {[1,2,3].map(i => <div key={i} className="w-16 h-2 bg-muted rounded" />)}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t flex items-center justify-between">
          <span className="text-[9px] text-muted-foreground">© 2026 Universiti Teknologi PETRONAS</span>
          <div className="flex gap-3">
            {['Facebook', 'Instagram', 'LinkedIn', 'X', 'YouTube'].map(s => (
              <span key={s} className="text-[9px] text-muted-foreground">{s}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
