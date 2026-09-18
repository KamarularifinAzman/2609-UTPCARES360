'use client';

import { useState, useRef, useEffect, Fragment } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';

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
  action: 'encrypt' | 'decrypt' | 'export_csv' | 'export_pdf' | 'export_pii' | 'lock_record' | 'release_decryption' | 'revoke_decryption' | 'refund_approved' | 'refund_processed' | 'send_to_finance' | 'finance_reverted' | 'e_invoice_issued' | 'issue_receipt';
  user: string;
  recordCount: number;
}

type FollowUpStatus = 'UNASSIGNED' | 'ASSIGNED' | 'IN_PROGRESS' | 'WAITING' | 'RESOLVED' | 'CLOSED' | 'OVERDUE';
type FollowUpPriority = 'normal' | 'high' | 'urgent';
type FollowUpReason = 'payment_failure' | 'user_unsure' | 'server_down' | 'gateway_timeout' | 'finance_rejected' | 'tax_receipt_pending' | 'donor_query' | 'reconciliation';

interface ActivityEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  edited?: boolean;
}

/* §4-Step Reconciliation Workflow — clean + mobile-friendly, mirroring
   the guarantee-letter mobile screenshot the user shared. 4 dots
   connected by horizontal lines: gray=complete, amber=current, gray=pending. */
interface ReconciliationStep {
  id: number;
  title: string;
  shortTitle: string;
  description: string;
  completed: boolean;
  status: string;
  statusOptions: string[];
  notes: string;
  /** For Step 1 — type of request chosen + support's name */
  requestType?: string;
  supportName?: string;
  requestTimestamp?: string;
  /** Step 2 — Executive back-and-forth with Finance */
  sentToFinance?: boolean;
  screenshotAttached?: string;
  /** Step 3 — Finance revert + admin approval */
  financeRevertOutcome?: 'pending' | 'money_in' | 'refundable';
  /** Step 4 — E-invoice tax exemption */
  eInvoiceStatus?: 'Pending' | 'Issued';
}

interface ReconciliationState {
  steps: ReconciliationStep[];
}

/* §Simplified Tax Receipt Workflow — 2-option approach per user spec.
   "Received email with receipt from donor?" (Yes/No) → branches. */
interface TaxReceiptWorkflow {
  receiptEmailedToUs: boolean;
  sentToFinance: boolean;
  financeReverted: boolean;
  receiptIssued: boolean;
}

interface FollowUpState {
  status: FollowUpStatus;
  priority: FollowUpPriority;
  owner: string;
  reason: FollowUpReason;
  dueDate: string;
  internalNote: string;
  contacted: boolean;
  contactedDate: string;
  adminNotes: string;
  taxExemptionRequested: boolean;
  taxReceiptEmailedToUs: boolean;
  activity: ActivityEntry[];
}

const STAFF_MEMBERS = [
  { id: 'admin-001', name: 'Sara Ahmad',     role: 'Fundraising Officer',   email: 'sara.ahmad@utp.edu.my' },
  { id: 'admin-002', name: 'Lim Wei Jie',    role: 'Finance Officer',       email: 'wei.jie@utp.edu.my' },
  { id: 'admin-003', name: 'Nurul Aina',     role: 'Donor Relations',       email: 'nurul.aina@utp.edu.my' },
  { id: 'admin-004', name: 'Hassan Rahman',  role: 'Compliance Officer',    email: 'hassan.rahman@utp.edu.my' },
  { id: 'admin-005', name: 'Priya Devi',     role: 'Senior Fundraising',    email: 'priya.devi@utp.edu.my' },
];

const REQUEST_TYPE_OPTIONS = ['Refund', 'Tax Receipt Issuance', 'Reconciliation (payment through but not recorded)'];

const FOLLOWUP_REASON_LABELS: Record<FollowUpReason, string> = {
  payment_failure: 'Payment failure',
  user_unsure: 'User unsure of transaction',
  server_down: 'Server was down',
  gateway_timeout: 'Gateway timeout',
  finance_rejected: 'Finance rejected',
  tax_receipt_pending: 'Tax receipt pending issuance',
  donor_query: 'Donor query',
  reconciliation: 'Reconciliation needed',
};

const STATUS_LABELS: Record<FollowUpStatus, string> = {
  UNASSIGNED: 'Unassigned',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  WAITING: 'Waiting',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  OVERDUE: 'Overdue',
};

/* §Default 4-step reconciliation workflow. Step 2 status drives when
   the Refund button (or Issue Receipt button) appears in the table
   row + drawer footer — Step 3 status = 'Approved' for refund,
   Step 4 status = 'Transaction resolved' for tax receipts. */
const DEFAULT_RECONCILIATION_STEPS: ReconciliationStep[] = [
  { id: 1, title: 'Request Received', shortTitle: 'Received', description: 'Reconciliation request created. Choose the type of request, who initiated it, and a UTP support focal (delegate-able to executive). Manager delegates to executive, or executive self-initiates.', completed: false, status: 'Not started', statusOptions: ['Not started','Admin initiated','Donor initiated','Auto-created'], notes: '', requestType: 'Reconciliation (payment through but not recorded)', supportName: '', requestTimestamp: '' },
  { id: 2, title: 'Finance Processing', shortTitle: 'Processing', description: 'Verify server status snapshot (30 min before / after the transaction, centered on T0). Select transaction data and send to your email so you can forward to Finance. Attach email screenshot / payment-received evidence.', completed: false, status: 'Pending', statusOptions: ['Pending','In progress','Server verified','Finance notified','Approved','Rejected'], notes: '', sentToFinance: false, screenshotAttached: '' },
  { id: 3, title: 'Approved', shortTitle: 'Approved', description: 'Finance reverts: money is in (issue receipt) or refundable (approve refund). Admin approves the action. Tax-receipt cases skip this step (go straight to Step 4).', completed: false, status: 'Pending approval', statusOptions: ['Pending approval','Finance reverted — money is in','Finance reverted — refundable','Approved','Rejected'], notes: '', financeRevertOutcome: 'pending' },
  { id: 4, title: 'Refund / Receipt Issued', shortTitle: 'Resolved', description: 'Refund: Finance + executives notified in-app, transaction resolved. Tax receipt: receipt issued to donor + e-invoice tax exemption submitted. Wait for e-invoice revert.', completed: false, status: 'Pending', statusOptions: ['Pending','Finance notified','Executive notified','Transaction resolved'], notes: '', eInvoiceStatus: 'Pending' },
];

