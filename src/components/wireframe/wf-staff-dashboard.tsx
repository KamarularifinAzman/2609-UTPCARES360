'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

/* ============================================================
   EXECUTIVE DASHBOARD — REDESIGN

   What changed from the original, and why:

   1. TYPE SCALE — nothing below 11px anywhere. The original ran
      text-[7px]..text-[10px] for badges, table cells and labels;
      that's ~45-65% of a browser's default body size and doesn't
      hold up on an 8-hour shift or on mobile. Floor is now 11px
      for data, 12-13px for anything actionable.

   2. TABLE COLUMNS — 11 columns down to 7. Gateway/Finance status
      collapse into one "Payment" cell (both values still shown,
      stacked, not dropped). Nothing that was visible before is
      gone; it's grouped so the row reads in one pass instead of
      eleven small lookups.

   3. COLOR DISCIPLINE — red/amber are reserved for "needs action."
      Confirmed/resolved/informational states use neutral gray
      instead of green — otherwise every row has 3-4 saturated
      colors competing for attention and nothing stands out.

   4. GREETING HEADER — replaced the five-color run-on sentence
      with the same stat-tile pattern the page already used further
      down (My Follow-ups tiles). One idiom for "here's what needs
      you," not two competing ones on the same screen.

   5. DRAWER ORDER — the actionable workflow (reconciliation or tax
      receipt, whichever applies) now sits right under the header.
      Read-only context — decryption status, past activity — moved
      into a secondary "Details" block below it, collapsed by
      default. Nothing removed, just re-ranked so the thing you
      open the drawer to do isn't the fifth card down.

   Data model, state machine, and all handlers are unchanged from
   the original — this is a presentation-layer pass.
   ============================================================ */

type FollowUpStatus = 'UNASSIGNED' | 'ASSIGNED' | 'IN_PROGRESS' | 'WAITING' | 'RESOLVED' | 'CLOSED' | 'OVERDUE';
type FollowUpPriority = 'normal' | 'high' | 'urgent';
type FollowUpReason = 'payment_failure' | 'user_unsure' | 'server_down' | 'gateway_timeout' | 'finance_rejected' | 'tax_receipt_pending' | 'donor_query' | 'reconciliation';

interface ActivityEntry { id: string; timestamp: string; actor: string; action: string; edited?: boolean; }

interface ReconciliationStep {
  id: number; title: string; shortTitle: string; description: string;
  completed: boolean; status: string; statusOptions: string[];
  notes: string;
  requestType?: string; supportName?: string; requestTimestamp?: string;
  /** Step 2 — Executive back-and-forth with Finance */
  sentToFinance?: boolean;
  screenshotAttached?: string;
  /** Step 3 — Finance revert + admin approval */
  financeRevertOutcome?: 'pending' | 'money_in' | 'refundable';
  /** Step 4 — E-invoice tax exemption */
  eInvoiceStatus?: 'Pending' | 'Issued';
}
interface ReconciliationState { steps: ReconciliationStep[]; }

interface TaxReceiptWorkflow {
  receiptEmailedToUs: boolean;
  sentToFinance: boolean;
  financeReverted: boolean;
  receiptIssued: boolean;
}

interface FollowUpState {
  status: FollowUpStatus; priority: FollowUpPriority; owner: string; reason: FollowUpReason;
  dueDate: string; internalNote: string; contacted: boolean; contactedDate: string; adminNotes: string;
  taxExemptionRequested: boolean; taxReceiptEmailedToUs: boolean;
  activity: ActivityEntry[];
}
interface Transaction {
  id: string; donor: string; email: string; phone: string; icNumber: string; address: string;
  amount: number; category: string; campaign: string;
  date: string; time: string; txnType: 'TXN' | 'ZKT'; donorTypeCode: string;
  gatewayStatus: 'Pass' | 'Fail' | 'Pending'; financeStatus: 'Confirmed' | 'Pending Finance' | 'Failed' | 'Refunded';
  method: string; serverStatus: 'Online' | 'Degraded' | 'Maintenance' | 'Offline';
  isRecurring: boolean; failReason?: string; taxExemptionRequested?: boolean;
  lockedRecord?: boolean; lockedAt?: string; lockedBy?: string;
}

const REQUEST_TYPE_OPTIONS = ['Refund', 'Tax Receipt Issuance', 'Reconciliation (payment through but not recorded)'];

const DEFAULT_RECONCILIATION_STEPS: ReconciliationStep[] = [
  { id: 1, title: 'Request Received', shortTitle: 'Received', description: 'Reconciliation request created. Type, initiator, and UTP support focal captured. Manager delegates to executive, or executive self-initiates.', completed: false, status: 'Not started', statusOptions: ['Not started','Admin initiated','Donor initiated','Auto-created'], notes: '', requestType: 'Reconciliation (payment through but not recorded)', supportName: '', requestTimestamp: '' },
  { id: 2, title: 'Finance Processing', shortTitle: 'Processing', description: 'Verify server status snapshot (30 min before / after the transaction, centered on T0). Select transaction data and send to your email so you can forward to Finance. Attach email screenshot / payment-received evidence.', completed: false, status: 'Pending', statusOptions: ['Pending','In progress','Server verified','Finance notified','Approved','Rejected'], notes: '', sentToFinance: false, screenshotAttached: '' },
  { id: 3, title: 'Approved', shortTitle: 'Approved', description: 'Finance reverts: money is in (issue receipt) or refundable (approve refund). Admin approves the action.', completed: false, status: 'Pending approval', statusOptions: ['Pending approval','Finance reverted — money is in','Finance reverted — refundable','Approved','Rejected'], notes: '', financeRevertOutcome: 'pending' },
  { id: 4, title: 'Refund / Receipt Issued', shortTitle: 'Resolved', description: 'Refund: Finance + executives notified, transaction resolved. Tax receipt: receipt issued to donor + e-invoice tax exemption submitted. Wait for e-invoice revert.', completed: false, status: 'Pending', statusOptions: ['Pending','Finance notified','Executive notified','Transaction resolved'], notes: '', eInvoiceStatus: 'Pending' },
];

const STAFF_MEMBERS = [
  { id: 'admin-001', name: 'Sara Ahmad',     role: 'Fundraising Officer',   email: 'sara.ahmad@utp.edu.my' },
  { id: 'admin-002', name: 'Lim Wei Jie',    role: 'Finance Officer',       email: 'wei.jie@utp.edu.my' },
  { id: 'admin-003', name: 'Nurul Aina',     role: 'Donor Relations',       email: 'nurul.aina@utp.edu.my' },
  { id: 'admin-004', name: 'Hassan Rahman',  role: 'Compliance Officer',    email: 'hassan.rahman@utp.edu.my' },
  { id: 'admin-005', name: 'Priya Devi',     role: 'Senior Fundraising',    email: 'priya.devi@utp.edu.my' },
];

const FOLLOWUP_REASON_LABELS: Record<FollowUpReason, string> = {
  payment_failure: 'Payment failure', user_unsure: 'User unsure of transaction', server_down: 'Server was down',
  gateway_timeout: 'Gateway timeout', finance_rejected: 'Finance rejected',
  tax_receipt_pending: 'Tax receipt pending issuance', donor_query: 'Donor query', reconciliation: 'Reconciliation needed',
};
const STATUS_LABELS: Record<FollowUpStatus, string> = {
  UNASSIGNED: 'Unassigned', ASSIGNED: 'Assigned', IN_PROGRESS: 'In Progress', WAITING: 'Waiting',
  RESOLVED: 'Resolved', CLOSED: 'Closed', OVERDUE: 'Overdue',
};

const SAMPLE_FOLLOWUPS: Record<string, FollowUpState> = {
  '20260715-1430HRS-TXN-IDV-00019': { status:'ASSIGNED', priority:'high', owner:'Sara Ahmad', reason:'payment_failure', dueDate:'18 September 2026', internalNote:'Card declined — verify with donor bank', contacted:true, contactedDate:'2026-09-17', adminNotes:'', taxExemptionRequested:false, taxReceiptEmailedToUs:false, activity:[
    {id:'a1',timestamp:'17 Sep 2026 10:42',actor:'admin',action:'Assigned to Sara Ahmad'},
    {id:'a2',timestamp:'17 Sep 2026 10:45',actor:'Sara Ahmad',action:'Email sent to Finance'},
    {id:'a3',timestamp:'17 Sep 2026 11:02',actor:'Sara Ahmad',action:'Note added — awaiting donor response'},
  ]},
  '20260801-1130HRS-TXN-LOC-00020': { status:'IN_PROGRESS', priority:'urgent', owner:'Lim Wei Jie', reason:'server_down', dueDate:'17 September 2026', internalNote:'Bank maintenance window — retry after 14:00', contacted:false, contactedDate:'', adminNotes:'', taxExemptionRequested:false, taxReceiptEmailedToUs:false, activity:[
    {id:'b1',timestamp:'17 Sep 2026 09:15',actor:'admin',action:'Assigned to Lim Wei Jie'},
    {id:'b2',timestamp:'17 Sep 2026 09:30',actor:'Lim Wei Jie',action:'Status changed to In Progress'},
  ]},
  '20260805-0900HRS-TXN-IDV-00021': { status:'UNASSIGNED', priority:'high', reason:'server_down' as FollowUpReason, dueDate:'', internalNote:'', contacted:false, contactedDate:'', adminNotes:'', taxExemptionRequested:false, taxReceiptEmailedToUs:false, activity:[], owner:''},
  '20260515-1100HRS-TXN-LOC-00012': { status:'WAITING', priority:'normal', owner:'Nurul Aina', reason:'finance_rejected', dueDate:'20 September 2026', internalNote:'Waiting for finance approval on bank transfer', contacted:false, contactedDate:'', adminNotes:'', taxExemptionRequested:false, taxReceiptEmailedToUs:false, activity:[
    {id:'c1',timestamp:'15 Sep 2026 14:00',actor:'admin',action:'Assigned to Nurul Aina'},
  ]},
  '20260112-0930HRS-TXN-ALM-00001': { status:'ASSIGNED', priority:'normal', owner:'Priya Devi', reason:'tax_receipt_pending', dueDate:'19 September 2026', internalNote:'Tax exemption requested — issue receipt', contacted:true, contactedDate:'2026-09-16', adminNotes:'', taxExemptionRequested:true, taxReceiptEmailedToUs:true, activity:[
    {id:'d1',timestamp:'16 Sep 2026 11:00',actor:'admin',action:'Assigned to Priya Devi — tax receipt issuance'},
  ]},
  '20260125-1415HRS-TXN-IDV-00002': { status:'RESOLVED', priority:'normal', owner:'Sara Ahmad', reason:'tax_receipt_pending', dueDate:'15 September 2026', internalNote:'Tax receipt issued', contacted:true, contactedDate:'2026-09-14', adminNotes:'', taxExemptionRequested:true, taxReceiptEmailedToUs:true, activity:[
    {id:'e1',timestamp:'14 Sep 2026 10:00',actor:'admin',action:'Assigned to Sara Ahmad'},
    {id:'e2',timestamp:'14 Sep 2026 15:30',actor:'Sara Ahmad',action:'Tax receipt issued to donor'},
    {id:'e3',timestamp:'14 Sep 2026 15:31',actor:'Sara Ahmad',action:'Status changed to Resolved'},
  ]},
  '20260214-1600HRS-TXN-FCY-00004': { status:'CLOSED', priority:'normal', owner:'Hassan Rahman', reason:'donor_query', dueDate:'10 September 2026', internalNote:'Donor query resolved — receipt re-sent', contacted:true, contactedDate:'2026-09-09', adminNotes:'', taxExemptionRequested:true, taxReceiptEmailedToUs:true, activity:[
    {id:'f1',timestamp:'09 Sep 2026 08:00',actor:'admin',action:'Assigned to Hassan Rahman'},
    {id:'f2',timestamp:'09 Sep 2026 10:00',actor:'Hassan Rahman',action:'Status changed to Resolved'},
    {id:'f3',timestamp:'10 Sep 2026 09:00',actor:'admin',action:'Status changed to Closed'},
  ]},
};

