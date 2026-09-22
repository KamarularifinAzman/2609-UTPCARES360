'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { useNav } from '@/app/page';

/*
 * WFAccountManagement — Backend page for managing user accounts.
 *
 * Admin can:
 *   - View all user accounts (Admin, Manager YUTP, Manager TAZU,
 *     Executive YUTP, Executive TAZU)
 *   - Add new user accounts
 *   - Edit access levels (which pages each role can access)
 *   - Deactivate/activate accounts
 *
 * Per user spec: "create a dedicated page to manage admin, manager
 * and executive access and details."
 */

interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Manager YUTP' | 'Manager TAZU' | 'Executive YUTP' | 'Executive TAZU';
  adminId: string;
  active: boolean;
  accessPages: string[];
  lastLogin?: string;
  department: 'YUTP' | 'TAZU' | 'All';
  twoFAEnabled: boolean;
  phone?: string;
  notes?: string;
  /* §Microsoft Entra ID (Azure AD) fields — per user spec: "in account
     management the accounts are Microsoft EntraID so where applicable
     familiarise the interface." */
  entraId?: string;
  entraStatus?: 'Synced' | 'Pending' | 'Local Only';
  entraGroups?: string[];
}

const INITIAL_ACCOUNTS: UserAccount[] = [
  { id: 'admin-001', name: 'Sara Ahmad',     email: 'sara.ahmad@utp.edu.my',     role: 'Executive YUTP', adminId: 'admin-001', active: true,  accessPages: ['Fund-Raising Ledger'], lastLogin: '2026-09-22 08:15', department: 'YUTP', twoFAEnabled: true,  phone: '+6012-345-6789', notes: 'Primary fundraising officer for YUTP donations.', entraId: 'entra-001-sara', entraStatus: 'Synced', entraGroups: ['UTP-Fundraising-Executives'] },
  { id: 'admin-002', name: 'Lim Wei Jie',    email: 'wei.jie@utp.edu.my',        role: 'Executive YUTP', adminId: 'admin-002', active: true,  accessPages: ['Fund-Raising Ledger'], lastLogin: '2026-09-21 14:30', department: 'YUTP', twoFAEnabled: false, phone: '+6016-789-0123', entraId: 'entra-002-wei', entraStatus: 'Synced', entraGroups: ['UTP-Fundraising-Executives'] },
  { id: 'admin-003', name: 'Nurul Aina',     email: 'nurul.aina@utp.edu.my',    role: 'Executive TAZU', adminId: 'admin-003', active: true,  accessPages: ['Fund-Raising Ledger'], lastLogin: '2026-09-22 09:00', department: 'TAZU', twoFAEnabled: true,  phone: '+6013-222-3333', notes: 'Donor Relations specialist for zakat transactions.', entraId: 'entra-003-nurul', entraStatus: 'Synced', entraGroups: ['TAZU-Zakat-Officers'] },
  { id: 'admin-004', name: 'Hassan Rahman',  email: 'hassan.rahman@utp.edu.my',  role: 'Admin',          adminId: 'admin-004', active: true,  accessPages: ['Fund-Raising Ledger', 'Contribution Management', 'Compliance & Data Governance', 'Reports & Analytics', 'Account Management'], lastLogin: '2026-09-22 07:45', department: 'All', twoFAEnabled: true,  phone: '+6019-567-8901', notes: 'System Administrator — full access to all backend pages.', entraId: 'entra-004-hassan', entraStatus: 'Synced', entraGroups: ['UTP-Platform-Admins', 'UTP-Fundraising-Managers', 'TAZU-Zakat-Managers'] },
  { id: 'admin-005', name: 'Ahmad Wardi',     email: 'ahmad.wardi@utp.edu.my',    role: 'Manager YUTP',   adminId: 'admin-005', active: true,  accessPages: ['Fund-Raising Ledger', 'Contribution Management', 'Reports & Analytics'], lastLogin: '2026-09-22 08:30', department: 'YUTP', twoFAEnabled: true,  phone: '+6018-666-7777', notes: 'Senior Fundraising Manager — oversees YUTP donation processing.', entraId: 'entra-005-wardi', entraStatus: 'Synced', entraGroups: ['UTP-Fundraising-Managers'] },
  { id: 'admin-006', name: 'Fatimah Yusof',  email: 'fatimah.yusof@utp.edu.my',  role: 'Manager TAZU',   adminId: 'admin-006', active: true,  accessPages: ['Fund-Raising Ledger', 'Compliance & Data Governance'], lastLogin: '2026-09-21 16:20', department: 'TAZU', twoFAEnabled: false, phone: '+6016-888-9999', notes: 'TAZU Compliance Manager — oversees zakat compliance.', entraId: 'entra-006-fatimah', entraStatus: 'Pending', entraGroups: ['TAZU-Zakat-Managers'] },
];