function txnId(date: string, time: string, type: 'TXN' | 'ZKT', code: string, seq: number): string {
  const d = new Date(date);
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${time}HRS-${type}-${code}-${String(seq).padStart(5,'0')}`;
}
const DONOR_TYPE_LABELS: Record<string,string> = { ALM:'Alumni',IDV:'Individual',LOC:'Local Company',STA:'State',FCY:'Foreign Company',GOV:'Government body' };

function maskName(name: string): string { return name.split(' ').map(w=>w.length<=2?w[0]+'*':w[0]+'*'.repeat(w.length-2)+w[w.length-1]).join(' '); }
function maskEmail(email: string): string { const [l,d]=email.split('@'); if(!d) return email; const ml=(s:string)=>s.split('.').map(p=>p.length<=2?p[0]+'*':p[0]+'*'.repeat(p.length-2)+p[p.length-1]).join('.'); return `${ml(l)}@${ml(d)}`; }
function maskPhone(p: string): string { return p.replace(/\d(?=\d{2})/g,'*'); }
function maskIC(ic: string): string { return ic.replace(/[A-Z0-9](?=[A-Z0-9]{2})/g,'*'); }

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

const DEFAULT_LEDGER_CATEGORIES = ['Scholarships','Academic Programs','Endowed Chairs','Research','Student Affairs','Grants','Library','Capital Projects','Zakat'];
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const AVAILABLE_YEARS = ['2026','2025','2024','2023'];
const PAGE_SIZE = 50;

const FALLBACK_API_SERVICES = [
  { name:'Marketing Website',status:'Operational',uptime:'99.98%',latency:'142ms',sparkline:[98,99,100,99,98,100,99,100,100,99] },
  { name:'Admin Dashboard',status:'Operational',uptime:'99.99%',latency:'96ms',sparkline:[100,100,99,100,100,99,100,100,100,100] },
  { name:'Donation API',status:'Operational',uptime:'99.95%',latency:'188ms',sparkline:[99,98,99,100,97,98,99,100,99,100] },
  { name:'Payment Gateway',status:'Degraded',uptime:'99.90%',latency:'5,204ms',sparkline:[98,99,100,99,95,88,72,60,45,20] },
  { name:'Database (PostgreSQL)',status:'Operational',uptime:'100%',latency:'12ms',sparkline:[100,100,100,100,100,100,100,100,100,100] },
  { name:'CDN / Static Assets',status:'Operational',uptime:'99.99%',latency:'23ms',sparkline:[100,99,100,100,100,99,100,100,100,100] },
];

/* ============================================================ */
/* ADMIN DASHBOARD MERGE — local seed data copied from           */
/* wf-admin-dashboard.tsx so the Fund-Raising Ledger renders    */
/* KPI tiles + Campaign Performance table + Channel Attribution  */
/* inline (always visible above the tabs).                       */
/* ============================================================ */
interface LedgerCampaign {
  id: string;
  name: string;
  category: string;
  goal: number;
  raised: number;
  donors: number;
  endDate: string;
  status: 'Active' | 'Completed';
  nps: number;
  estDaysToGoal: number | string;
  // §Per-campaign donor acquisition / retention / source attribution
  // shown in the collapsible row expansion.
  acquisition: { newDonors: number; returningDonors: number; churnRate: string };
  retention: { rate: string; trend: 'up' | 'down' | 'flat' };
  sources: { channel: string; pct: number }[];
}

const LEDGER_CAMPAIGNS: LedgerCampaign[] = [
  { id: 'C001', name: 'Endowed Chair in AI & Data Science', category: 'Endowed Chairs', goal: 2500000, raised: 1800000, donors: 12, endDate: '31 Jul 2027', status: 'Active', nps: 71, estDaysToGoal: 78, acquisition: { newDonors: 4, returningDonors: 8, churnRate: '3%' }, retention: { rate: '67%', trend: 'up' }, sources: [{ channel: 'Homepage CTA', pct: 42 }, { channel: 'Email Campaign', pct: 25 }, { channel: 'Direct / Alumni Portal', pct: 18 }, { channel: 'Other', pct: 15 }] },
  { id: 'C002', name: 'Student Emergency Fund', category: 'Student Affairs', goal: 200000, raised: 110000, donors: 156, endDate: '31 Dec 2026', status: 'Active', nps: 58, estDaysToGoal: '—', acquisition: { newDonors: 102, returningDonors: 54, churnRate: '8%' }, retention: { rate: '35%', trend: 'flat' }, sources: [{ channel: 'Email Campaign', pct: 48 }, { channel: 'Social Media', pct: 32 }, { channel: 'Homepage CTA', pct: 15 }, { channel: 'Other', pct: 5 }] },
  { id: 'C003', name: 'Green Campus Research Initiative', category: 'Research', goal: 500000, raised: 250000, donors: 41, endDate: '31 Dec 2027', status: 'Active', nps: 65, estDaysToGoal: 120, acquisition: { newDonors: 28, returningDonors: 13, churnRate: '5%' }, retention: { rate: '46%', trend: 'up' }, sources: [{ channel: 'Direct / Alumni Portal', pct: 38 }, { channel: 'Email Campaign', pct: 31 }, { channel: 'Homepage CTA', pct: 21 }, { channel: 'Other', pct: 10 }] },
  { id: 'C004', name: 'Library Digital Transformation', category: 'Library', goal: 400000, raised: 112000, donors: 38, endDate: '31 Mar 2028', status: 'Active', nps: 54, estDaysToGoal: 45, acquisition: { newDonors: 22, returningDonors: 16, churnRate: '12%' }, retention: { rate: '42%', trend: 'down' }, sources: [{ channel: 'Homepage CTA', pct: 51 }, { channel: 'Social Media', pct: 22 }, { channel: 'Email Campaign', pct: 19 }, { channel: 'Other', pct: 8 }] },
  { id: 'C005', name: 'Digital Futures Scholarship', category: 'Scholarships', goal: 500000, raised: 225000, donors: 412, endDate: '31 Dec 2026', status: 'Active', nps: 60, estDaysToGoal: 90, acquisition: { newDonors: 287, returningDonors: 125, churnRate: '7%' }, retention: { rate: '30%', trend: 'up' }, sources: [{ channel: 'Social Media', pct: 44 }, { channel: 'Email Campaign', pct: 28 }, { channel: 'Homepage CTA', pct: 18 }, { channel: 'Other', pct: 10 }] },
  { id: 'C006', name: '2025 Year-End Scholarship Drive', category: 'Scholarships', goal: 400000, raised: 400000, donors: 521, endDate: '31 Dec 2025', status: 'Completed', nps: 48, estDaysToGoal: '—', acquisition: { newDonors: 412, returningDonors: 109, churnRate: '6%' }, retention: { rate: '21%', trend: 'flat' }, sources: [{ channel: 'Email Campaign', pct: 39 }, { channel: 'Social Media', pct: 31 }, { channel: 'Homepage CTA', pct: 22 }, { channel: 'Other', pct: 8 }] },
];

const LEDGER_KPI_TILES = [
  { label: 'Total Raised (YTD)', value: 'RM 2.9M', sub: '+12.3% vs last year', subCls: 'text-emerald-600' },
  { label: 'Overall Progress', value: '64%', sub: null, subCls: '', progress: 64 },
  { label: 'Total Donors', value: '1180', sub: '472 unique', subCls: 'text-muted-foreground' },
  { label: 'Active Campaigns', value: '5', sub: 'of 6 total', subCls: 'text-muted-foreground' },
  { label: 'Avg Gift Size', value: 'RM 8.4K', sub: '↑ from RM 7.1K', subCls: 'text-emerald-600' },
  { label: 'Site-wide NPS', value: '62', sub: 'Good (50-70)', subCls: 'text-emerald-600' },
];

const LEDGER_CHANNELS = [
  { channel: 'Homepage CTA', pct: 35 },
  { channel: 'Email Campaign', pct: 28 },
  { channel: 'Social Media', pct: 18 },
  { channel: 'Direct / Alumni Portal', pct: 12 },
  { channel: 'Other', pct: 7 },
];

/* §Server status snapshot — 120 data points (30-sec intervals),
   centered on the transaction time (T0 at the 60th of 120).
   Seeded deterministically per-donation via the donation's id hash. */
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
      // Bias downward near T0 (i = 60). Most pronounced at the transaction
      // time, recovering by the edges (T-30min, T+30min).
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

/* ============================================================ */
/* ICONS                                                         */
/* ============================================================ */
function DonorTypeBadge({ code }: { code: string }) {
  const colors: Record<string,string> = { ALM:'text-blue-600',IDV:'text-gray-500',LOC:'text-blue-600',STA:'text-gray-700',FCY:'text-orange-600',GOV:'text-indigo-600' };
  return <Badge variant="outline" className={`text-[11px] font-mono ${colors[code] ?? ''}`} title={DONOR_TYPE_LABELS[code] ?? code}>{code}</Badge>;
}
function RecurringIcon() { return <span className="text-blue-500 inline-flex items-center" title="Recurring donor"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg></span>; }
function PIIIcon() { return <span className="text-amber-500 inline-flex items-center" title="PII field"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>; }
function TaxIcon({ requested, issued }: { requested: boolean; issued: boolean }) {
  if (issued) return <span className="text-gray-700 inline-flex items-center" title="Tax exemption receipt issued"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg></span>;
  if (requested) return <span className="text-amber-500 inline-flex items-center" title="Tax exemption requested — receipt pending issuance"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></span>;
  return <span className="text-muted-foreground inline-flex items-center" title="No tax exemption requested"><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg></span>;
}
function EyeIcon({ visible, onClick, disabled }: { visible: boolean; onClick: (e: React.MouseEvent) => void; disabled?: boolean }) {
  if (disabled) {
    return <button disabled className="text-muted-foreground/40 cursor-not-allowed inline-flex items-center" title="Decryption not released by admin"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></button>;
  }
  return <button onClick={onClick} className="text-muted-foreground hover:text-foreground inline-flex items-center" title={visible?'Hide real value':'Reveal real value'}>{visible?<svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>:<svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>}</button>;
}
function EditIcon({ onClick }: { onClick: (e: React.MouseEvent) => void }) {
  return <button onClick={onClick} className="text-muted-foreground hover:text-blue-600 inline-flex items-center" title="Edit field"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>;
}
function CloseIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
}
function ClipboardIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 2h6a1 1 0 0 1 1 1v1h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V3a1 1 0 0 1 1-1z"/><rect x="8" y="2" width="8" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>;
}
function BroadcastIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>;
}
function BellIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>;
}
function FileTextIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>;
}
function AlertTriangleIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
}
function CheckIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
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
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...(title ? { title } : {})}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
}
function UnlockIcon({ className, title }: { className?: string; title?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...(title ? { title } : {})}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>;
}
function ListIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3.5 h-3.5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
}
function SendIcon({ className }: { className?: string }) {
  return <svg className={className ?? 'w-3 h-3'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
}
function PencilIconButton({ onClick, title }: { onClick: (e: React.MouseEvent) => void; title: string }) {
  return <button onClick={onClick} className="text-muted-foreground hover:text-blue-600 inline-flex items-center" title={title}><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>;
}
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
        <span className="text-muted-foreground font-mono flex-shrink-0">{entry.timestamp}</span>
        <div className="flex-1 flex items-center gap-1">
          <Input value={editText} onChange={e=>setEditText(e.target.value)} className="h-6 text-[11px] flex-1" autoFocus onKeyDown={e=>{ if(e.key==='Enter') save(); if(e.key==='Escape'){ setEditText(entry.action); setEditing(false); } }}/>
          <Button size="sm" className="text-[11px] h-6 px-2 bg-gray-700 hover:bg-gray-800 text-white" onClick={save}>Save</Button>
          <Button size="sm" variant="outline" className="text-[11px] h-6 px-2" onClick={()=>{ setEditText(entry.action); setEditing(false); }}>Cancel</Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2 text-[11px] group">
      <span className="text-muted-foreground font-mono flex-shrink-0">{entry.timestamp}{entry.edited && <span className="text-amber-600 italic ml-1">(edited)</span>}</span>
      <span className="text-foreground flex-1">{entry.action} {entry.actor && entry.actor !== 'admin' && <span className="text-muted-foreground">— {entry.actor}</span>}</span>
      <PencilIconButton onClick={(e)=>{ e.stopPropagation(); setEditing(true); setEditText(entry.action); }} title="Amend this note" />
    </div>
  );
}

/* ============================================================ */
/* UPTIME STATUS BAR — compact, always on top (SIEM-style).      */
/* ============================================================ */
function UptimeBar({ adminUptime, affectedCount, onViewAffected }: { adminUptime: any; affectedCount: number; onViewAffected: () => void }) {
  const [uptimeOpen, setUptimeOpen] = useState(false);
  const [expandedApi, setExpandedApi] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => { function h(e:MouseEvent){ if(barRef.current && !barRef.current.contains(e.target as Node)) setUptimeOpen(false); } document.addEventListener('mousedown',h); return ()=>document.removeEventListener('mousedown',h); }, []);
  // §Defensive: ensure services is always a non-null array even if sessionStorage
  // data is malformed. Without this guard, Safari devtools throws a
  // "undefined is not an object (evaluating 'e.useCache')" internal error when
  // the component renders partial/missing data on subsequent updates.
  const services: any[] = Array.isArray(adminUptime?.services) ? adminUptime.services : FALLBACK_API_SERVICES;
  const overallUptime: string = (typeof adminUptime?.overallUptime === 'string' && adminUptime.overallUptime) ? adminUptime.overallUptime : '99.97%';
  const apiLatency: string = (typeof adminUptime?.apiLatency === 'string' && adminUptime.apiLatency) ? adminUptime.apiLatency : '45ms';
  const lastIncident: string = (typeof adminUptime?.lastIncident === 'string' && adminUptime.lastIncident) ? adminUptime.lastIncident : '14 days ago';
  const allOperational = services.length > 0 && services.every((s: any) => s && s.status === 'Operational');
  return (
    <div className="relative" ref={barRef}>
      <button
        type="button"
        onClick={()=>setUptimeOpen(!uptimeOpen)}
        className={`w-full flex items-center gap-3 px-3 py-2 border rounded-md text-[11px] hover:bg-muted/40 transition-colors ${uptimeOpen?'ring-2 ring-blue-200':''}`}
      >
        <span className={`inline-flex items-center gap-1.5 font-medium ${allOperational?'text-gray-700':'text-amber-700'}`}>
          <span className={`w-2 h-2 rounded-full ${allOperational?'bg-gray-500':'bg-amber-500'} ${!allOperational?'animate-pulse':''}`}/>
          {allOperational ? 'All Systems Operational' : 'Some Systems Degraded'}
        </span>
        <span className="text-muted-foreground text-[11px]">GC002 · OneUptime</span>
        <span className="text-muted-foreground text-[11px] hidden md:inline">Uptime: <strong className="text-foreground">{overallUptime}</strong></span>
        <span className="text-muted-foreground text-[11px] hidden md:inline">API: <strong className="text-foreground">{apiLatency}</strong></span>
        <span className="text-muted-foreground text-[11px] hidden lg:inline">Last incident: <strong className="text-foreground">{lastIncident}</strong></span>
        {affectedCount > 0 && <Badge variant="secondary" className="text-[11px] bg-red-100 text-red-700 border-0">{affectedCount} affected</Badge>}
        <span className="ml-auto inline-flex items-center text-muted-foreground text-[11px]">
          {uptimeOpen ? 'Hide' : 'View'} details
          <ChevronDownIcon className={`w-3 h-3 ml-1 transition-transform ${uptimeOpen?'rotate-180':''}`}/>
        </span>
      </button>
      {uptimeOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-lg shadow-xl z-40 max-h-[70vh] overflow-y-auto">
          <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
            <div className="flex items-center gap-3"><h3 className="text-sm font-bold">Monitoring — OneUptime</h3><Badge variant="outline" className="text-[11px]">Last 30 min</Badge><span className="text-[11px] text-muted-foreground">12 probes · global</span>{adminUptime && <Badge variant="secondary" className="text-[11px] bg-blue-100 text-blue-700 border-0">Live from Admin Dashboard</Badge>}</div>
            <div className="flex gap-2">{affectedCount > 0 && <Button size="sm" className="text-[11px] h-7 bg-red-600 hover:bg-red-700 text-white" onClick={(e)=>{e.stopPropagation();onViewAffected();}}>View {affectedCount} Affected Transactions</Button>}<Button variant="outline" size="sm" className="text-[11px] h-7">Manage</Button></div>
          </div>
          <div className="grid grid-cols-3 gap-3 p-4 border-b bg-muted/20">
            <div className="text-center"><div className="text-lg font-bold text-gray-700">{overallUptime}</div><div className="text-[11px] text-muted-foreground">Overall Uptime (30d)</div></div>
            <div className="text-center"><div className="text-lg font-bold">{apiLatency}</div><div className="text-[11px] text-muted-foreground">Avg Response</div></div>
            <div className="text-center"><div className="text-lg font-bold text-red-600">{services.filter((s:any)=>s.status!=='Operational').length}</div><div className="text-[11px] text-muted-foreground">Active Alerts</div></div>
          </div>
          <div className="divide-y">
            {services.map((svc:any) => (
              <div key={svc.name}>
                <div className="flex items-center gap-4 px-4 py-3 hover:bg-muted/20 cursor-pointer" onClick={()=>setExpandedApi(expandedApi===svc.name?null:svc.name)}>
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${svc.status==='Operational'?'bg-gray-500':'bg-amber-500'}`}/>
                  <div className="flex-1 min-w-0"><div className="text-[11px] font-medium truncate">{svc.name}</div><div className="text-[11px] text-muted-foreground">{svc.uptime} · {svc.latency}</div></div>
                  <div className="flex items-end gap-px h-4 w-20">{svc.sparkline.map((v:number,i:number)=><div key={i} className={`flex-1 rounded-sm ${v>=95?'bg-gray-300':v>=80?'bg-amber-400':'bg-red-400'}`} style={{height:`${v}%`}}/>)}</div>
                  <Badge variant={svc.status==='Operational'?'secondary':'outline'} className={`text-[11px] ${svc.status==='Degraded'?'border-amber-300 text-amber-700':''}`}>{svc.status}</Badge>
                  <svg className={`w-4 h-4 text-muted-foreground transition-transform flex-shrink-0 ${expandedApi===svc.name?'rotate-180':''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>
                </div>
                {expandedApi === svc.name && (
                  <div className="px-4 pb-4 border-t bg-muted/10">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                      <div><div className="text-[11px] text-muted-foreground">Uptime (30d)</div><div className="text-sm font-bold">{svc.uptime}</div></div>
                      <div><div className="text-[11px] text-muted-foreground">Current Latency</div><div className={`text-sm font-bold ${svc.status==='Degraded'?'text-red-600':''}`}>{svc.latency}</div></div>
                      <div><div className="text-[11px] text-muted-foreground">p50 Latency</div><div className="text-sm font-semibold">{svc.status==='Degraded'?'2,847ms':Math.round(parseInt(svc.latency)*0.7)+'ms'}</div></div>
                      <div><div className="text-[11px] text-muted-foreground">p95 Latency</div><div className={`text-sm font-semibold ${svc.status==='Degraded'?'text-red-600':''}`}>{svc.status==='Degraded'?'4,891ms':Math.round(parseInt(svc.latency)*1.3)+'ms'}</div></div>
                    </div>
                    <div className="mt-3 border rounded-lg p-3 bg-white"><div className="text-[11px] font-medium mb-2">Response Time — Last 30 minutes</div><div className="flex items-end gap-px h-16 w-full">{svc.sparkline.concat(svc.sparkline).map((v:number,i:number)=><div key={i} className={`flex-1 rounded-sm min-w-0 ${v>=95?'bg-gray-300':v>=80?'bg-amber-300':'bg-red-400'}`} style={{height:`${Math.max(v/5,5)}%`}}/>)}</div><div className="flex justify-between mt-1 text-[11px] text-muted-foreground"><span>30 min ago</span><span>Now</span></div></div>
                    {svc.status === 'Degraded' && (
                      <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-lg text-[11px] text-red-800">
                        <strong>Alert:</strong> HTTP timeout &gt;5s detected from 4 of 12 global probes. Incident auto-created. <span className="text-blue-600 underline cursor-pointer">View incident timeline</span>
                        <div className="mt-2"><Button size="sm" className="text-[11px] h-6 bg-red-600 hover:bg-red-700 text-white" onClick={(e)=>{e.stopPropagation();onViewAffected();}}>View Affected Transactions ({affectedCount})</Button></div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="p-4 border-t bg-muted/10">
            <div className="text-[11px] font-medium mb-2">90-Day Status Overview</div>
            <div className="flex gap-1 flex-wrap">{Array.from({length:90}).map((_,i)=><div key={i} className={`w-3 h-3 rounded-sm ${i===72?'bg-amber-400':i===73?'bg-red-400':'bg-gray-300'}`} title={`Day ${i+1}`}/>)}</div>
            <div className="flex items-center gap-4 mt-2 text-[11px] text-muted-foreground"><span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-gray-300"/>Operational</span><span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-amber-400"/>Degraded</span><span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-red-400"/>Down</span></div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================ */
/* TASK SIDEBAR — mobile-friendly: stacks above content on small */
/* screens (full width grid), sidebar on md+.                     */
/* §Collapsible: defaults to collapsed (compact w-32, badge      */
/*   counts inline with labels). Click header chevron to expand  */
/*   to w-44 with bigger cards showing number above label.       */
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
  // §Collapsed by default — compact vertical list (w-32). Expanded view
  // shows bigger cards with the count above the label (w-44).
  const [expanded, setExpanded] = useState(false);
  // §Defensive guard — empty items array should still render gracefully
  // (prevents devtools 'useCache' internal error when items is briefly
  // undefined/null during re-render).
  const safeItems: TaskItem[] = Array.isArray(items) ? items : [];
  return (
    <div className={`w-full md:flex-shrink-0 ${expanded ? 'md:w-44' : 'md:w-32'}`}>
      <div className="border rounded-lg overflow-hidden md:sticky md:top-2">
        <button
          type="button"
          onClick={()=>setExpanded(e=>!e)}
          className="w-full px-3 py-2 bg-muted/40 border-b flex items-center gap-1.5 hover:bg-muted/60 transition-colors"
          title={expanded ? 'Collapse task sidebar' : 'Expand task sidebar for full details'}
        >
          <ListIcon className="w-3.5 h-3.5 text-muted-foreground"/>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex-1 text-left">Tasks</span>
          <ChevronRightIcon className={`w-3 h-3 text-muted-foreground transition-transform ${expanded ? 'rotate-90' : ''}`}/>
        </button>
        <div className="grid grid-cols-2 md:grid-cols-1 md:divide-y">
          {safeItems.map(item => (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className={`w-full px-3 py-2.5 text-left hover:bg-muted/30 transition-colors ${expanded ? 'md:block' : 'flex items-center md:block gap-2'} ${activeFilter === item.key ? 'bg-muted/40 ring-1 ring-inset ring-blue-200' : ''}`}
              title={`Filter by ${item.label}`}
            >
              {expanded ? (
                // §Expanded view: big number above the label
                <div className="flex flex-col items-start gap-0.5">
                  <div className={`text-2xl font-bold leading-tight ${item.count > 0 ? item.color : 'text-muted-foreground/40'}`}>{item.count}</div>
                  <div className="text-[11px] text-muted-foreground">{item.label}</div>
                </div>
              ) : (
                // §Collapsed view: label + small count badge inline
                <div className="flex items-center justify-between flex-1 md:flex-initial gap-1.5">
                  <span className="text-[11px] text-muted-foreground truncate">{item.label}</span>
                  {item.count > 0 && <span className={`text-[11px] font-mono px-1 rounded ${item.bgColor} ${item.color} flex-shrink-0`}>{item.count}</span>}
                </div>
              )}
            </button>
          ))}
        </div>
        <div className="px-3 py-2 bg-muted/20 border-t hidden md:block">
          <div className="text-[11px] text-muted-foreground leading-tight">{expanded ? 'Click any task to filter the list and bring it into view.' : 'Click chevron to expand.'}</div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* PII FIELD ROW                                                 */
/* ============================================================ */
function PIIFieldRow({ label, value, maskedValue, isPII, onEdit, decryptionEnabled = true }: { label: string; value: string; maskedValue?: string; isPII: boolean; onEdit: (newVal: string) => void; decryptionEnabled?: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editVal, setEditVal] = useState(value);
  const canReveal = isPII ? decryptionEnabled : true;
  const effectiveRevealed = canReveal ? revealed : false;
  const displayValue = isPII ? (effectiveRevealed ? value : (maskedValue ?? '••••••••')) : value;
  return (
    <div className="flex items-start gap-2 py-1.5 border-b last:border-0">
      <div className="w-28 text-[11px] text-muted-foreground flex items-center gap-1 flex-shrink-0 pt-0.5">{isPII && <PIIIcon/>}<span>{label}</span></div>
      <div className="flex-1 min-w-0">
        {editing ? (
          <div className="flex items-center gap-1"><Input value={editVal} onChange={e=>setEditVal(e.target.value)} className="h-7 text-[11px] flex-1"/><Button size="sm" className="text-[11px] h-7 px-2 bg-gray-700 hover:bg-gray-800 text-white" onClick={()=>{onEdit(editVal);setEditing(false);}}>Save</Button><Button size="sm" variant="outline" className="text-[11px] h-7 px-2" onClick={()=>{setEditVal(value);setEditing(false);}}>Cancel</Button></div>
        ) : (<div className="text-[11px] text-foreground break-words">{displayValue}</div>)}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0 pt-0.5">{isPII && !editing && <EyeIcon visible={effectiveRevealed} disabled={!canReveal} onClick={(e)=>{e.stopPropagation(); setRevealed(!revealed);}}/>}{!editing && <EditIcon onClick={(e)=>{e.stopPropagation();setEditing(true);setEditVal(value);}}/>}</div>
    </div>
  );
}

/* ============================================================ */
/* 4-STEP PROGRESS TRACKER — horizontal dots + connecting lines */
/* Mirrors the guarantee-letter mobile screenshot: 4 dots, green  */
/* = complete, amber = current, gray = pending.                  */
/* ============================================================ */
function StepProgressTracker({ steps, currentStepId }: { steps: ReconciliationStep[]; currentStepId: number }) {
  return (
    <div className="w-full overflow-x-auto">
      <div className="flex items-center min-w-[480px] px-1 py-3">
        {steps.map((step, idx) => {
          const isComplete = step.completed;
          const isCurrent = step.id === currentStepId && !isComplete;
          const dotCls = isComplete ? 'bg-gray-500 border-gray-700' : isCurrent ? 'bg-amber-400 border-amber-500 ring-4 ring-amber-100' : 'bg-gray-200 border-gray-300';
          const lineCls = idx < steps.length - 1 ? (steps[idx+1].completed || isComplete ? 'bg-gray-300' : 'bg-gray-200') : 'hidden';
          const labelCls = isComplete ? 'text-gray-700' : isCurrent ? 'text-amber-700 font-medium' : 'text-muted-foreground';
          return (
            <div key={step.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${dotCls}`}>
                  {isComplete && <CheckIcon className="w-2.5 h-2.5 text-white"/>}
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
/* centered on the transaction time (T0 at the 60th of 120).    */
/* Compact sparkline + current status badge. Highlights if the  */
/* server was degraded at the time of the transaction.           */
/* ============================================================ */
function ServerStatusSnapshot({ donation }: { donation: Donation }) {
  const degraded = donation.serverStatus !== 'Online';
  const sparkline = generateServerSparkline(donation.id, degraded);
  const currentStatus = donation.serverStatus;
  const statusCls = currentStatus === 'Online' ? 'border-gray-300 text-gray-700 bg-gray-50' : currentStatus === 'Degraded' ? 'border-amber-300 text-amber-700 bg-amber-50' : currentStatus === 'Maintenance' ? 'border-blue-300 text-blue-700 bg-blue-50' : 'border-red-300 text-red-700 bg-red-50';
  const dotCls = currentStatus === 'Online' ? 'bg-gray-500' : currentStatus === 'Degraded' ? 'bg-amber-500 animate-pulse' : currentStatus === 'Maintenance' ? 'bg-blue-500' : 'bg-red-500 animate-pulse';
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
function ExecutiveFinanceTools({ step, donation, onUpdate, isLocked, onLogActivity }: { step: ReconciliationStep; donation: Donation; onUpdate: (newStep: Partial<ReconciliationStep>) => void; isLocked: boolean; onLogActivity: (text: string) => void }) {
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
          <div className="flex items-center justify-center gap-1.5 text-gray-700"><CheckIcon className="w-3 h-3"/> {screenshot}</div>
        ) : (
          <>
            <div className="font-medium">+ Attach email screenshot / payment-received evidence</div>
            <div className="text-[11px]">Click to upload (mock)</div>
          </>
        )}
      </button>
      {showSendPrompt && !sentToFinance && (
        <div className="border rounded p-2 bg-amber-50 space-y-2">
          <div className="text-[11px] text-amber-800">Send this transaction snapshot (TXN <span className="font-mono">{donation.id}</span>) to your email so you can forward it to Finance with the attached evidence? An activity log entry will be created.</div>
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
/* RECONCILIATION WORKFLOW — clean 4-step checklist.              */
/* Each step has: checkbox, status dropdown, notes input.       */
/* Step 1: type of request, support's name (dropdown), timestamp. */
/* Step 2: server status snapshot + Executive Finance Tools.   */
/* Step 3: Finance revert + Approve Refund.                    */
/* Step 4: E-invoice Tax Exemption + Open Process Page.        */
/* ============================================================ */
function ReconciliationWorkflow({ state, donation, onUpdate, isLocked, onLogActivity }: { state: ReconciliationState; donation: Donation; onUpdate: (newState: ReconciliationState) => void; isLocked: boolean; onLogActivity: (text: string) => void }) {
  function patchStep(stepId: number, patch: Partial<ReconciliationStep>) {
    if (isLocked) { alert('This record is locked and cannot be amended.'); return; }
    onUpdate({ ...state, steps: state.steps.map(s => s.id === stepId ? { ...s, ...patch } : s) });
  }
  function toggleStep(stepId: number) {
    if (isLocked) { alert('This record is locked and cannot be amended.'); return; }
    onUpdate({ ...state, steps: state.steps.map(s => s.id === stepId ? { ...s, completed: !s.completed } : s) });
  }

  const completedCount = state.steps.filter(s => s.completed).length;
  // §Current step = the first not-completed step. Used by the progress tracker.
  const currentStepId = state.steps.find(s => !s.completed)?.id ?? 4;
  const step3Approved = state.steps.find(s => s.id === 3)?.status === 'Approved';
  const step4Resolved = state.steps.find(s => s.id === 4)?.status === 'Transaction resolved';

  return (
    <div className="border rounded-lg p-3 space-y-3">
      <div className="text-[11px] font-semibold flex items-center justify-between gap-2 flex-wrap">
        <span>Reconciliation Workflow (4 Steps)</span>
        <span className="text-[11px] text-muted-foreground font-normal">
          {completedCount} of {state.steps.length} complete
          {step3Approved && <span className="ml-1 text-gray-700 font-medium">· Refund approved</span>}
          {step4Resolved && <span className="ml-1 text-gray-700 font-medium">· Transaction resolved</span>}
        </span>
      </div>
      <StepProgressTracker steps={state.steps} currentStepId={currentStepId}/>
      <div className="space-y-2">
        {state.steps.map(step => (
          <div key={step.id} className={`border rounded p-2 ${step.completed ? 'bg-gray-50/50 border-gray-200' : step.id === currentStepId ? 'bg-amber-50/30 border-amber-200' : 'bg-muted/20 border-muted'}`}>
            <div className="flex items-start gap-2">
              <input type="checkbox" checked={step.completed} onChange={() => toggleStep(step.id)} disabled={isLocked} className="w-3 h-3 mt-0.5 accent-gray-700 flex-shrink-0"/>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="text-[11px] font-medium flex items-center gap-1 flex-wrap">
                  <span className="text-[11px] text-muted-foreground font-mono">Step {step.id}</span>
                  <span>{step.title}</span>
                  {step.completed && <CheckIcon className="w-2.5 h-2.5 text-gray-700"/>}
                </div>
                <div className="text-[11px] text-muted-foreground leading-relaxed">{step.description}</div>

                {/* §Step 1: type of request + support focal + timestamp */}
                {step.id === 1 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-1.5 mt-1.5">
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-0.5">Type of request</label>
                      <select value={step.requestType ?? ''} onChange={e=>patchStep(step.id, { requestType: e.target.value })} disabled={isLocked} className="w-full h-6 text-[11px] border rounded px-1 bg-white">
                        {REQUEST_TYPE_OPTIONS.map(opt=><option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-0.5">UTP Support (delegate)</label>
                      <select value={step.supportName ?? ''} onChange={e=>patchStep(step.id, { supportName: e.target.value, requestTimestamp: e.target.value ? new Date().toLocaleString('en-MY',{hour12:false}) : '' })} disabled={isLocked} className="w-full h-6 text-[11px] border rounded px-1 bg-white">
                        <option value="">Select executive focal...</option>
                        {STAFF_MEMBERS.map(s=><option key={s.id} value={s.name}>{s.name} — {s.role}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-0.5">Request timestamp</label>
                      <Input value={step.requestTimestamp ?? ''} readOnly placeholder="auto-filled on assign" className="h-6 text-[11px] bg-muted/30"/>
                    </div>
                  </div>
                )}

                {/* §Step 2: server status snapshot + Executive Finance Tools */}
                {step.id === 2 && (
                  <div className="space-y-2 mt-1.5">
                    <ServerStatusSnapshot donation={donation}/>
                    <ExecutiveFinanceTools step={step} donation={donation} onUpdate={(patch)=>patchStep(step.id, patch)} isLocked={isLocked} onLogActivity={onLogActivity}/>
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
                      {step.financeRevertOutcome === 'money_in' && donation.serverStatus !== 'Online' && (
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

                {/* §Status dropdown */}
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[11px] text-muted-foreground">Status:</span>
                  <select value={step.status} onChange={e => patchStep(step.id, { status: e.target.value })} disabled={isLocked} className="h-6 text-[11px] border rounded px-1 bg-white flex-1 min-w-0">
                    {step.statusOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>

                {/* §Notes input */}
                <Input value={step.notes} onChange={e => patchStep(step.id, { notes: e.target.value })} disabled={isLocked} className="h-6 text-[11px]" placeholder="Step notes..."/>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================ */
/* TAX RECEIPT WORKFLOW — 2-option approach.                     */
/* Q: "Received email with receipt from donor?" (Yes/No toggle). */
/* If Yes → Issue Receipt button appears.                        */
/* If No  → Send to Finance for reconciliation → after revert,  */
/*          Issue Receipt button appears.                        */
/* ============================================================ */
function TaxReceiptWorkflow({ donation, workflow, onUpdate, isLocked }: { donation: Donation; workflow: TaxReceiptWorkflow; onUpdate: (w: TaxReceiptWorkflow) => void; isLocked: boolean }) {
  return (
    <div className="border rounded-lg p-3 space-y-3">
      <div className="text-[11px] font-semibold flex items-center gap-2">Tax Receipt Issuance <TaxIcon requested={donation.taxExemptionRequested ?? false} issued={workflow.receiptIssued}/></div>

      {/* §Question: did the donor email us the receipt? Yes/No toggle */}
      <div className={`border rounded p-2 ${workflow.receiptEmailedToUs ? 'bg-gray-50/50 border-gray-200' : 'bg-amber-50/30 border-amber-200'}`}>
        <div className="text-[11px] font-medium mb-1.5">Received email with receipt from donor?</div>
        <div className="flex gap-1.5">
          <button onClick={()=>!isLocked && onUpdate({ ...workflow, receiptEmailedToUs: true })} disabled={isLocked} className={`flex-1 px-2 py-1.5 text-[11px] rounded border transition-colors ${workflow.receiptEmailedToUs?'bg-gray-700 text-white border-gray-700':'hover:bg-muted/50'}`}>Yes — received</button>
          <button onClick={()=>!isLocked && onUpdate({ ...workflow, receiptEmailedToUs: false })} disabled={isLocked} className={`flex-1 px-2 py-1.5 text-[11px] rounded border transition-colors ${!workflow.receiptEmailedToUs?'bg-amber-600 text-white border-amber-600':'hover:bg-muted/50'}`}>No — not received</button>
        </div>
      </div>

      {/* §If Yes: Issue Receipt button appears */}
      {workflow.receiptEmailedToUs && (
        <div className={`border rounded p-2 ${workflow.receiptIssued ? 'bg-gray-50/50 border-gray-200' : 'bg-muted/20 border-muted'}`}>
          <div className="text-[11px] text-muted-foreground mb-1.5">Donor sent the receipt email. You can issue the official receipt now.</div>
          <Button size="sm" className="text-[11px] h-6 bg-gray-700 hover:bg-gray-800 text-white w-full" disabled={workflow.receiptIssued || isLocked} onClick={()=>onUpdate({ ...workflow, receiptIssued: true })}>
            {workflow.receiptIssued ? <span className="inline-flex items-center gap-1"><CheckIcon className="w-2.5 h-2.5"/> Receipt Issued</span> : 'Issue Receipt'}
          </Button>
        </div>
      )}

      {/* §If No: Send to Finance for reconciliation → after revert, Issue Receipt */}
      {!workflow.receiptEmailedToUs && (
        <div className={`border rounded p-2 ${workflow.sentToFinance ? 'bg-gray-50/50 border-gray-200' : 'bg-muted/20 border-muted'}`}>
          <div className="text-[11px] text-muted-foreground mb-1.5">Donor hasn't sent the email. Send the case to Finance for reconciliation.</div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground">Finance status:</span>
              <Badge variant="secondary" className={`text-[11px] border-0 ${workflow.financeReverted?'bg-gray-100 text-gray-700':workflow.sentToFinance?'bg-blue-100 text-blue-700':'bg-gray-100 text-gray-700'}`}>
                {workflow.financeReverted ? 'Reverted' : workflow.sentToFinance ? 'Sent — awaiting revert' : 'Not sent'}
              </Badge>
            </div>
            {!workflow.sentToFinance && !workflow.receiptIssued && (
              <Button size="sm" className="text-[11px] h-6 bg-blue-600 hover:bg-blue-700 text-white w-full" disabled={isLocked} onClick={()=>onUpdate({ ...workflow, sentToFinance: true })}>
                Send to Finance for reconciliation
              </Button>
            )}
            {workflow.sentToFinance && !workflow.financeReverted && (
              <Button size="sm" variant="outline" className="text-[11px] h-6 border-gray-300 text-gray-700 hover:bg-gray-50 w-full" disabled={isLocked} onClick={()=>onUpdate({ ...workflow, financeReverted: true })}>
                Mark Finance reverted
              </Button>
            )}
            {workflow.financeReverted && (
              <Button size="sm" className="text-[11px] h-6 bg-gray-700 hover:bg-gray-800 text-white w-full" disabled={workflow.receiptIssued || isLocked} onClick={()=>onUpdate({ ...workflow, receiptIssued: true })}>
                {workflow.receiptIssued ? <span className="inline-flex items-center gap-1"><CheckIcon className="w-2.5 h-2.5"/> Receipt Issued</span> : 'Issue Receipt'}
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="text-[11px] text-muted-foreground italic leading-relaxed border-t pt-1.5">Note: Receipt can be issued without waiting for the donor if all information is complete. Toggle "Yes" above to bypass the Finance round-trip.</div>
    </div>
  );
}

/* ============================================================ */
/* TRANSACTION DETAILS TAG — clean header tag for the drawer     */
/* Shows category + status badges + latest status-update note.   */
/* ============================================================ */
function TransactionDetailsTag({ donation, followUp, reconciliation, taxWorkflow }: { donation: Donation; followUp: FollowUpState; reconciliation: ReconciliationState; taxWorkflow: TaxReceiptWorkflow }) {
  const isFP = donation.gatewayStatus === 'Fail' || donation.gatewayStatus === 'Pending' || donation.financeStatus === 'Failed' || donation.financeStatus === 'Pending Finance';
  const isConfirmed = donation.gatewayStatus === 'Pass' && donation.financeStatus === 'Confirmed';
  const step3Approved = reconciliation.steps.find(s => s.id === 3)?.status === 'Approved';
  const step4Resolved = reconciliation.steps.find(s => s.id === 4)?.status === 'Transaction resolved';
  const taxIssued = taxWorkflow.receiptIssued;

  // §Latest status-update note = most recent activity entry OR step 4 notes
  const latestActivity = followUp.activity[followUp.activity.length - 1];
  const step4Notes = reconciliation.steps.find(s => s.id === 4)?.notes;
  const latestNote = latestActivity?.action || step4Notes || 'No status updates yet.';

  let statusBadge: { text: string; cls: string };
  if (donation.lockedRecord) statusBadge = { text: 'Locked', cls: 'bg-gray-100 text-gray-700 border-0' };
  else if (step4Resolved) statusBadge = { text: 'Resolved', cls: 'bg-gray-100 text-gray-700 border-0' };
  else if (taxIssued) statusBadge = { text: 'Receipt Issued', cls: 'bg-blue-100 text-blue-700 border-0' };
  else if (step3Approved) statusBadge = { text: 'Approved — Refund Ready', cls: 'bg-blue-100 text-blue-700 border-0' };
  else if (isConfirmed) statusBadge = { text: 'Confirmed', cls: 'bg-gray-100 text-gray-700 border-0' };
  else if (isFP) statusBadge = { text: 'Processing', cls: 'bg-amber-100 text-amber-700 border-0' };
  else statusBadge = { text: 'Pending', cls: 'bg-gray-100 text-gray-700 border-0' };

  return (
    <div className="border rounded-lg p-2.5 bg-muted/20">
      <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
        <Badge variant="outline" className="text-[11px] border-blue-300 text-blue-700">{donation.category}</Badge>
        <Badge variant="secondary" className={`text-[11px] ${statusBadge.cls}`}>{statusBadge.text}</Badge>
        {donation.isZakat && <Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-700 border-0">Zakat</Badge>}
      </div>
      <div className="text-[11px] text-muted-foreground flex items-start gap-1">
        <span className="font-medium text-foreground flex-shrink-0">Status Update:</span>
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
function CommunicationSection({ donation, reconciliation, isLocked, onLogActivity }: { donation: Donation; reconciliation: ReconciliationState; isLocked: boolean; onLogActivity: (text: string) => void }) {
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
      <div className="text-[11px] font-semibold flex items-center gap-2">Communication</div>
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
/* CASE MANAGEMENT DRAWER — 4-step workflow + simplified tax    */
/* Mobile-friendly: max-w-full on small screens, max-w-2xl on md+ */
/* ============================================================ */
function CaseManagementDrawer({ donation, followUp, reconciliation, taxWorkflow, onUpdate, onUpdateReconciliation, onUpdateTaxWorkflow, onClose, onReassign, onLockRecord, decryptionEnabled, onReleaseDecryption, onRevokeDecryption, onApproveRefund, onIssueReceipt, defaultFocus }: {
  donation: Donation;
  followUp: FollowUpState;
  reconciliation: ReconciliationState;
  taxWorkflow: TaxReceiptWorkflow;
  onUpdate: (updates: Partial<FollowUpState>) => void;
  onUpdateReconciliation: (newState: ReconciliationState) => void;
  onUpdateTaxWorkflow: (w: TaxReceiptWorkflow) => void;
  onClose: () => void;
  onReassign: () => void;
  onLockRecord: () => void;
  decryptionEnabled: boolean;
  onReleaseDecryption: () => void;
  onRevokeDecryption: () => void;
  onApproveRefund: () => void;
  onIssueReceipt: () => void;
  defaultFocus?: 'reconcile' | 'tax' | null;
}) {
  const [localDonation, setLocalDonation] = useState<Donation>(donation);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const isFailOrPending = donation.gatewayStatus === 'Fail' || donation.gatewayStatus === 'Pending' || donation.financeStatus === 'Failed' || donation.financeStatus === 'Pending Finance';
  const isConfirmed = donation.gatewayStatus === 'Pass' && donation.financeStatus === 'Confirmed';
  const isCompleted = donation.gatewayStatus === 'Pass' && donation.financeStatus === 'Confirmed' && !donation.failReason;
  const canLockRecord = (donation.financeStatus === 'Confirmed' || (donation.gatewayStatus === 'Pass' && donation.financeStatus !== 'Failed' && donation.financeStatus !== 'Pending Finance')) && !donation.lockedRecord;
  const isLocked = donation.lockedRecord === true;
  const step3Approved = reconciliation.steps.find(s => s.id === 3)?.status === 'Approved';
  const step4Resolved = reconciliation.steps.find(s => s.id === 4)?.status === 'Transaction resolved';
  const taxReceiptPending = donation.taxExemptionRequested === true && !taxWorkflow.receiptIssued;
  const updateField = (field: keyof Donation, value: string) => {
    if (isLocked) { alert('This record is locked and cannot be amended.'); return; }
    setLocalDonation(prev => ({ ...prev, [field]: value }));
  };

  function logActivityToFollowUp(text: string) {
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    onUpdate({ activity: [...followUp.activity, { id: 'act-'+Date.now()+'-'+Math.random().toString(36).slice(2,6), timestamp: ts, actor: 'admin', action: text }] });
  }

  const statusFlow: FollowUpStatus[] = ['UNASSIGNED','ASSIGNED','IN_PROGRESS','WAITING','RESOLVED','CLOSED'];

  // §Scroll to a section if defaultFocus is set
  const reconcileRef = useRef<HTMLDivElement>(null);
  const taxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (defaultFocus === 'reconcile') setTimeout(()=>reconcileRef.current?.scrollIntoView({behavior:'smooth',block:'start'}), 100);
    if (defaultFocus === 'tax') setTimeout(()=>taxRef.current?.scrollIntoView({behavior:'smooth',block:'start'}), 100);
  }, [defaultFocus]);

  return (
    <div className="fixed inset-0 z-50 flex items-stretch md:items-center justify-center bg-black/40 backdrop-blur-sm md:p-4" onClick={onClose}>
      <div className="bg-white rounded-none md:rounded-xl shadow-2xl w-full max-w-full md:max-w-2xl md:max-h-[85vh] max-h-full overflow-y-auto" onClick={e=>e.stopPropagation()}>
        <div className="p-4 border-b sticky top-0 bg-white z-10 flex items-center justify-between">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold flex items-center gap-2 flex-wrap">Transaction Details{isFailOrPending && <Badge variant="secondary" className="text-[11px] bg-red-100 text-red-700 border-0">Action required</Badge>}{isConfirmed && <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0">Confirmed</Badge>}{step3Approved && <Badge variant="secondary" className="text-[11px] bg-blue-100 text-blue-700 border-0">Refund approved</Badge>}{isLocked && <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0 inline-flex items-center gap-1"><LockIcon className="w-2.5 h-2.5"/> Locked</Badge>}</h3>
            <p className="text-[11px] text-muted-foreground font-mono mt-0.5 truncate">{localDonation.id}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 flex-shrink-0"><CloseIcon className="w-4 h-4"/></button>
        </div>
        <div className="p-4 space-y-4">
          {/* §TRANSACTION DETAILS TAG — header tag with category + status + latest note */}
          <TransactionDetailsTag donation={localDonation} followUp={followUp} reconciliation={reconciliation} taxWorkflow={taxWorkflow}/>

          {/* Payment summary */}
          <div className="border rounded-lg p-3">
            <div className="text-[11px] font-semibold mb-2">Payment</div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
              <div><span className="text-muted-foreground">Amount:</span> <strong>RM {localDonation.amount.toLocaleString()}</strong></div>
              <div><span className="text-muted-foreground">Category:</span> {localDonation.category}</div>
              <div><span className="text-muted-foreground">Gateway:</span> <Badge variant="secondary" className={`text-[11px] ${localDonation.gatewayStatus==='Pass'?'bg-gray-100 text-gray-700':localDonation.gatewayStatus==='Pending'?'bg-amber-100 text-amber-700':'bg-red-100 text-red-700'} border-0`}>{localDonation.gatewayStatus}</Badge></div>
              <div><span className="text-muted-foreground">Finance:</span> <Badge variant="secondary" className={`text-[11px] ${localDonation.financeStatus==='Confirmed'?'bg-gray-100 text-gray-700':localDonation.financeStatus==='Pending Finance'?'bg-amber-100 text-amber-700':localDonation.financeStatus==='Failed'?'bg-red-100 text-red-700':'bg-gray-100 text-gray-700'} border-0`}>{localDonation.financeStatus}</Badge></div>
              <div><span className="text-muted-foreground">Server:</span> <Badge variant="outline" className={`text-[11px] ${localDonation.serverStatus==='Online'?'border-gray-300 text-gray-700':'border-amber-300 text-amber-700'}`}>{localDonation.serverStatus}</Badge></div>
              <div><span className="text-muted-foreground">Method:</span> {localDonation.method}</div>
              <div><span className="text-muted-foreground">Date:</span> {localDonation.date} {localDonation.time}HRS</div>
              {localDonation.failReason && <div className="col-span-2 md:col-span-4"><span className="text-muted-foreground">Fail reason:</span> <span className="text-red-700">{localDonation.failReason}</span></div>}
            </div>
          </div>

          {/* §4-STEP RECONCILIATION WORKFLOW */}
          <div ref={reconcileRef}>
            <ReconciliationWorkflow state={reconciliation} donation={localDonation} onUpdate={onUpdateReconciliation} isLocked={isLocked} onLogActivity={logActivityToFollowUp}/>
          </div>

          {/* COMMUNICATION — email screenshot / finance process page / e-invoice status */}
          <CommunicationSection donation={localDonation} reconciliation={reconciliation} isLocked={isLocked} onLogActivity={logActivityToFollowUp}/>

          {/* FOLLOW-UP section */}
          <div className="border rounded-lg p-3 space-y-2">
            <div className="text-[11px] font-semibold flex items-center gap-2">Follow-up {isFailOrPending && <span className="text-red-600 text-[11px] inline-flex items-center gap-1"><DotIcon className="w-1.5 h-1.5"/> Action required</span>}</div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div><span className="text-muted-foreground">Owner:</span> {followUp.owner || '—'}</div>
              <div><span className="text-muted-foreground">Status:</span> <Badge variant="outline" className={`text-[11px] ${followUp.status==='RESOLVED'||followUp.status==='CLOSED'?'border-gray-300 text-gray-700 bg-gray-50':followUp.status==='OVERDUE'?'border-red-300 text-red-700 bg-red-50':followUp.status==='IN_PROGRESS'?'border-blue-300 text-blue-700 bg-blue-50':followUp.status==='WAITING'?'border-amber-300 text-amber-700 bg-amber-50':followUp.status==='ASSIGNED'?'border-blue-300 text-blue-700 bg-blue-50':'border-gray-300'}`}>{STATUS_LABELS[followUp.status]}</Badge></div>
              <div><span className="text-muted-foreground">Priority:</span> <Badge variant="outline" className={`text-[11px] ${followUp.priority==='urgent'?'border-red-300 text-red-700':followUp.priority==='high'?'border-amber-300 text-amber-700':''}`}>{followUp.priority}</Badge></div>
              <div><span className="text-muted-foreground">Due:</span> {followUp.dueDate || '—'}</div>
              <div className="col-span-2"><span className="text-muted-foreground">Reason:</span> {followUp.reason ? FOLLOWUP_REASON_LABELS[followUp.reason] : '—'}</div>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t">
              <span className="text-[11px] text-muted-foreground">Update Status:</span>
              <select className="h-7 text-[11px] border rounded px-2 bg-white flex-1 min-w-0" value={followUp.status} onChange={e => onUpdate({ status: e.target.value as FollowUpStatus, activity: [...followUp.activity, { id: 'act-'+Date.now(), timestamp: new Date().toLocaleString('en-MY',{hour12:false}), actor: 'admin', action: `Status changed to ${e.target.value}` }] })}>
                {statusFlow.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                <option value="OVERDUE">Overdue</option>
              </select>
              <Button variant="outline" size="sm" className="text-[11px] h-7 flex-shrink-0" onClick={onReassign}>Reassign</Button>
            </div>
          </div>

          {/* §SIMPLIFIED TAX RECEIPT WORKFLOW */}
          <div ref={taxRef}>
            <TaxReceiptWorkflow donation={localDonation} workflow={taxWorkflow} onUpdate={onUpdateTaxWorkflow} isLocked={isLocked}/>
          </div>

          {/* §Record Management (kept outside Details — Move to Record is actionable) */}
          <div className="border rounded-lg p-3 space-y-2">
            <div className="text-[11px] font-semibold flex items-center gap-2">
              Record Management
              {isLocked && <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0"><span className="inline-flex items-center gap-1"><LockIcon className="w-2.5 h-2.5 inline"/> Fixed Record — Locked</span></Badge>}
            </div>
            {isLocked ? (
              <div className="text-[11px] text-muted-foreground leading-relaxed">
                This transaction is a <strong>fixed record</strong> in Record Management and cannot be amended. Locked by <strong>{donation.lockedBy || 'admin'}</strong> on <strong>{donation.lockedAt || '—'}</strong>.
              </div>
            ) : isCompleted ? (
              <div className="text-[11px] text-gray-800 leading-relaxed bg-gray-50/50 border border-gray-200 rounded p-2">
                This transaction is completed and has been automatically verified. No further action needed.
              </div>
            ) : canLockRecord ? (
              <>
                <div className="text-[11px] text-muted-foreground leading-relaxed">
                  Eligible to be pushed to Record Management as a <strong>fixed record</strong>. Once locked, core transaction data is immutable. <strong>Irreversible</strong>.
                </div>
                <Button size="sm" className="text-[11px] h-7 bg-gray-700 hover:bg-gray-800 text-white" onClick={onLockRecord}>
                  <LockIcon className="w-3 h-3 mr-1"/> Move to Record (Lock)
                </Button>
              </>
            ) : (
              <div className="text-[11px] text-muted-foreground leading-relaxed">
                Not yet eligible for Record Management. Reconcile first, then move to record.
              </div>
            )}
          </div>

          {/* DETAILS — collapsed reference material: PII fields, decryption status, activity log, internal note */}
          <div className="border rounded-lg">
            <button className="w-full flex items-center justify-between p-3 text-left" onClick={()=>setDetailsOpen(o=>!o)}>
              <span className="text-[11px] font-semibold flex items-center gap-2">
                Details
                <span className="text-[11px] font-normal text-muted-foreground">PII fields · Decryption status · {followUp.activity.length} activity {followUp.activity.length === 1 ? 'entry' : 'entries'}</span>
              </span>
              <ChevronDownIcon className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${detailsOpen ? 'rotate-180' : ''}`}/>
            </button>
            {detailsOpen && (
              <div className="px-3 pb-3 space-y-3 border-t pt-3">
                {/* Captured PII Fields */}
                <div className="border rounded-lg p-3">
                  <div className="text-[11px] font-semibold mb-2 flex items-center gap-1"><PIIIcon/> Captured Fields from Payment Log</div>
                  <PIIFieldRow label="Donor Name" value={localDonation.donor} maskedValue={maskName(localDonation.donor)} isPII={true} onEdit={v=>updateField('donor',v)} decryptionEnabled={decryptionEnabled} />
                  <PIIFieldRow label="Email" value={localDonation.email} maskedValue={maskEmail(localDonation.email)} isPII={true} onEdit={v=>updateField('email',v)} decryptionEnabled={decryptionEnabled} />
                  <PIIFieldRow label="Phone" value={localDonation.phone} maskedValue={maskPhone(localDonation.phone)} isPII={true} onEdit={v=>updateField('phone',v)} decryptionEnabled={decryptionEnabled} />
                  <PIIFieldRow label="IC / Passport" value={localDonation.icNumber} maskedValue={maskIC(localDonation.icNumber)} isPII={true} onEdit={v=>updateField('icNumber',v)} decryptionEnabled={decryptionEnabled} />
                  <PIIFieldRow label="Address" value={localDonation.address} maskedValue="••••••••••••" isPII={true} onEdit={v=>updateField('address',v)} decryptionEnabled={decryptionEnabled} />
                  <PIIFieldRow label="Amount (RM)" value={String(localDonation.amount)} isPII={false} onEdit={v=>updateField('amount',v)} />
                  <PIIFieldRow label="Receipt" value={localDonation.receipt} isPII={false} onEdit={v=>updateField('receipt',v)} />
                </div>

                {/* DECRYPTION STATUS */}
                <div className="border rounded-lg p-3 space-y-2">
                  <div className="text-[11px] font-semibold flex items-center gap-2">
                    Decryption Status
                    {decryptionEnabled
                      ? <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0 inline-flex items-center gap-1"><UnlockIcon className="w-2.5 h-2.5"/> Released</Badge>
                      : <Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-700 border-0 inline-flex items-center gap-1"><LockIcon className="w-2.5 h-2.5"/> Encrypted</Badge>}
                  </div>
                  <div className="text-[11px] text-muted-foreground leading-relaxed">
                    {decryptionEnabled
                      ? <>Decryption released for this transaction. Executives can reveal real PII values. Revoke to re-mask.</>
                      : <>All PII fields are encrypted. Release decryption to allow executives to view real values for reconciliation.</>}
                  </div>
                  <div className="flex gap-2 pt-1 border-t">
                    {decryptionEnabled ? (
                      <Button size="sm" variant="outline" className="text-[11px] h-7 border-amber-300 text-amber-700 hover:bg-amber-50" onClick={onRevokeDecryption} title="Revoke decryption — re-mask all PII fields">
                        <LockIcon className="w-3 h-3 mr-1"/> Revoke Decryption
                      </Button>
                    ) : (
                      <Button size="sm" className="text-[11px] h-7 bg-blue-600 hover:bg-blue-700 text-white" onClick={onReleaseDecryption} title="Release decryption — allow executives to view real PII values">
                        <UnlockIcon className="w-3 h-3 mr-1"/> Release Decryption
                      </Button>
                    )}
                  </div>
                </div>

                {/* ACTIVITY log */}
                <div className="border rounded-lg p-3 space-y-2">
                  <div className="text-[11px] font-semibold flex items-center justify-between gap-2">
                    <span>Activity</span>
                    <span className="text-[11px] text-muted-foreground font-normal hidden md:inline">Click the pencil icon to amend any note.</span>
                  </div>
                  {followUp.activity.length === 0 ? (
                    <div className="text-[11px] text-muted-foreground">No activity yet.</div>
                  ) : (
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
                  <div className="flex gap-2 pt-2 border-t flex-wrap">
                    <Button variant="outline" size="sm" className="text-[11px] h-7" onClick={()=>onUpdate({activity:[...followUp.activity,{id:'act-'+Date.now(),timestamp:new Date().toLocaleString('en-MY',{hour12:false}),actor:'admin',action:'Note added'}]})}>Add Note</Button>
                    <Button variant="outline" size="sm" className="text-[11px] h-7" onClick={()=>onUpdate({activity:[...followUp.activity,{id:'act-'+Date.now(),timestamp:new Date().toLocaleString('en-MY',{hour12:false}),actor:'admin',action:'Email sent to Finance'}]})}>Send Email</Button>
                  </div>
                </div>

                {/* Internal note */}
                <div className="border rounded-lg p-3 space-y-2">
                  <div className="text-[11px] font-semibold">Internal Note</div>
                  <Textarea value={followUp.internalNote} onChange={e=>onUpdate({internalNote:e.target.value})} className="text-[11px] min-h-[60px]" placeholder="Add internal notes (visible to executives only)..." disabled={isLocked}/>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="p-4 border-t sticky bottom-0 bg-white flex gap-2 items-stretch flex-wrap">
          <Button variant="outline" className="text-[11px] flex-1 min-w-[100px]" onClick={onClose}>Close</Button>
          {isFailOrPending && !isLocked && (
            <div className="flex-1 min-w-[100px] flex flex-col gap-0.5">
              <Button className="text-[11px] bg-gray-700 hover:bg-gray-800 text-white" onClick={()=>{onUpdate({status:'RESOLVED'});onClose();}} title="Closes the follow-up case only — does not change payment/finance status.">Close Follow-up</Button>
              <div className="text-[11px] text-muted-foreground text-center leading-tight">Closes follow-up only — payment/finance unchanged.</div>
            </div>
          )}
          {/* §Step 3 Approved → Refund button (refund cases) */}
          {step3Approved && !step4Resolved && !isLocked && (
            <Button className="text-[11px] flex-1 min-w-[100px] bg-amber-600 hover:bg-amber-700 text-white" onClick={onApproveRefund} title="Refund workflow reached Step 3 (Approved). Process the refund.">
              Refund
            </Button>
          )}
          {/* §Tax receipt pending → Issue Receipt button */}
          {taxReceiptPending && !isLocked && (
            <Button className="text-[11px] flex-1 min-w-[100px] bg-blue-600 hover:bg-blue-700 text-white" onClick={onIssueReceipt} title="Issue the official tax exemption receipt to the donor.">
              Issue Receipt
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* ASSIGN FOLLOW-UP MODAL                                        */
/* ============================================================ */
function AssignFollowUpModal({ selectedCount, onAssign, onClose }: { selectedCount: number; onAssign: (owner: string, priority: FollowUpPriority, reason: FollowUpReason, dueDate: string, note: string) => void; onClose: () => void }) {
  const [owner, setOwner] = useState('');
  const [priority, setPriority] = useState<FollowUpPriority>('high');
  const [reason, setReason] = useState<FollowUpReason>('payment_failure');
  const [dueDate, setDueDate] = useState('18 September 2026');
  const [note, setNote] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
        <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white">
          <h3 className="text-sm font-bold">Assign Follow-up</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1"><CloseIcon className="w-4 h-4"/></button>
        </div>
        <div className="p-4 space-y-3">
          <div className="text-[11px] text-muted-foreground bg-muted/30 p-2 rounded">{selectedCount} transaction{selectedCount===1?'':'s'} selected</div>
          <div>
            <label className="text-[11px] font-medium">Follow-up owner</label>
            <select value={owner} onChange={e=>setOwner(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
              <option value="">Select staff member...</option>
              {STAFF_MEMBERS.map(s => <option key={s.id} value={s.name}>{s.name} — {s.role}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium">Priority</label>
            <div className="flex gap-2 mt-1">
              {(['normal','high','urgent'] as FollowUpPriority[]).map(p => (
                <button key={p} onClick={()=>setPriority(p)} className={`px-3 py-1.5 text-[11px] rounded border ${priority===p?'bg-gray-700 text-white border-gray-700':'hover:bg-muted/50'}`}>{p.charAt(0).toUpperCase()+p.slice(1)}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[11px] font-medium">Follow-up reason</label>
            <select value={reason} onChange={e=>setReason(e.target.value as FollowUpReason)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
              {(Object.keys(FOLLOWUP_REASON_LABELS) as FollowUpReason[]).map(r => <option key={r} value={r}>{FOLLOWUP_REASON_LABELS[r]}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium">Due date</label>
            <Input value={dueDate} onChange={e=>setDueDate(e.target.value)} className="h-9 text-[11px] mt-1" placeholder="e.g. 18 September 2026"/>
          </div>
          <div>
            <label className="text-[11px] font-medium">Internal note</label>
            <Textarea value={note} onChange={e=>setNote(e.target.value)} className="text-[11px] mt-1 min-h-[60px]" placeholder="Add internal note for staff..."/>
          </div>
        </div>
        <div className="p-4 border-t flex gap-2 sticky bottom-0 bg-white">
          <Button variant="outline" className="text-[11px] flex-1" onClick={onClose}>Cancel</Button>
          <Button className="text-[11px] flex-1 bg-gray-700 hover:bg-gray-800 text-white" disabled={!owner} onClick={()=>{onAssign(owner,priority,reason,dueDate,note);onClose();}}>Assign Follow-up</Button>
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
        <div className="p-4 border-b flex items-center justify-between"><h3 className="text-sm font-bold">Reassign Follow-up</h3><button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1"><CloseIcon className="w-4 h-4"/></button></div>
        <div className="p-4 space-y-3">
          <p className="text-[11px] text-muted-foreground">Delegate this follow-up to another staff member to remove it from the current owner's workload.</p>
          <div>
            <label className="text-[11px] font-medium">New owner</label>
            <select value={newOwner} onChange={e=>setNewOwner(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
              <option value="">Select staff member...</option>
              {STAFF_MEMBERS.map(s => <option key={s.id} value={s.name}>{s.name} — {s.role}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium">Note for new owner</label>
            <Textarea value={note} onChange={e=>setNote(e.target.value)} className="text-[11px] mt-1 min-h-[50px]" placeholder="Brief context for the new owner..."/>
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
/* LIVE TRANSACTION MONITOR                                      */
/* ============================================================ */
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

function liveStageBadge(stage: LiveTransaction['stage']) {
  const map = {
    browsing:            { cls:'border-gray-300 text-gray-700 bg-gray-50',           label:'Browsing' },
    amount_selected:     { cls:'border-blue-300 text-blue-700 bg-blue-50',           label:'Amount selected' },
    details_entered:     { cls:'border-blue-300 text-blue-700 bg-blue-50',           label:'Details entered' },
    payment_pending:     { cls:'border-amber-300 text-amber-700 bg-amber-50',        label:'Payment pending' },
    payment_processing:  { cls:'border-blue-300 text-blue-700 bg-blue-50',     label:'Payment processing' },
    completed:           { cls:'border-gray-300 text-gray-700 bg-gray-50',  label:'Completed' },
    failed:              { cls:'border-red-300 text-red-700 bg-red-50',              label:'Failed' },
    abandoned:           { cls:'border-gray-300 text-gray-500 bg-gray-100',          label:'Abandoned' },
  }[stage];
  return <Badge variant="outline" className={`text-[11px] ${map.cls}`}>{map.label}</Badge>;
}

function LiveDot() {
  return <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-500 animate-pulse"/><span className="text-[11px] text-gray-700 font-medium">LIVE</span></span>;
}

function ChatbotPanel({ txn, onAssisted, onDonationAcquired, onClose, delegatedTo }: {
  txn: LiveTransaction; onAssisted: () => void; onDonationAcquired: () => void; onClose: () => void; delegatedTo?: string;
}) {
  const [messages, setMessages] = useState<{role:'staff'|'donor'|'system';text:string;timestamp:string}[]>([
    { role:'system', text:`Chat session started for ${txn.id} (${txn.sessionId})${delegatedTo?` — delegated to ${delegatedTo}`:''}`, timestamp: new Date().toLocaleTimeString('en-MY',{hour12:false}) },
    { role:'donor', text:`Hi, I'm trying to make a donation but the payment page seems stuck. Can you help?`, timestamp: new Date().toLocaleTimeString('en-MY',{hour12:false}) },
  ]);
  const [input, setInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => { chatEndRef.current?.scrollIntoView({behavior:'smooth'}); }, [messages]);
  function send() {
    if (!input.trim()) return;
    const ts = new Date().toLocaleTimeString('en-MY',{hour12:false});
    setMessages(prev => [...prev, {role:'staff', text:input, timestamp:ts}]);
    setInput('');
    setTimeout(() => { setMessages(prev => [...prev, {role:'donor', text:'Thank you! That helped. I will complete the payment now.', timestamp:new Date().toLocaleTimeString('en-MY',{hour12:false})}]); }, 1500);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-stretch md:items-center justify-center bg-black/40 backdrop-blur-sm md:p-4" onClick={onClose}>
      <div className="bg-white rounded-none md:rounded-xl shadow-2xl w-full max-w-full md:max-w-md h-full md:h-[600px] flex flex-col" onClick={e=>e.stopPropagation()}>
        <div className="p-3 border-b bg-gray-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg></div>
            <div className="min-w-0"><div className="text-xs font-bold truncate">Staff Chatbot — Live Assist</div><div className="text-[11px] text-gray-100 truncate">{txn.sessionId} · {txn.donor}{delegatedTo && ` · ${delegatedTo}`}</div></div>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white p-1 flex-shrink-0"><CloseIcon className="w-4 h-4"/></button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-muted/10">
          {messages.map((m,i) => (
            <div key={i} className={`flex ${m.role==='staff'?'justify-end':m.role==='system'?'justify-center':'justify-start'}`}>
              {m.role === 'system' ? <div className="text-[11px] text-muted-foreground italic px-2 py-1">{m.text}</div> : <div className={`max-w-[80%] rounded-lg px-3 py-2 text-[11px] ${m.role==='staff'?'bg-gray-700 text-white':'bg-white border'}`}><div>{m.text}</div><div className={`text-[11px] mt-0.5 ${m.role==='staff'?'text-gray-100':'text-muted-foreground'}`}>{m.timestamp}</div></div>}
            </div>
          ))}
          <div ref={chatEndRef}/>
        </div>
        <div className="p-2 border-t bg-muted/20 flex gap-1 flex-wrap">
          <Button size="sm" variant={txn.assisted?'default':'outline'} className={`text-[11px] h-7 ${txn.assisted?'bg-gray-700 text-white':''}`} onClick={onAssisted} disabled={txn.assisted}>{txn.assisted ? <span className="inline-flex items-center gap-0.5"><CheckIcon className="w-2.5 h-2.5"/> Assisted</span> : 'Mark as Assisted'}</Button>
          <Button size="sm" variant={txn.donationAcquired?'default':'outline'} className={`text-[11px] h-7 ${txn.donationAcquired?'bg-gray-700 text-white':''}`} onClick={onDonationAcquired} disabled={txn.donationAcquired || !txn.assisted}>{txn.donationAcquired ? <span className="inline-flex items-center gap-0.5"><CheckIcon className="w-2.5 h-2.5"/> Donation Acquired</span> : 'Donation Acquired'}</Button>
          {txn.donationAcquired && !txn.receiptIssued && <Button size="sm" variant="outline" className="text-[11px] h-7 border-blue-300 text-blue-700" onClick={()=>alert('Wireframe: Tax receipt issued to donor.')}>Issue Receipt</Button>}
        </div>
        <div className="p-3 border-t">
          <div className="flex gap-2"><Input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder="Type a message to the donor..." className="text-[11px] h-9"/><Button onClick={send} className="bg-gray-700 hover:bg-gray-800 text-white h-9 px-3"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg></Button></div>
          <div className="flex gap-1 mt-2 flex-wrap">{['Payment stuck? Try refreshing the page.', 'Would you like to switch to FPX?', 'I can issue your tax receipt after payment.'].map(q => <button key={q} onClick={()=>setInput(q)} className="text-[11px] px-2 py-1 border rounded-full text-muted-foreground hover:bg-muted/50">{q}</button>)}</div>
        </div>
      </div>
    </div>
  );
}

function LiveDelegateModal({ onDelegate, onClose }: { onDelegate: (staff: string) => void; onClose: () => void }) {
  const [staff, setStaff] = useState('');
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm" onClick={e=>e.stopPropagation()}>
        <div className="p-4 border-b flex items-center justify-between"><h3 className="text-sm font-bold">Delegate to Staff</h3><button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1"><CloseIcon className="w-4 h-4"/></button></div>
        <div className="p-4 space-y-3">
          <p className="text-[11px] text-muted-foreground">Delegate this live transaction to a staff member who can continue the chatbot conversation with the donor.</p>
          <div><label className="text-[11px] font-medium">Assign to</label><select value={staff} onChange={e=>setStaff(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white"><option value="">Select staff member...</option>{STAFF_MEMBERS.map(s => <option key={s.id} value={s.name}>{s.name} — {s.role}</option>)}</select></div>
        </div>
        <div className="p-4 border-t flex gap-2"><Button variant="outline" className="text-[11px] flex-1" onClick={onClose}>Cancel</Button><Button className="text-[11px] flex-1 bg-gray-700 hover:bg-gray-800 text-white" disabled={!staff} onClick={()=>{onDelegate(staff);onClose();}}>Delegate</Button></div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* MANUAL ENTRY MODAL                                            */
/* ============================================================ */
function ManualEntryModal({ onAdd, onClose, ledgerCategories }: { onAdd: (newDonation: Donation, staffName: string) => void; onClose: () => void; ledgerCategories: string[] }) {
  const [donationType, setDonationType] = useState<'campaign' | 'zakat'>('campaign');
  const [staffName, setStaffName] = useState('');
  const [donorName, setDonorName] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Scholarships');
  const [campaign, setCampaign] = useState('');
  const [method, setMethod] = useState('FPX');
  const [donorTypeCode, setDonorTypeCode] = useState<'ALM' | 'IDV' | 'LOC' | 'STA' | 'FCY' | 'GOV'>('IDV');
  const [isRecurring, setIsRecurring] = useState(false);
  const [taxExemptionRequested, setTaxExemptionRequested] = useState(false);
  const [note, setNote] = useState('');
  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  const timeStr = `${String(today.getHours()).padStart(2,'0')}${String(today.getMinutes()).padStart(2,'0')}`;

  function handleAdd() {
    const txnType = donationType === 'zakat' ? 'ZKT' : 'TXN';
    const seq = Math.floor(Math.random() * 90000) + 10000;
    const newId = txnId(dateStr, timeStr, txnType, donorTypeCode, seq);
    const newDonation: Donation = {
      id: newId,
      donor: donorName,
      email: donorEmail,
      phone: donorPhone,
      icNumber: '',
      address: '',
      amount: Number(amount) || 0,
      category: category,
      campaign: campaign || (donationType === 'zakat' ? `Zakat — ${category}` : `${category} donation`),
      date: dateStr,
      time: timeStr,
      txnType: txnType as 'TXN' | 'ZKT',
      donorTypeCode,
      gatewayStatus: 'Pass',
      financeStatus: 'Confirmed',
      method,
      tier: 'P70',
      receipt: `RCP-${today.getFullYear()}-${String(seq).padStart(5,'0')}`,
      isZakat: donationType === 'zakat',
      serverStatus: 'Online',
      isRecurring,
      taxExemptionRequested,
    };
    onAdd(newDonation, staffName);
    onClose();
  }

  const availableCategories = ledgerCategories.filter(c => c !== 'Zakat');

  return (
    <div className="fixed inset-0 z-50 flex items-stretch md:items-center justify-center bg-black/40 backdrop-blur-sm md:p-4" onClick={onClose}>
      <div className="bg-white rounded-none md:rounded-xl shadow-2xl w-full max-w-full md:max-w-lg max-h-full md:max-h-[85vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
        <div className="p-4 border-b sticky top-0 bg-white z-10 flex items-center justify-between">
          <h3 className="text-sm font-bold">Add Manual Donation</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1"><CloseIcon className="w-4 h-4"/></button>
        </div>
        <div className="p-4 space-y-3">
          <p className="text-[11px] text-muted-foreground">Record a new donation manually. The new transaction will appear at the top of the ledger.</p>
          <div>
            <label className="text-[11px] font-medium">Donation Type</label>
            <div className="flex gap-2 mt-1">
              <button onClick={()=>setDonationType('campaign')} className={`px-3 py-1.5 text-[11px] rounded border ${donationType==='campaign'?'bg-gray-700 text-white border-gray-700':'hover:bg-muted/50'}`}>Campaign Donation</button>
              <button onClick={()=>setDonationType('zakat')} className={`px-3 py-1.5 text-[11px] rounded border ${donationType==='zakat'?'bg-amber-600 text-white border-amber-600':'hover:bg-muted/50'}`}>Zakat Payment</button>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-medium">Recorded by (Staff) <span className="text-red-500">*</span></label>
            <select value={staffName} onChange={e=>setStaffName(e.target.value)} className="w-full h-9 text-[11px] border rounded-md px-2 mt-1 bg-white">
              <option value="">Select staff member...</option>
              {STAFF_MEMBERS.map(s => <option key={s.id} value={s.name}>{s.name} — {s.role}</option>)}
            </select>
          </div>
          <div className="border rounded-lg p-2 space-y-2 bg-muted/10">
            <div className="text-[11px] font-semibold text-muted-foreground uppercase">Donor Details</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-muted-foreground">Donor Name <span className="text-red-500">*</span></label>
                <Input value={donorName} onChange={e=>setDonorName(e.target.value)} className="h-8 text-[11px] mt-0.5" placeholder="e.g. Ahmad bin Ismail"/>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Donor Type</label>
                <select value={donorTypeCode} onChange={e=>setDonorTypeCode(e.target.value as any)} className="w-full h-8 text-[11px] border rounded px-1 mt-0.5 bg-white">
                  <option value="IDV">IDV — Individual</option>
                  <option value="ALM">ALM — Alumni</option>
                  <option value="LOC">LOC — Local Company</option>
                  <option value="STA">STA — State</option>
                  <option value="FCY">FCY — Foreign Company</option>
                  <option value="GOV">GOV — Government body</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Email</label>
                <Input value={donorEmail} onChange={e=>setDonorEmail(e.target.value)} className="h-8 text-[11px] mt-0.5" placeholder="donor@example.com"/>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Phone</label>
                <Input value={donorPhone} onChange={e=>setDonorPhone(e.target.value)} className="h-8 text-[11px] mt-0.5" placeholder="+6012-345-6789"/>
              </div>
            </div>
          </div>
          <div className="border rounded-lg p-2 space-y-2 bg-muted/10">
            <div className="text-[11px] font-semibold text-muted-foreground uppercase">Donation Details</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-muted-foreground">Amount (RM) <span className="text-red-500">*</span></label>
                <Input type="number" value={amount} onChange={e=>setAmount(e.target.value)} className="h-8 text-[11px] mt-0.5" placeholder="e.g. 5000"/>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Payment Method</label>
                <select value={method} onChange={e=>setMethod(e.target.value)} className="w-full h-8 text-[11px] border rounded px-1 mt-0.5 bg-white">
                  <option value="FPX">FPX</option>
                  <option value="Card">Credit/Debit Card</option>
                  <option value="TnG">Touch'n Go</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Setel">Setel</option>
                  <option value="Standing Instructions">Standing Instructions</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Category</label>
                <select value={category} onChange={e=>setCategory(e.target.value)} className="w-full h-8 text-[11px] border rounded px-1 mt-0.5 bg-white">
                  {availableCategories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Campaign Name</label>
                <Input value={campaign} onChange={e=>setCampaign(e.target.value)} className="h-8 text-[11px] mt-0.5" placeholder="e.g. Digital Futures Scholarship"/>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-1 flex-wrap">
              <label className="text-[11px] text-muted-foreground flex items-center gap-1"><input type="checkbox" checked={isRecurring} onChange={e=>setIsRecurring(e.target.checked)} className="w-3 h-3 accent-gray-700"/> Recurring donor</label>
              <label className="text-[11px] text-muted-foreground flex items-center gap-1"><input type="checkbox" checked={taxExemptionRequested} onChange={e=>setTaxExemptionRequested(e.target.checked)} className="w-3 h-3 accent-gray-700"/> Tax exemption requested</label>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-medium">Internal Note (optional)</label>
            <Textarea value={note} onChange={e=>setNote(e.target.value)} className="text-[11px] mt-1 min-h-[40px]" placeholder="Add internal note for this manual donation..."/>
          </div>
          <div className="p-2 bg-muted/20 rounded-lg text-[11px] text-muted-foreground">
            <strong>Preview:</strong> {txnId(dateStr, timeStr, donationType === 'zakat' ? 'ZKT' : 'TXN', donorTypeCode, 12345)} (actual sequence number auto-generated)
          </div>
        </div>
        <div className="p-4 border-t sticky bottom-0 bg-white flex gap-2">
          <Button variant="outline" className="text-[11px] flex-1" onClick={onClose}>Cancel</Button>
          <Button className="text-[11px] flex-1 bg-gray-700 hover:bg-gray-800 text-white" disabled={!staffName || !donorName || !amount} onClick={handleAdd}>Add Donation</Button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================ */
/* MAIN COMPONENT                                                */
/* ============================================================ */
export function WFDonationLedger() {
  const [topTab, setTopTab] = useState<'current' | 'record' | 'live' | 'followups'>('current');
  const [visibleTabs, setVisibleTabs] = useState<Set<'live' | 'followups'>>(new Set(['live', 'followups']));
  const [tabsMenuOpen, setTabsMenuOpen] = useState(false);
  const [showAuditLog, setShowAuditLog] = useState(false);
  const tabsMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => { function h(e:MouseEvent){ if(tabsMenuRef.current && !tabsMenuRef.current.contains(e.target as Node)) setTabsMenuOpen(false); } document.addEventListener('mousedown',h); return ()=>document.removeEventListener('mousedown',h); }, []);

  const [donations, setDonations] = useState<Donation[]>(DONATIONS_SEED);

  const [timeFilter, setTimeFilter] = useState<'current' | 'past'>('current');
  const [yearFilter, setYearFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [selectedCatFilters, setSelectedCatFilters] = useState<string[]>([]);
  const [categoryFilterOpen, setCategoryFilterOpen] = useState(false);
  const categoryFilterRef = useRef<HTMLDivElement>(null);
  useEffect(() => { function h(e:MouseEvent){ if(categoryFilterRef.current && !categoryFilterRef.current.contains(e.target as Node)) setCategoryFilterOpen(false); } document.addEventListener('mousedown',h); return ()=>document.removeEventListener('mousedown',h); }, []);
  const [search, setSearch] = useState('');
  const [viewAll, setViewAll] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showRefund, setShowRefund] = useState(false);
  const [refundTxnId, setRefundTxnId] = useState<string | null>(null);
  const [encryptMode, setEncryptMode] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  useEffect(() => { function h(e:MouseEvent){ if(exportRef.current && !exportRef.current.contains(e.target as Node)) setExportOpen(false); } document.addEventListener('mousedown',h); return ()=>document.removeEventListener('mousedown',h); }, []);
  const [sortBy, setSortBy] = useState<'latest' | 'priority'>('priority');
  const [showAffectedOnly, setShowAffectedOnly] = useState(false);
  const [taskFilter, setTaskFilter] = useState<string | null>(null);
  const [caseTxnId, setCaseTxnId] = useState<string | null>(null);
  const [caseFocus, setCaseFocus] = useState<'reconcile' | 'tax' | null>(null);
  const [reassignTxnId, setReassignTxnId] = useState<string | null>(null);
  const [followUpStates, setFollowUpStates] = useState<Record<string, FollowUpState>>({});
  const [reconciliationStates, setReconciliationStates] = useState<Record<string, ReconciliationState>>({});
  const [taxWorkflows, setTaxWorkflows] = useState<Record<string, TaxReceiptWorkflow>>({});
  const [lockedRecords, setLockedRecords] = useState<Record<string, {lockedAt: string; lockedBy: string}>>({});
  const [selectedTxnIds, setSelectedTxnIds] = useState<Set<string>>(new Set());
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [decryptionReleased, setDecryptionReleased] = useState<Record<string, boolean>>({});
  const [showManualEntryModal, setShowManualEntryModal] = useState(false);
  const [liveTxns, setLiveTxns] = useState<LiveTransaction[]>(SAMPLE_LIVE_TXNS);
  const [liveFilter, setLiveFilter] = useState<'all' | 'active' | 'needs_nudge' | 'completed'>('all');
  const [liveChatTxnId, setLiveChatTxnId] = useState<string | null>(null);
  const [liveDelegateTxnId, setLiveDelegateTxnId] = useState<string | null>(null);
  // §Ledger of Record (LOR) — Year + search filters for locked records
  const [lorYearFilter, setLorYearFilter] = useState<string>('all');
  const [lorSearch, setLorSearch] = useState('');
  // §Admin dashboard merge — collapsible rows in the Campaign Performance
  // table + collapsible Channel Attribution sidebar.
  const [expandedCampaign, setExpandedCampaign] = useState<string | null>(null);
  const [channelsOpen, setChannelsOpen] = useState(true);

  useEffect(() => {
    if (topTab !== 'live') return;
    const interval = setInterval(() => {
      setLiveTxns(prev => prev.map(t => {
        if (t.stage === 'completed' || t.stage === 'failed' || t.stage === 'abandoned') return t;
        const newIdle = t.secondsIdle + 5;
        return { ...t, secondsIdle: newIdle, lastActivity: `${newIdle} seconds ago`, needsNudge: newIdle > 60 && !t.chatbotOffered };
      }));
    }, 5000);
    return () => clearInterval(interval);
  }, [topTab]);
  function updateLiveTxn(id: string, updates: Partial<LiveTransaction>) { setLiveTxns(prev => prev.map(t => t.id === id ? {...t, ...updates} : t)); }

  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [ledgerCategories, setLedgerCategories] = useState<string[]>(DEFAULT_LEDGER_CATEGORIES);
  const [adminUptime, setAdminUptime] = useState<any>(null);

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
    try { const r = sessionStorage.getItem('admin_uptime_status'); if(r){const d=JSON.parse(r); if(d&&d.services) setAdminUptime(d);} } catch(e){}
  }, []);

  useEffect(() => { setViewAll(false); setCurrentPage(1); }, [timeFilter, yearFilter, monthFilter, selectedCatFilters, search, showAffectedOnly, sortBy, taskFilter, topTab, lorYearFilter, lorSearch]);

  function logAction(action: AuditLogEntry['action'], recordCount: number) { setAuditLog(prev => [{id:'log-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),timestamp:new Date().toLocaleString('en-MY',{hour12:false}),action,user:'admin@utp.edu.my',recordCount},...prev].slice(0,50)); }
  function toggleEncrypt() { setEncryptMode(prev => { const n=!prev; logAction(n?'encrypt':'decrypt',sortedFiltered.length); return n; }); }
  function handleExport(format:'csv'|'pdf'|'pii') {
    if (format === 'pii') {
      if (encryptMode) { alert('Cannot export full PII details while data is encrypted. Disable encryption (Decrypt toggle) first.'); setExportOpen(false); return; }
      if (!confirm('WARNING: This export contains unmasked PII data. Action will be logged. Continue?')) { setExportOpen(false); return; }
      logAction('export_pii', sortedFiltered.length);
      setExportOpen(false);
      alert(`Wireframe: Full PII export triggered for ${sortedFiltered.length} donations. Action logged.`);
      return;
    }
    logAction(format==='csv'?'export_csv':'export_pdf',sortedFiltered.length);
    setExportOpen(false);
    alert(`Wireframe: ${format.toUpperCase()} export triggered for ${sortedFiltered.length} donations. Action logged.`);
  }

  const baseFiltered = donations.filter(d => {
    const year=Number(d.date.split('-')[0]); const month=Number(d.date.split('-')[1])-1;
    if(timeFilter==='current'){if(year!==2026)return false; if(d.financeStatus==='Refunded')return false;} else {if(year>=2026)return false;}
    if(timeFilter==='past'&&yearFilter!=='all'&&String(year)!==yearFilter) return false;
    if(monthFilter!=='all'&&String(month)!==monthFilter) return false;
    if(selectedCatFilters.length>0){const hz=selectedCatFilters.includes('Zakat');const nc=selectedCatFilters.filter(c=>c!=='Zakat');if(hz&&d.isZakat){}else if(nc.length>0){if(!nc.includes(d.category))return false; if(d.isZakat&&!hz)return false;}else{if(!d.isZakat)return false;}}
    if(search){const q=search.toLowerCase();const hay=`${d.id} ${d.donor} ${d.email} ${d.campaign} ${d.receipt}`.toLowerCase();if(!hay.includes(q))return false;}
    if(showAffectedOnly){if(d.gatewayStatus!=='Fail'&&d.serverStatus==='Online')return false;}
    return true;
  });

  const taskFiltered = baseFiltered.filter(d => {
    if (!taskFilter) return true;
    if (taskFilter === 'pending') return d.gatewayStatus === 'Pending' || d.financeStatus === 'Pending Finance';
    if (taskFilter === 'failed') return d.gatewayStatus === 'Fail' || d.financeStatus === 'Failed';
    if (taskFilter === 'affected') return d.gatewayStatus === 'Fail' || d.serverStatus !== 'Online';
    if (taskFilter === 'fixed') return !!lockedRecords[d.id];
    if (taskFilter === 'live') return false; // task filter for live is on Live tab only
    return true;
  });

  const sortedFiltered = [...taskFiltered].sort((a,b) => {
    if(sortBy==='priority'){const prio=(d:Donation)=>{if(d.gatewayStatus==='Fail'||d.financeStatus==='Failed')return 0;if(d.gatewayStatus==='Pending'||d.financeStatus==='Pending Finance')return 1;if(d.financeStatus==='Refunded')return 3;return 2;};const pa=prio(a),pb=prio(b);if(pa!==pb)return pa-pb;}
    const dtA=`${a.date}T${a.time}`;const dtB=`${b.date}T${b.time}`;return dtB<dtA?-1:dtB>dtA?1:0;
  });

  const totalPages = Math.ceil(sortedFiltered.length / PAGE_SIZE);
  const visible = viewAll ? sortedFiltered : sortedFiltered.slice((currentPage-1)*PAGE_SIZE, currentPage*PAGE_SIZE);
  const showPagination = !viewAll && totalPages > 1;

  const lockedDonations = donations.filter(d => !!lockedRecords[d.id]);
  // §LOR: filter locked donations by year + search query for the LOR tab
  const lockedDonationsFiltered = lockedDonations.filter(d => {
    if (lorYearFilter !== 'all' && String(Number(d.date.split('-')[0])) !== lorYearFilter) return false;
    if (lorSearch) {
      const q = lorSearch.toLowerCase();
      const hay = `${d.id} ${d.donor} ${d.email ?? ''} ${d.campaign} ${d.receipt} ${d.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // §Task sidebar counts — including Live (active sessions) per user spec.
  const allCurrent = donations.filter(d => Number(d.date.split('-')[0])===2026);
  const pendingCount = allCurrent.filter(d => d.gatewayStatus==='Pending'||d.financeStatus==='Pending Finance').length;
  const failedCount = allCurrent.filter(d => d.gatewayStatus==='Fail'||d.financeStatus==='Failed').length;
  const affectedCount = donations.filter(d => d.gatewayStatus==='Fail'||d.serverStatus!=='Online').length;
  const openFollowUps = Object.values(followUpStates).filter(f => f.status==='UNASSIGNED'||f.status==='ASSIGNED'||f.status==='IN_PROGRESS'||f.status==='WAITING').length;
  const taxReceiptsPending = allCurrent.filter(d => d.gatewayStatus==='Pass'&&d.financeStatus==='Confirmed').filter(d => {const tw=taxWorkflows[d.id];return d.taxExemptionRequested && (!tw || !tw.receiptIssued);}).length;
  const fixedCount = Object.keys(lockedRecords).length;
  const liveActiveCount = liveTxns.filter(t => !['completed','failed','abandoned'].includes(t.stage)).length;

  const selectedDonationRaw = caseTxnId ? donations.find(d => d.id===caseTxnId) : null;
  const selectedDonation = selectedDonationRaw ? {...selectedDonationRaw, lockedRecord: !!lockedRecords[selectedDonationRaw.id], lockedAt: lockedRecords[selectedDonationRaw.id]?.lockedAt, lockedBy: lockedRecords[selectedDonationRaw.id]?.lockedBy} : null;
  const reassignDonation = reassignTxnId ? donations.find(d => d.id===reassignTxnId) : null;
  const selectedFollowUp = caseTxnId ? (followUpStates[caseTxnId] ?? {status:'UNASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]}) : null;
  const selectedReconciliation = caseTxnId ? (reconciliationStates[caseTxnId] ?? { steps: DEFAULT_RECONCILIATION_STEPS.map(s => ({...s})) }) : null;
  const selectedTaxWorkflow = caseTxnId ? (taxWorkflows[caseTxnId] ?? { receiptEmailedToUs: false, sentToFinance: false, financeReverted: false, receiptIssued: false }) : null;
  const refundDonation = refundTxnId ? donations.find(d => d.id === refundTxnId) : null;

  function updateFollowUp(txnId: string, updates: Partial<FollowUpState>) {
    if (lockedRecords[txnId] && !('activity' in updates && Object.keys(updates).length === 1)) {
      alert('This record is locked and cannot be amended.');
      return;
    }
    setFollowUpStates(prev => ({...prev, [txnId]: {...(prev[txnId] ?? {status:'UNASSIGNED',priority:'normal',owner:'',reason:'payment_failure',dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]}), ...updates}}));
  }
  function updateReconciliation(txnId: string, newState: ReconciliationState) {
    setReconciliationStates(prev => ({...prev, [txnId]: newState}));
  }
  function updateTaxWorkflow(txnId: string, w: TaxReceiptWorkflow) {
    setTaxWorkflows(prev => ({...prev, [txnId]: w}));
  }
  function isFailOrPending(d: Donation) { return d.gatewayStatus==='Fail'||d.gatewayStatus==='Pending'||d.financeStatus==='Failed'||d.financeStatus==='Pending Finance'; }

  function lockRecord(txnId: string) {
    if (lockedRecords[txnId]) { alert('This record is already locked.'); return; }
    if (!confirm('Push this transaction to Record Management as a fixed record? This action is IRREVERSIBLE — the core transaction data will become immutable.')) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setLockedRecords(prev => ({...prev, [txnId]: {lockedAt: ts, lockedBy: 'admin@utp.edu.my'}}));
    logAction('lock_record', 1);
    setFollowUpStates(prev => {
      const existing = prev[txnId] ?? {status:'UNASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]};
      return {...prev, [txnId]: {...existing, activity: [...existing.activity, {id:'act-'+Date.now(), timestamp:ts, actor:'admin', action:'Record locked — pushed to Record Management as fixed record'}]}};
    });
    alert('Wireframe: Transaction pushed to Record Management. Core data is now immutable.');
  }

  function bulkAssign(owner: string, priority: FollowUpPriority, reason: FollowUpReason, dueDate: string, note: string) {
    setFollowUpStates(prev => {
      const next = {...prev};
      const ts = new Date().toLocaleString('en-MY',{hour12:false});
      selectedTxnIds.forEach(id => {
        const existing = next[id] ?? {status:'UNASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]};
        next[id] = {
          ...existing,
          status: 'ASSIGNED',
          priority,
          owner,
          reason,
          dueDate,
          internalNote: note,
          activity: [...existing.activity, {id:'act-'+Date.now()+'-'+Math.random().toString(36).slice(2,6), timestamp:ts, actor:owner, action:`Assigned to ${owner}`}],
        };
      });
      return next;
    });
    alert(`Wireframe: Assigned ${selectedTxnIds.size} transaction(s) to ${owner}.`);
    setSelectedTxnIds(new Set());
  }

  function reassignFollowUp(txnId: string, newOwner: string, note: string) {
    setFollowUpStates(prev => {
      const ts = new Date().toLocaleString('en-MY',{hour12:false});
      const existing = prev[txnId] ?? {status:'ASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]};
      return {...prev, [txnId]: {...existing, owner: newOwner, status:'ASSIGNED', activity:[...existing.activity, {id:'act-'+Date.now(), timestamp:ts, actor:newOwner, action:`Reassigned to ${newOwner}${note?` — ${note}`:''}`}]}};
    });
    alert(`Wireframe: Reassigned transaction to ${newOwner}.`);
  }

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
    // §LOR filters are also cleared so "Reset to all" is the single global reset.
    setLorYearFilter('all');
    setLorSearch('');
  }

  const hasActiveFilters = timeFilter !== 'current' || yearFilter !== 'all' || monthFilter !== 'all' || selectedCatFilters.length > 0 || search !== '' || showAffectedOnly || sortBy !== 'priority' || taskFilter !== null || lorYearFilter !== 'all' || lorSearch !== '';

  function addManualDonation(newDonation: Donation, staffName: string) {
    setDonations(prev => [newDonation, ...prev]);
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setFollowUpStates(prev => ({
      ...prev,
      [newDonation.id]: {
        status: 'CLOSED' as FollowUpStatus,
        priority: 'normal' as FollowUpPriority,
        owner: staffName,
        reason: 'donor_query' as FollowUpReason,
        dueDate: '',
        internalNote: `Manual donation added by ${staffName}`,
        contacted: false,
        contactedDate: '',
        adminNotes: '',
        taxExemptionRequested: newDonation.taxExemptionRequested ?? false,
        taxReceiptEmailedToUs: false,
        activity: [{id:'act-'+Date.now(), timestamp:ts, actor:staffName, action:`Manual donation added by ${staffName}`}],
      },
    }));
    logAction('lock_record', 1);
    alert(`Wireframe: Manual donation added.\nTXN ID: ${newDonation.id}\nAmount: RM ${newDonation.amount.toLocaleString()}\nStaff: ${staffName}`);
  }

  function bulkFinalise() {
    if (selectedTxnIds.size === 0) return;
    if (!confirm(`Push ${selectedTxnIds.size} transaction(s) to Record Management as fixed records? This action is IRREVERSIBLE.`)) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setLockedRecords(prev => {
      const next = {...prev};
      selectedTxnIds.forEach(id => { next[id] = {lockedAt: ts, lockedBy: 'admin@utp.edu.my'}; });
      return next;
    });
    logAction('lock_record', selectedTxnIds.size);
    alert(`Wireframe: ${selectedTxnIds.size} transaction(s) pushed to Record Management as fixed records.`);
    setSelectedTxnIds(new Set());
  }

  function bulkPullBack() {
    const lockedSelected = Array.from(selectedTxnIds).filter(id => lockedRecords[id]);
    if (lockedSelected.length === 0) { alert('No locked records selected. Select locked records to pull back.'); return; }
    if (!confirm(`Pull back ${lockedSelected.length} locked record(s) to main record for reconciliation?`)) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setLockedRecords(prev => {
      const next = {...prev};
      lockedSelected.forEach(id => { delete next[id]; });
      return next;
    });
    setFollowUpStates(prev => {
      const next = {...prev};
      lockedSelected.forEach(id => {
        if (next[id]) {
          next[id] = {...next[id], status: 'IN_PROGRESS' as FollowUpStatus, activity: [...next[id].activity, {id:'act-'+Date.now(), timestamp:ts, actor:'admin', action:'Pulled back to main record for reconciliation'}]};
        }
      });
      return next;
    });
    alert(`Wireframe: ${lockedSelected.length} record(s) pulled back to main record for reconciliation.`);
    setSelectedTxnIds(new Set());
  }

  function releaseDecryptionSingle(txnId: string) {
    if (decryptionReleased[txnId]) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setDecryptionReleased(prev => ({...prev, [txnId]: true}));
    setFollowUpStates(prev => {
      const existing = prev[txnId] ?? {status:'UNASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]};
      return {...prev, [txnId]: {...existing, activity: [...existing.activity, {id:'act-'+Date.now()+'-'+Math.random().toString(36).slice(2,6), timestamp:ts, actor:'admin', action:'Decryption released by admin — PII can be unencrypted'}]}};
    });
    logAction('release_decryption', 1);
  }
  function revokeDecryptionSingle(txnId: string) {
    if (!decryptionReleased[txnId]) return;
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setDecryptionReleased(prev => ({...prev, [txnId]: false}));
    setFollowUpStates(prev => {
      const existing = prev[txnId] ?? {status:'UNASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]};
      return {...prev, [txnId]: {...existing, activity: [...existing.activity, {id:'act-'+Date.now()+'-'+Math.random().toString(36).slice(2,6), timestamp:ts, actor:'admin', action:'Decryption revoked by admin — PII re-masked'}]}};
    });
    logAction('revoke_decryption', 1);
  }

  /* §Process refund — callable when reconciliation Step 3 = Approved.
     Advances Step 4 status to 'Transaction resolved' + marks follow-up as
     RESOLVED. Mirrors the staff dashboard's processRefund function. */
  function processRefund(txnId: string) {
    const rec = reconciliationStates[txnId];
    if (!rec) { alert('Open the reconciliation workflow for this transaction first.'); return; }
    const step3 = rec.steps.find(s => s.id === 3);
    if (!step3 || step3.status !== 'Approved') { alert('Refund can only be processed after Step 3 (Approved) reaches Approved status.'); return; }
    if (!confirm('Process refund for this transaction? Finance and staff will be notified, and the transaction will be marked as resolved.')) return;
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
    setFollowUpStates(prev => {
      const existing = prev[txnId] ?? {status:'UNASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]};
      return {...prev, [txnId]: {...existing, status: 'RESOLVED' as FollowUpStatus, activity: [...existing.activity, {id:'act-'+Date.now(), timestamp:ts, actor:'admin', action:'Refund processed — Finance and staff notified, transaction resolved'}]}};
    });
    logAction('refund_processed', 1);
    alert('Wireframe: Refund processed. Finance + staff notified. Transaction marked as resolved.');
    setRefundTxnId(null);
    setShowRefund(false);
  }

  /* §Issue tax receipt — sets workflow.receiptIssued = true + logs. */
  function issueReceipt(txnId: string) {
    const tw = taxWorkflows[txnId] ?? { receiptEmailedToUs: false, sentToFinance: false, financeReverted: false, receiptIssued: false };
    setTaxWorkflows(prev => ({...prev, [txnId]: { ...tw, receiptIssued: true }}));
    const ts = new Date().toLocaleString('en-MY',{hour12:false});
    setFollowUpStates(prev => {
      const existing = prev[txnId] ?? {status:'UNASSIGNED' as FollowUpStatus,priority:'normal' as FollowUpPriority,owner:'',reason:'payment_failure' as FollowUpReason,dueDate:'',internalNote:'',contacted:false,contactedDate:'',adminNotes:'',taxExemptionRequested:false,taxReceiptEmailedToUs:false,activity:[]};
      return {...prev, [txnId]: {...existing, activity: [...existing.activity, {id:'act-'+Date.now(), timestamp:ts, actor:'admin', action:'Tax receipt issued to donor'}]}};
    });
    logAction('issue_receipt', 1);
    alert('Wireframe: Tax receipt issued to donor. Transaction marked as resolved.');
    setCaseTxnId(null);
  }

  /* §Open case drawer — sets the focus to a particular section so the
     drawer scrolls to it on open (e.g., 'reconcile' for failed txns,
     'tax' for tax-receipt-pending txns). */
  function openCase(txnId: string, focus?: 'reconcile' | 'tax') {
    setCaseTxnId(txnId);
    setCaseFocus(focus ?? null);
  }

  const encryptCount = auditLog.filter(e=>e.action==='encrypt').length;
  const decryptCount = auditLog.filter(e=>e.action==='decrypt').length;
  const exportCsvCount = auditLog.filter(e=>e.action==='export_csv').length;
  const exportPdfCount = auditLog.filter(e=>e.action==='export_pdf').length;
  const exportPiiCount = auditLog.filter(e=>e.action==='export_pii').length;
  const releaseDecryptionCount = auditLog.filter(e=>e.action==='release_decryption').length;
  const revokeDecryptionCount = auditLog.filter(e=>e.action==='revoke_decryption').length;
  const refundProcessedCount = auditLog.filter(e=>e.action==='refund_processed').length;
  const issueReceiptCount = auditLog.filter(e=>e.action==='issue_receipt').length;

  const taxRequestedCount = donations.filter(d => d.taxExemptionRequested).length;
  const taxIssuedCount = Object.values(taxWorkflows).filter(w => w.receiptIssued).length;

  /* §Task sidebar items — including Live (active live sessions) per user spec */
  const taskItems: TaskItem[] = [
    { key: 'pending', label: 'Pending', count: pendingCount, color: 'text-amber-600', bgColor: 'bg-amber-100', borderColor: 'border-amber-300', onClick: () => { setTopTab('current'); resetFilters(); setTimeFilter('current'); setSortBy('priority'); setTaskFilter('pending'); } },
    { key: 'failed', label: 'Failed', count: failedCount, color: 'text-red-600', bgColor: 'bg-red-100', borderColor: 'border-red-300', onClick: () => { setTopTab('current'); resetFilters(); setTimeFilter('current'); setSortBy('priority'); setTaskFilter('failed'); } },
    { key: 'affected', label: 'Affected', count: affectedCount, color: 'text-red-600', bgColor: 'bg-red-100', borderColor: 'border-red-300', onClick: () => { setTopTab('current'); resetFilters(); setShowAffectedOnly(true); setTaskFilter('affected'); setTimeout(()=>{ document.getElementById('ledger-table')?.scrollIntoView({behavior:'smooth',block:'start'}); }, 100); } },
    { key: 'followups', label: 'Follow-ups', count: openFollowUps, color: 'text-blue-600', bgColor: 'bg-blue-100', borderColor: 'border-blue-300', onClick: () => { setTopTab('followups'); setTaskFilter(null); } },
    { key: 'tax', label: 'Tax pending', count: taxReceiptsPending, color: 'text-blue-600', bgColor: 'bg-blue-100', borderColor: 'border-blue-300', onClick: () => { setTopTab('followups'); setTaskFilter(null); } },
    { key: 'fixed', label: 'Fixed', count: fixedCount, color: 'text-gray-700', bgColor: 'bg-gray-100', borderColor: 'border-gray-300', onClick: () => { setTopTab('record'); setTaskFilter(null); } },
    { key: 'live', label: 'Live', count: liveActiveCount, color: 'text-gray-700', bgColor: 'bg-gray-100', borderColor: 'border-gray-300', onClick: () => { setTopTab('live'); setTaskFilter(null); } },
  ];

  const showSidebar = topTab === 'current' || topTab === 'record' || topTab === 'followups';

  return (
    <div className="space-y-4">
      {/* HEADER + toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">Fund-Raising Ledger {topTab==='live' && <LiveDot/>}</h2>
        <Badge variant="secondary" className="text-xs hidden md:inline">DP003 · GC005 · GC012 · GC014 · GC015 · GC017</Badge>
        <div className="ml-auto flex items-center gap-2">
          {hasActiveFilters && (
            <Button variant="outline" size="sm" className="text-[11px] h-8" onClick={resetFilters} title="Clear all filters and return to the default view">
              <svg className="w-3 h-3 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              Reset to all
            </Button>
          )}
          <Button size="sm" className="text-[11px] h-8 bg-blue-600 hover:bg-blue-700 text-white" onClick={()=>setShowManualEntryModal(true)} title="Add a new donation manually">
            <svg className="w-3 h-3 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Donation
          </Button>
          {/* §Gear/settings button — moved to FAR RIGHT of the header bar (was
              previously in the tab bar where it got covered by the sidebar +
              filter card). Dropdown exposes tab show/hide + Audit Log. */}
          <div className="relative flex-shrink-0" ref={tabsMenuRef}>
            <Button variant="outline" size="sm" className="text-[11px] h-8" onClick={()=>setTabsMenuOpen(o=>!o)} title="Manage tabs + Audit Log">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              <ChevronDownIcon className="w-3 h-3 ml-0.5"/>
            </Button>
            {tabsMenuOpen && (
              <div className="absolute right-0 top-full mt-1 z-50 w-56 border rounded-md bg-white shadow-lg p-2 space-y-1">
                <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide px-1 pb-1 border-b">Tabs & Audit Log</div>
                <div className="flex items-center gap-2 px-2 py-1 text-[11px] text-muted-foreground">
                  <input type="checkbox" checked disabled className="w-3 h-3 accent-gray-700"/>
                  <span className="flex-1">Current Ledger <span className="text-[11px]">(always)</span></span>
                </div>
                <div className="flex items-center gap-2 px-2 py-1 text-[11px] text-muted-foreground">
                  <input type="checkbox" checked disabled className="w-3 h-3 accent-gray-700"/>
                  <span className="flex-1">Ledger of Record (LOR) <span className="text-[11px]">(always)</span></span>
                </div>
                {/* §Live is no longer a toggleable tab — it's always accessible
                    via the "Live Monitor (N)" button on the right side of the
                    tab bar. Removed from the gear dropdown per spec. */}
                <div className="border-t my-0.5"/>
                <div className="flex items-center gap-2 px-2 py-1 text-[11px] text-muted-foreground">
                  <input type="checkbox" checked disabled className="w-3 h-3 accent-gray-700"/>
                  <span className="flex-1">Live Monitor <span className="text-[11px]">(always — button)</span></span>
                </div>
                {(['followups'] as const).map(t => (
                  <label key={t} className="flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[11px] hover:bg-muted/50">
                    <input type="checkbox" checked={visibleTabs.has(t)} onChange={e=>{ setVisibleTabs(prev=>{ const next=new Set(prev); if(e.target.checked) next.add(t); else next.delete(t); return next; }); if(topTab===t && !e.target.checked) setTopTab('current'); }} className="w-3 h-3 accent-gray-700"/>
                    <span className="flex-1">{t === 'followups' ? 'Follow-up' : 'Live'}</span>
                  </label>
                ))}
                <div className="border-t my-0.5"/>
                <button onClick={()=>{ setShowAuditLog(true); setTabsMenuOpen(false); }} className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-[11px] hover:bg-muted/50 text-left">
                  <FileTextIcon className="w-3.5 h-3.5"/>
                  <span className="flex-1">Show Audit Log</span>
                  <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0">{auditLog.length}</Badge>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* UPTIME STATUS BAR */}
      <UptimeBar adminUptime={adminUptime} affectedCount={affectedCount} onViewAffected={()=>{ setTopTab('current'); resetFilters(); setShowAffectedOnly(true); setTaskFilter('affected'); setTimeout(()=>{ document.getElementById('ledger-table')?.scrollIntoView({behavior:'smooth',block:'start'}); }, 100); }} />

      {/* ============================================================ */}
      {/* ADMIN DASHBOARD MERGE — KPI tiles + Campaign Performance      */}
      {/* table + Channel Attribution sidebar. Always visible above    */}
      {/* the tabs per spec (Task 6).                                  */}
      {/* ============================================================ */}

      {/* A. KPI TILES */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {LEDGER_KPI_TILES.map(tile => (
          <Card key={tile.label} className="border-dashed">
            <CardContent className="p-4">
              <div className="text-[10px] text-muted-foreground">{tile.label}</div>
              <div className="text-xl font-bold text-foreground">{tile.value}</div>
              {tile.progress !== undefined ? (
                <Progress value={tile.progress} className="h-1.5 mt-2"/>
              ) : (
                tile.sub && <div className={`text-[9px] ${tile.subCls || 'text-muted-foreground'}`}>{tile.sub}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* B + C. Campaign Performance Management table + Channel Attribution sidebar */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* B. Campaign Performance Management — full width (2 of 3 columns) */}
        <div className="md:col-span-2">
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <CardTitle className="text-sm">Campaign Performance Management</CardTitle>
                  <p className="text-[10px] text-muted-foreground">GC012 — Progress-to-goal, donor acquisition/retention, source attribution, gift-size trends, time-to-goal projection</p>
                </div>
                <Badge variant="outline" className="text-[9px]">Appendix C Table</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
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
                          <tr className={`border-b hover:bg-muted/20 cursor-pointer ${isExpanded ? 'bg-muted/30' : ''}`} onClick={()=>setExpandedCampaign(isExpanded ? null : c.id)} title={isExpanded ? 'Click to collapse details' : 'Click to expand donor acquisition / retention / source attribution'}>
                            <td className="p-2 text-center">
                              <svg className={`w-3 h-3 text-muted-foreground transition-transform inline ${isExpanded ? 'rotate-90' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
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
                                  {/* Donor acquisition */}
                                  <div className="border rounded p-2 bg-white">
                                    <div className="font-semibold text-muted-foreground uppercase mb-1.5">Donor Acquisition</div>
                                    <div className="space-y-1">
                                      <div className="flex justify-between"><span className="text-muted-foreground">New donors</span><span className="font-semibold text-emerald-600">{c.acquisition.newDonors}</span></div>
                                      <div className="flex justify-between"><span className="text-muted-foreground">Returning donors</span><span className="font-semibold">{c.acquisition.returningDonors}</span></div>
                                      <div className="flex justify-between"><span className="text-muted-foreground">Churn rate</span><span className="font-semibold text-amber-700">{c.acquisition.churnRate}</span></div>
                                    </div>
                                  </div>
                                  {/* Retention */}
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
                                  {/* Source attribution */}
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
          </Card>
        </div>

        {/* C. Channel / Source Attribution — collapsible sidebar (1 of 3 columns) */}
        <div>
          <Card className="border-dashed">
            <CardContent className="p-0">
              <button type="button" onClick={()=>setChannelsOpen(o=>!o)} className="w-full flex items-center justify-between p-3 hover:bg-muted/30" title={channelsOpen ? 'Collapse channel attribution' : 'Expand channel attribution'}>
                <div>
                  <h4 className="text-xs font-semibold">Channel / Source Attribution</h4>
                  <p className="text-[9px] text-muted-foreground">GC012 — Which page, email, or campaign drove the gift</p>
                </div>
                <ChevronDownIcon className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${channelsOpen ? 'rotate-180' : ''}`}/>
              </button>
              {channelsOpen && (
                <div className="px-3 pb-3 space-y-2 border-t pt-3">
                  {LEDGER_CHANNELS.map(ch => (
                    <div key={ch.channel} className="flex items-center gap-2">
                      <span className="text-[10px] w-32 truncate">{ch.channel}</span>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${ch.pct}%` }}/></div>
                      <span className="text-[9px] text-muted-foreground w-8 text-right">{ch.pct}%</span>
                    </div>
                  ))}
                  <Separator className="my-2"/>
                  <div className="text-[9px] text-muted-foreground leading-relaxed">
                    Aggregated across all campaigns. Click a campaign row in the table to see per-campaign source attribution.
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* TABS — below the uptime bar.
          §Restructured per spec: Current Ledger | Ledger of Record (LOR) |
          Follow-up. Live is no longer a main tab — it's accessible via the
          "Live Monitor (N)" button on the right side of the tab bar. */}
      <div className="flex items-center gap-2 border-b overflow-x-auto">
        <button onClick={()=>{setTopTab('current'); setTaskFilter(null);}} className={`px-4 py-2 text-[11px] font-medium border-b-2 transition-colors whitespace-nowrap ${topTab==='current'?'border-gray-700 text-gray-700':'border-transparent text-muted-foreground hover:text-foreground'}`}>
          <ClipboardIcon className="w-3.5 h-3.5 inline mr-1 -mt-0.5"/> Current Ledger
          <Badge variant="secondary" className={`ml-1.5 text-[11px] ${topTab==='current'?'bg-gray-100 text-gray-700':'bg-muted'}`}>{donations.filter(d => Number(d.date.split('-')[0])===2026 && d.financeStatus!=='Refunded').length}</Badge>
        </button>
        <button onClick={()=>{setTopTab('record'); setTaskFilter(null);}} className={`px-4 py-2 text-[11px] font-medium border-b-2 transition-colors whitespace-nowrap ${topTab==='record'?'border-gray-700 text-gray-700':'border-transparent text-muted-foreground hover:text-foreground'}`}>
          <LockIcon className="w-3.5 h-3.5 inline mr-1 -mt-0.5"/> Ledger of Record (LOR)
          <Badge variant="secondary" className={`ml-1.5 text-[11px] ${topTab==='record'?'bg-gray-100 text-gray-700':'bg-muted'}`}>{fixedCount}</Badge>
        </button>
        {visibleTabs.has('followups') && (
          <button onClick={()=>{setTopTab('followups'); setTaskFilter(null);}} className={`px-4 py-2 text-[11px] font-medium border-b-2 transition-colors whitespace-nowrap ${topTab==='followups'?'border-gray-700 text-gray-700':'border-transparent text-muted-foreground hover:text-foreground'}`}>
            <BellIcon className="w-3.5 h-3.5 inline mr-1 -mt-0.5"/> Follow-up
            <Badge variant="secondary" className={`ml-1.5 text-[11px] ${topTab==='followups'?'bg-gray-100 text-gray-700':'bg-muted'}`}>{openFollowUps}</Badge>
          </button>
        )}
        {/* §Live Monitor button — replaces the old Live main tab. Pushed to
            the right side of the tab bar with ml-auto. Clicking opens the live
            transaction monitor view (topTab='live'). */}
        <button onClick={()=>setTopTab('live')} className={`ml-auto px-3 py-1.5 my-1 text-[11px] font-medium border rounded-md inline-flex items-center gap-1.5 hover:bg-muted/30 whitespace-nowrap ${topTab==='live'?'bg-blue-50 border-blue-300 text-blue-700':'border-gray-300 text-gray-700'}`} title="Open the live transaction monitor">
          <BroadcastIcon className="w-3.5 h-3.5"/>
          Live Monitor
          <Badge variant="secondary" className={`text-[11px] border-0 ${liveActiveCount>0?'bg-amber-100 text-amber-700':'bg-gray-100 text-gray-700'}`}>{liveActiveCount}</Badge>
        </button>
      </div>

      {/* MAIN CONTENT — sidebar + main area. Mobile: stacked (sidebar above), md+: side-by-side */}
      <div className="flex flex-col md:flex-row gap-4">
        {showSidebar && <TaskSidebar items={taskItems} activeFilter={taskFilter}/>}

        <div className="flex-1 min-w-0 space-y-4">
          {/* ============================================================ */}
          {/* CURRENT LEDGER TAB                                            */}
          {/* ============================================================ */}
          {topTab === 'current' && (
            <>
              {/* FILTER CARD */}
              <Card className="border-dashed">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <CardTitle className="text-sm">Filter Donations</CardTitle>
                      <p className="text-[11px] text-muted-foreground">Filter by time, category, and search.</p>
                    </div>
                    {/* §Single filter-status badge — replaces the old red "Filtered:"
                        banner + "Task filter active:" notification. Click the small
                        Clear button to drop just the active task/affected filter. */}
                    {(showAffectedOnly || taskFilter) && (
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-amber-50 border border-amber-200 rounded-md text-[11px] text-amber-800">
                        <AlertTriangleIcon className="w-3 h-3"/>
                        <span><strong>Active filter:</strong> {showAffectedOnly ? 'Affected only' : taskFilter === 'pending' ? 'Pending only' : taskFilter === 'failed' ? 'Failed only' : taskFilter === 'affected' ? 'Affected only' : taskFilter ? `${taskFilter} only` : ''}</span>
                        <button onClick={()=>{ setShowAffectedOnly(false); setTaskFilter(null); }} className="ml-1 text-amber-700 underline font-medium hover:text-amber-900" title="Clear the active task/affected filter">
                          <span className="inline-flex items-center gap-0.5">Clear <CloseIcon className="w-2.5 h-2.5"/></span>
                        </button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="relative" ref={categoryFilterRef}>
                      <button onClick={()=>setCategoryFilterOpen(o=>!o)} className={`px-2.5 py-1 rounded-md text-[11px] border transition-colors inline-flex items-center gap-1 ${categoryFilterOpen||selectedCatFilters.length>0?'bg-gray-50 border-gray-400 text-gray-700':'hover:bg-muted/50'}`} title="Filter by one or more categories">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
                        Filter
                        {selectedCatFilters.length>0?<span className="ml-1 inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-gray-700 text-white text-[11px] font-bold">{selectedCatFilters.length}</span>:<span className="ml-1 text-[11px] text-muted-foreground normal-case">All</span>}
                        <ChevronDownIcon className={`w-2.5 h-2.5 transition-transform ${categoryFilterOpen?'rotate-180':''}`}/>
                      </button>
                      {categoryFilterOpen && (
                        <div className="absolute left-0 top-full mt-1 z-50 w-56 border rounded-md bg-white shadow-lg p-2 space-y-1">
                          <div className="flex items-center justify-between px-1 pb-1 border-b"><span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Filter by category</span><button onClick={()=>setSelectedCatFilters([])} className="text-[11px] text-blue-600 underline">Clear</button></div>
                          <div className="max-h-56 overflow-y-auto space-y-0.5">
                            <label className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[11px] hover:bg-muted/50 ${selectedCatFilters.length===0?'bg-gray-50 font-medium':''}`}><input type="checkbox" checked={selectedCatFilters.length===0} onChange={()=>setSelectedCatFilters([])} className="w-3 h-3 accent-gray-700"/><span className="flex-1">All Categories</span>{selectedCatFilters.length===0&&<span className="text-[11px] text-gray-700">default</span>}</label>
                            <div className="border-t my-0.5"/>
                            {ledgerCategories.map(cat => <label key={cat} className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[11px] hover:bg-muted/50 ${selectedCatFilters.includes(cat)?'bg-gray-50':''}`}><input type="checkbox" checked={selectedCatFilters.includes(cat)} onChange={()=>setSelectedCatFilters(prev=>prev.includes(cat)?prev.filter(x=>x!==cat):[...prev,cat])} className="w-3 h-3 accent-gray-700"/><span className="flex-1">{cat}</span>{cat==='Zakat'&&<span className="text-[11px] text-amber-600">tag</span>}</label>)}
                          </div>
                        </div>
                      )}
                    </div>
                    {ledgerCategories.map(cat => <button key={cat} onClick={()=>setSelectedCatFilters(prev=>prev.length===1&&prev[0]===cat?[]:[cat])} className={`px-2.5 py-1 rounded-md text-[11px] border transition-colors ${selectedCatFilters.includes(cat)?'bg-gray-700 text-white border-gray-700':cat==='Zakat'?'hover:bg-amber-50 border-amber-300 text-amber-700':'hover:bg-muted/50'}`}>{cat}</button>)}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex border rounded-md overflow-hidden">
                      <button onClick={()=>setTimeFilter('current')} className={`px-3 py-1.5 text-[11px] transition-colors ${timeFilter==='current'?'bg-gray-700 text-white font-medium':'bg-white text-muted-foreground hover:bg-muted/50'}`}>Current</button>
                      <button onClick={()=>setTimeFilter('past')} className={`px-3 py-1.5 text-[11px] transition-colors border-l ${timeFilter==='past'?'bg-gray-700 text-white font-medium':'bg-white text-muted-foreground hover:bg-muted/50'}`}>Past</button>
                    </div>
                    {timeFilter==='past' && <select value={yearFilter} onChange={e=>setYearFilter(e.target.value)} className="h-7 text-[11px] border rounded-md px-2 bg-white"><option value="all">All Years</option>{AVAILABLE_YEARS.filter(y=>Number(y)<2026).slice(0,5).map(y=><option key={y} value={y}>{y}</option>)}</select>}
                    {timeFilter==='past' && <select value={monthFilter} onChange={e=>setMonthFilter(e.target.value)} className="h-7 text-[11px] border rounded-md px-2 bg-white"><option value="all">All Months</option>{MONTH_NAMES.map((m,i)=><option key={i} value={String(i)}>{m}</option>)}</select>}
                    <select value={sortBy} onChange={e=>setSortBy(e.target.value as 'latest'|'priority')} className="h-7 text-[11px] border rounded-md px-2 bg-white" title="Sort order"><option value="priority">Priority (Fail/Pending first)</option><option value="latest">Latest transaction</option></select>
                    <div className="relative flex-1 min-w-[120px]"><svg className="w-3.5 h-3.5 text-muted-foreground absolute left-2 top-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg><Input type="text" value={search} onChange={e=>setSearch(e.target.value)} className="h-7 text-[11px] pl-7" placeholder="Search TXN ID, donor, email, campaign, receipt..."/></div>
                    {sortedFiltered.length > 6 && <button onClick={()=>setViewAll(v=>!v)} className="px-2.5 py-1 h-7 rounded-md text-[11px] border border-gray-300 text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1 font-medium">{viewAll?'View less':'View more'}<ChevronDownIcon className={`w-2.5 h-2.5 transition-transform ${viewAll?'rotate-180':''}`}/></button>}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button onClick={toggleEncrypt} className={`px-2.5 py-1 h-7 rounded-md text-[11px] border inline-flex items-center gap-1 font-medium transition-colors ${encryptMode?'bg-amber-100 border-amber-400 text-amber-700':'bg-gray-100 border-gray-400 text-gray-700'}`} title={encryptMode?'Donor names + emails are masked. Click to decrypt.':'Donor names + emails are visible. Click to encrypt.'}><LockIcon className="w-3 h-3"/>{encryptMode?'Decrypt':'Encrypt'}</button>
                    <div className="relative" ref={exportRef}>
                      <button onClick={()=>setExportOpen(o=>!o)} className="px-2.5 py-1 h-7 rounded-md text-[11px] border border-blue-300 text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1 font-medium" title="Export filtered donations"><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>Export<ChevronDownIcon className={`w-2.5 h-2.5 transition-transform ${exportOpen?'rotate-180':''}`}/></button>
                      {exportOpen && (
                        <div className="absolute right-0 top-full mt-1 z-50 w-56 border rounded-md bg-white shadow-lg p-1 space-y-0.5">
                          <button onClick={()=>handleExport('csv')} className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-[11px] hover:bg-muted/50 text-left"><svg className="w-3 h-3 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg><span className="flex-1">Export as CSV</span><span className="text-[11px] text-muted-foreground">{sortedFiltered.length} rows</span></button>
                          <button onClick={()=>handleExport('pdf')} className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-[11px] hover:bg-muted/50 text-left"><svg className="w-3 h-3 text-red-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg><span className="flex-1">Export as PDF</span><span className="text-[11px] text-muted-foreground">{sortedFiltered.length} rows</span></button>
                          <div className="border-t my-0.5"/>
                          <button onClick={()=>handleExport('pii')} disabled={encryptMode} className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-[11px] text-left ${encryptMode?'opacity-50 cursor-not-allowed':'hover:bg-red-50 text-red-700'}`} title={encryptMode?'Disable encryption (Decrypt toggle) first to enable full PII export':''}>
                            <svg className="w-3 h-3 text-red-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                            <span className="flex-1">Export full PII details <span className="text-[11px] text-muted-foreground">(admin only)</span></span>
                          </button>
                          {encryptMode && <div className="px-2 py-1 text-[11px] text-amber-700 bg-amber-50 rounded">Disable encryption (Decrypt toggle) to enable PII export.</div>}
                          {!encryptMode && <div className="px-2 py-1 text-[11px] text-red-700 bg-red-50 rounded">This export contains unmasked PII data. Action will be logged.</div>}
                        </div>
                      )}
                    </div>
                    <span className="ml-auto text-[11px] text-muted-foreground hidden md:inline">{encryptMode?'PII encrypted':'PII visible'} · Sort: {sortBy==='priority'?'Priority':'Latest'} · Tax: {taxRequestedCount} requested, {taxIssuedCount} issued</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t">
                    <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Active filters:</span>
                    <Badge variant="secondary" className="text-[11px] bg-blue-100 text-blue-700 border-0">{timeFilter==='current'?'Current':'Past'}</Badge>
                    {timeFilter==='past'&&yearFilter!=='all'&&<Badge variant="secondary" className="text-[11px] bg-blue-100 text-blue-700 border-0">Year: {yearFilter}</Badge>}
                    {monthFilter!=='all'&&<Badge variant="secondary" className="text-[11px] bg-blue-100 text-blue-700 border-0">Month: {MONTH_NAMES[Number(monthFilter)]}</Badge>}
                    {selectedCatFilters.length>0?selectedCatFilters.map(cat=><Badge key={cat} variant="secondary" className={`text-[11px] border-0 ${cat==='Zakat'?'bg-amber-100 text-amber-700':'bg-gray-100 text-gray-700'}`}>{cat}</Badge>):<Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0">All Categories</Badge>}
                    {search&&<Badge variant="secondary" className="text-[11px] bg-gray-200 text-gray-700 border-0">Search: &quot;{search}&quot;</Badge>}
                    {encryptMode&&<Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-700 border-0">PII Encrypted</Badge>}
                    {showAffectedOnly&&<Badge variant="secondary" className="text-[11px] bg-red-100 text-red-700 border-0">Affected Only</Badge>}
                    {taskFilter&&<Badge variant="secondary" className="text-[11px] bg-blue-100 text-blue-700 border-0">Task: {taskFilter}</Badge>}
                    <span className="ml-auto text-[11px] text-muted-foreground">{sortedFiltered.length} matching donations</span>
                  </div>
                </CardContent>
              </Card>

              {/* BULK-SELECT BANNER */}
              {selectedTxnIds.size > 0 && (
                <div className="p-2 bg-gray-50 border border-gray-200 rounded-lg flex items-center gap-2 text-[11px] text-gray-800 flex-wrap">
                  <Badge variant="secondary" className="text-[11px] bg-gray-700 text-white border-0">{selectedTxnIds.size} selected</Badge>
                  <Button size="sm" className="text-[11px] h-7 bg-gray-700 hover:bg-gray-800 text-white" onClick={()=>setShowAssignModal(true)}>Assign Follow-up</Button>
                  <Button size="sm" className="text-[11px] h-7 bg-blue-600 hover:bg-blue-700 text-white" onClick={bulkFinalise} title="Push selected transactions to Record Management as fixed records (lock)">
                    <LockIcon className="w-3 h-3 mr-1"/> Finalise (Lock)
                  </Button>
                  <Button size="sm" variant="outline" className="text-[11px] h-7 border-amber-300 text-amber-700 hover:bg-amber-50" onClick={bulkPullBack} title="Pull back locked records to main record for reconciliation (unlock)">
                    <UnlockIcon className="w-3 h-3 mr-1"/> Pull back (Unlock)
                  </Button>
                  <Button size="sm" variant="outline" className="text-[11px] h-7 ml-auto" onClick={()=>setSelectedTxnIds(new Set())}>Clear selection</Button>
                </div>
              )}

              {/* LEDGER TABLE — 7-column redesign (per user spec).
                  §Gateway + Finance merged into one stacked "Payment" cell.
                  §Owner + Tax status merged into the Transaction cell.
                  §Category/Campaign shown as small text inside Transaction cell. */}
              <Card className="border-dashed" id="ledger-table">
                <CardContent className="p-0">
                  {sortedFiltered.length === 0 ? (
                    <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">No donations found matching your filters.</div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-[11px] min-w-[820px]">
                          <thead>
                            <tr className="border-b bg-muted/30">
                              <th className="p-2 w-8">
                                <input type="checkbox" checked={visible.length>0 && visible.filter(d=>!lockedRecords[d.id]).every(d=>selectedTxnIds.has(d.id)) && visible.some(d=>!lockedRecords[d.id])} onChange={e=>{const next=new Set(selectedTxnIds); if(e.target.checked){visible.forEach(d=>{if(!lockedRecords[d.id])next.add(d.id);});} else {visible.forEach(d=>next.delete(d.id));} setSelectedTxnIds(next);}} className="w-3 h-3 accent-gray-700" title="Select all unlocked rows on this page"/>
                              </th>
                              <th className="text-left p-2 font-medium">Transaction</th>
                              <th className="text-right p-2 font-medium">Amount (RM)</th>
                              <th className="text-left p-2 font-medium">Payment</th>
                              <th className="text-center p-2 font-medium">Date/Time</th>
                              <th className="text-center p-2 font-medium">Status</th>
                              <th className="text-center p-2 font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {visible.map(d => {
                              const fu = followUpStates[d.id];
                              const rec = reconciliationStates[d.id];
                              const isFP = isFailOrPending(d);
                              const isConf = d.gatewayStatus==='Pass' && d.financeStatus==='Confirmed';
                              const isLocked = !!lockedRecords[d.id];
                              const step3Approved = rec?.steps.find(s => s.id === 3)?.status === 'Approved';
                              const step4Resolved = rec?.steps.find(s => s.id === 4)?.status === 'Transaction resolved';
                              const taxPending = d.taxExemptionRequested === true && !(taxWorkflows[d.id]?.receiptIssued);
                              return (
                                <tr key={d.id} className={`border-b hover:bg-muted/20 ${isFP?'bg-red-50/20':''} ${fu?.status==='RESOLVED'||fu?.status==='CLOSED'||step4Resolved?'bg-gray-50/20':''} ${isLocked?'bg-gray-50/10':''}`}>
                                  <td className="p-2"><input type="checkbox" checked={selectedTxnIds.has(d.id)} disabled={isLocked} onChange={e=>{const next=new Set(selectedTxnIds); if(e.target.checked)next.add(d.id); else next.delete(d.id); setSelectedTxnIds(next);}} className="w-3 h-3 accent-gray-700" title={isLocked?'Record is locked — cannot be selected for bulk actions':''}/></td>
                                  {/* Transaction cell — merged: ID + donor + donor type + zakat + recurring + decryption + owner + tax status + category/campaign */}
                                  <td className="p-2">
                                    <div className="flex items-center gap-1 flex-wrap">
                                      <span className="font-mono text-[11px]">{d.id}</span>
                                      {isLocked && <span title="Fixed Record — Locked" className="text-gray-700 inline-flex"><LockIcon className="w-3 h-3"/></span>}
                                      {decryptionReleased[d.id] ? <span title="Decryption released" className="text-cyan-600 inline-flex"><UnlockIcon className="w-2.5 h-2.5"/></span> : <span title="Decryption not released by admin" className="text-muted-foreground inline-flex"><LockIcon className="w-2.5 h-2.5"/></span>}
                                      {d.isZakat && <Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-700 border-0">ZKT</Badge>}
                                      <DonorTypeBadge code={d.donorTypeCode}/>
                                      {d.isRecurring && <RecurringIcon/>}
                                      <TaxIcon requested={d.taxExemptionRequested ?? false} issued={taxWorkflows[d.id]?.receiptIssued ?? false}/>
                                    </div>
                                    <div className="flex items-center gap-1 mt-0.5 text-[11px]">
                                      <PIIIcon/>
                                      <span className="font-medium">{encryptMode ? maskName(d.donor) : d.donor}</span>
                                    </div>
                                    <div className="text-[11px] text-muted-foreground mt-0.5 truncate max-w-[260px]" title={`${d.category} · ${d.campaign}`}>{d.category} · {d.campaign}</div>
                                    <div className="text-[11px] text-muted-foreground mt-0.5">Owner: {fu?.owner || <span className="italic">Unassigned</span>}</div>
                                  </td>
                                  <td className="p-2 text-right font-semibold align-top">{d.amount.toLocaleString()}</td>
                                  {/* Payment cell — merged: Gateway + Finance stacked */}
                                  <td className="p-2 align-top">
                                    <div className="flex flex-col gap-1">
                                      <Badge variant="secondary" className={`text-[11px] w-fit border-0 ${d.gatewayStatus==='Pass'?'bg-gray-100 text-gray-700':d.gatewayStatus==='Pending'?'bg-amber-100 text-amber-700':'bg-red-100 text-red-700'}`} title="Gateway status">GW · {d.gatewayStatus}</Badge>
                                      <Badge variant="secondary" className={`text-[11px] w-fit border-0 ${d.financeStatus==='Confirmed'?'bg-gray-100 text-gray-700':d.financeStatus==='Pending Finance'?'bg-amber-100 text-amber-700':d.financeStatus==='Failed'?'bg-red-100 text-red-700':'bg-gray-200 text-gray-600'}`} title="Finance status">Fin · {d.financeStatus==='Pending Finance'?'Pending':d.financeStatus}</Badge>
                                    </div>
                                  </td>
                                  <td className="p-2 text-center text-[11px] align-top">{d.date}<br/>{d.time}HRS</td>
                                  <td className="p-2 text-center align-top">
                                    {isFP ? (
                                      <Badge variant="outline" className={`text-[11px] ${fu?.status==='RESOLVED'?'border-gray-300 text-gray-700 bg-gray-50':fu?.status==='CLOSED'?'border-gray-300 text-gray-700 bg-gray-50':fu?.status==='IN_PROGRESS'?'border-blue-300 text-blue-700 bg-blue-50':fu?.status==='WAITING'?'border-amber-300 text-amber-700 bg-amber-50':fu?.status==='OVERDUE'?'border-red-300 text-red-700 bg-red-50':fu?.status==='ASSIGNED'?'border-blue-300 text-blue-700 bg-blue-50':'border-red-300 text-red-700 bg-red-50'}`}>{fu?STATUS_LABELS[fu.status]:'Unassigned'}</Badge>
                                    ) : isConf ? (
                                      <Badge variant="outline" className={`text-[11px] ${taxWorkflows[d.id]?.receiptIssued?'border-gray-300 text-gray-700 bg-gray-50':d.taxExemptionRequested?'border-amber-300 text-amber-700 bg-amber-50':'border-gray-300 text-gray-500'}`}>{taxWorkflows[d.id]?.receiptIssued?'Receipt done':d.taxExemptionRequested?'Receipt pending':'—'}</Badge>
                                    ) : <span className="text-muted-foreground text-[11px]">—</span>}
                                  </td>
                                  <td className="p-2 text-center align-top">
                                    {/* §Status-reflective action buttons:
                                        - Locked: "Locked" with lock icon (no action)
                                        - Successful (Pass + Confirmed): "Move to Record" → opens drawer at reconcile section, allows admin to lock the record
                                        - Failed/Pending (not yet step3Approved): "Reconcile" → opens drawer at Step 1
                                        - Step 3 Approved (refund): "Refund" → opens refund modal
                                        - Tax receipt pending (no step3Approved): "Issue Receipt" → opens drawer at tax section */}
                                    <div className="flex items-center justify-center gap-1 flex-wrap">
                                      {isLocked && (
                                        <Button variant="ghost" size="sm" disabled className="text-[11px] h-7 px-2 text-muted-foreground cursor-not-allowed" title="Record is locked — fixed record in Record Management">
                                          <LockIcon className="w-2.5 h-2.5 mr-0.5 inline"/> Locked
                                        </Button>
                                      )}
                                      {!isLocked && isConf && !step3Approved && !taxPending && (
                                        <Button variant="ghost" size="sm" className="text-[11px] h-7 px-2 text-gray-700 font-medium" onClick={()=>openCase(d.id, 'reconcile')} title="Move this transaction to permanent Record Management as a fixed record.">
                                          Move to Record
                                        </Button>
                                      )}
                                      {!isLocked && isFP && !step3Approved && (
                                        <Button variant="ghost" size="sm" className={`text-[11px] h-7 px-2 ${fu?.status==='RESOLVED'||fu?.status==='CLOSED'?'text-gray-700':'text-red-600 font-medium'}`} onClick={()=>openCase(d.id, 'reconcile')} title="Open the Case Management drawer at Step 1 of the reconciliation workflow.">
                                          {fu?.status==='RESOLVED'||fu?.status==='CLOSED'?'Resolved':'Reconcile'}
                                        </Button>
                                      )}
                                      {!isLocked && step3Approved && !step4Resolved && (
                                        <Button variant="ghost" size="sm" className="text-[11px] h-7 px-2 text-amber-700 font-medium" onClick={()=>{ setRefundTxnId(d.id); setShowRefund(true); }} title="Reconciliation Step 3 (Approved) reached — process refund">
                                          Refund
                                        </Button>
                                      )}
                                      {!isLocked && taxPending && !step3Approved && (
                                        <Button variant="ghost" size="sm" className="text-[11px] h-7 px-2 text-blue-700 font-medium" onClick={()=>openCase(d.id, 'tax')} title="Issue the official tax exemption receipt to the donor.">
                                          Issue Receipt
                                        </Button>
                                      )}
                                      {!isLocked && !isFP && !isConf && !step3Approved && (
                                        <Button variant="ghost" size="sm" className="text-[11px] h-7 px-2" onClick={()=>openCase(d.id, 'reconcile')} title="Open the Case Management drawer for this transaction.">
                                          View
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
                      <div className="p-2 border-t flex items-center justify-between gap-2 flex-wrap">
                        <p className="text-[11px] text-muted-foreground">
                          Showing {visible.length} of {sortedFiltered.length} matching donations.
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
                            <button onClick={()=>setViewAll(true)} className="px-2 py-1 text-[11px] border border-gray-300 text-gray-700 rounded hover:bg-gray-50 ml-2" title="Show all on one page">View all</button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {/* ============================================================ */}
          {/* LEDGER OF RECORD (LOR) TAB — was Record (Reconciled)          */}
          {/* §Renamed per spec. Year filter dropdown + search bar added    */}
          {/* at the top so admins can find locked records by year/query.   */}
          {/* ============================================================ */}
          {topTab === 'record' && (
            <>
              <Card className="border-dashed border-gray-200 bg-gray-50/20">
                <CardContent className="p-3 space-y-3">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    <strong>Ledger of Record (LOR):</strong> All transactions pushed to Record Management as fixed records. Immutable — core data cannot be amended. Select rows + <strong>Pull back (Unlock)</strong> to unlock for further reconciliation.
                  </p>
                  {/* §LOR filters: Year dropdown + search bar */}
                  <div className="flex items-center gap-2 flex-wrap pt-2 border-t">
                    <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">LOR Filters:</span>
                    <select value={lorYearFilter} onChange={e=>setLorYearFilter(e.target.value)} className="h-7 text-[11px] border rounded-md px-2 bg-white" title="Filter locked records by year">
                      <option value="all">All Years</option>
                      {AVAILABLE_YEARS.map(y=><option key={y} value={y}>{y}</option>)}
                    </select>
                    <div className="relative flex-1 min-w-[160px] max-w-[280px]">
                      <svg className="w-3.5 h-3.5 text-muted-foreground absolute left-2 top-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
                      <Input type="text" value={lorSearch} onChange={e=>setLorSearch(e.target.value)} className="h-7 text-[11px] pl-7" placeholder="Search locked records (TXN ID, donor, campaign, receipt, category)..."/>
                    </div>
                    {(lorYearFilter !== 'all' || lorSearch) && (
                      <button onClick={()=>{ setLorYearFilter('all'); setLorSearch(''); }} className="text-[11px] text-blue-600 underline font-medium" title="Clear LOR filters">Clear</button>
                    )}
                    <span className="ml-auto text-[11px] text-muted-foreground">{lockedDonationsFiltered.length} of {lockedDonations.length} locked records</span>
                  </div>
                </CardContent>
              </Card>

              {selectedTxnIds.size > 0 && (
                <div className="p-2 bg-gray-50 border border-gray-200 rounded-lg flex items-center gap-2 text-[11px] text-gray-800 flex-wrap">
                  <Badge variant="secondary" className="text-[11px] bg-gray-700 text-white border-0">{selectedTxnIds.size} selected</Badge>
                  <Button size="sm" variant="outline" className="text-[11px] h-7 border-amber-300 text-amber-700 hover:bg-amber-50" onClick={bulkPullBack} title="Pull back locked records to main record for reconciliation (unlock)">
                    <UnlockIcon className="w-3 h-3 mr-1"/> Pull back (Unlock)
                  </Button>
                  <Button size="sm" variant="outline" className="text-[11px] h-7 ml-auto" onClick={()=>setSelectedTxnIds(new Set())}>Clear selection</Button>
                </div>
              )}

              <Card className="border-dashed">
                <CardContent className="p-0">
                  {lockedDonationsFiltered.length === 0 ? (
                    <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">
                      {lockedDonations.length === 0
                        ? <>No reconciled records yet. Use <strong>Move to Record</strong> on the Current Ledger tab to push reconciled or completed transactions to Record Management.</>
                        : <>No locked records match the current Year filter or search query. Try clearing the LOR filters.</>}
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-[11px] min-w-[640px]">
                          <thead>
                            <tr className="border-b bg-muted/30">
                              <th className="p-2 w-8"><input type="checkbox" checked={lockedDonationsFiltered.length>0 && lockedDonationsFiltered.every(d=>selectedTxnIds.has(d.id))} onChange={e=>{const next=new Set(selectedTxnIds); if(e.target.checked){lockedDonationsFiltered.forEach(d=>next.add(d.id));} else {lockedDonationsFiltered.forEach(d=>next.delete(d.id));} setSelectedTxnIds(next);}} className="w-3 h-3 accent-gray-700" title="Select all locked records"/></th>
                              <th className="text-left p-2 font-medium">Transaction ID</th>
                              <th className="text-left p-2 font-medium">Donor</th>
                              <th className="text-right p-2 font-medium">Amount (RM)</th>
                              <th className="text-left p-2 font-medium">Category</th>
                              <th className="text-left p-2 font-medium">Campaign</th>
                              <th className="text-center p-2 font-medium">Date/Time</th>
                              <th className="text-center p-2 font-medium">Locked At</th>
                              <th className="text-center p-2 font-medium">Locked By</th>
                              <th className="text-center p-2 font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {lockedDonationsFiltered.map(d => {
                              const lockInfo = lockedRecords[d.id];
                              return (
                                <tr key={d.id} className="border-b hover:bg-muted/20 bg-gray-50/10">
                                  <td className="p-2"><input type="checkbox" checked={selectedTxnIds.has(d.id)} onChange={e=>{const next=new Set(selectedTxnIds); if(e.target.checked)next.add(d.id); else next.delete(d.id); setSelectedTxnIds(next);}} className="w-3 h-3 accent-gray-700"/></td>
                                  <td className="p-2 font-mono text-[11px]"><div className="flex items-center gap-1">{d.id}<span title="Fixed Record — Locked" className="text-gray-700"><LockIcon className="w-3 h-3 inline"/></span></div><div className="flex items-center gap-1 mt-0.5">{d.isZakat&&<Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-700 border-0">ZKT</Badge>}<DonorTypeBadge code={d.donorTypeCode}/>{d.isRecurring&&<RecurringIcon/>}</div></td>
                                  <td className="p-2">{encryptMode?maskName(d.donor):d.donor}</td>
                                  <td className="p-2 text-right font-semibold">{d.amount.toLocaleString()}</td>
                                  <td className="p-2"><Badge variant="outline" className="text-[11px]">{d.category}</Badge></td>
                                  <td className="p-2 max-w-[120px] truncate" title={d.campaign}>{d.campaign}</td>
                                  <td className="p-2 text-center text-[11px]">{d.date}<br/>{d.time}HRS</td>
                                  <td className="p-2 text-center text-[11px] font-mono">{lockInfo?.lockedAt ?? '—'}</td>
                                  <td className="p-2 text-center text-[11px]">{lockInfo?.lockedBy ?? '—'}</td>
                                  <td className="p-2 text-center">
                                    <Button variant="ghost" size="sm" disabled className="text-[11px] h-6 px-2 text-muted-foreground cursor-not-allowed" title="Record is locked — fixed record in Record Management">
                                      <LockIcon className="w-2.5 h-2.5 mr-0.5 inline"/> Locked
                                    </Button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <p className="text-[11px] text-muted-foreground p-2 border-t">Showing {lockedDonationsFiltered.length} of {lockedDonations.length} locked record{lockedDonations.length===1?'':'s'} in Record Management.</p>
                    </>
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {/* ============================================================ */}
          {/* FOLLOW-UP TAB                                                 */}
          {/* ============================================================ */}
          {topTab === 'followups' && (
            <Card className="border-dashed">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Follow-up Case Management</CardTitle><p className="text-[11px] text-muted-foreground">All transactions with active follow-ups. Click a row to open the Case Management drawer.</p></CardHeader>
              <CardContent className="p-0">
                {(() => {
                  const followupTxns = donations.filter(d => {
                    const fu = followUpStates[d.id];
                    return fu && (fu.status === 'UNASSIGNED' || fu.status === 'ASSIGNED' || fu.status === 'IN_PROGRESS' || fu.status === 'WAITING' || fu.status === 'OVERDUE');
                  });
                  if (followupTxns.length === 0) return <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">No active follow-ups. Assign follow-ups from the Current Ledger tab to see them here.</div>;
                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] min-w-[760px]">
                        <thead><tr className="border-b bg-muted/30">
                          <th className="text-left p-2 font-medium">Transaction ID</th>
                          <th className="text-left p-2 font-medium">Donor</th>
                          <th className="text-right p-2 font-medium">Amount</th>
                          <th className="text-left p-2 font-medium">Owner</th>
                          <th className="text-center p-2 font-medium">Status</th>
                          <th className="text-center p-2 font-medium">Priority</th>
                          <th className="text-left p-2 font-medium">Due</th>
                          <th className="text-center p-2 font-medium">Actions</th>
                        </tr></thead>
                        <tbody>
                          {followupTxns.map(d => {
                            const fu = followUpStates[d.id]!;
                            const rec = reconciliationStates[d.id];
                            const step3Approved = rec?.steps.find(s => s.id === 3)?.status === 'Approved';
                            const taxPending = d.taxExemptionRequested === true && !(taxWorkflows[d.id]?.receiptIssued);
                            return (
                              <tr key={d.id} className={`border-b hover:bg-muted/20 ${fu.status==='OVERDUE'?'bg-red-50/20':''}`}>
                                <td className="p-2 font-mono text-[11px]">{d.id}</td>
                                <td className="p-2">{encryptMode ? maskName(d.donor) : d.donor}</td>
                                <td className="p-2 text-right font-semibold">{d.amount.toLocaleString()}</td>
                                <td className="p-2 text-[11px]">{fu.owner || <span className="text-muted-foreground italic">—</span>}</td>
                                <td className="p-2 text-center"><Badge variant="outline" className={`text-[11px] ${fu.status==='OVERDUE'?'border-red-300 text-red-700 bg-red-50':fu.status==='IN_PROGRESS'?'border-blue-300 text-blue-700 bg-blue-50':fu.status==='WAITING'?'border-amber-300 text-amber-700 bg-amber-50':fu.status==='ASSIGNED'?'border-blue-300 text-blue-700 bg-blue-50':'border-gray-300'}`}>{STATUS_LABELS[fu.status]}</Badge></td>
                                <td className="p-2 text-center"><Badge variant="outline" className={`text-[11px] ${fu.priority==='urgent'?'border-red-300 text-red-700':fu.priority==='high'?'border-amber-300 text-amber-700':''}`}>{fu.priority}</Badge></td>
                                <td className="p-2 text-[11px]">{fu.dueDate || '—'}</td>
                                <td className="p-2 text-center">
                                  <div className="flex items-center justify-center gap-1 flex-wrap">
                                    <Button variant="ghost" size="sm" className="text-[11px] h-6 px-2" onClick={()=>openCase(d.id, 'reconcile')}>Open</Button>
                                    {step3Approved && <Button variant="ghost" size="sm" className="text-[11px] h-6 px-2 text-amber-600 font-medium" onClick={()=>{ setRefundTxnId(d.id); setShowRefund(true); }}>Refund</Button>}
                                    {taxPending && <Button variant="ghost" size="sm" className="text-[11px] h-6 px-2 text-blue-700 font-medium" onClick={()=>openCase(d.id, 'tax')}>Issue Receipt</Button>}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          )}

          {/* ============================================================ */}
          {/* LIVE TAB                                                     */}
          {/* ============================================================ */}
          {topTab === 'live' && (
            <>
              <Card className="border-dashed border-blue-200">
                <CardContent className="p-3">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    <strong>How this works:</strong> This tab monitors all in-progress donation transactions in real-time. When a donor appears stuck (idle &gt; 60 seconds), the system flags them for a nudge. Admin can offer a chatbot conversation — if the donor accepts, admin can delegate the chat to a staff member who continues the conversation, assists the donor through to completion, and records the outcome as <em>assisted</em> + <em>donation acquired</em>.
                  </p>
                </CardContent>
              </Card>

              <div className="flex border-b overflow-x-auto">
                {([['all','All'],['active','Active'],['needs_nudge','Needs Nudge'],['completed','Completed']] as const).map(([id,label]) => (
                  <button key={id} onClick={()=>setLiveFilter(id)} className={`px-4 py-2 text-[11px] font-medium border-b-2 transition-colors whitespace-nowrap ${liveFilter===id?'border-gray-700 text-gray-700':'border-transparent text-muted-foreground hover:text-foreground'}`}>
                    {label}
                    <Badge variant="secondary" className={`ml-1.5 text-[11px] ${liveFilter===id?'bg-gray-100 text-gray-700':'bg-muted'}`}>
                      {id==='all'?liveTxns.length:id==='active'?liveActiveCount:id==='needs_nudge'?liveTxns.filter(t=>t.needsNudge||t.secondsIdle>60).length:liveTxns.filter(t=>t.stage==='completed'||t.donationAcquired).length}
                    </Badge>
                  </button>
                ))}
              </div>

              <Card className="border-dashed">
                <CardContent className="p-0">
                  {(() => {
                    const filtered = liveTxns.filter(t => {
                      if (liveFilter === 'active') return !['completed','failed','abandoned'].includes(t.stage);
                      if (liveFilter === 'needs_nudge') return t.needsNudge || t.secondsIdle > 60;
                      if (liveFilter === 'completed') return t.stage === 'completed' || t.donationAcquired;
                      return true;
                    });
                    if (filtered.length === 0) return <div className="border rounded-lg p-6 text-center text-[11px] text-muted-foreground">No live transactions in this view.</div>;
                    return (
                      <div className="overflow-x-auto">
                        <table className="w-full text-[11px] min-w-[860px]">
                          <thead>
                            <tr className="border-b bg-muted/30">
                              <th className="text-left p-2 font-medium">Session</th>
                              <th className="text-left p-2 font-medium">Donor</th>
                              <th className="text-right p-2 font-medium">Amount</th>
                              <th className="text-left p-2 font-medium">Campaign</th>
                              <th className="text-center p-2 font-medium">Stage</th>
                              <th className="text-center p-2 font-medium">Idle</th>
                              <th className="text-center p-2 font-medium">Server</th>
                              <th className="text-center p-2 font-medium">Nudge</th>
                              <th className="text-center p-2 font-medium">Assisted</th>
                              <th className="text-center p-2 font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filtered.map(t => (
                              <tr key={t.id} className={`border-b hover:bg-muted/20 ${t.needsNudge&&t.stage!=='completed'?'bg-amber-50/30':''} ${t.stage==='completed'?'bg-gray-50/20':''} ${t.stage==='failed'?'bg-red-50/20':''}`}>
                                <td className="p-2 font-mono text-[11px]"><div>{t.sessionId}</div><div className="text-[11px] text-muted-foreground">started {t.startedAt}</div></td>
                                <td className="p-2"><div className="flex items-center gap-1">{t.isAlumni ? <Badge variant="outline" className="text-[11px] text-blue-600 border-blue-300">ALM</Badge> : <Badge variant="outline" className="text-[11px] text-gray-500">GST</Badge>}<span>{t.donor}</span></div></td>
                                <td className="p-2 text-right font-semibold">{t.amount ? `RM ${t.amount.toLocaleString()}` : '—'}</td>
                                <td className="p-2 max-w-[120px] truncate" title={t.campaign}>{t.campaign || <span className="text-muted-foreground">—</span>}</td>
                                <td className="p-2 text-center">{liveStageBadge(t.stage)}</td>
                                <td className="p-2 text-center"><span className={`${t.secondsIdle > 60 ? 'text-amber-600 font-medium' : 'text-muted-foreground'}`}>{t.lastActivity}</span>{t.secondsIdle > 60 && t.stage !== 'completed' && <div className="text-[11px] text-amber-600 inline-flex items-center gap-0.5"><AlertTriangleIcon className="w-2 h-2"/> idle</div>}</td>
                                <td className="p-2 text-center"><Badge variant="outline" className={`text-[11px] ${t.serverStatus==='Online'?'border-gray-300 text-gray-700':'border-amber-300 text-amber-700'}`}>{t.serverStatus}</Badge></td>
                                <td className="p-2 text-center">{t.chatbotAccepted ? <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0">Accepted</Badge> : t.chatbotOffered ? <Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-700 border-0">Offered</Badge> : t.needsNudge ? <Badge variant="secondary" className="text-[11px] bg-red-100 text-red-700 border-0">Needed</Badge> : <span className="text-muted-foreground text-[11px]">—</span>}</td>
                                <td className="p-2 text-center">{t.assisted ? <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0"><span className="inline-flex items-center gap-0.5"><CheckIcon className="w-2 h-2"/> Assisted</span></Badge> : <span className="text-muted-foreground text-[11px]">—</span>}{t.donationAcquired && <div className="text-[11px] text-gray-700">+ acquired</div>}</td>
                                <td className="p-2 text-center">
                                  <div className="flex items-center justify-center gap-1 flex-wrap">
                                    {t.needsNudge && !t.chatbotOffered && t.stage !== 'completed' && <Button variant="outline" size="sm" className="text-[11px] h-6 px-2 border-amber-300 text-amber-700" onClick={()=>updateLiveTxn(t.id, {chatbotOffered:true})}>Offer Chatbot</Button>}
                                    {t.chatbotOffered && t.stage !== 'completed' && <Button variant="outline" size="sm" className="text-[11px] h-6 px-2 border-gray-300 text-gray-700" onClick={()=>setLiveChatTxnId(t.id)}>Open Chat</Button>}
                                    {!t.delegatedTo && t.stage !== 'completed' && <Button variant="ghost" size="sm" className="text-[11px] h-6 px-2 text-blue-600" onClick={()=>setLiveDelegateTxnId(t.id)}>Delegate</Button>}
                                    {t.delegatedTo && <Badge variant="outline" className="text-[11px] text-blue-700 border-blue-300">{t.delegatedTo}</Badge>}
                                    {t.donationAcquired && !t.receiptIssued && <Button variant="outline" size="sm" className="text-[11px] h-6 px-2 border-blue-300 text-blue-700" onClick={()=>{updateLiveTxn(t.id,{receiptIssued:true});alert('Wireframe: Tax receipt issued.');}}>Issue Receipt</Button>}
                                    {t.receiptIssued && <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-0"><span className="inline-flex items-center gap-0.5"><CheckIcon className="w-2 h-2"/> Receipt</span></Badge>}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* Audit Log modal — opened via gear dropdown */}
      {showAuditLog && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={()=>setShowAuditLog(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
            <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-sm font-bold flex items-center gap-2"><FileTextIcon className="w-4 h-4 text-blue-600"/> Audit Log</h3>
              <button onClick={()=>setShowAuditLog(false)} className="text-muted-foreground hover:text-foreground p-1"><CloseIcon className="w-4 h-4"/></button>
            </div>
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-9 gap-3">
                <div className="border rounded-lg p-2 text-center"><div className="text-lg font-bold text-amber-600">{encryptCount}</div><div className="text-[11px] text-muted-foreground">Encrypt</div></div>
                <div className="border rounded-lg p-2 text-center"><div className="text-lg font-bold text-gray-700">{decryptCount}</div><div className="text-[11px] text-muted-foreground">Decrypt</div></div>
                <div className="border rounded-lg p-2 text-center"><div className="text-lg font-bold text-cyan-600">{releaseDecryptionCount}</div><div className="text-[11px] text-muted-foreground">Release dec.</div></div>
                <div className="border rounded-lg p-2 text-center"><div className="text-lg font-bold text-orange-600">{revokeDecryptionCount}</div><div className="text-[11px] text-muted-foreground">Revoke dec.</div></div>
                <div className="border rounded-lg p-2 text-center"><div className="text-lg font-bold text-blue-600">{exportCsvCount}</div><div className="text-[11px] text-muted-foreground">CSV</div></div>
                <div className="border rounded-lg p-2 text-center"><div className="text-lg font-bold text-blue-600">{exportPdfCount}</div><div className="text-[11px] text-muted-foreground">PDF</div></div>
                <div className="border rounded-lg p-2 text-center"><div className="text-lg font-bold text-red-600">{exportPiiCount}</div><div className="text-[11px] text-muted-foreground">PII</div></div>
                <div className="border rounded-lg p-2 text-center"><div className="text-lg font-bold text-amber-600">{refundProcessedCount}</div><div className="text-[11px] text-muted-foreground">Refunds</div></div>
                <div className="border rounded-lg p-2 text-center"><div className="text-lg font-bold text-blue-600">{issueReceiptCount}</div><div className="text-[11px] text-muted-foreground">Receipts</div></div>
              </div>
              {auditLog.length===0 ? <div className="border rounded-lg p-4 text-center text-[11px] text-muted-foreground">No audit entries yet.</div> : (
                <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
                  <table className="w-full text-[11px]">
                    <thead className="sticky top-0 bg-muted/30"><tr className="border-b"><th className="text-left p-1.5 font-medium">Timestamp</th><th className="text-left p-1.5 font-medium">Action</th><th className="text-left p-1.5 font-medium">User</th><th className="text-right p-1.5 font-medium">Records</th></tr></thead>
                    <tbody>{auditLog.map(e=><tr key={e.id} className="border-b hover:bg-muted/20"><td className="p-1.5 font-mono">{e.timestamp}</td><td className="p-1.5"><Badge variant="outline" className={`text-[11px] ${e.action==='encrypt'?'border-amber-300 text-amber-700':e.action==='decrypt'?'border-gray-300 text-gray-700':e.action==='release_decryption'?'border-cyan-300 text-cyan-700':e.action==='revoke_decryption'?'border-orange-300 text-orange-700':e.action==='export_pii'?'border-red-300 text-red-700':e.action==='refund_processed'?'border-amber-300 text-amber-700':e.action==='issue_receipt'?'border-blue-300 text-blue-700':'border-blue-300 text-blue-700'}`}>{e.action}</Badge></td><td className="p-1.5 font-mono text-muted-foreground">{e.user}</td><td className="p-1.5 text-right">{e.recordCount}</td></tr>)}</tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Drawers + modals */}
      {selectedDonation && selectedFollowUp && selectedReconciliation && selectedTaxWorkflow && (
        <CaseManagementDrawer
          donation={selectedDonation}
          followUp={selectedFollowUp}
          reconciliation={selectedReconciliation}
          taxWorkflow={selectedTaxWorkflow}
          onUpdate={(u)=>updateFollowUp(selectedDonation.id, u)}
          onUpdateReconciliation={(newState)=>updateReconciliation(selectedDonation.id, newState)}
          onUpdateTaxWorkflow={(w)=>updateTaxWorkflow(selectedDonation.id, w)}
          onClose={()=>{setCaseTxnId(null); setCaseFocus(null);}}
          onReassign={()=>{setReassignTxnId(selectedDonation.id);}}
          onLockRecord={()=>lockRecord(selectedDonation.id)}
          decryptionEnabled={decryptionReleased[selectedDonation.id] === true}
          onReleaseDecryption={()=>releaseDecryptionSingle(selectedDonation.id)}
          onRevokeDecryption={()=>revokeDecryptionSingle(selectedDonation.id)}
          onApproveRefund={()=>{ setRefundTxnId(selectedDonation.id); setShowRefund(true); }}
          onIssueReceipt={()=>issueReceipt(selectedDonation.id)}
          defaultFocus={caseFocus}
        />
      )}
      {showAssignModal && <AssignFollowUpModal selectedCount={selectedTxnIds.size} onAssign={bulkAssign} onClose={()=>setShowAssignModal(false)} />}
      {reassignDonation && <ReassignModal onReassign={(newOwner,note)=>reassignFollowUp(reassignDonation.id,newOwner,note)} onClose={()=>setReassignTxnId(null)} />}
      {showRefund && refundDonation && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={()=>{setShowRefund(false); setRefundTxnId(null);}}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
            <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-sm font-bold">GC017 — Refund / Reversal</h3>
              <button onClick={()=>{setShowRefund(false); setRefundTxnId(null);}} className="text-muted-foreground hover:text-foreground p-1"><CloseIcon className="w-4 h-4"/></button>
            </div>
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                <div><span className="text-muted-foreground">Transaction:</span> <span className="font-mono text-[11px]">{refundDonation.id}</span></div>
                <div><span className="text-muted-foreground">Amount:</span> <strong>RM {refundDonation.amount.toLocaleString()}</strong></div>
                <div><span className="text-muted-foreground">Donor:</span> {refundDonation.donor}</div>
                <div><span className="text-muted-foreground">Campaign:</span> {refundDonation.campaign}</div>
              </div>
              <div className="border rounded-lg p-3 space-y-2 text-[11px]">
                <h4 className="font-semibold">Reversal Impact Assessment</h4>
                <div className="flex items-center gap-2"><Checkbox checked disabled/><span>Campaign total reduced by RM {refundDonation.amount.toLocaleString()}.</span></div>
                <div className="flex items-center gap-2"><Checkbox checked disabled/><span>Receipt {refundDonation.receipt} will be marked VOID.</span></div>
                <div className="flex items-center gap-2"><Checkbox checked disabled/><span>Donor will receive automated reversal notification.</span></div>
                <div className="flex items-center gap-2"><Checkbox/><span>Request chargeback documentation from payment gateway.</span></div>
              </div>
              <div className="text-[11px] text-muted-foreground bg-gray-50/50 border border-gray-200 rounded p-2">Reconciliation workflow reached Step 3 (Approved). Processing the refund will mark Step 4 as resolved and notify Finance + staff.</div>
              <div className="flex gap-2">
                <Button variant="outline" className="text-[11px] flex-1" onClick={()=>{setShowRefund(false); setRefundTxnId(null);}}>Cancel</Button>
                <Button className="text-[11px] flex-1 bg-amber-600 hover:bg-amber-700 text-white" onClick={()=>processRefund(refundDonation.id)}>Process Refund</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live tab modals */}
      {liveChatTxnId && (() => {
        const t = liveTxns.find(x => x.id === liveChatTxnId);
        if (!t) return null;
        return (
          <ChatbotPanel
            txn={t}
            delegatedTo={t.delegatedTo}
            onAssisted={()=>updateLiveTxn(t.id, {assisted:true})}
            onDonationAcquired={()=>updateLiveTxn(t.id, {donationAcquired:true, stage:'completed'})}
            onClose={()=>setLiveChatTxnId(null)}
          />
        );
      })()}
      {liveDelegateTxnId && (
        <LiveDelegateModal
          onDelegate={(staff)=>updateLiveTxn(liveDelegateTxnId, {delegatedTo: staff})}
          onClose={()=>setLiveDelegateTxnId(null)}
        />
      )}
      {showManualEntryModal && (
        <ManualEntryModal
          onAdd={(newDonation, staffName)=>addManualDonation(newDonation, staffName)}
          onClose={()=>setShowManualEntryModal(false)}
          ledgerCategories={ledgerCategories}
        />
      )}
    </div>
  );
}