const SAMPLE_RECONCILIATION: Record<string, ReconciliationState> = {
  '20260715-1430HRS-TXN-IDV-00019': { steps: DEFAULT_RECONCILIATION_STEPS.map(s => {
    if (s.id === 1) return { ...s, completed: true, status: 'Admin initiated' };
    if (s.id === 2) return { ...s, completed: true, status: 'Server verified', sentToFinance: true, screenshotAttached: 'email-screenshot.png' };
    if (s.id === 3) return { ...s, completed: true, status: 'Approved' };
    return s;
  })},
};

const SAMPLE_TAX_WORKFLOWS: Record<string, TaxReceiptWorkflow> = {
  '20260112-0930HRS-TXN-ALM-00001': { receiptEmailedToUs: true, sentToFinance: false, financeReverted: false, receiptIssued: false },
  '20260125-1415HRS-TXN-IDV-00002': { receiptEmailedToUs: false, sentToFinance: true, financeReverted: true, receiptIssued: true },
  '20260214-1600HRS-TXN-FCY-00004': { receiptEmailedToUs: true, sentToFinance: false, financeReverted: false, receiptIssued: true },
};

const SAMPLE_TXNS: Transaction[] = [
  { id:'20260715-1430HRS-TXN-IDV-00019', donor:'Kar Weng Hong',     email:'wenghong@example.com',       phone:'+6012-000-1111', icNumber:'900720-08-5678', address:'34 Jalan Kuchai, 58200 KL',     amount:3000,  category:'Grants',            campaign:'Women in STEM Travel Grant',            date:'2026-07-15', time:'1430', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Fail',    financeStatus:'Failed',         method:'Card',         serverStatus:'Degraded',   isRecurring:false, failReason:'Gateway timeout — card declined' },
  { id:'20260801-1130HRS-TXN-LOC-00020', donor:'Lim Chee Siong',    email:'chee.siong@example.com',     phone:'+603-111-2222', icNumber:'COMPANY-202205678', address:'Industrial Park, 50000 KL',    amount:7500,  category:'Academic Programs', campaign:'Industry Adjunct Lecturer Fund',        date:'2026-08-01', time:'1130', txnType:'TXN', donorTypeCode:'LOC', gatewayStatus:'Pending', financeStatus:'Pending Finance', method:'FPX',          serverStatus:'Maintenance', isRecurring:false, failReason:'Standing instruction — bank maintenance window' },
  { id:'20260805-0900HRS-TXN-IDV-00021', donor:'Wong Kit Loong',    email:'kitloong@example.com',       phone:'+6016-222-3333', icNumber:'880901-08-4567', address:'67 Jalan Ampang, 50450 KL',     amount:2000,  category:'Library',           campaign:'Library Digital Transformation',         date:'2026-08-05', time:'0900', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Fail',    financeStatus:'Failed',         method:'FPX',          serverStatus:'Offline',    isRecurring:false, failReason:'Payment gateway offline — server unreachable' },
  { id:'20260515-1100HRS-TXN-LOC-00012', donor:'Looi Jing Yang',    email:'jing.yang@example.com',      phone:'+603-888-9999', icNumber:'COMPANY-202103456', address:'1 Powerhouse, 50000 KL',       amount:50000, category:'Endowed Chairs',    campaign:'Endowed Chair in AI & Data Science',    date:'2026-05-15', time:'1100', txnType:'TXN', donorTypeCode:'LOC', gatewayStatus:'Pass',    financeStatus:'Pending Finance', method:'Bank Transfer', serverStatus:'Online',     isRecurring:false },
  { id:'20260112-0930HRS-TXN-ALM-00001', donor:'Ahmad bin Ismail',  email:'ahmad.ismail@example.com',   phone:'+6012-345-6789', icNumber:'800512-14-5678', address:'12 Jalan Utama, 50000 KL',      amount:50000, category:'Endowed Chairs',    campaign:'Endowed Chair in AI & Data Science',    date:'2026-01-12', time:'0930', txnType:'TXN', donorTypeCode:'ALM', gatewayStatus:'Pass',    financeStatus:'Confirmed',      method:'FPX',          serverStatus:'Online',     isRecurring:true,  taxExemptionRequested:true },
  { id:'20260125-1415HRS-TXN-IDV-00002', donor:'Siti binti Rahman', email:'siti.rahman@example.com',    phone:'+6013-456-7890', icNumber:'910223-08-1234', address:'45 Lorong Bunga, 31650 Ipoh',   amount:5000,  category:'Scholarships',      campaign:'Digital Futures Scholarship',            date:'2026-01-25', time:'1415', txnType:'TXN', donorTypeCode:'IDV', gatewayStatus:'Pass',    financeStatus:'Confirmed',      method:'Card',         serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true },
  { id:'20260214-1600HRS-TXN-FCY-00004', donor:'Priya Menon',       email:'priya.menon@example.com',    phone:'+6018-234-5678', icNumber:'PASSPORT-IND-5678', address:'Mumbai, India',                 amount:25000, category:'Research',          campaign:'Carbon Capture Research Initiative',    date:'2026-02-14', time:'1600', txnType:'TXN', donorTypeCode:'FCY', gatewayStatus:'Pass',    financeStatus:'Confirmed',      method:'FPX',          serverStatus:'Online',     isRecurring:false, taxExemptionRequested:true },
];

const TODAY = '17 September 2026';

/* ============================================================
   COLOR POLICY
   Red/amber = needs action now (overdue, failed, blocked).
   Blue = in progress / informational state change.
   Neutral gray = confirmed, resolved, or reference-only.
   Nothing else gets a saturated color — no purple, no per-field
   rainbow. This is the one thing enforced everywhere below.
   ============================================================ */
function statusBadge(status: FollowUpStatus) {
  const cls =
    status === 'RESOLVED' || status === 'CLOSED' ? 'border-gray-300 text-gray-700 bg-gray-50' :
    status === 'OVERDUE' ? 'border-red-300 text-red-700 bg-red-50' :
    status === 'WAITING' ? 'border-amber-300 text-amber-700 bg-amber-50' :
    'border-blue-300 text-blue-700 bg-blue-50';
  return <Badge variant="outline" className={`text-[11px] font-medium ${cls}`}>{STATUS_LABELS[status]}</Badge>;
}
function priorityDot(priority: FollowUpPriority) {
  const cls = priority === 'urgent' ? 'bg-red-500' : priority === 'high' ? 'bg-amber-500' : 'bg-gray-300';
  const label = priority === 'urgent' ? 'Urgent' : priority === 'high' ? 'High priority' : 'Normal priority';
  return <span className="inline-flex items-center gap-1" title={label}><span className={`w-1.5 h-1.5 rounded-full ${cls}`} /><span className="text-[11px] text-muted-foreground capitalize">{priority}</span></span>;
}

function TaxIcon({ requested, issued }: { requested: boolean; issued: boolean }) {
  if (issued) return <span className="text-gray-500 inline-flex items-center" title="Tax exemption receipt issued"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg></span>;
  if (requested) return <span className="text-amber-500 inline-flex items-center" title="Tax exemption requested — receipt pending issuance"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></span>;
  return <span className="text-muted-foreground/50 inline-flex items-center" title="No tax exemption requested"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/></svg></span>;
}

function CloseIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-4 h-4'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
}
function DotIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-2 h-2'} viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6"/></svg>;
}
function ChevronLeftIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>;
}
function ChevronRightIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>;
}
function ChevronDownIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>;
}
function ArrowRightIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>;
}
function CheckIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
}
function RecurringIcon() {
  return <span className="text-blue-500 inline-flex items-center" title="Recurring donor"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg></span>;
}
function LockIcon({ className, title }: { className?: string; title?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...(title ? { title } : {})}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
}
function UnlockIcon({ className, title }: { className?: string; title?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...(title ? { title } : {})}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>;
}
function EyeIcon({ visible, onClick, disabled }: { visible: boolean; onClick: (e: React.MouseEvent) => void; disabled?: boolean }) {
  if (disabled) {
    return <button disabled className="text-muted-foreground/40 cursor-not-allowed inline-flex items-center" title="Decryption not released by admin"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></button>;
  }
  return <button onClick={onClick} className="text-muted-foreground hover:text-foreground inline-flex items-center" title={visible?'Hide real value':'Reveal real value'}>{visible?<svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>:<svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>}</button>;
}
function SendIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
}
function AlertTriangleIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
}
function PencilIconButton({ onClick, title }: { onClick: (e: React.MouseEvent) => void; title: string }) {
  return <button onClick={onClick} className="text-muted-foreground hover:text-blue-600 inline-flex items-center" title={title}><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>;
}
function maskName(name: string): string { return name.split(' ').map(w=>w.length<=2?w[0]+'*':w[0]+'*'.repeat(w.length-2)+w[w.length-1]).join(' '); }