const ALL_PAGES = [
  'Fund-Raising Ledger',
  'Contribution Management',
  'Compliance & Data Governance',
  'Reports & Analytics',
  'Account Management',
];

const ROLE_COLORS: Record<string, string> = {
  'Admin': 'border-red-300 text-red-700 bg-red-50',
  'Manager YUTP': 'border-blue-300 text-blue-700 bg-blue-50',
  'Manager TAZU': 'border-amber-300 text-amber-700 bg-amber-50',
  'Executive YUTP': 'border-emerald-300 text-emerald-700 bg-emerald-50',
  'Executive TAZU': 'border-purple-300 text-purple-700 bg-purple-50',
};

export function WFAccountManagement() {
  const { navigateTo } = useNav();
  const [accounts, setAccounts] = useState<UserAccount[]>(INITIAL_ACCOUNTS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [gearMenuOpen, setGearMenuOpen] = useState(false);
  const [newAccount, setNewAccount] = useState({ name: '', email: '', role: 'Executive YUTP' as UserAccount['role'], department: 'YUTP' as UserAccount['department'], phone: '' });

  function toggleActive(id: string) {
    setAccounts(prev => prev.map(a => a.id === id ? { ...a, active: !a.active } : a));
  }

  function toggle2FA(id: string) {
    setAccounts(prev => prev.map(a => a.id === id ? { ...a, twoFAEnabled: !a.twoFAEnabled } : a));
  }

  function togglePageAccess(id: string, page: string) {
    setAccounts(prev => prev.map(a => {
      if (a.id !== id) return a;
      const has = a.accessPages.includes(page);
      return { ...a, accessPages: has ? a.accessPages.filter(p => p !== page) : [...a.accessPages, page] };
    }));
  }

  function resetPassword(id: string) {
    alert(`Wireframe: Password reset link sent to ${accounts.find(a=>a.id===id)?.email}.`);
  }

  /* §Update user field — inline editing for name, email, phone, notes,
     role, department. Per user spec: "make the account management users
     details editable." */
  function updateUserField(id: string, field: keyof UserAccount, value: string) {
    setAccounts(prev => prev.map(a => a.id === id ? { ...a, [field]: value } as UserAccount : a));
  }

  function addAccount() {
    if (!newAccount.name.trim() || !newAccount.email.trim()) return;
    const id = 'admin-' + String(accounts.length + 1).padStart(3, '0');
    const defaultAccess = newAccount.role === 'Admin' ? ALL_PAGES : ['Fund-Raising Ledger'];
    setAccounts(prev => [...prev, {
      id,
      name: newAccount.name,
      email: newAccount.email,
      role: newAccount.role,
      adminId: id,
      active: true,
      accessPages: defaultAccess,
      department: newAccount.department,
      twoFAEnabled: false,
      phone: newAccount.phone || undefined,
    }]);
    setNewAccount({ name: '', email: '', role: 'Executive YUTP', department: 'YUTP', phone: '' });
    setShowAddForm(false);
  }

  return (
    <div className="space-y-4">
      {/* §Standardized top navigation header — same single-row pattern as
          the Fund-Raising Ledger. Per user spec: "standardise the backend
          navigation header to all related wf-reports, wf-account-management,
          wf-compliance." Includes gear icon with page navigation. */}
      <div className="flex items-center gap-3 flex-wrap border rounded-lg p-3 bg-card">
        <Badge variant="outline" className="text-xs font-mono bg-amber-50 border-amber-300 text-amber-700">BACK-END</Badge>
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">Account Management</h2>
        <div className="flex items-center gap-2 min-w-0">
          <svg className="w-4 h-4 text-red-700 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11v2a4 4 0 0 1-4 4H3"/></svg>
          <span className="text-[12px] font-semibold text-foreground">Good morning, Hassan Rahman</span>
          <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline">(admin-004 · Admin)</span>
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
        <div className="ml-auto flex items-center gap-2">
          {/* §Gear icon — standardized dropdown */}
          <div className="relative">
            <button type="button" onClick={()=>setGearMenuOpen(o=>!o)} className="p-1.5 border rounded-md hover:bg-muted/40 text-foreground" title="Account menu — navigate to other backend pages">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            </button>
            {gearMenuOpen && (
              <div className="absolute right-0 top-full mt-1 z-50 w-72 border rounded-md bg-white shadow-lg" onClick={()=>setGearMenuOpen(false)}>
                <div className="p-3 border-b bg-muted/20">
                  <div className="text-[12px] font-semibold">Hassan Rahman</div>
                  <div className="text-[10px] text-muted-foreground font-mono mt-0.5">admin-004 · Admin</div>
                </div>
                <div className="p-2 border-b">
                  <div className="text-[10px] text-muted-foreground px-1 pb-1">Navigate to</div>
                  <div className="space-y-0.5">
                    <button onClick={()=>navigateTo('ledger')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded">Fund-Raising Ledger</button>
                    <button onClick={()=>navigateTo('ledger')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded pl-5">↳ Audit Log</button>
                    <button onClick={()=>navigateTo('contribution-backend')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded">Contribution Management</button>
                    <button onClick={()=>navigateTo('compliance')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded">Compliance & Data Governance</button>
                    <button onClick={()=>navigateTo('reports')} className="w-full text-left px-2 py-1.5 hover:bg-muted/30 text-[11px] rounded">Reports & Analytics</button>
                    {/* §Current page — Account Management (with bookmark) */}
                    <div className="flex items-center gap-0 text-[11px]">
                      <span className="w-1 h-6 bg-blue-500 rounded-l-sm flex-shrink-0"/>
                      <span className="w-full px-2 py-1.5 bg-blue-50 rounded-r flex items-center gap-1.5">Account Management<Badge variant="outline" className="text-[8px] ml-auto border-blue-300 text-blue-700 bg-blue-50">here</Badge></span>
                    </div>
                  </div>
                </div>
                <div className="p-2">
                  <button onClick={()=>{ setGearMenuOpen(false); alert('Wireframe: Log out.'); }} className="w-full text-left px-2 py-1.5 hover:bg-red-50 text-[11px] rounded flex items-center gap-1.5 text-red-600">
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>Log out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* §Role hint */}
      <div className="text-[11px] text-muted-foreground bg-muted/20 border rounded px-2 py-1 flex items-center gap-2 flex-wrap">
        <span className="font-medium text-foreground">Admin view</span>
        <span>·</span>
        <span>Full access: manage all user accounts, delegate page access, activate/deactivate accounts, reset passwords, manage 2FA.</span>
        <span>·</span>
        <span>Accounts are synced with <strong className="text-foreground">Microsoft Entra ID</strong> (Azure AD). User roles and groups are managed via Entra security groups.</span>
      </div>

      {/* §Add new account button */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-semibold">User Accounts ({accounts.length})</h3>
        <Button size="sm" className="text-[11px] h-8 bg-blue-600 hover:bg-blue-700 text-white" onClick={()=>setShowAddForm(o=>!o)} title="Add a new user account">+ Add New Account</Button>
      </div>

      {/* §Add new account form */}
      {showAddForm && (
        <Card className="border-dashed border-blue-300">
          <CardContent className="p-3 space-y-2">
            <div className="text-[11px] font-semibold text-blue-700">New User Account</div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <Input placeholder="Full Name" value={newAccount.name} onChange={e=>setNewAccount({...newAccount, name: e.target.value})} className="h-8 text-[11px]"/>
              <Input placeholder="Email" type="email" value={newAccount.email} onChange={e=>setNewAccount({...newAccount, email: e.target.value})} className="h-8 text-[11px]"/>
              <select value={newAccount.role} onChange={e=>setNewAccount({...newAccount, role: e.target.value as UserAccount['role']})} className="h-8 text-[11px] border rounded-md px-2 bg-white">
                <option value="Executive YUTP">Executive YUTP</option>
                <option value="Executive TAZU">Executive TAZU</option>
                <option value="Manager YUTP">Manager YUTP</option>
                <option value="Manager TAZU">Manager TAZU</option>
                <option value="Admin">Admin</option>
              </select>
              <select value={newAccount.department} onChange={e=>setNewAccount({...newAccount, department: e.target.value as UserAccount['department']})} className="h-8 text-[11px] border rounded-md px-2 bg-white">
                <option value="YUTP">YUTP</option>
                <option value="TAZU">TAZU</option>
                <option value="All">All</option>
              </select>
            </div>
            <Input placeholder="Phone (optional)" value={newAccount.phone} onChange={e=>setNewAccount({...newAccount, phone: e.target.value})} className="h-8 text-[11px]"/>
            <div className="flex gap-2">
              <Button size="sm" className="text-[11px] h-8 bg-blue-600 hover:bg-blue-700 text-white" onClick={addAccount} disabled={!newAccount.name.trim() || !newAccount.email.trim()}>Create Account</Button>
              <Button size="sm" variant="outline" className="text-[11px] h-8" onClick={()=>setShowAddForm(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* §Accounts table — comprehensive with department, 2FA, password
          reset, notes. Per user spec: "build the account-management as
          necessary reflective of its purpose." */}
      <Card className="border-dashed">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] min-w-[1100px]">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left p-2 font-medium">Name</th>
                  <th className="text-left p-2 font-medium">Email</th>
                  <th className="text-left p-2 font-medium">Role</th>
                  <th className="text-center p-2 font-medium">Dept</th>
                  <th className="text-center p-2 font-medium">Entra ID</th>
                  <th className="text-left p-2 font-medium">Page Access</th>
                  <th className="text-center p-2 font-medium">Status</th>
                  <th className="text-center p-2 font-medium">2FA</th>
                  <th className="text-center p-2 font-medium">Last Login</th>
                  <th className="text-center p-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map(a => (
                  <tr key={a.id} className={`border-b hover:bg-muted/20 ${!a.active ? 'opacity-50' : ''}`}>
                    <td className="p-2">
                      {editingId === a.id ? (
                        <div className="space-y-0.5">
                          <input type="text" value={a.name} onChange={e=>updateUserField(a.id, 'name', e.target.value)} className="w-full text-[11px] border rounded px-1.5 py-0.5 h-7" placeholder="Name"/>
                          <div className="text-[9px] text-muted-foreground font-mono">{a.adminId}</div>
                          <input type="text" value={a.phone ?? ''} onChange={e=>updateUserField(a.id, 'phone', e.target.value)} className="w-full text-[10px] border rounded px-1.5 py-0.5 h-6" placeholder="Phone"/>
                        </div>
                      ) : (
                        <div>
                          <div className="font-medium">{a.name}</div>
                          <div className="text-[9px] text-muted-foreground font-mono">{a.adminId}</div>
                          {a.phone && <div className="text-[9px] text-muted-foreground">{a.phone}</div>}
                        </div>
                      )}
                    </td>
                    <td className="p-2">
                      {editingId === a.id ? (
                        <input type="email" value={a.email} onChange={e=>updateUserField(a.id, 'email', e.target.value)} className="w-full text-[10px] border rounded px-1.5 py-0.5 h-7 font-mono" placeholder="Email"/>
                      ) : (
                        <span className="font-mono text-[10px]">{a.email}</span>
                      )}
                    </td>
                    <td className="p-2">
                      {editingId === a.id ? (
                        <select value={a.role} onChange={e=>updateUserField(a.id, 'role', e.target.value)} className="w-full text-[10px] border rounded px-1 py-0.5 h-7 bg-white">
                          <option value="Executive YUTP">Executive YUTP</option>
                          <option value="Executive TAZU">Executive TAZU</option>
                          <option value="Manager YUTP">Manager YUTP</option>
                          <option value="Manager TAZU">Manager TAZU</option>
                          <option value="Admin">Admin</option>
                        </select>
                      ) : (
                        <Badge variant="outline" className={`text-[10px] ${ROLE_COLORS[a.role]}`}>{a.role}</Badge>
                      )}
                    </td>
                    <td className="p-2 text-center">
                      {editingId === a.id ? (
                        <select value={a.department} onChange={e=>updateUserField(a.id, 'department', e.target.value)} className="text-[10px] border rounded px-1 py-0.5 h-7 bg-white">
                          <option value="YUTP">YUTP</option>
                          <option value="TAZU">TAZU</option>
                          <option value="All">All</option>
                        </select>
                      ) : (
                        <Badge variant="secondary" className="text-[9px] border-0">{a.department}</Badge>
                      )}
                    </td>
                    {/* §Microsoft Entra ID status — per user spec: "in account
                        management the accounts are Microsoft EntraID so where
                        applicable familiarise the interface." Shows Entra ID
                        object ID + sync status + security groups. */}
                    <td className="p-2 text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <Badge variant="outline" className={`text-[8px] ${a.entraStatus === 'Synced' ? 'border-emerald-300 text-emerald-700 bg-emerald-50' : a.entraStatus === 'Pending' ? 'border-amber-300 text-amber-700 bg-amber-50' : 'border-gray-300 text-gray-500 bg-gray-50'}`} title={`Entra ID: ${a.entraId ?? '—'}`}>
                          {a.entraStatus ?? 'Local Only'}
                        </Badge>
                        {a.entraGroups && a.entraGroups.length > 0 && (
                          <div className="text-[7px] text-muted-foreground mt-0.5">{a.entraGroups.length} group{a.entraGroups.length === 1 ? '' : 's'}</div>
                        )}
                      </div>
                    </td>
                    <td className="p-2">
                      {editingId === a.id ? (
                        <div className="space-y-0.5">
                          {ALL_PAGES.map(p => (
                            <label key={p} className="flex items-center gap-1 text-[10px] cursor-pointer">
                              <input type="checkbox" checked={a.accessPages.includes(p)} onChange={()=>togglePageAccess(a.id, p)} className="w-3 h-3"/>
                              <span>{p}</span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-0.5">
                          {a.accessPages.map(p => <Badge key={p} variant="secondary" className="text-[8px] border-0 bg-muted">{p}</Badge>)}
                        </div>
                      )}
                    </td>
                    <td className="p-2 text-center">
                      <button onClick={()=>toggleActive(a.id)} className={`text-[10px] px-1.5 py-0.5 rounded border ${a.active ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-red-100 text-red-700 border-red-300'}`} title={a.active ? 'Click to deactivate' : 'Click to activate'}>
                        {a.active ? '✓ Active' : '✕ Inactive'}
                      </button>
                    </td>
                    <td className="p-2 text-center">
                      <button onClick={()=>toggle2FA(a.id)} className={`text-[10px] px-1.5 py-0.5 rounded border ${a.twoFAEnabled ? 'bg-blue-100 text-blue-700 border-blue-300' : 'bg-gray-100 text-gray-500 border-gray-300'}`} title={a.twoFAEnabled ? '2FA enabled — click to disable' : '2FA disabled — click to enable'}>
                        {a.twoFAEnabled ? '✓ 2FA' : '✕ 2FA'}
                      </button>
                    </td>
                    <td className="p-2 text-center text-[10px] font-mono text-muted-foreground">{a.lastLogin ?? '—'}</td>
                    <td className="p-2 text-center">
                      <div className="flex items-center justify-center gap-1 flex-wrap">
                        <button onClick={()=>setEditingId(editingId === a.id ? null : a.id)} className={`text-[9px] px-1.5 py-0.5 border rounded ${editingId === a.id ? 'bg-blue-600 text-white border-blue-600' : 'hover:bg-muted/40'}`} title={editingId === a.id ? 'Save changes' : 'Edit user details'}>
                          {editingId === a.id ? '✓ Save' : 'Edit'}
                        </button>
                        <button onClick={()=>resetPassword(a.id)} className="text-[9px] px-1.5 py-0.5 border rounded hover:bg-amber-50 text-amber-700 border-amber-300" title="Send password reset link">Reset Pwd</button>
                      </div>
                      {/* §Notes — editable in edit mode */}
                      {editingId === a.id ? (
                        <textarea value={a.notes ?? ''} onChange={e=>updateUserField(a.id, 'notes', e.target.value)} className="w-full text-[9px] border rounded px-1 py-0.5 min-h-[30px] resize-none mt-1" placeholder="Notes..."/>
                      ) : a.notes && (
                        <div className="text-[9px] text-muted-foreground italic mt-1 max-w-[200px]">{a.notes}</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* §Role Permission Matrix — shows which roles can access which
          pages. Per user spec: "build the account-management as
          necessary reflective of its purpose." */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Role Permission Matrix</CardTitle>
          <p className="text-[10px] text-muted-foreground">Default page access for each role. Individual access can be customized per user in the table above.</p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-[10px] min-w-[700px]">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left p-2 font-medium">Page</th>
                  <th className="text-center p-2 font-medium">Admin</th>
                  <th className="text-center p-2 font-medium">Mgr YUTP</th>
                  <th className="text-center p-2 font-medium">Mgr TAZU</th>
                  <th className="text-center p-2 font-medium">Exec YUTP</th>
                  <th className="text-center p-2 font-medium">Exec TAZU</th>
                </tr>
              </thead>
              <tbody>
                {ALL_PAGES.map(page => {
                  const matrix: Record<string, boolean> = {
                    'Admin': true,
                    'Manager YUTP': page === 'Fund-Raising Ledger' || page === 'Contribution Management' || page === 'Reports & Analytics',
                    'Manager TAZU': page === 'Fund-Raising Ledger' || page === 'Compliance & Data Governance',
                    'Executive YUTP': page === 'Fund-Raising Ledger',
                    'Executive TAZU': page === 'Fund-Raising Ledger',
                  };
                  return (
                    <tr key={page} className="border-b hover:bg-muted/20">
                      <td className="p-2 font-medium">{page}</td>
                      {Object.entries(matrix).map(([role, hasAccess]) => (
                        <td key={role} className="p-2 text-center">
                          {hasAccess
                            ? <span className="text-emerald-600 font-bold">✓</span>
                            : <span className="text-red-400">—</span>}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* §Access level summary */}
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Access Level Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {Object.entries(ROLE_COLORS).map(([role, cls]) => {
              const count = accounts.filter(a => a.role === role && a.active).length;
              const total = accounts.filter(a => a.role === role).length;
              const twoFACount = accounts.filter(a => a.role === role && a.twoFAEnabled).length;
              return (
                <div key={role} className={`border rounded-md p-2 ${cls}`}>
                  <div className="text-[11px] font-semibold">{role}</div>
                  <div className="text-[10px] mt-0.5">{count} active / {total} total</div>
                  <div className="text-[9px] mt-0.5">{twoFACount} with 2FA enabled</div>
                  <div className="text-[9px] mt-0.5 opacity-80">
                    {role === 'Admin' ? 'Full access to all pages + Account Management' : ''}
                    {role === 'Manager YUTP' ? 'Ledger + Contribution Mgmt + Reports' : ''}
                    {role === 'Manager TAZU' ? 'Ledger + Compliance & Data Governance' : ''}
                    {role === 'Executive YUTP' ? 'Ledger only (verify, process, submit)' : ''}
                    {role === 'Executive TAZU' ? 'Ledger only (verify, process, submit)' : ''}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
