'use client';

import { useState, useRef, useEffect, Fragment, type ReactNode, useContext } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { useNav } from '@/app/page';

/* ============================================================ */
/* TYPES                                                         */
/* ============================================================ */

interface Donation {
  id: string;
  donor: string;
  email: string;
  phone: string;
  icNumber: string;
  address: string;
  amount: number;
  category: string;
  campaign: string;
  date: string;
  time: string;
  txnType: 'TXN' | 'ZKT';
  donorTypeCode: 'ALM' | 'IDV' | 'LOC' | 'STA' | 'FCY' | 'GOV';
  gatewayStatus: 'Pass' | 'Fail' | 'Pending';
  financeStatus: 'Confirmed' | 'Pending Finance' | 'Failed' | 'Refunded';
  method: string;
  tier: string;
  receipt: string;
  isZakat?: boolean;
  serverStatus: 'Online' | 'Degraded' | 'Maintenance' | 'Offline';
  isRecurring: boolean;
  failReason?: string;
  taxExemptionRequested?: boolean;
  lockedRecord?: boolean;
  lockedAt?: string;
  lockedBy?: string;
}

interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: 'encrypt' | 'decrypt' | 'export_csv' | 'export_pdf' | 'export_pii' | 'lock_record' | 'release_decryption' | 'revoke_decryption' | 'refund_processed' | 'issue_receipt' | 'verify' | 'authorise' | 'resolve' | 'record' | 'finance_verification' | 'push_to_finance' | 'save_progress' | 'send_email' | 'finance_response' | 'link_email' | 'push_to_record';
  user: string;
  recordCount: number;
  details?: string;
}

/* §SOP 3-step workflow types — replaces the old 4-step reconciliation. */
type SOPType = 'YUTP-01' | 'YUTP-02' | 'YUTP-03' | 'TAZU-01' | 'TAZU-02' | 'TAZU-03';
type SOPStepId = 'verify' | 'authorise' | 'resolve' | 'record';
type Role = 'Executive' | 'Manager';
type YutpTazuFilter = 'YUTP' | 'TAZU' | 'ALL';
type SubTabId = 'verify' | 'authorise' | 'resolve';
type MainTabId = 'performance' | 'mail' | 'live' | 'tasks' | 'lor' | 'faq';
type FinanceVerifResult = 'Confirmed' | 'Not Received' | 'Amount Mismatch' | 'Further Verification Required';
type VerifySubstate = 'Pending Finance Validation' | 'Finance Validated';
type MailStatus = 'New' | 'In Progress' | 'Linked' | 'Resolved';

/* §Per-field PII lock/unlock — Manager picks WHICH PII fields to release
   to the assigned Executive (not all-or-nothing). */
type PIIField = 'name' | 'email' | 'phone' | 'ic' | 'address';
const PII_FIELD_LABELS: Record<PIIField, string> = {
  name: 'Donor Name',
  email: 'Email',
  phone: 'Phone',
  ic: 'IC/Passport',
  address: 'Address',
};
const PII_FIELD_KEYS: PIIField[] = ['name','email','phone','ic','address'];

/* §Step More Info — collapsible panel under each SOP step that holds
   shared details (Manager → Executive) + "Request More Details" button
   (Executive → Manager). The Manager sees a "Pending Detail Requests"
   badge in the table row when any step has open requests. */
interface DetailRequest { stepId: SOPStepId; text: string; ts: string; }

interface SOPStep {
  id: SOPStepId;
  title: string;
  shortTitle: string;
  description: string;
  completed: boolean;
  status: string;
  notes: string;
}

interface FinanceVerification {
  requested: boolean;
  requestedAt?: string;
  emailSentAt?: string;
  result?: FinanceVerifResult;
  amountReceived?: number;
  remarks?: string;
  fileName?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  responseLoggedAt?: string;
}

interface ResolutionState {
  outcome?: 'A_donation_retained' | 'B_refund_requested';
  donorContactedAt?: string;
  donorDecisionNote?: string;
}

interface AuditTrail {
  sopType: SOPType;
  verifiedBy?: string;
  verifiedAt?: string;
  verifiedRole?: Role;
  authorisedBy?: string;
  authorisedAt?: string;
  authorisedRole?: Role;
  resolvedBy?: string;
  resolvedAt?: string;
  resolvedRole?: Role;
  receiptIssued?: boolean;
  receiptNumber?: string;
  receiptIssuedAt?: string;
  receiptEmailSentAt?: string;
  receiptEmailSentTo?: string;
  recordedBy?: string;
  recordedAt?: string;
  recordedRole?: Role;
}

interface SOPState {
  type: SOPType;
  steps: SOPStep[];
  financeVerification: FinanceVerification;
  resolution: ResolutionState;
  receiptIssued?: boolean;
  receiptNumber?: string;
  recordedAt?: string;
  verifySubstate?: VerifySubstate;
  auditTrail?: AuditTrail;
  savedAt?: string;
  savedBy?: string;
  pushedToFinanceAt?: string;
  financeRespondedAt?: string;
  pushedToRecordAt?: string;
  receiptEmailSentAt?: string;
  linkedEmailIds?: string[];
  /* §selfVerifiedGwFail — set to true when the manager/exec clicks the
     "Self-Verify (GW Fail)" button. Per user spec: "if gateway fails
     manager exec can self verify then the next task to include
     directly is the finance verification." So:
       1. selfVerifiedGwFail = true → user has self-verified the gateway
          failure (no Finance round-trip for the gateway status).
       2. After self-verify, Finance verification is the next task
          (YUTP) — Finance confirms whether the payment was actually
          received despite the gateway failure.
       3. For TAZU, no Finance verification needed (direct account access). */
  selfVerifiedGwFail?: boolean;
}

interface EmailAttachment { name: string; size: string; }
interface EmailAuditEntry { ts: string; by: string; action: string; }
interface EmailNote { id: string; author: string; ts: string; text: string; }
interface Email {
  id: string;
  from: string;
  fromName?: string;
  to: string;
  subject: string;
  date: string;
  body: string;
  status: MailStatus;
  linkedTxnId?: string;
  pickedUpBy?: string;
  attachments?: EmailAttachment[];
  followUp?: boolean;
  read?: boolean;
  assignee?: string;
  notes?: EmailNote[];
  audit?: EmailAuditEntry[];
  hasReplied?: boolean;
  forwarded?: boolean;
  /* §Email category — auto-detected from subject/body keywords.
     Categories match the donation categories so emails can be tagged
     by the same taxonomy. Users can manually override the auto-tag. */
  category?: string;
  /* §Manual tags — user can add free-form tags (e.g. "urgent", "vip",
     "refund-request") for additional filtering. */
  tags?: string[];
}

interface ServerReading {
  ts: string;
  status: 'Online' | 'Degraded' | 'Offline';
}

/* §Live Transaction interface — ported from wf-live-monitor.tsx.
   Used by the new Live tab (Change 6). */
interface LiveTransaction {
  id: string;
  sessionId: string;
  donor: string;
  isAlumni: boolean;
  stage: 'browsing' | 'amount_selected' | 'details_entered' | 'payment_pending' | 'payment_processing' | 'completed' | 'failed' | 'abandoned';
  amount?: number;
  category?: string;
  campaign?: string;
  startedAt: string;
  lastActivity: string;
  secondsIdle: number;
  serverStatus: 'Online' | 'Degraded' | 'Maintenance' | 'Offline';
  needsNudge: boolean;
  chatbotOffered: boolean;
  chatbotAccepted: boolean;
  delegatedTo?: string;
  assisted: boolean;
  donationAcquired: boolean;
  receiptIssued: boolean;
}

/* ============================================================ */
/* CONSTANTS                                                     */
/* ============================================================ */

/* §apiServices — copied from wf-admin-dashboard.tsx so the full OneUptime
   monitoring UI matches the admin dashboard exactly (Change 1). */
const apiServices = [
  { name: 'Marketing Website', status: 'Operational', uptime: '99.98%', latency: '142ms', sparkline: [98, 99, 100, 99, 98, 100, 99, 100, 100, 99] },
  { name: 'Admin Dashboard', status: 'Operational', uptime: '99.99%', latency: '96ms', sparkline: [100, 100, 99, 100, 100, 99, 100, 100, 100, 100] },
  { name: 'Donation API', status: 'Operational', uptime: '99.95%', latency: '188ms', sparkline: [99, 98, 99, 100, 97, 98, 99, 100, 99, 100] },
  { name: 'Payment Gateway', status: 'Degraded', uptime: '99.90%', latency: '5,204ms', sparkline: [98, 99, 100, 99, 95, 88, 72, 60, 45, 20] },
  { name: 'Database (PostgreSQL)', status: 'Operational', uptime: '100%', latency: '12ms', sparkline: [100, 100, 100, 100, 100, 100, 100, 100, 100, 100] },
  { name: 'CDN / Static Assets', status: 'Operational', uptime: '99.99%', latency: '23ms', sparkline: [100, 99, 100, 100, 100, 99, 100, 100, 100, 100] },
];

const SAMPLE_LIVE_TXNS: LiveTransaction[] = [
  { id:'live-001', sessionId:'SES-2026-001', donor:'Guest (anonymous)', isAlumni:false, stage:'amount_selected', amount:5000, category:'Scholarships', campaign:'Digital Futures Scholarship', startedAt:'09:42:15', lastActivity:'12 seconds ago', secondsIdle:12, serverStatus:'Online', needsNudge:false, chatbotOffered:false, chatbotAccepted:false, assisted:false, donationAcquired:false, receiptIssued:false },
  { id:'live-002', sessionId:'SES-2026-002', donor:'Alumni: Aishah Karim', isAlumni:true, stage:'details_entered', amount:2000, category:'Library', campaign:'Library Digital Transformation', startedAt:'09:38:42', lastActivity:'45 seconds ago', secondsIdle:45, serverStatus:'Online', needsNudge:false, chatbotOffered:false, chatbotAccepted:false, assisted:false, donationAcquired:false, receiptIssued:false },
  { id:'live-003', sessionId:'SES-2026-003', donor:'Guest (anonymous)', isAlumni:false, stage:'payment_pending', amount:1500, category:'Student Affairs', campaign:'Cultural Diversity Festival Fund', startedAt:'09:31:08', lastActivity:'2 minutes ago', secondsIdle:120, serverStatus:'Degraded', needsNudge:true, chatbotOffered:false, chatbotAccepted:false, assisted:false, donationAcquired:false, receiptIssued:false },
  { id:'live-004', sessionId:'SES-2026-004', donor:'Alumni: Yusuf Ahmad', isAlumni:true, stage:'payment_processing', amount:50000, category:'Endowed Chairs', campaign:'Endowed Chair in AI & Data Science', startedAt:'09:25:33', lastActivity:'8 seconds ago', secondsIdle:8, serverStatus:'Online', needsNudge:false, chatbotOffered:false, chatbotAccepted:false, assisted:false, donationAcquired:false, receiptIssued:false },
  { id:'live-005', sessionId:'SES-2026-005', donor:'Guest (anonymous)', isAlumni:false, stage:'browsing', startedAt:'09:15:00', lastActivity:'5 minutes ago', secondsIdle:300, serverStatus:'Online', needsNudge:true, chatbotOffered:true, chatbotAccepted:false, assisted:false, donationAcquired:false, receiptIssued:false },
  { id:'live-006', sessionId:'SES-2026-006', donor:'Alumni: Lim Wei Ming', isAlumni:true, stage:'abandoned', amount:1000, category:'Student Affairs', campaign:'Student Wellness & Counselling Fund', startedAt:'09:05:22', lastActivity:'12 minutes ago', secondsIdle:720, serverStatus:'Online', needsNudge:true, chatbotOffered:true, chatbotAccepted:true, assisted:true, donationAcquired:false, receiptIssued:false, delegatedTo:'Sara Ahmad' },
  { id:'live-007', sessionId:'SES-2026-007', donor:'Guest (anonymous)', isAlumni:false, stage:'completed', amount:25000, category:'Research', campaign:'Carbon Capture Research Initiative', startedAt:'08:58:11', lastActivity:'completed 4 minutes ago', secondsIdle:240, serverStatus:'Online', needsNudge:false, chatbotOffered:false, chatbotAccepted:false, assisted:false, donationAcquired:true, receiptIssued:true },
  { id:'live-008', sessionId:'SES-2026-008', donor:'Guest (anonymous)', isAlumni:false, stage:'failed', amount:3000, category:'Grants', campaign:'Women in STEM Travel Grant', startedAt:'08:52:45', lastActivity:'failed 6 minutes ago', secondsIdle:360, serverStatus:'Degraded', needsNudge:true, chatbotOffered:true, chatbotAccepted:false, assisted:false, donationAcquired:false, receiptIssued:false },
];

const STAFF_MEMBERS = [
  { id: 'admin-001', name: 'Sara Ahmad',     role: 'Fundraising Officer',   email: 'sara.ahmad@utp.edu.my' },
  { id: 'admin-002', name: 'Lim Wei Jie',    role: 'Finance Officer',       email: 'wei.jie@utp.edu.my' },
  { id: 'admin-003', name: 'Nurul Aina',     role: 'Donor Relations',       email: 'nurul.aina@utp.edu.my' },
  { id: 'admin-004', name: 'Hassan Rahman',  role: 'Compliance Officer',    email: 'hassan.rahman@utp.edu.my' },
  { id: 'admin-005', name: 'Ahmad Wardi',     role: 'Senior Fundraising',    email: 'ahmad.wardi@utp.edu.my' },
];

const DEFAULT_LEDGER_CATEGORIES = ['Scholarships','Academic Programs','Endowed Chairs','Research','Student Affairs','Grants','Library','Capital Projects','Zakat'];
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const AVAILABLE_YEARS = ['2026','2025','2024','2023'];
const PAGE_SIZE = 14; // §CIMB Transaction History List (1.0.3) — max 14
                       // records per page. The current ledger view aligns
                       // with this bank-side pagination so reconcile pulls
                       // and the donor-facing ledger use the same window.

const SOP_TYPE_LABELS: Record<SOPType, string> = {
  'YUTP-01': 'YUTP-01 — No Tax Receipt',
  'YUTP-02': 'YUTP-02 — With Tax Receipt',
  'YUTP-03': 'YUTP-03 — Payment Exception',
  'TAZU-01': 'TAZU-01 — Zakat, No Tax Receipt',
  'TAZU-02': 'TAZU-02 — Zakat, With Tax Receipt',
  'TAZU-03': 'TAZU-03 — Zakat, Payment Exception',
};

const MAIL_STATUS_STYLES: Record<MailStatus, string> = {
  'New': 'bg-blue-100 text-blue-700 border-blue-300',
  'In Progress': 'bg-amber-100 text-amber-700 border-amber-300',
  'Linked': 'bg-emerald-100 text-emerald-700 border-emerald-300',
  'Resolved': 'bg-gray-200 text-gray-700 border-gray-300',
};

const ICON_LEGEND: { label: string; desc: string }[] = [
  { label: 'Lock icon', desc: 'Record locked — pushed to Record Management' },
  { label: 'Unlock icon', desc: 'Decryption released by admin' },
  { label: 'Clock icon', desc: 'Tax exemption requested — receipt pending issuance' },
  { label: 'Checkmark icon', desc: 'Tax exemption receipt issued' },
  { label: 'Circle icon', desc: 'No tax exemption requested' },
  { label: 'Recurring icon', desc: 'Recurring donor' },
  { label: 'Shield/Lock icon', desc: 'PII field — personally identifiable information' },
];

const ONEUPTIME_STATUS = {
  overall: 'Operational',
  uptime30d: '99.982%',
  lastIncident: '12 Sep 2026 · 14 min partial degradation (Payment Processor)',
  services: [
    { name: 'Donation Gateway', status: 'Online' as const, uptime: '99.99%' },
    { name: 'Payment Processor (FPX/Card)', status: 'Online' as const, uptime: '99.97%' },
    { name: 'UTPCARES360 Finance', status: 'Online' as const, uptime: '100.00%' },
    { name: 'DigIT Audit Mirror', status: 'Online' as const, uptime: '99.95%' },
  ],
};

/* ============================================================ */
/* HELPERS                                                       */
/* ============================================================ */

function txnId(date: string, time: string, type: 'TXN' | 'ZKT', code: string, seq: number): string {
  const d = new Date(date);
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${time}HRS-${type}-${code}-${String(seq).padStart(5,'0')}`;
}

function maskName(name: string): string { return name.split(' ').map(w=>w.length<=2?w[0]+'*':w[0]+'*'.repeat(w.length-2)+w[w.length-1]).join(' '); }
function maskEmail(email: string): string { const [l,d]=email.split('@'); if(!d) return email; const ml=(s:string)=>s.split('.').map(p=>p.length<=2?p[0]+'*':p[0]+'*'.repeat(p.length-2)+p[p.length-1]).join('.'); return `${ml(l)}@${ml(d)}`; }
function maskPhone(p: string): string { return p.replace(/\d(?=\d{2})/g,'*'); }
function maskIC(ic: string): string { return ic.replace(/[A-Z0-9](?=[A-Z0-9]{2})/g,'*'); }

const DONOR_TYPE_LABELS: Record<string,string> = { ALM:'Alumni',IDV:'Individual',LOC:'Local Company',STA:'State',FCY:'Foreign Company',GOV:'Government body' };

/* §SOP type detection — classifies a transaction into one of 6 SOPs
   based on whether it's a zakat txn (TAZU vs YUTP), whether the donor
   requested a tax receipt, and whether it's a payment exception. */
function getSOPType(d: Donation): SOPType {
  const isZakat = d.txnType === 'ZKT' || !!d.isZakat;
  const hasTaxReceipt = !!d.taxExemptionRequested;
  // §Per spec: "for Tazu all entry is required tax receipt." — ALL TAZU
  //   (Zakat) transactions are type-02 (with tax receipt). There's no
  //   TAZU-01 (no-receipt) path — Zakat always requires a receipt.
  //   type-03 (exception) is removed — failed/pending txns are filtered
  //   at the gateway level and never reach the ledger.
  if (isZakat) {
    return 'TAZU-02';
  }
  // §YUTP — type-01 (no receipt) or type-02 (with receipt) based on
  //   the taxExemptionRequested flag.
  if (hasTaxReceipt) return 'YUTP-02';
  return 'YUTP-01';
}

/* §Build the SOP steps for a given SOP type.
   Per the lean-bank-reconciliation spec:
   - YUTP-01 / TAZU-01 (no tax receipt): VERIFY → RECORD (2 steps)
   - YUTP-02 / TAZU-02 (with tax receipt): VERIFY → ISSUE RECEIPT
     (inform donor) → RECORD (3 steps). The previous 4-step flow
     (Verify → Revert to Finance → Authorise send receipt → Record)
     is merged into a single "Issue Receipt" step — Finance uploads
     the receipt + emails the donor in one go; for TAZU the donor
     self-uploads at contribution time + Nurshamsinar Roslan emails
     it. Failed/pending txns are NOT recorded (filtered at the
     gateway level) — so type-03 (exception) no longer exists as a
     formal SOP. Refund/resolve is now an ad-hoc action via the
     per-row gear icon (Hold for Review / Process for Return) +
     Add Note button at the bottom of the expanded row. */
function makeSOPSteps(type: SOPType): SOPStep[] {
  const isZakat = type.startsWith('TAZU');
  const bankName = isZakat ? 'Bank Islam' : 'CIMB';
  const verifyStep: SOPStep = {
    id: 'verify',
    title: 'Verify',
    shortTitle: 'Verify',
    description: `Auto-verify against ${bankName} bank deposit (partnerReferenceNo + amount + status=SUCCESS).`,
    completed: false,
    status: 'Not started',
    notes: '',
  };
  const recordStep: SOPStep = {
    id: 'record',
    title: 'Record',
    shortTitle: 'Record',
    description: type.endsWith('02')
      ? 'Receipt emailed to donor. System records receipt number, finalises transaction in the Ledger of Record.'
      : 'System records the transaction as a completed donation, posts to ledger.',
    completed: false,
    status: 'Pending',
    notes: '',
  };
  if (type.endsWith('01')) {
    return [verifyStep, recordStep];
  }
  // type-02: 3 steps — Verify → Issue Receipt (inform donor) → Record.
  // The old 4-step flow (Verify → Revert to Finance → Authorise send →
  // Record) is merged into a single "Issue Receipt" step.
  return [verifyStep, {
    id: 'authorise',
    title: 'Issue Receipt',
    shortTitle: 'Issue',
    description: isZakat
      ? 'Donor self-uploads the Zakat receipt (drag-drop on contribution page). Nurshamsinar Roslan (TAZU Executive) confirms + emails the receipt to the donor. With Delegate OFF, any TAZU Executive can do this + lock as record.'
      : 'Email the verified transaction to Finance — Finance drag-drop uploads the tax exemption receipt + emails it to the donor (payment details inline, no re-verify). With Delegate OFF, any YUTP Executive can do this + lock as record.',
    completed: false,
    status: 'Not started',
    notes: '',
  }, recordStep];
}

/* §Determine which sub-tab a transaction currently belongs in, based on
   its SOP state. A transaction can be in VERIFY (still verifying),
   then AUTHORISE (for tax receipts) or RESOLVE (for exceptions),
   then it leaves all tabs once RECORD completes. */
function getTabForSOPState(sop: SOPState): SubTabId | null {
  const verify = sop.steps.find(s => s.id === 'verify');
  const authorise = sop.steps.find(s => s.id === 'authorise');
  const resolve = sop.steps.find(s => s.id === 'resolve');
  const record = sop.steps.find(s => s.id === 'record');
  if (record?.completed) return null;
  if (!verify?.completed) return 'verify';
  if (resolve && !resolve.completed) return 'resolve';
  if (authorise && !authorise.completed) return 'authorise';
  if (!record?.completed) return 'verify'; // fall-back: still needs recording
  return null;
}

function getCurrentStepId(sop: SOPState): SOPStepId | null {
  const next = sop.steps.find(s => !s.completed);
  return next ? next.id : null;
}

function sopProgressPct(sop: SOPState): number {
  const done = sop.steps.filter(s => s.completed).length;
  return Math.round((done / sop.steps.length) * 100);
}

/* §Make synthetic OneUptime server readings — 15 minutes before + 15 minutes
   after a transaction's timestamp. Used by the inline ServerStatusView
   that appears in the expanded row when GW Pass/Fail is clicked. */
function makeServerReadings(d: Donation): ServerReading[] {
  const base = new Date(`${d.date}T${d.time.slice(0,2)}:${d.time.slice(2,4)}:00`);
  const readings: ServerReading[] = [];
  // 30 readings: -15 min to +15 min, 1-minute resolution
  for (let i = -15; i <= 15; i++) {
    const ts = new Date(base.getTime() + i * 60 * 1000);
    let status: ServerReading['status'] = 'Online';
    // Use server status + gateway to seed nearby states
    if (d.serverStatus === 'Offline' && Math.abs(i) <= 4) status = 'Offline';
    else if (d.serverStatus === 'Degraded' && Math.abs(i) <= 6) status = 'Degraded';
    else if (d.serverStatus === 'Maintenance' && i >= -10 && i <= -2) status = 'Degraded';
    else if (d.gatewayStatus === 'Fail' && Math.abs(i) <= 3) status = 'Degraded';
    readings.push({
      ts: ts.toLocaleString('en-MY', { hour: '2-digit', minute: '2-digit', hour12: false }),
      status,
    });
  }
  return readings;
}

function serverWasDegraded(readings: ServerReading[]): boolean {
  return readings.some(r => r.status !== 'Online');
}

/* ============================================================ */
/* SEED DATA                                                     */
/* ============================================================ */

const DONATIONS_SEED: Donation[] = [
  { id: txnId('2026-01-12','0930','TXN','ALM',1),  donor:'Ahmad bin Ismail',    email:'ahmad.ismail@example.com',  phone:'+6012-345-6789', icNumber:'800512-14-5678', address:'12 Jalan Utama, 50000 KL', amount:50000, category:'Endowed Chairs',   campaign:'Endowed Chair in AI & Data Science',         date:'2026-01-12', time:'0930', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'FPX',          tier:'P10', receipt:'RCP-2026-00001', serverStatus:'Online',     isRecurring:true,  taxExemptionRequested:true  },
  { id: txnId('2026-01-25','1415','TXN','IDV',2),  donor:'Siti binti Rahman',   email:'siti.rahman@example.com',   phone:'+6013-456-7890', icNumber:'910223-08-1234', address:'45 Lorong Bunga, 31650 Ipoh',          amount:5000,  category:'Scholarships',     campaign:'Digital Futures Scholarship',                 date:'2026-01-25', time:'1415', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Card',         tier:'P70', receipt:'RCP-2026-00002', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true  },
  { id: txnId('2026-02-03','1100','TXN','ALM',3),  donor:'Lim Wei Ming',         email:'weiming.lim@example.com',   phone:'+6016-789-0123', icNumber:'850610-10-3456', address:'78 Taman Megah, 47301 PJ',             amount:1000,  category:'Student Affairs',   campaign:'Student Wellness & Counselling Fund',         date:'2026-02-03', time:'1100', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'TnG',          tier:'P80', receipt:'RCP-2026-00003', serverStatus:'Online',     isRecurring:true,  taxExemptionRequested:false },
  { id: txnId('2026-02-14','1600','TXN','FCY',4),  donor:'Priya Menon',          email:'priya.menon@example.com',   phone:'+6018-234-5678', icNumber:'PASSPORT-IND-5678', address:'Mumbai, India',                          amount:25000, category:'Research',          campaign:'Carbon Capture Research Initiative',         date:'2026-02-14', time:'1600', txnType:'TXN', donorTypeCode:'FCY', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'FPX',          tier:'P20', receipt:'RCP-2026-00004', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true  },
  { id: txnId('2026-02-20','1030','TXN','IDV',5),  donor:'Tan Boon Kiat',        email:'boon.kiat@example.com',     phone:'+6019-567-8901', icNumber:'770315-08-6789', address:'23 Jalan Sultan, 50000 KL',            amount:10000, category:'Grants',            campaign:'Faculty Research Grant Pool',                 date:'2026-02-20', time:'1030', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Card',         tier:'P50', receipt:'RCP-2026-00005', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:false },
  { id: txnId('2026-03-05','1500','TXN','LOC',6),  donor:'Hassan bin Othman',    email:'hassan.othman@example.com',  phone:'+603-7788-9900', icNumber:'COMPANY-202006789', address:'Menara UTP, 50050 KL',                 amount:100000,category:'Capital Projects',  campaign:'New Research Laboratory Building',            date:'2026-03-05', time:'1500', txnType:'TXN', donorTypeCode:'LOC', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Bank Transfer',tier:'P10', receipt:'RCP-2026-00006', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true  },
  { id: txnId('2026-03-15','1330','TXN','ALM',7),  donor:'Aishah binti Karim',   email:'aishah.karim@example.com',   phone:'+6012-111-2222', icNumber:'880420-12-4567', address:'34 Bukit Antarabangsa, 68000 Ampang', amount:2000,  category:'Library',           campaign:'Library Digital Transformation',              date:'2026-03-15', time:'1330', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'FPX',          tier:'P70', receipt:'RCP-2026-00007', serverStatus:'Online',     isRecurring:true,  taxExemptionRequested:false },
  { id: txnId('2026-03-22','0900','TXN','IDV',8),  donor:'Mohd Azrin',           email:'azrin@example.com',         phone:'+6013-222-3333', icNumber:'840715-08-8901', address:'56 Jalan Tunku, 31650 Ipoh',           amount:5000,  category:'Academic Programs', campaign:'Petroleum Engineering Excellence Fund',       date:'2026-03-22', time:'0900', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Card',         tier:'P60', receipt:'RCP-2026-00008', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:false },
  { id: txnId('2026-04-01','1400','TXN','STA',9),  donor:'Nurul Huda',           email:'nurul.huda@example.com',     phone:'+604-555-6666', icNumber:'GOV-SEL-001', address:'Wisma Negeri, 40000 Shah Alam',          amount:20000, category:'Scholarships',     campaign:'Merit Scholarship for Underprivileged',       date:'2026-04-01', time:'1400', txnType:'TXN', donorTypeCode:'STA', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'FPX',          tier:'P30', receipt:'RCP-2026-00009', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true  },
  { id: txnId('2026-04-08','1230','TXN','ALM',10), donor:'Yusuf bin Ahmad',      email:'yusuf.ahmad@example.com',    phone:'+6011-333-4444', icNumber:'900510-14-5678', address:'UTP Alumni House, 32610 Seri Iskandar',amount:500,   category:'Student Affairs',   campaign:'Student Wellness & Counselling Fund',         date:'2026-04-08', time:'1230', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'TnG',          tier:'P90', receipt:'RCP-2026-00010', serverStatus:'Online',     isRecurring:true,  taxExemptionRequested:false },
  { id: txnId('2026-05-02','1545','TXN','IDV',11), donor:'Chee Wah',             email:'chee.wah@example.com',       phone:'+6016-444-5555', icNumber:'870820-08-1234', address:'89 Jalan Ipoh, 51200 KL',              amount:1500,  category:'Student Affairs',   campaign:'Cultural Diversity Festival Fund',            date:'2026-05-02', time:'1545', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Setel',        tier:'P80', receipt:'RCP-2026-00011', serverStatus:'Degraded',   isRecurring:false, taxExemptionRequested:false },
  { id: txnId('2026-05-15','1100','TXN','LOC',12), donor:'Looi Jing Yang',       email:'jing.yang@example.com',       phone:'+603-888-9999', icNumber:'COMPANY-202103456', address:'1 Powerhouse, 50000 KL',               amount:50000, category:'Endowed Chairs',    campaign:'Endowed Chair in AI & Data Science',           date:'2026-05-15', time:'1100', txnType:'TXN', donorTypeCode:'LOC', gatewayStatus:'Pass', financeStatus:'Pending Finance',method:'Bank Transfer',tier:'P10', receipt:'RCP-2026-00012', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:false },
  { id: txnId('2026-06-10','1000','TXN','IDV',13), donor:'Siti Aminah',          email:'siti.aminah@example.com',    phone:'+6012-555-6666', icNumber:'920315-12-4567', address:'UTP Campus, 32610 Seri Iskandar',     amount:2500,  category:'Library',           campaign:'Library Digital Transformation',              date:'2026-06-10', time:'1000', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'FPX',          tier:'P70', receipt:'RCP-2026-00013', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true  },
  { id: txnId('2026-06-22','1400','TXN','LOC',14), donor:'Rajesh Kumar',         email:'rajesh.kumar@example.com',    phone:'+603-777-8888', icNumber:'COMPANY-201907891', address:'Tech Park, 50000 KL',                  amount:15000, category:'Research',          campaign:'Hydrogen Pilot Plant Fund',                   date:'2026-06-22', time:'1400', txnType:'TXN', donorTypeCode:'LOC', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Card',         tier:'P40', receipt:'RCP-2026-00014', serverStatus:'Online',     isRecurring:true,  taxExemptionRequested:false },
  { id: txnId('2026-07-05','1600','TXN','ALM',15), donor:'Azlan bin Hashim',     email:'azlan.hashim@example.com',   phone:'+6018-666-7777', icNumber:'850810-14-3456', address:'12 Vista, 47301 PJ',                    amount:1000,  category:'Student Affairs',   campaign:'STEM Outreach for Schools',                   date:'2026-07-05', time:'1600', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'TnG',          tier:'P80', receipt:'RCP-2026-00015', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:false },
  { id: txnId('2026-01-20','0830','ZKT','IDV',16), donor:'Ismail bin Ali',       email:'ismail.ali@example.com',     phone:'+6013-777-8888', icNumber:'800120-14-5678', address:'45 Jalan Masjid, 32610 Seri Iskandar',amount:2500,  category:'Student Affairs',   campaign:'Zakat — Student Welfare',                      date:'2026-01-20', time:'0830', txnType:'ZKT', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'FPX',          tier:'P70', receipt:'RCP-2026-Z001', serverStatus:'Online',     isRecurring:true,  isZakat:true, taxExemptionRequested:false },
  { id: txnId('2026-02-15','1300','ZKT','ALM',17), donor:'Fatimah binti Yusof',  email:'fatimah.yusof@example.com',  phone:'+6016-888-9999', icNumber:'880625-12-4567', address:'UTP Alumni House, 32610 Seri Iskandar',amount:5000,  category:'Scholarships',     campaign:'Zakat — Scholarship Aid',                     date:'2026-02-15', time:'1300', txnType:'ZKT', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Card',         tier:'P60', receipt:'RCP-2026-Z002', serverStatus:'Online',     isRecurring:false, isZakat:true, taxExemptionRequested:false },
  { id: txnId('2026-03-18','1045','ZKT','IDV',18), donor:'Mohamed Rafi',         email:'m.rafi@example.com',         phone:'+6019-999-0000', icNumber:'900315-08-1234', address:'78 Jalan Pasar, 31650 Ipoh',           amount:1250,  category:'Student Affairs',   campaign:'Zakat — Asnaf Assistance',                     date:'2026-03-18', time:'1045', txnType:'ZKT', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'TnG',          tier:'P80', receipt:'RCP-2026-Z003', serverStatus:'Online',     isRecurring:true,  isZakat:true, taxExemptionRequested:false },
  { id: txnId('2026-07-15','1430','TXN','IDV',19), donor:'Kar Weng Hong',        email:'wenghong@example.com',       phone:'+6012-000-1111', icNumber:'900720-08-5678', address:'34 Jalan Kuchai, 58200 KL',             amount:3000,  category:'Grants',            campaign:'Women in STEM Travel Grant',                  date:'2026-07-15', time:'1430', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Fail', financeStatus:'Failed',         method:'Card',         tier:'P70', receipt:'—',              serverStatus:'Degraded',   isRecurring:false, failReason:'Gateway timeout — card declined' },
  { id: txnId('2026-08-01','1130','TXN','LOC',20), donor:'Lim Chee Siong',       email:'chee.siong@example.com',     phone:'+603-111-2222', icNumber:'COMPANY-202205678', address:'Industrial Park, 50000 KL',            amount:7500,  category:'Academic Programs', campaign:'Industry Adjunct Lecturer Fund',              date:'2026-08-01', time:'1130', txnType:'TXN', donorTypeCode:'LOC', gatewayStatus:'Pending', financeStatus:'Pending Finance',method:'FPX',          tier:'P50', receipt:'—',              serverStatus:'Maintenance', isRecurring:false, failReason:'Standing instruction — bank maintenance window' },
  { id: txnId('2026-08-05','0900','TXN','IDV',21), donor:'Wong Kit Loong',       email:'kitloong@example.com',       phone:'+6016-222-3333', icNumber:'880901-08-4567', address:'67 Jalan Ampang, 50450 KL',             amount:2000,  category:'Library',           campaign:'Library Digital Transformation',              date:'2026-08-05', time:'0900', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Fail', financeStatus:'Failed',         method:'FPX',          tier:'P70', receipt:'—',              serverStatus:'Offline',    isRecurring:false, failReason:'Payment gateway offline — server unreachable' },
  { id: txnId('2025-12-15','1400','TXN','ALM',22), donor:'Aishah binti Karim',   email:'aishah.karim@example.com',   phone:'+6012-111-2222', icNumber:'880420-12-4567', address:'34 Bukit Antarabangsa, 68000 Ampang', amount:5000,  category:'Scholarships',     campaign:'2025 Year-End Scholarship Drive',             date:'2025-12-15', time:'1400', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'FPX',          tier:'P60', receipt:'RCP-2025-00001', serverStatus:'Online',     isRecurring:true,  taxExemptionRequested:true  },
  { id: txnId('2025-11-05','1100','TXN','IDV',23), donor:'Tan Boon Kiat',        email:'boon.kiat@example.com',       phone:'+6019-567-8901', icNumber:'770315-08-6789', address:'23 Jalan Sultan, 50000 KL',            amount:3000,  category:'Research',          campaign:'2025 Renewable Energy Symposium',              date:'2025-11-05', time:'1100', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Card',         tier:'P70', receipt:'RCP-2025-00002', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:false },
  { id: txnId('2025-10-10','0930','TXN','ALM',24), donor:'Lim Wei Ming',         email:'weiming.lim@example.com',     phone:'+6016-789-0123', icNumber:'850610-10-3456', address:'78 Taman Megah, 47301 PJ',             amount:1000,  category:'Student Affairs',   campaign:'2025 Cultural Diversity Festival',            date:'2025-10-10', time:'0930', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'TnG',          tier:'P80', receipt:'RCP-2025-00003', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:false },
  { id: txnId('2025-09-20','1500','TXN','IDV',25), donor:'Siti Aminah',          email:'siti.aminah@example.com',    phone:'+6012-555-6666', icNumber:'920315-12-4567', address:'UTP Campus, 32610 Seri Iskandar',     amount:2000,  category:'Library',           campaign:'2025 Library Modernisation Drive',            date:'2025-09-20', time:'1500', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'FPX',          tier:'P70', receipt:'RCP-2025-00004', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true  },
  { id: txnId('2025-12-10','1300','TXN','ALM',26), donor:'Chee Wah',             email:'chee.wah@example.com',       phone:'+6016-444-5555', icNumber:'870820-08-1234', address:'89 Jalan Ipoh, 51200 KL',              amount:500,   category:'Student Affairs',   campaign:'2024 Alumni Homecoming Gala Fund',            date:'2025-12-10', time:'1300', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Setel',        tier:'P90', receipt:'RCP-2025-00005', serverStatus:'Online',     isRecurring:true,  taxExemptionRequested:false },
  { id: txnId('2025-08-22','1000','TXN','IDV',27), donor:'Hamidah binti Noor',   email:'hamidah.noor@example.com',   phone:'+6018-555-4444', icNumber:'870505-12-3456', address:'12 Jalan Damai, 55000 KL',             amount:8000,  category:'Academic Programs', campaign:'2024 Petroleum Engineering Field Trip',       date:'2025-08-22', time:'1000', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Refunded',       method:'Card',         tier:'P50', receipt:'RCP-2025-00006 (VOID)', serverStatus:'Degraded', isRecurring:false, taxExemptionRequested:false },
  { id: txnId('2024-12-05','1100','TXN','ALM',28), donor:'Yusuf bin Ahmad',      email:'yusuf.ahmad@example.com',    phone:'+6011-333-4444', icNumber:'900510-14-5678', address:'UTP Alumni House, 32610 Seri Iskandar',amount:2500,  category:'Scholarships',     campaign:'2024 Founders Day Scholarship',               date:'2024-12-05', time:'1100', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'FPX',          tier:'P70', receipt:'RCP-2024-00001', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true  },
  { id: txnId('2024-12-15','1400','TXN','ALM',29), donor:'Lim Wei Ming',         email:'weiming.lim@example.com',     phone:'+6016-789-0123', icNumber:'850610-10-3456', address:'78 Taman Megah, 47301 PJ',             amount:1500,  category:'Student Affairs',   campaign:'2024 Alumni Homecoming Gala Fund',            date:'2024-12-15', time:'1400', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'TnG',          tier:'P80', receipt:'RCP-2024-00002', serverStatus:'Online',     isRecurring:true,  taxExemptionRequested:false },
  { id: txnId('2024-11-15','0930','TXN','STA',30), donor:'Mohd Azrin',           email:'azrin@example.com',           phone:'+604-333-4444', icNumber:'GOV-PER-002', address:'Wisma Negeri, 30000 Ipoh',               amount:4000,  category:'Academic Programs', campaign:'2024 Petroleum Engineering Field Trip',       date:'2024-11-15', time:'0930', txnType:'TXN', donorTypeCode:'STA', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Card',         tier:'P60', receipt:'RCP-2024-00003', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true  },
  { id: txnId('2024-10-01','1500','TXN','IDV',31), donor:'Tan Boon Kiat',        email:'boon.kiat@example.com',       phone:'+6019-567-8901', icNumber:'770315-08-6789', address:'23 Jalan Sultan, 50000 KL',            amount:2000,  category:'Grants',            campaign:'2024 Women in STEM Conference Sponsorship',   date:'2024-10-01', time:'1500', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'FPX',          tier:'P70', receipt:'RCP-2024-00004', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:false },
  { id: txnId('2023-12-15','1000','TXN','LOC',32), donor:'Rajesh Kumar',         email:'rajesh.kumar@example.com',    phone:'+603-777-8888', icNumber:'COMPANY-201907891', address:'Tech Park, 50000 KL',                  amount:10000, category:'Research',          campaign:'2023 Carbon Capture Pilot Phase 1',          date:'2023-12-15', time:'1000', txnType:'TXN', donorTypeCode:'LOC', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Bank Transfer',tier:'P40', receipt:'RCP-2023-00001', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true  },
  { id: txnId('2023-06-25','1400','TXN','GOV',33), donor:'Ahmad Faisal',         email:'ahmad.faisal@example.com',    phone:'+603-222-3333', icNumber:'GOV-FED-005', address:'Block E, Putrajaya',                       amount:50000, category:'Endowed Chairs',    campaign:'2023 Endowed Chair in Data Engineering',      date:'2023-06-25', time:'1400', txnType:'TXN', donorTypeCode:'GOV', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Bank Transfer',tier:'P10', receipt:'RCP-2023-00002', serverStatus:'Online',     isRecurring:true,  taxExemptionRequested:true  },
  { id: txnId('2023-05-15','0900','TXN','ALM',34), donor:'Lim Wei Ming',         email:'weiming.lim@example.com',     phone:'+6016-789-0123', icNumber:'850610-10-3456', address:'78 Taman Megah, 47301 PJ',             amount:500,   category:'Student Affairs',   campaign:'2023 Wellness Peer Support Pilot',            date:'2023-05-15', time:'0900', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'TnG',          tier:'P90', receipt:'RCP-2023-00003', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:false },
  { id: txnId('2023-07-20','1300','TXN','STA',35), donor:'Mohd Azrin',           email:'azrin@example.com',           phone:'+604-333-4444', icNumber:'GOV-PER-002', address:'Wisma Negeri, 30000 Ipoh',               amount:3000,  category:'Academic Programs', campaign:'2023 Industry-Linked Curriculum Refresh',      date:'2023-07-20', time:'1300', txnType:'TXN', donorTypeCode:'STA', gatewayStatus:'Pass', financeStatus:'Confirmed',     method:'Card',         tier:'P70', receipt:'RCP-2023-00004', serverStatus:'Online',     isRecurring:false, taxExemptionRequested:false },
];

interface LedgerCampaign {
  id: string; name: string; raised: number; goal: number; donors: number; nps: string;
  status: 'Active' | 'Completed'; estDaysToGoal: string; endDate: string;
  acquisition: { newDonors: number; returningDonors: number; churnRate: string; };
  retention: { rate: string; trend: 'up' | 'down' | 'flat'; };
  sources: { channel: string; pct: number }[];
}

const LEDGER_CAMPAIGNS: LedgerCampaign[] = [
  { id:'C001', name:'Endowed Chair in AI & Data Science', raised:2300000, goal:2500000, donors:142, nps:'A+', status:'Active', estDaysToGoal:'42', endDate:'31 Dec 2026', acquisition:{newDonors:58,returningDonors:84,churnRate:'4.2%'}, retention:{rate:'92%',trend:'up'}, sources:[{channel:'Direct',pct:42},{channel:'Alumni portal',pct:31},{channel:'Email',pct:18},{channel:'Social',pct:9}] },
  { id:'C002', name:'Digital Futures Scholarship',        raised:485000,  goal:500000,  donors:312, nps:'A',  status:'Active', estDaysToGoal:'18', endDate:'15 Nov 2026', acquisition:{newDonors:198,returningDonors:114,churnRate:'6.8%'}, retention:{rate:'85%',trend:'flat'}, sources:[{channel:'Social',pct:48},{channel:'Email',pct:24},{channel:'Direct',pct:18},{channel:'Alumni portal',pct:10}] },
  { id:'C003', name:'Carbon Capture Research Initiative', raised:1250000, goal:2000000, donors:64,  nps:'A',  status:'Active', estDaysToGoal:'120', endDate:'31 Mar 2027', acquisition:{newDonors:32,returningDonors:32,churnRate:'2.1%'}, retention:{rate:'95%',trend:'up'}, sources:[{channel:'Direct',pct:61},{channel:'Email',pct:22},{channel:'Alumni portal',pct:12},{channel:'Social',pct:5}] },
  { id:'C004', name:'Student Wellness & Counselling Fund', raised:78000, goal:120000, donors:540, nps:'B+', status:'Active', estDaysToGoal:'60', endDate:'30 Jun 2026', acquisition:{newDonors:421,returningDonors:119,churnRate:'9.5%'}, retention:{rate:'78%',trend:'down'}, sources:[{channel:'Social',pct:55},{channel:'Email',pct:21},{channel:'Direct',pct:14},{channel:'Alumni portal',pct:10}] },
  { id:'C005', name:'Library Digital Transformation',     raised:340000,  goal:400000,  donors:96,  nps:'A',  status:'Completed', estDaysToGoal:'—', endDate:'30 Sep 2026', acquisition:{newDonors:51,returningDonors:45,churnRate:'3.0%'}, retention:{rate:'89%',trend:'up'}, sources:[{channel:'Direct',pct:38},{channel:'Email',pct:30},{channel:'Alumni portal',pct:21},{channel:'Social',pct:11}] },
];

const LEDGER_KPI_TILES = [
  {
    label: 'Total Raised (YTD)',
    value: 'RM 4.81M',
    sub: '+12.3% vs LY',
    subCls: 'text-emerald-600',
    progress: 78,
    /* §Breakdown — clicking the tile opens a popup showing YUTP vs TAZU
       split, and verified vs unverified. */
    breakdown: [
      { label: 'YUTP (general donations)', value: 'RM 4.20M', sub: '87% of total', tone: 'blue' },
      { label: 'TAZU (zakat)', value: 'RM 0.61M', sub: '13% of total', tone: 'amber' },
      { label: 'Verified', value: 'RM 4.55M', sub: '94.6% of total', tone: 'emerald' },
      { label: 'Unverified (pending finance/DigIT)', value: 'RM 0.26M', sub: '5.4% of total', tone: 'amber' },
    ],
    expandedList: 'Click "View full list" to open the Fundraising Ledger / Task Management tab with all year-to-date transactions.',
    linkTo: 'tasks' as const,
  },
  {
    label: 'Active Campaigns',
    value: '12',
    sub: '4 ending soon',
    subCls: 'text-amber-600',
    breakdown: [
      { label: 'Active campaigns', value: '12', sub: '', tone: 'blue' },
      { label: 'Ending soon (< 30 days)', value: '4', sub: 'GC012, GC014, GC018, GC022', tone: 'amber' },
      { label: 'Completed (YTD)', value: '8', sub: 'past campaigns', tone: 'gray' },
      { label: 'Total donors across active', value: '487', sub: 'unique donors', tone: 'blue' },
    ],
    expandedList: 'Click "View full list" to open Campaign Performance Management (below) with the full campaign table.',
    linkTo: 'campaign' as const,
  },
  {
    label: 'Donors (YTD)',
    value: '1,284',
    sub: '+312 new',
    subCls: 'text-emerald-600',
    breakdown: [
      { label: 'Total donors (YTD)', value: '1,284', sub: '', tone: 'blue' },
      { label: 'New this year', value: '312', sub: '+24% growth', tone: 'emerald' },
      { label: 'Returning', value: '972', sub: '76% retention', tone: 'blue' },
      { label: 'Alumni', value: '412', sub: '32% of base', tone: 'amber' },
      { label: 'Corporate / Govt', value: '156', sub: '12% of base', tone: 'blue' },
    ],
    expandedList: 'Click "View full list" to open the Fundraising Ledger filtered by unique donor.',
    linkTo: 'tasks' as const,
  },
  {
    label: 'Recurring Givers',
    value: '378',
    sub: '29% of base',
    subCls: 'text-blue-600',
    breakdown: [
      { label: 'Recurring givers', value: '378', sub: '', tone: 'blue' },
      { label: 'Monthly', value: '214', sub: '57%', tone: 'emerald' },
      { label: 'Quarterly', value: '98', sub: '26%', tone: 'blue' },
      { label: 'Yearly', value: '66', sub: '17%', tone: 'blue' },
      { label: 'Churn rate (YTD)', value: '3.0%', sub: 'industry avg 5%', tone: 'emerald' },
    ],
    expandedList: 'Click "View full list" to open the Fundraising Ledger filtered by isRecurring=true.',
    linkTo: 'tasks' as const,
  },
  {
    label: 'Avg. Gift Size',
    value: 'RM 3,742',
    sub: '−2.1% vs LY',
    subCls: 'text-red-600',
    breakdown: [
      { label: 'Avg gift size (YTD)', value: 'RM 3,742', sub: '', tone: 'blue' },
      { label: 'Last year (LY)', value: 'RM 3,822', sub: 'baseline', tone: 'gray' },
      { label: 'Median gift', value: 'RM 1,500', sub: 'lower than avg (skewed by large gifts)', tone: 'amber' },
      { label: 'Largest gift (YTD)', value: 'RM 100,000', sub: 'Hassan bin Othman — Capital Projects', tone: 'emerald' },
    ],
    expandedList: 'Click "View full list" to open the Fundraising Ledger sorted by amount (descending).',
    linkTo: 'tasks' as const,
  },
  {
    label: 'Zakat Collected',
    value: 'RM 8,750',
    sub: '3 contributions',
    subCls: 'text-amber-700',
    breakdown: [
      { label: 'Zakat collected (YTD)', value: 'RM 8,750', sub: '', tone: 'amber' },
      { label: 'Number of contributors', value: '3', sub: '', tone: 'amber' },
      { label: 'Largest zakat gift', value: 'RM 5,000', sub: 'Fatimah binti Yusof — Scholarship Aid', tone: 'emerald' },
      { label: 'Average zakat gift', value: 'RM 2,917', sub: '', tone: 'blue' },
    ],
    expandedList: 'Click "View full list" to open the Fundraising Ledger filtered by TAZU (zakat).',
    linkTo: 'tasks' as const,
  },
];

/* §Fundraising Mail seed — 8 mock donor emails for the new
   Fundraising Mail tab. Each can be linked to a transaction. */
const EMAIL_SEED: Email[] = [
  { id:'EM-001', from:'ahmad.ismail@example.com',  fromName:'Ahmad bin Ismail',   to:'giving@utp.edu.my', subject:'Tax receipt request for Endowed Chair donation',     date:'2026-09-14 10:32', body:'Dear UTP Giving team, I made a RM 50,000 donation to the Endowed Chair in AI & Data Science campaign on 12 Jan 2026 via FPX. I have not yet received my tax exemption receipt. Could you please issue it and email it back to me? My IC is 800512-14-5678. Thank you.', status:'New', read:false, attachments:[{name:'ic_photocopy.pdf', size:'84 KB'}], followUp:false, audit:[{ts:'2026-09-14 10:32', by:'system', action:'Received'}] },
  { id:'EM-002', from:'wenghong@example.com',      fromName:'Kar Weng Hong',      to:'giving@utp.edu.my', subject:'Payment not reflected — RM 3,000 via Card',          date:'2026-09-15 14:08', body:'Hi, I tried to donate RM 3,000 to the Women in STEM Travel Grant via credit card on 15 Jul 2026 but my card was declined by the payment gateway. However, my bank statement shows the amount was deducted. Please check what happened.', status:'New', read:false, followUp:true, audit:[{ts:'2026-09-15 14:08', by:'system', action:'Received'}] },
  { id:'EM-003', from:'siti.rahman@example.com',   fromName:'Siti binti Rahman',  to:'giving@utp.edu.my', subject:'Requesting refund — duplicate payment',              date:'2026-09-15 16:45', body:'Dear team, I accidentally made two donations of RM 5,000 each on 25 Jan 2026 to the Digital Futures Scholarship. Please refund one of the payments to my original card. My contact: +6013-456-7890. Thanks.', status:'In Progress', pickedUpBy:'Nurul Aina', read:true, followUp:true, audit:[{ts:'2026-09-15 16:45', by:'system', action:'Received'},{ts:'2026-09-15 17:02', by:'Nurul Aina', action:'Picked up'}] },
  { id:'EM-004', from:'jing.yang@example.com',     fromName:'Looi Jing Yang',     to:'giving@utp.edu.my', subject:'Proof of payment attached — RM 50,000 bank transfer', date:'2026-09-16 09:14', body:'Dear UTP, I made a bank transfer of RM 50,000 to the Endowed Chair on 15 May 2026. The status shows "Pending Finance" in the system. Attached is the bank slip. Could Finance please verify the payment?', status:'New', read:false, attachments:[{name:'bank_slip_may2026.pdf', size:'212 KB'}], followUp:false, audit:[{ts:'2026-09-16 09:14', by:'system', action:'Received'}] },
  { id:'EM-005', from:'ismail.ali@example.com',    fromName:'Ismail bin Ali',     to:'giving@utp.edu.my', subject:'Zakat payment confirmation',                         date:'2026-09-16 11:50', body:'Salam, I would like to confirm that my zakat payment of RM 2,500 to the Zakat — Student Welfare fund was received on 20 Jan 2026. Please send me a confirmation and let me know if any further verification is needed.', status:'New', read:false, followUp:false, audit:[{ts:'2026-09-16 11:50', by:'system', action:'Received'}] },
  { id:'EM-006', from:'aishah.karim@example.com',   fromName:'Aishah binti Karim', to:'giving@utp.edu.my', subject:'Address update for tax receipt',                      date:'2026-09-16 14:20', body:'Hi, I requested a tax exemption receipt for my RM 2,000 donation on 15 Mar 2026. Please update my mailing address to: 45 Bukit Antarabangsa, 68000 Ampang (instead of the previous address on file).', status:'Linked', linkedTxnId: txnId('2026-03-15','1330','TXN','ALM',7), read:true, followUp:false, pickedUpBy:'Sara Ahmad', audit:[{ts:'2026-09-16 14:20', by:'system', action:'Received'},{ts:'2026-09-16 14:35', by:'Sara Ahmad', action:'Picked up'},{ts:'2026-09-16 14:40', by:'Sara Ahmad', action:'Linked to txn'}] },
  { id:'EM-007', from:'priya.menon@example.com',    fromName:'Priya Menon',        to:'giving@utp.edu.my', subject:'Receipt not received — donation made 2 weeks ago',   date:'2026-09-17 08:55', body:'Dear team, I donated RM 25,000 to the Carbon Capture Research Initiative on 14 Feb 2026 and requested a tax exemption receipt. It has been over 6 months and I still have not received it. Please investigate urgently.', status:'In Progress', pickedUpBy:'Sara Ahmad', read:true, followUp:true, audit:[{ts:'2026-09-17 08:55', by:'system', action:'Received'},{ts:'2026-09-17 09:10', by:'Sara Ahmad', action:'Picked up'}], notes:[{id:'n1', author:'Sara Ahmad', ts:'2026-09-17 09:20', text:'Donor is upset. Need to escalate to Manager for receipt re-issue.'}] },
  { id:'EM-008', from:'rajesh.kumar@example.com',   fromName:'Rajesh Kumar',       to:'giving@utp.edu.my', subject:'Corporate sponsorship inquiry',                       date:'2026-09-17 10:30', body:'Hello, my company is interested in sponsoring the Hydrogen Pilot Plant Fund with a contribution of RM 100,000. Could someone from your team reach out to discuss sponsorship benefits and tax receipt options? Thank you.', status:'New', read:false, followUp:true, audit:[{ts:'2026-09-17 10:30', by:'system', action:'Received'}] },
];

/* ============================================================ */
/* INLINE SVG ICON HELPERS — no emojis, all stroke="currentColor" */
/* ============================================================ */

function DonorTypeBadge({ code }: { code: string }) {
  return <Badge variant="outline" className="text-[11px] font-mono" title={DONOR_TYPE_LABELS[code] ?? code}>{code}</Badge>;
}

function RecurringIcon() { return <span className="text-blue-500 inline-flex items-center" title="Recurring donor"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg></span>; }
function PIIIcon() { return <span className="text-amber-500 inline-flex items-center" title="PII field — personally identifiable information"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>; }

function TaxIcon({ requested, issued }: { requested: boolean; issued: boolean }) {
  if (issued) return <span className="text-emerald-600 inline-flex items-center" title="Tax exemption receipt issued"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg></span>;
  if (requested) return <span className="text-amber-500 inline-flex items-center" title="Tax exemption requested — receipt pending issuance"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></span>;
  return <span className="text-muted-foreground/50 inline-flex items-center" title="No tax exemption requested"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/></svg></span>;
}

function CloseIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-4 h-4'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
}
function CheckIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
}
function DotIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-2 h-2'} viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6"/></svg>;
}
function ChevronLeftIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>;
}
function ChevronRightIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>;
}
function ChevronDownIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>;
}
function LockIcon({ className, title }: { className?: string; title?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...(title ? { title } : {})}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
}
function UnlockIcon({ className, title }: { className?: string; title?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...(title ? { title } : {})}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>;
}
function ClipboardIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 2h6a2 2 0 0 1 2 2v2h4v16H3V6h4V4a2 2 0 0 1 2-2z"/><rect x="9" y="2" width="6" height="4" rx="1"/></svg>;
}
function BroadcastIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/><path d="M7.76 16.24a6 6 0 0 1 0-8.48"/><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.48"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>;
}
function BellIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>;
}
function FileTextIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>;
}
function AlertTriangleIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
}
function SendIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
}
function ListIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
}
function ShieldIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
}
function UserIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
}
function MailIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>;
}
function UploadIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
}
function InfoIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>;
}
function HelpIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
}
function PaperclipIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>;
}
function LinkIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>;
}
function ArrowRightIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>;
}
function InboxIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>;
}
function ActivityIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>;
}
function ServerIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>;
}
function GearIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>;
}
function SaveIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>;
}
function PoolIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>;
}
function ClockIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
}
function ReceiptIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/></svg>;
}
function SparklineIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 17 9 11 13 15 21 7"/><polyline points="14 7 21 7 21 14"/></svg>;
}
function FlagIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>;
}
function TableIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="12" y1="3" x2="12" y2="21"/></svg>;
}
function KeyIcon({ className }: { className?: string }) {
  /* §Key icon — used for the Legend button per user request (replaces the
     previous TableIcon). The key symbolises "what unlocks the meaning of
     the other icons in the table". */
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2l-2 2m-7.6 7.6a5 5 0 1 1-7 7 5 5 0 0 1 7-7zm0 0l5-5m0 0l3 3l-3 3"/></svg>;
}
function ChatIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>;
}
function ReplyIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>;
}
function ForwardIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 17 20 12 15 7"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/></svg>;
}
function EyeIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
}
function EyeOffIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;
}
function ColumnsIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>;
}
function SearchIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>;
}
function PlusIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
}
function DownloadIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
}
function CircleIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/></svg>;
}

/* ============================================================ */
/* TASK SIDEBAR — kept from the original layout                  */
/* ============================================================ */
interface TaskItem {
  key: string;
  label: string;
  count: number;
  color: string;
  bgColor: string;
  borderColor: string;
  onClick: () => void;
}

function TaskSidebar({ items, activeFilter }: { items: TaskItem[]; activeFilter: string | null }) {
  return (
    <Card className="border-dashed w-full md:w-48 flex-shrink-0">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs flex items-center gap-1.5"><ListIcon className="w-3.5 h-3.5"/> Task Filters</CardTitle>
      </CardHeader>
      <CardContent className="p-2 pt-0 space-y-1">
        {items.map(item => {
          const isActive = activeFilter === item.key;
          return (
            <button
              key={item.key}
              onClick={item.onClick}
              className={`w-full flex items-center justify-between px-2 py-1.5 rounded border text-[11px] transition-colors ${isActive ? `${item.bgColor} ${item.borderColor} ${item.color} font-medium` : 'border-transparent hover:bg-muted/40 text-foreground'}`}
            >
              <span className="flex-1 text-left">{item.label}</span>
              <Badge variant="secondary" className={`text-[11px] border-0 ${isActive ? item.bgColor : 'bg-muted'}`}>{item.count}</Badge>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
}

/* ============================================================ */
/* SOP STEP TRACKER — 3-dot horizontal progress (CENTRED,       */
/* red→amber→green)                                             */
/* ============================================================ */
function SOPStepTracker({ steps, currentStepId }: { steps: SOPStep[]; currentStepId: SOPStepId | null }) {
  return (
    <div className="w-full overflow-x-auto">
      <div className="flex items-center justify-center min-w-[300px] px-1 py-2">
        {/* Spacer so the dots stay centred even with the audit-trail card beside them */}
        <div className="flex-1" />
        <div className="flex items-center justify-center gap-0">
          {steps.map((step, idx) => {
            const isComplete = step.completed;
            const isCurrent = step.id === currentStepId && !isComplete;
            const isFirst = idx === 0;
            const isLast = idx === steps.length - 1;
            // §Step 1 = RED, last step = GREEN, middle = AMBER
            const colourKey = isFirst ? 'red' : isLast ? 'green' : 'amber';
            const filledCls =
              colourKey === 'red'    ? 'bg-red-500 border-red-500 text-white' :
              colourKey === 'amber'  ? 'bg-amber-500 border-amber-500 text-white' :
                                       'bg-emerald-500 border-emerald-500 text-white';
            const ringCls =
              colourKey === 'red'    ? 'ring-4 ring-red-100' :
              colourKey === 'amber'  ? 'ring-4 ring-amber-100' :
                                       'ring-4 ring-emerald-100';
            const dotCls = isComplete ? filledCls : isCurrent ? `${filledCls} ${ringCls}` : 'bg-white border-gray-300 text-gray-500';
            const lineCls = idx < steps.length - 1 ? (steps[idx+1].completed || isComplete ? 'bg-emerald-400' : 'bg-gray-200') : 'hidden';
            const labelCls = isComplete ? (colourKey === 'red' ? 'text-red-700' : colourKey === 'amber' ? 'text-amber-700' : 'text-emerald-700') : isCurrent ? (colourKey === 'red' ? 'text-red-700 font-semibold' : colourKey === 'amber' ? 'text-amber-700 font-semibold' : 'text-emerald-700 font-semibold') : 'text-muted-foreground';
            return (
              <div key={step.id} className="flex items-center justify-center">
                <div className="flex flex-col items-center gap-1 flex-shrink-0">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${dotCls}`} title={`${step.title} — ${isComplete ? 'Done' : isCurrent ? 'Current' : 'Pending'}`}>
                    {isComplete && <CheckIcon className="w-2.5 h-2.5"/>}
                    {!isComplete && <span className="text-[9px] font-mono font-bold">{idx+1}</span>}
                  </div>
                  <div className={`text-[10px] leading-tight text-center ${labelCls}`}>
                    <div className="font-semibold whitespace-nowrap">{step.shortTitle}</div>
                    <div className="text-[9px] text-muted-foreground">{isComplete ? 'Done' : isCurrent ? 'Current' : 'Pending'}</div>
                  </div>
                </div>
                {idx < steps.length - 1 && <div className={`h-0.5 w-10 mx-1 transition-colors ${lineCls}`}/>}
              </div>
            );
          })}
        </div>
        <div className="flex-1" />
      </div>
    </div>
  );
}

/* ============================================================ */
/* FINANCE VERIFICATION BLOCK — system-generated email preview   */
/* + inline verification form + Email-Sent / Finance-Response      */
/* status indicators (Change 4 + Change 6)                         */
/* ============================================================ */
function FinanceVerificationBlock({
  donation,
  verification,
  onUpdate,
  isLocked,
  onLogActivity,
  role,
}: {
  donation: Donation;
  verification: FinanceVerification;
  onUpdate: (next: FinanceVerification) => void;
  isLocked: boolean;
  onLogActivity: (text: string) => void;
  role: Role;
}) {
  const [showForm, setShowForm] = useState(false);
  const [localResult, setLocalResult] = useState<FinanceVerifResult | ''>(verification.result ?? '');
  const [localAmount, setLocalAmount] = useState<string>(verification.amountReceived != null ? String(verification.amountReceived) : String(donation.amount));
  const [localRemarks, setLocalRemarks] = useState(verification.remarks ?? '');
  const [localFileName, setLocalFileName] = useState(verification.fileName ?? '');

  const requested = verification.requested;
  const emailSubject = `Payment Verification Request – ${donation.id} – ${donation.donor}`;
  const emailPreview = [
    `Transaction ID: ${donation.id}`,
    `Gateway Ref: ${donation.method} · ${donation.gatewayStatus}`,
    `Donor: ${donation.donor} <${donation.email}>`,
    `Payment Date: ${donation.date} ${donation.time}HRS`,
    `Amount: RM ${donation.amount.toLocaleString()}`,
    `Channel: ${donation.method}`,
    `Tax Receipt: ${donation.taxExemptionRequested ? 'Yes (requested)' : 'No'}`,
  ].join('\n');

  function requestVerification() {
    if (isLocked) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    /* §Change 5 — when "Request Finance Verification" is clicked, the 4-outcome
       window opens directly. The Finance officer can then pick the outcome and submit. */
    setShowForm(true);
    onUpdate({ ...verification, requested: true, requestedAt: ts, emailSentAt: ts });
    onLogActivity('Finance verification requested — system email generated + sent to Finance');
  }

  function openVerifyPage() {
    if (!requested) return;
    setShowForm(true);
    onLogActivity('Finance opened the UTPCARES360 verification page');
  }

  function submitVerification() {
    if (isLocked) return;
    if (!localResult) { alert('Select a verification result before submitting.'); return; }
    if (localResult === 'Not Received' && !localRemarks.trim()) {
      alert('Remarks are required for the Not Received outcome.');
      return;
    }
    if ((localResult === 'Amount Mismatch' || localResult === 'Further Verification Required') && !localRemarks.trim()) {
      alert('Remarks are required for this verification outcome.');
      return;
    }
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const next: FinanceVerification = {
      ...verification,
      result: localResult as FinanceVerifResult,
      amountReceived: localResult === 'Confirmed' || localResult === 'Amount Mismatch' ? Number(localAmount) || 0 : undefined,
      remarks: (localResult === 'Not Received' || localResult === 'Amount Mismatch' || localResult === 'Further Verification Required') ? localRemarks.trim() : undefined,
      fileName: localResult === 'Further Verification Required' ? (localFileName || 'evidence.pdf') : undefined,
      verifiedBy: role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'finance.officer@utp.edu.my',
      verifiedAt: ts,
      responseLoggedAt: ts,
    };
    onUpdate(next);
    onLogActivity(`Finance response received — outcome: ${localResult}`);
    setShowForm(false);
  }

  return (
    <div className="border rounded-md p-2.5 bg-blue-50/40 border-blue-200 space-y-2">
      <div className="text-[11px] font-semibold flex items-center gap-1.5 text-blue-800">
        <SendIcon className="w-3 h-3"/> Finance Verification
      </div>

      {/* §Finance validation clarification — Change 6 */}
      <div className="border rounded-md p-2 bg-amber-50/60 border-amber-200 text-[11px] text-amber-900 flex items-start gap-1.5">
        <ShieldIcon className="w-3 h-3 mt-0.5 flex-shrink-0"/>
        <span><strong>Payment received in system.</strong> Finance validation required before recording as successful transaction.</span>
      </div>

      {!requested ? (
        <>
          <p className="text-[11px] text-muted-foreground leading-relaxed">If direct verification is not available, request Finance to verify the payment amount against the financial account.</p>
          <Button size="sm" className="text-[11px] h-7 w-full bg-blue-600 hover:bg-blue-700 text-white" disabled={isLocked} onClick={requestVerification}>
            <SendIcon className="w-3 h-3 mr-1"/> Request Finance Verification
          </Button>
        </>
      ) : (
        <>
          {/* §Email-Sent status indicator — Change 4 */}
          {verification.emailSentAt && (
            <div className="border rounded-md bg-emerald-50/60 border-emerald-200 px-2 py-1 text-[10px] text-emerald-800 flex items-center gap-1.5">
              <MailIcon className="w-3 h-3"/>
              <span><strong>Email Sent</strong> — system email generated + dispatched to finance@utp.edu.my at <span className="font-mono">{verification.emailSentAt}</span></span>
            </div>
          )}

          {/* System-generated email preview */}
          <div className="border rounded-md bg-white">
            <div className="px-2 py-1 border-b bg-gray-50 text-[10px] text-muted-foreground flex items-center justify-between">
              <span className="inline-flex items-center gap-1"><MailIcon className="w-3 h-3"/> System-generated email preview</span>
              <span>{verification.requestedAt}</span>
            </div>
            <div className="p-2 text-[11px] space-y-1">
              <div><span className="text-muted-foreground">To:</span> finance@utp.edu.my</div>
              <div><span className="text-muted-foreground">From:</span> yutp-platform@utp.edu.my</div>
              <div><span className="text-muted-foreground">Subject:</span> <span className="font-medium">{emailSubject}</span></div>
              <pre className="text-[10px] whitespace-pre-wrap font-mono bg-gray-50 border rounded p-2 mt-1">{emailPreview}</pre>
              <div className="pt-1.5">
                <Button size="sm" className="text-[11px] h-7 w-full bg-emerald-600 hover:bg-emerald-700 text-white" onClick={openVerifyPage}>
                  <ShieldIcon className="w-3 h-3 mr-1"/> Verify Payment in UTPCARES360
                </Button>
                <p className="text-[10px] text-muted-foreground mt-1 text-center">Outcomes: Confirmed / Not Received / Amount Mismatch / Further Verification Required</p>
              </div>
            </div>
          </div>

          {/* §Change 5 — Inline verification form with 4 outcome radios. Opens
              directly when "Request Finance Verification" is clicked. */}
          {showForm && !verification.result && (
            <div className="border rounded-md bg-white p-2 space-y-2">
              <div className="text-[11px] font-semibold flex items-center gap-1.5"><ShieldIcon className="w-3 h-3"/> Finance Verification Form</div>
              <div className="text-[10px] text-muted-foreground grid grid-cols-2 gap-x-2 gap-y-0.5">
                <div><span className="text-muted-foreground">TXN:</span> <span className="font-mono">{donation.id}</span></div>
                <div><span className="text-muted-foreground">Amount:</span> RM {donation.amount.toLocaleString()}</div>
                <div><span className="text-muted-foreground">Method:</span> {donation.method}</div>
                <div><span className="text-muted-foreground">Gateway:</span> {donation.gatewayStatus}</div>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground block mb-1">Verification outcome</label>
                <div className="space-y-1">
                  {(['Confirmed','Not Received','Amount Mismatch','Further Verification Required'] as const).map(opt => (
                    <label key={opt} className={`flex items-start gap-1.5 px-2 py-1.5 text-[11px] rounded border cursor-pointer transition-colors ${localResult===opt?'bg-blue-50 border-blue-400 text-blue-800':'hover:bg-muted/50 border-gray-200'}`}>
                      <input type="radio" name={`verif-${donation.id}`} checked={localResult===opt} onChange={()=>setLocalResult(opt)} disabled={isLocked} className="w-3 h-3 mt-0.5 accent-blue-600"/>
                      <span className="flex-1">
                        <span className="font-medium">{opt === 'Confirmed' ? 'Confirmed — Full Amount Received' : opt}</span>
                        {opt === 'Not Received' && <span className="block text-[10px] text-muted-foreground">No payment received in the financial account. Remarks required.</span>}
                        {opt === 'Amount Mismatch' && <span className="block text-[10px] text-muted-foreground">Amount differs from gateway. Amount received + Remarks required.</span>}
                        {opt === 'Further Verification Required' && <span className="block text-[10px] text-muted-foreground">Cannot verify yet. Remarks + file upload required.</span>}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              {(localResult === 'Confirmed' || localResult === 'Amount Mismatch') && (
                <div>
                  <label className="text-[11px] text-muted-foreground block mb-1">Amount Received (RM){localResult === 'Amount Mismatch' && ' (required)'}</label>
                  <Input type="number" value={localAmount} onChange={e=>setLocalAmount(e.target.value)} className="h-7 text-[11px]" disabled={isLocked}/>
                  {localResult === 'Amount Mismatch' && Number(localAmount) !== donation.amount && (
                    <p className="text-[10px] text-amber-700 mt-0.5">Differs from gateway amount (RM {donation.amount.toLocaleString()}).</p>
                  )}
                </div>
              )}
              {(localResult === 'Not Received' || localResult === 'Amount Mismatch' || localResult === 'Further Verification Required') && (
                <div>
                  <label className="text-[11px] text-muted-foreground block mb-1">Remarks (required)</label>
                  <Textarea value={localRemarks} onChange={e=>setLocalRemarks(e.target.value)} className="text-[11px] min-h-[40px]" disabled={isLocked} placeholder="Explain the discrepancy, non-receipt, or further verification need..."/>
                </div>
              )}
              {localResult === 'Further Verification Required' && (
                <div>
                  <label className="text-[11px] text-muted-foreground block mb-1">File upload</label>
                  <button
                    type="button"
                    onClick={()=>setLocalFileName(localFileName ? '' : 'evidence.pdf')}
                    disabled={isLocked}
                    className="w-full border-2 border-dashed border-gray-300 rounded p-2 text-[11px] text-muted-foreground hover:bg-muted/20 disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <UploadIcon className="w-3 h-3"/>
                    {localFileName ? <span className="text-gray-700">{localFileName}</span> : 'Click to upload (mock)'}
                  </button>
                </div>
              )}
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" className="text-[11px] h-7 flex-1" onClick={()=>setShowForm(false)}>Cancel</Button>
                <Button size="sm" className="text-[11px] h-7 flex-1 bg-emerald-600 hover:bg-emerald-700 text-white" disabled={isLocked || !localResult} onClick={submitVerification}>Submit Verification</Button>
              </div>
            </div>
          )}

          {/* §Finance Response section — appears when Finance submits — Change 4 */}
          {verification.result && (
            <div className="border rounded-md bg-white p-2 text-[11px] space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 mb-1 border-b pb-1">
                <ShieldIcon className="w-3 h-3"/>
                <span className="font-semibold">Finance Response</span>
                {verification.responseLoggedAt && <span className="text-muted-foreground font-mono ml-auto">{verification.responseLoggedAt}</span>}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Result:</span>
                <Badge variant="secondary" className={`text-[11px] border-0 ${verification.result === 'Confirmed' ? 'bg-emerald-100 text-emerald-700' : verification.result === 'Not Received' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{verification.result}</Badge>
              </div>
              {verification.amountReceived != null && (
                <div><span className="text-muted-foreground">Amount confirmed:</span> RM {verification.amountReceived.toLocaleString()}</div>
              )}
              {verification.remarks && <div><span className="text-muted-foreground">Remarks:</span> {verification.remarks}</div>}
              <div className="text-[10px] text-muted-foreground">Verified by {verification.verifiedBy} on {verification.verifiedAt}</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ============================================================ */
/* BANK RECONCILIATION PANEL — replaces the OneUptime server     */
/* status view. Polls CIMB transaction-history-list every 60s    */
/* × 15 attempts, auto-matching on originalPartnerReferenceNo.   */
/* When matched (status=SUCCESS + amount matches), gateway +     */
/* finance statuses auto-flip to "Verified" — no manual Finance   */
/* form needed. Falls back to email approval if no match after   */
/* 15 polls. Currency from accountInfo[].amount.currency (MYR    */
/* for CIMB Malaysia, IDR for CIMB Indonesia — both supported).  */
/* ============================================================ */
function BankReconciliationPanel({ donation }: { donation: Donation }) {
  // §Bank selection — YUTP (non-Zakat) uses CIMB Malaysia; TAZU (Zakat)
  //   uses Bank Islam. Both follow the SNAP BI spec but different endpoints.
  //   CIMB: api.cimbniaga.co.id (sandbox) / api.cimb.com.my (prod, MYR)
  //   Bank Islam: equivalent Bank Islam Open API endpoint (MYR)
  const bankName = donation.isZakat ? 'Bank Islam' : 'CIMB';
  const bankCode = donation.isZakat ? 'BIMB' : 'CIMB';
  const apiLabel = donation.isZakat ? 'Bank Islam Open API · Transaction History 1.0.3' : 'CIMB Transaction History List 1.0.3';
  // §Polling state. Lean flow: success on attempt 1, count frozen at 1.
  //   The count only climbs above 1 when the bank API is down (rare
  //   degraded case) — each failed poll increments by 1 up to maxAttempts,
  //   then escalates to email approval.
  const [pollAttempt, setPollAttempt] = useState(0);
  const [matched, setMatched] = useState(false);
  const [apiDown, setApiDown] = useState(false); // §Toggle to demo the degraded path
  const maxAttempts = 15;
  const partnerRef = 'UTP-' + donation.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 16);

  // §Mock polling — success path matches on attempt 1; degraded path
  //   (API down) climbs to 15 before escalating. Real impl: poll the
  //   bank's transaction-history-list every 60s; matchKey =
  //   originalPartnerReferenceNo + amount + status=SUCCESS.
  useEffect(() => {
    if (matched) return;            // §Once matched, freeze — count stays at the success attempt.
    if (pollAttempt >= maxAttempts) return;
    const t = setTimeout(() => {
      const nextAttempt = pollAttempt + 1;
      setPollAttempt(nextAttempt);
      // §Happy path (default): API up → match on attempt 1.
      //   Degraded path (apiDown toggle): API down → no match, count climbs.
      if (!apiDown && nextAttempt >= 1) setMatched(true);
    }, apiDown ? 800 : 1200); // §Faster tick when degraded (so the climbing count is visible in the wireframe)
    return () => clearTimeout(t);
  }, [pollAttempt, matched, apiDown]);

  const bankTxnTime = '2026-09-29 09:31:04+07:00';
  const bankRef = bankCode + '-MY-' + donation.id.slice(-8);

  return (
    <div className="border rounded-md p-2.5 bg-indigo-50/40 border-indigo-200 space-y-2">
      <div className="text-[11px] font-semibold flex items-center gap-1.5 text-indigo-800">
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
        Bank Reconciliation — {bankName} Direct Pull
        <span className="text-[10px] text-muted-foreground font-normal ml-auto">SNAP BI · {apiLabel}</span>
      </div>
      <div className="text-[10px] text-muted-foreground leading-relaxed">
        Our <code className="font-mono">partnerReferenceNo</code> = <strong className="font-mono text-indigo-700">{partnerRef}</strong>. {bankName} echoes it back as <code className="font-mono">originalPartnerReferenceNo</code> on the deposit row. Auto-match on <strong>ref + amount (RM {donation.amount.toLocaleString()}) + status=SUCCESS</strong> → both gateway + finance statuses auto-Verified.
      </div>

      {matched ? (
        <div className="border rounded-md p-2 bg-emerald-50/80 border-emerald-300 text-[11px] text-emerald-900 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            Auto-verified — bank deposit matched on attempt {pollAttempt}/{maxAttempts}
            {/* §Count frozen at the success attempt — only climbs if API down. */}
          </div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]">
            <div><span className="text-muted-foreground">Bank ref:</span> <span className="font-mono">{bankRef}</span></div>
            <div><span className="text-muted-foreground">Deposit time:</span> <span className="font-mono">{bankTxnTime}</span></div>
            <div><span className="text-muted-foreground">Amount:</span> <span className="font-mono font-bold">RM {donation.amount.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
            <div><span className="text-muted-foreground">Status:</span> <span className="font-mono font-bold text-emerald-700">SUCCESS</span></div>
          </div>
          <div className="text-[10px] text-emerald-700 italic pt-1 border-t border-emerald-300 mt-1">Gateway status → <strong>Verified</strong> · Finance status → <strong>Confirmed</strong> (both auto-flipped). Email approval remains as the final human checkpoint — see below.</div>
          {/* §Demo toggle for the degraded path (API down). In production
              this is determined by the bank API's response status. */}
          <label className="flex items-center gap-1.5 pt-1 text-[9px] text-muted-foreground cursor-pointer">
            <input type="checkbox" checked={apiDown} onChange={e=>{ setApiDown(e.target.checked); setMatched(false); setPollAttempt(0); }} className="w-2.5 h-2.5"/>
            Simulate bank API down (re-poll from attempt 1, count climbs to 15)
          </label>
        </div>
      ) : pollAttempt >= maxAttempts ? (
        <div className="border rounded-md p-2 bg-amber-50/80 border-amber-300 text-[11px] text-amber-900 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangleIcon className="w-3 h-3"/>
            Auto-verify failed after {maxAttempts} polls
          </div>
          <p className="text-[10px]">Bank API was unreachable for all 15 attempts. Likely causes: donor hasn't completed the FPX/QR payment yet, bank outage, or partnerReferenceNo mismatch. <strong>Action:</strong> escalate to manual email approval — Finance gets a 1-click confirm email.</p>
          <button className="mt-1 px-2 h-7 rounded-md text-[10px] bg-amber-600 hover:bg-amber-700 text-white inline-flex items-center gap-1" onClick={() => alert('Wireframe: triggers manual email approval to Finance. Real impl POSTs /api/donor/email-approval/trigger.')}>
            <SendIcon className="w-3 h-3"/> Escalate to email approval
          </button>
        </div>
      ) : (
        <div className="border rounded-md p-2 bg-blue-50/60 border-blue-300 text-[11px] text-blue-900 space-y-1">
          <div className="flex items-center gap-1.5">
            <svg className="w-3 h-3 animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span className="font-semibold">{apiDown ? 'Bank API down — re-polling' : 'Polling'} {bankName} txn-history — attempt {pollAttempt + 1}/{maxAttempts}</span>
          </div>
          <div className="text-[10px] text-muted-foreground">fromDateTime = payment_time − 5 min · toDateTime = now · matchKey = originalPartnerReferenceNo === {partnerRef}</div>
          <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden mt-1.5">
            <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${((pollAttempt + 1) / maxAttempts) * 100}%` }} />
          </div>
          {apiDown && <p className="text-[9px] text-amber-700 italic pt-1">API degraded — count climbs above 1. In production, this is the rare path (bank outage / scheduled maintenance).</p>}
        </div>
      )}

      {/* §Lean email approval — 1-click confirm. Replaces the old
          4-outcome Finance Verification Form. After auto-verify (or
          escalation), Finance gets an email with two buttons:
          "Confirm and record to LOR" / "Flag for review". */}
      {matched && (
        <div className="border rounded-md p-2 bg-white text-[11px] space-y-1">
          <div className="font-semibold flex items-center gap-1.5 text-foreground">
            <MailIcon className="w-3 h-3"/> Lean Email Approval
          </div>
          <div className="text-[10px] text-muted-foreground">Auto-verified by bank pull. Finance gets a 1-click email: "Donation received — RM {donation.amount.toLocaleString()} from {donation.donor}."</div>
          <div className="flex gap-1.5 pt-1">
            <button className="flex-1 h-7 rounded-md text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center justify-center gap-1" onClick={() => alert('Wireframe: confirms + records to LOR.')}>
              <CheckIcon className="w-3 h-3"/> Confirm & record to LOR
            </button>
            <button className="flex-1 h-7 rounded-md text-[10px] border border-amber-300 text-amber-700 hover:bg-amber-50 inline-flex items-center justify-center gap-1" onClick={() => alert('Wireframe: opens flag-for-review modal.')}>
              <AlertTriangleIcon className="w-3 h-3"/> Flag for review
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* BANK RECONCILIATION CHIP — single clickable chip shown on the  */
/* ledger row's Verification column. Replaces the verbose multi-  */
/* line BankReconciliationInline card. On click, opens the        */
/* BankReconciliationModal with the full status details.         */
/* ============================================================ */
function BankReconciliationChip({ donation, onClick }: { donation: Donation; onClick: () => void }) {
  const bankName = donation.isZakat ? 'Bank Islam' : 'CIMB';
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-300 bg-emerald-50/60 text-emerald-800 rounded-md text-[10px] hover:bg-emerald-100 transition-colors"
      title={`Click to view bank reconciliation details — ${bankName} auto-verified`}
    >
      <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
      <span className="font-semibold">{bankName} auto-verified</span>
      <svg className="w-2.5 h-2.5 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
    </button>
  );
}

/* ============================================================ */
/* BANK RECONCILIATION MODAL — opens on chip click. Shows the     */
/* full bank reconciliation status (ref, amount, status, bank    */
/* ref, deposit time, GW/Fin flip) in a clean modal layout.      */
/* ============================================================ */
function BankReconciliationModal({ donation, onClose }: { donation: Donation; onClose: () => void }) {
  const bankName = donation.isZakat ? 'Bank Islam' : 'CIMB';
  const bankCode = donation.isZakat ? 'BIMB' : 'CIMB';
  const apiLabel = donation.isZakat ? 'Bank Islam Open API · Transaction History 1.0.3' : 'CIMB Transaction History List 1.0.3';
  const partnerRef = 'UTP-' + donation.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 16);
  const bankRef = bankCode + '-MY-' + donation.id.slice(-8);
  const depositTime = '2026-09-29 09:31:04+07:00';
  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-4 pb-3 flex items-center justify-between border-b">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            </div>
            <div>
              <h3 className="text-sm font-bold">Bank Reconciliation — {bankName} Direct Pull</h3>
              <p className="text-[10px] text-muted-foreground">SNAP BI · {apiLabel}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm p-1" aria-label="Close">{'\u2715'}</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* §Auto-verified banner — single chip-like header */}
          <div className="flex items-center gap-2 p-2.5 bg-emerald-50/80 border border-emerald-300 rounded-md text-emerald-900">
            <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            <div className="flex-1">
              <div className="text-[12px] font-semibold">{bankName} auto-verified</div>
              <div className="text-[10px] text-muted-foreground">Bank deposit matched on partnerReferenceNo + amount + SUCCESS — count frozen at attempt 1 (climbs only if bank API down).</div>
            </div>
            <Badge variant="secondary" className="text-[9px] bg-emerald-100 text-emerald-700 border-0">attempt 1/15</Badge>
          </div>

          {/* §Deposit details */}
          <div className="border rounded-md p-2.5 bg-white text-[11px] text-foreground space-y-1.5">
            <div className="text-[11px] font-semibold mb-1 border-b pb-1">Deposit details</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
              <div><span className="text-muted-foreground">partnerReferenceNo:</span></div>
              <div className="font-mono text-indigo-700 text-right">{partnerRef}</div>
              <div><span className="text-muted-foreground">originalPartnerReferenceNo:</span></div>
              <div className="font-mono text-indigo-700 text-right">{partnerRef}</div>
              <div><span className="text-muted-foreground">Bank ref:</span></div>
              <div className="font-mono text-right">{bankRef}</div>
              <div><span className="text-muted-foreground">Deposit time:</span></div>
              <div className="font-mono text-right">{depositTime}</div>
              <div><span className="text-muted-foreground">Amount:</span></div>
              <div className="font-mono font-bold text-right">RM {donation.amount.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div><span className="text-muted-foreground">Status:</span></div>
              <div className="font-mono font-bold text-emerald-700 text-right">SUCCESS</div>
              <div><span className="text-muted-foreground">Transaction type:</span></div>
              <div className="font-mono text-right">PAYMENT</div>
            </div>
          </div>

          {/* §Status flip */}
          <div className="border rounded-md p-2.5 bg-white text-[11px] space-y-1">
            <div className="text-[11px] font-semibold mb-1 border-b pb-1">Status flip (auto)</div>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="flex items-center justify-between p-1.5 border rounded bg-emerald-50/40 border-emerald-200">
                <span className="text-muted-foreground">Gateway</span>
                <Badge variant="secondary" className="text-[9px] border-0 bg-emerald-100 text-emerald-700">Verified ✓</Badge>
              </div>
              <div className="flex items-center justify-between p-1.5 border rounded bg-emerald-50/40 border-emerald-200">
                <span className="text-muted-foreground">Finance</span>
                <Badge variant="secondary" className="text-[9px] border-0 bg-emerald-100 text-emerald-700">Confirmed ✓</Badge>
              </div>
            </div>
            <p className="text-[9px] text-muted-foreground italic pt-1">Both statuses auto-flipped by the bank deposit match. No manual Finance verification form, no Gateway FAILED self-verify — the lean flow.</p>
          </div>

          {/* §How this works */}
          <div className="p-2 border-l-2 border-indigo-300 bg-indigo-50/30 text-[10px] text-indigo-900 leading-relaxed">
            <strong>How this works.</strong> When the donor pays via FPX or QR, we generate <code className="font-mono">partnerReferenceNo = UTP-{donation.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 16)}</code> on our side. {bankName}'s transaction-history-list echoes it back as <code className="font-mono">originalPartnerReferenceNo</code> on the deposit row. We auto-match on <strong>ref + amount + status=SUCCESS</strong> — both gateway + finance statuses flip to Verified / Confirmed in a single pass. Email approval remains as the final human checkpoint (shown in the expanded row).
          </div>
        </div>
        <div className="p-3 pt-2 border-t flex items-center justify-end">
          <Button variant="outline" size="sm" className="text-[10px] h-8" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* ACCOUNT BALANCE WIDGET — manager-only. Live CIMB              */
/* balance-inquiry pull every 5 min. Amount masked by default;   */
/* click "Show amount" to unmask for 60s. Currency from          */
/* accountInfo[].amount.currency (MYR for CIMB Malaysia).        */
/* ============================================================ */
function AccountBalanceWidget({ isManager, scope }: { isManager: boolean; scope: 'YUTP' | 'TAZU' | 'ALL' }) {
  // §Separate accounts per spec: "for tazu can we have another account
  //   as to not show same data". YUTP uses CIMB (account ending 234400);
  //   TAZU uses Bank Islam (account ending 871234). When scope is 'ALL',
  //   we show the YUTP CIMB account by default + a small toggle.
  const [balance, setBalance] = useState<number | null>(null);
  const [currency, setCurrency] = useState<'MYR' | 'IDR'>('MYR');
  const [lastRefresh, setLastRefresh] = useState<string>('');
  const [revealed, setRevealed] = useState(false);
  const [revealTimer, setRevealTimer] = useState<number | null>(null);
  // §Internal toggle for ALL scope — defaults to YUTP (CIMB).
  const [activeScope, setActiveScope] = useState<'YUTP' | 'TAZU'>(scope === 'TAZU' ? 'TAZU' : 'YUTP');

  const accountConfig = activeScope === 'TAZU'
    ? { bank: 'Bank Islam', accountLabel: 'UTP TAZU Account', accountNo: '70315-871234', mockBalance: 234_517.80, accent: 'amber' as const }
    : { bank: 'CIMB', accountLabel: 'UTP YUTP Account', accountNo: '70315-923440', mockBalance: 1_284_523.50, accent: 'indigo' as const };

  // §Mock: refresh on mount + every 5 min. Real impl: GET /api/bank/balance.
  useEffect(() => {
    const refresh = () => {
      setBalance(accountConfig.mockBalance);
      setCurrency('MYR');
      setLastRefresh(new Date().toLocaleString('en-MY', { hour12: false }));
    };
    refresh();
    const interval = setInterval(refresh, 5 * 60 * 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeScope]);

  const formatAmount = (c: 'MYR' | 'IDR', v: number) => {
    const symbol = c === 'MYR' ? 'RM' : 'Rp';
    const locale = c === 'MYR' ? 'en-MY' : 'id-MY';
    return `${symbol} ${v.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const reveal = () => {
    if (revealTimer) clearTimeout(revealTimer);
    setRevealed(true);
    const t = window.setTimeout(() => setRevealed(false), 60 * 1000);
    setRevealTimer(t as unknown as number);
  };

  const accentClass = accountConfig.accent === 'amber'
    ? { border: 'border-amber-300', bg: 'bg-amber-50/40', text: 'text-amber-700', hover: 'hover:bg-amber-100' }
    : { border: 'border-indigo-300', bg: 'bg-indigo-50/40', text: 'text-indigo-700', hover: 'hover:bg-indigo-100' };

  if (!isManager) {
    return (
      <div className="flex items-center gap-2 px-2.5 py-1.5 border border-dashed border-gray-300 rounded-md text-[10px] text-muted-foreground bg-gray-50/40">
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
        <span>{accountConfig.accountLabel} ({accountConfig.bank}) — <strong className="font-mono">RM ▒▒▒,▒▒▒.▒▒</strong> (Manager-only)</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 px-2.5 py-1.5 border rounded-md text-[10px] ${accentClass.border} ${accentClass.bg}`}>
      <svg className={`w-3 h-3 ${accentClass.text}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
      <div className="flex flex-col">
        <span className="text-[9px] text-muted-foreground uppercase tracking-wide">{accountConfig.accountLabel} ({accountConfig.bank})</span>
        <span className="font-mono font-bold text-foreground">{revealed && balance !== null ? formatAmount(currency, balance) : 'RM ▒▒▒,▒▒▒.▒▒'}</span>
      </div>
      <div className="flex items-center gap-1 ml-2">
        {/* §Account switcher — only shown when scope is ALL (no YUTP/TAZU filter applied) */}
        {scope === 'ALL' && (
          <div className="flex border rounded-md overflow-hidden">
            <button onClick={()=>setActiveScope('YUTP')} className={`px-1.5 py-0.5 text-[9px] ${activeScope === 'YUTP' ? `bg-indigo-600 text-white ${accentClass.bg}` : 'bg-white text-muted-foreground hover:bg-muted/30'}`} title="UTP YUTP account (CIMB)">YUTP</button>
            <button onClick={()=>setActiveScope('TAZU')} className={`px-1.5 py-0.5 text-[9px] border-l ${activeScope === 'TAZU' ? `bg-amber-600 text-white` : 'bg-white text-muted-foreground hover:bg-muted/30'}`} title="UTP TAZU account (Bank Islam)">TAZU</button>
          </div>
        )}
        <button
          onClick={reveal}
          disabled={revealed}
          className={`px-1.5 h-5 rounded text-[9px] border ${accentClass.border} ${accentClass.text} ${accentClass.hover} disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1`}
          title={revealed ? 'Re-masks in 60s automatically' : 'Show the amount (re-masks after 60s)'}
        >
          <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          {revealed ? 'Visible (60s)' : 'Show amount'}
        </button>
        <button
          onClick={() => {
            setBalance(accountConfig.mockBalance);
            setLastRefresh(new Date().toLocaleString('en-MY', { hour12: false }));
          }}
          className={`px-1.5 h-5 rounded text-[9px] border ${accentClass.border} ${accentClass.text} ${accentClass.hover} inline-flex items-center gap-1`}
          title="Force-refresh the balance now"
        >
          <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          Refresh
        </button>
      </div>
      {lastRefresh && <span className="text-[9px] text-muted-foreground italic ml-auto">Last refresh: {lastRefresh}</span>}
    </div>
  );
}

/* ============================================================ */
/* SERVER STATUS VIEW — inline OneUptime sparkline that shows   */
/* 15 min before + 15 min after the transaction timestamp —     */
/* appears in the expanded row when GW Pass/Fail is clicked     */
/* (Change 5)                                                   */
/* ============================================================ */
function ServerStatusView({ donation }: { donation: Donation }) {
  const readings = makeServerReadings(donation);
  const degraded = serverWasDegraded(readings);
  const barH = 36;
  const barW = 6;
  const center = readings[15];
  const before = readings[14];
  const after = readings[16];
  /* §DigIT email + server verification state. Per user spec: "add the
     link as to the finance verify payment in UTPCARES360, button option
     to confirm of the server status. and change the Confirmed status to
     verified once it is and for payment gateway status." */
  const [digitEmailOpen, setDigitEmailOpen] = useState(false);
  const [serverVerified, setServerVerified] = useState(false);
  const digitEmailSubject = `Server Status Verification Request – ${donation.id} – ${donation.donor}`;
  const digitEmailPreview = [
    `Transaction ID: ${donation.id}`,
    `Donor: ${donation.donor} <${donation.email}>`,
    `Gateway Ref: ${donation.method} · ${donation.gatewayStatus}`,
    `Payment Date: ${donation.date} ${donation.time}HRS`,
    `Amount: RM ${donation.amount.toLocaleString()}`,
    `Live Server Status: ${donation.serverStatus}`,
    `Window analysed: 15 min before / 15 min after txn`,
    `Server reading at txn time: ${center.status}`,
    `Reading before txn: ${before.status}`,
    `Reading after txn: ${after.status}`,
  ].join('\n');
  return (
    <div className="border rounded-md p-2.5 bg-indigo-50/40 border-indigo-200 space-y-2">
      <div className="text-[11px] font-semibold flex items-center gap-1.5 text-indigo-800">
        <ActivityIcon className="w-3 h-3"/> OneUptime — Server Status Window
        <span className="text-[10px] text-muted-foreground font-normal ml-auto">15 min before / 15 min after txn</span>
      </div>
      <div className="text-[10px] text-muted-foreground">Transaction time: <span className="font-mono text-indigo-700">{donation.date} {donation.time}HRS</span> · Gateway: <Badge variant="secondary" className={`text-[10px] border-0 ${serverVerified ? 'bg-emerald-100 text-emerald-700' : donation.gatewayStatus==='Pass'?'bg-emerald-100 text-emerald-700':'bg-red-100 text-red-700'}`}>GW · {serverVerified ? 'Verified' : donation.gatewayStatus}</Badge> · Live server: <Badge variant="outline" className={`text-[10px] ${serverVerified ? 'border-emerald-300 text-emerald-700' : donation.serverStatus==='Online'?'border-emerald-300 text-emerald-700':'border-amber-300 text-amber-700'}`}>{serverVerified ? 'Verified' : donation.serverStatus}</Badge></div>

      {/* §Sparkline — 30 vertical bars, center bar = txn time */}
      <div className="border rounded bg-white p-2">
        <div className="flex items-end justify-center gap-0.5" style={{ height: barH + 14 }}>
          {readings.map((r, i) => {
            const isCenter = i === 15;
            const h = r.status === 'Online' ? barH * 0.35 : r.status === 'Degraded' ? barH * 0.7 : barH;
            const cls = r.status === 'Online' ? 'bg-emerald-400' : r.status === 'Degraded' ? 'bg-amber-400' : 'bg-red-500';
            const centerCls = isCenter ? 'ring-2 ring-indigo-500 ring-offset-1' : '';
            return (
              <div key={i} className="flex flex-col items-center" title={`${r.ts} — ${r.status}`}>
                <div className={`rounded-sm ${cls} ${centerCls}`} style={{ width: barW, height: h }}/>
                {isCenter && <div className="text-[8px] text-indigo-700 font-bold mt-0.5">TXN</div>}
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-[9px] text-muted-foreground mt-1">
          <span>−15 min</span><span>−5 min</span><span>Txn</span><span>+5 min</span><span>+15 min</span>
        </div>
        <div className="flex items-center justify-center gap-3 text-[9px] mt-1 border-t pt-1">
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 bg-emerald-400 inline-block rounded-sm"/> Online</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 bg-amber-400 inline-block rounded-sm"/> Degraded</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 bg-red-500 inline-block rounded-sm"/> Offline</span>
        </div>
      </div>

      {/* §Change 4 — txn footnote line */}
      <div className="text-[10px] text-muted-foreground border-t pt-1.5 font-mono">
        TXN at <span className="text-indigo-700 font-semibold">{donation.date} {donation.time}HRS</span> — Server: <span className={`font-semibold ${center.status === 'Online' ? 'text-emerald-700' : center.status === 'Degraded' ? 'text-amber-700' : 'text-red-700'}`}>{center.status}</span> — 15 min window: <span className={`font-semibold ${before.status === 'Online' ? 'text-emerald-700' : before.status === 'Degraded' ? 'text-amber-700' : 'text-red-700'}`}>{before.status}</span> → <span className={`font-semibold ${center.status === 'Online' ? 'text-emerald-700' : center.status === 'Degraded' ? 'text-amber-700' : 'text-red-700'}`}>{center.status}</span> → <span className={`font-semibold ${after.status === 'Online' ? 'text-emerald-700' : after.status === 'Degraded' ? 'text-amber-700' : 'text-red-700'}`}>{after.status}</span>
      </div>

      {/* §Server status indicators — uses SVG icons (no emoji). */}
      {donation.serverStatus === 'Maintenance' && (
        <div className="border rounded bg-blue-50 border-blue-200 p-2 text-[11px] text-blue-800 flex items-center gap-1.5">
          <ClockIcon className="w-3 h-3 flex-shrink-0"/>
          <span><strong>Scheduled maintenance</strong> — server was in maintenance window during the transaction.</span>
        </div>
      )}
      {donation.serverStatus === 'Degraded' && (
        <div className="border rounded bg-amber-50 border-amber-200 p-2 text-[11px] text-amber-800 flex items-center gap-1.5">
          <AlertTriangleIcon className="w-3 h-3 flex-shrink-0"/>
          <span><strong>Server degraded</strong> — performance degraded during the transaction window.</span>
        </div>
      )}
      {donation.serverStatus === 'Offline' && (
        <div className="border rounded bg-red-50 border-red-200 p-2 text-[11px] text-red-800 flex items-center gap-1.5">
          <AlertTriangleIcon className="w-3 h-3 flex-shrink-0"/>
          <span><strong>Server offline</strong> — server unreachable during the transaction window.</span>
        </div>
      )}
      {degraded && !serverVerified && (
        <div className="border rounded bg-amber-50 border-amber-200 p-2 text-[11px] text-amber-800 flex items-center gap-1.5">
          <AlertTriangleIcon className="w-3 h-3 flex-shrink-0"/>
          <span>Server was <strong>degraded or offline</strong> during the transaction window. Forward this incident to DigIT for further verification.</span>
        </div>
      )}

      {/* §Verification actions — per user spec: "add the link as to the
          finance verify payment in UTPCARES360, button option to confirm
          of the server status. and change the Confirmed status to verified
          once it is and for payment gateway status."
          Two actions:
          (1) Send to DigIT for further verification (email preview)
          (2) Confirm Server Status (changes status to "Verified") */}
      {serverVerified ? (
        <div className="border rounded-md p-2 bg-emerald-50/60 border-emerald-200 text-[11px] text-emerald-800 flex items-center gap-1.5">
          <CheckIcon className="w-3 h-3 flex-shrink-0"/>
          <span><strong>Server status verified.</strong> Gateway status and server status have been confirmed as <strong>Verified</strong>.</span>
        </div>
      ) : (
        <div className="flex gap-1.5">
          {/* §Send to DigIT — similar to Finance Verification's "Verify Payment in UTPCARES360" */}
          {!digitEmailOpen ? (
            <Button size="sm" variant="outline" className="text-[11px] h-7 flex-1 border-indigo-300 text-indigo-700 bg-indigo-50/60 hover:bg-indigo-100" onClick={()=>setDigitEmailOpen(true)} title="Generate a system email to DigIT with the server status readings for further verification">
              <SendIcon className="w-3 h-3 mr-1"/> Send to DigIT
            </Button>
          ) : null}
          {/* §Confirm Server Status — changes "Confirmed" to "Verified" */}
          <Button size="sm" className="text-[11px] h-7 flex-1 bg-emerald-600 hover:bg-emerald-700 text-white" onClick={()=>setServerVerified(true)} title="Confirm the server status — changes Confirmed to Verified for both server and gateway status">
            <CheckIcon className="w-3 h-3 mr-1"/> Confirm Server Status
          </Button>
        </div>
      )}

      {/* §DigIT email preview — shown when "Send to DigIT" is clicked */}
      {digitEmailOpen && !serverVerified && (
        <div className="border rounded-md bg-white">
          <div className="px-2 py-1 border-b bg-gray-50 text-[10px] text-muted-foreground flex items-center justify-between">
            <span className="inline-flex items-center gap-1"><MailIcon className="w-3 h-3"/> System-generated email preview</span>
            <button onClick={()=>setDigitEmailOpen(false)} className="text-muted-foreground hover:text-foreground"><CloseIcon className="w-3 h-3"/></button>
          </div>
          <div className="p-2 text-[11px] space-y-1">
            <div><span className="text-muted-foreground">To:</span> digit@utp.edu.my</div>
            <div><span className="text-muted-foreground">From:</span> yutp-platform@utp.edu.my</div>
            <div><span className="text-muted-foreground">Subject:</span> <span className="font-medium">{digitEmailSubject}</span></div>
            <pre className="text-[10px] whitespace-pre-wrap font-mono bg-gray-50 border rounded p-2 mt-1">{digitEmailPreview}</pre>
            <p className="text-[10px] text-muted-foreground mt-1">Email sent to DigIT. Use "Confirm Server Status" above to verify.</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* AUDIT TRAIL CARD — appears next to the RECORD step showing   */
/* the full approval chain — Change 1                          */
/* ============================================================ */
function AuditTrailCard({ sop, donation, role }: { sop: SOPState; donation: Donation; role: Role }) {
  const trail = sop.auditTrail;
  if (!trail) return null;
  return (
    <div className="border rounded-md p-2.5 bg-gray-50/60 border-gray-300 space-y-1.5">
      <div className="text-[11px] font-semibold flex items-center gap-1.5 text-gray-800">
        <FileTextIcon className="w-3 h-3"/> Audit Trail
        <Badge variant="outline" className="text-[9px] font-mono ml-auto bg-white">{trail.sopType}</Badge>
      </div>
      <div className="text-[10px] space-y-1">
        {trail.verifiedBy && (
          <div className="flex items-start gap-1.5">
            <CheckIcon className="w-2.5 h-2.5 text-red-600 mt-0.5 flex-shrink-0"/>
            <div>
              <div><span className="text-muted-foreground">Verified by:</span> <span className="font-medium">{trail.verifiedBy}</span>{trail.verifiedRole && <span className="text-muted-foreground text-[9px]"> ({trail.verifiedRole})</span>}</div>
              {trail.verifiedAt && <div className="text-[9px] text-muted-foreground font-mono">{trail.verifiedAt}</div>}
            </div>
          </div>
        )}
        {trail.authorisedBy && (
          <div className="flex items-start gap-1.5">
            <ShieldIcon className="w-2.5 h-2.5 text-amber-600 mt-0.5 flex-shrink-0"/>
            <div>
              <div><span className="text-muted-foreground">Authorised by:</span> <span className="font-medium">{trail.authorisedBy}</span>{trail.authorisedRole && <span className="text-muted-foreground text-[9px]"> ({trail.authorisedRole})</span>}</div>
              {trail.authorisedAt && <div className="text-[9px] text-muted-foreground font-mono">{trail.authorisedAt}</div>}
            </div>
          </div>
        )}
        {trail.resolvedBy && (
          <div className="flex items-start gap-1.5">
            <AlertTriangleIcon className="w-2.5 h-2.5 text-amber-600 mt-0.5 flex-shrink-0"/>
            <div>
              <div><span className="text-muted-foreground">Resolved by:</span> <span className="font-medium">{trail.resolvedBy}</span>{trail.resolvedRole && <span className="text-muted-foreground text-[9px]"> ({trail.resolvedRole})</span>}</div>
              {trail.resolvedAt && <div className="text-[9px] text-muted-foreground font-mono">{trail.resolvedAt}</div>}
            </div>
          </div>
        )}
        {trail.receiptIssued && (
          <div className="flex items-start gap-1.5">
            <ReceiptIcon className="w-2.5 h-2.5 text-emerald-600 mt-0.5 flex-shrink-0"/>
            <div>
              <div><span className="text-muted-foreground">Receipt issued:</span> <span className="font-mono font-medium">{trail.receiptNumber}</span></div>
              {trail.receiptIssuedAt && <div className="text-[9px] text-muted-foreground font-mono">{trail.receiptIssuedAt}</div>}
              {trail.receiptEmailSentAt && trail.receiptEmailSentTo && (
                <div className="text-[9px] text-emerald-700 flex items-center gap-1 mt-0.5">
                  <MailIcon className="w-2.5 h-2.5"/> Receipt email sent to <span className="font-mono">{trail.receiptEmailSentTo}</span> at <span className="font-mono">{trail.receiptEmailSentAt}</span>
                </div>
              )}
            </div>
          </div>
        )}
        {trail.recordedBy && (
          <div className="flex items-start gap-1.5">
            <FileTextIcon className="w-2.5 h-2.5 text-emerald-600 mt-0.5 flex-shrink-0"/>
            <div>
              <div><span className="text-muted-foreground">Recorded by:</span> <span className="font-medium">{trail.recordedBy}</span>{trail.recordedRole && <span className="text-muted-foreground text-[9px]"> ({trail.recordedRole})</span>}</div>
              {trail.recordedAt && <div className="text-[9px] text-muted-foreground font-mono">{trail.recordedAt}</div>}
            </div>
          </div>
        )}
        <div className="border-t pt-1 mt-1">
          <span className="text-muted-foreground">SOP Type:</span> <span className="font-medium">{SOP_TYPE_LABELS[trail.sopType]}</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* LEGEND BUTTON — (i) info button that opens a small legend    */
/* explaining each icon in the table — Change 3                 */
/* ============================================================ */
function LegendButton() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  /* §Change 3 — table icon button (replaces the blue (i) legend) and shows
     actual SVG icons from the ledger in a clean 2-column legend table. */
  const rows: { icon: JSX.Element; label: string; desc: string }[] = [
    { icon: <LockIcon className="w-3 h-3 text-gray-700"/>, label: 'Lock', desc: 'Record locked — pushed to Record Management' },
    { icon: <UnlockIcon className="w-3 h-3 text-emerald-600"/>, label: 'Unlock', desc: 'Decryption released by admin' },
    { icon: <ClockIcon className="w-3 h-3 text-blue-600"/>, label: 'Clock', desc: 'Tax exemption requested — receipt pending' },
    { icon: <CheckIcon className="w-3 h-3 text-emerald-600"/>, label: 'Checkmark', desc: 'Tax exemption receipt issued' },
    { icon: <CircleIcon className="w-3 h-3 text-muted-foreground"/>, label: 'Circle', desc: 'No tax exemption requested' },
    { icon: <RecurringIcon/>, label: 'Recurring', desc: 'Recurring donor' },
    { icon: <PIIIcon/>, label: 'Shield/Lock', desc: 'PII field — personally identifiable information' },
  ];
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={()=>setOpen(o=>!o)} title="Show icon legend (table of icons used in the ledger)" className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border rounded-md text-foreground border-gray-300 bg-white hover:bg-muted/40">
        <KeyIcon className="w-3.5 h-3.5"/> Legend
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 w-[26rem] border rounded-md bg-white shadow-lg">
          <div className="flex items-center justify-between border-b px-2.5 py-1.5">
            <span className="text-[11px] font-semibold flex items-center gap-1.5"><KeyIcon className="w-3 h-3"/> Icon Legend</span>
            <button onClick={()=>setOpen(false)} className="text-muted-foreground hover:text-foreground"><CloseIcon className="w-3 h-3"/></button>
          </div>
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left p-1.5 font-medium w-12">Icon</th>
                <th className="text-left p-1.5 font-medium w-24">Name</th>
                <th className="text-left p-1.5 font-medium">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.label} className="border-b last:border-0 hover:bg-muted/20">
                  <td className="p-1.5 text-center align-middle"><span className="inline-flex items-center justify-center">{r.icon}</span></td>
                  <td className="p-1.5 font-medium align-middle">{r.label}</td>
                  <td className="p-1.5 text-muted-foreground align-middle">{r.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* ONEUPTIME — FULL MONITORING UI (Change 1)                    */
/* Ported from wf-admin-dashboard.tsx. Renders the clickable    */
/* status bar + expandable dropdown with KPI bar, service list  */
/* with sparklines, per-service waterfall detail, and the       */
/* 90-day status overview dot matrix.                            */
/* ============================================================ */
function OneUptimeMonitoring() {
  const [uptimeOpen, setUptimeOpen] = useState(false);
  const [expandedApi, setExpandedApi] = useState<string | null>(null);
  const allOperational = apiServices.every(s => s.status === 'Operational');
  return (
    <div className="relative">
      <div
        className={`flex items-center gap-4 p-3 bg-muted/30 border rounded-lg cursor-pointer hover:bg-muted/40 transition-colors ${uptimeOpen ? 'ring-2 ring-blue-200' : ''}`}
        onClick={()=>setUptimeOpen(o=>!o)}
        title={uptimeOpen ? 'Collapse OneUptime monitoring' : 'Expand OneUptime monitoring'}
      >
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${allOperational ? 'bg-emerald-500' : 'bg-amber-500'}`}/>
          <span className="text-[10px] font-medium">
            {allOperational ? 'All Systems Operational' : 'Some Systems Degraded'}
          </span>
        </div>
        <span className="text-[9px] text-muted-foreground">GC002 — OneUptime-opensource</span>
        <div className="ml-auto flex gap-3 text-[9px] text-muted-foreground">
          <span>Uptime: 99.97%</span>
          <span>API Latency: 45ms</span>
          <span>Last incident: 14 days ago</span>
          <svg className={`w-4 h-4 transition-transform ${uptimeOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
        </div>
      </div>

      {uptimeOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-lg shadow-xl z-40 max-h-[70vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-sm font-bold">Monitoring — OneUptime</h3>
              <Badge variant="outline" className="text-[9px]">Last 30 min</Badge>
              <span className="text-[9px] text-muted-foreground">12 probes · global</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="text-[10px] h-7">Contact DigIT</Button>
              <Button variant="outline" size="sm" className="text-[10px] h-7">Manage</Button>
            </div>
          </div>

          {/* KPI Bar */}
          <div className="grid grid-cols-3 gap-3 p-4 border-b bg-muted/20">
            <div className="text-center">
              <div className="text-lg font-bold text-emerald-600">99.98%</div>
              <div className="text-[9px] text-muted-foreground">Overall Uptime (30d)</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold">184ms</div>
              <div className="text-[9px] text-muted-foreground">Avg Response</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-red-600">1</div>
              <div className="text-[9px] text-muted-foreground">Active Alerts</div>
            </div>
          </div>

          {/* Service List with Waterfall */}
          <div className="divide-y">
            {apiServices.map(svc => (
              <div key={svc.name}>
                <div
                  className="flex items-center gap-4 px-4 py-3 hover:bg-muted/20 cursor-pointer"
                  onClick={()=>setExpandedApi(expandedApi === svc.name ? null : svc.name)}
                >
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${svc.status === 'Operational' ? 'bg-emerald-500' : 'bg-amber-500'}`}/>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-medium truncate">{svc.name}</div>
                    <div className="text-[9px] text-muted-foreground">{svc.uptime} · {svc.latency}</div>
                  </div>
                  {/* Sparkline */}
                  <div className="flex items-end gap-px h-4 w-20">
                    {svc.sparkline.map((v, i) => (
                      <div
                        key={i}
                        className={`flex-1 rounded-sm ${v >= 95 ? 'bg-emerald-400' : v >= 80 ? 'bg-amber-400' : 'bg-red-400'}`}
                        style={{ height: `${v}%` }}
                      />
                    ))}
                  </div>
                  <Badge variant={svc.status === 'Operational' ? 'secondary' : 'outline'} className={`text-[8px] ${svc.status === 'Degraded' ? 'border-amber-300 text-amber-700' : ''}`}>
                    {svc.status}
                  </Badge>
                  <svg className={`w-4 h-4 text-muted-foreground transition-transform flex-shrink-0 ${expandedApi === svc.name ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                </div>

                {/* Expanded Waterfall Detail */}
                {expandedApi === svc.name && (
                  <div className="px-4 pb-4 border-t bg-muted/10">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                      <div>
                        <div className="text-[9px] text-muted-foreground">Uptime (30d)</div>
                        <div className="text-sm font-bold">{svc.uptime}</div>
                      </div>
                      <div>
                        <div className="text-[9px] text-muted-foreground">Current Latency</div>
                        <div className={`text-sm font-bold ${svc.status === 'Degraded' ? 'text-red-600' : ''}`}>{svc.latency}</div>
                      </div>
                      <div>
                        <div className="text-[9px] text-muted-foreground">p50 Latency</div>
                        <div className="text-sm font-semibold">{svc.status === 'Degraded' ? '2,847ms' : Math.round(parseInt(svc.latency) * 0.7) + 'ms'}</div>
                      </div>
                      <div>
                        <div className="text-[9px] text-muted-foreground">p95 Latency</div>
                        <div className={`text-sm font-semibold ${svc.status === 'Degraded' ? 'text-red-600' : ''}`}>{svc.status === 'Degraded' ? '4,891ms' : Math.round(parseInt(svc.latency) * 1.3) + 'ms'}</div>
                      </div>
                    </div>
                    {/* Response Time Chart */}
                    <div className="mt-3 border rounded-lg p-3 bg-white">
                      <div className="text-[9px] font-medium mb-2">Response Time — Last 30 minutes</div>
                      <div className="flex items-end gap-px h-16 w-full">
                        {svc.sparkline.concat(svc.sparkline).map((v, i) => (
                          <div
                            key={i}
                            className={`flex-1 rounded-sm min-w-0 ${v >= 95 ? 'bg-emerald-300' : v >= 80 ? 'bg-amber-300' : 'bg-red-400'}`}
                            style={{ height: `${Math.max(v / 5, 5)}%` }}
                          />
                        ))}
                      </div>
                      <div className="flex justify-between mt-1 text-[8px] text-muted-foreground">
                        <span>30 min ago</span>
                        <span>Now</span>
                      </div>
                    </div>
                    {svc.status === 'Degraded' && (
                      <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-lg text-[9px] text-red-800">
                        <strong>Alert:</strong> HTTP timeout &gt;5s detected from 4 of 12 global probes (Frankfurt, Virginia, Singapore, São Paulo). Incident auto-created. <span className="text-blue-600 underline cursor-pointer">View incident timeline</span>
                      </div>
                    )}
                    <div className="mt-2 flex gap-2">
                      <Button variant="outline" size="sm" className="text-[9px] h-7">View Logs</Button>
                      <Button variant="outline" size="sm" className="text-[9px] h-7">Run Diagnostics</Button>
                      <Button variant="outline" size="sm" className="text-[9px] h-7">Report to DigIT</Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Footer — 90-Day Status Overview dot matrix */}
          <div className="p-4 border-t bg-muted/10">
            <div className="text-[9px] font-medium mb-2">90-Day Status Overview</div>
            <div className="flex gap-1 flex-wrap">
              {Array.from({ length: 90 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-3 h-3 rounded-sm ${i === 72 ? 'bg-amber-400' : i === 73 ? 'bg-red-400' : 'bg-emerald-400'}`}
                  title={`Day ${i + 1}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-4 mt-2 text-[8px] text-muted-foreground">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-emerald-400"/> Operational</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-amber-400"/> Degraded</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-red-400"/> Down</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* FINANCE POOL DROPDOWN — header badge that opens a dropdown   */
/* showing transactions pending Finance validation — Change 8   */
/* ============================================================ */
function FinancePoolDropdown({
  financePoolTxns, recordPoolTxns, onOpen, open, setOpen, onBatchValidate, onBatchRecord, onValidateOne,
}: {
  financePoolTxns: { id: string; donor: string; amount: number; date: string }[];
  recordPoolTxns: { id: string; donor: string; amount: number; date: string }[];
  onOpen: () => void; open: boolean; setOpen: (v: boolean) => void;
  onBatchValidate: () => void; onBatchRecord: () => void; onValidateOne: (txnId: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [setOpen]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={()=>{ onOpen(); }} title="Finance pool — transactions pending Finance validation" className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border rounded-md text-amber-800 border-amber-300 bg-amber-50/60 hover:bg-amber-50">
        <PoolIcon className="w-3 h-3"/> Finance Pool
        <Badge variant="secondary" className="text-[10px] bg-amber-200 text-amber-900 border-0 ml-0.5">{financePoolTxns.length}</Badge>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 w-96 border rounded-md bg-white shadow-lg p-2 space-y-2">
          <div className="flex items-center justify-between border-b pb-1">
            <span className="text-[11px] font-semibold flex items-center gap-1.5"><PoolIcon className="w-3 h-3"/> Finance Pool</span>
            <button onClick={()=>setOpen(false)} className="text-muted-foreground hover:text-foreground"><CloseIcon className="w-3 h-3"/></button>
          </div>
          <div className="text-[10px] text-muted-foreground">Transactions pending Finance validation. Finance can validate one at a time or batch-validate all.</div>
          {financePoolTxns.length === 0 ? (
            <div className="border rounded p-2 text-center text-[11px] text-muted-foreground">No transactions in Finance pool.</div>
          ) : (
            <>
              <div className="max-h-48 overflow-y-auto border rounded">
                {financePoolTxns.map(t => (
                  <div key={t.id} className="flex items-center justify-between px-2 py-1 border-b text-[11px] hover:bg-muted/20">
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10px] truncate">{t.id}</div>
                      <div className="text-muted-foreground truncate">{t.donor} · {t.date} · RM {t.amount.toLocaleString()}</div>
                    </div>
                    <Button size="sm" variant="outline" className="text-[10px] h-6 ml-2 flex-shrink-0" onClick={()=>onValidateOne(t.id)} title="Validate this transaction">
                      <CheckIcon className="w-3 h-3 mr-0.5"/> Validate
                    </Button>
                  </div>
                ))}
              </div>
              <Button size="sm" className="text-[11px] h-7 w-full bg-emerald-600 hover:bg-emerald-700 text-white" onClick={onBatchValidate}>
                <CheckIcon className="w-3 h-3 mr-1"/> Batch Validate All ({financePoolTxns.length})
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* §Record Pool Dropdown — separate dropdown for transactions ready to
   be recorded. Per user spec: "in Task management add Record Pool next
   to finance pool." Sits next to the Finance Pool dropdown in the
   Filter card. Shows transactions pushed to the Record pool (via the
   RECORD step's "Push to Record Pool" button). User can batch-record
   all or record one at a time. */
function RecordPoolDropdown({
  recordPoolTxns, onOpen, open, setOpen, onBatchRecord, onRecordOne,
}: {
  recordPoolTxns: { id: string; donor: string; amount: number; date: string }[];
  onOpen: () => void; open: boolean; setOpen: (v: boolean) => void;
  onBatchRecord: () => void; onRecordOne: (txnId: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [setOpen]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={()=>{ onOpen(); }} title="Record pool — transactions ready to be recorded (finalised)" className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border rounded-md text-emerald-800 border-emerald-300 bg-emerald-50/60 hover:bg-emerald-50">
        <PoolIcon className="w-3 h-3"/> Record Pool
        <Badge variant="secondary" className="text-[10px] bg-emerald-200 text-emerald-900 border-0 ml-0.5">{recordPoolTxns.length}</Badge>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 w-96 border rounded-md bg-white shadow-lg p-2 space-y-2">
          <div className="flex items-center justify-between border-b pb-1">
            <span className="text-[11px] font-semibold flex items-center gap-1.5"><PoolIcon className="w-3 h-3"/> Record Pool</span>
            <button onClick={()=>setOpen(false)} className="text-muted-foreground hover:text-foreground"><CloseIcon className="w-3 h-3"/></button>
          </div>
          <div className="text-[10px] text-muted-foreground">Transactions ready to be recorded (finalised in the Ledger of Record). Record one at a time or batch-record all.</div>
          {recordPoolTxns.length === 0 ? (
            <div className="border rounded p-2 text-center text-[11px] text-muted-foreground">No transactions in Record pool.</div>
          ) : (
            <>
              <div className="max-h-48 overflow-y-auto border rounded">
                {recordPoolTxns.map(t => (
                  <div key={t.id} className="flex items-center justify-between px-2 py-1 border-b text-[11px] hover:bg-muted/20">
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10px] truncate">{t.id}</div>
                      <div className="text-muted-foreground truncate">{t.donor} · {t.date} · RM {t.amount.toLocaleString()}</div>
                    </div>
                    <Button size="sm" variant="outline" className="text-[10px] h-6 ml-2 flex-shrink-0" onClick={()=>onRecordOne(t.id)} title="Record this transaction (finalise + lock)">
                      <CheckIcon className="w-3 h-3 mr-0.5"/> Record
                    </Button>
                  </div>
                ))}
              </div>
              <Button size="sm" className="text-[11px] h-7 w-full bg-emerald-600 hover:bg-emerald-700 text-white" onClick={onBatchRecord}>
                <CheckIcon className="w-3 h-3 mr-1"/> Batch Record All ({recordPoolTxns.length})
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* BATCH REQUEST DROPDOWN — consolidates Verify Pool + Record    */
/* Pool + Post Receipt into a single dropdown per spec: "button  */
/* verify pool record pool should be better managed under one     */
/* term batch request. in it it should have the Record, Verify    */
/* and new Email Receipt."                                        */
/*                                                                 */
/* Each action is enabled/disabled based on the selected txns'    */
/* current SOP state:                                              */
/*   - Verify: enabled when ≥1 selected txn is still in VERIFY     */
/*     (unverified)                                                */
/*   - Record: enabled when ≥1 selected txn is verified + pending */
/*     record                                                     */
/*   - Post Receipt: enabled when ≥1 selected txn is in AUTHORISE */
/*     (type-02 with tax receipt)                                  */
/* ============================================================ */
function BatchRequestDropdown({
  selectedTxnIds,
  setSelectedTxnIds,
  donations,
  getOrCreateSOP,
  updateSOP,
  logActivityFor,
  role,
  recordPoolTxns,
  onOpenRecordPool,
  recordPoolOpen,
  setRecordPoolOpen,
  onBatchRecord,
  onRecordOne,
  issueReceipt,
  lockRecord,
}: {
  selectedTxnIds: Set<string>;
  setSelectedTxnIds: (s: Set<string>) => void;
  donations: Donation[];
  getOrCreateSOP: (d: Donation) => SOPState;
  updateSOP: (txnId: string, next: SOPState) => void;
  logActivityFor: (txnId: string, text: string) => void;
  role: Role;
  recordPoolTxns: { id: string; donor: string; amount: number; date: string }[];
  onOpenRecordPool: () => void;
  recordPoolOpen: boolean;
  setRecordPoolOpen: (b: boolean) => void;
  onBatchRecord: (ids: string[]) => void;
  onRecordOne: (id: string) => void;
  issueReceipt: (id: string) => void;
  lockRecord: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedTxns = donations.filter(d => selectedTxnIds.has(d.id));
  const verifyEligible = selectedTxns.filter(d => {
    const sop = getOrCreateSOP(d);
    const verifyStep = sop.steps.find(s => s.id === 'verify');
    return verifyStep && !verifyStep.completed;
  });
  const recordEligible = selectedTxns.filter(d => {
    const sop = getOrCreateSOP(d);
    const verifyStep = sop.steps.find(s => s.id === 'verify');
    const recordStep = sop.steps.find(s => s.id === 'record');
    const authoriseStep = sop.steps.find(s => s.id === 'authorise');
    return verifyStep?.completed && !recordStep?.completed && !authoriseStep;
  });
  const postReceiptEligible = selectedTxns.filter(d => {
    const sop = getOrCreateSOP(d);
    const authoriseStep = sop.steps.find(s => s.id === 'authorise');
    return authoriseStep && !authoriseStep.completed;
  });
  const count = selectedTxnIds.size;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={()=>setOpen(o=>!o)}
        className={`px-2.5 py-1 h-7 rounded-md text-[10px] border inline-flex items-center gap-1 font-medium transition-colors ${count > 0 ? 'border-emerald-400 text-emerald-700 bg-emerald-50/60 hover:bg-emerald-100' : 'border-gray-300 text-muted-foreground bg-muted/20 hover:bg-muted/40'}`}
        title="Batch actions: Verify / Record / Post Receipt"
      >
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        Batch Request {count > 0 && <Badge variant="secondary" className="text-[9px] ml-0.5 bg-emerald-100 text-emerald-700 border-0">{count}</Badge>}
        <svg className={`w-2.5 h-2.5 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 w-56 border rounded-md bg-white shadow-lg p-1.5">
          <div className="px-2 py-1 border-b text-[9px] text-muted-foreground uppercase tracking-wide">Batch actions ({count} selected)</div>
          {/* §Verify — enabled when ≥1 selected txn is still in VERIFY */}
          <button
            onClick={()=>{
              if (verifyEligible.length === 0) { alert(`None of the ${count} selected transaction(s) are in VERIFY — they're already verified.`); return; }
              verifyEligible.forEach(d => {
                const sop = getOrCreateSOP(d);
                const bankName = sop.type.startsWith('TAZU') ? 'Bank Islam' : 'CIMB';
                const ts = new Date().toLocaleString('en-MY',{hour12:false});
                updateSOP(d.id, {
                  ...sop,
                  verifySubstate: `${bankName} Auto-Verified`,
                  steps: sop.steps.map(s => s.id === 'verify' ? { ...s, completed: true, status: `Verified — ${bankName} auto-verified` } : s),
                  auditTrail: { ...(sop.auditTrail ?? { sopType: sop.type }), verifiedBy: `${bankName} Bank Pull`, verifiedAt: ts, verifiedRole: 'system' },
                });
                logActivityFor(d.id, `VERIFY batch-verified — ${bankName} bank deposit matched — by ${role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'sara.ahmad@utp.edu.my'} (${role})`);
              });
              alert(`Wireframe: ${verifyEligible.length} transaction(s) batch-verified.`);
              setSelectedTxnIds(new Set());
              setOpen(false);
            }}
            disabled={verifyEligible.length === 0}
            className={`w-full text-left px-2 py-1.5 text-[10px] flex items-center gap-1.5 ${verifyEligible.length === 0 ? 'text-muted-foreground cursor-not-allowed' : 'text-blue-700 hover:bg-blue-50'}`}
            title={`Verify ${verifyEligible.length} transaction(s) — enabled only when selected txns are still in VERIFY`}
          >
            <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
            Verify {verifyEligible.length > 0 && <Badge variant="secondary" className="text-[9px] ml-auto bg-blue-100 text-blue-700 border-0">{verifyEligible.length}</Badge>}
          </button>
          {/* §Record — enabled when ≥1 selected txn is verified + pending record (type-01) */}
          <button
            onClick={()=>{
              if (recordEligible.length === 0) { alert(`None of the ${count} selected transaction(s) are ready to record.`); return; }
              recordEligible.forEach(d => {
                issueReceipt(d.id);
                lockRecord(d.id);
                logActivityFor(d.id, `RECORD batch-completed via Batch Request — by ${role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'sara.ahmad@utp.edu.my'} (${role})`);
              });
              alert(`Wireframe: ${recordEligible.length} transaction(s) batch-recorded to LOR.`);
              setSelectedTxnIds(new Set());
              setOpen(false);
            }}
            disabled={recordEligible.length === 0}
            className={`w-full text-left px-2 py-1.5 text-[10px] flex items-center gap-1.5 ${recordEligible.length === 0 ? 'text-muted-foreground cursor-not-allowed' : 'text-emerald-700 hover:bg-emerald-50'}`}
            title={`Record ${recordEligible.length} transaction(s) — enabled only when selected txns are verified + pending record`}
          >
            <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>
            Record {recordEligible.length > 0 && <Badge variant="secondary" className="text-[9px] ml-auto bg-emerald-100 text-emerald-700 border-0">{recordEligible.length}</Badge>}
          </button>
          {/* §Post Receipt — enabled when ≥1 selected txn is in AUTHORISE (type-02) */}
          <button
            onClick={()=>{
              if (postReceiptEligible.length === 0) { alert(`None of the ${count} selected transaction(s) are in AUTHORISE — only type-02 (with tax receipt) transactions are eligible.`); return; }
              postReceiptEligible.forEach(d => {
                const sop = getOrCreateSOP(d);
                issueReceipt(d.id);
                // §Combined: issue receipt + complete RECORD (per spec — single action)
                const recordStep = sop.steps.find(s => s.id === 'record');
                if (recordStep && !recordStep.completed) {
                  lockRecord(d.id);
                }
                logActivityFor(d.id, `POST RECEIPT batch-completed via Batch Request — receipt emailed to donor + recorded to LOR — by ${role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'sara.ahmad@utp.edu.my'} (${role})`);
              });
              alert(`Wireframe: ${postReceiptEligible.length} receipt(s) batch-posted (emailed to donor + recorded to LOR).`);
              setSelectedTxnIds(new Set());
              setOpen(false);
            }}
            disabled={postReceiptEligible.length === 0}
            className={`w-full text-left px-2 py-1.5 text-[10px] flex items-center gap-1.5 ${postReceiptEligible.length === 0 ? 'text-muted-foreground cursor-not-allowed' : 'text-purple-700 hover:bg-purple-50'}`}
            title={`Post Receipt ${postReceiptEligible.length} transaction(s) — enabled only when selected txns are in AUTHORISE (type-02 with tax receipt)`}
          >
            <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 22-7z"/></svg>
            Post Receipt {postReceiptEligible.length > 0 && <Badge variant="secondary" className="text-[9px] ml-auto bg-purple-100 text-purple-700 border-0">{postReceiptEligible.length}</Badge>}
          </button>
          {/* §Record Pool (legacy) — open the existing RecordPoolDropdown for batch recording of already-pushed txns */}
          <div className="border-t mt-1 pt-1">
            <button
              onClick={()=>{ setOpen(false); setRecordPoolOpen(!recordPoolOpen); }}
              className="w-full text-left px-2 py-1.5 text-[10px] text-gray-700 hover:bg-muted/30 flex items-center gap-1.5"
              title={`Record Pool (${recordPoolTxns.length}) — batch-record already-pushed txns`}
            >
              <PoolIcon className="w-3 h-3 flex-shrink-0"/>
              Record Pool {recordPoolTxns.length > 0 && <Badge variant="secondary" className="text-[9px] ml-auto bg-emerald-100 text-emerald-700 border-0">{recordPoolTxns.length}</Badge>}
            </button>
          </div>
          {count === 0 && <p className="text-[9px] text-muted-foreground italic px-2 pt-1">Select rows via the checkbox column to enable batch actions.</p>}
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* EMAIL SIDE PANEL — opens an email in split-view with the      */
/* ledger table on the right — Change 7                          */
/* ============================================================ */
function EmailSidePanel({
  email, onClose, onLink, onPickUp, onMarkResolved, onMarkUnresolved, onToggleRead, onToggleFollowUp,
  onAssign, onUpdateNotes, onReply, onForward, onStatusChange, donations, role, staffList, splitMode,
}: {
  email: Email;
  onClose: () => void;
  onLink: (txnId: string) => void;
  onPickUp: () => void;
  onMarkResolved: () => void;
  onMarkUnresolved: () => void;
  onToggleRead: () => void;
  onToggleFollowUp: () => void;
  onAssign: (staffId: string) => void;
  onUpdateNotes: (notes: EmailNote[]) => void;
  onReply: (text: string) => void;
  onForward: (to: string) => void;
  onStatusChange: (s: MailStatus) => void;
  donations: Donation[];
  role: Role;
  staffList: { id: string; name: string }[];
  splitMode?: boolean;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [forwardOpen, setForwardOpen] = useState(false);
  const [forwardTo, setForwardTo] = useState('');
  const [noteText, setNoteText] = useState('');
  const [assignOpen, setAssignOpen] = useState(false);
  /* §Confirmation step state — mirrors Task Management's delegation UX.
     User selects a staff member, then a "Confirm assign to: X" button
     appears below the dropdown. Click confirms + assigns. */
  const [confirmAssign, setConfirmAssign] = useState<string | null>(null);
  const linkedTxn = email.linkedTxnId ? donations.find(d => d.id === email.linkedTxnId) : undefined;

  /* §Auto-suggest matching transactions based on:
     - Donor email address matching
     - Amount mentioned in email body matching a transaction
     - Campaign name mentioned */
  const suggestions = donations.filter(d => {
    if (email.linkedTxnId && d.id === email.linkedTxnId) return false;
    const emailTxt = `${email.from} ${email.body} ${email.subject}`.toLowerCase();
    const amountMatch = emailTxt.match(/rm\s*([0-9,]+)/i);
    const matchesEmail = d.email.toLowerCase() === email.from.toLowerCase();
    const matchesAmount = amountMatch && Number(amountMatch[1].replace(/,/g, '')) === d.amount;
    const matchesCampaign = emailTxt.includes(d.campaign.toLowerCase()) || emailTxt.includes(d.category.toLowerCase());
    const matchesDonor = email.fromName && email.fromName.toLowerCase().includes(d.donor.toLowerCase().split(' ')[0]);
    return matchesEmail || matchesAmount || matchesCampaign || matchesDonor;
  }).slice(0, 3);

  function addNote() {
    if (!noteText.trim()) return;
    const newNote: EmailNote = {
      id: 'note-' + Date.now(),
      author: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad',
      ts: new Date().toLocaleString('en-MY', { hour12: false }),
      text: noteText.trim(),
    };
    onUpdateNotes([...(email.notes ?? []), newNote]);
    setNoteText('');
  }
  function deleteNote(id: string) {
    onUpdateNotes((email.notes ?? []).filter(n => n.id !== id));
  }

  return (
    <Card className="border-dashed h-full flex flex-col">
      <CardHeader className="pb-2 border-b">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-sm">{email.subject}</CardTitle>
            <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1.5 flex-wrap">
              <MailIcon className="w-3 h-3"/>
              <span className="font-mono">{email.from}</span>
              {email.fromName && <span className="text-muted-foreground">({email.fromName})</span>}
              <span>·</span>
              <span>{email.date}</span>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1" title="Close email panel"><CloseIcon className="w-4 h-4"/></button>
        </div>
      </CardHeader>
      <CardContent className="p-3 flex-1 flex flex-col gap-2 overflow-y-auto" style={{ maxHeight: splitMode ? '60vh' : undefined }}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge variant="outline" className={`text-[10px] ${MAIL_STATUS_STYLES[email.status]}`}>{email.status}</Badge>
          {email.pickedUpBy && <Badge variant="outline" className="text-[10px]">Picked up: {email.pickedUpBy}</Badge>}
          {email.linkedTxnId && <Badge variant="outline" className="text-[10px] border-emerald-300 text-emerald-700 bg-emerald-50/60 inline-flex items-center gap-1"><LinkIcon className="w-2.5 h-2.5"/> Linked</Badge>}
          {email.hasReplied && <Badge variant="outline" className="text-[10px] border-blue-300 text-blue-700 bg-blue-50/60 inline-flex items-center gap-1"><ReplyIcon className="w-2.5 h-2.5"/> Replied</Badge>}
          {email.forwarded && <Badge variant="outline" className="text-[10px] border-purple-300 text-purple-700 bg-purple-50/60 inline-flex items-center gap-1"><ForwardIcon className="w-2.5 h-2.5"/> Forwarded</Badge>}
          <span className="ml-auto flex items-center gap-1">
            <button onClick={onToggleRead} title={email.read ? 'Mark as unread' : 'Mark as read'} className="text-muted-foreground hover:text-foreground inline-flex items-center">
              {email.read ? <EyeOffIcon className="w-3.5 h-3.5"/> : <EyeIcon className="w-3.5 h-3.5"/>}
            </button>
            <button onClick={onToggleFollowUp} title={email.followUp ? 'Remove follow-up flag' : 'Flag for follow-up'} className={`inline-flex items-center ${email.followUp ? 'text-amber-600' : 'text-muted-foreground hover:text-amber-600'}`}>
              <FlagIcon className="w-3.5 h-3.5"/>
            </button>
          </span>
        </div>

        {/* §Status changer — New → In Progress → Closed */}
        <div className="flex items-center gap-1 text-[10px]">
          <span className="text-muted-foreground">Status:</span>
          {(['New', 'In Progress', 'Resolved'] as MailStatus[]).map((s, i) => (
            <Fragment key={s}>
              {i > 0 && <ChevronRightIcon className="w-2 h-2 text-muted-foreground"/>}
              <button onClick={()=>onStatusChange(s)} className={`px-1.5 py-0.5 rounded border text-[9px] ${email.status === s ? 'bg-gray-700 text-white border-gray-700' : 'border-gray-300 text-muted-foreground hover:bg-muted/50'}`}>{s}</button>
            </Fragment>
          ))}
        </div>

        {/* §Delegate to Executive — standardised pattern (select →
            confirm → delegate). Mirrors the Task Management delegation
            pattern + the Manager Controls delegate pattern so the button
            label, dropdown header, footer text and confirm button all use
            the same wording across Fundraising Mail, Task Management and
            Ledger Details (Manager Controls).
            §If the email is linked to a payment, the workflow continues with
            the delegate on the payment side — the email stays in the shared
            pool (visible to all assignees) until it's marked Resolved. */}
        <div className="relative">
          <Button size="sm" variant="outline" className="text-[11px] h-7 w-full" onClick={()=>{ setAssignOpen(o=>!o); setConfirmAssign(null); }} title="Delegate this email to an Executive">
            <UserIcon className="w-3 h-3 mr-1"/> {email.assignee ? `Reassign (${email.assignee})` : 'Delegate'}
            {email.linkedTxnId && <span className="ml-1 text-[9px] text-emerald-700">· linked to payment — workflow continues</span>}
          </Button>
          {assignOpen && (
            <div className="absolute left-0 right-0 top-full mt-1 z-50 border rounded-md bg-white shadow-lg">
              {/* §Header row — standardised: “Select an Executive:” */}
              <div className="text-[10px] text-muted-foreground px-2 py-1 border-b bg-muted/30">
                {email.linkedTxnId
                  ? <>Email is linked to payment <span className="font-mono text-foreground">{email.linkedTxnId}</span>. Delegating to an Executive here continues the workflow on the payment side — the email stays in the shared pool.</>
                  : <>Select an Executive to delegate this email to. They will see it in their personal queue.</>}
              </div>
              {/* §Staff grid — 2 columns so all 5 staff are visible without scrolling.
                  This avoids the Mac-hidden-scrollbar issue. */}
              <div className="grid grid-cols-2 gap-px bg-muted/20 p-px">
                {email.assignee && (
                  <button onClick={()=>{ onAssign(''); setAssignOpen(false); setConfirmAssign(null); }} className="col-span-2 text-left px-2 py-1 hover:bg-muted/30 text-[11px] text-muted-foreground bg-muted/10 border-b border-muted/30">— Unassign —</button>
                )}
                {staffList.map(s => (
                  <button
                    key={s.id}
                    onClick={()=>setConfirmAssign(s.name)}
                    className={`text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] transition-colors ${confirmAssign === s.name ? 'bg-blue-50 ring-2 ring-blue-300' : 'bg-white'}`}
                  >
                    <div className="font-medium">{s.name}</div>
                    <div className="text-[10px] text-muted-foreground">{s.role}</div>
                  </button>
                ))}
              </div>
              {/* §Sticky confirm section — always visible at the bottom of the popup */}
              {confirmAssign ? (
                <div className="border-t bg-blue-50/60 p-2 space-y-1.5 sticky bottom-0">
                  <div className="text-[10px] text-blue-800 px-1">Confirm delegate to <strong className="text-foreground">{confirmAssign}</strong>?</div>
                  <Button size="sm" className="text-[11px] h-7 w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={()=>{
                    onAssign(confirmAssign);
                    setAssignOpen(false);
                    setConfirmAssign(null);
                  }}>
                    <svg className="w-3 h-3 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                    Confirm delegate to: {confirmAssign}
                  </Button>
                  <Button size="sm" variant="outline" className="text-[11px] h-7 w-full" onClick={()=>setConfirmAssign(null)}>Cancel</Button>
                </div>
              ) : (
                <div className="border-t bg-muted/30 px-2 py-1.5 text-[10px] text-muted-foreground sticky bottom-0">
                  Click an Executive to select, then confirm.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border rounded p-2 bg-gray-50/40 text-[11px] whitespace-pre-wrap">{email.body}</div>

        {/* Attachments */}
        {email.attachments && email.attachments.length > 0 && (
          <div className="border rounded p-2 bg-white space-y-1">
            <div className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide flex items-center gap-1.5"><PaperclipIcon className="w-3 h-3"/> Attachments ({email.attachments.length})</div>
            {email.attachments.map(a => (
              <div key={a.name} className="flex items-center justify-between text-[11px] border rounded px-2 py-1 bg-muted/10">
                <div className="flex items-center gap-1.5 min-w-0">
                  <FileTextIcon className="w-3 h-3 text-blue-600 flex-shrink-0"/>
                  <span className="truncate">{a.name}</span>
                  <span className="text-muted-foreground text-[10px]">({a.size})</span>
                </div>
                <Button size="sm" variant="ghost" className="text-[10px] h-6 px-1.5 flex-shrink-0" title="Download (mock)"><DownloadIcon className="w-3 h-3"/></Button>
              </div>
            ))}
          </div>
        )}

        {/* §Auto-suggest matching transactions */}
        {suggestions.length > 0 && !email.linkedTxnId && (
          <div className="border rounded p-2 bg-blue-50/40 border-blue-200 space-y-1.5">
            <div className="text-[10px] text-blue-800 font-semibold flex items-center gap-1.5"><SparklineIcon className="w-3 h-3"/> Suggested Transactions (auto-matched)</div>
            {suggestions.map(d => (
              <div key={d.id} className="flex items-center justify-between border rounded bg-white px-2 py-1 text-[11px]">
                <div className="min-w-0">
                  <div className="font-mono text-[10px]">{d.id}</div>
                  <div className="truncate">{d.donor} · RM {d.amount.toLocaleString()} · {d.date}</div>
                </div>
                <Button size="sm" className="text-[10px] h-6 flex-shrink-0" onClick={()=>onLink(d.id)} title="Link this email to this transaction">
                  <LinkIcon className="w-2.5 h-2.5 mr-0.5"/> Link
                </Button>
              </div>
            ))}
          </div>
        )}

        {linkedTxn && (
          <div className="border rounded p-2 bg-emerald-50/40 border-emerald-200 text-[11px]">
            <div className="text-[10px] text-emerald-800 font-semibold mb-0.5 flex items-center gap-1.5"><LinkIcon className="w-3 h-3"/> Linked Transaction</div>
            <div className="font-mono text-[10px]">{linkedTxn.id}</div>
            <div>{linkedTxn.donor} · RM {linkedTxn.amount.toLocaleString()} · {linkedTxn.date}</div>
            <div className="text-muted-foreground">{linkedTxn.category} · {linkedTxn.campaign}</div>
          </div>
        )}

        {/* Action buttons: Reply, Forward, Pick Up, Resolve.
            §The "Link to Transaction" button has been removed — linking is
            now done via (a) the auto-suggest Link buttons above for matching
            txns, or (b) clicking the expanded transaction row in the Task
            Management tab (mock drag-drop). */}
        <div className="flex gap-1.5 flex-wrap">
          <Button size="sm" variant="outline" className="text-[11px] h-7" onClick={()=>{ setReplyOpen(o=>!o); setForwardOpen(false); }} title="Reply to this email (inline)">
            <ReplyIcon className="w-3 h-3 mr-0.5"/> Reply
          </Button>
          <Button size="sm" variant="outline" className="text-[11px] h-7" onClick={()=>{ setForwardOpen(o=>!o); setReplyOpen(false); }} title="Forward this email to a colleague">
            <ForwardIcon className="w-3 h-3 mr-0.5"/> Forward
          </Button>
          {!email.pickedUpBy && (
            <Button size="sm" className="text-[11px] h-7 bg-blue-600 hover:bg-blue-700 text-white" onClick={onPickUp} title="Pick up this email from the shared pool">
              <UserIcon className="w-3 h-3 mr-0.5"/> Pick Up
            </Button>
          )}
        </div>

        {/* §Linking hint — shown when no txn is linked yet, guiding the user
            to either use the suggested matches above OR switch to Task
            Management and click an expanded transaction row (mock drag-drop). */}
        {!email.linkedTxnId && (
          <div className="border rounded-md p-1.5 bg-blue-50/50 border-blue-200 text-[10px] text-blue-800 flex items-start gap-1.5">
            <InfoIcon className="w-3 h-3 mt-0.5 flex-shrink-0"/>
            <span><strong>To link this email to a transaction:</strong> use the suggested matches above, or switch to <em>Task Management</em> and click an expanded transaction row. (Mock drag-drop.)</span>
          </div>
        )}

        {/* §Reply form — includes a "Generate standard reply" button that
            auto-fills the textarea with a context-aware templated reply.
            Templates are chosen based on email subject keywords: payment
            confirmation, donation receipt, refund request, general inquiry. */}
        {replyOpen && (
          <div className="border rounded p-2 bg-blue-50/40 space-y-1.5">
            <div className="text-[11px] font-semibold flex items-center gap-1.5"><ReplyIcon className="w-3 h-3"/> Reply to {email.from}</div>
            {/* §Generate Reply — context-aware template button row.
                Shows a few template chips that the user can pick from. */}
            <div className="border rounded-md p-1.5 bg-white space-y-1">
              <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                <SparklineIcon className="w-3 h-3"/>
                <span><strong>Generate standard reply</strong> — pick a template based on email context (auto-fills the textarea; you can edit before sending):</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(() => {
                  /* §Context-aware template chips — pick the most relevant
                     templates based on the email subject + body keywords. */
                  const ctx = `${email.subject} ${email.body}`.toLowerCase();
                  const isPayment = ctx.includes('payment') || ctx.includes('transfer') || ctx.includes('bank');
                  const isReceipt = ctx.includes('receipt') || ctx.includes('tax');
                  const isRefund = ctx.includes('refund') || ctx.includes('return');
                  const isStatus = ctx.includes('status') || ctx.includes('where') || ctx.includes('when');
                  const isThanks = ctx.includes('thank') || ctx.includes('appreciate');
                  const templates: { id: string; label: string; body: string }[] = [
                    {
                      id: 'ack',
                      label: 'Acknowledge + Investigate',
                      body: `Dear ${email.fromName ?? email.from.split('@')[0]},\n\nThank you for contacting UTP Donations. We have received your email regarding "${email.subject}" and are looking into it.\n\nOur team will respond with a detailed update within 1-2 business days. If you have any additional information to share in the meantime, please reply to this email.\n\nWarm regards,\nUTP Donations Team\nUniversiti Teknologi PETRONAS`,
                    },
                    {
                      id: 'payment',
                      label: 'Payment Confirmation',
                      body: `Dear ${email.fromName ?? email.from.split('@')[0]},\n\nThank you for your generous donation to UTP. We can confirm that your payment has been received and is currently being processed.\n\nDonor: ${email.fromName ?? email.from}\nReference: ${email.linkedTxnId ?? 'Pending verification'}\n\nA formal receipt will be issued once verification is complete. Please do not hesitate to contact us if you have any questions.\n\nWarm regards,\nUTP Donations Team`,
                    },
                    {
                      id: 'receipt',
                      label: 'Receipt Issued',
                      body: `Dear ${email.fromName ?? email.from.split('@')[0]},\n\nThank you for your donation. We are pleased to inform you that your tax-deductible receipt has been issued and is attached to this email.\n\nIf you have not received the attachment, please check your spam folder or contact us directly.\n\nWarm regards,\nUTP Donations Team`,
                    },
                    {
                      id: 'refund',
                      label: 'Refund Update',
                      body: `Dear ${email.fromName ?? email.from.split('@')[0]},\n\nThank you for your refund request. We have acknowledged your request and escalated it for Manager authorisation.\n\nRefunds typically take 5-7 business days to process once authorised. We will send a confirmation email once the refund has been initiated by our Finance team.\n\nWarm regards,\nUTP Donations Team`,
                    },
                    {
                      id: 'status',
                      label: 'Status Update',
                      body: `Dear ${email.fromName ?? email.from.split('@')[0]},\n\nThank you for reaching out. We have reviewed the status of your enquiry regarding "${email.subject}".\n\nYour case is currently in progress and we will provide a detailed response shortly. Please feel free to reply with any additional context that may help us resolve your enquiry faster.\n\nWarm regards,\nUTP Donations Team`,
                    },
                    {
                      id: 'thanks',
                      label: 'Thank-You Note',
                      body: `Dear ${email.fromName ?? email.from.split('@')[0]},\n\nOn behalf of Universiti Teknologi PETRONAS, thank you for your kind email and continued support. Your generosity helps us advance education, research, and student welfare.\n\nIf there is anything we can assist you with, please do not hesitate to reach out.\n\nWarm regards,\nUTP Donations Team`,
                    },
                  ];
                  /* §Sort the most relevant templates to the front */
                  const order: string[] = [];
                  if (isRefund) order.push('refund');
                  if (isPayment) order.push('payment');
                  if (isReceipt) order.push('receipt');
                  if (isStatus) order.push('status');
                  if (isThanks) order.push('thanks');
                  order.push('ack');
                  const sorted = Array.from(new Set([...order, ...templates.map(t=>t.id)]))
                    .map(id => templates.find(t => t.id === id)!)
                    .filter(Boolean);
                  return sorted.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={()=>setReplyText(t.body)}
                      className="text-[10px] px-2 py-1 border border-blue-300 bg-blue-50/60 text-blue-700 rounded hover:bg-blue-100 inline-flex items-center gap-1"
                      title={`Insert template: ${t.label}`}
                    >
                      <SparklineIcon className="w-2.5 h-2.5"/>
                      {t.label}
                    </button>
                  ));
                })()}
              </div>
              <p className="text-[9px] text-muted-foreground">Tip: templates are auto-suggested based on email keywords. Edit the generated text before sending.</p>
            </div>
            <Textarea value={replyText} onChange={e=>setReplyText(e.target.value)} className="text-[11px] min-h-[80px]" placeholder="Type your reply or click a template above to auto-fill..." disabled={false}/>
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" className="text-[11px] h-7 flex-1" onClick={()=>{ setReplyOpen(false); setReplyText(''); }}>Cancel</Button>
              <Button size="sm" className="text-[11px] h-7 flex-1 bg-blue-600 hover:bg-blue-700 text-white" disabled={!replyText.trim()} onClick={()=>{ onReply(replyText); setReplyOpen(false); setReplyText(''); }}>
                <SendIcon className="w-3 h-3 mr-0.5"/> Send Reply
              </Button>
            </div>
          </div>
        )}

        {/* Forward form */}
        {forwardOpen && (
          <div className="border rounded p-2 bg-purple-50/40 space-y-1.5">
            <div className="text-[11px] font-semibold flex items-center gap-1.5"><ForwardIcon className="w-3 h-3"/> Forward email</div>
            <Input type="text" value={forwardTo} onChange={e=>setForwardTo(e.target.value)} placeholder="Recipient email..." className="h-7 text-[11px]"/>
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" className="text-[11px] h-7 flex-1" onClick={()=>{ setForwardOpen(false); setForwardTo(''); }}>Cancel</Button>
              <Button size="sm" className="text-[11px] h-7 flex-1 bg-purple-600 hover:bg-purple-700 text-white" disabled={!forwardTo.trim()} onClick={()=>{ onForward(forwardTo); setForwardOpen(false); setForwardTo(''); }}>
                <SendIcon className="w-3 h-3 mr-0.5"/> Forward
              </Button>
            </div>
          </div>
        )}

        {/* Internal notes section */}
        <div className="border rounded p-2 bg-amber-50/40 space-y-1.5">
          <div className="text-[11px] font-semibold flex items-center gap-1.5"><FileTextIcon className="w-3 h-3"/> Internal Notes (staff only)</div>
          {(email.notes ?? []).length === 0 ? (
            <p className="text-[10px] text-muted-foreground">No internal notes yet.</p>
          ) : (
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {(email.notes ?? []).map(n => (
                <div key={n.id} className="border rounded bg-white px-2 py-1 text-[11px]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-medium text-[10px]">{n.author}</span>
                    <button onClick={()=>deleteNote(n.id)} title="Delete note" className="text-muted-foreground hover:text-red-600"><CloseIcon className="w-2.5 h-2.5"/></button>
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono">{n.ts}</div>
                  <div className="mt-0.5">{n.text}</div>
                </div>
              ))}
            </div>
          )}
          <Textarea value={noteText} onChange={e=>setNoteText(e.target.value)} className="text-[11px] min-h-[40px]" placeholder="Add an internal note (visible to staff only)..."/>
          <Button size="sm" variant="outline" className="text-[11px] h-7 w-full" onClick={addNote} disabled={!noteText.trim()}>
            <PlusIcon className="w-3 h-3 mr-0.5"/> Add Note
          </Button>
        </div>

        {/* Audit trail */}
        <div className="border rounded p-2 bg-gray-50/40 space-y-1">
          <div className="text-[11px] font-semibold flex items-center gap-1.5"><FileTextIcon className="w-3 h-3"/> Audit Trail</div>
          {(email.audit ?? []).length === 0 ? (
            <p className="text-[10px] text-muted-foreground">No audit entries.</p>
          ) : (
            <div className="space-y-0.5 text-[10px]">
              {(email.audit ?? []).map((a, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <span className="font-mono text-muted-foreground">{a.ts}</span>
                  <span>·</span>
                  <span className="font-medium">{a.by}</span>
                  <span>·</span>
                  <span>{a.action}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-1.5">
          {email.status !== 'Resolved' ? (
            <Button size="sm" variant="outline" className="text-[11px] h-7 flex-1" onClick={onMarkResolved} title="Mark this email as resolved">
              <CheckIcon className="w-3 h-3 mr-1"/> Resolve
            </Button>
          ) : (
            <Button size="sm" variant="outline" className="text-[11px] h-7 flex-1" onClick={onMarkUnresolved} title="Reopen this email as In Progress">
              <ReplyIcon className="w-3 h-3 mr-1"/> Reopen
            </Button>
          )}
        </div>
        <p className="text-[10px] text-muted-foreground text-center">Pool is shared — any {role} can pick up this email.</p>
      </CardContent>
    </Card>
  );
}

/* ============================================================ */
/* FUNDRAISING MAIL PANEL — full email inbox/pool tab           */
/* (Change 7)                                                   */
/* ============================================================ */

/* §Auto-categorise an email based on subject + body keywords.
   Categories match the donation categories so emails can be tagged
   using the same taxonomy as the ledger. Returns 'Uncategorised' if
   no keywords match. */
function autoCategorizeEmail(subject: string, body: string): string {
  const txt = `${subject} ${body}`.toLowerCase();
  const rules: { cat: string; keywords: string[] }[] = [
    { cat: 'Scholarships',     keywords: ['scholarship', 'merit', 'underprivileged', 'student scholarship'] },
    { cat: 'Academic Programs', keywords: ['academic', 'faculty', 'curriculum', 'adjunct', 'lecturer', 'petroleum engineering'] },
    { cat: 'Endowed Chairs',   keywords: ['endowed chair', 'chair in', 'chairholder'] },
    { cat: 'Research',         keywords: ['research', 'carbon capture', 'hydrogen', 'pilot plant', 'symposium'] },
    { cat: 'Student Affairs',  keywords: ['student wellness', 'counselling', 'cultural diversity', 'stem outreach', 'festival'] },
    { cat: 'Grants',           keywords: ['grant', 'travel grant', 'women in stem', 'seed grant'] },
    { cat: 'Library',          keywords: ['library', 'archives', 'digitisation', 'modernisation'] },
    { cat: 'Capital Projects', keywords: ['capital', 'laboratory building', 'refurbishment', 'facilities'] },
    { cat: 'Zakat',            keywords: ['zakat', 'asnaf', 'fitrah', 'tithes', 'amanah zakat', 'tazu'] },
  ];
  for (const r of rules) {
    if (r.keywords.some(k => txt.includes(k))) return r.cat;
  }
  /* §Special tags — refund, tax receipt, payment */
  if (txt.includes('refund')) return 'Refund Request';
  if (txt.includes('tax receipt') || txt.includes('tax exemption') || txt.includes('receipt')) return 'Tax Receipt';
  if (txt.includes('payment') || txt.includes('gateway') || txt.includes('bank transfer')) return 'Payment Issue';
  if (txt.includes('sponsorship') || txt.includes('corporate')) return 'Sponsorship';
  return 'Uncategorised';
}

function FundraisingMailPanel({
  emails, onOpen, role, onToggleRead, onToggleFollowUp, splitMode, onImportOutlook,
  onStatusChange, onAssign, onResolve, onMarkUnresolved, onUpdateNotes, onOpenWorkflowManager,
  staffList, donations,
}: {
  emails: Email[];
  onOpen: (email: Email) => void;
  role: Role;
  onToggleRead: (emailId: string) => void;
  onToggleFollowUp: (emailId: string) => void;
  splitMode?: boolean;
  onImportOutlook?: () => void;
  /* §Inline email management — per user spec: "add the email status,
     delegate, link suggestion, notes all in the expanded email read
     view with all this in the interface." */
  onStatusChange?: (emailId: string, status: MailStatus) => void;
  onAssign?: (emailId: string, staffName: string) => void;
  onResolve?: (emailId: string) => void;
  onMarkUnresolved?: (emailId: string) => void;
  onUpdateNotes?: (emailId: string, notes: EmailNote[]) => void;
  onOpenWorkflowManager?: () => void;
  staffList?: { id: string; name: string; role: string }[];
  donations?: Donation[];
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | MailStatus>('all');
  const [search, setSearch] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('all');
  /* §Category filter — lets the user filter emails by auto-detected
     category (tagged email by category). Mirrors the donation category
     taxonomy. */
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  /* §Inline-expansion state — when an email row is clicked, it expands
     inline (not in a modal popup) showing the full email content +
     action buttons. Per user spec: "The mailbox is not expand still
     modal pop up." */
  const [expandedEmailId, setExpandedEmailId] = useState<string | null>(null);
  /* §Inline delegate dropdown state — per email. Tracks which email's
     assign dropdown is open + the selected staff for confirmation. */
  const [assignDropdownEmailId, setAssignDropdownEmailId] = useState<string | null>(null);
  const [confirmAssignName, setConfirmAssignName] = useState<string | null>(null);
  /* §Inline notes text — per email. Tracks the note textarea content
     for the currently-selected email. */
  const [noteText, setNoteText] = useState('');

  /* §Compute auto-categorised category for each email (memoised by
     computing once per render — cheap since the email list is small). */
  const emailsWithCategory = emails.map(e => ({
    ...e,
    category: e.category ?? autoCategorizeEmail(e.subject, e.body),
  }));

  const campaigns = Array.from(new Set(emailsWithCategory.flatMap(e => {
    const m = e.body.match(/(?:to the|to)\s+([^\.]+?)(?:\s+(?:campaign|fund)|\.|$)/i);
    return m ? [m[1]] : [];
  })));
  const categories = Array.from(new Set(emailsWithCategory.map(e => e.category ?? 'Uncategorised'))).sort();

  const filtered = emailsWithCategory.filter(e => {
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${e.from} ${e.fromName ?? ''} ${e.subject} ${e.body}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (campaignFilter !== 'all' && !e.body.toLowerCase().includes(campaignFilter.toLowerCase())) return false;
    if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
    return true;
  });
  const counts = {
    New: emails.filter(e=>e.status==='New').length,
    'In Progress': emails.filter(e=>e.status==='In Progress').length,
    Linked: emails.filter(e=>e.status==='Linked').length,
    Resolved: emails.filter(e=>e.status==='Resolved').length,
  };
  /* §Category counts — how many emails in each category. */
  const categoryCounts: Record<string, number> = {};
  emailsWithCategory.forEach(e => {
    const c = e.category ?? 'Uncategorised';
    categoryCounts[c] = (categoryCounts[c] ?? 0) + 1;
  });

  /* §Mobile detection — if the screen is narrow, render only the
     essential elements (status filter chips, search, subject + sender).
     The user spec says: "if user is on mobile suggest the least amount
     of details to be shown or suggest user to push screen horizontally."
     For wireframe simplicity, we detect via window.matchMedia. */
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const statusBookmarks: { id: 'all' | MailStatus; label: string; count: number; color: string }[] = [
    { id: 'all',         label: 'All',         count: emails.length,       color: 'gray' },
    { id: 'New',         label: 'New',         count: counts.New,         color: 'blue' },
    { id: 'In Progress', label: 'In Progress', count: counts['In Progress'], color: 'amber' },
    { id: 'Linked',      label: 'Linked',      count: counts.Linked,      color: 'emerald' },
    { id: 'Resolved',    label: 'Resolved',    count: counts.Resolved,    color: 'gray' },
  ];
  const bookmarkColors: Record<string, string> = {
    gray: 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
    blue: 'border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100',
    amber: 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100',
    emerald: 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  };
  const bookmarkActiveColors: Record<string, string> = {
    gray: 'bg-gray-700 border-gray-700 text-white',
    blue: 'bg-blue-600 border-blue-600 text-white',
    amber: 'bg-amber-600 border-amber-600 text-white',
    emerald: 'bg-emerald-600 border-emerald-600 text-white',
  };

  return (
    <Card className="border-dashed">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <CardTitle className="text-sm flex items-center gap-1.5"><InboxIcon className="w-4 h-4"/> Fundraising Mail — Shared Inbox</CardTitle>
            <p className="text-[11px] text-muted-foreground">Donor emails awaiting action. Any {role} can pick up an email from this pool. Click an email to expand inline.</p>
          </div>
        </div>

        {/* §Mobile hint — show the user a banner if they're on mobile. */}
        {isMobile && (
          <div className="mt-2 bg-amber-50 border border-amber-300 rounded px-2 py-1.5 text-[10px] text-amber-800 flex items-start gap-1.5">
            <AlertTriangleIcon className="w-3 h-3 mt-0.5 flex-shrink-0"/>
            <span><strong>Mobile view.</strong> Showing minimal details. For the full donor email preview + audit trail, rotate your device to landscape or use a desktop screen.</span>
          </div>
        )}

        {/* §Status filter pills — horizontal, at the top. Per user spec:
            "the left horizontal category filter move it back to top button."
            The vertical bookmark sidebar has been removed; status filter
            is now horizontal pills in the toolbar. */}
        <div className="flex items-center gap-1.5 flex-wrap mt-2">
          {statusBookmarks.map(s => {
            const isActive = statusFilter === s.id;
            return (
              <button
                key={s.id}
                onClick={()=>setStatusFilter(s.id)}
                className={`px-2 py-1 text-[11px] rounded border transition-colors ${isActive ? bookmarkActiveColors[s.color] : bookmarkColors[s.color]}`}
                title={`${s.label} — ${s.count} email(s)`}
              >
                {s.label} <Badge variant="secondary" className={`ml-1 text-[10px] border-0 ${isActive ? 'bg-white/20 text-white' : 'bg-muted'}`}>{s.count}</Badge>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <div className="relative flex-1 min-w-[160px]">
            <SearchIcon className="w-3.5 h-3.5 text-muted-foreground absolute left-2 top-1.5"/>
            <Input type="text" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search sender, subject, body..." className="h-7 text-[11px] pl-7"/>
          </div>
          {campaigns.length > 0 && (
            <select value={campaignFilter} onChange={e=>setCampaignFilter(e.target.value)} className="h-7 text-[11px] border rounded-md px-2 bg-white" title="Filter by campaign">
              <option value="all">All Campaigns</option>
              {campaigns.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          {/* §Category filter — auto-detected from email subject + body
              keywords. Lets the user filter by tagged category, which
              mirrors the donation ledger taxonomy (Scholarships,
              Research, Zakat, etc.). */}
          <select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)} className="h-7 text-[11px] border rounded-md px-2 bg-white" title="Filter by auto-detected category">
            <option value="all">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c} ({categoryCounts[c] ?? 0})</option>)}
          </select>
          {/* §Import from Outlook (mock) — adds a mock email to the inbox. */}
          {onImportOutlook && (
            <Button size="sm" variant="outline" className="text-[11px] h-7 border-blue-400 text-blue-700 bg-blue-50/60 hover:bg-blue-100" onClick={onImportOutlook} title="Import an email from Outlook (mock — adds a sample email to the inbox)">
              <svg className="w-3 h-3 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              Import from Outlook
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0 border-t">
        {/* §Split view — email list on the LEFT, email read view on the RIGHT.
            §Per user spec: "Make it similar to the Split View email read in task management"
            — clicking an email shows the full read view on the right side (not a modal
            popup, not inline expansion). Both panels are page-height. */}
        <div className="flex">
          {/* §Email list — LEFT half of the split view. */}
          <div className="w-1/2 border-r min-w-0 flex flex-col" style={{ maxHeight: splitMode ? '55vh' : 'calc(100vh - 280px)', overflowY: 'auto' }}>
              {filtered.length === 0 ? (
                <div className="p-4 text-center text-[11px] text-muted-foreground">No emails in this view.</div>
              ) : (
                <div className="divide-y">
                  {filtered.map(e => {
                    const isExpanded = expandedEmailId === e.id;
                    return (
                      <div
                        key={e.id}
                        className={`text-left py-2 hover:bg-muted/20 flex items-stretch gap-0 cursor-pointer ${!e.read ? 'bg-blue-50/30' : ''} ${isExpanded ? 'bg-blue-50/60 border-l-4 border-l-blue-500' : ''}`}
                        onClick={()=>setExpandedEmailId(isExpanded ? null : e.id)}
                        title={isExpanded ? 'Click to collapse email' : 'Click to view email on the right'}
                      >
                        {/* §Left-side vertical tags — status + category. */}
                        <div className="flex items-stretch flex-shrink-0">
                          <div
                            className={`flex items-center justify-center px-1.5 text-[9px] font-semibold border-r-2 ${MAIL_STATUS_STYLES[e.status]} ${isExpanded ? 'border-r-blue-500' : ''}`}
                            style={{ writingMode: 'vertical-rl', textOrientation: 'mixed', minHeight: '64px', letterSpacing: '0.05em' }}
                            title={`Status: ${e.status}`}
                          >
                            {e.status}
                          </div>
                          {e.category && e.category !== 'Uncategorised' && (
                            <div
                              className="flex items-center justify-center px-1.5 text-[9px] font-semibold border-purple-300 bg-purple-50/60 text-purple-700 border-r-2"
                              style={{ writingMode: 'vertical-rl', textOrientation: 'mixed', minHeight: '64px', letterSpacing: '0.05em' }}
                              title={`Auto-tagged category: ${e.category}`}
                            >
                              {e.category}
                            </div>
                          )}
                        </div>
                        {/* §Email content — fills the rest of the row. */}
                        <div className="flex-1 min-w-0 px-2.5 flex flex-col justify-center">
                          <div className="flex items-center justify-between gap-2">
                            <div className={`text-[11px] truncate ${!e.read ? 'font-bold' : 'font-medium'}`}>{e.fromName ?? e.from}</div>
                            <div className="text-[10px] text-muted-foreground flex-shrink-0 font-mono">{e.date}</div>
                          </div>
                          <div className={`text-[11px] truncate ${!e.read ? 'font-bold' : 'font-medium'}`}>{e.subject}</div>
                          {!isMobile && <div className="text-[10px] text-muted-foreground truncate">{e.body}</div>}
                          <div className="flex items-center gap-1.5 mt-0.5 text-[9px] text-muted-foreground flex-wrap">
                            {!isMobile && <><MailIcon className="w-2.5 h-2.5"/> <span className="font-mono">{e.from}</span></>}
                            {e.pickedUpBy && <span>· picked up: {e.pickedUpBy}</span>}
                            {e.linkedTxnId && <span className="text-emerald-700">· linked</span>}
                            {e.attachments && e.attachments.length > 0 && <span className="inline-flex items-center gap-0.5"><PaperclipIcon className="w-2.5 h-2.5"/> {e.attachments.length}</span>}
                            {e.followUp && <span className="text-amber-600 inline-flex items-center gap-0.5"><FlagIcon className="w-2.5 h-2.5"/> follow-up</span>}
                            {e.hasReplied && <span className="text-blue-600">· replied</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 flex-shrink-0 pr-2" onClick={ev=>ev.stopPropagation()}>
                          <button onClick={()=>onToggleRead(e.id)} title={e.read ? 'Mark unread' : 'Mark read'} className="text-muted-foreground hover:text-foreground p-1">
                            {e.read ? <EyeOffIcon className="w-3 h-3"/> : <EyeIcon className="w-3 h-3"/>}
                          </button>
                          <button onClick={()=>onToggleFollowUp(e.id)} title={e.followUp ? 'Remove flag' : 'Flag for follow-up'} className={`p-1 ${e.followUp ? 'text-amber-600' : 'text-muted-foreground hover:text-amber-600'}`}>
                            <FlagIcon className="w-3 h-3"/>
                          </button>
                        </div>
                        {isExpanded
                          ? <ChevronDownIcon className="w-3 h-3 text-blue-600 flex-shrink-0 mt-1"/>
                          : <ChevronRightIcon className="w-3 h-3 text-muted-foreground flex-shrink-0 mt-1"/>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* §Email read view — RIGHT half of the split view. Shows the
                full email content (subject, from, body, attachments,
                action buttons) when an email is selected. */}
            <div className="w-1/2 min-w-0 flex flex-col" style={{ maxHeight: splitMode ? '55vh' : 'calc(100vh - 280px)' }}>
              {(() => {
                const e = filtered.find(em => em.id === expandedEmailId) ?? (filtered.length > 0 ? filtered[0] : undefined);
                if (!e) {
                  return (
                    <div className="flex-1 flex items-center justify-center text-[11px] text-muted-foreground p-4 text-center">
                      <div>
                        <MailIcon className="w-8 h-8 text-gray-300 mx-auto mb-2"/>
                        <p>Select an email from the left to view it here.</p>
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="flex-1 flex flex-col p-3 space-y-2 overflow-y-auto">
                    {/* §Email header — subject + from + date + close button */}
                    <div className="flex items-start justify-between gap-2 border-b pb-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-[12px] font-semibold truncate">{e.subject}</div>
                        <div className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1.5 flex-wrap font-mono">
                          <MailIcon className="w-3 h-3"/> {e.from}{e.fromName && <span className="text-foreground font-medium"> ({e.fromName})</span>}
                          <span>·</span>
                          <span>{e.date}</span>
                        </div>
                      </div>
                      <button onClick={()=>setExpandedEmailId(null)} className="text-muted-foreground hover:text-foreground p-1 flex-shrink-0" title="Close email read view">
                        <CloseIcon className="w-3.5 h-3.5"/>
                      </button>
                    </div>
                    {/* §Email body */}
                    <div className="border rounded p-2 bg-white text-[11px] whitespace-pre-wrap flex-1 min-h-0 overflow-y-auto">{e.body}</div>
                    {/* §Attachments */}
                    {e.attachments && e.attachments.length > 0 && (
                      <div className="border rounded p-2 bg-white space-y-1 flex-shrink-0">
                        <div className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide flex items-center gap-1.5"><PaperclipIcon className="w-3 h-3"/> Attachments ({e.attachments.length})</div>
                        {e.attachments.map(a => (
                          <div key={a.name} className="flex items-center justify-between text-[11px] border rounded px-2 py-1 bg-muted/10">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <FileTextIcon className="w-3 h-3 text-blue-600 flex-shrink-0"/>
                              <span className="truncate">{a.name}</span>
                              <span className="text-muted-foreground text-[10px]">({a.size})</span>
                            </div>
                            <Button size="sm" variant="ghost" className="text-[10px] h-6 px-1.5 flex-shrink-0" title="Download (mock)"><DownloadIcon className="w-3 h-3"/></Button>
                          </div>
                        ))}
                      </div>
                    )}
                    {/* §Action buttons — "Open Workflow Manager" replaces the
                        old "Open in Side Panel" button. Per user spec:
                        "open side panel button that opens the modal menu
                        email view I don't need that just change button to
                        open workflow manager." */}
                    <div className="flex gap-1.5 flex-wrap flex-shrink-0">
                      {onOpenWorkflowManager && (
                        <Button size="sm" className="text-[11px] h-7 bg-blue-600 hover:bg-blue-700 text-white" onClick={onOpenWorkflowManager} title="Open the Task Management / Workflow Manager tab">
                          <ArrowRightIcon className="w-3 h-3 mr-0.5"/> Open Workflow Manager
                        </Button>
                      )}
                      <Button size="sm" variant="outline" className="text-[11px] h-7" onClick={()=>onToggleRead(e.id)} title={e.read ? 'Mark as unread' : 'Mark as read'}>
                        {e.read ? <EyeOffIcon className="w-3 h-3 mr-0.5"/> : <EyeIcon className="w-3 h-3 mr-0.5"/>}
                        {e.read ? 'Mark unread' : 'Mark read'}
                      </Button>
                      <Button size="sm" variant="outline" className="text-[11px] h-7" onClick={()=>onToggleFollowUp(e.id)} title={e.followUp ? 'Remove follow-up flag' : 'Flag for follow-up'}>
                        <FlagIcon className="w-3 h-3 mr-0.5"/> {e.followUp ? 'Remove flag' : 'Flag'}
                      </Button>
                    </div>

                    {/* §Email status changer — inline in the read view.
                        Per user spec: "add the email status... in the
                        expanded email read view." */}
                    {onStatusChange && (
                      <div className="flex items-center gap-1 text-[10px] flex-shrink-0">
                        <span className="text-muted-foreground">Status:</span>
                        {(['New', 'In Progress', 'Resolved'] as MailStatus[]).map((s, i) => (
                          <Fragment key={s}>
                            {i > 0 && <ChevronRightIcon className="w-2 h-2 text-muted-foreground"/>}
                            <button onClick={()=>onStatusChange(e.id, s)} className={`px-1.5 py-0.5 rounded border text-[9px] ${e.status === s ? 'bg-gray-700 text-white border-gray-700' : 'border-gray-300 hover:bg-muted/50'}`}>{s}</button>
                          </Fragment>
                        ))}
                      </div>
                    )}

                    {/* §Delegate to Executive — standardised pattern
                        (select → confirm → delegate). Uses the mail version
                        dropdown as the standard so Fundraising Mail,
                        Task Management and Manager Controls all use the
                        same button label, dropdown header, footer text and
                        confirm button. */}
                    {onAssign && staffList && (
                      <div className="relative flex-shrink-0">
                        <Button size="sm" variant="outline" className="text-[11px] h-7 w-full" onClick={()=>{ setAssignDropdownEmailId(assignDropdownEmailId === e.id ? null : e.id); setConfirmAssignName(null); }} title="Delegate this email to an Executive">
                          <UserIcon className="w-3 h-3 mr-1"/> {e.assignee ? `Reassign (${e.assignee})` : 'Delegate'}
                          {e.linkedTxnId && <span className="ml-1 text-[9px] text-emerald-700">· linked to payment</span>}
                        </Button>
                        {assignDropdownEmailId === e.id && (
                          <div className="absolute left-0 right-0 top-full mt-1 z-50 border rounded-md bg-white shadow-lg">
                            <div className="text-[10px] text-muted-foreground px-2 py-1 border-b bg-muted/30">Select an Executive:</div>
                            <div className="grid grid-cols-2 gap-px bg-muted/20 p-px">
                              {e.assignee && (
                                <button onClick={()=>{ onAssign(e.id, ''); setAssignDropdownEmailId(null); setConfirmAssignName(null); }} className="col-span-2 text-left px-2 py-1 hover:bg-muted/30 text-[11px] text-muted-foreground bg-muted/10 border-b">— Unassign —</button>
                              )}
                              {staffList.map(s => (
                                <button key={s.id} onClick={()=>setConfirmAssignName(s.name)} className={`text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] transition-colors ${confirmAssignName === s.name ? 'bg-blue-50 ring-2 ring-blue-300' : 'bg-white'}`}>
                                  <div className="font-medium">{s.name}</div>
                                  <div className="text-[10px] text-muted-foreground">{s.role}</div>
                                </button>
                              ))}
                            </div>
                            {confirmAssignName ? (
                              <div className="border-t bg-blue-50/60 p-2 space-y-1.5 sticky bottom-0">
                                <div className="text-[10px] text-blue-800 px-1">Confirm delegate to <strong className="text-foreground">{confirmAssignName}</strong>?</div>
                                <Button size="sm" className="text-[11px] h-7 w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={()=>{ onAssign(e.id, confirmAssignName); setAssignDropdownEmailId(null); setConfirmAssignName(null); }}>
                                  <svg className="w-3 h-3 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                                  Confirm delegate to: {confirmAssignName}
                                </Button>
                                <Button size="sm" variant="outline" className="text-[11px] h-7 w-full" onClick={()=>setConfirmAssignName(null)}>Cancel</Button>
                              </div>
                            ) : (
                              <div className="border-t bg-muted/30 px-2 py-1.5 text-[10px] text-muted-foreground sticky bottom-0">Click an Executive to select, then confirm.</div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* §Link suggestion — shows auto-matched transactions.
                        Per user spec: "add... link suggestion... in the
                        expanded email read view." Also added to the ledger
                        email modal pop-up (LinkEmailSideBySideModal). */}
                    {donations && !e.linkedTxnId && (() => {
                      const emailTxt = `${e.from} ${e.body} ${e.subject}`.toLowerCase();
                      const amountMatch = emailTxt.match(/rm\s*([0-9,]+)/i);
                      const suggestions = donations.filter(d => {
                        const matchesEmail = d.email.toLowerCase() === e.from.toLowerCase();
                        const matchesAmount = amountMatch && Number(amountMatch[1].replace(/,/g, '')) === d.amount;
                        const matchesCampaign = emailTxt.includes(d.campaign.toLowerCase()) || emailTxt.includes(d.category.toLowerCase());
                        const matchesDonor = e.fromName && e.fromName.toLowerCase().includes(d.donor.toLowerCase().split(' ')[0]);
                        return matchesEmail || matchesAmount || matchesCampaign || matchesDonor;
                      }).slice(0, 3);
                      if (suggestions.length === 0) return null;
                      return (
                        <div className="border rounded p-1.5 bg-blue-50/40 border-blue-200 space-y-1 flex-shrink-0">
                          <div className="text-[10px] text-blue-800 font-semibold flex items-center gap-1"><SparklineIcon className="w-3 h-3"/> Suggested Transactions (auto-matched)</div>
                          {suggestions.map(d => (
                            <div key={d.id} className="flex items-center justify-between border rounded bg-white px-1.5 py-1 text-[10px]">
                              <div className="min-w-0">
                                <div className="font-mono text-[9px]">{d.id}</div>
                                <div className="truncate">{d.donor} · RM {d.amount.toLocaleString()} · {d.date}</div>
                              </div>
                              <button onClick={()=>onOpen(e)} className="text-[10px] px-1.5 py-0.5 border border-blue-300 bg-blue-600 text-white rounded hover:bg-blue-700 flex-shrink-0 ml-1" title="Open email modal to link this transaction">
                                <LinkIcon className="w-2.5 h-2.5 mr-0.5 inline"/> Link
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    {/* §Internal notes — inline in the read view. Uses
                        component-level noteText state. */}
                    {onUpdateNotes && (
                      <div className="border rounded p-1.5 bg-amber-50/40 space-y-1 flex-shrink-0">
                        <div className="text-[10px] font-semibold flex items-center gap-1"><FileTextIcon className="w-3 h-3"/> Internal Notes ({(e.notes ?? []).length})</div>
                        {(e.notes ?? []).length > 0 && (
                          <div className="space-y-0.5 max-h-20 overflow-y-auto">
                            {(e.notes ?? []).map(n => (
                              <div key={n.id} className="border rounded bg-white px-1.5 py-0.5 text-[10px]">
                                <span className="font-medium text-[9px]">{n.author}</span>
                                <span className="text-[8px] text-muted-foreground font-mono ml-1">{n.ts}</span>
                                <div>{n.text}</div>
                              </div>
                            ))}
                          </div>
                        )}
                        <textarea value={noteText} onChange={ev=>setNoteText(ev.target.value)} className="w-full text-[10px] border rounded px-1.5 py-1 min-h-[30px] resize-none" placeholder="Add an internal note..."/>
                        <button
                          onClick={()=>{
                            if (!noteText.trim()) return;
                            const newNote: EmailNote = {
                              id: 'note-' + Date.now(),
                              author: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad',
                              ts: new Date().toLocaleString('en-MY', { hour12: false }),
                              text: noteText.trim(),
                            };
                            onUpdateNotes(e.id, [...(e.notes ?? []), newNote]);
                            setNoteText('');
                          }}
                          disabled={!noteText.trim()}
                          className="w-full text-[10px] px-1.5 py-0.5 border rounded bg-amber-600 text-white disabled:opacity-50"
                        >+ Add Note</button>
                      </div>
                    )}

                    {/* §Drop email here — drag-drop target + upload
                        .eml/.msg file. Per user spec: "drop email here
                        (drag drop on left or upload, upload .eml/.msg
                        file." Standardized with the LinkEmailSideBySideModal. */}
                    <div className="flex-shrink-0 space-y-1.5">
                      <div
                        className="border-2 border-dashed border-gray-400 rounded p-2 text-center text-[10px] text-muted-foreground cursor-pointer hover:bg-blue-50/40"
                        title="Drag an email from the left list OR from your local email client (.eml / .msg / Outlook) — OR click to upload"
                        onDragOver={(ev)=>{ ev.preventDefault(); ev.currentTarget.classList.add('border-blue-500','bg-blue-50'); }}
                        onDragLeave={(ev)=>{ ev.currentTarget.classList.remove('border-blue-500','bg-blue-50'); }}
                        onDrop={(ev)=>{ ev.preventDefault(); ev.currentTarget.classList.remove('border-blue-500','bg-blue-50'); if (onImportOutlook) onImportOutlook(); }}
                        onClick={()=>{ if (onImportOutlook) onImportOutlook(); }}
                      >
                        <svg className="w-4 h-4 mx-auto mb-1 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                        Drop email here
                      </div>
                      <button
                        type="button"
                        onClick={()=>{ if (onImportOutlook) onImportOutlook(); }}
                        className="w-full text-left px-2 py-1 border border-gray-300 bg-white text-foreground rounded hover:bg-muted/30 text-[10px] flex items-center gap-1"
                        title="Upload an email file (.eml / .msg) from your computer"
                      >
                        <UploadIcon className="w-2.5 h-2.5"/> Upload .eml / .msg file
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
      </CardContent>
    </Card>
  );
}

/* ============================================================ */
/* LIVE TRANSACTIONS PANEL — Change 6                            */
/* Real-time donation session monitoring with pulsing live dot.  */
/* ============================================================ */
function stageBadge(stage: LiveTransaction['stage']) {
  const map: Record<LiveTransaction['stage'], { cls: string; label: string }> = {
    browsing:            { cls:'border-gray-300 text-gray-700 bg-gray-50',           label:'Browsing' },
    amount_selected:     { cls:'border-blue-300 text-blue-700 bg-blue-50',           label:'Amount selected' },
    details_entered:     { cls:'border-blue-300 text-blue-700 bg-blue-50',           label:'Details entered' },
    payment_pending:     { cls:'border-amber-300 text-amber-700 bg-amber-50',        label:'Payment pending' },
    payment_processing:  { cls:'border-amber-300 text-amber-700 bg-amber-50',        label:'Payment processing' },
    completed:           { cls:'border-emerald-300 text-emerald-700 bg-emerald-50',  label:'Completed' },
    failed:              { cls:'border-red-300 text-red-700 bg-red-50',               label:'Failed' },
    abandoned:           { cls:'border-gray-300 text-gray-500 bg-gray-50',            label:'Abandoned' },
  };
  const v = map[stage];
  return <Badge variant="outline" className={`text-[10px] ${v.cls}`}>{v.label}</Badge>;
}

function LiveTransactionsPanel({
  txns, onOfferChatbot, onOpenChat, onDelegate,
}: {
  txns: LiveTransaction[];
  onOfferChatbot: (id: string) => void;
  onOpenChat: (id: string) => void;
  onDelegate: (id: string, staffName: string) => void;
}) {
  return (
    <Card className="border-dashed border-amber-300 bg-amber-50/10">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <CardTitle className="text-sm flex items-center gap-1.5">
              {/* §Pulsing live dot — indicates real-time monitoring is active */}
              <span className="relative inline-flex items-center justify-center w-2.5 h-2.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75 animate-ping"/>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-600"/>
              </span>
              Live Transactions
            </CardTitle>
            <p className="text-[11px] text-muted-foreground">Real-time donation session monitoring — updates every 5 seconds (mock). Click "Open Chat" on any row to open a WhatsApp-style chat window (max 10 simultaneously).</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] border-emerald-300 text-emerald-700 bg-emerald-50/60 inline-flex items-center gap-1" title="Up to 10 chat windows can be open at a time">
              <ChatIcon className="w-2.5 h-2.5"/> Max 10 chats
            </Badge>
            <Badge variant="outline" className="text-[10px] border-amber-300 text-amber-700 bg-amber-50">{txns.length} active session{txns.length===1?'':'s'}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0 border-t">
        {txns.length === 0 ? (
          <div className="p-4 text-center text-[11px] text-muted-foreground">No live transactions right now.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] min-w-[820px]">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left p-2 font-medium">Session</th>
                  <th className="text-left p-2 font-medium">Donor</th>
                  <th className="text-left p-2 font-medium">Stage</th>
                  <th className="text-right p-2 font-medium">Amount</th>
                  <th className="text-center p-2 font-medium">Idle</th>
                  <th className="text-center p-2 font-medium">Server</th>
                  <th className="text-center p-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {txns.map(t => (
                  <tr key={t.id} className={`border-b hover:bg-muted/20 ${t.needsNudge ? 'bg-amber-50/40' : ''} ${t.stage === 'completed' ? 'bg-emerald-50/10' : ''} ${t.stage === 'failed' ? 'bg-red-50/10' : ''}`}>
                    <td className="p-2 font-mono text-[10px]">
                      <div>{t.sessionId}</div>
                      <div className="text-muted-foreground">started {t.startedAt}</div>
                    </td>
                    <td className="p-2">
                      <div className="font-medium">{t.donor}</div>
                      {t.campaign && <div className="text-muted-foreground text-[10px]">{t.campaign}</div>}
                    </td>
                    <td className="p-2">{stageBadge(t.stage)}</td>
                    <td className="p-2 text-right font-semibold">{t.amount ? `RM ${t.amount.toLocaleString()}` : '—'}</td>
                    <td className="p-2 text-center">
                      <div className={`font-mono text-[10px] ${t.secondsIdle > 60 ? 'text-amber-700' : 'text-muted-foreground'}`}>{t.lastActivity}</div>
                      {t.needsNudge && <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700 bg-amber-50 mt-0.5">Needs nudge</Badge>}
                    </td>
                    <td className="p-2 text-center">
                      <Badge variant="outline" className={`text-[10px] ${t.serverStatus==='Online'?'border-emerald-300 text-emerald-700 bg-emerald-50/60':'border-amber-300 text-amber-700 bg-amber-50/60'}`}>{t.serverStatus}</Badge>
                      {t.delegatedTo && <div className="text-[10px] text-muted-foreground mt-0.5">→ {t.delegatedTo}</div>}
                    </td>
                    <td className="p-2 text-center">
                      <div className="flex items-center justify-center gap-1 flex-wrap">
                        {/* §Open Chat button — always available (max 10
                            simultaneous windows). WhatsApp-style polling
                            chat with the donor. The chat window can also
                            be offered as a chatbot to the donor first. */}
                        {t.stage !== 'completed' && t.stage !== 'abandoned' && (
                          <Button size="sm" className="text-[10px] h-7 bg-emerald-600 hover:bg-emerald-700 text-white" onClick={()=>onOpenChat(t.id)} title="Open a chat window (max 10 simultaneously, WhatsApp-style polling)">
                            <ChatIcon className="w-3 h-3 mr-0.5"/> Open Chat
                          </Button>
                        )}
                        {t.needsNudge && !t.chatbotOffered && t.stage !== 'completed' && (
                          <Button size="sm" variant="outline" className="text-[10px] h-7" onClick={()=>onOfferChatbot(t.id)} title="Offer chatbot assistance (donor-side popup)">
                            <ChatIcon className="w-3 h-3 mr-0.5"/> Offer Chatbot
                          </Button>
                        )}
                        {t.stage !== 'completed' && t.stage !== 'abandoned' && (
                          <select
                            defaultValue=""
                            onChange={e=>{ if (e.target.value) onDelegate(t.id, e.target.value); e.target.value=''; }}
                            className="h-7 text-[10px] border rounded px-1 bg-white"
                            title="Delegate this session to a staff member"
                          >
                            <option value="" disabled>Delegate…</option>
                            {STAFF_MEMBERS.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                          </select>
                        )}
                        {t.delegatedTo && <Badge variant="outline" className="text-[9px] border-blue-300 text-blue-700">Delegated</Badge>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ============================================================ */
/* LIVE CHAT PANEL — single panel with up to 10 chats           */
/* simultaneously. The panel has a left sidebar listing all      */
/* active chat names — click a name to switch to that chat.     */
/* The active chat's messages + input render on the right.      */
/* Per user spec: "compile into one with names on left side    */
/* that can navigate between chats".                            */
/* ============================================================ */
function LiveChatWindowsPanel({
  openWindows, txns, onClose, onAssisted, onDonationAcquired,
}: {
  openWindows: string[];
  txns: LiveTransaction[];
  onClose: (id: string) => void;
  onAssisted: (id: string) => void;
  onDonationAcquired: (id: string) => void;
}) {
  /* §Active chat ID — which chat is currently displayed on the right.
      Defaults to the first open chat. */
  const [activeChatId, setActiveChatId] = useState<string | null>(openWindows[0] ?? null);
  /* §Keep activeChatId in sync with openWindows — if the active chat
      is closed, fall back to the first open chat. */
  useEffect(() => {
    if (openWindows.length === 0) { setActiveChatId(null); return; }
    if (!activeChatId || !openWindows.includes(activeChatId)) {
      setActiveChatId(openWindows[0]);
    }
  }, [openWindows, activeChatId]);

  /* §Draggable panel position — the user can drag the panel header to
      reposition the chat panel anywhere on the screen. Per user spec:
      "in the live window when the chats are open, enable the chat
      screen to be moved." Default position: bottom-right. */
  const [panelPos, setPanelPos] = useState<{ x: number; y: number }>({ x: -1, y: -1 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  function handleHeaderMouseDown(e: React.MouseEvent) {
    /* §Only start dragging if click was on the header (not on a button) */
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    const panel = (e.currentTarget.closest('[data-chat-panel]') as HTMLElement);
    if (panel) {
      const rect = panel.getBoundingClientRect();
      dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      /* §If not yet positioned (default state), set initial position
          based on current rect so dragging works from the start. */
      if (panelPos.x === -1 && panelPos.y === -1) {
        setPanelPos({ x: rect.left, y: rect.top });
      }
    }
    e.preventDefault();
  }

  useEffect(() => {
    if (!isDragging) return;
    function onMouseMove(ev: MouseEvent) {
      setPanelPos({ x: ev.clientX - dragOffset.current.x, y: ev.clientY - dragOffset.current.y });
    }
    function onMouseUp() { setIsDragging(false); }
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [isDragging]);

  if (openWindows.length === 0) return null;
  const activeTxn = activeChatId ? txns.find(t => t.id === activeChatId) : undefined;

  /* §Position style — if the user has dragged the panel, use absolute
      positioning at the drag location. Otherwise, use the default
      fixed bottom-right position. */
  const positionStyle: React.CSSProperties = panelPos.x >= 0 && panelPos.y >= 0
    ? { left: `${panelPos.x}px`, top: `${panelPos.y}px`, right: 'auto', bottom: 'auto' }
    : { right: '0.75rem', bottom: '0.75rem' };

  return (
    <div
      data-chat-panel
      className="fixed z-50 bg-white border rounded-lg shadow-2xl w-[420px] max-w-[calc(100vw-1.5rem)] flex flex-col pointer-events-auto"
      style={{ height: '480px', maxHeight: 'calc(100vh-1.5rem)', ...positionStyle }}
    >
      {/* §Panel header — total open chats + max 10 indicator + close-all.
          §This header is draggable — user can grab it to move the panel
          anywhere on the screen. Per user spec: "enable the chat screen
          to be moved." */}
      <div
        className="p-2 border-b bg-emerald-600 text-white flex items-center justify-between rounded-t-lg flex-shrink-0 cursor-move select-none"
        onMouseDown={handleHeaderMouseDown}
        title="Drag to move this chat panel"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0"><ChatIcon className="w-3.5 h-3.5"/></div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold truncate">Live Chat — {openWindows.length} active</div>
            <div className="text-[9px] text-emerald-100 truncate">Max 10 chats · WhatsApp-style polling · drag to move</div>
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {/* §Drag handle icon */}
          <svg className="w-3 h-3 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/></svg>
          <button onClick={()=>openWindows.forEach(id=>onClose(id))} className="text-white/80 hover:text-white text-[10px] px-1.5 py-0.5 border border-white/30 rounded hover:bg-white/10" title="Close all chat sessions">Close all</button>
        </div>
      </div>
      {/* §Two-column body: left sidebar (chat names) + right (active chat). */}
      <div className="flex-1 flex min-h-0">
        {/* §Left sidebar — chat names list. Click a name to switch to that chat. */}
        <div className="w-32 sm:w-36 border-r bg-muted/20 overflow-y-auto flex-shrink-0">
          {openWindows.map(id => {
            const txn = txns.find(t => t.id === id);
            if (!txn) return null;
            const isActive = id === activeChatId;
            return (
              <button
                key={id}
                onClick={()=>setActiveChatId(id)}
                className={`w-full text-left px-2 py-2 border-b transition-colors flex items-start gap-1.5 ${isActive ? 'bg-emerald-50 border-l-2 border-l-emerald-600' : 'hover:bg-muted/40 border-l-2 border-l-transparent'}`}
                title={`Switch to chat: ${txn.donor} (${txn.sessionId})`}
              >
                <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 text-[9px] font-bold">
                  {(txn.donor ?? '?').charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`text-[10px] truncate ${isActive ? 'font-bold text-emerald-800' : 'font-medium text-foreground'}`}>{txn.donor}</div>
                  <div className="text-[8px] text-muted-foreground truncate font-mono">{txn.sessionId}</div>
                  <div className="text-[8px] text-muted-foreground truncate">{txn.stage}</div>
                </div>
                <button
                  onClick={(e)=>{ e.stopPropagation(); onClose(id); }}
                  className="text-muted-foreground hover:text-red-600 text-[10px] flex-shrink-0"
                  title="Close this chat"
                >✕</button>
              </button>
            );
          })}
        </div>
        {/* §Right: active chat content (messages + input + actions). */}
        <div className="flex-1 min-w-0 flex flex-col">
          {activeTxn ? (
            <LiveChatWindowContent
              key={activeTxn.id}
              txn={activeTxn}
              onClose={()=>onClose(activeTxn.id)}
              onAssisted={()=>onAssisted(activeTxn.id)}
              onDonationAcquired={()=>onDonationAcquired(activeTxn.id)}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center text-[11px] text-muted-foreground">Select a chat from the sidebar.</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* §Single chat content — WhatsApp-style messages + action buttons +
   input. Mock donor replies on a 4-6 second interval to simulate
   polling. The `key` prop on this component (set by parent) forces
   re-mount when the user switches chats, so each chat keeps its own
   independent message history.
   §Per user spec: the initial message should be from the Fund Raising
   office — "Hi there, need a little assistance? A member of our Live
   Assistance team is available to help with your donation enquiry or
   guide you through the contribution process. {name} is here on the
   line to assist." Also includes an NPS score submission button. */
function LiveChatWindowContent({
  txn, onClose, onAssisted, onDonationAcquired,
}: {
  txn: LiveTransaction;
  onClose: () => void;
  onAssisted: () => void;
  onDonationAcquired: () => void;
}) {
  /* §Staff name — the Fund Raising office staff member assisting. */
  const staffName = 'Sara Ahmad';
  const [messages, setMessages] = useState<{role:'staff'|'donor'|'system';text:string;timestamp:string}[]>([
    { role:'system', text:`Chat session started for ${txn.sessionId}`, timestamp: new Date().toLocaleTimeString('en-MY',{hour12:false}) },
    /* §Initial message from the Fund Raising office — per user spec:
        "Hi there, need a little assistance? A member of our Live
        Assistance team is available to help with your donation enquiry
        or guide you through the contribution process. {name} is here
        on the line to assist." */
    { role:'staff', text:`Hi there, need a little assistance?\n\nA member of our Live Assistance team is available to help with your donation enquiry or guide you through the contribution process.\n\n${staffName} is here on the line to assist.`, timestamp: new Date().toLocaleTimeString('en-MY',{hour12:false}) },
    { role:'donor', text:`Hi, I'm trying to make a donation but the payment page seems stuck. Can you help?`, timestamp: new Date().toLocaleTimeString('en-MY',{hour12:false}) },
  ]);
  const [input, setInput] = useState('');
  /* §NPS score state — when the user clicks "Send NPS", show the
      score selector inline. Per user spec: "include a button to send
      NPS score on the chat window agent itself." */
  const [npsOpen, setNpsOpen] = useState(false);
  const [npsScore, setNpsScore] = useState<number | null>(null);
  const [npsSubmitted, setNpsSubmitted] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => { chatEndRef.current?.scrollIntoView({behavior:'smooth'}); }, [messages]);
  /* §Mock polling — every 4-6 seconds, donor sends a follow-up
     message (only if staff has sent at least one message AFTER the
     initial welcome and donor hasn't already sent a "thank you"). */
  useEffect(() => {
    const replies = [
      'Thank you! That helped. I will complete the payment now.',
      'OK, I will try refreshing the page.',
      'Would you like to switch to FPX instead?',
      'Let me check my bank account first.',
      'I have completed the payment — please confirm.',
    ];
    let replyIdx = 0;
    const interval = setInterval(() => {
      /* §Only poll if staff has sent more than just the initial
         welcome message (i.e., staff has sent at least 2 messages). */
      const staffMsgs = messages.filter(m => m.role === 'staff');
      if (staffMsgs.length < 2) return;
      if (messages.some(m => m.text.includes('Thank you'))) return;
      const next = replies[replyIdx % replies.length];
      replyIdx++;
      setMessages(prev => [...prev, {role:'donor', text: next, timestamp: new Date().toLocaleTimeString('en-MY',{hour12:false})}]);
    }, 4000 + Math.random() * 2000);
    return () => clearInterval(interval);
  }, [messages]);

  function send() {
    if (!input.trim()) return;
    const ts = new Date().toLocaleTimeString('en-MY',{hour12:false});
    setMessages(prev => [...prev, {role:'staff', text:input, timestamp:ts}]);
    setInput('');
  }

  function submitNps(score: number) {
    setNpsScore(score);
    setNpsSubmitted(true);
    const ts = new Date().toLocaleTimeString('en-MY',{hour12:false});
    setMessages(prev => [...prev, {role:'system', text:`Donor submitted NPS score: ${score}/10`, timestamp: ts}]);
  }

  return (
    <Fragment>
      {/* §Chat header — donor name + session + stage */}
      <div className="p-1.5 border-b bg-muted/30 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 text-[9px] font-bold">
            {(txn.donor ?? '?').charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold truncate">{txn.donor}</div>
            <div className="text-[9px] text-muted-foreground truncate font-mono">{txn.sessionId} · {txn.stage}</div>
          </div>
        </div>
        {/* §NPS button — opens the NPS score selector inline */}
        {!npsSubmitted && (
          <button
            onClick={()=>setNpsOpen(o=>!o)}
            className="text-[9px] px-1.5 py-0.5 border border-blue-300 bg-blue-50 text-blue-700 rounded hover:bg-blue-100 flex items-center gap-0.5 flex-shrink-0"
            title="Send NPS (Net Promoter Score) request to the donor"
          >
            <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 17 9 11 13 15 21 7"/><polyline points="14 7 21 7 21 14"/></svg>
            NPS
          </button>
        )}
      </div>
      {/* §NPS score selector — shown when npsOpen is true */}
      {npsOpen && !npsSubmitted && (
        <div className="p-2 border-b bg-blue-50/40 space-y-1.5 flex-shrink-0">
          <div className="text-[9px] font-medium text-blue-800">How likely are you to recommend UTP Giving to a friend or colleague? (0 = Not likely · 10 = Very likely)</div>
          <div className="flex items-center gap-0.5 flex-wrap">
            {Array.from({ length: 11 }, (_, i) => i).map(n => (
              <button
                key={n}
                onClick={()=>submitNps(n)}
                className={`w-5 h-5 rounded text-[9px] font-semibold transition-colors ${
                  npsScore === n ? 'bg-blue-600 text-white border-blue-600' :
                  n >= 9 ? 'border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50' :
                  n >= 7 ? 'border border-amber-300 bg-white text-amber-700 hover:bg-amber-50' :
                  'border border-red-300 bg-white text-red-700 hover:bg-red-50'
                }`}
                title={`Score ${n}`}
              >
                {n}
              </button>
            ))}
          </div>
          <button onClick={()=>setNpsOpen(false)} className="text-[9px] text-muted-foreground hover:text-foreground">Cancel</button>
        </div>
      )}
      {/* §NPS submitted confirmation */}
      {npsSubmitted && npsScore !== null && (
        <div className="p-1.5 border-b bg-emerald-50/60 text-[9px] text-emerald-700 flex items-center gap-1 flex-shrink-0">
          <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
          NPS submitted: {npsScore}/10
        </div>
      )}
      {/* §Messages */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5 bg-muted/10 min-h-0">
        {messages.map((m,i) => (
          <div key={i} className={`flex ${m.role==='staff'?'justify-end':m.role==='system'?'justify-center':'justify-start'}`}>
            {m.role === 'system' ? (
              <div className="text-[9px] text-muted-foreground italic px-1 py-0.5 text-center">{m.text}</div>
            ) : (
              <div className={`max-w-[85%] rounded-lg px-2 py-1 text-[10px] ${m.role==='staff'?'bg-emerald-600 text-white':'bg-white border'}`}>
                {/* §Staff avatar + name (only on first message of a run) */}
                {m.role === 'staff' && (i === 0 || messages[i-1].role !== 'staff') && (
                  <div className="text-[8px] text-emerald-100 mb-0.5 flex items-center gap-1">
                    <div className="w-3 h-3 rounded-full bg-white/20 flex items-center justify-center text-[7px] font-bold">{staffName.charAt(0)}</div>
                    {staffName} · Fund Raising Office
                  </div>
                )}
                <div className="whitespace-pre-wrap">{m.text}</div>
                <div className={`text-[8px] mt-0.5 ${m.role==='staff'?'text-emerald-100':'text-muted-foreground'}`}>{m.timestamp}</div>
              </div>
            )}
          </div>
        ))}
        <div ref={chatEndRef}/>
      </div>
      {/* §Action buttons */}
      <div className="p-1.5 border-t bg-muted/20 flex gap-1 flex-wrap flex-shrink-0">
        <button onClick={onAssisted} disabled={txn.assisted} className={`text-[9px] px-1.5 py-0.5 rounded border ${txn.assisted?'bg-emerald-600 text-white border-emerald-600':'border-gray-300 hover:bg-muted/40'}`}>
          {txn.assisted ? '✓ Assisted' : 'Mark Assisted'}
        </button>
        <button onClick={onDonationAcquired} disabled={txn.donationAcquired || !txn.assisted} className={`text-[9px] px-1.5 py-0.5 rounded border ${txn.donationAcquired?'bg-emerald-600 text-white border-emerald-600':'border-gray-300 hover:bg-muted/40'}`}>
          {txn.donationAcquired ? '✓ Acquired' : 'Acquired'}
        </button>
      </div>
      {/* §Input */}
      <div className="p-2 border-t flex gap-1 flex-shrink-0">
        <input
          value={input}
          onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>e.key==='Enter'&&send()}
          placeholder="Type a message..."
          className="flex-1 text-[10px] border rounded px-2 py-1 h-7 focus:outline-none focus:ring-1 focus:ring-emerald-300"
        />
        <button onClick={send} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded px-2 h-7 flex items-center justify-center" title="Send">
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg>
        </button>
      </div>
    </Fragment>
  );
}

/* ============================================================ */
/* STEP MORE INFO — collapsible panel under each SOP step.      */
/* Shows Shared Details (Manager → Executive) and a            */
/* "Request More Details" form (Executive → Manager).          */
/* Manager sees pending requests listed and can resolve them.   */
/* ============================================================ */
function StepMoreInfo({
  stepId, shared, pendingRequests, isManager, isOpen, onToggle,
  onAddShared, onRequestMore, onResolveRequest,
}: {
  stepId: SOPStepId;
  shared: string[];
  pendingRequests: DetailRequest[];
  isManager: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onAddShared: (text: string) => void;
  onRequestMore: (text: string) => void;
  onResolveRequest: (request: DetailRequest) => void;
}) {
  const [sharedText, setSharedText] = useState('');
  const [requestText, setRequestText] = useState('');
  const stepLabel = stepId.charAt(0).toUpperCase() + stepId.slice(1);
  return (
    <div className="ml-1">
      <button type="button" onClick={onToggle} className="text-[10px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1 py-0.5 px-1" title={isOpen ? 'Hide More Info' : 'Show More Info — shared details + request more details'}>
        {/* §Chevron: right-pointing (> ) when collapsed, down-pointing when expanded.
            Matches the row-expansion chevron convention so users instinctively
            know "click to expand" rather than the previous up/down rotation. */}
        {isOpen
          ? <ChevronDownIcon className="w-2.5 h-2.5 transition-transform"/>
          : <ChevronRightIcon className="w-2.5 h-2.5 transition-transform"/>} More Info
        {pendingRequests.length > 0 && (
          <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700 bg-amber-50 ml-0.5" title={`${pendingRequests.length} pending detail request(s) on the ${stepLabel} step`}>{pendingRequests.length} pending</Badge>
        )}
        {shared.length > 0 && (
          <Badge variant="outline" className="text-[9px] border-blue-300 text-blue-700 bg-blue-50 ml-0.5" title={`${shared.length} shared detail(s) on the ${stepLabel} step`}>{shared.length} shared</Badge>
        )}
      </button>
      {isOpen && (
        <div className="border rounded p-2 mt-1 bg-white space-y-2">
          {/* Shared Details — notes/evidence/screenshots the Manager has shared */}
          <div className="space-y-1">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5"><FileTextIcon className="w-2.5 h-2.5"/> Shared Details</div>
            {shared.length === 0 ? (
              <p className="text-[10px] text-muted-foreground italic">No shared details yet for the {stepLabel} step.</p>
            ) : (
              <ul className="space-y-0.5">
                {shared.map((d, i) => (
                  <li key={i} className="border-l-2 border-blue-300 pl-1.5 text-[11px]">{d}</li>
                ))}
              </ul>
            )}
            {isManager && (
              <div className="space-y-1">
                <Textarea value={sharedText} onChange={e=>setSharedText(e.target.value)} className="text-[10px] min-h-[36px]" placeholder="Add a shared detail (note / evidence / screenshot reference) for the Executive..."/>
                <Button size="sm" className="text-[10px] h-6 bg-blue-600 hover:bg-blue-700 text-white" disabled={!sharedText.trim()} onClick={()=>{ onAddShared(sharedText); setSharedText(''); }}>
                  <PlusIcon className="w-2.5 h-2.5 mr-0.5"/> Add Shared Detail
                </Button>
              </div>
            )}
          </div>

          {/* Request More Details — Executive → Manager */}
          {!isManager && (
            <div className="space-y-1 border-t pt-1.5">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5"><SendIcon className="w-2.5 h-2.5"/> Request More Details</div>
              <Textarea value={requestText} onChange={e=>setRequestText(e.target.value)} className="text-[10px] min-h-[36px]" placeholder="Send a request back to the Manager (e.g. need screenshot of payment gateway response)..."/>
              <Button size="sm" className="text-[10px] h-6 bg-amber-600 hover:bg-amber-700 text-white" disabled={!requestText.trim()} onClick={()=>{ onRequestMore(requestText); setRequestText(''); }}>
                <SendIcon className="w-2.5 h-2.5 mr-0.5"/> Request More Details
              </Button>
            </div>
          )}

          {/* Pending requests — Manager view */}
          {isManager && pendingRequests.length > 0 && (
            <div className="space-y-1 border-t pt-1.5">
              <div className="text-[10px] font-semibold text-amber-800 flex items-center gap-1.5"><AlertTriangleIcon className="w-2.5 h-2.5"/> Pending Detail Requests</div>
              {pendingRequests.map((r, i) => (
                <div key={i} className="border-l-2 border-amber-400 pl-1.5 text-[11px] space-y-0.5">
                  <div className="text-muted-foreground font-mono text-[9px]">{r.ts}</div>
                  <div>{r.text}</div>
                  <Button size="sm" variant="outline" className="text-[9px] h-5 px-1.5" onClick={()=>onResolveRequest(r)} title="Acknowledge this request (removes it from pending)">
                    <CheckIcon className="w-2.5 h-2.5 mr-0.5"/> Acknowledge
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* PII FIELD ROW — renders a single PII field with an eye icon  */
/* that indicates whether the Manager has released it. Released */
/* fields show unmasked + green eye; withheld fields show masked */
/* + gray eye + tooltip.                                        */
/* ============================================================ */
function maskAddress(addr: string): string {
  // Mask all but the first 4 chars + last 2 chars.
  if (addr.length <= 6) return '****';
  return addr.slice(0, 4) + '*'.repeat(Math.min(addr.length - 6, 12)) + addr.slice(-2);
}

function PIIFieldRow({ label, value, maskedValue, released, isManager }: {
  label: string;
  value: string;
  maskedValue: string;
  released: boolean;
  isManager: boolean;
}) {
  // §Manager always sees unmasked values (they're the PII controller).
  const showUnmasked = isManager || released;
  const tip = isManager
    ? `PII field — Manager view (always unmasked). ${released ? 'Released to assigned Executive.' : 'Withheld from Executive.'}`
    : released
      ? `PII field — released by Manager. Click decrypt in the toolbar to unmask.`
      : `Manager has not released this field`;
  return (
    <div className="flex items-center gap-1 min-w-0">
      <span className="text-muted-foreground flex-shrink-0">{label}:</span>
      <span className="truncate" title={showUnmasked ? `${label}: ${value}` : tip}>{showUnmasked ? value : maskedValue}</span>
      <span className={`flex-shrink-0 inline-flex items-center ${showUnmasked ? 'text-emerald-600' : 'text-gray-400'}`} title={tip}>
        {showUnmasked
          ? <EyeIcon className="w-3 h-3"/>
          : <EyeOffIcon className="w-3 h-3"/>}
      </span>
    </div>
  );
}

/* ============================================================ */
/* EMAIL MODAL — reusable full-screen overlay for email detail +  */
/* linked emails list. Replaces constrained side panel layout.    */
/* ============================================================ */
function EmailModal({
  open, onClose, children, title, subtitle, wide, fullHeight, noBodyPadding, inline,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  wide?: boolean;
  fullHeight?: boolean;
  noBodyPadding?: boolean;
  /* §inline — renders the modal as a regular inline div (not a
     fixed-position overlay). Used when the same layout needs to be
     embedded in a tab (e.g. Fundraising Mail) instead of popping up.
     Per user spec: "copy this email view as a whole (left and right)
     aside from the title link email- transaction id to the tab
     fundraising email." */
  inline?: boolean;
}) {
  useEffect(() => {
    if (!open || inline) return;
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose, inline]);
  if (!open) return null;

  /* §Inline mode — renders as a regular card (no fixed overlay, no
     backdrop, no scroll lock). Used by Fundraising Mail tab to embed
     the same layout as the LinkEmailSideBySideModal. */
  if (inline) {
    return (
      <div className={`bg-white border rounded-lg flex flex-col w-full ${fullHeight ? 'h-[calc(100vh-200px)]' : 'max-h-[92vh]'}`}>
        <div className="flex items-start justify-between gap-3 p-3 border-b flex-shrink-0">
          <div className="min-w-0">
            {title && <div className="text-sm font-semibold flex items-center gap-1.5 truncate">{title}</div>}
            {subtitle && <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{subtitle}</div>}
          </div>
          {onClose && (
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1.5 rounded hover:bg-muted/30 flex-shrink-0" title="Close">
              <CloseIcon className="w-4 h-4"/>
            </button>
          )}
        </div>
        <div className={`flex-1 overflow-hidden ${noBodyPadding ? '' : 'p-3'} ${fullHeight ? 'min-h-0' : 'overflow-y-auto'}`}>
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-stretch justify-center p-3 sm:p-6" role="dialog" aria-modal="true">
      {/* §Backdrop — click to close */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px]" onClick={onClose}/>
      {/* §Modal card — centered, scrollable */}
      <div
        className={`relative bg-white border rounded-lg shadow-2xl flex flex-col w-full ${wide ? 'max-w-5xl' : 'max-w-3xl'} ${fullHeight ? 'h-[90vh]' : 'max-h-[92vh]'}`}
        onClick={e=>e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 p-3 border-b flex-shrink-0">
          <div className="min-w-0">
            {title && <div className="text-sm font-semibold flex items-center gap-1.5 truncate">{title}</div>}
            {subtitle && <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1.5 rounded hover:bg-muted/30 flex-shrink-0" title="Close (Esc)">
            <CloseIcon className="w-4 h-4"/>
          </button>
        </div>
        <div className={`flex-1 overflow-hidden ${noBodyPadding ? '' : 'p-3'} ${fullHeight ? 'min-h-0' : 'overflow-y-auto'}`}>
          {children}
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* LINKED EMAILS MODAL — popup showing all emails linked to a    */
/* transaction. Replaces the inline expansion that was causing    */
/* the row to grow taller and break layout.                       */
/* ============================================================ */
function LinkedEmailsModal({
  open, onClose, donationId, linkedEmails, onOpenEmail, onUnlinkEmail, onLinkFromMailbox,
}: {
  open: boolean;
  onClose: () => void;
  donationId: string;
  linkedEmails: Email[];
  onOpenEmail: (email: Email) => void;
  onUnlinkEmail?: (emailId: string) => void;
  onLinkFromMailbox?: () => void;
}) {
  return (
    <EmailModal
      open={open}
      onClose={onClose}
      title={<Fragment><PaperclipIcon className="w-3.5 h-3.5"/> Linked Emails — {donationId}</Fragment>}
      subtitle={`${linkedEmails.length} email${linkedEmails.length === 1 ? '' : 's'} linked to this transaction. Click any email to open the full detail.`}
      wide
    >
      <div className="space-y-2">
        {linkedEmails.length === 0 ? (
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <MailIcon className="w-6 h-6 text-gray-400 mx-auto mb-2"/>
            <p className="text-[12px] text-muted-foreground">No emails linked to this transaction yet.</p>
            <p className="text-[11px] text-muted-foreground mt-1">Drag-drop an email from the Fundraising Mail tab, or click the button below to import from the shared mailbox.</p>
            {onLinkFromMailbox && (
              <Button size="sm" className="mt-3 text-[11px] h-7 bg-blue-600 hover:bg-blue-700 text-white" onClick={onLinkFromMailbox}>
                <InboxIcon className="w-3 h-3 mr-1"/> Open Shared Mailbox
              </Button>
            )}
          </div>
        ) : (
          <>
            {linkedEmails.map(e => (
              <div key={`modal-${e.id}`} role="button" tabIndex={0} onClick={()=>onOpenEmail(e)} onKeyDown={(ev)=>{ if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onOpenEmail(e); } }} className="w-full text-left border rounded-md p-2.5 hover:bg-blue-50/40 hover:border-blue-300 transition-colors flex items-start gap-2.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-300">
                <MailIcon className="w-3.5 h-3.5 mt-0.5 text-blue-600 flex-shrink-0"/>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`text-[12px] truncate ${!e.read ? 'font-bold' : 'font-medium'}`}>{e.subject}</div>
                    <div className="text-[10px] text-muted-foreground font-mono flex-shrink-0">{e.date}</div>
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">{e.fromName ?? e.from} · {e.from}</div>
                  <div className="text-[11px] text-muted-foreground truncate mt-0.5">{e.body}</div>
                  <div className="flex items-center gap-1.5 mt-1 text-[9px]">
                    <Badge variant="outline" className={`text-[9px] ${MAIL_STATUS_STYLES[e.status]}`}>{e.status}</Badge>
                    {e.attachments && e.attachments.length > 0 && <span className="inline-flex items-center gap-0.5 text-muted-foreground"><PaperclipIcon className="w-2.5 h-2.5"/> {e.attachments.length}</span>}
                    {e.hasReplied && <span className="text-blue-600">· replied</span>}
                  </div>
                </div>
                {onUnlinkEmail && (
                  <button
                    type="button"
                    onClick={(ev)=>{ ev.stopPropagation(); if (confirm('Unlink this email from the transaction?')) onUnlinkEmail(e.id); }}
                    className="text-[10px] text-muted-foreground hover:text-red-600 px-1.5 py-0.5 border rounded flex-shrink-0"
                    title="Unlink this email from the transaction"
                  >
                    Unlink
                  </button>
                )}
              </div>
            ))}
            {onLinkFromMailbox && (
              <div className="border-t pt-2 mt-2">
                <Button size="sm" variant="outline" className="text-[11px] h-7 w-full border-blue-400 text-blue-700 bg-blue-50/60 hover:bg-blue-100" onClick={onLinkFromMailbox}>
                  <InboxIcon className="w-3 h-3 mr-1"/> Link Another Email from Shared Mailbox
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </EmailModal>
  );
}

/* ============================================================ */
/* LINK EMAIL SIDE-BY-SIDE MODAL — opens when the user clicks   */
/* the mail icon on a transaction row. Shows the pool mail      */
/* (Fundraising Mail inbox) on the LEFT and the drag-drop       */
/* target for this transaction on the RIGHT. The user can      */
/* drag an email from the pool (left) and drop it onto the     */
/* target (right) to link it to the transaction.               */
/* Per user spec: "Do the pool mail side by side with the       */
/* drag drop for email link."                                   */
/* ============================================================ */
function LinkEmailSideBySideModal({
  open, onClose, donationId, donation, poolEmails, linkedEmails, onLinkEmail, onOpenEmail, onUnlinkEmail, onUploadFile,
  onStatusChange, onAssign, onUpdateNotes, staffList, role, donations, inline,
}: {
  open: boolean;
  onClose: () => void;
  donationId: string;
  donation: Donation | undefined;
  poolEmails: Email[];
  linkedEmails: Email[];
  onLinkEmail: (emailId: string) => void;
  onOpenEmail: (email: Email) => void;
  onUnlinkEmail?: (emailId: string) => void;
  onUploadFile?: () => void;
  onStatusChange?: (emailId: string, status: MailStatus) => void;
  onAssign?: (emailId: string, staffName: string) => void;
  onUpdateNotes?: (emailId: string, notes: EmailNote[]) => void;
  staffList?: { id: string; name: string; role: string }[];
  role?: Role;
  /* §Donations list — for auto-matching suggested transactions in the
     email read view. Per user spec: "take the Suggested Transactions
     (auto-matched) in tab fundraising mail add that to the mail icon
     modal email read view (right panel) in task manager." */
  donations?: Donation[];
  /* §inline — when true, renders as an inline panel (not a modal
     popup). Used by the Fundraising Mail tab to embed the same layout.
     Per user spec: "copy this email view as a whole (left and right)
     aside from the title link email- transaction id to the tab
     fundraising email." */
  inline?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MailStatus>('all');
  const [draggedEmailId, setDraggedEmailId] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  /* §selectedEmailId — when the user clicks an email in the pool (left),
     show its full read view on the right. Per user spec: "make the email
     read view here the current screenshot tax receipt request for
     endowed chair... which on read if relevant I can drag it to the
     right to link the email." */
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  /* §Inline delegate dropdown state — for the assign-to-staff feature
     in the email read view. Standardized with Fundraising Mail. */
  const [assignDropdownEmailId, setAssignDropdownEmailId] = useState<string | null>(null);
  const [confirmAssignName, setConfirmAssignName] = useState<string | null>(null);
  /* §Inline notes text — for the internal notes feature in the email
     read view. Standardized with Fundraising Mail. */
  const [noteText, setNoteText] = useState('');

  /* §Filter the pool emails by search + status. Exclude emails that
     are already linked to this transaction. */
  const filteredPoolEmails = poolEmails.filter(e => {
    if (linkedEmails.some(le => le.id === e.id)) return false;
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${e.from} ${e.fromName ?? ''} ${e.subject} ${e.body}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  function handleDrop(ev: React.DragEvent) {
    ev.preventDefault();
    setIsDragOver(false);
    const emailId = ev.dataTransfer.getData('text/emailId') || draggedEmailId;
    if (emailId) {
      onLinkEmail(emailId);
    }
    setDraggedEmailId(null);
  }

  function handleDragOver(ev: React.DragEvent) {
    ev.preventDefault();
    setIsDragOver(true);
  }

  function handleDragLeave() {
    setIsDragOver(false);
  }

  function handleEmailDragStart(ev: React.DragEvent, emailId: string) {
    ev.dataTransfer.setData('text/emailId', emailId);
    ev.dataTransfer.effectAllowed = 'link';
    setDraggedEmailId(emailId);
  }

  function handleEmailDragEnd() {
    setDraggedEmailId(null);
  }

  return (
    <EmailModal
      open={open}
      onClose={onClose}
      title={<Fragment><MailIcon className="w-3.5 h-3.5"/> {inline ? 'Fundraising Mail' : `Link Email — ${donationId}`}</Fragment>}
      subtitle={inline ? 'Donor emails awaiting action. Click an email to read it on the right. Drag to link or upload .eml/.msg.' : (donation ? `${donation.donor} · RM ${donation.amount.toLocaleString()} · ${donation.category}` : 'Drag an email from the pool (left) and drop it on the target (right) to link.')}
      wide
      fullHeight
      noBodyPadding
      inline={inline}
    >
      {/* §Two-column split view — page-height. Both panels expand to
          fill the modal body. Per user spec: "expand both of the view
          the Pool Mail Shared Inbox and Link to receipt to page
          height." */}
      <div className="flex h-full">
        {/* §LEFT side — Fundraising Mail (Pool mail inbox). Each email
            is draggable AND clickable to select (shows read view on
            the right). Per user spec: rename from "Pool Mail — Shared
            Inbox" to "Fundraising Mail". */}
        <div className="w-1/2 border-r min-w-0 flex flex-col">
          <div className="px-2 py-1.5 border-b bg-muted/30 flex items-center justify-between flex-shrink-0">
            <span className="text-[11px] font-semibold flex items-center gap-1.5"><InboxIcon className="w-3 h-3"/> Fundraising Mail</span>
            <Badge variant="secondary" className="text-[9px] border-0 bg-muted text-foreground">{filteredPoolEmails.length} available</Badge>
          </div>
          {/* §Search + status filter for the pool */}
          <div className="p-2 border-b space-y-1.5 flex-shrink-0">
            <div className="relative">
              <SearchIcon className="w-3 h-3 text-muted-foreground absolute left-1.5 top-1.5"/>
              <Input type="text" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search pool..." className="h-6 text-[10px] pl-6"/>
            </div>
            <div className="flex items-center gap-0.5">
              {(['all','New','In Progress','Linked','Resolved'] as const).map(s => (
                <button
                  key={s}
                  onClick={()=>setStatusFilter(s)}
                  className={`px-1.5 py-0.5 text-[9px] rounded border ${statusFilter===s?'bg-gray-700 text-white border-gray-700':'hover:bg-muted/50 border-gray-300 bg-white'}`}
                >
                  {s === 'all' ? 'All' : s}
                </button>
              ))}
            </div>
          </div>
          {/* §Email list — each email is draggable + clickable. */}
          <div className="flex-1 overflow-y-auto min-h-0">
            {filteredPoolEmails.length === 0 ? (
              <div className="p-4 text-center text-[10px] text-muted-foreground">No emails available in the pool. Try clearing the filter or import from Outlook.</div>
            ) : (
              <div className="divide-y">
                {filteredPoolEmails.map(e => (
                  <div
                    key={`pool-${e.id}`}
                    draggable
                    onDragStart={(ev)=>handleEmailDragStart(ev, e.id)}
                    onDragEnd={handleEmailDragEnd}
                    onClick={()=>setSelectedEmailId(e.id)}
                    className={`p-2 hover:bg-blue-50/40 cursor-grab active:cursor-grabbing flex items-start gap-1.5 text-[10px] ${draggedEmailId === e.id ? 'opacity-50' : ''} ${selectedEmailId === e.id ? 'bg-blue-50/60 border-l-2 border-l-blue-500' : ''}`}
                    title={`Click to view email on the right — OR drag this email to the right to link it to ${donationId}`}
                  >
                    {/* §Drag handle icon */}
                    <svg className="w-3 h-3 mt-0.5 text-muted-foreground flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/></svg>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <div className={`truncate ${!e.read ? 'font-bold' : 'font-medium'}`}>{e.fromName ?? e.from}</div>
                        <div className="text-[9px] text-muted-foreground font-mono flex-shrink-0">{e.date}</div>
                      </div>
                      <div className={`truncate ${!e.read ? 'font-bold' : 'font-medium'}`}>{e.subject}</div>
                      <div className="text-muted-foreground truncate">{e.body}</div>
                      <div className="flex items-center gap-1 mt-0.5 text-[8px]">
                        <Badge variant="outline" className={`text-[8px] ${MAIL_STATUS_STYLES[e.status]}`}>{e.status}</Badge>
                        {e.attachments && e.attachments.length > 0 && <span className="inline-flex items-center gap-0.5 text-muted-foreground"><PaperclipIcon className="w-2 h-2"/> {e.attachments.length}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* §RIGHT side — Email read view (top) + drag-drop target +
            linked emails list (bottom). Per user spec: "make the email
            read view here... in half screen view. which on read if
            relevant I can drag it to the right to link the email."
            So when the user clicks an email on the left, its full
            read view appears on the right (top). They can then drag
            it (or any email from the left) onto the drop target below
            to link it to this transaction. */}
        <div className="w-1/2 min-w-0 flex flex-col">
          {/* §Email read view (top half) — shows the selected email. */}
          <div className="flex-1 min-h-0 flex flex-col border-b">
            <div className="px-2 py-1.5 border-b bg-muted/30 flex items-center justify-between flex-shrink-0">
              <span className="text-[11px] font-semibold flex items-center gap-1.5"><MailIcon className="w-3 h-3"/> Email Read View</span>
              {selectedEmailId && (
                <Badge variant="secondary" className="text-[9px] border-0 bg-blue-100 text-blue-800">Selected</Badge>
              )}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-2">
              {(() => {
                const e = filteredPoolEmails.find(em => em.id === selectedEmailId) ?? (filteredPoolEmails.length > 0 ? filteredPoolEmails[0] : undefined);
                if (!e) {
                  return (
                    <div className="h-full flex items-center justify-center text-[10px] text-muted-foreground text-center p-4">
                      <div>
                        <MailIcon className="w-6 h-6 text-gray-300 mx-auto mb-2"/>
                        <p>Click an email from the pool on the left to read it here.</p>
                        <p className="text-[9px] mt-1">If relevant, drag it to the drop target below to link it.</p>
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="space-y-2">
                    <div className="border-b pb-1.5">
                      <div className="text-[11px] font-semibold">{e.subject}</div>
                      <div className="text-[9px] text-muted-foreground mt-0.5 flex items-center gap-1.5 flex-wrap font-mono">
                        <MailIcon className="w-2.5 h-2.5"/> {e.from}{e.fromName && <span className="text-foreground font-medium"> ({e.fromName})</span>}
                        <span>·</span>
                        <span>{e.date}</span>
                      </div>
                    </div>
                    <div className="border rounded p-2 bg-white text-[10px] whitespace-pre-wrap">{e.body}</div>
                    {e.attachments && e.attachments.length > 0 && (
                      <div className="border rounded p-1.5 bg-white space-y-1">
                        <div className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wide flex items-center gap-1"><PaperclipIcon className="w-2.5 h-2.5"/> Attachments ({e.attachments.length})</div>
                        {e.attachments.map(a => (
                          <div key={a.name} className="flex items-center justify-between text-[10px] border rounded px-1.5 py-0.5 bg-muted/10">
                            <div className="flex items-center gap-1 min-w-0">
                              <FileTextIcon className="w-2.5 h-2.5 text-blue-600 flex-shrink-0"/>
                              <span className="truncate">{a.name}</span>
                              <span className="text-muted-foreground text-[9px]">({a.size})</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {/* §"Drag to link" hint + button — only shown when
                        not inline (i.e. in Task Manager modal with a
                        specific transaction). When inline (Fundraising
                        Mail tab), this section is removed entirely.
                        Per user spec: "remove If this email is relevant
                        to a transaction, open the Workflow Manager to
                        link it" */}
                    {!inline && (
                      <div className="border rounded-md p-1.5 bg-blue-50/40 border-blue-200 text-[10px] text-blue-800 flex items-center gap-1.5">
                        <ArrowRightIcon className="w-3 h-3 flex-shrink-0"/>
                        <span>If this email is relevant to {donationId}, drag it to the drop target below — OR click the button:</span>
                        <button
                          type="button"
                          onClick={()=>onLinkEmail(e.id)}
                          className="ml-auto text-[10px] px-2 py-0.5 border border-blue-300 bg-blue-600 text-white rounded hover:bg-blue-700 flex-shrink-0"
                          title={`Link this email to ${donationId}`}
                        >
                          Link this email →
                        </button>
                      </div>
                    )}

                    {/* §Suggested Transactions (auto-matched) — per user
                        spec: "take the Suggested Transactions (auto-matched)
                        in tab fundraising mail add that to the mail icon
                        modal email read view (right panel) in task manager."
                        Shows transactions that match the email's sender,
                        amount, campaign, or donor name. Click "Link" to
                        link this email to that transaction. */}
                    {donations && !e.linkedTxnId && (() => {
                      const emailTxt = `${e.from} ${e.body} ${e.subject}`.toLowerCase();
                      const amountMatch = emailTxt.match(/rm\s*([0-9,]+)/i);
                      const suggestions = donations.filter(d => {
                        if (d.id === donationId) return false; /* §Exclude the current transaction */
                        const matchesEmail = d.email.toLowerCase() === e.from.toLowerCase();
                        const matchesAmount = amountMatch && Number(amountMatch[1].replace(/,/g, '')) === d.amount;
                        const matchesCampaign = emailTxt.includes(d.campaign.toLowerCase()) || emailTxt.includes(d.category.toLowerCase());
                        const matchesDonor = e.fromName && e.fromName.toLowerCase().includes(d.donor.toLowerCase().split(' ')[0]);
                        return matchesEmail || matchesAmount || matchesCampaign || matchesDonor;
                      }).slice(0, 3);
                      if (suggestions.length === 0) return null;
                      return (
                        <div className="border rounded p-1.5 bg-blue-50/40 border-blue-200 space-y-1">
                          <div className="text-[10px] text-blue-800 font-semibold flex items-center gap-1"><SparklineIcon className="w-3 h-3"/> Suggested Transactions (auto-matched)</div>
                          {suggestions.map(d => (
                            <div key={d.id} className="flex items-center justify-between border rounded bg-white px-1.5 py-1 text-[10px]">
                              <div className="min-w-0">
                                <div className="font-mono text-[9px]">{d.id}</div>
                                <div className="truncate">{d.donor} · RM {d.amount.toLocaleString()} · {d.date}</div>
                              </div>
                              <button onClick={()=>onLinkEmail(e.id)} className="text-[10px] px-1.5 py-0.5 border border-blue-300 bg-blue-600 text-white rounded hover:bg-blue-700 flex-shrink-0 ml-1" title={`Link this email to ${d.id}`}>
                                <LinkIcon className="w-2.5 h-2.5 mr-0.5 inline"/> Link
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    {/* §Email status changer — standardized with
                        Fundraising Mail. Per user spec: "and vice versa
                        in the task manager email icon on click modal
                        pool email." */}
                    {onStatusChange && (
                      <div className="flex items-center gap-1 text-[10px]">
                        <span className="text-muted-foreground">Status:</span>
                        {(['New', 'In Progress', 'Resolved'] as MailStatus[]).map((s, i) => (
                          <Fragment key={s}>
                            {i > 0 && <ChevronRightIcon className="w-2 h-2 text-muted-foreground"/>}
                            <button onClick={()=>onStatusChange(e.id, s)} className={`px-1.5 py-0.5 rounded border text-[9px] ${e.status === s ? 'bg-gray-700 text-white border-gray-700' : 'border-gray-300 hover:bg-muted/50'}`}>{s}</button>
                          </Fragment>
                        ))}
                      </div>
                    )}

                    {/* §Delegate to Executive — standardised with the
                        mail version dropdown (select → confirm →
                        delegate). */}
                    {onAssign && staffList && (
                      <div className="relative">
                        <Button size="sm" variant="outline" className="text-[10px] h-6 w-full" onClick={()=>{ setAssignDropdownEmailId(assignDropdownEmailId === e.id ? null : e.id); setConfirmAssignName(null); }} title="Delegate this email to an Executive">
                          <UserIcon className="w-2.5 h-2.5 mr-0.5"/> {e.assignee ? `Reassign (${e.assignee})` : 'Delegate'}
                        </Button>
                        {assignDropdownEmailId === e.id && (
                          <div className="absolute left-0 right-0 top-full mt-1 z-50 border rounded-md bg-white shadow-lg">
                            <div className="text-[9px] text-muted-foreground px-2 py-1 border-b bg-muted/30">Select an Executive:</div>
                            <div className="grid grid-cols-2 gap-px bg-muted/20 p-px">
                              {e.assignee && (
                                <button onClick={()=>{ onAssign(e.id, ''); setAssignDropdownEmailId(null); setConfirmAssignName(null); }} className="col-span-2 text-left px-2 py-1 hover:bg-muted/30 text-[10px] text-muted-foreground bg-muted/10 border-b">— Unassign —</button>
                              )}
                              {staffList.map(s => (
                                <button key={s.id} onClick={()=>setConfirmAssignName(s.name)} className={`text-left px-2 py-1 hover:bg-muted/30 text-[10px] transition-colors ${confirmAssignName === s.name ? 'bg-blue-50 ring-2 ring-blue-300' : 'bg-white'}`}>
                                  <div className="font-medium">{s.name}</div>
                                  <div className="text-[9px] text-muted-foreground">{s.role}</div>
                                </button>
                              ))}
                            </div>
                            {confirmAssignName ? (
                              <div className="border-t bg-blue-50/60 p-1.5 space-y-1 sticky bottom-0">
                                <div className="text-[9px] text-blue-800 px-1">Confirm delegate to <strong className="text-foreground">{confirmAssignName}</strong>?</div>
                                <button onClick={()=>{ onAssign(e.id, confirmAssignName); setAssignDropdownEmailId(null); setConfirmAssignName(null); }} className="w-full text-[10px] px-1.5 py-0.5 border border-blue-300 bg-blue-600 text-white rounded">Confirm delegate to: {confirmAssignName}</button>
                                <button onClick={()=>setConfirmAssignName(null)} className="w-full text-[10px] px-1.5 py-0.5 border rounded">Cancel</button>
                              </div>
                            ) : (
                              <div className="border-t bg-muted/30 px-2 py-1 text-[9px] text-muted-foreground sticky bottom-0">Click an Executive to select, then confirm.</div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* §Internal notes — standardized with Fundraising
                        Mail. */}
                    {onUpdateNotes && (
                      <div className="border rounded p-1.5 bg-amber-50/40 space-y-1">
                        <div className="text-[9px] font-semibold flex items-center gap-1"><FileTextIcon className="w-2.5 h-2.5"/> Internal Notes ({(e.notes ?? []).length})</div>
                        {(e.notes ?? []).length > 0 && (
                          <div className="space-y-0.5 max-h-16 overflow-y-auto">
                            {(e.notes ?? []).map(n => (
                              <div key={n.id} className="border rounded bg-white px-1.5 py-0.5 text-[9px]">
                                <span className="font-medium text-[8px]">{n.author}</span>
                                <span className="text-[7px] text-muted-foreground font-mono ml-1">{n.ts}</span>
                                <div>{n.text}</div>
                              </div>
                            ))}
                          </div>
                        )}
                        <textarea value={noteText} onChange={ev=>setNoteText(ev.target.value)} className="w-full text-[9px] border rounded px-1.5 py-1 min-h-[25px] resize-none" placeholder="Add an internal note..."/>
                        <button
                          onClick={()=>{
                            if (!noteText.trim()) return;
                            const newNote: EmailNote = {
                              id: 'note-' + Date.now(),
                              author: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad',
                              ts: new Date().toLocaleString('en-MY', { hour12: false }),
                              text: noteText.trim(),
                            };
                            onUpdateNotes(e.id, [...(e.notes ?? []), newNote]);
                            setNoteText('');
                          }}
                          disabled={!noteText.trim()}
                          className="w-full text-[9px] px-1.5 py-0.5 border rounded bg-amber-600 text-white disabled:opacity-50"
                        >+ Add Note</button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* §Drag-drop target + linked emails list (bottom) — shown in
              both inline (Fundraising Mail) and modal (Task Manager) modes.
              In inline mode, shows a drag-drop target for dropping external
              .eml files + upload button. In modal mode, also shows the
              linked emails list for the current transaction.
              Per user spec: "add the drag and drop from the email icon
              modal pop up in the task manager tab." */}
          <div className="flex-shrink-0 max-h-[40%] overflow-y-auto p-2 space-y-2">
            {/* §Drag-drop target */}
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={`border-2 border-dashed rounded-lg p-3 text-center transition-colors ${isDragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-400 bg-gray-50/40'}`}
            >
              <svg className={`w-6 h-6 mx-auto mb-1 ${isDragOver ? 'text-blue-500' : 'text-gray-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <div className={`text-[10px] font-medium ${isDragOver ? 'text-blue-700' : 'text-muted-foreground'}`}>
                {isDragOver ? 'Drop here →' : (inline ? 'Drop .eml / .msg file here' : 'Drop email here to link')}
              </div>
              <div className="text-[9px] text-muted-foreground mt-0.5">{inline ? 'Drag an email file from your computer, OR upload below.' : 'Drag from the pool on the left, OR upload a .eml/.msg file.'}</div>
            </div>

            {/* §Upload .eml / .msg file button */}
            {onUploadFile && (
              <button
                type="button"
                onClick={onUploadFile}
                className="w-full text-left px-2 py-1 border border-gray-300 bg-white text-foreground rounded hover:bg-muted/30 text-[10px] flex items-center gap-1.5"
                title="Upload an email file (.eml / .msg) from your computer"
              >
                <UploadIcon className="w-2.5 h-2.5"/> Upload .eml / .msg file
              </button>
            )}

            {/* §Linked emails list — only shown in modal mode (not inline) */}
            {!inline && (
            <div className="border-t pt-1.5">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Linked Emails ({linkedEmails.length})</div>
              {linkedEmails.length === 0 ? (
                <div className="text-[9px] text-muted-foreground italic px-1">No email linked yet.</div>
              ) : (
                <div className="space-y-1">
                  {linkedEmails.map(e => (
                    <div
                      key={`linked-modal-${e.id}`}
                      className="border rounded p-1 bg-blue-50/40 border-blue-200 text-[10px] flex items-start gap-1"
                    >
                      <MailIcon className="w-2.5 h-2.5 mt-0.5 text-blue-600 flex-shrink-0"/>
                      <button
                        type="button"
                        onClick={()=>onOpenEmail(e)}
                        className="flex-1 min-w-0 text-left hover:underline"
                        title="Open this email"
                      >
                        <div className="font-medium truncate">{e.subject}</div>
                        <div className="text-[9px] text-muted-foreground truncate">{e.from} · {e.date}</div>
                      </button>
                      {onUnlinkEmail && (
                        <button
                          type="button"
                          onClick={()=>{ if (confirm('Unlink this email from the transaction?')) onUnlinkEmail(e.id); }}
                          className="text-[9px] text-muted-foreground hover:text-red-600 px-1 border rounded flex-shrink-0"
                          title="Unlink this email"
                        >
                          Unlink
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}
          </div>
        </div>
      </div>
    </EmailModal>
  );
}

/* ============================================================ */
/* EXPANDED ROW — the in-place expansion of a transaction row.  */
/* ============================================================ */
function ExpandedRowContent({
  donation,
  sop,
  role,
  isLocked,
  onUpdateSOP,
  onLogActivity,
  onIssueReceipt,
  onProcessRefund,
  onLockRecord,
  onSaveProgress,
  onPushToFinance,
  onPushToRecord,
  linkedEmails,
  emails,
  onOpenEmail,
  delegateInfo,
  onDelegate,
  onApplyPII,
  piiReleasedFields,
  pendingDetailRequests,
  sharedDetails,
  stepMoreInfoOpen,
  onToggleStepMoreInfo,
  onAddSharedDetail,
  onRequestMoreDetails,
  onResolveDetailRequest,
  openEmailSubject,
  onLinkOpenEmail,
  onOpenLinkedEmailsModal,
  delegateWorkflowOn,
}: {
  donation: Donation;
  sop: SOPState;
  role: Role;
  isLocked: boolean;
  onUpdateSOP: (next: SOPState) => void;
  onLogActivity: (text: string) => void;
  onIssueReceipt: () => void;
  onProcessRefund: () => void;
  onLockRecord: () => void;
  onSaveProgress: () => void;
  onPushToFinance: () => void;
  onPushToRecord: () => void;
  linkedEmails: Email[];
  emails: Email[];
  onOpenEmail: (email: Email) => void;
  delegateInfo?: { delegatedTo?: string; piiReleasedFields: Set<PIIField> };
  onDelegate: (executiveName: string) => void;
  onApplyPII: (fields: Set<PIIField>) => void;
  piiReleasedFields: Set<PIIField>;
  pendingDetailRequests: DetailRequest[];
  sharedDetails: Partial<Record<SOPStepId, string[]>>;
  stepMoreInfoOpen: Set<SOPStepId>;
  onToggleStepMoreInfo: (stepId: SOPStepId) => void;
  onAddSharedDetail: (stepId: SOPStepId, text: string) => void;
  onRequestMoreDetails: (stepId: SOPStepId, text: string) => void;
  onResolveDetailRequest: (request: DetailRequest) => void;
  openEmailSubject?: string;
  onLinkOpenEmail?: () => void;
  onOpenLinkedEmailsModal?: () => void;
  delegateWorkflowOn: boolean;
}) {
  const [showServerStatus, setShowServerStatus] = useState(false);
  // §Bank Reconciliation panel — direct CIMB API pull. Toggles
  // alongside the legacy ServerStatusView; when both are open the
  // bank panel takes precedence (legacy is suppressed).
  const [showBankReconcile, setShowBankReconcile] = useState(true);
  const [delegateOpen, setDelegateOpen] = useState(false);
  const [confirmDelegate, setConfirmDelegate] = useState<string | null>(null);
  const [piiPanelOpen, setPiiPanelOpen] = useState(false);
  const [piiDraft, setPiiDraft] = useState<Set<PIIField>>(new Set(piiReleasedFields));
  // §Receipt upload state for the Post Receipt step. Per spec: "why all
  //   tax receipt for YUTP is preverifed in post" — the receipt is NOT
  //   pre-filled; staff must drag-drop upload it in the Post Receipt step
  //   before the "Post Receipt + Record to LOR" button is enabled.
  //   For YUTP, Finance uploads the tax exemption receipt; for TAZU,
  //   the staff uploads the Zakat receipt (moved from the contribution
  //   page per spec: "not in wf-contribution. it in wf-donation-ledger").
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptDragging, setReceiptDragging] = useState(false);
  const currentStepId = getCurrentStepId(sop);
  const isException = sop.type.endsWith('03');
  const isTaxReceipt = sop.type.endsWith('02');
  const isZakat = sop.type.startsWith('TAZU');
  const verifyStep = sop.steps.find(s => s.id === 'verify')!;
  const recordStep = sop.steps.find(s => s.id === 'record')!;
  const authoriseStep = sop.steps.find(s => s.id === 'authorise');
  const resolveStep = sop.steps.find(s => s.id === 'resolve');
  /* §When the gateway has FAILED, Finance verification / DigIT round-trip
     is OPTIONAL — the executive or manager can self-verify directly.
     This applies to both YUTP and TAZU. The rationale: a failed gateway
     transaction is already known-bad; no point asking Finance to confirm
     what the gateway already rejected. The user verifies the failure and
     chooses outcome B (refund) in the RESOLVE step. */
  const isGwFail = donation.gatewayStatus === 'Fail';
  const needsFinanceVerif = !isZakat && !isGwFail; // TAZU + GW-Fail skip Finance verification
  const financeValidated = isGwFail || sop.verifySubstate === 'Finance Validated' || !!sop.financeVerification.result || verifyStep.completed;
  /* §Change 10 — Manager-only Delegate + Release PII controls */
  const isManager = role === 'Manager';
  const executives = STAFF_MEMBERS.filter(s => s.role !== 'Compliance Officer');

  const currentUserEmail = role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'executive@utp.edu.my';
  const auditTrail: AuditTrail = sop.auditTrail ?? { sopType: sop.type };

  /* §VERIFY is initialized as already-completed in getOrCreateSOP (see
     line ~5060) — because the bank reconciliation (CIMB / Bank Islam)
     auto-matches the deposit BEFORE the txn appears in the ledger. No
     useEffect needed here; the user never sees a "Mark Verify Complete"
     button — they go straight to AUTHORISE (type-02) or RECORD (type-01)
     on row expand. Per spec: clicking a txn entry should not auto-skip
     VERIFY (which was the bug — the previous useEffect re-ran on every
     ExpandedRowContent mount, re-stamping the audit trail + causing the
     txn to flip back into the verify list). */

  function patchStep(stepId: SOPStepId, patch: Partial<SOPStep>) {
    if (isLocked) { alert('This record is locked and cannot be amended.'); return; }
    onUpdateSOP({ ...sop, steps: sop.steps.map(s => s.id === stepId ? { ...s, ...patch } : s) });
  }

  /* §Approval chain — Change 1. Clicking a step action updates the
     SOP state, moves the txn to the next tab automatically (because
     getTabForSOPState looks at the next incomplete step), and logs
     the action with timestamp + role. */
  function completeVerify() {
    if (isLocked) { alert('This record is locked and cannot be amended.'); return; }
    /* §Lean flow — VERIFY is auto-completed by the bank reconciliation
       pull (CIMB for YUTP, Bank Islam for TAZU). The "Mark Verify
       Complete" button is a no-op confirmation — the bank has already
       matched the deposit on partnerReferenceNo + amount + SUCCESS,
       so no manual Finance verification form, no Gateway FAILED
       self-verify, no SHARED DETAILS workflow is required. We just
       stamp the audit trail + flip the step status to "Verified". */
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const bankName = sop.type.startsWith('TAZU') ? 'Bank Islam' : 'CIMB';
    const verifyStatus = `Verified — ${bankName} auto-verified`;
    const verifySubstateLabel = `${bankName} Auto-Verified`;
    onUpdateSOP({
      ...sop,
      verifySubstate: verifySubstateLabel,
      steps: sop.steps.map(s => s.id === 'verify' ? { ...s, completed: true, status: verifyStatus } : s),
      auditTrail: { ...auditTrail, verifiedBy: currentUserEmail, verifiedAt: ts, verifiedRole: role },
    });
    onLogActivity(`VERIFY step completed — ${verifySubstateLabel} — by ${currentUserEmail} (${role})`);
  }

  function submitForAuthorisation() {
    if (isLocked) return;
    if (!authoriseStep) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    onUpdateSOP({
      ...sop,
      steps: sop.steps.map(s => s.id === 'authorise' ? { ...s, status: 'Submitted for authorisation', notes: s.notes || 'Submitted by ' + (role === 'Manager' ? 'Manager' : 'Executive') + ' at ' + ts } : s),
    });
    onLogActivity('Submitted for Manager authorisation (tax-deductible receipt) — txn moves to AUTHORISE tab');
  }

  function managerAuthorise() {
    if (isLocked) return;
    if (role !== 'Manager') { alert('Only Manager role can authorise.'); return; }
    if (!authoriseStep) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    onUpdateSOP({
      ...sop,
      steps: sop.steps.map(s => s.id === 'authorise' ? { ...s, status: 'Authorised', completed: true } : s),
      auditTrail: { ...auditTrail, authorisedBy: currentUserEmail, authorisedAt: ts, authorisedRole: role },
    });
    onLogActivity('Manager authorised tax-deductible receipt issuance — txn moves to RECORD tab');
  }

  function chooseResolutionOutcome(outcome: 'A_donation_retained' | 'B_refund_requested') {
    if (isLocked) return;
    if (!resolveStep) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    onUpdateSOP({
      ...sop,
      resolution: { ...sop.resolution, outcome, donorContactedAt: sop.resolution.donorContactedAt ?? ts },
      steps: sop.steps.map(s => {
        if (s.id === 'resolve') return { ...s, status: outcome === 'A_donation_retained' ? 'Donation retained' : 'Refund requested — submitted for authorisation' };
        return s;
      }),
    });
    onLogActivity(`Donor contacted. Outcome: ${outcome === 'A_donation_retained' ? 'A — Donation retained' : 'B — Refund requested'}`);
  }

  function completeResolve() {
    if (!resolveStep) return;
    if (!sop.resolution.outcome) { alert('Contact donor and choose a resolution outcome before completing RESOLVE.'); return; }
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    /* §Outcome A (donation retained) → issue receipt if tax receipt was
       requested, then mark resolve complete. The receipt is issued here
       so the donor receives the official tax-deductible receipt for the
       retained donation. Per user spec: "on resolve on cases where
       payment is retained the receipt is issued". */
    if (sop.resolution.outcome === 'A_donation_retained') {
      const shouldIssueReceipt = isTaxReceipt || donation.taxExemptionRequested;
      const receiptNo = shouldIssueReceipt ? `RCP-${donation.date.split('-')[0]}-${donation.id.split('-').slice(-1)[0]}` : donation.receipt;
      onUpdateSOP({
        ...sop,
        receiptIssued: shouldIssueReceipt,
        receiptNumber: receiptNo,
        receiptEmailSentAt: shouldIssueReceipt ? ts : undefined,
        steps: sop.steps.map(s => s.id === 'resolve' ? { ...s, completed: true, status: 'Resolved — donation retained' + (shouldIssueReceipt ? ' + receipt issued' : '') } : s),
        auditTrail: {
          ...auditTrail,
          resolvedBy: currentUserEmail, resolvedAt: ts, resolvedRole: role,
          receiptIssued: shouldIssueReceipt,
          receiptNumber: receiptNo,
          receiptIssuedAt: shouldIssueReceipt ? ts : undefined,
          receiptEmailSentAt: shouldIssueReceipt ? ts : undefined,
          receiptEmailSentTo: shouldIssueReceipt ? donation.email : undefined,
        },
      });
      onLogActivity(`RESOLVE step completed — donation retained${shouldIssueReceipt ? ' + receipt issued + emailed to donor' : ''}`);
      return;
    }
    /* §Outcome B (refund requested) — different handling for YUTP vs TAZU:
       - YUTP: raise a refund request to Finance. Finance processes the
         actual transfer back to the donor's original payment method.
       - TAZU: TAZU staff have direct access to the financial account and
         handle the transfer themselves. They just mark in the record that
         the transfer has been done. */
    if (sop.resolution.outcome === 'B_refund_requested') {
      if (role === 'Executive') {
        /* §Executive submits the refund request for Manager authorisation
           (same as before — both YUTP and TAZU executives submit). */
        onUpdateSOP({
          ...sop,
          steps: sop.steps.map(s => s.id === 'resolve' ? { ...s, status: 'Refund requested — awaiting Manager authorisation' } : s),
        });
        onLogActivity('Refund submitted for Manager authorisation');
        alert(`Refund request submitted. Manager authorisation required to complete the RESOLVE step.${!isZakat ? ' Finance will be notified to process the refund transfer.' : ' TAZU will process the transfer directly.'}`);
        return;
      }
      /* §Manager role — complete the resolve step and dispatch the refund
         to the appropriate channel. */
      if (isZakat) {
        /* §TAZU — Manager marks the transfer as done. TAZU has direct
           access to the financial account, so the manager just records
           that the transfer has been initiated/completed. Per user spec:
           "for tazu they can handle the transfer just to update the
           payment in record it has been transferred and done". */
        onUpdateSOP({
          ...sop,
          steps: sop.steps.map(s => s.id === 'resolve' ? { ...s, completed: true, status: 'Resolved — refund transferred (TAZU)' } : s),
          auditTrail: { ...auditTrail, resolvedBy: currentUserEmail, resolvedAt: ts, resolvedRole: role },
        });
        onLogActivity('RESOLVE step completed — refund transferred by TAZU Manager (direct account access)');
      } else {
        /* §YUTP — Manager raises a refund request to Finance. Finance
           processes the actual transfer back to the donor's original
           payment method (FPX/Card/Bank Transfer). Per user spec: "if
           the amount is returned raise request to finance to return
           amount for YUTP". */
        onUpdateSOP({
          ...sop,
          steps: sop.steps.map(s => s.id === 'resolve' ? { ...s, completed: true, status: 'Resolved — refund request raised to Finance' } : s),
          auditTrail: { ...auditTrail, resolvedBy: currentUserEmail, resolvedAt: ts, resolvedRole: role },
          /* §Track that a Finance refund request has been raised —
             Finance will pick this up from the Finance Pool. */
          pushedToFinanceAt: ts,
        });
        onLogActivity('RESOLVE step completed — refund request raised to Finance (YUTP). Finance will process the transfer back to the donor.');
      }
    }
  }

  function completeRecord() {
    if (isLocked) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const receiptNo = isTaxReceipt ? `RCP-${donation.date.split('-')[0]}-${donation.id.split('-').slice(-1)[0]}` : donation.receipt;
    onUpdateSOP({
      ...sop,
      receiptIssued: true,
      receiptNumber: receiptNo,
      recordedAt: ts,
      receiptEmailSentAt: isTaxReceipt ? ts : undefined,
      steps: sop.steps.map(s => s.id === 'record' ? { ...s, completed: true, status: 'Recorded' } : s),
      auditTrail: {
        ...auditTrail,
        receiptIssued: isTaxReceipt,
        receiptNumber: receiptNo,
        receiptIssuedAt: isTaxReceipt ? ts : undefined,
        receiptEmailSentAt: isTaxReceipt ? ts : undefined,
        receiptEmailSentTo: isTaxReceipt ? donation.email : undefined,
        recordedBy: currentUserEmail,
        recordedAt: ts,
        recordedRole: role,
      },
    });
    onLogActivity(`RECORD step completed — ${isTaxReceipt ? 'Receipt issued + emailed' : 'Posted to ledger'} (receipt ${receiptNo})`);
  }

  return (
    <div className="bg-muted/10 border-t px-3 py-3 space-y-2.5">
      {/* SOP type + step tracker */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className={`text-[10px] font-mono ${isZakat ? 'bg-amber-50 border-amber-300 text-amber-700' : 'bg-blue-50 border-blue-300 text-blue-700'}`}>{SOP_TYPE_LABELS[sop.type]}</Badge>
          {sop.steps.every(s => s.completed) && <Badge variant="secondary" className="text-[10px] bg-emerald-100 text-emerald-700 border-0"><CheckIcon className="w-2.5 h-2.5 mr-0.5 inline"/> Workflow complete</Badge>}
          {isLocked && <Badge variant="secondary" className="text-[10px] bg-gray-100 text-gray-700 border-0 inline-flex items-center gap-1"><LockIcon className="w-2.5 h-2.5"/> Locked</Badge>}
          {sop.savedAt && <Badge variant="outline" className="text-[10px] border-blue-300 text-blue-700 bg-blue-50/60 inline-flex items-center gap-1" title={`Saved at ${sop.savedAt}`}><SaveIcon className="w-2.5 h-2.5"/> Saved {sop.savedAt.split(' ')[0]}</Badge>}
        </div>
        <span className="text-[10px] text-muted-foreground">{sop.steps.filter(s=>s.completed).length} of {sop.steps.length} steps complete</span>
      </div>

      {/* §Step tracker + Audit trail card side-by-side when on RECORD step */}
      <div className={`flex gap-3 ${currentStepId === 'record' || sop.steps.every(s => s.completed) ? 'flex-col md:flex-row' : ''}`}>
        <div className={currentStepId === 'record' || sop.steps.every(s => s.completed) ? 'flex-1 min-w-0' : 'w-full'}>
          <SOPStepTracker steps={sop.steps} currentStepId={currentStepId}/>
        </div>
        {(currentStepId === 'record' || sop.steps.every(s => s.completed)) && (
          <div className="md:w-72 flex-shrink-0">
            <AuditTrailCard sop={sop} donation={donation} role={role}/>
          </div>
        )}
      </div>

      {/* §Link-to-open-email button — visible at the top of the expanded
          row when an email is open in the side panel. Mock drag-drop:
          click email → "Select a transaction to link" prompt (shown in
          the email side panel) → click here → linked. */}
      {openEmailSubject && onLinkOpenEmail && (
        <div className="border rounded-md p-1.5 bg-blue-50/60 border-blue-300 flex items-center gap-1.5">
          <LinkIcon className="w-3 h-3 text-blue-700 flex-shrink-0"/>
          <span className="text-[10px] text-blue-800 flex-1 min-w-0 truncate"><strong>Link to open email:</strong> {openEmailSubject}</span>
          <Button size="sm" className="text-[10px] h-6 bg-blue-600 hover:bg-blue-700 text-white flex-shrink-0" onClick={onLinkOpenEmail} title="Link the currently open email to this transaction (mock drag-drop)">
            <LinkIcon className="w-2.5 h-2.5 mr-0.5"/> Link
          </Button>
        </div>
      )}

      {/* Compact transaction facts — includes all 5 PII fields with eye icons.
          Per spec: the Gateway / Finance / Server status rows are NOT shown
          here (the bank API is the source of truth — only successful txns
          are recorded; the Bank Reconciliation chip + modal cover the
          verification display). Only the donor PII + amount / method /
          date / tax receipt status remain. */}
      <div className="border rounded-md p-2 bg-white">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-1 text-[10px]">
          <PIIFieldRow label="Donor" value={donation.donor} maskedValue={maskName(donation.donor)} released={piiReleasedFields.has('name')} isManager={isManager}/>
          <PIIFieldRow label="Email" value={donation.email} maskedValue={maskEmail(donation.email)} released={piiReleasedFields.has('email')} isManager={isManager}/>
          <PIIFieldRow label="Phone" value={donation.phone} maskedValue={maskPhone(donation.phone)} released={piiReleasedFields.has('phone')} isManager={isManager}/>
          <PIIFieldRow label="IC" value={donation.icNumber} maskedValue={maskIC(donation.icNumber)} released={piiReleasedFields.has('ic')} isManager={isManager}/>
          <div className="col-span-2 md:col-span-2"><PIIFieldRow label="Address" value={donation.address} maskedValue={maskAddress(donation.address)} released={piiReleasedFields.has('address')} isManager={isManager}/></div>
          <div><span className="text-muted-foreground">Amount:</span> <strong>RM {donation.amount.toLocaleString()}</strong></div>
          <div><span className="text-muted-foreground">Method:</span> {donation.method}</div>
          <div><span className="text-muted-foreground">Date:</span> {donation.date} {donation.time}HRS</div>
          <div><span className="text-muted-foreground">Bank:</span> {donation.isZakat ? 'Bank Islam' : 'CIMB'}</div>
          <div><span className="text-muted-foreground">Tax receipt:</span> {donation.taxExemptionRequested ? 'Yes (requested)' : 'No'}</div>
          <div className="col-span-2 md:col-span-2">
            <span className="text-muted-foreground">Verification:</span>{' '}
            <span className="text-emerald-700 font-medium">✓ {donation.isZakat ? 'Bank Islam' : 'CIMB'} auto-verified</span>
            <span className="text-muted-foreground text-[9px] ml-1 italic">(click chip on row for details)</span>
          </div>
        </div>
      </div>

      {/* §Manager Controls card REMOVED — per spec: "we have the gear
          icon next to the verify should some of these control go there
          instead. like the delegate and release PII." Both Delegate +
          Release PII are now items in the per-row gear icon menu (see
          the gear icon on the row's Action column). The "Flag for
          review" button is also redundant — covered by "Hold for review"
          in the same gear menu. */}

      {/* §Bank Reconciliation Panel + Lean Email Approval REMOVED from
          the expanded row. Per spec: "this part is good but I am
          wondering should it be in the open ledger or just in the main
          button auto verified modal pop-up? as to not clutter and
          redundancy to reverify verified transaction?"
          The polling / matched / escalation states + the Lean Email
          Approval's "Confirm & record to LOR" / "Flag for review"
          buttons all live ONLY in the BankReconciliationModal (opens on
          chip click). The expanded row stays lean — only the SOP step
          content (AUTHORISE / RECORD) + Add Note button at the bottom. */}

      {/* §Email-link popover removed from the expanded row — it now
          lives on the row-level mail button in the Payment Details cell.
          Per user spec: "this is to be on click at email icon on ledger
          not in under the manager control." The expanded row no longer
          duplicates the mail-icon popover. */}

      {/* §VERIFY step content — REMOVED from the expanded row.
          Per spec: "VERIFICATION — CIMB auto-verified in the payment
          ledger is not required." The chip on the row's Verification
          column + the BankReconciliationModal (opens on chip click)
          cover the verification display. The VERIFY step itself is
          auto-completed by the BankReconciliationPanel's match
          (handled via the auto-complete effect in ExpandedRowContent)
          so the user never sees a manual "Mark Verify Complete" button
          — the txn auto-advances to AUTHORISE / RESOLVE / RECORD. */}

      {/* §AUTHORISE (Post Receipt) step content — combined Issue Receipt +
          Record. Per spec: "didn't we agree if delegate is off or if task
          is delegated the executive may authorise the ledger for receipt
          issuance and issue the receipt?" — the Post Receipt sub-tab + this
          step content are shown to Executives when delegateWorkflowOn ===
          false (Delegate OFF in Settings). When Delegate is ON, only
          Manager sees the Post Receipt tab + this step.
          Per spec: "for tax receipt (both) on authorise tab on click
          authorise receipt issuance... here I believe is better to have
          a single account executive or manager to than issue the receipt.
          and record the transaction in LOR."
          So AUTHORISE = single "Post Receipt + Record to LOR" button.
          For YUTP, Finance has already uploaded the tax exemption receipt;
          for TAZU, the donor self-uploaded at contribution time. The
          exec/manager clicks "Post Receipt" → the receipt is emailed to
          the donor + the txn is recorded to LOR in a single action. */}
      {authoriseStep && !authoriseStep.completed && currentStepId === 'authorise' && (
        <div className="border rounded-md p-2.5 bg-blue-50/40 border-blue-200 space-y-2">
          <div className="text-[11px] font-semibold flex items-center gap-1.5 text-blue-800">
            <ShieldIcon className="w-3 h-3"/> POST RECEIPT — {authoriseStep.description}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {isZakat
              ? 'Donor has self-uploaded the Zakat receipt (drag-drop on contribution page). Click below to email the receipt to the donor + record the transaction in the Ledger of Record. For TAZU, Nurshamsinar Roslan is the designated Executive to issue receipts (adds a layer of accountability).'
              : 'Finance has uploaded the tax exemption receipt (drag-drop). Click below to email the receipt to the donor + record the transaction in the Ledger of Record.'}
          </p>
          {/* §Delegate context banner — shows whether the current user can
              post the receipt. Per spec: Executive can do this when
              delegateWorkflowOn === false (Delegate OFF) OR when the
              txn is delegated to them. Manager can always do this. */}
          {(role === 'Executive' && delegateWorkflowOn) ? (
            <div className="text-[10px] text-amber-800 bg-amber-50/40 border border-amber-200 rounded px-2 py-1">
              <strong>Delegate is ON</strong> — Executive cannot post receipts in this mode. Switch to Manager role OR turn Delegate OFF in the gear menu (Settings) to enable Executive post-receipt.
            </div>
          ) : (
            <div className="text-[10px] text-emerald-700 bg-emerald-50/40 border border-emerald-200 rounded px-2 py-1">
              <strong>{role === 'Manager' ? 'Manager' : 'Executive (Delegate OFF)'}</strong> — you can post the receipt + record to LOR. Click below.
            </div>
          )}
          {/* §Receipt upload (drag-drop) — NOT pre-filled. Per spec:
              "why all tax receipt for YUTP is preverifed in post" — the
              receipt must be uploaded by staff in this step before the
              "Post Receipt + Record to LOR" button is enabled.
              For YUTP: Finance uploads the tax exemption receipt.
              For TAZU: staff uploads the Zakat receipt (moved from the
              contribution page per spec: "not in wf-contribution. it
              in wf-donation-ledger"). */}
          <label
            onDragOver={e => { e.preventDefault(); setReceiptDragging(true); }}
            onDragLeave={() => setReceiptDragging(false)}
            onDrop={e => {
              e.preventDefault();
              setReceiptDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) setReceiptFile(f);
            }}
            className={`block w-full border-2 border-dashed rounded-md p-2.5 text-center cursor-pointer transition-colors ${receiptDragging ? (isZakat ? 'border-amber-500 bg-amber-50' : 'border-blue-500 bg-blue-50') : (isZakat ? 'border-amber-300 hover:bg-amber-50/50' : 'border-blue-300 hover:bg-blue-50/50')}`}
          >
            <input
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) setReceiptFile(f); }}
            />
            {receiptFile ? (
              <div className="space-y-0.5">
                <div className="text-[10px] font-medium text-foreground flex items-center justify-center gap-1.5">
                  <svg className="w-3 h-3 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  {receiptFile.name}
                </div>
                <div className="text-[9px] text-muted-foreground">{(receiptFile.size / 1024).toFixed(1)} KB · click to replace</div>
              </div>
            ) : (
              <div className="space-y-0.5">
                <svg className={`w-4 h-4 mx-auto ${isZakat ? 'text-amber-500' : 'text-blue-500'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <div className="text-[10px] font-medium text-foreground">
                  {isZakat ? 'Drag-drop the Zakat receipt here' : 'Drag-drop the tax exemption receipt here'}
                </div>
                <div className="text-[9px] text-muted-foreground">or click to browse · PDF / JPG / PNG · max 5 MB</div>
              </div>
            )}
          </label>
          <div className="flex gap-1.5 flex-wrap">
            <Button
              size="sm"
              className="text-[11px] h-7 bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={isLocked || !receiptFile || (role === 'Executive' && delegateWorkflowOn)}
              onClick={()=>{
                // §Combined action: issue receipt (email to donor) +
                //   record to LOR. Single button per spec. Disabled
                //   until the receipt is uploaded (drag-drop above).
                onIssueReceipt();
                completeRecord();
              }}
              title={isZakat ? 'Email the Zakat receipt to the donor + record to LOR' : 'Post the tax exemption receipt to the donor + record to LOR'}
            >
              <svg className="w-3 h-3 mr-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
              Post Receipt + Record to LOR
            </Button>
            {!receiptFile && <span className="text-[9px] text-amber-700 self-center italic">Upload a receipt first to enable this button.</span>}
            {receiptFile && (role === 'Executive' && delegateWorkflowOn) && <span className="text-[9px] text-amber-700 self-center italic">Turn Delegate OFF (gear menu → Settings) to enable Executive post-receipt.</span>}
            {receiptFile && !(role === 'Executive' && delegateWorkflowOn) && <span className="text-[9px] text-muted-foreground self-center italic">Single action — receipt emailed + txn locked in LOR automatically.</span>}
          </div>
          {/* §Designated issuer note — for TAZU, name the specific
              person (Nurshamsinar Roslan) per spec. With Delegate
              OFF (Settings toggle), any TAZU Executive can do this. */}
          {isZakat && (
            <div className="text-[10px] text-amber-800 bg-amber-50/40 border border-amber-200 rounded px-2 py-1">
              <strong>Designated issuer (TAZU):</strong> Nurshamsinar Roslan. With Delegate OFF (gear menu → Settings), any TAZU Executive can post the receipt + lock as record.
            </div>
          )}
        </div>
      )}

      {/* RESOLVE step content */}
      {resolveStep && !resolveStep.completed && currentStepId === 'resolve' && (
        <div className="border rounded-md p-2.5 bg-amber-50/40 border-amber-200 space-y-2">
          <div className="text-[11px] font-semibold flex items-center gap-1.5 text-amber-800">
            <AlertTriangleIcon className="w-3 h-3"/> RESOLVE — {resolveStep.description}
          </div>
          <p className="text-[11px] text-muted-foreground">Contact the donor and record the agreed outcome.</p>
          {!sop.resolution.outcome ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
              <button type="button" disabled={isLocked} onClick={()=>chooseResolutionOutcome('A_donation_retained')} className="border-2 rounded p-2 text-left hover:bg-emerald-50/50 border-emerald-300 bg-white">
                <div className="text-[11px] font-semibold text-emerald-800">A. Donation retained</div>
                <div className="text-[10px] text-muted-foreground">Donor confirms the payment should proceed. Transaction continues through the normal process.</div>
              </button>
              <button type="button" disabled={isLocked} onClick={()=>chooseResolutionOutcome('B_refund_requested')} className="border-2 rounded p-2 text-left hover:bg-amber-50/50 border-amber-300 bg-white">
                <div className="text-[11px] font-semibold text-amber-800">B. Refund requested</div>
                <div className="text-[10px] text-muted-foreground">Donor requests a refund. Submit for Manager authorisation + Finance processing.</div>
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="border rounded p-2 bg-white text-[11px]">
                <div className="flex items-center gap-1.5"><span className="text-muted-foreground">Outcome:</span> <Badge variant="secondary" className={`text-[10px] border-0 ${sop.resolution.outcome === 'A_donation_retained' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{sop.resolution.outcome === 'A_donation_retained' ? 'A — Donation retained' : 'B — Refund requested'}</Badge></div>
                {sop.resolution.donorContactedAt && <div className="text-[10px] text-muted-foreground mt-0.5">Donor contacted at {sop.resolution.donorContactedAt}</div>}
              </div>
              <Textarea
                value={sop.resolution.donorDecisionNote ?? ''}
                onChange={e=>onUpdateSOP({ ...sop, resolution: { ...sop.resolution, donorDecisionNote: e.target.value } })}
                disabled={isLocked}
                className="text-[11px] min-h-[40px]"
                placeholder="Donor decision note (e.g. donor confirmed via phone on 18 Sep 2026 — wants refund to original card)..."
              />
              <div className="flex gap-1.5 flex-wrap">
                <Button size="sm" variant="outline" className="text-[11px] h-7" disabled={isLocked} onClick={()=>onUpdateSOP({ ...sop, resolution: { ...sop.resolution, outcome: undefined } })}>Change outcome</Button>
                <Button size="sm" className="text-[11px] h-7 bg-amber-600 hover:bg-amber-700 text-white" disabled={isLocked} onClick={completeResolve}>
                  <CheckIcon className="w-3 h-3 mr-0.5"/> {sop.resolution.outcome === 'B_refund_requested' && role === 'Executive' ? 'Submit Refund for Authorisation' : 'Complete Resolve'}
                </Button>
                {sop.resolution.outcome === 'B_refund_requested' && role === 'Manager' && (
                  <Button size="sm" className="text-[11px] h-7 bg-amber-700 hover:bg-amber-800 text-white" disabled={isLocked} onClick={onProcessRefund}>
                    Process Refund
                  </Button>
                )}
              </div>
            </div>
          )}
          {/* §More Info — Shared Details + Request More Details */}
          <StepMoreInfo
            stepId="resolve"
            shared={sharedDetails.resolve ?? []}
            pendingRequests={pendingDetailRequests.filter(r => r.stepId === 'resolve')}
            isManager={isManager}
            isOpen={stepMoreInfoOpen.has('resolve')}
            onToggle={()=>onToggleStepMoreInfo('resolve')}
            onAddShared={(text)=>onAddSharedDetail('resolve', text)}
            onRequestMore={(text)=>onRequestMoreDetails('resolve', text)}
            onResolveRequest={onResolveDetailRequest}
          />
        </div>
      )}

      {/* §RECORD step content — simplified. Per spec: too much redundancy
          (Record Transaction + Push to Record Pool + Lock & Push + the
          Lean Email Approval's duplicate Confirm & record to LOR). Now
          a single "Record to LOR" button (the only action needed — the
          bank already auto-verified; for type-02 the receipt was issued
          in the AUTHORISE step). The Push to Record Pool button stays
          for batch operations. Lock & Push is removed — locking happens
          automatically when the workflow completes. StepMoreInfo /
          SHARED DETAILS is removed per spec (replaced by the Add Note
          button at the bottom of the expanded row). */}
      {currentStepId === 'record' && !recordStep.completed && (
        <div className="border rounded-md p-2.5 bg-emerald-50/40 border-emerald-200 space-y-2">
          <div className="text-[11px] font-semibold flex items-center gap-1.5 text-emerald-800">
            <CheckIcon className="w-3 h-3"/> RECORD — {recordStep.description}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {isTaxReceipt
              ? 'Receipt emailed to the donor. Click below to record the receipt number + finalise this transaction in the Ledger of Record.'
              : 'System will record the transaction as a completed donation and post it to the Ledger of Record.'}
          </p>
          <div className="flex gap-1.5 flex-wrap">
            <Button size="sm" className="text-[11px] h-7 bg-emerald-600 hover:bg-emerald-700 text-white" disabled={isLocked} onClick={completeRecord}>
              <CheckIcon className="w-3 h-3 mr-0.5"/> Record to LOR
            </Button>
            <Button size="sm" variant="outline" className="text-[11px] h-7" disabled={isLocked} onClick={onPushToRecord} title="Push this transaction to the Record pool for batch recording (Manager can batch-record multiple at once)">
              <PoolIcon className="w-3 h-3 mr-0.5"/> Push to Record Pool
            </Button>
          </div>
          <p className="text-[9px] text-muted-foreground italic">Lock & Push to Record Management happens automatically when the workflow completes — no separate button needed.</p>
        </div>
      )}

      {/* §Save Progress button — Change 8. Divider line removed per user
          request — the Save Progress row no longer has a border-t divider
          line under the Manager Controls area. */}
      {!sop.steps.every(s => s.completed) && (
        <div className="flex items-center justify-between gap-2 pt-1">
          <Button size="sm" variant="outline" className="text-[11px] h-7" onClick={onSaveProgress} title="Save the current SOP state so you can leave and come back">
            <SaveIcon className="w-3 h-3 mr-1"/> Save Progress
          </Button>
          {sop.savedAt && <span className="text-[10px] text-muted-foreground">Last saved at <span className="font-mono">{sop.savedAt}</span> by {sop.savedBy ?? '—'}</span>}
        </div>
      )}

      {/* §Add Note button — per spec: "for refund and resolve use add
          note bottom on ledger open". Sits at the bottom of the expanded
          row, always visible. Click expands a textarea + Save button.
          Saved notes append to the audit trail (for refund/resolve/
          hold-for-review outcomes). Replaces the old formal RESOLVE
          step content — refund/resolve is now an ad-hoc note + gear-icon
          action, not a fixed SOP step. */}
      <AddNoteBlock
        onSave={(text)=>onLogActivity(`Note added: ${text}`)}
        isLocked={isLocked}
      />

      {/* Completed-record summary + receipt email confirmation */}
      {sop.steps.every(s => s.completed) && (
        <div className="border rounded-md p-2 bg-emerald-50/40 border-emerald-200 text-[11px] space-y-1">
          <div className="font-semibold text-emerald-800 flex items-center gap-1.5"><CheckIcon className="w-3 h-3"/> Transaction finalised</div>
          {sop.receiptNumber && <div><span className="text-muted-foreground">Receipt No:</span> <span className="font-mono">{sop.receiptNumber}</span></div>}
          {sop.recordedAt && <div><span className="text-muted-foreground">Recorded at:</span> {sop.recordedAt}</div>}
          {isTaxReceipt && sop.receiptEmailSentAt && (
            <div className="text-[10px] text-emerald-700 flex items-center gap-1.5 border-t pt-1 mt-1">
              <MailIcon className="w-3 h-3"/>
              <span><strong>Receipt email sent to</strong> <span className="font-mono">{donation.email}</span> at <span className="font-mono">{sop.receiptEmailSentAt}</span></span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* ADD NOTE BLOCK — collapsible textarea + Save button. Sits at   */
/* the bottom of the expanded row, always visible. Used for ad-hoc  */
/* refund / resolve / hold-for-review notes per spec: "for refund  */
/* and resolve use add note bottom on ledger open". Saved notes     */
/* append to the audit trail.                                     */
/* ============================================================ */
function AddNoteBlock({ onSave, isLocked }: { onSave: (text: string) => void; isLocked: boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [savedNotes, setSavedNotes] = useState<string[]>([]);
  const ts = () => new Date().toLocaleString('en-MY', { hour12: false });
  return (
    <div className="border-t pt-2 mt-2">
      {!open ? (
        <button
          type="button"
          onClick={()=>setOpen(true)}
          disabled={isLocked}
          className="text-[11px] text-blue-700 hover:bg-blue-50 px-2 py-1 border border-blue-300 rounded-md inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          title="Add a note (e.g. refund reason, hold reason, donor contact outcome)"
        >
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          Add note
          {savedNotes.length > 0 && <Badge variant="secondary" className="text-[9px] ml-1 bg-blue-100 text-blue-700 border-0">{savedNotes.length}</Badge>}
        </button>
      ) : (
        <div className="space-y-1.5">
          <Label className="text-[10px] text-muted-foreground">Add a note (refund reason, hold reason, donor contact outcome, etc.)</Label>
          <textarea
            value={text}
            onChange={e=>setText(e.target.value)}
            disabled={isLocked}
            placeholder="e.g. Donor requested refund — paid twice in error. Refund RM 1,000 via Bank Islam refund API."
            className="w-full text-[11px] border rounded-md p-2 min-h-[60px] resize-y disabled:bg-muted/30"
            autoFocus
          />
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              className="text-[10px] h-7 bg-blue-600 hover:bg-blue-700 text-white"
              disabled={isLocked || !text.trim()}
              onClick={()=>{
                const note = `${ts()} — ${text.trim()}`;
                setSavedNotes(prev => [...prev, note]);
                onSave(text.trim());
                setText('');
                setOpen(false);
              }}
            >
              <SaveIcon className="w-3 h-3 mr-0.5"/> Save note
            </Button>
            <Button size="sm" variant="outline" className="text-[10px] h-7" onClick={()=>{ setText(''); setOpen(false); }}>Cancel</Button>
          </div>
          {savedNotes.length > 0 && (
            <div className="space-y-0.5 mt-1">
              <div className="text-[9px] text-muted-foreground uppercase tracking-wide">Saved notes ({savedNotes.length})</div>
              {savedNotes.map((n, i) => (
                <div key={i} className="text-[10px] text-muted-foreground border-l-2 border-blue-300 pl-2 py-0.5 italic">{n}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* MAIN COMPONENT — WFDonationLedger                             */
/* ============================================================ */

export function WFDonationLedger() {
  const [role, setRole] = useState<Role>('Manager');
  /* §Navigation context — used by the gear menu to actually link to
     other backend pages (Contribution Management, Compliance & Data
     Governance, Reports & Analytics, Executive Dashboard) instead of
     just showing an alert. */
  const { navigateTo } = useNav();
  const [sopFilter, setSopFilter] = useState<YutpTazuFilter>('ALL');
  const [mainTab, setMainTab] = useState<MainTabId>('mail'); // §Default to Fundraising Mail
  const [subTab, setSubTab] = useState<SubTabId>('verify');
  const [taskGroupExpanded, setTaskGroupExpanded] = useState(false);
  const [donations, setDonations] = useState<Donation[]>(DONATIONS_SEED);
  const [emails, setEmails] = useState<Email[]>(EMAIL_SEED);
  const [openEmailId, setOpenEmailId] = useState<string | null>(null);
  const [expandedTxnId, setExpandedTxnId] = useState<string | null>(null);
  const [sopStates, setSopStates] = useState<Record<string, SOPState>>({});
  const [lockedRecords, setLockedRecords] = useState<Record<string, { lockedAt: string; lockedBy: string }>>({});
  const [financePool, setFinancePool] = useState<Set<string>>(new Set());
  const [recordPool, setRecordPool] = useState<Set<string>>(new Set());
  const [showFinancePool, setShowFinancePool] = useState(false);
  /* §Record Pool dropdown state — separate from Finance Pool.
     Per user spec: "in Task management add Record Pool next to finance
     pool." Sits next to the Finance Pool dropdown in the Filter card. */
  const [showRecordPool, setShowRecordPool] = useState(false);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [ledgerCategories, setLedgerCategories] = useState<string[]>(DEFAULT_LEDGER_CATEGORIES);
  const [search, setSearch] = useState('');
  const [selectedCatFilters, setSelectedCatFilters] = useState<string[]>([]);
  const [categoryFilterOpen, setCategoryFilterOpen] = useState(false);
  const categoryFilterRef = useRef<HTMLDivElement>(null);
  const [timeFilter, setTimeFilter] = useState<'current' | 'past'>('current');
  const [yearFilter, setYearFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'latest' | 'priority'>('priority');
  const [showAffectedOnly, setShowAffectedOnly] = useState(false);
  const [taskFilter, setTaskFilter] = useState<string | null>(null);
  const [viewAll, setViewAll] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [encryptMode, setEncryptMode] = useState(true);
  const [kpiCollapsed, setKpiCollapsed] = useState(false);
  const [campaignPerformanceCollapsed, setCampaignPerformanceCollapsed] = useState(false);
  const [expandedCampaign, setExpandedCampaign] = useState<string | null>(null);
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [lorYearFilter, setLorYearFilter] = useState<string>('all');
  const [lorSearch, setLorSearch] = useState('');
  /* §Change 6 — Live tab state. Simulated 5-second live updates. */
  const [liveTxns, setLiveTxns] = useState<LiveTransaction[]>(SAMPLE_LIVE_TXNS);
  /* §Change 8 — Split View toggle (mail | tasks side by side). */
  /* §Split-view toggle removed — when an email is open and the user is on
     Task Management, the email panel + task panel are visible side-by-side
     by default (see the Task Management tab render below). */
  const [linkingEmailId, setLinkingEmailId] = useState<string | null>(null);
  /* §Change 10 — per-txn delegation + per-field PII release state.
     PII release is no longer all-or-nothing: the Manager picks WHICH
     fields (name, email, phone, ic, address) to release. Withheld
     fields show masked with a disabled eye icon + tooltip. */
  const [delegations, setDelegations] = useState<Record<string, { delegatedTo: string; piiReleasedFields: Set<PIIField> }>>({});
  /* §Step More Info state — tracks shared details (Manager → Executive),
     pending detail requests (Executive → Manager), and which steps have
     their "More Info" panel expanded per txn. */
  const [sharedDetails, setSharedDetails] = useState<Record<string, Partial<Record<SOPStepId, string[]>>>>({});
  const [pendingDetailRequests, setPendingDetailRequests] = useState<Record<string, DetailRequest[]>>({});
  const [stepMoreInfoOpen, setStepMoreInfoOpen] = useState<Record<string, Set<SOPStepId>>>({});
  /* §Toast notifications — mock for "Request sent to Manager" + Outlook import. */
  const [toast, setToast] = useState<{ id: string; text: string } | null>(null);
  /* §Linked-emails modal state — opens a popup showing all emails linked
     to a transaction. Replaces the inline expansion that was causing the
     expanded row to grow taller and break the table layout. */
  const [linkedEmailsModalTxnId, setLinkedEmailsModalTxnId] = useState<string | null>(null);
  /* §Row-level mail popover state — when set, opens the consolidated
     mail-icon popover on that transaction row (in the Payment Details
     cell). Per user spec: "this is to be on click at email icon on
     ledger not in under the manager control." */
  const [rowMailPopoverTxnId, setRowMailPopoverTxnId] = useState<string | null>(null);
  /* §Bank Reconciliation modal — opens when the user clicks the
     "CIMB auto-verified" / "Bank Islam auto-verified" chip on a row.
     Shows the full status details (partnerReferenceNo, bank ref,
     deposit time, amount, status, GW/Fin flip) without requiring
     the user to expand the row. */
  const [bankReconcileModalTxnId, setBankReconcileModalTxnId] = useState<string | null>(null);
  /* §Row gear menu — opens a per-row menu with Hold for Review /
     Process for Return options. Per spec: "add gear icon on each
     ledger to hold for review / process for return". This replaces
     the old RESOLVE step content + the dedicated Resolve sub-tab. */
  const [rowGearMenuTxnId, setRowGearMenuTxnId] = useState<string | null>(null);
  const [holdForReviewTxnIds, setHoldForReviewTxnIds] = useState<Set<string>>(new Set());
  /* §Per-row nested dropdowns for the gear menu — Delegate (Manager-only)
     and Release PII (Manager-only) panels. Per spec: these moved out of
     the expanded-row Manager Controls card into the per-row gear menu. */
  const [rowDelegateMenuTxnId, setRowDelegateMenuTxnId] = useState<string | null>(null);
  const [rowPiiPanelTxnId, setRowPiiPanelTxnId] = useState<string | null>(null);
  /* §Per-row checkbox selection — for batch Verify Pool / Record Pool
     operations. Per spec: "checkbox option for each ledger where on
     click the Record Pool is disabled if data is not verified and the
     button 'Verify Pool' is enabled". */
  const [selectedTxnIds, setSelectedTxnIds] = useState<Set<string>>(new Set());
  /* §Gear menu state — opens the account/user-switcher dropdown that
     replaces the old Executive|Manager toggle button. Per user spec. */
  const [gearMenuOpen, setGearMenuOpen] = useState(false);
  // §Delegate toggle — when OFF, the Manager → Executive hand-off is
  //   no longer required: both roles can verify + push to record.
  //   When ON (default), the standard Manager → Executive delegation
  //   workflow is enforced (Manager delegates, Executive works the
  //   VERIFY/RESOLVE tabs, returns to Manager for AUTHORISE).
  //   Per spec: "in settings can we have toggle delegate on off."
  const [delegateWorkflowOn, setDelegateWorkflowOn] = useState(true);
  /* §KPI breakdown tile state — when set, opens a popup showing the
     breakdown for that KPI (e.g. Total Raised → YUTP/TAZU/verified/
     unverified split). Per user spec: KPIs expand to lists. */
  const [kpiBreakdownTile, setKpiBreakdownTile] = useState<string | null>(null);
  /* §LOR transaction detail state — when set, opens a read-only
     modal showing the full donation details. PII is locked by default;
     Manager can unlock with audit log tracking. Per user spec:
     "on click of transaction ID it should show read only details of
     the donation. the PII is locked with button to unlock only for
     manager with track record in audit log." */
  const [lorDetailTxnId, setLorDetailTxnId] = useState<string | null>(null);
  const [lorPiiUnlocked, setLorPiiUnlocked] = useState(false);
  const [lorPiiUnlockLogged, setLorPiiUnlockLogged] = useState(false);

  // Active sub-tab derived: if mainTab === 'tasks', use subTab; otherwise null.
  const activeTab: SubTabId = mainTab === 'tasks' ? subTab : 'verify';

  useEffect(() => { function h(e:MouseEvent){ if(categoryFilterRef.current && !categoryFilterRef.current.contains(e.target as Node)) setCategoryFilterOpen(false); } document.addEventListener('mousedown',h); return ()=>document.removeEventListener('mousedown',h); }, []);

  // Load ledger categories from sessionStorage (preserves cross-page config)
  useEffect(() => {
    try {
      const r = sessionStorage.getItem('contribution_category_configs');
      if (r) {
        const c = JSON.parse(r);
        if (Array.isArray(c)) {
          const a = c.filter((x:any)=>x.active).map((x:any)=>x.label);
          if (a.length > 0) { setLedgerCategories([...a, 'Zakat']); return; }
        }
      }
      const o = sessionStorage.getItem('contribution_category_order');
      if (o) { const ord = JSON.parse(o); if (Array.isArray(ord) && ord.length > 0) setLedgerCategories([...ord, 'Zakat']); }
    } catch(e){}
  }, []);

  useEffect(() => { setViewAll(false); setCurrentPage(1); }, [mainTab, subTab, timeFilter, yearFilter, monthFilter, selectedCatFilters, search, showAffectedOnly, sortBy, taskFilter, sopFilter, lorYearFilter, lorSearch]);

  /* §Change 6 — simulated live updates: every 5 seconds, increment
     secondsIdle for active sessions, refresh lastActivity, and flip
     needsNudge when idle > 60s. */
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveTxns(prev => prev.map(t => {
        if (t.stage === 'completed' || t.stage === 'failed' || t.stage === 'abandoned') return t;
        const newIdle = t.secondsIdle + 5;
        return {
          ...t,
          secondsIdle: newIdle,
          lastActivity: newIdle < 60 ? `${newIdle} seconds ago` : `${Math.floor(newIdle / 60)} min ${newIdle % 60} sec ago`,
          needsNudge: newIdle > 60 && !t.chatbotOffered,
        };
      }));
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  function logAction(action: AuditLogEntry['action'], recordCount: number = 1, details?: string) {
    setAuditLog(prev => [{id:'log-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),timestamp:new Date().toLocaleString('en-MY',{hour12:false}),action,user:role==='Manager'?'ahmad.wardi@utp.edu.my':'executive@utp.edu.my',recordCount,details},...prev].slice(0,50));
  }

  function getOrCreateSOP(d: Donation): SOPState {
    if (sopStates[d.id]) return sopStates[d.id];
    const type = getSOPType(d);
    /* §Initialize the SOP with VERIFY already marked as completed.
       Per the lean-bank-reconciliation spec: the bank deposit
       (CIMB for YUTP, Bank Islam for TAZU) auto-matches on
       partnerReferenceNo + amount + status=SUCCESS BEFORE the txn
       appears in the ledger. So the user never sees a "Mark Verify
       Complete" button — they go straight to AUTHORISE (type-02) or
       RECORD (type-01) on row expand. The verifySubstate + audit
       trail are stamped at initialization, not on a mount effect
       (which was the bug — it re-stamped on every expand). */
    const bankName = type.startsWith('TAZU') ? 'Bank Islam' : 'CIMB';
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const initialSteps = makeSOPSteps(type).map(s => s.id === 'verify'
      ? { ...s, completed: true, status: `Verified — ${bankName} auto-verified` }
      : s
    );
    return {
      type,
      steps: initialSteps,
      verifySubstate: `${bankName} Auto-Verified`,
      financeVerification: { requested: false },
      resolution: {},
      auditTrail: { sopType: type, verifiedBy: `${bankName} Bank Pull`, verifiedAt: ts, verifiedRole: 'system' },
    };
  }

  function updateSOP(txnId: string, next: SOPState) {
    setSopStates(prev => ({ ...prev, [txnId]: next }));
    /* §Auto-add to Ledger of Record when ALL steps complete + not yet locked.
       Previously, completing the RECORD step only updated the SOP state but
       did not create an entry in the LOR — the user had to separately click
       "Lock & Push to Record Management". Now, when the workflow completes
       (RECORD step done), we auto-create an LOR entry so the transaction
       shows up immediately in the LOR tab. */
    const allStepsComplete = next.steps.length > 0 && next.steps.every(s => s.completed);
    if (allStepsComplete && !lockedRecords[txnId]) {
      const ts = next.recordedAt ?? new Date().toLocaleString('en-MY',{hour12:false});
      const user = role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'executive@utp.edu.my';
      setLockedRecords(prev => prev[txnId] ? prev : ({ ...prev, [txnId]: { lockedAt: ts, lockedBy: user } }));
      /* §Audit log entry — distinguish auto-lock (on workflow complete)
         from manual lock via "Lock & Push to Record Management". */
      logAction('lock_record', 1, `Auto-locked on workflow completion (RECORD step done) — pushed to LOR`);
    }
  }

  function logActivityFor(txnId: string, text: string) {
    const action: AuditLogEntry['action'] =
      text.toLowerCase().includes('finance') ? 'finance_verification' :
      text.toLowerCase().includes('authorise') ? 'authorise' :
      text.toLowerCase().includes('resolve') ? 'resolve' :
      text.toLowerCase().includes('record') ? 'record' :
      text.toLowerCase().includes('save') ? 'save_progress' :
      text.toLowerCase().includes('push to finance') ? 'push_to_finance' :
      text.toLowerCase().includes('push to record') ? 'push_to_record' :
      text.toLowerCase().includes('finance response') ? 'finance_response' :
      text.toLowerCase().includes('email') ? 'send_email' :
      text.toLowerCase().includes('link') ? 'link_email' :
      'verify';
    logAction(action, 1, text);
    // eslint-disable-next-line no-console
    console.log(`[SOP ${txnId}] ${text}`);
  }

  function lockRecord(txnId: string) {
    if (lockedRecords[txnId]) { alert('This record is already locked.'); return; }
    if (!confirm('Push this transaction to Record Management as a fixed record? This action is IRREVERSIBLE — the core transaction data will become immutable.')) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setLockedRecords(prev => ({...prev, [txnId]: {lockedAt: ts, lockedBy: role==='Manager'?'ahmad.wardi@utp.edu.my':'executive@utp.edu.my'}}));
    logAction('lock_record', 1);
    alert('Wireframe: Transaction pushed to Record Management. Core data is now immutable.');
  }

  function processRefund(txnId: string) {
    const sop = getOrCreateSOP(donations.find(d=>d.id===txnId)!);
    if (!sop.resolution.outcome || sop.resolution.outcome !== 'B_refund_requested') { alert('Resolve step must reach outcome B (refund requested) first.'); return; }
    if (role !== 'Manager') { alert('Only Manager can process refunds.'); return; }
    if (!confirm('Process refund for this transaction? Finance will be notified and the transaction will be marked as resolved.')) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setSopStates(prev => ({
      ...prev,
      [txnId]: {
        ...sop,
        steps: sop.steps.map(s => {
          if (s.id === 'resolve') return { ...s, completed: true, status: 'Resolved — refund processed' };
          if (s.id === 'record') return { ...s, completed: true, status: 'Recorded — refund posted' };
          return s;
        }),
        recordedAt: ts,
        auditTrail: { ...(sop.auditTrail ?? { sopType: sop.type }), recordedBy: 'ahmad.wardi@utp.edu.my', recordedAt: ts, recordedRole: role, resolvedBy: 'ahmad.wardi@utp.edu.my', resolvedAt: ts, resolvedRole: role },
      },
    }));
    logAction('refund_processed', 1);
    alert('Wireframe: Refund processed. Finance notified. Transaction marked as resolved.');
  }

  function issueReceipt(txnId: string) {
    const sop = getOrCreateSOP(donations.find(d=>d.id===txnId)!);
    if (role !== 'Manager') { alert('Only Manager can issue tax-deductible receipts.'); return; }
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const donation = donations.find(d=>d.id===txnId)!;
    const receiptNo = `RCP-${donation.date.split('-')[0]}-${donation.id.split('-').slice(-1)[0]}`;
    setSopStates(prev => ({
      ...prev,
      [txnId]: {
        ...sop,
        receiptIssued: true,
        receiptNumber: receiptNo,
        recordedAt: ts,
        receiptEmailSentAt: ts,
        steps: sop.steps.map(s => s.id === 'record' ? { ...s, completed: true, status: 'Recorded — receipt issued + emailed' } : s),
        auditTrail: { ...(sop.auditTrail ?? { sopType: sop.type }), receiptIssued: true, receiptNumber: receiptNo, receiptIssuedAt: ts, receiptEmailSentAt: ts, receiptEmailSentTo: donation.email, recordedBy: 'ahmad.wardi@utp.edu.my', recordedAt: ts, recordedRole: role },
      },
    }));
    logAction('issue_receipt', 1);
  }

  function saveProgress(txnId: string) {
    const sop = getOrCreateSOP(donations.find(d=>d.id===txnId)!);
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const user = role==='Manager'?'ahmad.wardi@utp.edu.my':'executive@utp.edu.my';
    setSopStates(prev => ({ ...prev, [txnId]: { ...sop, savedAt: ts, savedBy: user } }));
    logAction('save_progress', 1, `Saved SOP state for ${txnId}`);
    logActivityFor(txnId, 'Progress saved — can leave and return');
    alert('Wireframe: Progress saved. You can leave and come back to this transaction.');
  }

  function pushToFinance(txnId: string) {
    if (financePool.has(txnId)) { alert('Transaction is already in the Finance pool.'); return; }
    const sop = getOrCreateSOP(donations.find(d=>d.id===txnId)!);
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setSopStates(prev => ({ ...prev, [txnId]: { ...sop, pushedToFinanceAt: ts, verifySubstate: sop.verifySubstate ?? 'Pending Finance Validation' } }));
    setFinancePool(prev => new Set([...prev, txnId]));
    logAction('push_to_finance', 1, `Pushed ${txnId} to Finance pool`);
    logActivityFor(txnId, 'Pushed to Finance Pool — awaiting Finance validation');
  }

  function pushToRecord(txnId: string) {
    if (recordPool.has(txnId)) { alert('Transaction is already in the Record pool.'); return; }
    const sop = getOrCreateSOP(donations.find(d=>d.id===txnId)!);
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setSopStates(prev => ({ ...prev, [txnId]: { ...sop, pushedToRecordAt: ts } }));
    setRecordPool(prev => new Set([...prev, txnId]));
    logAction('push_to_record', 1, `Pushed ${txnId} to Record pool`);
    logActivityFor(txnId, 'Pushed to Record Pool — ready for batch recording');
  }

  function batchValidateFinance() {
    if (financePool.size === 0) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const ids = Array.from(financePool);
    setSopStates(prev => {
      const next = { ...prev };
      ids.forEach(id => {
        if (next[id]) {
          next[id] = {
            ...next[id],
            verifySubstate: 'Finance Validated',
            financeRespondedAt: ts,
            financeVerification: { ...next[id].financeVerification, result: 'Confirmed', verifiedBy: 'finance.officer@utp.edu.my', verifiedAt: ts, responseLoggedAt: ts },
          };
        }
      });
      return next;
    });
    setFinancePool(new Set());
    logAction('finance_verification', ids.length, `Batch-validated ${ids.length} transactions from Finance pool`);
    alert(`Wireframe: Batch-validated ${ids.length} transactions. They are now Finance Validated and can proceed.`);
  }

  function batchRecord() {
    if (recordPool.size === 0) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const ids = Array.from(recordPool);
    setSopStates(prev => {
      const next = { ...prev };
      ids.forEach(id => {
        const d = donations.find(x => x.id === id);
        if (next[id] && d) {
          const isTaxReceipt = next[id].type.endsWith('02');
          const receiptNo = isTaxReceipt ? `RCP-${d.date.split('-')[0]}-${d.id.split('-').slice(-1)[0]}` : d.receipt;
          next[id] = {
            ...next[id],
            receiptIssued: true,
            receiptNumber: receiptNo,
            recordedAt: ts,
            receiptEmailSentAt: isTaxReceipt ? ts : undefined,
            steps: next[id].steps.map(s => s.id === 'record' ? { ...s, completed: true, status: 'Recorded' } : s),
            auditTrail: { ...(next[id].auditTrail ?? { sopType: next[id].type }), receiptIssued: isTaxReceipt, receiptNumber: receiptNo, receiptIssuedAt: isTaxReceipt ? ts : undefined, receiptEmailSentAt: isTaxReceipt ? ts : undefined, receiptEmailSentTo: isTaxReceipt ? d.email : undefined, recordedBy: role==='Manager'?'ahmad.wardi@utp.edu.my':'executive@utp.edu.my', recordedAt: ts, recordedRole: role },
          };
        }
      });
      return next;
    });
    /* §Auto-lock all batch-recorded transactions — pushes them to the
       Ledger of Record. The updateSOP function already auto-locks when
       all steps complete, but we need to lock these directly since
       batchRecord bypasses updateSOP. */
    const user = role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'executive@utp.edu.my';
    setLockedRecords(prev => {
      const next = { ...prev };
      ids.forEach(id => { if (!next[id]) next[id] = { lockedAt: ts, lockedBy: user }; });
      return next;
    });
    setRecordPool(new Set());
    logAction('record', ids.length, `Batch-recorded ${ids.length} transactions from Record pool`);
    alert(`Wireframe: Batch-recorded ${ids.length} transactions. All pushed to Ledger of Record.`);
  }

  /* §Record one transaction — finalises a single transaction from the
     Record pool: marks the RECORD step complete + auto-locks (pushes
     to Ledger of Record). Per user spec: the Record Pool dropdown
     should support both batch-record and record-one-at-a-time. */
  function recordOne(txnId: string) {
    if (!recordPool.has(txnId)) { alert('Transaction is not in the Record pool.'); return; }
    const d = donations.find(x => x.id === txnId);
    if (!d) return;
    const sop = getOrCreateSOP(d);
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const isTaxReceipt = sop.type.endsWith('02');
    const receiptNo = isTaxReceipt ? `RCP-${d.date.split('-')[0]}-${d.id.split('-').slice(-1)[0]}` : d.receipt;
    setSopStates(prev => ({
      ...prev,
      [txnId]: {
        ...sop,
        receiptIssued: true,
        receiptNumber: receiptNo,
        recordedAt: ts,
        receiptEmailSentAt: isTaxReceipt ? ts : undefined,
        steps: sop.steps.map(s => s.id === 'record' ? { ...s, completed: true, status: 'Recorded' } : s),
        auditTrail: { ...(sop.auditTrail ?? { sopType: sop.type }), receiptIssued: isTaxReceipt, receiptNumber: receiptNo, receiptIssuedAt: isTaxReceipt ? ts : undefined, receiptEmailSentAt: isTaxReceipt ? ts : undefined, receiptEmailSentTo: isTaxReceipt ? d.email : undefined, recordedBy: role==='Manager'?'ahmad.wardi@utp.edu.my':'executive@utp.edu.my', recordedAt: ts, recordedRole: role },
      },
    }));
    /* §Auto-lock — push to Ledger of Record. */
    const user = role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'executive@utp.edu.my';
    setLockedRecords(prev => prev[txnId] ? prev : ({ ...prev, [txnId]: { lockedAt: ts, lockedBy: user } }));
    setRecordPool(prev => { const n = new Set(prev); n.delete(txnId); return n; });
    logAction('record', 1, `Recorded transaction ${txnId} from Record pool — pushed to LOR`);
    alert(`Wireframe: Recorded transaction ${txnId}. Pushed to Ledger of Record.`);
  }

  function pickUpEmail(emailId: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, pickedUpBy: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', status: e.status === 'New' ? 'In Progress' : e.status, read: true, audit: [...(e.audit ?? []), { ts, by: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', action: 'Picked up' }] } : e));
    logAction('verify', 1, `Picked up email ${emailId} from shared pool`);
  }

  function linkEmail(emailId: string, txnId: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, linkedTxnId: txnId, status: 'Linked', audit: [...(e.audit ?? []), { ts, by: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', action: `Linked to txn ${txnId}` }] } : e));
    const sop = getOrCreateSOP(donations.find(d=>d.id===txnId)!);
    setSopStates(prev => ({ ...prev, [txnId]: { ...sop, linkedEmailIds: [...(sop.linkedEmailIds ?? []), emailId] } }));
    logAction('link_email', 1, `Linked email ${emailId} to transaction ${txnId}`);
    logActivityFor(txnId, `Email ${emailId} linked to this transaction`);
    /* §No longer auto-switch to Task Management tab — the side-by-side
       modal stays open so the user can see the email added to the
       "Linked Emails" list on the right and continue dragging more
       emails if needed. The user can close the modal manually when
       done. */
    setLinkingEmailId(null);
  }

  /* §Unlink an email from a transaction — reverses linkEmail. Removes the
     emailId from the txn's linkedEmailIds and clears the email's linkedTxnId
     + reverts its status back to 'In Progress' (so it re-enters the
     Fundraising Mail queue). */
  function unlinkEmail(emailId: string, txnId: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, linkedTxnId: undefined, status: 'In Progress', audit: [...(e.audit ?? []), { ts, by: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', action: `Unlinked from txn ${txnId}` }] } : e));
    const sop = getOrCreateSOP(donations.find(d=>d.id===txnId)!);
    setSopStates(prev => ({ ...prev, [txnId]: { ...sop, linkedEmailIds: (sop.linkedEmailIds ?? []).filter(id => id !== emailId) } }));
    logAction('link_email', 1, `Unlinked email ${emailId} from transaction ${txnId}`);
    logActivityFor(txnId, `Email ${emailId} unlinked from this transaction`);
  }

  function resolveEmail(emailId: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, status: 'Resolved', audit: [...(e.audit ?? []), { ts, by: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', action: 'Resolved' }] } : e));
    logAction('record', 1, `Email ${emailId} marked resolved`);
  }

  function markEmailUnresolved(emailId: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, status: 'In Progress', audit: [...(e.audit ?? []), { ts, by: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', action: 'Reopened' }] } : e));
  }

  function toggleEmailRead(emailId: string) {
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, read: !e.read } : e));
  }

  function toggleEmailFollowUp(emailId: string) {
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, followUp: !e.followUp } : e));
  }

  function assignEmail(emailId: string, staffName: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    /* §Empty string means "unassign" — clear the assignee field */
    if (!staffName) {
      setEmails(prev => prev.map(e => e.id === emailId ? { ...e, assignee: undefined, audit: [...(e.audit ?? []), { ts, by: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', action: 'Unassigned' }] } : e));
      return;
    }
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, assignee: staffName, audit: [...(e.audit ?? []), { ts, by: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', action: `Assigned to ${staffName}` }] } : e));
  }

  function updateEmailNotes(emailId: string, notes: EmailNote[]) {
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, notes } : e));
  }

  function replyEmail(emailId: string, text: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, hasReplied: true, status: e.status === 'New' ? 'In Progress' : e.status, audit: [...(e.audit ?? []), { ts, by: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', action: `Replied: "${text.slice(0, 50)}${text.length > 50 ? '…' : ''}"` }] } : e));
    logAction('send_email', 1, `Reply sent for email ${emailId}`);
  }

  function forwardEmail(emailId: string, to: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, forwarded: true, audit: [...(e.audit ?? []), { ts, by: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', action: `Forwarded to ${to}` }] } : e));
    logAction('send_email', 1, `Email ${emailId} forwarded to ${to}`);
  }

  function statusChangeEmail(emailId: string, status: MailStatus) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, status, audit: [...(e.audit ?? []), { ts, by: role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad', action: `Status → ${status}` }] } : e));
  }

  function validateOne(txnId: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setSopStates(prev => {
      const cur = prev[txnId];
      if (!cur) return prev;
      return { ...prev, [txnId]: {
        ...cur,
        verifySubstate: 'Finance Validated',
        financeRespondedAt: ts,
        financeVerification: { ...cur.financeVerification, result: 'Confirmed', verifiedBy: 'finance.officer@utp.edu.my', verifiedAt: ts, responseLoggedAt: ts },
      }};
    });
    setFinancePool(prev => { const n = new Set(prev); n.delete(txnId); return n; });
    logAction('finance_verification', 1, `Validated ${txnId} from Finance pool`);
  }

  function delegateToExecutive(txnId: string, executiveName: string) {
    setDelegations(prev => ({ ...prev, [txnId]: { delegatedTo: executiveName, piiReleasedFields: prev[txnId]?.piiReleasedFields ?? new Set<PIIField>() } }));
    logAction('verify', 1, `Delegated txn ${txnId} to ${executiveName}`);
    logActivityFor(txnId, `Delegated to ${executiveName} — PII fields released: ${Array.from(delegations[txnId]?.piiReleasedFields ?? new Set<PIIField>()).map(f => PII_FIELD_LABELS[f]).join(', ') || 'none'}`);
  }

  /* §Per-field PII apply — Manager picks WHICH fields to release (Set of
     PIIField). Withheld fields show masked to the Executive. */
  function applyPIIFields(txnId: string, fields: Set<PIIField>) {
    if (role !== 'Manager') { alert('Only Manager can release PII.'); return; }
    setDelegations(prev => {
      const cur = prev[txnId] ?? { delegatedTo: '', piiReleasedFields: new Set<PIIField>() };
      return { ...prev, [txnId]: { ...cur, piiReleasedFields: new Set(fields) } };
    });
    logAction('release_decryption', 1, `PII fields updated for txn ${txnId}: ${Array.from(fields).map(f => PII_FIELD_LABELS[f]).join(', ') || 'none'}`);
  }

  /* §Step More Info — Manager adds a shared detail (note / evidence /
     screenshot reference) to a step. Visible to all roles. */
  function addSharedDetail(txnId: string, stepId: SOPStepId, text: string) {
    if (!text.trim()) return;
    setSharedDetails(prev => {
      const cur = prev[txnId]?.[stepId] ?? [];
      return { ...prev, [txnId]: { ...prev[txnId], [stepId]: [...cur, text.trim()] } };
    });
    logActivityFor(txnId, `Shared detail added to ${stepId} step: ${text.trim().slice(0, 60)}`);
  }

  /* §Executive sends a "Request More Details" back to the Manager. Fires
     a toast + stores the request so the Manager sees a "Pending Detail
     Requests" badge in the table row + the request in the step's More Info. */
  function requestMoreDetails(txnId: string, stepId: SOPStepId, text: string) {
    if (!text.trim()) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const req: DetailRequest = { stepId, text: text.trim(), ts };
    setPendingDetailRequests(prev => ({ ...prev, [txnId]: [...(prev[txnId] ?? []), req] }));
    setToast({ id: 'toast-' + Date.now(), text: `Request sent to Manager: ${text.trim()}` });
    logActivityFor(txnId, `Detail request sent to Manager for ${stepId} step: ${text.trim().slice(0, 60)}`);
  }

  /* §Toggle the More Info panel open/closed for a step in a txn. */
  function toggleStepMoreInfo(txnId: string, stepId: SOPStepId) {
    setStepMoreInfoOpen(prev => {
      const cur = new Set(prev[txnId] ?? []);
      if (cur.has(stepId)) cur.delete(stepId); else cur.add(stepId);
      return { ...prev, [txnId]: cur };
    });
  }

  /* §Resolve a pending detail request (Manager acknowledges). */
  function resolveDetailRequest(txnId: string, request: DetailRequest) {
    setPendingDetailRequests(prev => {
      const cur = (prev[txnId] ?? []).filter(r => !(r.text === request.text && r.ts === request.ts && r.stepId === request.stepId));
      return { ...prev, [txnId]: cur };
    });
  }

  /* §Import from Outlook (mock) — adds a mock email to the inbox. */
  function importFromOutlook() {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    const id = 'EM-OUT-' + Date.now().toString().slice(-6);
    const newEmail: Email = {
      id,
      from: 'outlook.import@example.com',
      fromName: 'Outlook Import',
      to: 'giving@utp.edu.my',
      subject: '[Imported from Outlook] Donation inquiry',
      date: ts,
      body: 'This email was imported from Outlook (mock). Donor is inquiring about a recent donation and requested follow-up.',
      status: 'New',
      read: false,
      followUp: false,
      audit: [{ ts, by: 'system', action: 'Imported from Outlook' }],
    };
    setEmails(prev => [newEmail, ...prev]);
    setToast({ id: 'toast-' + Date.now(), text: `Imported 1 email from Outlook (mock): "${newEmail.subject}"` });
    logAction('send_email', 1, `Imported email ${id} from Outlook (mock)`);
  }

  /* §Auto-dismiss toasts after 4 seconds. */
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  /* §Link the currently-open email to a txn — called from the expanded
     transaction row when an email is open (mock drag-drop / click-to-link). */
  function linkOpenEmailToTxn(txnId: string) {
    if (!openEmailId) return;
    linkEmail(openEmailId, txnId);
  }

  function offerChatbot(liveId: string) {
    setLiveTxns(prev => prev.map(t => t.id === liveId ? { ...t, chatbotOffered: true } : t));
  }

  /* §Multi-chat window system — user can open up to 10 chat windows
     simultaneously. Each window polls like a WhatsApp chat (mock donor
     replies every few seconds). The windows render as floating popups
     arranged in a grid in the bottom-right corner. */
  const [liveChatWindows, setLiveChatWindows] = useState<string[]>([]);
  function openLiveChat(liveId: string) {
    /* §Enforce max 10 chat windows per user spec. */
    if (liveChatWindows.length >= 10) {
      alert(`Maximum 10 chat windows reached. Close one of the open windows before opening a new chat.`);
      return;
    }
    if (liveChatWindows.includes(liveId)) {
      /* §Already open — focus it (mock: just don't open a duplicate). */
      return;
    }
    setLiveChatWindows(prev => [...prev, liveId]);
  }
  function closeLiveChat(liveId: string) {
    setLiveChatWindows(prev => prev.filter(id => id !== liveId));
  }
  function assistLiveTxn(liveId: string) {
    setLiveTxns(prev => prev.map(t => t.id === liveId ? { ...t, assisted: true } : t));
  }
  function acquireLiveDonation(liveId: string) {
    setLiveTxns(prev => prev.map(t => t.id === liveId ? { ...t, donationAcquired: true, stage: 'completed' } : t));
  }

  function delegateLiveTxn(liveId: string, staffName: string) {
    setLiveTxns(prev => prev.map(t => t.id === liveId ? { ...t, delegatedTo: staffName } : t));
  }

  function toggleEncrypt() { setEncryptMode(prev => { const n = !prev; logAction(n?'encrypt':'decrypt', sortedFiltered.length); return n; }); }

  function resetFilters() {
    setTimeFilter('current');
    setYearFilter('all');
    setMonthFilter('all');
    setSelectedCatFilters([]);
    setSearch('');
    setSortBy('priority');
    setShowAffectedOnly(false);
    setViewAll(false);
    setCurrentPage(1);
    setTaskFilter(null);
    setLorYearFilter('all');
    setLorSearch('');
  }

  const hasActiveFilters = timeFilter !== 'current' || yearFilter !== 'all' || monthFilter !== 'all' || selectedCatFilters.length > 0 || search !== '' || showAffectedOnly || sortBy !== 'priority' || taskFilter !== null || sopFilter !== 'ALL' || lorYearFilter !== 'all' || lorSearch !== '';

  /* §Base filter — applies time + category + search + affected + YUTP/TAZU.
     Per the lean-bank-reconciliation spec: failed/pending/refunded
     transactions are NOT recorded in the ledger (filtered at the
     gateway level). Only successful txns that have been auto-verified
     by the bank pull (CIMB for YUTP, Bank Islam for TAZU) appear
     here. Anything not recorded = failed txn (excluded by this filter).
     The Gateway · Fail / Fin · Failed / Fin · Refunded badges never
     appear in the live ledger view. */
  const baseFiltered = donations.filter(d => {
    // §Hard-exclude failed/pending/refunded — these never reach the ledger.
    if (d.gatewayStatus === 'Fail' || d.gatewayStatus === 'Pending') return false;
    if (d.financeStatus === 'Failed' || d.financeStatus === 'Refunded' || d.financeStatus === 'Pending Finance') return false;
    const year=Number(d.date.split('-')[0]); const month=Number(d.date.split('-')[1])-1;
    if(timeFilter==='current'){if(year!==2026)return false;} else {if(year>=2026)return false;}
    if(timeFilter==='past'&&yearFilter!=='all'&&String(year)!==yearFilter) return false;
    if(monthFilter!=='all'&&String(month)!==monthFilter) return false;
    if(selectedCatFilters.length>0){const hz=selectedCatFilters.includes('Zakat');const nc=selectedCatFilters.filter(c=>c!=='Zakat');if(hz&&d.isZakat){}else if(nc.length>0){if(!nc.includes(d.category))return false; if(d.isZakat&&!hz)return false;}else{if(!d.isZakat)return false;}}
    if(search){const q=search.toLowerCase();const hay=`${d.id} ${d.donor} ${d.email} ${d.campaign} ${d.receipt}`.toLowerCase();if(!hay.includes(q))return false;}
    // §showAffectedOnly is a no-op now — no failed/pending txns in the
    //   ledger view. Kept for backward compat with the existing filter chip.
    // §YUTP/TAZU filter
    if (sopFilter === 'YUTP' && (d.txnType === 'ZKT' || d.isZakat)) return false;
    if (sopFilter === 'TAZU' && !(d.txnType === 'ZKT' || d.isZakat)) return false;
    return true;
  });

  /* §Sub-tab filter — only active when mainTab === 'tasks' */
  const tabFiltered = mainTab === 'tasks' ? baseFiltered.filter(d => {
    const sop = getOrCreateSOP(d);
    const tab = getTabForSOPState(sop);
    if (subTab === 'verify') return tab === 'verify';
    if (subTab === 'authorise') return role === 'Manager' && tab === 'authorise';
    if (subTab === 'resolve') return tab === 'resolve';
    return false;
  }) : [];

  /* §Task filter (sidebar) — applied on top of the tab filter */
  const taskFiltered = tabFiltered.filter(d => {
    if (!taskFilter) return true;
    if (taskFilter === 'pending') return d.gatewayStatus === 'Pending' || d.financeStatus === 'Pending Finance';
    if (taskFilter === 'failed') return d.gatewayStatus === 'Fail' || d.financeStatus === 'Failed';
    if (taskFilter === 'affected') return d.gatewayStatus === 'Fail' || d.serverStatus !== 'Online';
    if (taskFilter === 'tax') return !!d.taxExemptionRequested;
    return true;
  });

  const sortedFiltered = [...taskFiltered].sort((a,b) => {
    if(sortBy==='priority'){const prio=(d:Donation)=>{const sop=getOrCreateSOP(d);if(!sop.steps[0].completed)return 0;const cur=getCurrentStepId(sop);if(cur==='authorise'||cur==='resolve')return 1;return 2;};const pa=prio(a),pb=prio(b);if(pa!==pb)return pa-pb;}
    const dtA=`${a.date}T${a.time}`;const dtB=`${b.date}T${b.time}`;return dtB<dtA?-1:dtB>dtA?1:0;
  });

  const totalPages = Math.ceil(sortedFiltered.length / PAGE_SIZE);
  const visible = viewAll ? sortedFiltered : sortedFiltered.slice((currentPage-1)*PAGE_SIZE, currentPage*PAGE_SIZE);
  const showPagination = !viewAll && totalPages > 1;

  /* Sidebar task items — for the current active sub-tab + YUTP/TAZU filter */
  const verifyCount = baseFiltered.filter(d => getTabForSOPState(getOrCreateSOP(d)) === 'verify').length;
  const authoriseCount = baseFiltered.filter(d => getTabForSOPState(getOrCreateSOP(d)) === 'authorise').length;
  const resolveCount = baseFiltered.filter(d => getTabForSOPState(getOrCreateSOP(d)) === 'resolve').length;
  const pendingFinanceCount = baseFiltered.filter(d => d.financeStatus === 'Pending Finance').length;
  const failedCount = baseFiltered.filter(d => d.gatewayStatus === 'Fail' || d.financeStatus === 'Failed').length;
  const affectedCount = baseFiltered.filter(d => d.gatewayStatus === 'Fail' || d.serverStatus !== 'Online').length;
  const taxPendingCount = baseFiltered.filter(d => d.taxExemptionRequested && !sopStates[d.id]?.receiptIssued).length;
  const zakatCount = donations.filter(d => d.txnType === 'ZKT' || d.isZakat).length;
  const yutpCount = donations.filter(d => !(d.txnType === 'ZKT' || d.isZakat)).length;
  const newMailCount = emails.filter(e => e.status === 'New').length;

  const taskItems: TaskItem[] = [
    { key: 'pending', label: 'Pending Finance', count: pendingFinanceCount, color: 'text-amber-600', bgColor: 'bg-amber-100', borderColor: 'border-amber-300', onClick: () => { setTaskFilter('pending'); } },
    { key: 'failed', label: 'Failed gateway', count: failedCount, color: 'text-red-600', bgColor: 'bg-red-100', borderColor: 'border-red-300', onClick: () => { setTaskFilter('failed'); } },
    { key: 'affected', label: 'Affected', count: affectedCount, color: 'text-red-600', bgColor: 'bg-red-100', borderColor: 'border-red-300', onClick: () => { setShowAffectedOnly(true); setTaskFilter('affected'); } },
    { key: 'tax', label: 'Tax receipt pending', count: taxPendingCount, color: 'text-blue-600', bgColor: 'bg-blue-100', borderColor: 'border-blue-300', onClick: () => { setTaskFilter('tax'); } },
  ];

  const lockedDonations = donations.filter(d => !!lockedRecords[d.id]);
  const lockedDonationsFiltered = lockedDonations.filter(d => {
    if (lorYearFilter !== 'all' && String(Number(d.date.split('-')[0])) !== lorYearFilter) return false;
    if (lorSearch) {
      const q = lorSearch.toLowerCase();
      const hay = `${d.id} ${d.donor} ${d.email ?? ''} ${d.campaign} ${d.receipt} ${d.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const financePoolTxns = donations.filter(d => financePool.has(d.id)).map(d => ({ id: d.id, donor: d.donor, amount: d.amount, date: d.date }));
  const recordPoolTxns = donations.filter(d => recordPool.has(d.id)).map(d => ({ id: d.id, donor: d.donor, amount: d.amount, date: d.date }));

  const allCollapsed = kpiCollapsed && campaignPerformanceCollapsed;
  function toggleAll() { if (allCollapsed) { setKpiCollapsed(false); setCampaignPerformanceCollapsed(false); } else { setKpiCollapsed(true); setCampaignPerformanceCollapsed(true); } }

  /* Sub-tabs config under Task Management.
     §Per spec: "with the post receipt the resolve tab should be Post
     Receipt?" — the AUTHORISE sub-tab is renamed to "Post Receipt" since
     that's the action that happens there (post receipt + record to LOR).
     The old RESOLVE sub-tab is removed (type-03 / exception SOP is gone —
     refund/resolve is now an ad-hoc action via the per-row gear icon's
     "Process for return" + the Add Note button at the bottom of the
     expanded row). Per spec: "didn't we agree if delegate is off or if
     task is delegated the executive may authorise the ledger for receipt
     issuance and issue the receipt?" — the Post Receipt tab is shown to
     Executives when delegateWorkflowOn === false (Delegate OFF), so they
     can post receipts + lock as record themselves. */
  const subTabsConfig = [
    { id: 'verify' as SubTabId, label: 'Verify', count: verifyCount, icon: (cls?: string) => <CheckIcon className={cls ?? 'w-3.5 h-3.5'}/> },
    // §Post Receipt tab — Manager always sees it; Executive sees it when Delegate is OFF
    ...((role === 'Manager' || delegateWorkflowOn === false) ? [{ id: 'authorise' as SubTabId, label: 'Post Receipt', count: authoriseCount, icon: (cls?: string) => <ShieldIcon className={cls ?? 'w-3.5 h-3.5'}/> }] : []),
    // §Resolve sub-tab removed — type-03 SOP is gone. Refund/resolve is now ad-hoc via gear icon's "Process for return" + Add Note button.
  ];

  /* §Change 6 — Live tab added between Mail and Tasks */
  const liveCount = liveTxns.filter(t => t.stage !== 'completed' && t.stage !== 'failed' && t.stage !== 'abandoned').length;
  const mainTabsConfig: { id: MainTabId; label: string; icon: (cls?: string) => JSX.Element; badge?: number }[] = [
    { id: 'performance', label: 'Performance Dashboard', icon: (cls?: string) => <ActivityIcon className={cls ?? 'w-3.5 h-3.5'}/> },
    { id: 'mail', label: 'Fundraising Mail', icon: (cls?: string) => <InboxIcon className={cls ?? 'w-3.5 h-3.5'}/>, badge: newMailCount },
    { id: 'tasks', label: 'Task Management', icon: (cls?: string) => <ListIcon className={cls ?? 'w-3.5 h-3.5'}/> },
    { id: 'lor', label: 'LOR', icon: (cls?: string) => <LockIcon className={cls ?? 'w-3.5 h-3.5'}/>, badge: lockedDonations.length },
    { id: 'live', label: 'Live', icon: (cls?: string) => <BroadcastIcon className={cls ?? 'w-3.5 h-3.5'}/>, badge: liveCount },
    { id: 'faq', label: 'FAQ', icon: (cls?: string) => <HelpIcon className={cls ?? 'w-3.5 h-3.5'}/> },
  ];

  const openEmail = openEmailId ? emails.find(e => e.id === openEmailId) : undefined;

  return (
    <div className="space-y-4">
      {/* §Standardized top navigation header — combines the welcome
          banner (Good morning + Online + date), YUTP/TAZU filter, and
          gear icon into one row. Audit Log is moved into the gear menu.
          Per user spec: "combine the good morning user live status date
          and the gear and yutp/tazu move the log into the gear." */}
      <div className="flex items-center gap-3 flex-wrap border rounded-lg p-3 bg-card">
        {/* §LEFT — BACK-END badge + title */}
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">Fund-Raising Ledger</h2>

        {/* §CENTER — Welcome + Online + date (inline, no separate card) */}
        <div className="flex items-center gap-2 min-w-0">
          {role === 'Manager'
            ? <ShieldIcon className="w-4 h-4 text-purple-700 flex-shrink-0"/>
            : <UserIcon className="w-4 h-4 text-blue-700 flex-shrink-0"/>}
          <span className="text-[12px] font-semibold text-foreground truncate">
            Good morning, {role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad'}
          </span>
          <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline">(admin-{role === 'Manager' ? '005' : '001'} · {role})</span>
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

        {/* §RIGHT — YUTP/TAZU filter + Reset + Gear (with Audit Log moved into gear) */}
        <div className="ml-auto flex items-center gap-2">
          {/* §YUTP/TAZU filter toggle */}
          <div className="flex border rounded-md overflow-hidden" title="Filter by YUTP (general donations) or TAZU (zakat-specific) staff">
            <button onClick={()=>setSopFilter('ALL')} className={`px-2.5 py-1 text-[11px] ${sopFilter==='ALL'?'bg-gray-700 text-white font-medium':'bg-white text-muted-foreground hover:bg-muted/50'}`}>All</button>
            <button onClick={()=>setSopFilter('YUTP')} className={`px-2.5 py-1 text-[11px] border-l ${sopFilter==='YUTP'?'bg-blue-600 text-white font-medium':'bg-white text-muted-foreground hover:bg-muted/50'}`}>YUTP</button>
            <button onClick={()=>setSopFilter('TAZU')} className={`px-2.5 py-1 text-[11px] border-l ${sopFilter==='TAZU'?'bg-amber-600 text-white font-medium':'bg-white text-muted-foreground hover:bg-muted/50'}`}>TAZU</button>
          </div>
          {hasActiveFilters && (
            <Button variant="outline" size="sm" className="text-[11px] h-8" onClick={resetFilters} title="Clear all filters">
              <svg className="w-3 h-3 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              Reset
            </Button>
          )}
          {/* §Gear icon — opens dropdown with: user switcher, page
              navigation, Audit Log (moved here from the header), and
              Account Management link. Per user spec: "move the log into
              the gear." */}
          <div className="relative">
            <button
              type="button"
              onClick={()=>setGearMenuOpen(o=>!o)}
              className="p-1.5 border rounded-md hover:bg-muted/40 text-foreground"
              title={`Account: ${role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad'} — click to switch user, navigate, view audit log, or manage access`}
            >
              <GearIcon className="w-4 h-4"/>
            </button>
            {gearMenuOpen && (
              <div className="absolute right-0 top-full mt-1 z-50 w-72 border rounded-md bg-white shadow-lg">
                {/* §Signed-in user card */}
                <div className="p-3 border-b bg-muted/20">
                  <div className="text-[12px] font-semibold flex items-center gap-1.5">
                    {role === 'Manager' ? <ShieldIcon className="w-3.5 h-3.5 text-purple-700"/> : <UserIcon className="w-3.5 h-3.5 text-blue-700"/>}
                    {role === 'Manager' ? 'Ahmad Wardi' : 'Sara Ahmad'}
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono mt-0.5">{role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'sara.ahmad@utp.edu.my'} · {role}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Admin ID: admin-{role === 'Manager' ? '005' : '001'}</div>
                </div>
                {/* §Switch account */}
                <div className="p-2 border-b">
                  <div className="text-[10px] text-muted-foreground px-1 pb-1">Switch user account</div>
                  <div className="grid grid-cols-2 gap-1">
                    <button onClick={()=>{ setRole('Executive'); setGearMenuOpen(false); }} className={`px-2 py-1.5 text-[11px] rounded border transition-colors ${role==='Executive' ? 'bg-gray-700 text-white border-gray-700' : 'border-gray-300 hover:bg-muted/40 bg-white'}`}>
                      <UserIcon className="w-3 h-3 inline mr-1"/>
                      <div>
                        <div className="font-medium">Sara Ahmad</div>
                        <div className={`text-[9px] ${role==='Executive' ? 'text-white/80' : 'text-muted-foreground'}`}>Executive</div>
                      </div>
                    </button>
                    <button onClick={()=>{ setRole('Manager'); setGearMenuOpen(false); }} className={`px-2 py-1.5 text-[11px] rounded border transition-colors text-left ${role==='Manager' ? 'bg-gray-700 text-white border-gray-700' : 'border-gray-300 hover:bg-muted/40 bg-white'}`}>
                      <ShieldIcon className="w-3 h-3 inline mr-1"/>
                      <div>
                        <div className="font-medium">Ahmad Wardi</div>
                        <div className={`text-[9px] ${role==='Manager' ? 'text-white/80' : 'text-muted-foreground'}`}>Manager</div>
                      </div>
                    </button>
                  </div>
                </div>
                {/* §Delegate workflow toggle — when OFF, Manager → Executive
                    delegation is skipped: both roles can verify + push to
                    record. When ON (default), the standard Manager →
                    Executive delegation is enforced. Per spec: "in settings
                    can we have toggle delegate on off." */}
                <div className="p-2 border-b">
                  <div className="text-[10px] text-muted-foreground px-1 pb-1">Workflow delegate</div>
                  <label className="flex items-center justify-between gap-2 px-1 py-1 cursor-pointer">
                    <div className="text-[10px] leading-tight">
                      <div className="font-medium text-foreground">{delegateWorkflowOn ? 'Delegate ON' : 'Delegate OFF'}</div>
                      <div className="text-[9px] text-muted-foreground mt-0.5">
                        {delegateWorkflowOn
                          ? 'Manager → Executive hand-off enforced. Manager delegates, Executive verifies/resolves, returns to Manager for authorise.'
                          : 'No hand-off — both roles can verify + push to record. Authorise (send receipt) can be done by either role.'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={()=>setDelegateWorkflowOn(o=>!o)}
                      className={`relative w-9 h-5 rounded-full transition-colors flex-shrink-0 ${delegateWorkflowOn ? 'bg-emerald-500' : 'bg-gray-300'}`}
                      title={delegateWorkflowOn ? 'Click to turn delegate OFF — both roles can verify + record' : 'Click to turn delegate ON — enforce Manager → Executive hand-off'}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${delegateWorkflowOn ? 'translate-x-4' : ''}`}/>
                    </button>
                  </label>
                  <p className="text-[9px] text-muted-foreground italic px-1 pt-1">Affects YUTP-02 / TAZU-02 (with tax receipt) flow only — YUTP-01 / TAZU-01 are 2-step regardless.</p>
                </div>
                {/* §Navigate to — Fund-Raising Ledger (current page, with
                    bookmark indicator) first, then Audit Log nested under
                    it, then other pages, then Log out. Per user spec:
                    "in navigate to: add Fund Raising Ledger (add small left
                    side bookmark to note page is currently here) move audit
                    log as nested here. Compliance & Data Governance, Reports
                    and Analytics, Account Management, Log out." */}
                <div className="p-2 border-b">
                  <div className="text-[10px] text-muted-foreground px-1 pb-1">Navigate to</div>
                  <div className="space-y-0.5">
                    {/* §Fund-Raising Ledger — current page, shown with a left
                        bookmark indicator (blue bar) to denote "you are here" */}
                    <div className="flex items-center gap-0 text-[11px]">
                      <span className="w-1 h-6 bg-blue-500 rounded-l-sm flex-shrink-0"/>
                      <button className="w-full text-left px-2 py-1.5 bg-blue-50 rounded-r flex items-center gap-1.5" title="You are currently on this page">
                        <svg className="w-3 h-3 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 8h6"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>
                        Fund-Raising Ledger
                        <Badge variant="outline" className="text-[8px] ml-auto border-blue-300 text-blue-700 bg-blue-50">here</Badge>
                      </button>
                    </div>
                    {/* §Audit Log — nested under Fund-Raising Ledger */}
                    <button onClick={()=>{ setGearMenuOpen(false); setShowAuditLog(true); }} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded flex items-center gap-1.5 pl-5">
                      <FileTextIcon className="w-3 h-3"/>
                      ↳ Audit Log
                    </button>
                    <button onClick={()=>{ setGearMenuOpen(false); navigateTo('contribution-backend'); }} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded flex items-center gap-1.5">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 8h6"/></svg>
                      Contribution Management
                    </button>
                    <button onClick={()=>{ setGearMenuOpen(false); navigateTo('compliance'); }} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded flex items-center gap-1.5">
                      <ShieldIcon className="w-3 h-3"/>
                      Compliance & Data Governance
                    </button>
                    <button onClick={()=>{ setGearMenuOpen(false); navigateTo('reports'); }} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded flex items-center gap-1.5">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 17 9 11 13 15 21 7"/></svg>
                      Reports & Analytics
                    </button>
                    <button onClick={()=>{ setGearMenuOpen(false); navigateTo('account-management'); }} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded flex items-center gap-1.5">
                      <UserIcon className="w-3 h-3"/>
                      Account Management
                      <Badge variant="outline" className="text-[9px] ml-auto border-purple-300 text-purple-700 bg-purple-50">admin</Badge>
                    </button>
                  </div>
                </div>
                {/* §Log out */}
                <div className="p-2">
                  <button onClick={()=>{ setGearMenuOpen(false); alert('Wireframe: Log out — would redirect to login page.'); }} className="w-full text-left px-2 py-1.5 hover:bg-red-50 text-[11px] rounded flex items-center gap-1.5 text-red-600">
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                    Log out
                  </button>
                </div>
                {/* §Access hint */}
                <div className="p-2 bg-muted/10">
                  <div className="text-[10px] text-muted-foreground leading-relaxed">
                    <strong className="text-foreground">Account Management:</strong> Admin has full rights to delegate dashboard/ledger access as Manager or Executive, plus Contribution Management + Compliance & Data Governance pages.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* §MAIN TABS — Performance Dashboard | Fundraising Mail | Task Management ▾ | LOR */}
      <div className="flex items-center gap-1 border-b overflow-x-auto flex-wrap">
        {mainTabsConfig.map(t => {
          const isActive = mainTab === t.id;
          const isTaskGroup = t.id === 'tasks';
          return (
            <Fragment key={t.id}>
              <button
                onClick={() => {
                  if (isTaskGroup) {
                    // §Pooled tab group — expand/collapse to show 3 sub-tabs
                    setTaskGroupExpanded(prev => {
                      const nextExpanded = !prev;
                      if (!nextExpanded && mainTab === 'tasks') {
                        // collapse: jump to mail
                        setMainTab('mail');
                      } else if (nextExpanded) {
                        setMainTab('tasks');
                      }
                      return nextExpanded;
                    });
                  } else {
                    setMainTab(t.id);
                    if (t.id !== 'tasks') setTaskGroupExpanded(false);
                  }
                  setTaskFilter(null);
                }}
                className={`px-4 py-2 text-[11px] font-medium border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${isActive ? 'border-gray-700 text-gray-700' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                title={isTaskGroup ? 'Pooled tab group — click to expand Verify / Authorise / Resolve sub-tabs' : `Switch to ${t.label}`}
              >
                {t.icon('w-3.5 h-3.5 inline -mt-0.5')} {t.label}
                {/* §Change 2 — Task Management chevron: right when collapsed,
                    down when expanded. Sub-tabs slide in from the left. */}
                {isTaskGroup && (
                  taskGroupExpanded
                    ? <ChevronDownIcon className="w-2.5 h-2.5 transition-transform"/>
                    : <ChevronRightIcon className="w-2.5 h-2.5 transition-transform"/>
                )}
                {t.badge !== undefined && t.badge > 0 && (
                  <Badge variant="secondary" className={`text-[11px] border-0 ${isActive ? 'bg-gray-100 text-gray-700' : 'bg-muted'}`}>{t.badge}</Badge>
                )}
              </button>
              {/* §Sub-tabs for Task Management — appear inline when expanded */}
              {isTaskGroup && taskGroupExpanded && (
                <div className="inline-flex items-center gap-0.5 ml-1 pl-2 border-l">
                  {subTabsConfig.map(st => (
                    <button
                      key={st.id}
                      onClick={(e) => { e.stopPropagation(); setMainTab('tasks'); setSubTab(st.id); setTaskFilter(null); }}
                      className={`px-2.5 py-1.5 text-[10px] font-medium rounded-md border transition-colors whitespace-nowrap inline-flex items-center gap-1 ${mainTab === 'tasks' && subTab === st.id ? 'bg-gray-100 border-gray-400 text-gray-700' : 'border-transparent text-muted-foreground hover:bg-muted/50'}`}
                      title={`Switch to ${st.label} sub-tab`}
                    >
                      {st.icon('w-3 h-3 inline -mt-0.5')} {st.label}
                      <Badge variant="secondary" className={`text-[10px] border-0 ${mainTab === 'tasks' && subTab === st.id ? 'bg-gray-200 text-gray-700' : 'bg-muted'}`}>{st.count}</Badge>
                    </button>
                  ))}
                </div>
              )}
            </Fragment>
          );
        })}
        <div className="ml-auto flex items-center gap-2 text-[10px] text-muted-foreground px-2">
          <span>YUTP <strong className="text-blue-700">{yutpCount}</strong></span>
          <span>·</span>
          <span>TAZU <strong className="text-amber-700">{zakatCount}</strong></span>
        </div>
      </div>

      {/* §OneUptime monitoring — always visible at top (below header, above tabs).
          Per user spec: "refer to the old previous file add it as part of
          the Performance Management for both executive and fundraising ledger". */}
      <OneUptimeMonitoring/>

      {/* §PERFORMANCE DASHBOARD TAB — KPI tiles + Campaign Performance table
          (Change 9 — was always-visible, now a tab) */}
      {mainTab === 'performance' && (
        <Fragment>
          {/* §Collapse / Expand All toggle */}
          <div className="flex items-center justify-end mb-2">
            <button type="button" onClick={toggleAll} className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-medium text-muted-foreground border rounded-md hover:bg-muted/30" title={allCollapsed ? 'Expand KPI + Campaign' : 'Collapse KPI + Campaign'}>
              <ChevronDownIcon className={`w-3 h-3 transition-transform ${allCollapsed ? '' : 'rotate-180'}`}/>
              {allCollapsed ? 'Expand All' : 'Collapse All'}
            </button>
          </div>

          {/* A. KPI TILES */}
          <Card className="border-dashed mb-4">
            <button type="button" onClick={() => setKpiCollapsed(o => !o)} className="w-full flex items-center justify-between p-3 hover:bg-muted/30" title={kpiCollapsed ? 'Expand KPI tiles' : 'Collapse KPI tiles'}>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-semibold">Fund-Raising KPI Tiles</h4>
                <Badge variant="outline" className="text-[9px]">6 metrics · click any tile to expand breakdown inline</Badge>
              </div>
              <ChevronDownIcon className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${kpiCollapsed ? '' : 'rotate-180'}`}/>
            </button>
            {!kpiCollapsed && (
              <CardContent className="p-3 pt-0 border-t">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  {LEDGER_KPI_TILES.map(tile => {
                    const isExpanded = kpiBreakdownTile === tile.label;
                    return (
                      <Fragment key={tile.label}>
                        <button
                          type="button"
                          onClick={()=>setKpiBreakdownTile(isExpanded ? null : tile.label)}
                          className={`border rounded-md p-4 bg-white text-left transition-colors cursor-pointer ${isExpanded ? 'border-blue-500 ring-2 ring-blue-200 bg-blue-50/30' : 'hover:border-blue-400 hover:bg-blue-50/30'}`}
                          title={isExpanded ? `Click to collapse ${tile.label} breakdown` : `Click to expand ${tile.label} breakdown inline`}
                        >
                          <div className="text-[10px] text-muted-foreground flex items-center justify-between">
                            <span>{tile.label}</span>
                            {/* §Chevron: right-pointing when collapsed, down when expanded */}
                            {isExpanded
                              ? <ChevronDownIcon className="w-2.5 h-2.5 text-blue-600"/>
                              : <ChevronRightIcon className="w-2.5 h-2.5 text-muted-foreground"/>}
                          </div>
                          <div className="text-xl font-bold text-foreground">{tile.value}</div>
                          {tile.progress !== undefined
                            ? <Progress value={tile.progress} className="h-1.5 mt-2"/>
                            : tile.sub && <div className={`text-[9px] ${tile.subCls || 'text-muted-foreground'}`}>{tile.sub}</div>}
                          <div className="text-[9px] text-muted-foreground mt-1.5 italic">{isExpanded ? 'Click to collapse ↑' : 'Click to expand breakdown →'}</div>
                        </button>
                      </Fragment>
                    );
                  })}
                </div>
                {/* §Inline breakdown — shows below the grid when a tile
                    is selected. Renders the breakdown rows + "View full
                    list" button. Per user spec: "the fund raising KPI
                    tiles expand not open modal pop up". */}
                {(() => {
                  const tile = LEDGER_KPI_TILES.find(t => t.label === kpiBreakdownTile);
                  if (!tile) return null;
                  const toneCls: Record<string, string> = {
                    blue: 'border-blue-300 text-blue-700 bg-blue-50/60',
                    amber: 'border-amber-300 text-amber-700 bg-amber-50/60',
                    emerald: 'border-emerald-300 text-emerald-700 bg-emerald-50/60',
                    gray: 'border-gray-300 text-gray-700 bg-gray-50/60',
                    red: 'border-red-300 text-red-700 bg-red-50/60',
                  };
                  return (
                    <div className="mt-3 border-t pt-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[11px] font-semibold flex items-center gap-1.5">
                          <ActivityIcon className="w-3 h-3"/>
                          {tile.label} — Breakdown
                        </div>
                        <button onClick={()=>setKpiBreakdownTile(null)} className="text-[10px] text-muted-foreground hover:text-foreground" title="Close breakdown">✕ Close</button>
                      </div>
                      {/* §Breakdown rows — inline */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                        {tile.breakdown.map((b, i) => (
                          <div key={i} className={`border rounded-md p-2 ${toneCls[b.tone] || toneCls.gray} flex items-center justify-between gap-2`}>
                            <div className="flex-1 min-w-0">
                              <div className="text-[11px] font-medium">{b.label}</div>
                              {b.sub && <div className="text-[10px] opacity-80">{b.sub}</div>}
                            </div>
                            <div className="text-[14px] font-bold flex-shrink-0">{b.value}</div>
                          </div>
                        ))}
                      </div>
                      {/* §Expanded list hint + View full list button */}
                      <div className="border-t pt-2 mt-2 flex items-center justify-between gap-2 flex-wrap">
                        <div className="text-[10px] text-muted-foreground flex-1 min-w-0">{tile.expandedList}</div>
                        <Button
                          size="sm"
                          className="text-[11px] h-7 bg-blue-600 hover:bg-blue-700 text-white flex-shrink-0"
                          onClick={() => {
                            setKpiBreakdownTile(null);
                            if (tile.linkTo === 'tasks') {
                              setMainTab('tasks');
                            } else if (tile.linkTo === 'campaign') {
                              setMainTab('performance');
                              setCampaignPerformanceCollapsed(false);
                            } else {
                              setMainTab('tasks');
                            }
                          }}
                        >
                          <ArrowRightIcon className="w-3 h-3 mr-1"/> View full list
                        </Button>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            )}
          </Card>

          {/* B. Campaign Performance Management */}
          <Card className="border-dashed">
            <button type="button" onClick={() => setCampaignPerformanceCollapsed(o => !o)} className="w-full flex items-center justify-between p-3 hover:bg-muted/30" title={campaignPerformanceCollapsed ? 'Expand' : 'Collapse'}>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-xs font-semibold">Campaign Performance Management</h4>
                <p className="text-[10px] text-muted-foreground">GC012 — Progress-to-goal, donor acquisition/retention, source attribution, gift-size trends, time-to-goal projection</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Badge variant="outline" className="text-[9px]">Appendix C Table</Badge>
                <ChevronDownIcon className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${campaignPerformanceCollapsed ? '' : 'rotate-180'}`}/>
              </div>
            </button>
            {!campaignPerformanceCollapsed && (
              <CardContent className="p-0 border-t">
                <div className="overflow-x-auto">
                  <table className="w-full text-[10px]">
                    <thead>
                      <tr className="border-b bg-muted/30">
                        <th className="text-left p-2 font-medium w-6"></th>
                        <th className="text-left p-2 font-medium">Campaign</th>
                        <th className="text-right p-2 font-medium">Raised</th>
                        <th className="text-right p-2 font-medium">Goal</th>
                        <th className="text-center p-2 font-medium">%</th>
                        <th className="text-right p-2 font-medium">Donors</th>
                        <th className="text-center p-2 font-medium">NPS</th>
                        <th className="text-center p-2 font-medium">Status</th>
                        <th className="text-right p-2 font-medium">Est. Days to Goal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {LEDGER_CAMPAIGNS.map(c => {
                        const pct = Math.round(c.raised / c.goal * 100);
                        const isExpanded = expandedCampaign === c.id;
                        return (
                          <Fragment key={c.id}>
                            <tr className={`border-b hover:bg-muted/20 cursor-pointer ${isExpanded ? 'bg-muted/30' : ''}`} onClick={()=>setExpandedCampaign(isExpanded ? null : c.id)} title={isExpanded ? 'Click to collapse' : 'Click to expand donor acquisition / retention / source attribution'}>
                              <td className="p-2 text-center">
                                <ChevronRightIcon className={`w-3 h-3 text-muted-foreground transition-transform inline ${isExpanded ? 'rotate-90' : ''}`}/>
                              </td>
                              <td className="p-2 font-medium max-w-[200px] truncate">{c.name}</td>
                              <td className="p-2 text-right">RM {c.raised.toLocaleString()}</td>
                              <td className="p-2 text-right text-muted-foreground">RM {c.goal.toLocaleString()}</td>
                              <td className="p-2 text-center"><div className="flex items-center gap-1"><Progress value={pct} className="w-12 h-1.5"/><span className="font-mono">{pct}%</span></div></td>
                              <td className="p-2 text-right">{c.donors}</td>
                              <td className="p-2 text-center"><Badge variant={c.id === 'C001' ? 'default' : 'secondary'} className="text-[9px]">{c.nps}</Badge></td>
                              <td className="p-2 text-center"><Badge variant={c.status === 'Completed' ? 'secondary' : 'outline'} className="text-[9px]">{c.status}</Badge></td>
                              <td className="p-2 text-right text-muted-foreground">{c.estDaysToGoal}</td>
                            </tr>
                            {isExpanded && (
                              <tr className="bg-muted/10">
                                <td colSpan={9} className="p-3 border-t">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[10px]">
                                    <div className="border rounded p-2 bg-white">
                                      <div className="font-semibold text-muted-foreground uppercase mb-1.5">Donor Acquisition</div>
                                      <div className="space-y-1">
                                        <div className="flex justify-between"><span className="text-muted-foreground">New donors</span><span className="font-semibold text-emerald-600">{c.acquisition.newDonors}</span></div>
                                        <div className="flex justify-between"><span className="text-muted-foreground">Returning donors</span><span className="font-semibold">{c.acquisition.returningDonors}</span></div>
                                        <div className="flex justify-between"><span className="text-muted-foreground">Churn rate</span><span className="font-semibold text-amber-700">{c.acquisition.churnRate}</span></div>
                                      </div>
                                    </div>
                                    <div className="border rounded p-2 bg-white">
                                      <div className="font-semibold text-muted-foreground uppercase mb-1.5">Retention</div>
                                      <div className="space-y-1.5">
                                        <div className="flex justify-between"><span className="text-muted-foreground">Retention rate</span><span className="font-semibold">{c.retention.rate}</span></div>
                                        <div className="flex items-center gap-1 text-[10px]">
                                          <span className="text-muted-foreground">Trend:</span>
                                          {c.retention.trend === 'up' && <Badge variant="secondary" className="text-[9px] bg-emerald-100 text-emerald-700 border-0">↑ Up</Badge>}
                                          {c.retention.trend === 'down' && <Badge variant="secondary" className="text-[9px] bg-red-100 text-red-700 border-0">↓ Down</Badge>}
                                          {c.retention.trend === 'flat' && <Badge variant="secondary" className="text-[9px] bg-gray-100 text-gray-700 border-0">→ Flat</Badge>}
                                        </div>
                                        <div className="text-[9px] text-muted-foreground leading-tight">End date: {c.endDate}</div>
                                      </div>
                                    </div>
                                    <div className="border rounded p-2 bg-white">
                                      <div className="font-semibold text-muted-foreground uppercase mb-1.5">Source Attribution</div>
                                      <div className="space-y-1.5">
                                        {c.sources.map(s => (
                                          <div key={s.channel} className="flex items-center gap-1.5">
                                            <span className="text-[10px] w-28 truncate">{s.channel}</span>
                                            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${s.pct}%` }}/></div>
                                            <span className="text-[9px] text-muted-foreground w-7 text-right">{s.pct}%</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            )}
          </Card>
        </Fragment>
      )}

      {/* §FUNDRAISING MAIL TAB — full-width inbox + modal popup for the
          opened email. The previous split-grid layout (col-span-2/3) was
          too narrow on the inbox side, causing the search bar, campaign
          dropdown, status filter tabs, and Resolve button to overlap with
          the email read-view. Modal popup fixes the overlap by giving the
          inbox the full width and overlaying the email detail on top. */}
      {/* §Fundraising Mail tab — uses the same LinkEmailSideBySideModal
          layout as the Task Manager mail icon, but in inline mode (not a
          modal popup). Per user spec: "copy this email view as a whole
          (left and right) aside from the title link email- transaction id
          to the tab fundraising email."
          The only difference: title is "Fundraising Mail" (not "Link Email
          — Transaction ID"), no specific transaction context, and
          onLinkEmail opens the email modal for viewing/linking. */}
      {mainTab === 'mail' && (
        <Fragment>
          <LinkEmailSideBySideModal
            open={true}
            onClose={()=>{}}
            donationId=""
            donation={undefined}
            poolEmails={emails}
            linkedEmails={[]}
            onLinkEmail={(emailId)=>{ const e = emails.find(em=>em.id===emailId); if (e) setOpenEmailId(e.id); }}
            onOpenEmail={(email)=>setOpenEmailId(email.id)}
            onUnlinkEmail={undefined}
            onUploadFile={importFromOutlook}
            onStatusChange={(emailId, status)=>statusChangeEmail(emailId, status)}
            onAssign={(emailId, staffName)=>assignEmail(emailId, staffName)}
            onUpdateNotes={(emailId, notes)=>updateEmailNotes(emailId, notes)}
            staffList={STAFF_MEMBERS}
            role={role}
            donations={donations}
            inline
          />
          {/* §Email detail modal — opens when an email is clicked for
              full reply/forward/linking actions. */}
          <EmailModal
            open={!!openEmail}
            onClose={()=>setOpenEmailId(null)}
            title={openEmail?.subject}
            subtitle={openEmail ? `${openEmail.fromName ?? openEmail.from} · ${openEmail.date}` : undefined}
            wide
          >
            {openEmail && (
              <EmailSidePanel
                email={openEmail}
                onClose={()=>setOpenEmailId(null)}
                onLink={(txnId)=>{ linkEmail(openEmail.id, txnId); }}
                onPickUp={()=>pickUpEmail(openEmail.id)}
                onMarkResolved={()=>resolveEmail(openEmail.id)}
                onMarkUnresolved={()=>markEmailUnresolved(openEmail.id)}
                onToggleRead={()=>toggleEmailRead(openEmail.id)}
                onToggleFollowUp={()=>toggleEmailFollowUp(openEmail.id)}
                onAssign={(s)=>assignEmail(openEmail.id, s)}
                onUpdateNotes={(n)=>updateEmailNotes(openEmail.id, n)}
                onReply={(t)=>replyEmail(openEmail.id, t)}
                onForward={(to)=>forwardEmail(openEmail.id, to)}
                onStatusChange={(s)=>statusChangeEmail(openEmail.id, s)}
                donations={donations}
                role={role}
                staffList={STAFF_MEMBERS}
              />
            )}
          </EmailModal>
        </Fragment>
      )}

      {/* §Change 6 — LIVE TAB */}
      {mainTab === 'live' && (
        <LiveTransactionsPanel
          txns={liveTxns}
          onOfferChatbot={offerChatbot}
          onOpenChat={openLiveChat}
          onDelegate={delegateLiveTxn}
        />
      )}

      {/* §TASK MANAGEMENT TAB — sidebar + main area (only visible when tasks active).
          §When an email is open (from the Fundraising Mail tab or this tab),
          it now opens in a modal popup overlay (see EmailModal at the top of
          the render). Previously it constrained the task table to col-span-3
          which caused the action buttons to overlap; modal fixes that. */}
      {mainTab === 'tasks' && (
        <div className="flex flex-col md:flex-row gap-4">
          <TaskSidebar items={taskItems} activeFilter={taskFilter}/>

          <div className="flex-1 min-w-0 space-y-4">
            {/* FILTER CARD (kept) */}
            <Card className="border-dashed">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <CardTitle className="text-sm">Filter Donations</CardTitle>
                    <p className="text-[11px] text-muted-foreground">Filter by time, category, search, and YUTP/TAZU scope.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* §Account Balance Widget — Manager-only live bank
                        balance-inquiry pull, masked by default. Lives inside
                        the Filter Donations card (the ledger's previous
                        location) per spec: "the placement of balance should
                        be in the ledger the previous location." Scope
                        adapts to the YUTP/TAZU filter: YUTP shows the CIMB
                        account; TAZU shows the Bank Islam account; ALL
                        shows both with a YUTP/TAZU toggle. */}
                    <AccountBalanceWidget isManager={role === 'Manager'} scope={sopFilter === 'YUTP' ? 'YUTP' : sopFilter === 'TAZU' ? 'TAZU' : 'ALL'}/>
                    {/* §Change 3 — Legend (now uses a table icon + actual SVG icons in the table) */}
                    <LegendButton/>
                    {/* §Finance Pool REMOVED — with direct CIMB/Bank Islam
                        bank reconciliation (BankReconciliationPanel), the
                        payment is auto-verified against the bank deposit
                        row; Finance no longer needs a manual validation
                        pool. The Record Pool below is retained as the
                        "pending email approval" pool. */}
                    {/* §Batch Request dropdown — consolidated per spec:
                        "button verify pool record pool should be better
                        managed under one term batch request. in it it
                        should have the Record, Verify and new Email Receipt."
                        Replaces the separate Verify Pool + Record Pool
                        buttons. Each action is enabled/disabled based on
                        the selected txns' current SOP state:
                          - Verify: enabled when ≥1 selected txn is still
                            in VERIFY (unverified)
                          - Record: enabled when ≥1 selected txn is
                            verified + pending record
                          - Post Receipt: enabled when ≥1 selected txn is
                            in AUTHORISE (type-02 with tax receipt) */}
                    <BatchRequestDropdown
                      selectedTxnIds={selectedTxnIds}
                      setSelectedTxnIds={setSelectedTxnIds}
                      donations={donations}
                      getOrCreateSOP={getOrCreateSOP}
                      updateSOP={updateSOP}
                      logActivityFor={logActivityFor}
                      role={role}
                      recordPoolTxns={recordPoolTxns}
                      onOpenRecordPool={()=>setShowRecordPool(o=>!o)}
                      recordPoolOpen={showRecordPool}
                      setRecordPoolOpen={setShowRecordPool}
                      onBatchRecord={batchRecord}
                      onRecordOne={recordOne}
                      issueReceipt={(id: string)=>issueReceipt(id)}
                      lockRecord={(id: string)=>lockRecord(id)}
                    />
                  </div>
                </div>
                {(showAffectedOnly || taskFilter) && (
                  <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 bg-amber-50 border border-amber-200 rounded-md text-[11px] text-amber-800">
                    <AlertTriangleIcon className="w-3 h-3"/>
                    <span><strong>Active filter:</strong> {showAffectedOnly ? 'Affected only' : taskFilter === 'pending' ? 'Pending only' : taskFilter === 'failed' ? 'Failed only' : taskFilter === 'affected' ? 'Affected only' : taskFilter === 'tax' ? 'Tax pending only' : taskFilter}</span>
                    <button onClick={()=>{ setShowAffectedOnly(false); setTaskFilter(null); }} className="ml-1 text-amber-700 underline font-medium hover:text-amber-900"><span className="inline-flex items-center gap-0.5">Clear <CloseIcon className="w-2.5 h-2.5"/></span></button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative" ref={categoryFilterRef}>
                    <button onClick={()=>setCategoryFilterOpen(o=>!o)} className={`px-2.5 py-1 rounded-md text-[11px] border transition-colors inline-flex items-center gap-1 ${categoryFilterOpen||selectedCatFilters.length>0?'bg-gray-50 border-gray-400 text-gray-700':'hover:bg-muted/50'}`} title="Filter by category">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
                      Filter
                      {selectedCatFilters.length>0?<span className="ml-1 inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-gray-700 text-white text-[11px] font-bold">{selectedCatFilters.length}</span>:<span className="ml-1 text-[11px] text-muted-foreground normal-case">All</span>}
                      <ChevronDownIcon className={`w-2.5 h-2.5 transition-transform ${categoryFilterOpen?'rotate-180':''}`}/>
                    </button>
                    {categoryFilterOpen && (
                      <div className="absolute left-0 top-full mt-1 z-50 w-56 border rounded-md bg-white shadow-lg p-2 space-y-1">
                        <div className="flex items-center justify-between px-1 pb-1 border-b"><span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Filter by category</span><button onClick={()=>setSelectedCatFilters([])} className="text-[11px] text-blue-600 underline">Clear</button></div>
                        <div className="max-h-56 overflow-y-auto space-y-0.5">
                          <label className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[11px] hover:bg-muted/50 ${selectedCatFilters.length===0?'bg-gray-50 font-medium':''}`}><input type="checkbox" checked={selectedCatFilters.length===0} onChange={()=>setSelectedCatFilters([])} className="w-3 h-3 accent-gray-700"/><span className="flex-1">All Categories</span></label>
                          <div className="border-t my-0.5"/>
                          {ledgerCategories.map(cat => <label key={cat} className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[11px] hover:bg-muted/50 ${selectedCatFilters.includes(cat)?'bg-gray-50':''}`}><input type="checkbox" checked={selectedCatFilters.includes(cat)} onChange={()=>setSelectedCatFilters(prev=>prev.includes(cat)?prev.filter(x=>x!==cat):[...prev,cat])} className="w-3 h-3 accent-gray-700"/><span className="flex-1">{cat}</span>{cat==='Zakat'&&<span className="text-[11px] text-amber-600">tag</span>}</label>)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex border rounded-md overflow-hidden">
                    <button onClick={()=>setTimeFilter('current')} className={`px-3 py-1.5 text-[11px] transition-colors ${timeFilter==='current'?'bg-gray-700 text-white font-medium':'bg-white text-muted-foreground hover:bg-muted/50'}`} title="Show current-year (2026) transactions">Current</button>
                    <button onClick={()=>setTimeFilter('past')} className={`px-3 py-1.5 text-[11px] transition-colors border-l ${timeFilter==='past'?'bg-gray-700 text-white font-medium':'bg-white text-muted-foreground hover:bg-muted/50'}`} title="Show past-year transactions">Past</button>
                  </div>
                  {/* §CIMB Transaction History List (1.0.3) view limit —
                      max 1 month period per request, max 1 year lookback.
                      When both year + month are selected, the user is in
                      the 1-month window the bank allows. When year only,
                      the wireframe still shows all months but the
                      "Reconcile against CIMB" action will require a
                      specific month. */}
                  {timeFilter==='past' && <select value={yearFilter} onChange={e=>setYearFilter(e.target.value)} className="h-7 text-[11px] border rounded-md px-2 bg-white" title="Filter by year (max 1 year lookback per CIMB txn-history API)"><option value="all">All Years</option>{AVAILABLE_YEARS.filter(y=>Number(y)<2026).slice(0,5).map(y=><option key={y} value={y}>{y}</option>)}</select>}
                  {timeFilter==='past' && <select value={monthFilter} onChange={e=>setMonthFilter(e.target.value)} className="h-7 text-[11px] border rounded-md px-2 bg-white" title="Filter by month — CIMB txn-history max 1-month period per request"><option value="all">All Months</option>{MONTH_NAMES.map((m,i)=><option key={i} value={String(i)}>{m}</option>)}</select>}
                  {timeFilter==='past' && monthFilter !== 'all' && <span className="text-[9px] text-emerald-700 italic">✓ 1-month window — bank reconcile-ready</span>}
                  <select value={sortBy} onChange={e=>setSortBy(e.target.value as 'latest'|'priority')} className="h-7 text-[11px] border rounded-md px-2 bg-white" title="Sort order"><option value="priority">Priority (Verify-first)</option><option value="latest">Latest transaction</option></select>
                  <div className="relative flex-1 min-w-[120px]"><svg className="w-3.5 h-3.5 text-muted-foreground absolute left-2 top-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg><Input type="text" value={search} onChange={e=>setSearch(e.target.value)} className="h-7 text-[11px] pl-7" placeholder="Search TXN ID, donor, email, campaign, receipt..."/></div>
                  {sortedFiltered.length > 14 && <button onClick={()=>setViewAll(v=>!v)} className="px-2.5 py-1 h-7 rounded-md text-[11px] border border-gray-300 text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1 font-medium">{viewAll?'View paginated':'View all'}<ChevronDownIcon className={`w-2.5 h-2.5 transition-transform ${viewAll?'rotate-180':''}`}/></button>}
                </div>
                {/* §CIMB txn-history view-limit note. The ledger follows
                    the bank-side constraint: 14 per page, max 1-month
                    period, max 1-year lookback. Older transactions move
                    to the Ledger of Record (LOR) which retains 7 years. */}
                <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground italic">
                  <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  <span>Current ledger view: <strong>14 records per page</strong> · max <strong>1-month period</strong> per filter · max <strong>1-year lookback</strong> (aligned with CIMB Transaction History List 1.0.3). Records older than 1 year move to the <strong>Ledger of Record (LOR)</strong> — 7-year retention with admin extract / delete soft-copy controls.</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button onClick={toggleEncrypt} className={`px-2.5 py-1 h-7 rounded-md text-[11px] border inline-flex items-center gap-1 font-medium transition-colors ${encryptMode?'bg-amber-100 border-amber-400 text-amber-700':'bg-gray-100 border-gray-400 text-gray-700'}`} title={encryptMode?'Donor names + emails are masked. Click to decrypt.':'Donor names + emails are visible. Click to encrypt.'}><LockIcon className="w-3 h-3"/>{encryptMode?'Decrypt':'Encrypt'}</button>
                  <span className="ml-auto text-[11px] text-muted-foreground">{encryptMode?'PII encrypted':'PII visible'} · Sort: {sortBy==='priority'?'Priority':'Latest'} · Tax: {donations.filter(d=>d.taxExemptionRequested).length} requested</span>
                </div>
              </CardContent>
            </Card>

            {/* LEDGER TABLE — with expandable rows */}
            <Card className="border-dashed" id="ledger-table">
              <CardContent className="p-0">
                {sortedFiltered.length === 0 ? (
                  <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">
                    No transactions in this view. {subTab === 'authorise' && role !== 'Manager' ? 'Switch to Manager role to see the Authorise tab.' : 'Try adjusting filters or switching sub-tabs.'}
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] min-w-[820px]">
                        <thead>
                          <tr className="border-b bg-muted/30">
                            <th className="p-2 w-8"></th>
                            <th className="p-2 w-8 text-center"><Checkbox checked={visible.length > 0 && visible.every(d => selectedTxnIds.has(d.id))} onCheckedChange={(v)=>{ if (v) { setSelectedTxnIds(prev => { const n = new Set(prev); visible.forEach(d => n.add(d.id)); return n; }); } else { setSelectedTxnIds(prev => { const n = new Set(prev); visible.forEach(d => n.delete(d.id)); return n; }); } }} className="w-3 h-3"/></th>
                            <th className="text-left p-2 font-medium">Transaction</th>
                            <th className="text-right p-2 font-medium">Amount (RM)</th>
                            <th className="text-left p-2 font-medium">Verification</th>
                            <th className="text-center p-2 font-medium">Date/Time</th>
                            <th className="text-center p-2 font-medium">SOP</th>
                            <th className="text-center p-2 font-medium">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visible.map(d => {
                            const sop = getOrCreateSOP(d);
                            const currentStepId = getCurrentStepId(sop);
                            const isException = sop.type.endsWith('03');
                            const isZakat = sop.type.startsWith('TAZU');
                            const isExpanded = expandedTxnId === d.id;
                            const isLocked = !!lockedRecords[d.id];
                            const allDone = sop.steps.every(s => s.completed);
                            const actionLabel = subTab === 'verify' ? 'Verify' : subTab === 'authorise' ? 'Authorise' : 'Resolve';
                            const linkedEmails = (sop.linkedEmailIds ?? []).map(id => emails.find(e => e.id === id)).filter(Boolean) as Email[];
                            const txnPendingRequests = pendingDetailRequests[d.id] ?? [];
                            const txnDelegation = delegations[d.id];
                            return (
                              <Fragment key={d.id}>
                                <tr
                                  className={`border-b hover:bg-muted/20 cursor-pointer ${isExpanded ? 'bg-muted/30' : ''} ${isException ? 'bg-red-50/20' : ''} ${isZakat ? 'bg-amber-50/10' : ''} ${allDone ? 'bg-emerald-50/10' : ''}`}
                                  onClick={()=>setExpandedTxnId(isExpanded ? null : d.id)}
                                  title={isExpanded ? 'Click to collapse' : 'Click to expand the SOP workflow'}
                                >
                                  <td className="p-2 text-center">
                                    <ChevronRightIcon className={`w-3 h-3 text-muted-foreground transition-transform inline ${isExpanded ? 'rotate-90' : ''}`}/>
                                  </td>
                                  <td className="p-2 text-center" onClick={e=>e.stopPropagation()}>
                                    <Checkbox checked={selectedTxnIds.has(d.id)} onCheckedChange={(v)=>{ setSelectedTxnIds(prev => { const n = new Set(prev); if (v) n.add(d.id); else n.delete(d.id); return n; }); }} className="w-3 h-3" title="Select for batch Verify Pool / Record Pool"/>
                                  </td>
                                  <td className="p-2">
                                    <div className="flex items-center gap-1 flex-wrap">
                                      <span className="font-mono text-[11px]" title={`Transaction ID: ${d.id}`}>{d.id}</span>
                                      {isLocked && <span title="Record locked — pushed to Record Management" className="text-gray-700 inline-flex"><LockIcon className="w-3 h-3"/></span>}
                                      {/* §Delegated-to-staff icon — shows when this txn has been
                                          delegated to an Executive. Amber/blue person icon with
                                          the delegated staff name as a tooltip. */}
                                      {txnDelegation?.delegatedTo && (
                                        <span className="inline-flex items-center text-blue-700 bg-blue-50 border border-blue-300 rounded px-0.5 py-0.5" title={`Delegated to: ${txnDelegation.delegatedTo}${txnDelegation.piiReleasedFields.size > 0 ? ` — PII released: ${Array.from(txnDelegation.piiReleasedFields).map(f => PII_FIELD_LABELS[f]).join(', ')}` : ' — PII withheld'}`}>
                                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>
                                        </span>
                                      )}
                                      {/* §Pending Detail Requests badge — visible to Manager
                                          when this txn has unresolved detail requests from
                                          Executive(s). */}
                                      {txnPendingRequests.length > 0 && (
                                        <Badge variant="outline" className="text-[9px] border-amber-300 text-amber-700 bg-amber-50 inline-flex items-center gap-0.5" title={`${txnPendingRequests.length} pending detail request(s) — open More Info on the relevant step in the expanded row`}>
                                          <AlertTriangleIcon className="w-2.5 h-2.5"/> {txnPendingRequests.length} pending
                                        </Badge>
                                      )}
                                      {d.isZakat && <Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-700 border-0" title="Zakat transaction">ZKT</Badge>}
                                      {!d.isZakat && <Badge variant="secondary" className="text-[11px] bg-blue-50 text-blue-700 border-0" title="General donation">TXN</Badge>}
                                      <DonorTypeBadge code={d.donorTypeCode}/>
                                      {d.isRecurring && <RecurringIcon/>}
                                      <TaxIcon requested={d.taxExemptionRequested ?? false} issued={!!sop.receiptIssued}/>
                                    </div>
                                    <div className="flex items-center gap-1 mt-0.5 text-[11px]">
                                      <PIIIcon/>
                                      <span className="font-medium" title={encryptMode ? `Encrypted (mask shown). Real name: ${d.donor}` : `Donor name: ${d.donor}`}>{encryptMode ? maskName(d.donor) : d.donor}</span>
                                    </div>
                                    <div className="text-[11px] text-muted-foreground mt-0.5 truncate max-w-[260px]" title={`${d.category} · ${d.campaign}`}>{d.category} · {d.campaign}</div>
                                  </td>
                                  <td className="p-2 text-right font-semibold align-top" title={`Amount: RM ${d.amount.toLocaleString()}`}>{d.amount.toLocaleString()}</td>
                                  <td className="p-2 align-top" onClick={e=>e.stopPropagation()}>
                                    <div className="flex flex-col gap-1">
                                      {/* §Leaner Verification column — per spec, the
                                          multi-line inline card (GW · Verified /
                                          Fin · Confirmed / partnerReferenceNo / amount
                                          / status / Bank ref / Deposit / GW→Fin) is
                                          replaced with a SINGLE clickable chip:
                                          "✓ {CIMB|Bank Islam} auto-verified". On click,
                                          opens BankReconciliationModal with the full
                                          status details. Leaner UI for admin/manager/exec. */}
                                      <BankReconciliationChip donation={d} onClick={()=>setBankReconcileModalTxnId(d.id)}/>
                                      {/* §Mail icon button — click opens the
                                          LinkEmailSideBySideModal which shows the
                                          pool mail (left) + drag-drop target
                                          (right) side-by-side. Per user spec:
                                          "Do the pool mail side by side with the
                                          drag drop for email link." Lives on the
                                          row-level mail button in the Payment
                                          Details cell, NOT under Manager Controls
                                          in the expanded row. */}
                                      <button
                                        type="button"
                                        onClick={(e)=>{ e.stopPropagation(); setRowMailPopoverTxnId(d.id); }}
                                        className={`inline-flex items-center gap-1 w-fit px-1.5 py-0.5 border rounded text-[10px] transition-colors ${
                                          linkedEmails.length > 0
                                            ? 'border-blue-300 bg-blue-50/60 text-blue-700 hover:bg-blue-100'
                                            : 'border-gray-300 bg-gray-50/60 text-gray-400 hover:bg-gray-100'
                                        }`}
                                        title={linkedEmails.length > 0 ? `${linkedEmails.length} email(s) linked — click to open pool mail + drag-drop side-by-side` : 'No emails linked — click to open pool mail + drag-drop side-by-side'}
                                      >
                                        <MailIcon className="w-3 h-3"/>
                                        <span>{linkedEmails.length > 0 ? `Mail (${linkedEmails.length})` : 'Mail'}</span>
                                        <ChevronRightIcon className="w-2.5 h-2.5"/>
                                      </button>
                                    </div>
                                  </td>
                                  <td className="p-2 text-center text-[11px] align-top" title={`Date/time: ${d.date} ${d.time}HRS`}>{d.date}<br/>{d.time}HRS</td>
                                  <td className="p-2 text-center align-top">
                                    <Badge variant="outline" className={`text-[10px] font-mono ${isZakat ? 'border-amber-300 text-amber-700 bg-amber-50' : 'border-blue-300 text-blue-700 bg-blue-50'}`} title={`SOP type: ${SOP_TYPE_LABELS[sop.type]}`}>{sop.type}</Badge>
                                    <div className="text-[9px] text-muted-foreground mt-0.5">{sop.steps.filter(s=>s.completed).length}/{sop.steps.length} done</div>
                                  </td>
                                  <td className="p-2 text-center align-top" onClick={e=>e.stopPropagation()}>
                                    <div className="flex items-center justify-center gap-1 flex-wrap">
                                      {allDone ? (
                                        <Button variant="ghost" size="sm" disabled className="text-[11px] h-7 px-2 text-emerald-700 cursor-not-allowed" title="SOP workflow complete"><CheckIcon className="w-2.5 h-2.5 mr-0.5 inline"/> Done</Button>
                                      ) : isLocked ? (
                                        <Button variant="ghost" size="sm" disabled className="text-[11px] h-7 px-2 text-muted-foreground cursor-not-allowed" title="Record is locked"><LockIcon className="w-2.5 h-2.5 mr-0.5 inline"/> Locked</Button>
                                      ) : (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className={`text-[11px] h-7 px-2 font-medium ${subTab==='authorise'?'text-blue-700':subTab==='resolve'?'text-amber-700':'text-gray-700'}`}
                                          onClick={()=>setExpandedTxnId(isExpanded ? null : d.id)}
                                          title={`Expand this row to ${actionLabel.toLowerCase()} the transaction`}
                                        >
                                          {actionLabel}
                                        </Button>
                                      )}
                                      {/* §Per-row gear icon — opens a menu with
                                          Hold for Review + Process for Return.
                                          Per spec: "add gear icon on each ledger
                                          to hold for review / process for return".
                                          Replaces the old RESOLVE step content. */}
                                      <div className="relative">
                                        <button
                                          type="button"
                                          onClick={(e)=>{ e.stopPropagation(); setRowGearMenuTxnId(rowGearMenuTxnId === d.id ? null : d.id); }}
                                          className={`p-1 border rounded hover:bg-muted/40 ${holdForReviewTxnIds.has(d.id) ? 'border-amber-400 text-amber-700 bg-amber-50/60' : 'border-gray-300 text-gray-600'}`}
                                          title="Hold for review / Process for return"
                                        >
                                          <GearIcon className="w-3 h-3"/>
                                          {holdForReviewTxnIds.has(d.id) && <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-500"/>}
                                        </button>
                                        {rowGearMenuTxnId === d.id && (
                                          <div className="absolute right-0 top-full mt-1 z-50 w-44 border rounded-md bg-white shadow-lg" onClick={e=>e.stopPropagation()}>
                                            <div className="px-2 py-1 border-b text-[9px] text-muted-foreground uppercase tracking-wide">Exception actions</div>
                                            <button
                                              onClick={(e)=>{ e.stopPropagation(); setHoldForReviewTxnIds(prev => { const n = new Set(prev); n.add(d.id); return n; }); logActivityFor(d.id, `Held for review — by ${role} (${role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'sara.ahmad@utp.edu.my'})`); setRowGearMenuTxnId(null); }}
                                              className="w-full text-left px-2 py-1.5 hover:bg-amber-50 text-[10px] text-amber-800 flex items-center gap-1.5"
                                              title="Pause this transaction for review — adds a note + escalates to Manager"
                                            >
                                              <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 8h6"/><path d="M9 12h6"/></svg>
                                              Hold for review
                                            </button>
                                            <button
                                              onClick={(e)=>{ e.stopPropagation(); if (!confirm('Process this transaction for return (refund)? A note will be added to the audit trail.')) return; logActivityFor(d.id, `Process for return initiated — by ${role} (${role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'sara.ahmad@utp.edu.my'})`); setRowGearMenuTxnId(null); alert('Wireframe: refund workflow initiated. Bank Islam (TAZU) / CIMB (YUTP) refund API will be called.'); }}
                                              className="w-full text-left px-2 py-1.5 hover:bg-red-50 text-[10px] text-red-700 flex items-center gap-1.5"
                                              title="Initiate a refund via the bank API — adds a note + starts the refund workflow"
                                            >
                                              <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
                                              Process for return
                                            </button>
                                            {holdForReviewTxnIds.has(d.id) && (
                                              <button
                                                onClick={(e)=>{ e.stopPropagation(); setHoldForReviewTxnIds(prev => { const n = new Set(prev); n.delete(d.id); return n; }); logActivityFor(d.id, `Review resolved — released from hold — by ${role} (${role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'sara.ahmad@utp.edu.my'})`); setRowGearMenuTxnId(null); }}
                                                className="w-full text-left px-2 py-1.5 hover:bg-emerald-50 text-[10px] text-emerald-700 flex items-center gap-1.5 border-t"
                                                title="Release the hold — txn resumes normal workflow"
                                              >
                                                <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                                                Release hold
                                              </button>
                                            )}
                                            {/* §Reverify — sends the txn back to VERIFY with audit trail
                                                + option to add note there (links to the bottom Add Note
                                                button). Per spec: "in the gear action we should add
                                                exception actions reverify and it will send back to
                                                verify but with the trail in and option to add in note
                                                there. (this note should link to the bottom add note)". */}
                                            <button
                                              onClick={(e)=>{
                                                e.stopPropagation();
                                                if (!confirm('Send this transaction back to VERIFY? The audit trail is preserved + a note will be added (links to the bottom Add Note). Use this only when the bank reconciliation needs to be re-checked.')) return;
                                                const sop = getOrCreateSOP(d);
                                                const bankName = sop.type.startsWith('TAZU') ? 'Bank Islam' : 'CIMB';
                                                const ts = new Date().toLocaleString('en-MY',{hour12:false});
                                                // §Re-open the VERIFY step (un-complete it) + stamp the audit trail
                                                updateSOP(d.id, {
                                                  ...sop,
                                                  verifySubstate: `Re-verify requested (was ${bankName} Auto-Verified)`,
                                                  steps: sop.steps.map(s => s.id === 'verify' ? { ...s, completed: false, status: 'Re-verify pending — bank reconciliation needs re-check' } : s),
                                                  auditTrail: { ...(sop.auditTrail ?? { sopType: sop.type }), reverifyRequestedBy: role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'sara.ahmad@utp.edu.my', reverifyRequestedAt: ts, reverifyReason: 'Re-verify requested via gear icon — bank reconciliation needs re-check' },
                                                });
                                                logActivityFor(d.id, `REVERIFY requested — txn sent back to VERIFY — by ${role} (${role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'sara.ahmad@utp.edu.my'}) — note: use the Add Note button at the bottom to record the reason`);
                                                setRowGearMenuTxnId(null);
                                                setExpandedTxnId(d.id); // §Auto-expand the row so the user sees the note button
                                                alert('Wireframe: transaction sent back to VERIFY. The audit trail is preserved. Click "Add note" at the bottom of the expanded row to record the re-verify reason.');
                                              }}
                                              className="w-full text-left px-2 py-1.5 hover:bg-blue-50 text-[10px] text-blue-700 flex items-center gap-1.5 border-t"
                                              title="Send this transaction back to VERIFY — audit trail preserved + add a note at the bottom"
                                            >
                                              <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
                                              Reverify
                                              <span className="text-[8px] text-muted-foreground ml-auto italic">→ VERIFY + note</span>
                                            </button>
                                            {/* §Manager-only actions — moved from the Manager Controls
                                                card (which lived inside the expanded row) into the per-row
                                                gear menu per spec. Visible only when role === 'Manager'.
                                                Delegate opens a nested dropdown to pick an Executive;
                                                Release PII opens a nested panel with per-field checkboxes. */}
                                            {role === 'Manager' && !isLocked && (
                                              <>
                                                <div className="px-2 py-1 border-y border-t text-[9px] text-muted-foreground uppercase tracking-wide bg-purple-50/40">Manager controls</div>
                                                <button
                                                  onClick={(e)=>{ e.stopPropagation(); setRowDelegateMenuTxnId(rowDelegateMenuTxnId === d.id ? null : d.id); }}
                                                  className={`w-full text-left px-2 py-1.5 hover:bg-purple-50 text-[10px] ${delegations[d.id]?.delegatedTo ? 'text-purple-700' : 'text-gray-700'} flex items-center gap-1.5`}
                                                  title="Delegate this transaction to an Executive (Manager-only)"
                                                >
                                                  <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>
                                                  {delegations[d.id]?.delegatedTo ? `Reassign (${delegations[d.id].delegatedTo})` : 'Delegate'}
                                                </button>
                                                {rowDelegateMenuTxnId === d.id && (
                                                  <div className="border-t bg-white p-1 space-y-0.5">
                                                    <div className="text-[9px] text-muted-foreground px-1 pb-0.5">Select an Executive:</div>
                                                    {STAFF_MEMBERS.filter(s => s.role !== 'Compliance Officer').map(s => (
                                                      <button
                                                        key={s.id}
                                                        onClick={(e)=>{ e.stopPropagation(); delegateToExecutive(d.id, s.name); setRowDelegateMenuTxnId(null); setRowGearMenuTxnId(null); }}
                                                        className={`w-full text-left px-2 py-1 hover:bg-blue-50 text-[10px] ${delegations[d.id]?.delegatedTo === s.name ? 'bg-blue-50 border-blue-300' : ''}`}
                                                      >
                                                        <div className="font-medium">{s.name}</div>
                                                        <div className="text-[9px] text-muted-foreground">{s.role}</div>
                                                      </button>
                                                    ))}
                                                    {delegations[d.id]?.delegatedTo && (
                                                      <button
                                                        onClick={(e)=>{ e.stopPropagation(); delegateToExecutive(d.id, ''); setRowDelegateMenuTxnId(null); setRowGearMenuTxnId(null); }}
                                                        className="w-full text-left px-2 py-1 hover:bg-muted/30 text-[10px] text-muted-foreground border-t"
                                                      >
                                                        — Unassign —
                                                      </button>
                                                    )}
                                                  </div>
                                                )}
                                                <button
                                                  onClick={(e)=>{ e.stopPropagation(); setRowPiiPanelTxnId(rowPiiPanelTxnId === d.id ? null : d.id); }}
                                                  className={`w-full text-left px-2 py-1.5 hover:bg-purple-50 text-[10px] ${(delegations[d.id]?.piiReleasedFields?.size ?? 0) > 0 ? 'text-emerald-700' : 'text-gray-700'} flex items-center gap-1.5`}
                                                  title="Choose WHICH PII fields to release to the assigned Executive (Manager-only)"
                                                >
                                                  <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                                                  Release PII {(delegations[d.id]?.piiReleasedFields?.size ?? 0) > 0 && <Badge variant="secondary" className="text-[9px] ml-1 bg-emerald-100 text-emerald-700 border-0">{delegations[d.id]?.piiReleasedFields?.size}/5</Badge>}
                                                </button>
                                                {rowPiiPanelTxnId === d.id && (
                                                  <div className="border-t bg-white p-1.5 space-y-1">
                                                    <div className="text-[9px] text-muted-foreground">Check fields to release:</div>
                                                    {PII_FIELD_KEYS.map(f => {
                                                      const checked = (delegations[d.id]?.piiReleasedFields ?? new Set<PIIField>()).has(f);
                                                      return (
                                                        <label key={f} className={`flex items-center gap-1.5 px-1.5 py-1 border rounded text-[10px] cursor-pointer ${checked ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'border-gray-200 hover:bg-muted/30'}`}>
                                                          <Checkbox checked={checked} onCheckedChange={(v)=>{ const cur = new Set<PIIField>(delegations[d.id]?.piiReleasedFields ?? []); if (v) cur.add(f); else cur.delete(f); applyPIIFields(d.id, cur); }} className="w-3 h-3"/>
                                                          <span className="flex-1">{PII_FIELD_LABELS[f]}</span>
                                                        </label>
                                                      );
                                                    })}
                                                  </div>
                                                )}
                                              </>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                                {isExpanded && (
                                  <tr>
                                    <td colSpan={8} className="p-0">
                                      <ExpandedRowContent
                                        donation={d}
                                        sop={sop}
                                        role={role}
                                        isLocked={isLocked}
                                        onUpdateSOP={(next)=>updateSOP(d.id, next)}
                                        onLogActivity={(text)=>logActivityFor(d.id, text)}
                                        onIssueReceipt={()=>issueReceipt(d.id)}
                                        onProcessRefund={()=>processRefund(d.id)}
                                        onLockRecord={()=>lockRecord(d.id)}
                                        onSaveProgress={()=>saveProgress(d.id)}
                                        onPushToFinance={()=>pushToFinance(d.id)}
                                        onPushToRecord={()=>pushToRecord(d.id)}
                                        linkedEmails={linkedEmails}
                                        emails={emails}
                                        onOpenEmail={(email)=>setOpenEmailId(email.id)}
                                        delegateInfo={delegations[d.id]}
                                        onDelegate={(name)=>delegateToExecutive(d.id, name)}
                                        onApplyPII={(fields)=>applyPIIFields(d.id, fields)}
                                        piiReleasedFields={delegations[d.id]?.piiReleasedFields ?? new Set<PIIField>()}
                                        pendingDetailRequests={txnPendingRequests}
                                        sharedDetails={sharedDetails[d.id] ?? {}}
                                        stepMoreInfoOpen={stepMoreInfoOpen[d.id] ?? new Set<SOPStepId>()}
                                        onToggleStepMoreInfo={(stepId)=>toggleStepMoreInfo(d.id, stepId)}
                                        onAddSharedDetail={(stepId, text)=>addSharedDetail(d.id, stepId, text)}
                                        onRequestMoreDetails={(stepId, text)=>requestMoreDetails(d.id, stepId, text)}
                                        onResolveDetailRequest={(req)=>resolveDetailRequest(d.id, req)}
                                        openEmailSubject={openEmail?.subject}
                                        onLinkOpenEmail={openEmail ? ()=>linkOpenEmailToTxn(d.id) : undefined}
                                        onOpenLinkedEmailsModal={()=>setLinkedEmailsModalTxnId(d.id)}
                                        delegateWorkflowOn={delegateWorkflowOn}
                                      />
                                    </td>
                                  </tr>
                                )}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div className="p-2 border-t flex items-center justify-between gap-2 flex-wrap">
                      <p className="text-[11px] text-muted-foreground">
                        Showing {visible.length} of {sortedFiltered.length} transactions in <strong>{subTab}</strong> sub-tab.
                        {!viewAll && sortedFiltered.length > 6 && (sortedFiltered.length - visible.length) > 0 && (<>{' '}<button onClick={()=>setViewAll(true)} className="text-gray-700 underline font-medium hover:text-gray-800">View more</button>{' '}to see all.</>)}
                      </p>
                      {showPagination && (
                        <div className="flex items-center gap-1 flex-wrap">
                          <button onClick={()=>setCurrentPage(p=>Math.max(1,p-1))} disabled={currentPage===1} className={`px-2 py-1 text-[11px] border rounded ${currentPage===1?'opacity-40 cursor-not-allowed':'hover:bg-muted/50'}`}><span className="inline-flex items-center gap-0.5"><ChevronLeftIcon className="w-2.5 h-2.5"/> Prev</span></button>
                          {Array.from({length: totalPages}).slice(0, 10).map((_,i) => {
                            const page = i+1;
                            return <button key={page} onClick={()=>setCurrentPage(page)} className={`w-6 h-6 text-[11px] border rounded ${currentPage===page?'bg-gray-700 text-white border-gray-700':'hover:bg-muted/50'}`}>{page}</button>;
                          })}
                          {totalPages > 10 && <span className="text-[11px] text-muted-foreground px-1">...</span>}
                          <button onClick={()=>setCurrentPage(p=>Math.min(totalPages,p+1))} disabled={currentPage===totalPages} className={`px-2 py-1 text-[11px] border rounded ${currentPage===totalPages?'opacity-40 cursor-not-allowed':'hover:bg-muted/50'}`}><span className="inline-flex items-center gap-0.5">Next <ChevronRightIcon className="w-2.5 h-2.5"/></span></button>
                          <button onClick={()=>setViewAll(true)} className="px-2 py-1 text-[11px] border border-gray-300 text-gray-700 rounded hover:bg-gray-50 ml-2">View all</button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
          {/* §Email side panel was previously rendered here in a constrained
              col-span-2 column when an email was open. This caused layout
              overlap with action buttons. The email now opens as a modal
              popup overlay (see EmailModal at the top of the render). */}
        </div>
      )}

      {/* §LOR TAB — Ledger of Record (locked records). Retention policy:
          7 years from the lock date, per IRBM record-keeping rules.
          Admin (Manager role) can extract a soft-copy export (CSV) and
          delete a soft copy after the retention period expires — the
          hard copy (bank statement, audit log) is retained indefinitely. */}
      {mainTab === 'lor' && (
        <Card className="border-dashed border-gray-200 bg-gray-50/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><LockIcon className="w-3.5 h-3.5"/> Ledger of Record (LOR) <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0">{lockedDonationsFiltered.length}</Badge><Badge variant="outline" className="text-[10px] border-gray-300 text-gray-700 ml-1">7-year retention</Badge></CardTitle>
            <p className="text-[11px] text-muted-foreground">Transactions automatically locked when the SOP workflow completes (RECORD step done). Each entry is an immutable fixed record retained for 7 years per IRBM rules. Admin (Manager) can extract a CSV soft copy or delete a soft copy after the retention period expires.</p>
          </CardHeader>
          <CardContent className="p-3 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">LOR Filters:</span>
              <select value={lorYearFilter} onChange={e=>setLorYearFilter(e.target.value)} className="h-7 text-[11px] border rounded-md px-2 bg-white" title="Filter locked records by year">
                <option value="all">All Years</option>
                {AVAILABLE_YEARS.map(y=><option key={y} value={y}>{y}</option>)}
              </select>
              <div className="relative flex-1 min-w-[160px] max-w-[280px]">
                <svg className="w-3.5 h-3.5 text-muted-foreground absolute left-2 top-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
                <Input type="text" value={lorSearch} onChange={e=>setLorSearch(e.target.value)} className="h-7 text-[11px] pl-7" placeholder="Search locked records..."/>
              </div>
              {(lorYearFilter !== 'all' || lorSearch) && <button onClick={()=>{ setLorYearFilter('all'); setLorSearch(''); }} className="text-[11px] text-blue-600 underline font-medium">Clear</button>}
              {/* §Admin extract / delete soft-copy controls — Manager-only.
                  Extract downloads a CSV of all locked records matching
                  the current filter (with full audit log row per txn).
                  Delete Soft Copy permanently removes the soft-copy row
                  from the LOR table view; the hard copy (CSV download +
                  bank statement + audit log) is retained for 7 years
                  from the lock date. After 7 years the soft copy can be
                  hard-deleted by Compliance from the Trust Centre. */}
              {role === 'Manager' && lockedDonationsFiltered.length > 0 && (
                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    onClick={() => {
                      // Wireframe: real impl would stream a CSV download.
                      const rows = lockedDonationsFiltered.map(d => {
                        const li = lockedRecords[d.id];
                        return `${d.id},${d.donor},${d.amount},${d.category},${li?.lockedAt ?? ''},${li?.lockedBy ?? ''}`;
                      }).join('\n');
                      const csv = 'TransactionID,Donor,Amount,Category,LockedAt,LockedBy\n' + rows;
                      const blob = new Blob([csv], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url; a.download = `LOR_export_${new Date().toISOString().slice(0,10)}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-2.5 py-1 h-7 rounded-md text-[11px] border border-gray-300 text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1 font-medium"
                    title="Extract a CSV soft-copy export of all locked records matching the current filter"
                  >
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    Extract CSV
                  </button>
                  <button
                    onClick={() => {
                      if (!confirm('Delete soft copy of these ' + lockedDonationsFiltered.length + ' records? The hard copy (CSV export + bank statement + audit log) is retained for 7 years per IRBM rules. This action only removes them from the live LOR view.')) return;
                      alert('Wireframe: soft-copy records archived. Hard copy retained for 7 years from each record\'s lock date.');
                    }}
                    className="px-2.5 py-1 h-7 rounded-md text-[11px] border border-red-300 text-red-700 hover:bg-red-50 inline-flex items-center gap-1 font-medium"
                    title="Delete the soft-copy view of the locked records (hard copy retained for 7 years)"
                  >
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
                    Delete soft copy
                  </button>
                </div>
              )}
            </div>
            {/* §Retention policy banner — visible to all roles so
                Executives understand why records older than 7 years
                disappear from the live view. */}
            <div className="flex items-start gap-1.5 p-2 bg-amber-50/40 border border-amber-200 rounded-md text-[10px] text-amber-900 leading-relaxed">
              <svg className="w-3 h-3 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span><strong>Retention policy:</strong> Records are retained for <strong>7 years</strong> from the lock date per IRBM tax record-keeping rules. After 7 years the soft copy is auto-archived; the hard copy (CSV export + bank statement + audit log) is retained indefinitely by Compliance. Admin (Manager) can extract a CSV at any time; soft-copy deletion is logged in the audit trail.</span>
            </div>
            {lockedDonationsFiltered.length === 0 ? (
              <div className="border rounded-lg p-4 text-center text-[11px] text-muted-foreground">
                No locked records yet. Complete the SOP workflow (VERIFY → AUTHORISE/RESOLVE → RECORD) on a transaction — the entry is automatically added to this Ledger of Record once the RECORD step is done.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] min-w-[640px]">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left p-2 font-medium">Transaction ID</th>
                      <th className="text-left p-2 font-medium">Donor</th>
                      <th className="text-right p-2 font-medium">Amount (RM)</th>
                      <th className="text-left p-2 font-medium">Category</th>
                      <th className="text-center p-2 font-medium">Locked At</th>
                      <th className="text-center p-2 font-medium">Locked By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lockedDonationsFiltered.map(d => {
                      const lockInfo = lockedRecords[d.id];
                      const sop = getOrCreateSOP(d);
                      return (
                        <tr key={d.id} className="border-b hover:bg-muted/20 bg-gray-50/10">
                          <td className="p-2 font-mono text-[11px]">
                            <button onClick={()=>{ setLorDetailTxnId(d.id); setLorPiiUnlocked(false); setLorPiiUnlockLogged(false); }} className="text-blue-600 hover:underline flex items-center gap-1" title="Click to view read-only transaction details">
                              {d.id}<span title="Fixed Record — Locked" className="text-gray-700"><LockIcon className="w-3 h-3 inline"/></span>
                            </button>
                          </td>
                          <td className="p-2">{encryptMode?maskName(d.donor):d.donor}</td>
                          <td className="p-2 text-right font-semibold">{d.amount.toLocaleString()}</td>
                          <td className="p-2"><Badge variant="outline" className="text-[11px]">{d.category}</Badge></td>
                          <td className="p-2 text-center text-[11px] font-mono">{lockInfo?.lockedAt ?? '—'}</td>
                          <td className="p-2 text-center text-[11px]">{lockInfo?.lockedBy ?? '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* FAQ TAB — explains SOP + process with flowchart diagrams */}
      {mainTab === 'faq' && (
        <Card className="border-dashed">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><HelpIcon className="w-4 h-4"/> FAQ — Standard Operating Procedures</CardTitle>
            <p className="text-[11px] text-muted-foreground">How transactions flow through the system. Roles, verification steps, and when Finance or DigIT involvement is required.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* SOP Overview Flowchart */}
            <div className="border rounded-lg p-4 bg-muted/10">
              <div className="text-[12px] font-semibold mb-3">SOP Flow Overview (lean — bank reconciliation auto-verifies)</div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap text-[11px]">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide">No receipt:</span>
                  <Badge variant="outline" className="border-emerald-300 text-emerald-700 bg-emerald-50 px-2 py-1 text-[10px]">Verify (auto via bank pull)</Badge>
                  <ArrowRightIcon className="w-3 h-3 text-muted-foreground"/>
                  <Badge variant="outline" className="border-gray-400 text-gray-700 bg-gray-50 px-2 py-1 text-[10px]">Record</Badge>
                  <span className="text-[10px] text-muted-foreground italic ml-2">2 steps — no Manager → Executive hand-off</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap text-[11px]">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide">With receipt:</span>
                  <Badge variant="outline" className="border-emerald-300 text-emerald-700 bg-emerald-50 px-2 py-1 text-[10px]">Verify (auto via bank pull)</Badge>
                  <ArrowRightIcon className="w-3 h-3 text-muted-foreground"/>
                  <Badge variant="outline" className="border-amber-300 text-amber-700 bg-amber-50 px-2 py-1 text-[10px]">{`Revert to Finance (YUTP) / Upload Receipt (TAZU)`}</Badge>
                  <ArrowRightIcon className="w-3 h-3 text-muted-foreground"/>
                  <Badge variant="outline" className="border-blue-300 text-blue-700 bg-blue-50 px-2 py-1 text-[10px]">Authorise (send receipt)</Badge>
                  <ArrowRightIcon className="w-3 h-3 text-muted-foreground"/>
                  <Badge variant="outline" className="border-gray-400 text-gray-700 bg-gray-50 px-2 py-1 text-[10px]">Record</Badge>
                  <span className="text-[10px] text-muted-foreground italic ml-2">4 steps — Manager → Executive hand-off (toggle in Settings to disable)</span>
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground mt-2">VERIFY is now auto-completed by direct bank reconciliation — CIMB for YUTP (non-Zakat), Bank Islam for TAZU (Zakat). No manual Finance verification form, no OneUptime server-status check. Failed / pending transactions are <strong>not recorded</strong> in the ledger — they're filtered at the gateway level.</p>
            </div>

            {/* YUTP SOPs */}
            <div className="border rounded-lg p-4">
              <div className="text-[12px] font-semibold mb-2 text-blue-700">YUTP — Donation Processing (Non-Zakat) · Bank: CIMB</div>
              <div className="space-y-3">
                <div className="border-l-2 border-blue-300 pl-3">
                  <div className="text-[11px] font-medium">YUTP-01: Donation Received — No Tax Receipt</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Process: <strong>Verify</strong> → <strong>Record</strong> (2 steps)</div>
                  <p className="text-[10px] text-muted-foreground mt-1">CIMB transaction-history-list auto-matches on partnerReferenceNo + amount + SUCCESS. Gateway + Finance statuses auto-flip to Verified / Confirmed. Email approval is a 1-click confirm — no manual Finance form. With Delegate OFF, either role can record.</p>
                </div>
                <div className="border-l-2 border-blue-300 pl-3">
                  <div className="text-[11px] font-medium">YUTP-02: Donation Received — Tax Receipt Requested</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Process: <strong>Verify</strong> → <strong>Revert to Finance</strong> → <strong>Authorise (send receipt)</strong> → <strong>Record</strong> (4 steps)</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Auto-verify via CIMB. Then revert the verified transaction to Finance — they receive the payment details inline (no need to re-verify the deposit) and drag-drop upload the tax exemption receipt. Manager (or Executive with Delegate OFF) emails the receipt to the donor + locks as record.</p>
                </div>
                <div className="border-l-2 border-red-300 pl-3">
                  <div className="text-[11px] font-medium">YUTP-03: Payment Exception / Reconciliation</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Process: <strong>Verify</strong> → <strong>Resolve</strong> → <strong>Record</strong> (3 steps)</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Applies when donor reports payment made but bank reconciliation finds no match after 15 polls. Executive reviews gateway response + bank reconciliation status. Contacts donor, records agreed outcome: (A) Donation retained, or (B) Refund requested. System records final resolution.</p>
                </div>
              </div>
            </div>

            {/* TAZU SOPs */}
            <div className="border rounded-lg p-4">
              <div className="text-[12px] font-semibold mb-2 text-amber-700">TAZU — Zakat Processing · Bank: Bank Islam</div>
              <p className="text-[10px] text-muted-foreground mb-3">TAZU uses Bank Islam (not CIMB) for direct bank reconciliation. Zakat receipts are self-uploaded by the donor at contribution time (drag-drop on the contribution page) — no Finance receipt upload step needed.</p>
              <div className="space-y-3">
                <div className="border-l-2 border-amber-300 pl-3">
                  <div className="text-[11px] font-medium">TAZU-01: Zakat Received — No Tax Receipt</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Process: <strong>Verify</strong> → <strong>Record</strong> (2 steps)</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Bank Islam transaction-history-list auto-matches on partnerReferenceNo. Upon verification, transaction is finalised in the LOR.</p>
                </div>
                <div className="border-l-2 border-amber-300 pl-3">
                  <div className="text-[11px] font-medium">TAZU-02: Zakat Received — Tax Receipt Requested (donor self-uploads)</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Process: <strong>Verify</strong> → <strong>Upload Receipt</strong> → <strong>Authorise (send receipt)</strong> → <strong>Record</strong> (4 steps)</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Donor self-uploads the Zakat receipt via drag-drop on the contribution page. Executive confirms the upload + sends to <strong>Nurshamsinar Roslan</strong> (specific TAZU Executive) for email issuance — this adds a layer of accountability. With Delegate OFF (Settings), any TAZU Executive can send the receipt + lock as record.</p>
                </div>
                <div className="border-l-2 border-red-300 pl-3">
                  <div className="text-[11px] font-medium">TAZU-03: Payment Exception</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Process: <strong>Verify</strong> → <strong>Resolve</strong> → <strong>Record</strong> (3 steps)</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Bank Islam reconciliation finds no match after 15 polls. Authorised user verifies against Bank Islam account. Outcome: retain donation or refund.</p>
                </div>
              </div>
            </div>

            {/* Role matrix */}
            <div className="border rounded-lg p-4">
              <div className="text-[12px] font-semibold mb-2">Role Permissions</div>
              <div className="text-[10px] text-muted-foreground mb-2"><strong>Executive</strong> = Verify / Process / Submit &nbsp;|&nbsp; <strong>Manager</strong> = Verify / Authorise / Resolve / Oversee</div>
              <table className="w-full text-[10px]">
                <thead><tr className="border-b bg-muted/30"><th className="text-left p-1.5 font-medium">Function</th><th className="text-center p-1.5 font-medium">Executive</th><th className="text-center p-1.5 font-medium">Manager</th></tr></thead>
                <tbody className="divide-y">
                  <tr><td className="p-1.5">View transaction</td><td className="text-center p-1.5 text-emerald-600">Yes</td><td className="text-center p-1.5 text-emerald-600">Yes</td></tr>
                  <tr><td className="p-1.5">Perform verification</td><td className="text-center p-1.5 text-emerald-600">Yes</td><td className="text-center p-1.5 text-emerald-600">Yes</td></tr>
                  <tr><td className="p-1.5">Request Finance verification</td><td className="text-center p-1.5 text-emerald-600">Yes</td><td className="text-center p-1.5 text-emerald-600">Yes</td></tr>
                  <tr><td className="p-1.5">Submit tax receipt for authorisation</td><td className="text-center p-1.5 text-emerald-600">Yes</td><td className="text-center p-1.5 text-emerald-600">Yes</td></tr>
                  <tr><td className="p-1.5">Authorise tax receipt</td><td className="text-center p-1.5 text-muted-foreground">No</td><td className="text-center p-1.5 text-emerald-600">Yes</td></tr>
                  <tr><td className="p-1.5">Request refund</td><td className="text-center p-1.5 text-emerald-600">Yes</td><td className="text-center p-1.5 text-emerald-600">Yes</td></tr>
                  <tr><td className="p-1.5">Approve refund</td><td className="text-center p-1.5 text-muted-foreground">No</td><td className="text-center p-1.5 text-emerald-600">Yes</td></tr>
                  <tr><td className="p-1.5">Delegate task</td><td className="text-center p-1.5 text-muted-foreground">No</td><td className="text-center p-1.5 text-emerald-600">Yes</td></tr>
                  <tr><td className="p-1.5">Release PII fields</td><td className="text-center p-1.5 text-muted-foreground">No</td><td className="text-center p-1.5 text-emerald-600">Yes</td></tr>
                  <tr><td className="p-1.5">Finalise transaction</td><td className="text-center p-1.5 text-muted-foreground">Per SOP</td><td className="text-center p-1.5 text-emerald-600">Yes</td></tr>
                </tbody>
              </table>
            </div>

            {/* Finance Verification */}
            <div className="border rounded-lg p-4">
              <div className="text-[12px] font-semibold mb-2">Finance Verification Process</div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">When Finance verification is requested, the system generates an email with transaction details. Finance clicks &quot;Verify Payment in UTPCARES360&quot; and submits one of four outcomes:</p>
              <ul className="text-[10px] text-muted-foreground mt-2 space-y-1 ml-4 list-disc">
                <li><strong>Confirmed</strong> — Full amount received as stated</li>
                <li><strong>Not Received</strong> — No payment found (remarks required)</li>
                <li><strong>Amount Mismatch</strong> — Different amount received (amount + remarks required)</li>
                <li><strong>Further Verification Required</strong> — Needs more investigation (remarks + upload required)</li>
              </ul>
              <p className="text-[10px] text-muted-foreground mt-2 leading-relaxed">The system records: verified by, date/time, verification result, and amount confirmed. For TAZU (Zakat) transactions, Finance verification is not required — the authorised user verifies directly against the TAZU account.</p>
            </div>

            {/* Legend */}
            <div className="border rounded-lg p-4">
              <div className="text-[12px] font-semibold mb-2">Icon Legend</div>
              <table className="w-full text-[10px]">
                <thead><tr className="border-b bg-muted/30"><th className="text-left p-1.5 font-medium">Icon</th><th className="text-left p-1.5 font-medium">Meaning</th></tr></thead>
                <tbody className="divide-y">
                  <tr><td className="p-1.5"><LockIcon className="w-3.5 h-3.5 inline"/></td><td className="p-1.5">Record locked — pushed to Record Management</td></tr>
                  <tr><td className="p-1.5"><UnlockIcon className="w-3.5 h-3.5 inline"/></td><td className="p-1.5">Decryption released by admin</td></tr>
                  <tr><td className="p-1.5"><span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-amber-400"/></td><td className="p-1.5">Tax exemption requested — receipt pending</td></tr>
                  <tr><td className="p-1.5"><CheckIcon className="w-3.5 h-3.5 text-gray-600 inline"/></td><td className="p-1.5">Tax exemption receipt issued</td></tr>
                  <tr><td className="p-1.5"><span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-gray-300"/></td><td className="p-1.5">No tax exemption requested</td></tr>
                  <tr><td className="p-1.5"><RecurringIcon/></td><td className="p-1.5">Recurring donor</td></tr>
                  <tr><td className="p-1.5"><PIIIcon/></td><td className="p-1.5">PII field — personally identifiable information</td></tr>
                  <tr><td className="p-1.5"><UserIcon className="w-3.5 h-3.5 inline"/></td><td className="p-1.5">Delegated to staff</td></tr>
                  <tr><td className="p-1.5"><MailIcon className="w-3.5 h-3.5 inline"/></td><td className="p-1.5">Email linked to transaction</td></tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Audit Log modal */}
      {showAuditLog && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={()=>setShowAuditLog(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
            <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-sm font-bold flex items-center gap-2"><FileTextIcon className="w-4 h-4 text-blue-600"/> Audit Log</h3>
              <button onClick={()=>setShowAuditLog(false)} className="text-muted-foreground hover:text-foreground p-1"><CloseIcon className="w-4 h-4"/></button>
            </div>
            <div className="p-4">
              {auditLog.length === 0 ? <div className="border rounded-lg p-4 text-center text-[11px] text-muted-foreground">No audit entries yet. Use the SOP workflow buttons to log actions.</div> : (
                <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
                  <table className="w-full text-[11px]">
                    <thead className="sticky top-0 bg-muted/30"><tr className="border-b"><th className="text-left p-1.5 font-medium">Timestamp</th><th className="text-left p-1.5 font-medium">Action</th><th className="text-left p-1.5 font-medium">User</th><th className="text-right p-1.5 font-medium">Records</th><th className="text-left p-1.5 font-medium">Details</th></tr></thead>
                    <tbody>{auditLog.map(e=><tr key={e.id} className="border-b hover:bg-muted/20"><td className="p-1.5 font-mono">{e.timestamp}</td><td className="p-1.5"><Badge variant="outline" className={`text-[11px] ${e.action==='verify'?'border-emerald-300 text-emerald-700':e.action==='authorise'?'border-blue-300 text-blue-700':e.action==='resolve'?'border-amber-300 text-amber-700':e.action==='record'?'border-emerald-300 text-emerald-700':e.action==='finance_verification'?'border-blue-300 text-blue-700':e.action==='refund_processed'?'border-amber-300 text-amber-700':e.action==='issue_receipt'?'border-blue-300 text-blue-700':e.action==='lock_record'?'border-gray-300 text-gray-700':e.action==='save_progress'?'border-blue-300 text-blue-700':e.action==='push_to_finance'?'border-amber-300 text-amber-700':e.action==='push_to_record'?'border-emerald-300 text-emerald-700':e.action==='send_email'?'border-blue-300 text-blue-700':e.action==='finance_response'?'border-blue-300 text-blue-700':e.action==='link_email'?'border-emerald-300 text-emerald-700':'border-blue-300 text-blue-700'}`}>{e.action}</Badge></td><td className="p-1.5 font-mono text-muted-foreground">{e.user}</td><td className="p-1.5 text-right">{e.recordCount}</td><td className="p-1.5 text-muted-foreground">{e.details ?? '—'}</td></tr>)}</tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* §Toast notifications — mock for "Request sent to Manager" + Outlook import. */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-[90] bg-gray-900 text-white rounded-md shadow-lg px-3 py-2 flex items-start gap-2 max-w-sm" role="status">
          <InfoIcon className="w-4 h-4 mt-0.5 flex-shrink-0 text-blue-300"/>
          <div className="flex-1 text-[11px] leading-snug">{toast.text}</div>
          <button type="button" onClick={()=>setToast(null)} className="text-white/70 hover:text-white ml-1 flex-shrink-0" title="Dismiss"><CloseIcon className="w-3 h-3"/></button>
        </div>
      )}

      {/* §Top-level EmailModal — used by Task Management tab to open an email
          as a modal popup overlay (Fundraising Mail tab has its own modal
          inline above). Prevents the constrained col-span layout from
          breaking the action button row in Task Management. */}
      {mainTab === 'tasks' && openEmail && (
        <EmailModal
          open={!!openEmail}
          onClose={()=>setOpenEmailId(null)}
          title={openEmail.subject}
          subtitle={`${openEmail.fromName ?? openEmail.from} · ${openEmail.date}`}
          wide
        >
          <EmailSidePanel
            email={openEmail}
            onClose={()=>setOpenEmailId(null)}
            onLink={(txnId)=>{ linkEmail(openEmail.id, txnId); }}
            onPickUp={()=>pickUpEmail(openEmail.id)}
            onMarkResolved={()=>resolveEmail(openEmail.id)}
            onMarkUnresolved={()=>markEmailUnresolved(openEmail.id)}
            onToggleRead={()=>toggleEmailRead(openEmail.id)}
            onToggleFollowUp={()=>toggleEmailFollowUp(openEmail.id)}
            onAssign={(s)=>assignEmail(openEmail.id, s)}
            onUpdateNotes={(n)=>updateEmailNotes(openEmail.id, n)}
            onReply={(t)=>replyEmail(openEmail.id, t)}
            onForward={(to)=>forwardEmail(openEmail.id, to)}
            onStatusChange={(s)=>statusChangeEmail(openEmail.id, s)}
            donations={donations}
            role={role}
            staffList={STAFF_MEMBERS}
          />
        </EmailModal>
      )}

      {/* §Linked Emails Modal — opens when user clicks the email-icon button
          in the row's Payment Details cell or the "Emails (N)" inline button
          in the expanded row. Shows all emails linked to that transaction.
          Replaces the inline expansion that was making the row grow taller. */}
      <LinkedEmailsModal
        open={linkedEmailsModalTxnId !== null}
        onClose={()=>setLinkedEmailsModalTxnId(null)}
        donationId={linkedEmailsModalTxnId ?? ''}
        linkedEmails={
          linkedEmailsModalTxnId
            ? ((getOrCreateSOP(donations.find(d=>d.id===linkedEmailsModalTxnId) ?? donations[0]).linkedEmailIds ?? [])
                .map(id => emails.find(e => e.id === id))
                .filter(Boolean) as Email[])
            : []
        }
        onOpenEmail={(email)=>{ setLinkedEmailsModalTxnId(null); setOpenEmailId(email.id); }}
        onUnlinkEmail={(emailId)=>{ if (linkedEmailsModalTxnId) { unlinkEmail(emailId, linkedEmailsModalTxnId); } }}
        onLinkFromMailbox={linkedEmailsModalTxnId ? () => {
          /* §Switch to Fundraising Mail tab so user can pick an email to link */
          setLinkedEmailsModalTxnId(null);
          setMainTab('mail');
        } : undefined}
      />

      {/* §Link Email Side-by-Side Modal — opens when the user clicks the
          mail icon button on a transaction row. Shows the pool mail
          (Fundraising Mail inbox) on the LEFT and the drag-drop target
          for this transaction on the RIGHT. The user can drag an email
          from the pool (left) and drop it on the target (right) to link
          it to the transaction. Per user spec: "Do the pool mail side
          by side with the drag drop for email link." */}
      <LinkEmailSideBySideModal
        open={rowMailPopoverTxnId !== null}
        onClose={()=>setRowMailPopoverTxnId(null)}
        donationId={rowMailPopoverTxnId ?? ''}
        donation={rowMailPopoverTxnId ? donations.find(d=>d.id===rowMailPopoverTxnId) : undefined}
        poolEmails={emails}
        linkedEmails={
          rowMailPopoverTxnId
            ? ((getOrCreateSOP(donations.find(d=>d.id===rowMailPopoverTxnId) ?? donations[0]).linkedEmailIds ?? [])
                .map(id => emails.find(e => e.id === id))
                .filter(Boolean) as Email[])
            : []
        }
        onLinkEmail={(emailId)=>{ if (rowMailPopoverTxnId) { linkEmail(emailId, rowMailPopoverTxnId); } }}
        onOpenEmail={(email)=>{ setRowMailPopoverTxnId(null); setOpenEmailId(email.id); }}
        onUnlinkEmail={(emailId)=>{ if (rowMailPopoverTxnId) { unlinkEmail(emailId, rowMailPopoverTxnId); } }}
        onUploadFile={()=>alert('Wireframe: upload .eml / .msg file (file picker would open in a real implementation).')}
        onStatusChange={(emailId, status)=>statusChangeEmail(emailId, status)}
        onAssign={(emailId, staffName)=>assignEmail(emailId, staffName)}
        onUpdateNotes={(emailId, notes)=>updateEmailNotes(emailId, notes)}
        staffList={STAFF_MEMBERS}
        role={role}
        donations={donations}
      />

      {/* §Bank Reconciliation Modal — opens on chip click. Shows the
          full deposit details (partnerReferenceNo, bank ref, deposit
          time, amount, status, GW/Fin flip) without requiring the user
          to expand the row. Leaner UX for admin/manager/exec. */}
      {bankReconcileModalTxnId && (() => {
        const d = donations.find(x => x.id === bankReconcileModalTxnId);
        return d ? <BankReconciliationModal donation={d} onClose={()=>setBankReconcileModalTxnId(null)} /> : null;
      })()}

      {/* §LOR Transaction Detail Modal — opens when a user clicks a
          transaction ID in the Ledger of Record. Shows read-only
          donation details with PII locked by default. Manager can
          unlock PII (logged to audit log). Includes the full approval
          flow, email status, and verification details.
          Per user spec: "on click of transaction ID it should show read
          only details of the donation. the PII is locked with button
          to unlock only for manager with track record in audit log. it
          should include necessary detail leading to the transaction all
          approval flow, the email and status verification." */}
      <EmailModal
        open={lorDetailTxnId !== null}
        onClose={()=>{ setLorDetailTxnId(null); setLorPiiUnlocked(false); setLorPiiUnlockLogged(false); }}
        title={<Fragment><LockIcon className="w-3.5 h-3.5"/> Transaction Detail — {lorDetailTxnId ?? ''}</Fragment>}
        subtitle="Read-only record. PII fields are masked. Manager can unlock."
        wide
        fullHeight
      >
        {(() => {
          const d = donations.find(x => x.id === lorDetailTxnId);
          if (!d) return <div className="p-4 text-center text-[11px] text-muted-foreground">Transaction not found.</div>;
          const sop = getOrCreateSOP(d);
          const lockInfo = lockedRecords[d.id];
          const showPii = lorPiiUnlocked && role === 'Manager';
          const linkedEmails = (sop.linkedEmailIds ?? []).map(id => emails.find(e => e.id === id)).filter(Boolean) as Email[];
          const trail = sop.auditTrail ?? { sopType: sop.type };

          function unlockPii() {
            if (role !== 'Manager') { alert('Only Manager role can unlock PII fields.'); return; }
            if (!lorPiiUnlockLogged) {
              logAction('lock_record', 1, `PII unlocked for transaction ${d.id} by ${role === 'Manager' ? 'ahmad.wardi@utp.edu.my' : 'executive@utp.edu.my'}`);
              setLorPiiUnlockLogged(true);
            }
            setLorPiiUnlocked(true);
          }

          return (
            <div className="space-y-3 overflow-y-auto h-full">
              {/* §PII unlock control */}
              <div className="flex items-center justify-between gap-2 border-b pb-2">
                <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                  <ShieldIcon className="w-3 h-3"/>
                  {showPii ? <span className="text-emerald-700 font-medium">PII unlocked — Manager access. Audit log recorded.</span> : <span>PII fields are masked. Manager can unlock.</span>}
                </div>
                {role === 'Manager' && !showPii && (
                  <Button size="sm" className="text-[10px] h-6 bg-purple-600 hover:bg-purple-700 text-white" onClick={unlockPii} title="Unlock PII fields (logged to audit log)">
                    <UnlockIcon className="w-2.5 h-2.5 mr-0.5"/> Unlock PII
                  </Button>
                )}
                {showPii && (
                  <Button size="sm" variant="outline" className="text-[10px] h-6" onClick={()=>setLorPiiUnlocked(false)} title="Re-lock PII fields">
                    <LockIcon className="w-2.5 h-2.5 mr-0.5"/> Re-lock PII
                  </Button>
                )}
              </div>

              {/* §Transaction facts */}
              <div className="border rounded-md p-2.5 bg-muted/10 space-y-1">
                <div className="text-[11px] font-semibold mb-1">Transaction Details</div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                  <div><span className="text-muted-foreground">Transaction ID:</span> <span className="font-mono">{d.id}</span></div>
                  <div><span className="text-muted-foreground">Amount:</span> <strong>RM {d.amount.toLocaleString()}</strong></div>
                  <div><span className="text-muted-foreground">Date:</span> {d.date} {d.time}HRS</div>
                  <div><span className="text-muted-foreground">Method:</span> {d.method}</div>
                  <div><span className="text-muted-foreground">Category:</span> {d.category}</div>
                  <div><span className="text-muted-foreground">Campaign:</span> {d.campaign}</div>
                  <div><span className="text-muted-foreground">SOP Type:</span> <Badge variant="outline" className="text-[9px]">{sop.type}</Badge></div>
                  <div><span className="text-muted-foreground">Receipt:</span> <span className="font-mono">{sop.receiptNumber ?? d.receipt}</span></div>
                </div>
              </div>

              {/* §PII fields — masked unless unlocked */}
              <div className="border rounded-md p-2.5 bg-amber-50/20 space-y-1">
                <div className="text-[11px] font-semibold mb-1 flex items-center gap-1.5"><ShieldIcon className="w-3 h-3"/> PII Fields {showPii ? '(unlocked)' : '(locked)'}</div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                  <div><span className="text-muted-foreground">Donor:</span> {showPii ? d.donor : maskName(d.donor)}</div>
                  <div><span className="text-muted-foreground">Email:</span> {showPii ? d.email : maskEmail(d.email)}</div>
                  <div><span className="text-muted-foreground">Phone:</span> {showPii ? d.phone : maskPhone(d.phone)}</div>
                  <div><span className="text-muted-foreground">IC/Passport:</span> {showPii ? d.icNumber : maskIC(d.icNumber)}</div>
                  <div className="col-span-2"><span className="text-muted-foreground">Address:</span> {showPii ? d.address : maskAddress(d.address)}</div>
                </div>
              </div>

              {/* §Payment — lean bank-verified chip. Per spec: the
                  Gateway/Finance/Server status rows are no longer
                  required in the LOR detail card. The bank API is
                  the source of truth — only successful txns are
                  recorded; anything not recorded = failed txn
                  (filtered at the gateway level). The chip + modal
                  covers the verification display. */}
              <div className="border rounded-md p-2.5 space-y-1">
                <div className="text-[11px] font-semibold mb-1 flex items-center gap-1.5">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                  Payment
                </div>
                <BankReconciliationChip donation={d} onClick={()=>setBankReconcileModalTxnId(d.id)}/>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] pt-1">
                  <div><span className="text-muted-foreground">Tax receipt:</span> {d.taxExemptionRequested ? 'Yes (requested)' : 'No'}</div>
                  <div><span className="text-muted-foreground">Bank:</span> {d.isZakat ? 'Bank Islam' : 'CIMB'}</div>
                </div>
                <div className="text-[9px] text-muted-foreground italic pt-1 border-t mt-1">Gateway / Finance / Server status rows retired — bank API is the source of truth. Click the chip to view the bank reconciliation details (partnerReferenceNo, bank ref, deposit time, amount, status).</div>
              </div>

              {/* §Approval flow — SOP steps. Shows the lean flow:
                  Verify (auto) → Post Receipt (type-02 only) → Record.
                  Both Exec + Manager see the same read-only view here.
                  The step labels are prettified (Post Receipt instead
                  of the internal id 'authorise'). */}
              <div className="border rounded-md p-2.5 space-y-1">
                <div className="text-[11px] font-semibold mb-1">Approval Flow (SOP Workflow)</div>
                <div className="space-y-1">
                  {sop.steps.map((s, i) => {
                    // §Prettify the step label — 'authorise' → 'Post Receipt'
                    const stepLabel = s.id === 'authorise' ? 'Post Receipt' : s.id === 'verify' ? 'Verify' : s.id === 'record' ? 'Record' : s.id;
                    return (
                      <div key={s.id} className={`flex items-center gap-2 text-[10px] border-l-2 pl-2 ${s.completed ? 'border-emerald-400' : 'border-gray-300'}`}>
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] ${s.completed ? 'bg-emerald-500 text-white' : 'bg-gray-300 text-gray-600'}`}>
                          {s.completed ? '✓' : i+1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <span className="font-medium capitalize">{stepLabel}</span>
                          <span className="text-muted-foreground ml-1">— {s.status ?? 'Not started'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* §Audit trail — both Exec + Manager see this read-only.
                  Labels updated: "Authorised by" → "Post Receipt by"
                  for consistency with the renamed sub-tab. */}
              <div className="border rounded-md p-2.5 space-y-1">
                <div className="text-[11px] font-semibold mb-1 flex items-center gap-1.5"><FileTextIcon className="w-3 h-3"/> Audit Trail</div>
                <div className="space-y-0.5 text-[10px]">
                  {trail.verifiedBy && <div><span className="text-muted-foreground">Verified by:</span> <span className="font-mono">{trail.verifiedBy}</span> at <span className="font-mono">{trail.verifiedAt}</span> ({trail.verifiedRole})</div>}
                  {trail.authorisedBy && <div><span className="text-muted-foreground">Post Receipt by:</span> <span className="font-mono">{trail.authorisedBy}</span> at <span className="font-mono">{trail.authorisedAt}</span> ({trail.authorisedRole})</div>}
                  {trail.reverifyRequestedBy && <div><span className="text-muted-foreground">Reverify requested by:</span> <span className="font-mono">{trail.reverifyRequestedBy}</span> at <span className="font-mono">{trail.reverifyRequestedAt}</span></div>}
                  {trail.recordedBy && <div><span className="text-muted-foreground">Recorded by:</span> <span className="font-mono">{trail.recordedBy}</span> at <span className="font-mono">{trail.recordedAt}</span> ({trail.recordedRole})</div>}
                  {trail.receiptNumber && <div><span className="text-muted-foreground">Receipt No:</span> <span className="font-mono">{trail.receiptNumber}</span></div>}
                  {trail.receiptEmailSentTo && <div><span className="text-muted-foreground">Receipt emailed to:</span> <span className="font-mono">{trail.receiptEmailSentTo}</span></div>}
                  {lockInfo && <div><span className="text-muted-foreground">Locked at:</span> <span className="font-mono">{lockInfo.lockedAt}</span> by <span className="font-mono">{lockInfo.lockedBy}</span></div>}
                  {!trail.verifiedBy && !trail.recordedBy && <div className="text-muted-foreground italic">No audit trail entries yet.</div>}
                </div>
              </div>

              {/* §Linked emails — both roles see this */}
              <div className="border rounded-md p-2.5 space-y-1">
                <div className="text-[11px] font-semibold mb-1 flex items-center gap-1.5"><MailIcon className="w-3 h-3"/> Linked Emails ({linkedEmails.length})</div>
                {linkedEmails.length === 0 ? (
                  <div className="text-[10px] text-muted-foreground italic">No emails linked to this transaction.</div>
                ) : (
                  <div className="space-y-0.5">
                    {linkedEmails.map(e => (
                      <div key={e.id} className="border rounded bg-white px-2 py-1 text-[10px] flex items-center gap-1.5">
                        <MailIcon className="w-2.5 h-2.5 text-blue-600 flex-shrink-0"/>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{e.subject}</div>
                          <div className="text-muted-foreground truncate">{e.from} · {e.date}</div>
                        </div>
                        <Badge variant="outline" className={`text-[8px] ${MAIL_STATUS_STYLES[e.status]}`}>{e.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* §Finance Verification section REMOVED — the old manual
                  Finance verification form (4-outcome: Confirmed / Not
                  Received / Amount Mismatch / Further Verification
                  Required) is no longer used. Bank auto-verification
                  (CIMB / Bank Islam) replaced it. Both Exec + Manager
                  see the lean LOR detail — no legacy Finance block. */}
            </div>
          );
        })()}
      </EmailModal>

      {/* §Live Chat Windows Panel — multi-window WhatsApp-style chat.
          Renders up to 10 floating chat windows at the bottom-right
          of the viewport. Each window polls like a messaging chat.
          Per user spec: "I can open 10 chat window max at time with it
          poll like a messaging WhatsApp chat." */}
      <LiveChatWindowsPanel
        openWindows={liveChatWindows}
        txns={liveTxns}
        onClose={closeLiveChat}
        onAssisted={assistLiveTxn}
        onDonationAcquired={acquireLiveDonation}
      />
    </div>
  );
}