function ActivityRow({ entry, staffName, onSaveEdit }: { entry: ActivityEntry; staffName: string; onSaveEdit: (entryId: string, newText: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(entry.action);
  function save() {
    const trimmed = editText.trim();
    if (!trimmed || trimmed === entry.action) { setEditing(false); return; }
    onSaveEdit(entry.id, trimmed);
    setEditing(false);
  }
  if (editing) {
    return (
      <div className="flex items-start gap-2 text-[11px] py-1">
        <span className="text-muted-foreground font-mono flex-shrink-0 w-36">{entry.timestamp}</span>
        <div className="flex-1 flex items-center gap-1">
          <Input value={editText} onChange={e=>setEditText(e.target.value)} className="h-7 text-[11px] flex-1" autoFocus onKeyDown={e=>{ if(e.key==='Enter') save(); if(e.key==='Escape'){ setEditText(entry.action); setEditing(false); } }}/>
          <Button size="sm" className="text-[11px] h-7 px-2 bg-gray-800 hover:bg-gray-900 text-white" onClick={save}>Save</Button>
          <Button size="sm" variant="outline" className="text-[11px] h-7 px-2" onClick={()=>{ setEditText(entry.action); setEditing(false); }}>Cancel</Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2 text-[11px] group">
      <span className="text-muted-foreground font-mono flex-shrink-0 w-36">{entry.timestamp}{entry.edited && <span className="text-amber-600 italic ml-1">(edited)</span>}</span>
      <span className="text-foreground flex-1">{entry.action} {entry.actor && entry.actor !== 'admin' && <span className="text-muted-foreground">— {entry.actor}</span>}</span>
      <PencilIconButton onClick={(e)=>{ e.stopPropagation(); setEditing(true); setEditText(entry.action); }} title="Amend this note" />
    </div>
  );
}

/* ============================================================ */
/* 4-STEP PROGRESS TRACKER                                       */
/* ============================================================ */
function StepProgressTracker({ steps, currentStepId }: { steps: ReconciliationStep[]; currentStepId: number }) {
  return (
    <div className="w-full overflow-x-auto">
      <div className="flex items-center min-w-[480px] px-1 py-3">
        {steps.map((step, idx) => {
          const isComplete = step.completed;
          const isCurrent = step.id === currentStepId && !isComplete;
          const dotCls = isComplete ? 'bg-gray-700 border-gray-700' : isCurrent ? 'bg-amber-400 border-amber-500 ring-4 ring-amber-100' : 'bg-gray-200 border-gray-300';
          const lineCls = idx < steps.length - 1 ? (steps[idx+1].completed || isComplete ? 'bg-gray-400' : 'bg-gray-200') : 'hidden';
          const labelCls = isComplete ? 'text-gray-700' : isCurrent ? 'text-amber-700 font-semibold' : 'text-muted-foreground';
          return (
            <div key={step.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${dotCls}`}>
                  {isComplete && <CheckIcon className="w-3 h-3 text-white"/>}
                  {!isComplete && <span className="text-[11px] font-mono font-bold text-foreground/70">{step.id}</span>}
                </div>
                <div className={`text-[11px] leading-tight text-center ${labelCls}`}>
                  <div className="font-semibold whitespace-nowrap">{step.shortTitle}</div>
                  <div className="text-[11px] text-muted-foreground">{isComplete ? 'Done' : isCurrent ? 'Current' : 'Pending'}</div>
                </div>
              </div>
              {idx < steps.length - 1 && <div className={`h-0.5 flex-1 mx-1 transition-colors ${lineCls}`}/>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================ */
/* SERVER STATUS SNAPSHOT — 120 data points (30-sec intervals), */
/* centered on the transaction time (T0 at the 60th of 120).     */
/* ============================================================ */
function generateServerSparkline(seedStr: string, degraded: boolean): number[] {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) hash = (hash * 31 + seedStr.charCodeAt(i)) | 0;
  const pts: number[] = [];
  let state = Math.abs(hash) % 100;
  const TXN_INDEX = 60; // 60th of 120 = midpoint = T0
  for (let i = 0; i < 120; i++) {
    state = (state + (Math.abs(hash + i * 7) % 11) - 5) % 100;
    if (state < 0) state += 100;
    let v: number;
    if (degraded) {
      // Bias downward near T0 (i = 60). The dip should be most pronounced
      // at the transaction time, recovering by the edges (T-30min, T+30min).
      const distFromMid = Math.abs(i - TXN_INDEX);
      const dipWeight = Math.max(0, 30 - distFromMid); // 30 at T0, 0 by edge
      const base = 90 - dipWeight * 2; // 90 at edges, 30 at T0
      v = base + (Math.abs(state) % 15);
    } else {
      v = 90 + (Math.abs(state) % 11);
    }
    pts.push(Math.max(5, Math.min(100, v)));
  }
  return pts;
}

function ServerStatusSnapshot({ txn }: { txn: Transaction }) {
  const degraded = txn.serverStatus !== 'Online';
  const sparkline = generateServerSparkline(txn.id, degraded);
  const currentStatus = txn.serverStatus;
  const statusCls = currentStatus === 'Online' ? 'border-gray-300 text-gray-700 bg-gray-50' : currentStatus === 'Degraded' ? 'border-amber-300 text-amber-700 bg-amber-50' : currentStatus === 'Maintenance' ? 'border-blue-300 text-blue-700 bg-blue-50' : 'border-red-300 text-red-700 bg-red-50';
  const dotCls = currentStatus === 'Online' ? 'bg-gray-400' : currentStatus === 'Degraded' ? 'bg-amber-500 animate-pulse' : currentStatus === 'Maintenance' ? 'bg-blue-500' : 'bg-red-500 animate-pulse';
  const TXN_INDEX = 60;
  const txnPositionPct = (TXN_INDEX / 120) * 100;
  return (
    <div className="border rounded-lg p-3 bg-muted/10 space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="text-[11px] font-semibold flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${dotCls}`}/>
          Server Status Snapshot
        </div>
        <Badge variant="outline" className={`text-[11px] ${statusCls}`}>{currentStatus}</Badge>
      </div>
      <div className="relative">
        <div className="flex items-end gap-px h-10 w-full overflow-hidden">
          {sparkline.map((v,i)=>(
            <div key={i} className={`flex-1 rounded-sm min-w-0 ${i===TXN_INDEX?'bg-gray-700':v>=90?'bg-gray-300':v>=60?'bg-amber-300':'bg-red-400'}`} style={{height:`${Math.max(v,8)}%`}} title={`${i<TXN_INDEX?`T-${(TXN_INDEX-i)*30}s`:i===TXN_INDEX?'T0 (Transaction)':`T+${(i-TXN_INDEX)*30}s`}: ${v}%`}/>
          ))}
        </div>
        {/* Vertical transaction-time marker — sits at the midpoint (T0) */}
        <div className="absolute top-0 bottom-0 border-l-2 border-dashed border-amber-600/70 pointer-events-none" style={{ left: `${txnPositionPct}%` }} title="Transaction time (T0)">
          <div className="absolute -top-1 -left-1 w-2 h-2 rounded-full bg-amber-600 border border-white shadow"/>
        </div>
      </div>
      <div className="flex justify-between text-[11px] text-muted-foreground">
        <span>T-30min</span>
        <span className="text-amber-700 font-medium">Transaction (T0)</span>
        <span>T+30min</span>
      </div>
      {degraded && (
        <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded p-2 flex items-start gap-1.5">
          <AlertTriangleIcon className="w-3 h-3 mt-0.5 flex-shrink-0"/>
          <span><strong>Server degraded</strong> at the time of this transaction (T0). Use this snapshot as evidence for reconciliation — 30 min before and after the transaction, centered on T0.</span>
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* EXECUTIVE FINANCE TOOLS (Step 2) — Send to Finance + attach   */
/* email screenshot / payment-received evidence.                */
/* ============================================================ */
function ExecutiveFinanceTools({ step, txn, onUpdate, isLocked, onLogActivity }: { step: ReconciliationStep; txn: Transaction; onUpdate: (newStep: Partial<ReconciliationStep>) => void; isLocked: boolean; onLogActivity: (text: string) => void }) {
  const [showSendPrompt, setShowSendPrompt] = useState(false);
  const sentToFinance = !!step.sentToFinance || step.status === 'Finance notified' || step.status === 'Approved';
  const screenshot = step.screenshotAttached ?? '';

  function sendToFinance() {
    if (isLocked) return;
    onUpdate({ sentToFinance: true, status: 'Finance notified' });
    onLogActivity('Email sent to Finance — awaiting revert');
    setShowSendPrompt(false);
  }

  function attachScreenshot() {
    if (isLocked) return;
    // Mock — store a filename so the UI shows it as attached
    const filename = prompt('Enter the email screenshot filename (mock upload):', 'email-screenshot.png');
    if (!filename) return;
    onUpdate({ screenshotAttached: filename });
    onLogActivity(`Screenshot attached — ${filename}`);
  }

  return (
    <div className="border rounded p-2.5 bg-muted/10 space-y-2">
      <div className="text-[11px] font-semibold flex items-center gap-1.5">
        <SendIcon className="w-3 h-3"/> Executive &rarr; Finance
      </div>

      <div className="text-[11px] text-muted-foreground leading-relaxed">
        Select this transaction&apos;s data and send the snapshot to your email so you can forward it to Finance with the attached evidence.
      </div>

      {!sentToFinance && (
        <Button size="sm" className="text-[11px] h-8 w-full bg-blue-600 hover:bg-blue-700 text-white" disabled={isLocked} onClick={()=>setShowSendPrompt(true)}>
          <SendIcon className="w-3 h-3 mr-1.5"/> Send to Finance
        </Button>
      )}
      {sentToFinance && (
        <div className="text-[11px] text-blue-800 bg-blue-50 border border-blue-200 rounded p-2 flex items-center gap-1.5">
          <CheckIcon className="w-3 h-3 text-blue-600"/>
          <span><strong>Email sent to Finance &mdash; awaiting revert</strong></span>
        </div>
      )}

      {/* Attach Screenshot drop zone (mock) */}
      <button type="button" onClick={attachScreenshot} disabled={isLocked} className="w-full border-2 border-dashed border-gray-300 rounded-lg p-3 text-center text-[11px] text-muted-foreground hover:bg-muted/20 hover:border-gray-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
        {screenshot ? (
          <div className="flex items-center justify-center gap-1.5 text-gray-700">
            <CheckIcon className="w-3 h-3"/> {screenshot}
          </div>
        ) : (
          <>
            <div className="font-medium">+ Attach email screenshot / payment-received evidence</div>
            <div className="text-[11px]">Click to upload (mock)</div>
          </>
        )}
      </button>

      {showSendPrompt && !sentToFinance && (
        <div className="border rounded p-2 bg-amber-50 space-y-2">
          <div className="text-[11px] text-amber-800">Send this transaction snapshot (TXN <span className="font-mono">{txn.id}</span>) to your email so you can forward it to Finance with the attached evidence? An activity log entry will be created.</div>
          <div className="flex gap-1.5">
            <Button size="sm" className="text-[11px] h-8 flex-1 bg-blue-600 hover:bg-blue-700 text-white" onClick={sendToFinance}><SendIcon className="w-3 h-3 mr-1"/> Send</Button>
            <Button size="sm" variant="outline" className="text-[11px] h-8" onClick={()=>setShowSendPrompt(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* 4-STEP RECONCILIATION WORKFLOW                                */
/* ============================================================ */
function ReconciliationWorkflow({ state, txn, onUpdate, isLocked, onLogActivity }: { state: ReconciliationState; txn: Transaction; onUpdate: (newState: ReconciliationState) => void; isLocked: boolean; onLogActivity: (text: string) => void }) {
  function patchStep(stepId: number, patch: Partial<ReconciliationStep>) {
    if (isLocked) { alert('This record is locked and cannot be amended.'); return; }
    onUpdate({ ...state, steps: state.steps.map(s => s.id === stepId ? { ...s, ...patch } : s) });
  }
  function toggleStep(stepId: number) {
    if (isLocked) { alert('This record is locked and cannot be amended.'); return; }
    onUpdate({ ...state, steps: state.steps.map(s => s.id === stepId ? { ...s, completed: !s.completed } : s) });
  }

  const completedCount = state.steps.filter(s => s.completed).length;
  const currentStepId = state.steps.find(s => !s.completed)?.id ?? 4;
  const step3Approved = state.steps.find(s => s.id === 3)?.status === 'Approved';
  const step4Resolved = state.steps.find(s => s.id === 4)?.status === 'Transaction resolved';

  return (
    <div className="space-y-3">
      <div className="text-[12px] font-semibold flex items-center justify-between gap-2 flex-wrap">
        <span>Reconciliation Workflow (4 Steps)</span>
        <span className="text-[11px] text-muted-foreground font-normal">
          {completedCount} of {state.steps.length} complete
          {step3Approved && <span className="ml-1 text-blue-700 font-medium">· Refund approved</span>}
          {step4Resolved && <span className="ml-1 text-gray-700 font-medium">· Resolved</span>}
        </span>
      </div>
      <StepProgressTracker steps={state.steps} currentStepId={currentStepId}/>
      <div className="space-y-2">
        {state.steps.map(step => (
          <div key={step.id} className={`border rounded p-2.5 ${step.completed ? 'bg-gray-50 border-gray-200' : step.id === currentStepId ? 'bg-amber-50/50 border-amber-300 ring-1 ring-amber-200' : 'bg-muted/10 border-muted'}`}>
            <div className="flex items-start gap-2">
              <input type="checkbox" checked={step.completed} onChange={() => toggleStep(step.id)} disabled={isLocked} className="w-3.5 h-3.5 mt-0.5 accent-gray-700 flex-shrink-0"/>
              <div className="flex-1 min-w-0 space-y-2">
                <div className="text-[12px] font-medium flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-muted-foreground font-mono">Step {step.id}</span>
                  <span>{step.title}</span>
                  {step.completed && <CheckIcon className="w-3 h-3 text-gray-600"/>}
                </div>
                <div className="text-[11px] text-muted-foreground leading-relaxed">{step.description}</div>

                {step.id === 1 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-1.5">
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-1">Type of request</label>
                      <select value={step.requestType ?? ''} onChange={e=>patchStep(step.id, { requestType: e.target.value })} disabled={isLocked} className="w-full h-8 text-[11px] border rounded px-2 bg-white">
                        {REQUEST_TYPE_OPTIONS.map(opt=><option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-1">UTP Support</label>
                      <select value={step.supportName ?? ''} onChange={e=>patchStep(step.id, { supportName: e.target.value, requestTimestamp: e.target.value ? new Date().toLocaleString('en-MY',{hour12:false}) : '' })} disabled={isLocked} className="w-full h-8 text-[11px] border rounded px-2 bg-white">
                        <option value="">Select executive focal...</option>
                        {STAFF_MEMBERS.map(s=><option key={s.id} value={s.name}>{s.name} — {s.role}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-1">Request timestamp</label>
                      <Input value={step.requestTimestamp ?? ''} readOnly placeholder="auto-filled" className="h-8 text-[11px] bg-muted/30"/>
                    </div>
                  </div>
                )}

                {step.id === 2 && (
                  <div className="space-y-2 mt-1.5">
                    <ServerStatusSnapshot txn={txn}/>
                    <ExecutiveFinanceTools step={step} txn={txn} onUpdate={(patch)=>patchStep(step.id, patch)} isLocked={isLocked} onLogActivity={onLogActivity}/>
                  </div>
                )}

                {/* §Step 3 — Finance revert + admin approval back-and-forth */}
                {step.id === 3 && (
                  <div className="space-y-2 mt-1.5">
                    <div className="border rounded p-2 bg-muted/10">
                      <div className="text-[11px] font-medium mb-1.5">Finance revert</div>
                      <div className="flex gap-1.5">
                        <button onClick={()=>!isLocked && patchStep(step.id, { status: 'Finance reverted — money is in', financeRevertOutcome: 'money_in' })} disabled={isLocked} className={`flex-1 px-2 py-1.5 text-[11px] rounded border transition-colors ${step.status==='Finance reverted — money is in'?'bg-blue-600 text-white border-blue-600':'hover:bg-muted/50'}`}>Money is in</button>
                        <button onClick={()=>!isLocked && patchStep(step.id, { status: 'Finance reverted — refundable', financeRevertOutcome: 'refundable' })} disabled={isLocked} className={`flex-1 px-2 py-1.5 text-[11px] rounded border transition-colors ${step.status==='Finance reverted — refundable'?'bg-amber-600 text-white border-amber-600':'hover:bg-muted/50'}`}>Refundable</button>
                      </div>
                      {/* §If money is in but server was down → show issue receipt + initiate tax exemption prompt */}
                      {step.financeRevertOutcome === 'money_in' && txn.serverStatus !== 'Online' && (
                        <div className="text-[11px] text-blue-800 bg-blue-50 border border-blue-200 rounded p-2 mt-1.5 flex items-start gap-1.5">
                          <AlertTriangleIcon className="w-3 h-3 mt-0.5 flex-shrink-0"/>
                          <span><strong>Money is in but server was down</strong> at T0. <em>Issue Receipt + Initiate Tax Exemption</em> — proceed in Step 4.</span>
                        </div>
                      )}
                      {/* §If refundable → Approve Refund button */}
                      {step.financeRevertOutcome === 'refundable' && (
                        <div className="mt-1.5">
                          <Button size="sm" className="text-[11px] h-8 bg-amber-600 hover:bg-amber-700 text-white" disabled={isLocked} onClick={()=>patchStep(step.id, { status: 'Approved' })}>
                            Approve Refund
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* §Step 4 — E-invoice tax exemption + Open Process Page */}
                {step.id === 4 && (
                  <div className="space-y-2 mt-1.5">
                    <div className="border rounded p-2 bg-muted/10">
                      <div className="text-[11px] font-medium mb-1.5">E-invoice Tax Exemption</div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-muted-foreground">Status:</span>
                        <Badge variant="secondary" className={`text-[11px] border-0 ${step.eInvoiceStatus==='Issued'?'bg-gray-100 text-gray-700':'bg-amber-100 text-amber-700'}`}>{step.eInvoiceStatus ?? 'Pending'}</Badge>
                      </div>
                      <div className="flex gap-1.5 mt-1.5">
                        <Button size="sm" variant="outline" className="text-[11px] h-8" disabled={isLocked} onClick={()=>alert('Wireframe: opens the e-invoice process page.')}>
                          Open Process Page
                        </Button>
                        {step.eInvoiceStatus !== 'Issued' && (
                          <Button size="sm" className="text-[11px] h-8 bg-gray-800 hover:bg-gray-900 text-white" disabled={isLocked} onClick={()=>patchStep(step.id, { eInvoiceStatus: 'Issued' })}>
                            Mark E-invoice Issued
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[11px] text-muted-foreground">Status:</span>
                  <select value={step.status} onChange={e => patchStep(step.id, { status: e.target.value })} disabled={isLocked} className="h-8 text-[11px] border rounded px-2 bg-white flex-1 min-w-0">
                    {step.statusOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>

                <Input value={step.notes} onChange={e => patchStep(step.id, { notes: e.target.value })} disabled={isLocked} className="h-8 text-[11px]" placeholder="Step notes..."/>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================ */
/* TAX RECEIPT WORKFLOW — 2-option approach                     */
/* ============================================================ */
function TaxReceiptWorkflow({ txn, workflow, onUpdate, isLocked }: { txn: Transaction; workflow: TaxReceiptWorkflow; onUpdate: (w: TaxReceiptWorkflow) => void; isLocked: boolean }) {
  return (
    <div className="space-y-3">
      <div className="text-[12px] font-semibold flex items-center gap-2">Tax Receipt Issuance <TaxIcon requested={txn.taxExemptionRequested ?? false} issued={workflow.receiptIssued}/></div>

      <div className={`border rounded p-2.5 ${workflow.receiptEmailedToUs ? 'bg-gray-50 border-gray-200' : 'bg-amber-50/50 border-amber-300'}`}>
        <div className="text-[12px] font-medium mb-1.5">Received email with receipt from donor?</div>
        <div className="flex gap-1.5">
          <button onClick={()=>!isLocked && onUpdate({ ...workflow, receiptEmailedToUs: true })} disabled={isLocked} className={`flex-1 px-2 py-2 text-[11px] rounded border transition-colors ${workflow.receiptEmailedToUs?'bg-gray-800 text-white border-gray-800':'hover:bg-muted/50'}`}>Yes — received</button>
          <button onClick={()=>!isLocked && onUpdate({ ...workflow, receiptEmailedToUs: false })} disabled={isLocked} className={`flex-1 px-2 py-2 text-[11px] rounded border transition-colors ${!workflow.receiptEmailedToUs?'bg-amber-600 text-white border-amber-600':'hover:bg-muted/50'}`}>No — not received</button>
        </div>
      </div>

      {workflow.receiptEmailedToUs && (
        <div className={`border rounded p-2.5 ${workflow.receiptIssued ? 'bg-gray-50 border-gray-200' : 'bg-muted/10 border-muted'}`}>
          <div className="text-[11px] text-muted-foreground mb-1.5">Donor sent the receipt email. Issue the official receipt now.</div>
          <Button size="sm" className="text-[11px] h-8 bg-gray-800 hover:bg-gray-900 text-white w-full" disabled={workflow.receiptIssued || isLocked} onClick={()=>onUpdate({ ...workflow, receiptIssued: true })}>
            {workflow.receiptIssued ? <span className="inline-flex items-center gap-1.5"><CheckIcon className="w-3 h-3"/> Receipt Issued</span> : 'Issue Receipt'}
          </Button>
        </div>
      )}

      {!workflow.receiptEmailedToUs && (
        <div className={`border rounded p-2.5 ${workflow.sentToFinance ? 'bg-gray-50 border-gray-200' : 'bg-muted/10 border-muted'}`}>
          <div className="text-[11px] text-muted-foreground mb-1.5">Donor hasn&apos;t sent the email. Send the case to Finance for reconciliation.</div>
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground">Finance status:</span>
              <Badge variant="secondary" className={`text-[11px] border-0 ${workflow.financeReverted?'bg-gray-100 text-gray-700':workflow.sentToFinance?'bg-blue-100 text-blue-700':'bg-gray-100 text-gray-500'}`}>
                {workflow.financeReverted ? 'Reverted' : workflow.sentToFinance ? 'Sent — awaiting revert' : 'Not sent'}
              </Badge>
            </div>
            {!workflow.sentToFinance && !workflow.receiptIssued && (
              <Button size="sm" className="text-[11px] h-8 bg-blue-600 hover:bg-blue-700 text-white w-full" disabled={isLocked} onClick={()=>onUpdate({ ...workflow, sentToFinance: true })}>
                Send to Finance for reconciliation
              </Button>
            )}
            {workflow.sentToFinance && !workflow.financeReverted && (
              <Button size="sm" variant="outline" className="text-[11px] h-8 border-gray-300 text-gray-700 hover:bg-gray-50 w-full" disabled={isLocked} onClick={()=>onUpdate({ ...workflow, financeReverted: true })}>
                Mark Finance reverted
              </Button>
            )}
            {workflow.financeReverted && (
              <Button size="sm" className="text-[11px] h-8 bg-gray-800 hover:bg-gray-900 text-white w-full" disabled={workflow.receiptIssued || isLocked} onClick={()=>onUpdate({ ...workflow, receiptIssued: true })}>
                {workflow.receiptIssued ? <span className="inline-flex items-center gap-1.5"><CheckIcon className="w-3 h-3"/> Receipt Issued</span> : 'Issue Receipt'}
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="text-[11px] text-muted-foreground italic leading-relaxed border-t pt-2">Note: Receipt can be issued without waiting for the donor if all information is complete. Toggle &quot;Yes&quot; above to bypass the Finance round-trip.</div>
    </div>
  );
}

/* ============================================================ */
/* TRANSACTION DETAILS TAG — clean header status summary        */
/* ============================================================ */
function TransactionDetailsTag({ txn, followUp, reconciliation, taxWorkflow }: { txn: Transaction; followUp: FollowUpState; reconciliation: ReconciliationState; taxWorkflow: TaxReceiptWorkflow }) {
  const isFP = txn.gatewayStatus === 'Fail' || txn.gatewayStatus === 'Pending' || txn.financeStatus === 'Failed' || txn.financeStatus === 'Pending Finance';
  const isConfirmed = txn.gatewayStatus === 'Pass' && txn.financeStatus === 'Confirmed';
  const step3Approved = reconciliation.steps.find(s => s.id === 3)?.status === 'Approved';
  const step4Resolved = reconciliation.steps.find(s => s.id === 4)?.status === 'Transaction resolved';
  const taxIssued = taxWorkflow.receiptIssued;

  const latestActivity = followUp.activity[followUp.activity.length - 1];
  const step4Notes = reconciliation.steps.find(s => s.id === 4)?.notes;
  const latestNote = latestActivity?.action || step4Notes || 'No status updates yet.';

  let badge: { text: string; cls: string };
  if (txn.lockedRecord) badge = { text: 'Locked', cls: 'bg-gray-100 text-gray-700 border-0' };
  else if (step4Resolved) badge = { text: 'Resolved', cls: 'bg-gray-100 text-gray-700 border-0' };
  else if (taxIssued) badge = { text: 'Receipt Issued', cls: 'bg-blue-100 text-blue-700 border-0' };
  else if (step3Approved) badge = { text: 'Approved — Refund Ready', cls: 'bg-blue-100 text-blue-700 border-0' };
  else if (isConfirmed) badge = { text: 'Confirmed', cls: 'bg-gray-100 text-gray-700 border-0' };
  else if (isFP) badge = { text: 'Needs action', cls: 'bg-red-100 text-red-700 border-0' };
  else badge = { text: 'Pending', cls: 'bg-gray-100 text-gray-500 border-0' };

  return (
    <div className="border rounded-lg p-3 bg-muted/10">
      <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
        <Badge variant="outline" className="text-[11px] border-blue-300 text-blue-700">{txn.category}</Badge>
        <Badge variant="secondary" className={`text-[11px] font-medium ${badge.cls}`}>{badge.text}</Badge>
        {txn.txnType === 'ZKT' && <Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-700 border-0">Zakat</Badge>}
      </div>
      <div className="text-[11px] text-muted-foreground flex items-start gap-1.5">
        <span className="font-medium text-foreground flex-shrink-0">Latest:</span>
        <span className="flex-1 break-words">{latestNote}</span>
      </div>
    </div>
  );
}

/* ============================================================ */
/* COMMUNICATION SECTION — between workflow + activity log.     */
/* Holds the executive email screenshot prompt, finance process */
/* page link, and e-invoice tax receipt status. All actions     */
/* here are logged into the activity log.                       */
/* ============================================================ */
function CommunicationSection({ txn, reconciliation, isLocked, onLogActivity }: { txn: Transaction; reconciliation: ReconciliationState; isLocked: boolean; onLogActivity: (text: string) => void }) {
  const step2 = reconciliation.steps.find(s => s.id === 2);
  const step3 = reconciliation.steps.find(s => s.id === 3);
  const step4 = reconciliation.steps.find(s => s.id === 4);
  const sentToFinance = !!(step2?.sentToFinance);
  const screenshot = step2?.screenshotAttached ?? '';
  const financeRevertOutcome = step3?.financeRevertOutcome ?? 'pending';
  const eInvoiceStatus = step4?.eInvoiceStatus ?? 'Pending';

  function attachEmailScreenshot() {
    if (isLocked) return;
    const filename = prompt('Attach email screenshot from executive (mock upload):', 'executive-email.png');
    if (!filename) return;
    onLogActivity(`Email screenshot attached from executive — ${filename}`);
  }

  return (
    <div className="border rounded-lg p-3 space-y-2 bg-muted/10">
      <div className="text-[12px] font-semibold flex items-center gap-2">Communication</div>
      <div className="text-[11px] text-muted-foreground leading-relaxed">All back-and-forth communication (executive screenshots, finance process page, e-invoice status) is logged in the activity log.</div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
        {/* Email screenshot from executive */}
        <div className="border rounded p-2 bg-white">
          <div className="text-[11px] font-medium text-muted-foreground uppercase mb-1">Executive email</div>
          {screenshot ? (
            <div className="flex items-center gap-1.5 text-gray-700"><CheckIcon className="w-3 h-3"/> {screenshot}</div>
          ) : (
            <button onClick={attachEmailScreenshot} disabled={isLocked} className="w-full border-2 border-dashed border-gray-300 rounded p-2 text-[11px] text-muted-foreground hover:bg-muted/20 disabled:opacity-50 disabled:cursor-not-allowed">+ Attach screenshot</button>
          )}
        </div>
        {/* Finance process page link */}
        <div className="border rounded p-2 bg-white">
          <div className="text-[11px] font-medium text-muted-foreground uppercase mb-1">Finance process page</div>
          <Button size="sm" variant="outline" className="text-[11px] h-7 w-full" disabled={isLocked || !sentToFinance} onClick={()=>alert('Wireframe: opens finance process page.')} title={sentToFinance?'Open the finance process page':'Send to Finance first to unlock'}>Open Process Page</Button>
          {!sentToFinance && <div className="text-[11px] text-muted-foreground text-center mt-1">Send to Finance first</div>}
        </div>
        {/* E-invoice tax receipt status */}
        <div className="border rounded p-2 bg-white">
          <div className="text-[11px] font-medium text-muted-foreground uppercase mb-1">E-invoice tax receipt</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="secondary" className={`text-[11px] border-0 ${eInvoiceStatus==='Issued'?'bg-gray-100 text-gray-700':'bg-amber-100 text-amber-700'}`}>{eInvoiceStatus}</Badge>
            {financeRevertOutcome !== 'pending' && (
              <span className="text-[11px] text-muted-foreground">Finance: {financeRevertOutcome === 'money_in' ? 'Money in' : 'Refundable'}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* TRANSACTION DETAILS DRAWER                                    */
/* Order: header → status tag → payment facts → THE ACTIONABLE   */
/* WORKFLOW (reconciliation or tax) → Communication (email      */
/* screenshot / finance process page / e-invoice status) →       */
/* follow-up controls → collapsed "Details" (decryption,        */
/* activity log, internal note)                                  */
/* ============================================================ */
function TransactionDetailsDrawer({ txn, followUp, reconciliation, taxWorkflow, onUpdate, onUpdateReconciliation, onUpdateTaxWorkflow, onReassign, onClose, decryptionEnabled, onProcessRefund, onIssueReceipt, defaultFocus }: {
  txn: Transaction; followUp: FollowUpState;
  reconciliation: ReconciliationState; taxWorkflow: TaxReceiptWorkflow;
  onUpdate: (u: Partial<FollowUpState>) => void;
  onUpdateReconciliation: (newState: ReconciliationState) => void;
  onUpdateTaxWorkflow: (w: TaxReceiptWorkflow) => void;
  onReassign: () => void; onClose: () => void;
  decryptionEnabled: boolean; onProcessRefund: () => void; onIssueReceipt: () => void;
  defaultFocus?: 'reconcile' | 'tax' | null;
}) {
  const [statusOpen, setStatusOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const statusFlow: FollowUpStatus[] = ['UNASSIGNED','ASSIGNED','IN_PROGRESS','WAITING','RESOLVED','CLOSED'];
  const isFP = txn.gatewayStatus === 'Fail' || txn.gatewayStatus === 'Pending' || txn.financeStatus === 'Failed' || txn.financeStatus === 'Pending Finance';
  const canReveal = decryptionEnabled;
  const effectiveRevealed = canReveal ? revealed : false;
  const displayedDonor = effectiveRevealed ? txn.donor : maskName(txn.donor);
  const step3Approved = reconciliation.steps.find(s => s.id === 3)?.status === 'Approved';
  const step4Resolved = reconciliation.steps.find(s => s.id === 4)?.status === 'Transaction resolved';
  const taxReceiptPending = txn.taxExemptionRequested === true && !taxWorkflow.receiptIssued;
  const isLocked = !!txn.lockedRecord;

  /* Which actionable workflow governs this transaction right now.
     A transaction can have both reconciliation and tax open; the
     one with an unresolved finance loop takes priority since
     it's usually the one blocking payment, matching defaultFocus
     when the row's "Reconcile" / "Issue Receipt" action was clicked. */
  const primaryIsTax = defaultFocus === 'tax' || (!isFP && taxReceiptPending);

  const reconcileRef = useRef<HTMLDivElement>(null);
  const taxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (defaultFocus === 'reconcile') setTimeout(()=>reconcileRef.current?.scrollIntoView({behavior:'smooth',block:'start'}), 100);
    if (defaultFocus === 'tax') setTimeout(()=>taxRef.current?.scrollIntoView({behavior:'smooth',block:'start'}), 100);
  }, [defaultFocus]);

  function logActivityToFollowUp(text: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    onUpdate({ activity: [...followUp.activity, { id: 'act-'+Date.now()+'-'+Math.random().toString(36).slice(2,6), timestamp: ts, actor: 'admin', action: text }] });
  }

  const showReconciliation = isFP || step3Approved;
  const showTax = txn.taxExemptionRequested || taxReceiptPending || taxWorkflow.receiptIssued;

  const workflowBlocks = (
    <>
      {showReconciliation && (
        <div ref={reconcileRef} className={`border-2 rounded-lg p-3 ${primaryIsTax ? 'border-muted' : 'border-amber-300 bg-amber-50/20'}`}>
          <ReconciliationWorkflow state={reconciliation} txn={txn} onUpdate={onUpdateReconciliation} isLocked={isLocked} onLogActivity={logActivityToFollowUp}/>
        </div>
      )}
      {showTax && (
        <div ref={taxRef} className={`border-2 rounded-lg p-3 ${primaryIsTax ? 'border-amber-300 bg-amber-50/20' : 'border-muted'}`}>
          <TaxReceiptWorkflow txn={txn} workflow={taxWorkflow} onUpdate={onUpdateTaxWorkflow} isLocked={isLocked}/>
        </div>
      )}
    </>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-stretch md:items-center justify-center bg-black/40 backdrop-blur-sm md:p-4" onClick={onClose}>
      <div className="bg-white rounded-none md:rounded-xl shadow-2xl w-full max-w-full md:max-w-2xl md:max-h-[85vh] max-h-full overflow-y-auto" onClick={e=>e.stopPropagation()}>
        {/* Header */}
        <div className="p-4 border-b sticky top-0 bg-white z-10 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold flex items-center gap-2 flex-wrap">Transaction Details {isFP && <span className="text-red-600 text-[11px] inline-flex items-center gap-1"><DotIcon className="w-1.5 h-1.5"/> Action required</span>}{step3Approved && <Badge variant="secondary" className="text-[11px] bg-blue-100 text-blue-700 border-0">Refund approved</Badge>}{isLocked && <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0 inline-flex items-center gap-1"><LockIcon className="w-3 h-3"/> Locked</Badge>}</h3>
            <p className="text-[11px] text-muted-foreground font-mono mt-0.5 truncate">{txn.id}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 flex-shrink-0"><CloseIcon className="w-5 h-5"/></button>
        </div>

        <div className="p-4 space-y-3">
          <TransactionDetailsTag txn={txn} followUp={followUp} reconciliation={reconciliation} taxWorkflow={taxWorkflow}/>

          {/* Payment facts — compact reference, not the focus */}
          <div className="border rounded-lg p-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-1.5 text-[11px]">
              <div><span className="text-muted-foreground">Amount:</span> <strong>RM {txn.amount.toLocaleString()}</strong></div>
              <div><span className="text-muted-foreground">Method:</span> {txn.method}</div>
              <div><span className="text-muted-foreground">Date:</span> {txn.date} {txn.time}HRS</div>
              <div><span className="text-muted-foreground">Donor:</span> <span className="inline-flex items-center gap-1">{displayedDonor}{decryptionEnabled ? <EyeIcon visible={effectiveRevealed} onClick={(e)=>{e.stopPropagation(); setRevealed(!revealed);}}/> : <EyeIcon visible={false} disabled onClick={()=>{}}/>}</span></div>
              <div><span className="text-muted-foreground">Gateway:</span> <Badge variant="secondary" className={`text-[11px] ${txn.gatewayStatus==='Pass'?'bg-gray-100 text-gray-700':txn.gatewayStatus==='Pending'?'bg-amber-100 text-amber-700':'bg-red-100 text-red-700'} border-0`}>{txn.gatewayStatus}</Badge></div>
              <div><span className="text-muted-foreground">Finance:</span> <Badge variant="secondary" className={`text-[11px] ${txn.financeStatus==='Confirmed'?'bg-gray-100 text-gray-700':txn.financeStatus==='Pending Finance'?'bg-amber-100 text-amber-700':txn.financeStatus==='Failed'?'bg-red-100 text-red-700':'bg-gray-100 text-gray-500'} border-0`}>{txn.financeStatus}</Badge></div>
              <div><span className="text-muted-foreground">Server:</span> <Badge variant="outline" className={`text-[11px] ${txn.serverStatus==='Online'?'border-gray-300 text-gray-700':'border-amber-300 text-amber-700'}`}>{txn.serverStatus}</Badge></div>
              <div><span className="text-muted-foreground">Category:</span> {txn.category}</div>
              {txn.failReason && <div className="col-span-2 md:col-span-4"><span className="text-muted-foreground">Fail reason:</span> <span className="text-red-700">{txn.failReason}</span></div>}
            </div>
          </div>

          {/* THE ACTIONABLE WORKFLOW — what you opened the drawer to do */}
          {workflowBlocks}

          {/* COMMUNICATION — email screenshot / finance process page / e-invoice status */}
          <CommunicationSection txn={txn} reconciliation={reconciliation} isLocked={isLocked} onLogActivity={logActivityToFollowUp}/>

          {/* FOLLOW-UP controls */}
          <div className="border rounded-lg p-3 space-y-2">
            <div className="text-[12px] font-semibold flex items-center gap-2">Follow-up {isFP && <span className="text-red-600 text-[11px] inline-flex items-center gap-1"><DotIcon className="w-1.5 h-1.5"/> Action required</span>}</div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div><span className="text-muted-foreground">Owner:</span> {followUp.owner || '—'}</div>
              <div><span className="text-muted-foreground">Status:</span> {statusBadge(followUp.status)}</div>
              <div><span className="text-muted-foreground">Priority:</span> {priorityDot(followUp.priority)}</div>
              <div><span className="text-muted-foreground">Due:</span> {followUp.dueDate || '—'}</div>
              <div className="col-span-2"><span className="text-muted-foreground">Reason:</span> {followUp.reason ? FOLLOWUP_REASON_LABELS[followUp.reason] : '—'}</div>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t">
              <div className="relative">
                <Button variant="outline" size="sm" className="text-[11px] h-8 inline-flex items-center gap-1" onClick={()=>setStatusOpen(o=>!o)}>Update Status <ChevronDownIcon className="w-3 h-3"/></Button>
                {statusOpen && (
                  <div className="absolute left-0 top-full mt-1 z-50 w-48 border rounded-md bg-white shadow-lg p-1">
                    {statusFlow.map(s => <button key={s} onClick={()=>{onUpdate({status:s, activity:[...followUp.activity,{id:'act-'+Date.now(),timestamp:new Date().toLocaleString('en-MY',{hour12:false}),actor:followUp.owner||'admin',action:`Status changed to ${STATUS_LABELS[s]}`}]}); setStatusOpen(false);}} className="w-full text-left px-2 py-1.5 rounded text-[11px] hover:bg-muted/50">{STATUS_LABELS[s]}</button>)}
                    <button onClick={()=>{onUpdate({status:'OVERDUE' as FollowUpStatus, activity:[...followUp.activity,{id:'act-'+Date.now(),timestamp:new Date().toLocaleString('en-MY',{hour12:false}),actor:'admin',action:'Flagged as Overdue'}]}); setStatusOpen(false);}} className="w-full text-left px-2 py-1.5 rounded text-[11px] hover:bg-muted/50 text-red-700">Overdue</button>
                  </div>
                )}
              </div>
              <Button variant="outline" size="sm" className="text-[11px] h-8 ml-auto" onClick={onReassign}>Reassign</Button>
            </div>
          </div>

          {/* DETAILS — collapsed reference material: decryption status + activity log */}
          <div className="border rounded-lg">
            <button className="w-full flex items-center justify-between p-3 text-left" onClick={()=>setDetailsOpen(o=>!o)}>
              <span className="text-[12px] font-semibold flex items-center gap-2">
                Details
                <span className="text-[11px] font-normal text-muted-foreground">Decryption status · {followUp.activity.length} activity {followUp.activity.length === 1 ? 'entry' : 'entries'}</span>
              </span>
              <ChevronDownIcon className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${detailsOpen ? 'rotate-180' : ''}`}/>
            </button>
            {detailsOpen && (
              <div className="px-3 pb-3 space-y-3 border-t pt-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold flex items-center gap-2">
                    Decryption Status
                    {decryptionEnabled
                      ? <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0 inline-flex items-center gap-1"><UnlockIcon className="w-3 h-3"/> Released by admin</Badge>
                      : <Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-700 border-0 inline-flex items-center gap-1"><LockIcon className="w-3 h-3"/> Encrypted</Badge>}
                  </div>
                  <div className="text-[11px] text-muted-foreground leading-relaxed">
                    {decryptionEnabled
                      ? <>Decryption released by admin. Use the eye icon next to the donor name above to reveal real values.</>
                      : <>Donor PII is encrypted. Admin has not released decryption for this transaction — executives cannot view real donor details. Request release from admin if needed.</>}
                  </div>
                </div>

                <div className="space-y-2 border-t pt-3">
                  <div className="text-[11px] font-semibold flex items-center justify-between gap-2">
                    <span>Activity</span>
                    <span className="text-[11px] text-muted-foreground font-normal hidden md:inline">Click the pencil icon to amend any note.</span>
                  </div>
                  {followUp.activity.length === 0 ? <div className="text-[11px] text-muted-foreground">No activity yet.</div> : (
                    <div className="space-y-1">
                      {followUp.activity.slice().reverse().map(a => (
                        <ActivityRow key={a.id} entry={a} staffName={followUp.owner || 'admin'} onSaveEdit={(entryId, newText) => {
                          const ts = new Date().toLocaleString('en-MY',{hour12:false});
                          const editor = followUp.owner || 'admin';
                          const updatedActivity = followUp.activity.map(x => x.id === entryId ? { ...x, action: newText, edited: true } : x);
                          updatedActivity.push({ id: 'act-'+Date.now()+'-'+Math.random().toString(36).slice(2,6), timestamp: ts, actor: editor, action: `Note edited by ${editor}` });
                          onUpdate({ activity: updatedActivity });
                        }} />
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2 pt-1 flex-wrap">
                    <Button variant="outline" size="sm" className="text-[11px] h-8" onClick={()=>onUpdate({activity:[...followUp.activity,{id:'act-'+Date.now(),timestamp:new Date().toLocaleString('en-MY',{hour12:false}),actor:followUp.owner||'admin',action:'Note added'}]})}>Add Note</Button>
                    <Button variant="outline" size="sm" className="text-[11px] h-8" onClick={()=>onUpdate({activity:[...followUp.activity,{id:'act-'+Date.now(),timestamp:new Date().toLocaleString('en-MY',{hour12:false}),actor:followUp.owner||'admin',action:'Email sent to Finance'}]})}>Send Email</Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Internal note */}
          <div className="border rounded-lg p-3 space-y-2">
            <div className="text-[12px] font-semibold">Internal Note</div>
            <Textarea value={followUp.internalNote} onChange={e=>onUpdate({internalNote:e.target.value})} className="text-[11px] min-h-[60px]" placeholder="Add internal notes (visible to executives only)..."/>
          </div>
        </div>
        <div className="p-4 border-t sticky bottom-0 bg-white flex gap-2 items-stretch flex-wrap">
          <Button variant="outline" className="text-[12px] flex-1 min-w-[100px]" onClick={onClose}>Close</Button>
          {isFP && (
            <div className="flex-1 min-w-[100px] flex flex-col gap-0.5">
              <Button className="text-[12px] bg-gray-800 hover:bg-gray-900 text-white" onClick={()=>{onUpdate({status:'RESOLVED'});onClose();}} title="Closes the follow-up case only — does not change payment/finance status.">Close Follow-up</Button>
              <div className="text-[11px] text-muted-foreground text-center leading-tight">Closes follow-up only — payment/finance unchanged.</div>
            </div>
          )}
          {step3Approved && !step4Resolved && !isLocked && (
            <Button className="text-[12px] flex-1 min-w-[100px] bg-amber-600 hover:bg-amber-700 text-white" onClick={onProcessRefund} title="Reconciliation Step 3 (Approved) reached — submit refund request to Finance.">
              Refund
            </Button>
          )}
          {taxReceiptPending && !isLocked && (
            <Button className="text-[12px] flex-1 min-w-[100px] bg-blue-600 hover:bg-blue-700 text-white" onClick={onIssueReceipt} title="Issue the official tax exemption receipt to the donor.">
              Issue Receipt
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* REASSIGN MODAL                                                */
/* ============================================================ */
function ReassignModal({ onReassign, onClose }: { onReassign: (newOwner: string, note: string) => void; onClose: () => void }) {
  const [newOwner, setNewOwner] = useState('');
  const [note, setNote] = useState('');
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm" onClick={e=>e.stopPropagation()}>
        <div className="p-4 border-b flex items-center justify-between"><h3 className="text-base font-bold">Reassign Follow-up</h3><button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1"><CloseIcon className="w-5 h-5"/></button></div>
        <div className="p-4 space-y-3">
          <p className="text-[11px] text-muted-foreground">Delegate this follow-up to another executive.</p>
          <div>
            <label className="text-[11px] font-medium">New owner</label>
            <select value={newOwner} onChange={e=>setNewOwner(e.target.value)} className="w-full h-9 text-[12px] border rounded-md px-2 mt-1 bg-white">
              <option value="">Select executive...</option>
              {STAFF_MEMBERS.map(s => <option key={s.id} value={s.name}>{s.name} — {s.role}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium">Note for new owner</label>
            <Textarea value={note} onChange={e=>setNote(e.target.value)} className="text-[12px] mt-1 min-h-[50px]" placeholder="Brief context for the new owner..."/>
          </div>
        </div>
        <div className="p-4 border-t flex gap-2">
          <Button variant="outline" className="text-[11px] flex-1" onClick={onClose}>Cancel</Button>
          <Button className="text-[11px] flex-1 bg-blue-600 hover:bg-blue-700 text-white" disabled={!newOwner} onClick={()=>{onReassign(newOwner,note);onClose();}}>Reassign</Button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* MAIN COMPONENT                                                */
/* ============================================================ */
export function WFStaffDashboard() {
  const [activeTab, setActiveTab] = useState<'my' | 'team' | 'unassigned' | 'overdue' | 'completed'>('my');
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null);
  const [selectedFocus, setSelectedFocus] = useState<'reconcile' | 'tax' | null>(null);
  const [reassignTxnId, setReassignTxnId] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<Record<string, FollowUpState>>(SAMPLE_FOLLOWUPS);
  const [reconciliationStates, setReconciliationStates] = useState<Record<string, ReconciliationState>>(SAMPLE_RECONCILIATION);
  const [taxWorkflows, setTaxWorkflows] = useState<Record<string, TaxReceiptWorkflow>>(SAMPLE_TAX_WORKFLOWS);
  const [refundTxnId, setRefundTxnId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 50;
  const [decryptionReleased] = useState<Record<string, boolean>>({
    '20260112-0930HRS-TXN-ALM-00001': true,
    '20260125-1415HRS-TXN-IDV-00002': true,
  });

  const currentUser = 'Sara Ahmad';

  function updateFollowUp(txnId: string, updates: Partial<FollowUpState>) {
    setFollowUps(prev => ({...prev, [txnId]: {...(prev[txnId] ?? {status:'UNASSIGNED',priority:'normal',owner:'',reason:'payment_failure',dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]}), ...updates}}));
  }
  function updateReconciliation(txnId: string, newState: ReconciliationState) {
    setReconciliationStates(prev => ({...prev, [txnId]: newState}));
  }
  function updateTaxWorkflow(txnId: string, w: TaxReceiptWorkflow) {
    setTaxWorkflows(prev => ({...prev, [txnId]: w}));
  }
  function reassignFollowUp(txnId: string, newOwner: string, note: string) {
    setFollowUps(prev => {
      const existing = prev[txnId] ?? {status:'ASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]};
      const ts = new Date().toLocaleString('en-MY',{hour12:false});
      return {...prev, [txnId]: {...existing, owner: newOwner, status:'ASSIGNED', activity:[...existing.activity, {id:'act-'+Date.now(), timestamp:ts, actor:newOwner, action:`Reassigned to ${newOwner}${note?` — ${note}`:''}`}]}};
    });
  }

  function processRefund(txnId: string) {
    const rec = reconciliationStates[txnId];
    if (!rec) { alert('Open the reconciliation workflow for this transaction first.'); return; }
    const step3 = rec.steps.find(s => s.id === 3);
    if (!step3 || step3.status !== 'Approved') { alert('Refund can only be processed after Step 3 (Approved) reaches Approved status.'); return; }
    if (!confirm('Process refund for this transaction? Finance and executives will be notified.')) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setReconciliationStates(prev => ({
      ...prev,
      [txnId]: {
        ...rec,
        steps: rec.steps.map(s => {
          if (s.id === 3) return { ...s, completed: true };
          if (s.id === 4) return { ...s, completed: true, status: 'Transaction resolved' };
          return s;
        }),
      },
    }));
    setFollowUps(prev => {
      const existing = prev[txnId] ?? {status:'UNASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]};
      return {...prev, [txnId]: {...existing, status: 'RESOLVED' as FollowUpStatus, activity: [...existing.activity, {id:'act-'+Date.now(), timestamp:ts, actor:currentUser, action:'Refund processed — Finance and executives notified, transaction resolved'}]}};
    });
    alert('Wireframe: Refund processed. Finance + executives notified. Transaction marked as resolved.');
    setRefundTxnId(null);
  }

  function issueReceipt(txnId: string) {
    const tw = taxWorkflows[txnId] ?? { receiptEmailedToUs: false, sentToFinance: false, financeReverted: false, receiptIssued: false };
    setTaxWorkflows(prev => ({...prev, [txnId]: { ...tw, receiptIssued: true }}));
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setFollowUps(prev => {
      const existing = prev[txnId] ?? {status:'UNASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]};
      return {...prev, [txnId]: {...existing, activity: [...existing.activity, {id:'act-'+Date.now(), timestamp:ts, actor:currentUser, action:'Tax receipt issued to donor'}]}};
    });
    alert('Wireframe: Tax receipt issued to donor. Transaction marked as resolved.');
    setSelectedTxnId(null);
  }

  function openCase(txnId: string, focus?: 'reconcile' | 'tax') {
    setSelectedTxnId(txnId);
    setSelectedFocus(focus ?? null);
  }

  function getFilteredTxns() {
    return SAMPLE_TXNS.filter(t => {
      const fu = followUps[t.id];
      if (!fu) return activeTab === 'unassigned';
      switch (activeTab) {
        case 'my':       return fu.owner === currentUser && (fu.status === 'ASSIGNED' || fu.status === 'IN_PROGRESS' || fu.status === 'WAITING');
        case 'team':     return fu.owner && fu.owner !== currentUser && (fu.status === 'ASSIGNED' || fu.status === 'IN_PROGRESS' || fu.status === 'WAITING');
        case 'unassigned': return fu.status === 'UNASSIGNED' || !fu.owner;
        case 'overdue':  return fu.status === 'OVERDUE' || (fu.dueDate && fu.dueDate < TODAY && fu.status !== 'RESOLVED' && fu.status !== 'CLOSED');
        case 'completed': return fu.status === 'RESOLVED' || fu.status === 'CLOSED';
      }
    });
  }
  const filteredTxns = getFilteredTxns();

  const totalPages = Math.ceil(filteredTxns.length / PAGE_SIZE);
  const visibleTxns = filteredTxns.slice((currentPage-1)*PAGE_SIZE, currentPage*PAGE_SIZE);

  const allTxns = SAMPLE_TXNS;
  const liveCount = 2;
  const toReconcile = allTxns.filter(t => t.financeStatus === 'Pending Finance').length;
  const toAssign = Object.values(followUps).filter(f => f.status === 'UNASSIGNED').length;
  const overdueCount = Object.values(followUps).filter(f => f.status === 'OVERDUE' || (f.dueDate && f.dueDate < TODAY && f.status !== 'RESOLVED' && f.status !== 'CLOSED')).length;
  const completedCount = Object.values(followUps).filter(f => f.status === 'RESOLVED' || f.status === 'CLOSED').length;
  const taxReceiptsPending = Object.values(taxWorkflows).filter(w => !w.receiptIssued).length + allTxns.filter(t => t.taxExemptionRequested && !taxWorkflows[t.id]?.receiptIssued).length;

  const myFollowups = SAMPLE_TXNS.filter(t => { const fu = followUps[t.id]; return fu && fu.owner === currentUser && (fu.status === 'ASSIGNED' || fu.status === 'IN_PROGRESS' || fu.status === 'WAITING'); });
  const myUnassigned = myFollowups.filter(t => { const fu = followUps[t.id]; return fu.status === 'UNASSIGNED'; });
  const myDueToday = myFollowups.filter(t => { const fu = followUps[t.id]; return fu.dueDate === TODAY; });
  const myOverdue = myFollowups.filter(t => { const fu = followUps[t.id]; return fu.status === 'OVERDUE' || (fu.dueDate && fu.dueDate < TODAY && fu.status !== 'RESOLVED' && fu.status !== 'CLOSED'); });
  const myCompleted = SAMPLE_TXNS.filter(t => { const fu = followUps[t.id]; return fu && fu.owner === currentUser && (fu.status === 'RESOLVED' || fu.status === 'CLOSED'); });

  const selectedTxn = selectedTxnId ? SAMPLE_TXNS.find(t => t.id === selectedTxnId) : null;
  const selectedFollowUp = selectedTxnId ? (followUps[selectedTxnId] ?? {status:'UNASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]}) : null;
  const selectedReconciliation = selectedTxnId ? (reconciliationStates[selectedTxnId] ?? { steps: DEFAULT_RECONCILIATION_STEPS.map(s => ({...s})) }) : null;
  const selectedTaxWorkflow = selectedTxnId ? (taxWorkflows[selectedTxnId] ?? { receiptEmailedToUs: false, sentToFinance: false, financeReverted: false, receiptIssued: false }) : null;
  const refundTxn = refundTxnId ? SAMPLE_TXNS.find(t => t.id === refundTxnId) : null;

  const tabs = [
    { id: 'my',        label: 'My Follow-ups', count: myFollowups.length },
    { id: 'team',      label: 'Team Queue',    count: SAMPLE_TXNS.filter(t=>{const fu=followUps[t.id];return fu&&fu.owner&&fu.owner!==currentUser&&(fu.status==='ASSIGNED'||fu.status==='IN_PROGRESS'||fu.status==='WAITING');}).length },
    { id: 'unassigned',label: 'Unassigned',    count: toAssign },
    { id: 'overdue',   label: 'Overdue',       count: overdueCount },
    { id: 'completed', label: 'Completed',     count: completedCount },
  ] as const;

  /* GREETING STAT STRIP — replaces the five-color run-on sentence
     with the same tile idiom used for "My Follow-ups" below, so the
     page speaks one visual language for "things that need you." */
  const statTiles: { label: string; count: number; tab: typeof activeTab; tone: 'neutral' | 'amber' | 'red' | 'blue' }[] = [
    { label: 'To reconcile', count: toReconcile, tab: 'unassigned', tone: 'amber' },
    { label: 'To assign',    count: toAssign,    tab: 'unassigned', tone: 'blue' },
    { label: 'Overdue',      count: overdueCount, tab: 'overdue',   tone: 'red' },
    { label: 'Tax receipts pending', count: taxReceiptsPending, tab: 'my', tone: 'amber' },
    { label: 'Completed',    count: completedCount, tab: 'completed', tone: 'neutral' },
  ];
  const toneCls: Record<string, string> = {
    neutral: 'text-gray-700', amber: 'text-amber-600', red: 'text-red-600', blue: 'text-blue-600',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2 flex-wrap">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground">Executive Dashboard</h2>
        <Badge variant="secondary" className="text-xs hidden md:inline">Executive Dashboard · Case Management · Reconciliation</Badge>
      </div>

      {/* GREETING — name + live count in one line, stat tiles below */}
      <Card className="border-dashed">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h3 className="text-[15px] font-bold text-foreground">Good morning, {currentUser} <span className="text-[11px] font-mono font-normal text-muted-foreground">(admin-001)</span></h3>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Badge variant="outline" className="text-[11px] bg-white"><span className="w-1.5 h-1.5 rounded-full bg-gray-400 inline-block mr-1"/>Online</Badge>
              <Badge variant="outline" className="text-[11px] bg-white">{TODAY}</Badge>
            </div>
          </div>
          <p className="text-[12px] text-muted-foreground">
            <button onClick={()=>setActiveTab('my')} className="font-semibold text-foreground underline decoration-muted-foreground/40 hover:decoration-foreground">{liveCount} live transaction{liveCount===1?'':'s'}</button> right now.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {statTiles.map(tile => (
              <button key={tile.label} onClick={()=>setActiveTab(tile.tab)} className={`text-left border rounded-lg p-2.5 transition-colors hover:bg-muted/30 ${tile.count === 0 ? 'opacity-50' : ''}`}>
                <div className={`text-xl font-bold ${tile.count > 0 ? toneCls[tile.tone] : 'text-muted-foreground'}`}>{tile.count}</div>
                <div className="text-[11px] text-muted-foreground leading-tight">{tile.label}</div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* TABS */}
      <div className="flex items-center border-b overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={()=>{setActiveTab(t.id);setCurrentPage(1);}}
            className={`px-4 py-2 text-[12px] font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab===t.id?'border-gray-800 text-gray-900':'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            {t.label}
            <Badge variant="secondary" className={`ml-1.5 text-[11px] ${activeTab===t.id?'bg-gray-200 text-gray-800':'bg-muted'}`}>{t.count}</Badge>
          </button>
        ))}
        <Button variant="outline" size="sm" className="text-[11px] h-7 ml-auto mb-1 flex-shrink-0" onClick={()=>{setActiveTab('my');setCurrentPage(1);}} title="Reset to default view">
          <svg className="w-3.5 h-3.5 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
          Show all
        </Button>
      </div>

      {/* MY FOLLOW-UPS SUB-LISTS */}
      {activeTab === 'my' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className={`border-dashed cursor-pointer transition-all hover:shadow-md ${myUnassigned.length>0?'border-blue-300 bg-blue-50/30 hover:bg-blue-50/50':'opacity-60'}`} onClick={()=>setActiveTab('unassigned')}><CardContent className="p-3"><div className={`text-xl md:text-2xl font-bold ${myUnassigned.length>0?'text-blue-600':'text-muted-foreground'}`}>{myUnassigned.length}</div><div className="text-[11px] text-muted-foreground">Unassigned</div></CardContent></Card>
          <Card className={`border-dashed cursor-pointer transition-all hover:shadow-md ${myDueToday.length>0?'border-amber-300 bg-amber-50/30 hover:bg-amber-50/50':'opacity-60'}`} onClick={()=>setActiveTab('my')}><CardContent className="p-3"><div className={`text-xl md:text-2xl font-bold ${myDueToday.length>0?'text-amber-600':'text-muted-foreground'}`}>{myDueToday.length}</div><div className="text-[11px] text-muted-foreground">Due Today</div></CardContent></Card>
          <Card className={`border-dashed cursor-pointer transition-all hover:shadow-md ${myOverdue.length>0?'border-red-300 bg-red-50/30 hover:bg-red-50/50':'opacity-60'}`} onClick={()=>setActiveTab('overdue')}><CardContent className="p-3"><div className={`text-xl md:text-2xl font-bold ${myOverdue.length>0?'text-red-600':'text-muted-foreground'}`}>{myOverdue.length}</div><div className="text-[11px] text-muted-foreground">Overdue</div></CardContent></Card>
          <Card className={`border-dashed cursor-pointer transition-all hover:shadow-md ${myCompleted.length>0?'border-gray-300 bg-gray-50/50 hover:bg-gray-50':'opacity-60'}`} onClick={()=>setActiveTab('completed')}><CardContent className="p-3"><div className={`text-xl md:text-2xl font-bold ${myCompleted.length>0?'text-gray-700':'text-muted-foreground'}`}>{myCompleted.length}</div><div className="text-[11px] text-muted-foreground">Completed</div></CardContent></Card>
        </div>
      )}

      {/* TRANSACTION LIST TABLE — 7 columns, 11px floor. Gateway +
          Finance stack into one "Payment" cell instead of two columns;
          Owner + Tax status stack under the transaction cell. */}
      <Card className="border-dashed">
        <CardContent className="p-0">
          {visibleTxns.length === 0 ? (
            <div className="border rounded-lg p-6 text-center text-[12px] text-muted-foreground">No transactions in this view.</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] min-w-[780px]">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left p-2.5 font-semibold">Transaction</th>
                      <th className="text-right p-2.5 font-semibold">Amount (RM)</th>
                      <th className="text-left p-2.5 font-semibold">Payment</th>
                      <th className="text-left p-2.5 font-semibold">Status</th>
                      <th className="text-left p-2.5 font-semibold">Due</th>
                      <th className="text-center p-2.5 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleTxns.map(t => {
                      const fu = followUps[t.id];
                      const rec = reconciliationStates[t.id];
                      const isOverdue = fu?.status === 'OVERDUE' || (fu?.dueDate && fu.dueDate < TODAY && fu.status !== 'RESOLVED' && fu.status !== 'CLOSED');
                      const isFP = t.gatewayStatus === 'Fail' || t.gatewayStatus === 'Pending' || t.financeStatus === 'Failed' || t.financeStatus === 'Pending Finance';
                      const isConfirmed = t.gatewayStatus === 'Pass' && t.financeStatus === 'Confirmed';
                      const step3Approved = rec?.steps.find(s => s.id === 3)?.status === 'Approved';
                      const step4Resolved = rec?.steps.find(s => s.id === 4)?.status === 'Transaction resolved';
                      const taxPending = t.taxExemptionRequested === true && !(taxWorkflows[t.id]?.receiptIssued);
                      const isLocked = !!t.lockedRecord;
                      return (
                        <tr key={t.id} className={`border-b hover:bg-muted/20 ${isOverdue?'bg-red-50/30':''} ${fu?.status==='RESOLVED'||fu?.status==='CLOSED'||step4Resolved?'bg-gray-50/40':''}`}>
                          <td className="p-2.5">
                            <div className="flex items-center gap-1.5">
                              <span className="inline-flex items-center gap-1">{decryptionReleased[t.id] ? <span title="Decryption released" className="text-blue-600 inline-flex"><UnlockIcon className="w-3 h-3"/></span> : <span title="Decryption not released by admin" className="text-muted-foreground/50 inline-flex"><LockIcon className="w-3 h-3"/></span>}</span>
                              <span className="font-medium">{maskName(t.donor)}</span>
                              {t.isRecurring && <RecurringIcon/>}
                              {t.txnType === 'ZKT' && <Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-700 border-0">ZKT</Badge>}
                              <TaxIcon requested={fu?.taxExemptionRequested ?? t.taxExemptionRequested ?? false} issued={taxWorkflows[t.id]?.receiptIssued ?? false}/>
                            </div>
                            <div className="text-[11px] text-muted-foreground font-mono mt-0.5">{t.id}</div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">{fu?.owner ? <>Owner: {fu.owner}</> : <span className="italic">Unassigned</span>}</div>
                          </td>
                          <td className="p-2.5 text-right font-semibold align-top">{t.amount.toLocaleString()}</td>
                          <td className="p-2.5 align-top">
                            <div className="flex flex-col gap-1">
                              <Badge variant="secondary" className={`text-[11px] w-fit ${t.gatewayStatus==='Pass'?'bg-gray-100 text-gray-700':t.gatewayStatus==='Pending'?'bg-amber-100 text-amber-700':'bg-red-100 text-red-700'} border-0`} title="Gateway status">GW · {t.gatewayStatus}</Badge>
                              <Badge variant="secondary" className={`text-[11px] w-fit ${t.financeStatus==='Confirmed'?'bg-gray-100 text-gray-700':t.financeStatus==='Pending Finance'?'bg-amber-100 text-amber-700':t.financeStatus==='Failed'?'bg-red-100 text-red-700':'bg-gray-100 text-gray-500'} border-0`} title="Finance status">Fin · {t.financeStatus==='Pending Finance'?'Pending':t.financeStatus}</Badge>
                            </div>
                          </td>
                          <td className="p-2.5 align-top">
                            <div className="flex flex-col gap-1 items-start">
                              {fu ? statusBadge(fu.status) : <span className="text-muted-foreground text-[11px]">—</span>}
                              {fu && priorityDot(fu.priority)}
                            </div>
                          </td>
                          <td className="p-2.5 align-top text-[11px]">
                            {fu?.dueDate || <span className="text-muted-foreground">—</span>}
                            {isOverdue && <div><Badge variant="secondary" className="mt-1 text-[11px] bg-red-100 text-red-700 border-0">Overdue</Badge></div>}
                          </td>
                          <td className="p-2.5 text-center align-top">
                            <div className="flex items-center justify-center gap-1 flex-wrap">
                              {isLocked && (
                                <Button variant="ghost" size="sm" disabled className="text-[11px] h-7 px-2 text-muted-foreground cursor-not-allowed" title="Record is locked">
                                  <LockIcon className="w-3 h-3 mr-1 inline"/> Locked
                                </Button>
                              )}
                              {!isLocked && isConfirmed && !step3Approved && !taxPending && (
                                <Button variant="ghost" size="sm" className="text-[11px] h-7 px-2 text-gray-700 font-medium" onClick={()=>openCase(t.id, 'reconcile')} title="View this transaction (admin can move it to permanent Record Management).">
                                  View
                                </Button>
                              )}
                              {!isLocked && isFP && !step3Approved && (
                                <Button variant="ghost" size="sm" className={`text-[11px] h-7 px-2 ${fu?.status==='RESOLVED'||fu?.status==='CLOSED'?'text-gray-600':'text-red-600 font-semibold'}`} onClick={()=>openCase(t.id, 'reconcile')} title="Open the Case Management drawer at Step 1 of the reconciliation workflow.">
                                  {fu?.status==='RESOLVED'||fu?.status==='CLOSED'?'Resolved':'Reconcile'}
                                </Button>
                              )}
                              {!isLocked && step3Approved && !step4Resolved && (
                                <Button variant="ghost" size="sm" className="text-[11px] h-7 px-2 text-amber-700 font-semibold" onClick={()=>setRefundTxnId(t.id)} title="Reconciliation Step 3 (Approved) reached — process refund">
                                  Refund
                                </Button>
                              )}
                              {!isLocked && taxPending && !step3Approved && (
                                <Button variant="ghost" size="sm" className="text-[11px] h-7 px-2 text-blue-700 font-semibold" onClick={()=>openCase(t.id, 'tax')} title="Issue the official tax exemption receipt to the donor.">
                                  Issue Receipt
                                </Button>
                              )}
                              {!isLocked && !isFP && !isConfirmed && !step3Approved && (
                                <Button variant="ghost" size="sm" className="text-[11px] h-7 px-2" onClick={()=>openCase(t.id, 'reconcile')} title="Open the Case Management drawer.">
                                  Open
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div className="p-2 border-t flex items-center justify-end gap-1 flex-wrap">
                  <button onClick={()=>setCurrentPage(p=>Math.max(1,p-1))} disabled={currentPage===1} className={`px-2 py-1 text-[11px] border rounded ${currentPage===1?'opacity-40 cursor-not-allowed':'hover:bg-muted/50'}`}><span className="inline-flex items-center gap-0.5"><ChevronLeftIcon className="w-3 h-3"/> Prev</span></button>
                  {Array.from({length: totalPages}).slice(0, 10).map((_,i) => {
                    const page = i+1;
                    return <button key={page} onClick={()=>setCurrentPage(page)} className={`w-7 h-7 text-[11px] border rounded ${currentPage===page?'bg-gray-800 text-white border-gray-800':'hover:bg-muted/50'}`}>{page}</button>;
                  })}
                  <button onClick={()=>setCurrentPage(p=>Math.min(totalPages,p+1))} disabled={currentPage===totalPages} className={`px-2 py-1 text-[11px] border rounded ${currentPage===totalPages?'opacity-40 cursor-not-allowed':'hover:bg-muted/50'}`}><span className="inline-flex items-center gap-0.5">Next <ChevronRightIcon className="w-3 h-3"/></span></button>
                </div>
              )}
              <p className="text-[11px] text-muted-foreground text-center p-2 border-t">Showing {visibleTxns.length} of {filteredTxns.length} transactions in this view.</p>
            </>
          )}
        </CardContent>
      </Card>

      {/* STATE MACHINE REFERENCE */}
      <Card className="border-dashed">
        <CardHeader className="pb-2"><CardTitle className="text-sm">Follow-up State Machine</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
            {(['UNASSIGNED','ASSIGNED','IN_PROGRESS','WAITING','RESOLVED','CLOSED'] as FollowUpStatus[]).map((s,i,arr) => (
              <span key={s} className="flex items-center gap-1.5">
                <Badge variant="outline" className={`text-[11px] ${s==='RESOLVED'||s==='CLOSED'?'border-gray-300 text-gray-700':s==='WAITING'?'border-amber-300 text-amber-700':'border-blue-300 text-blue-700'}`}>{STATUS_LABELS[s]}</Badge>
                {i < arr.length-1 && <span className="text-muted-foreground inline-flex items-center"><ArrowRightIcon className="w-3 h-3"/></span>}
              </span>
            ))}
            <div className="ml-4 text-[11px] text-muted-foreground">Plus: <Badge variant="outline" className="text-[11px] border-red-300 text-red-700 mx-1">ASSIGNED <span className="inline-flex items-center align-middle"><ArrowRightIcon className="w-2.5 h-2.5"/></span> OVERDUE</Badge> (auto-flagged when past due date)</div>
          </div>
        </CardContent>
      </Card>

      {/* Drawers + modals */}
      {selectedTxn && selectedFollowUp && selectedReconciliation && selectedTaxWorkflow && (
        <TransactionDetailsDrawer
          txn={selectedTxn}
          followUp={selectedFollowUp}
          reconciliation={selectedReconciliation}
          taxWorkflow={selectedTaxWorkflow}
          onUpdate={(u)=>updateFollowUp(selectedTxn.id, u)}
          onUpdateReconciliation={(newState)=>updateReconciliation(selectedTxn.id, newState)}
          onUpdateTaxWorkflow={(w)=>updateTaxWorkflow(selectedTxn.id, w)}
          onReassign={()=>setReassignTxnId(selectedTxn.id)}
          onClose={()=>{setSelectedTxnId(null); setSelectedFocus(null);}}
          decryptionEnabled={decryptionReleased[selectedTxn.id] === true}
          onProcessRefund={()=>{ setRefundTxnId(selectedTxn.id); }}
          onIssueReceipt={()=>issueReceipt(selectedTxn.id)}
          defaultFocus={selectedFocus}
        />
      )}
      {reassignTxnId && (
        <ReassignModal onReassign={(newOwner,note)=>reassignFollowUp(reassignTxnId,newOwner,note)} onClose={()=>setReassignTxnId(null)} />
      )}
      {refundTxn && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={()=>setRefundTxnId(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
            <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-base font-bold">GC017 — Refund / Reversal</h3>
              <button onClick={()=>setRefundTxnId(null)} className="text-muted-foreground hover:text-foreground p-1"><CloseIcon className="w-5 h-5"/></button>
            </div>
            <div className="p-4 space-y-3 text-[12px]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">Transaction:</span> <span className="font-mono text-[11px]">{refundTxn.id}</span></div>
                <div><span className="text-muted-foreground">Amount:</span> <strong>RM {refundTxn.amount.toLocaleString()}</strong></div>
                <div><span className="text-muted-foreground">Donor:</span> {maskName(refundTxn.donor)}</div>
                <div><span className="text-muted-foreground">Campaign:</span> {refundTxn.campaign}</div>
              </div>
              <div className="border rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2"><input type="checkbox" checked disabled className="w-3.5 h-3.5"/><span>Receipt will be marked VOID.</span></div>
                <div className="flex items-center gap-2"><input type="checkbox" checked disabled className="w-3.5 h-3.5"/><span>Donor will receive automated reversal notification.</span></div>
                <div className="flex items-center gap-2"><input type="checkbox" className="w-3.5 h-3.5"/><span>Request chargeback documentation from payment gateway.</span></div>
              </div>
              <div className="text-[11px] text-muted-foreground bg-gray-50 border border-gray-200 rounded p-2">Reconciliation workflow reached Step 3 (Approved). Processing the refund will mark Step 4 as resolved and notify Finance + executives.</div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 text-[12px]" onClick={()=>setRefundTxnId(null)}>Cancel</Button>
                <Button className="flex-1 text-[12px] bg-amber-600 hover:bg-amber-700 text-white" onClick={()=>processRefund(refundTxn.id)}>Process Refund</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
