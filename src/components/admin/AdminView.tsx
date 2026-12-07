'use client';

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Database, 
  HardDriveDownload, 
  Settings, 
  Users, 
  UserPlus, 
  Check, 
  X as XIcon, 
  Upload, 
  ShieldAlert, 
  Trash2, 
  UserCheck, 
  Mail, 
  Key,
  Lock,
  UserCog,
  ArrowRightLeft
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { formatDate } from '@/lib/utils';
import { RoleType, UserProfile } from '@/types';

interface AdminViewProps {
  initialSubTab?: 'leadership' | 'employees' | 'rbac' | 'backups';
}

export const AdminView: React.FC<AdminViewProps> = ({ initialSubTab = 'leadership' }) => {
  const { 
    backups, 
    createBackup, 
    restoreFromJSON, 
    currentUser, 
    isAdmin,
    users,
    employees,
    inviteEmployee,
    deactivateEmployee,
    deleteEmployee,
    requestDelete,
    changeUserRole,
    adminResetUserPassword
  } = useAgency();

  const [subTab, setSubTab] = useState<'leadership' | 'employees' | 'rbac' | 'backups'>(initialSubTab);
  const [restoreSuccess, setRestoreSuccess] = useState<string | null>(null);
  const [roleChangeNotice, setRoleChangeNotice] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Invite / Create User Form State
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteForm, setInviteForm] = useState({
    name: '',
    email: '',
    role: 'EMPLOYEE' as RoleType,
    title: 'Creative Specialist',
    temporaryPassword: ''
  });

  // Super Admin Password Administration State
  const [resetModalUser, setResetModalUser] = useState<UserProfile | null>(null);
  const [resetType, setResetType] = useState<'email' | 'temp'>('email');
  const [tempPass, setTempPass] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleAdminResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModalUser) return;

    setResetLoading(true);
    setResetFeedback(null);

    try {
      const res = await adminResetUserPassword(
        resetModalUser.email,
        resetType === 'temp' ? tempPass : undefined,
        resetType === 'email'
      );

      if (res.success) {
        setResetFeedback({
          type: 'success',
          message: res.message || `Password reset successfully initiated for ${resetModalUser.name}.`
        });
        if (resetType === 'temp') setTempPass('');
      } else {
        setResetFeedback({
          type: 'error',
          message: res.error || 'Failed to process admin password reset.'
        });
      }
    } catch (err: any) {
      setResetFeedback({
        type: 'error',
        message: err.message || 'An error occurred during password reset.'
      });
    } finally {
      setResetLoading(false);
    }
  };

  // Guard for non-admins
  if (!isAdmin) {
    return (
      <div className="bg-white border border-[#E5E5E5] rounded p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center mx-auto">
          <Lock size={20} />
        </div>
        <h3 className="font-bold text-base text-[#171717]">Access Restricted</h3>
        <p className="text-xs text-[#737373] max-w-md mx-auto">
          You are currently logged in as a <b>Chair Member</b> ({currentUser.email}). System administration, employee roster provisioning, role assignments, and security configurations are restricted to <b>Admin</b> (admin@oddhause.com).
        </p>
      </div>
    );
  }

  const handleRoleChange = (userId: string, newRole: RoleType, userName: string) => {
    changeUserRole(userId, newRole);
    setRoleChangeNotice(`Updated ${userName}'s role to ${newRole} successfully.`);
    setTimeout(() => setRoleChangeNotice(null), 4000);
  };

  const handleDownloadBackup = (backupId: string) => {
    const backupData = {
      agency: 'ODDHAUSE',
      exportedBy: currentUser.name,
      timestamp: new Date().toISOString(),
      schemaVersion: '3.0.0',
      data: localStorage.getItem('oddhause_os_actual_data_v4') || localStorage.getItem('oddhause_os_actual_data_v3') || '{}'
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `oddhause_backup_${backupId}.json`;
    link.click();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const parsed = JSON.parse(content);
          const rawData = parsed.data ? parsed.data : content;
          const ok = restoreFromJSON(typeof rawData === 'string' ? rawData : JSON.stringify(rawData));
          if (ok) {
            setRestoreSuccess('Backup snapshot successfully restored into ODDHAUSE OS.');
            setTimeout(() => setRestoreSuccess(null), 4000);
          }
        } catch {
          alert('Invalid backup JSON format.');
        }
      };
      reader.readAsText(file);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteForm.email || !inviteForm.name) return;

    setInviteLoading(true);
    setInviteError(null);
    const res = await inviteEmployee(
      inviteForm.email,
      inviteForm.name,
      inviteForm.role,
      inviteForm.title,
      inviteForm.temporaryPassword
    );
    setInviteLoading(false);

    if (!res.success) {
      setInviteError(res.error || 'Failed to create user.');
      return;
    }

    setRoleChangeNotice(`Provisioned "${inviteForm.name}" (${inviteForm.email}) as ${inviteForm.role}.`);
    setTimeout(() => setRoleChangeNotice(null), 4000);
    setInviteModalOpen(false);
    setInviteForm({ name: '', email: '', role: 'EMPLOYEE', title: 'Creative Specialist', temporaryPassword: '' });
  };

  const PERMISSION_MATRIX = [
    { name: 'View Operational Dashboard', admin: true, chair: true, employee: false, mechanism: 'Granted for agency operations' },
    { name: 'Manage Clients & Workspaces (Create/Edit/Delete)', admin: true, chair: true, employee: false, mechanism: 'Full CRUD for Admin & Chair' },
    { name: 'Create, Edit & Delete Projects', admin: true, chair: true, employee: false, mechanism: 'Full CRUD for Admin & Chair' },
    { name: 'Manage Deliverables & Approvals (CRUD)', admin: true, chair: true, employee: 'View/Submit', mechanism: 'Full CRUD for Admin & Chair' },
    { name: 'Income & Expense Tracker (CRUD)', admin: true, chair: true, employee: false, mechanism: 'Full CRUD for Admin & Chair' },
    { name: 'Investment Tracker & Management (CRUD)', admin: true, chair: true, employee: false, mechanism: 'Full CRUD for Admin & Chair' },
    { name: 'Financial Reports & Treasury Analytics', admin: true, chair: true, employee: false, mechanism: 'Agency-wide financial visibility' },
    { name: 'Invoice Management (Create/Edit/Delete)', admin: true, chair: true, employee: false, mechanism: 'Full CRUD for Admin & Chair' },
    { name: 'Change Roles (Employee <-> Chair)', admin: true, chair: false, employee: false, mechanism: 'Restricted to Admin only' },
    { name: 'Employee Provisioning & User Deletion', admin: true, chair: false, employee: false, mechanism: 'Restricted to Admin only' },
    { name: 'System Backups & Disaster Recovery', admin: true, chair: false, employee: false, mechanism: 'Restricted to Admin only' }
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-[#E5E5E5] rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#171717] tracking-tight">
            Security Governance, Roles & System Administration
          </h2>
          <p className="text-xs text-[#737373] mt-0.5">
            Admin role management (promote/demote between Chair & Employee), roster governance, and disaster backups
          </p>
        </div>
      </div>

      {/* Role Change Alert */}
      {roleChangeNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Check size={14} className="text-emerald-600" />
            <span className="font-medium">{roleChangeNotice}</span>
          </div>
          <button onClick={() => setRoleChangeNotice(null)} className="text-emerald-700 hover:text-emerald-900 text-xs font-bold">✕</button>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex bg-white border border-[#E5E5E5] p-1 rounded text-xs gap-1 overflow-x-auto">
        <button
          onClick={() => setSubTab('leadership')}
          className={`px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap ${
            subTab === 'leadership' ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
          }`}
        >
          Leadership Accounts ({users.length})
        </button>
        <button
          onClick={() => setSubTab('employees')}
          className={`px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
            subTab === 'employees' ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
          }`}
        >
          <span>Employee Management</span>
          <span className="text-[10px] bg-neutral-100 text-[#737373] px-1.5 py-0.2 rounded font-mono">
            {employees.length}
          </span>
        </button>
        <button
          onClick={() => setSubTab('rbac')}
          className={`px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap ${
            subTab === 'rbac' ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
          }`}
        >
          Roles & RBAC Matrix
        </button>
        <button
          onClick={() => setSubTab('backups')}
          className={`px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap ${
            subTab === 'backups' ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
          }`}
        >
          System Backups ({backups.length})
        </button>
      </div>

      {/* Leadership Accounts Tab */}
      {subTab === 'leadership' && (
        <div className="bg-white border border-[#E5E5E5] rounded p-4 space-y-4">
          <div className="pb-3 border-b border-[#F4F4F5] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
                Leadership & Governance Roster
              </h3>
              <p className="text-[11px] text-[#737373] mt-0.5">
                Admin master control and Chair leadership accounts. Admin can reassign any user between Chair and Employee.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#15803D] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded font-medium">
                Admin Role Management Active
              </span>
              <button
                onClick={() => {
                  setInviteError(null);
                  setInviteModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-medium transition-colors"
              >
                <UserPlus size={13} />
                <span>Add User</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E5E5] text-[10px] uppercase text-[#A3A3A3] font-semibold bg-[#FAFAFA]">
                  <th className="py-2.5 px-3">Member Name</th>
                  <th className="py-2.5 px-3">Email Address</th>
                  <th className="py-2.5 px-3">Designation</th>
                  <th className="py-2.5 px-3">Current Role</th>
                  <th className="py-2.5 px-3">Role Control</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Password Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {users.map(u => {
                  const isMasterAdmin = u.email.toLowerCase() === 'admin@oddhause.com';
                  const normalizedEmail = u.email.toLowerCase();

                  return (
                    <tr key={u.id} className="hover:bg-[#FAFAFA]">
                      <td className="py-3 px-3 font-semibold text-[#171717] flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-[#171717] text-white text-[10px] flex items-center justify-center font-bold">
                          {u.avatar || u.name[0]}
                        </div>
                        <span>{u.name}</span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#525252]">{normalizedEmail}</td>
                      <td className="py-3 px-3 text-[#737373]">{u.title}</td>
                      <td className="py-3 px-3">
                        <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded ${
                          u.role === 'ADMIN' || u.role === 'SUPER_ADMIN' 
                            ? 'bg-[#171717] text-white' 
                            : u.role === 'CHAIR'
                            ? 'bg-blue-50 text-blue-800 border border-blue-200'
                            : 'bg-neutral-100 text-[#171717] border border-[#E5E5E5]'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {isMasterAdmin ? (
                          <span className="text-[10px] text-[#737373] italic">Primary Admin (Fixed)</span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={u.role}
                              onChange={(e) => handleRoleChange(u.id, e.target.value as RoleType, u.name)}
                              className="text-xs bg-[#F4F4F5] hover:bg-[#ECECED] border border-[#E5E5E5] rounded px-2 py-1 font-medium text-[#171717] focus:outline-none cursor-pointer"
                            >
                              <option value="CHAIR">CHAIR</option>
                              <option value="EMPLOYEE">EMPLOYEE</option>
                              <option value="PROJECT_MANAGER">PROJECT MANAGER</option>
                            </select>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-medium ${
                          u.status === 'Active' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {u.status || 'Active'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => {
                            setResetModalUser(u);
                            setResetFeedback(null);
                            setTempPass('');
                          }}
                          className="px-2 py-1 text-[11px] font-medium bg-[#FAFAFA] hover:bg-[#EBEBEF] text-[#171717] border border-[#E5E5E5] rounded inline-flex items-center gap-1 transition-colors"
                          title="Administer User Password"
                        >
                          <Key size={11} className="text-[#737373]" />
                          <span>Reset Password</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-[#F4F4F5] rounded border border-[#E5E5E5] text-xs text-[#525252] leading-relaxed">
            <b>Role Switching Governance:</b> As Admin, you have authority to toggle any user between <b>CHAIR</b> and <b>EMPLOYEE</b>. Chairs have full operational and financial access (all reports, investment tracking, clients, deliverables, and ledger entries). Employees have access restricted to assigned projects and tasks.
          </div>
        </div>
      )}

      {/* Employee Management Tab */}
      {subTab === 'employees' && (
        <div className="bg-white border border-[#E5E5E5] rounded p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F4F4F5]">
            <div>
              <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
                Employee Management System
              </h3>
              <p className="text-[11px] text-[#737373] mt-0.5">
                Create team members, assign titles, and promote employees to Chair or reassign roles
              </p>
            </div>
            <button
              onClick={() => {
                setInviteError(null);
                setInviteModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-medium transition-colors"
            >
              <UserPlus size={13} />
              <span>Create Employee</span>
            </button>
          </div>

          {employees.length === 0 ? (
            <div className="py-12 text-center space-y-3 bg-[#FAFAFA] rounded border border-dashed border-[#E5E5E5]">
              <div className="w-10 h-10 rounded-full bg-white border border-[#E5E5E5] flex items-center justify-center mx-auto text-[#737373]">
                <Users size={18} />
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-xs text-[#171717]">No Separate Employee Roster Yet</div>
                  <p className="text-[11px] text-[#737373] max-w-sm mx-auto">
                  ODDHAUSE is currently run by founder and Chair leadership. Click &quot;Create Employee&quot; above to add team members or contractors, or promote them to Chair anytime.
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E5E5] text-[10px] uppercase text-[#A3A3A3] font-semibold bg-[#FAFAFA]">
                    <th className="py-2.5 px-3">Employee Name</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Role & Promotion</th>
                    <th className="py-2.5 px-3">Title / Designation</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F4F5]">
                  {employees.map(emp => (
                    <tr key={emp.id} className="hover:bg-[#FAFAFA]">
                      <td className="py-2.5 px-3 font-semibold text-[#171717]">{emp.name}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#737373]">{emp.email}</td>
                      <td className="py-2.5 px-3">
                        <select
                          value={emp.role}
                          onChange={(e) => handleRoleChange(emp.id, e.target.value as RoleType, emp.name)}
                          className="text-xs bg-[#F4F4F5] hover:bg-[#ECECED] border border-[#E5E5E5] rounded px-2 py-1 font-medium text-[#171717] focus:outline-none cursor-pointer"
                        >
                          <option value="EMPLOYEE">EMPLOYEE</option>
                          <option value="CHAIR">CHAIR (Promote)</option>
                          <option value="PROJECT_MANAGER">PROJECT MANAGER</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-[#737373]">{emp.title}</td>
                      <td className="py-2.5 px-3">
                        <span className={`text-[10px] px-2 py-0.5 rounded font-medium border ${
                          emp.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          emp.status === 'Invited' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                          'bg-neutral-100 text-[#737373] border-neutral-200'
                        }`}>
                          {emp.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1">
                        <button
                          onClick={() => deactivateEmployee(emp.id)}
                          className="px-2 py-0.5 bg-neutral-100 hover:bg-neutral-200 text-[#171717] rounded text-[10px]"
                        >
                          Deactivate
                        </button>
                        <button
                          onClick={() => {
                            requestDelete({
                              recordType: 'Team Member Account',
                              recordName: emp.name,
                              recordSubtitle: `Role: ${emp.role} • Email: ${emp.email}`,
                              recordId: emp.id,
                              isPermanent: true,
                              impactDetails: [
                                'User will immediately lose system authentication and dashboard access.',
                                'Historical audit trails, completed deliverables, and activity records remain safely preserved.'
                              ],
                              confirmLabel: 'Remove Team Member',
                              onConfirm: () => {
                                deleteEmployee(emp.id);
                              }
                            });
                          }}
                          className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-[10px]"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* RBAC Matrix Tab */}
      {subTab === 'rbac' && (
        <div className="bg-white border border-[#E5E5E5] rounded p-4 space-y-4">
          <div className="pb-3 border-b border-[#F4F4F5]">
            <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
              Enforced Role-Based Access Control (RBAC) Matrix
            </h3>
            <p className="text-[11px] text-[#737373] mt-0.5">
              Permissions enforced across Admin, Chair Leadership, and Employees
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E5E5] text-[10px] uppercase text-[#A3A3A3] font-semibold bg-[#FAFAFA]">
                  <th className="py-2.5 px-3">System Capability</th>
                  <th className="py-2.5 px-3 text-center">Admin (Mohammed Nadeem A)</th>
                  <th className="py-2.5 px-3 text-center">Chair Members (Leadership & Financials)</th>
                  <th className="py-2.5 px-3 text-center">Employees / Contractors</th>
                  <th className="py-2.5 px-3">Enforcement Mechanism</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {PERMISSION_MATRIX.map(p => (
                  <tr key={p.name} className="hover:bg-[#FAFAFA]">
                    <td className="py-2.5 px-3 font-medium text-[#171717]">{p.name}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-50 text-emerald-700">
                        <Check size={12} />
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {p.chair ? (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-50 text-emerald-700">
                          <Check size={12} />
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-rose-50 text-rose-700 font-bold">
                          <XIcon size={12} />
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {typeof p.employee === 'boolean' ? (
                        p.employee ? (
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-50 text-emerald-700">
                            <Check size={12} />
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-rose-50 text-rose-700 font-bold">
                            <XIcon size={12} />
                          </span>
                        )
                      ) : (
                        <span className="text-[10px] text-[#737373]">{p.employee}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-[#737373]">
                      {p.mechanism}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Backups Tab */}
      {subTab === 'backups' && (
        <div className="bg-white border border-[#E5E5E5] rounded p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F4F4F5]">
            <div>
              <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
                System Snapshots & Disaster Recovery
              </h3>
              <p className="text-[11px] text-[#737373] mt-0.5">
                Full snapshot archives of actual client workspaces, projects, deliverables, expenses, and invoices
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#F4F4F5] border border-[#E5E5E5] text-[#171717] rounded text-xs font-medium cursor-pointer transition-colors">
                <Upload size={12} />
                <span>Upload JSON</span>
                <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
              </label>
              <button
                onClick={createBackup}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-medium transition-colors"
              >
                <HardDriveDownload size={12} />
                <span>Create Snapshot</span>
              </button>
            </div>
          </div>

          {restoreSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-xs flex items-center gap-2">
              <Check size={14} className="text-emerald-600" />
              <span>{restoreSuccess}</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E5E5] text-[10px] uppercase text-[#A3A3A3] font-semibold bg-[#FAFAFA]">
                  <th className="py-2.5 px-3">Snapshot Reference</th>
                  <th className="py-2.5 px-3">Date Generated</th>
                  <th className="py-2.5 px-3">Records Archive</th>
                  <th className="py-2.5 px-3">Size</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {backups.map(b => (
                  <tr key={b.id} className="hover:bg-[#FAFAFA]">
                    <td className="py-2.5 px-3 font-mono font-medium text-[#171717]">{b.id}</td>
                    <td className="py-2.5 px-3 text-[#737373]">{formatDate(b.createdAt)}</td>
                    <td className="py-2.5 px-3 text-[#525252] text-[11px] font-mono">{b.recordCount} records across {b.tablesCount} modules</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#737373]">{b.size}</td>
                    <td className="py-2.5 px-3">
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-medium">
                        {b.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => handleDownloadBackup(b.id)}
                        className="text-[11px] font-medium text-[#171717] hover:underline"
                      >
                        Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {inviteModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F4F4F5]">
              <h3 className="font-bold text-sm text-[#171717]">Invite New Team Member</h3>
              <button 
                onClick={() => setInviteModalOpen(false)}
                className="text-[#737373] hover:text-[#171717] text-xs font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={inviteForm.name}
                  onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="name@oddhause.com"
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Initial Role</label>
                <select
                  value={inviteForm.role}
                  onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value as RoleType })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                >
                  <option value="EMPLOYEE">Employee (Task Execution)</option>
                  <option value="CHAIR">Chair Member (Leadership & Full Financials)</option>
                  <option value="PROJECT_MANAGER">Project Manager</option>
                  <option value="CONTRACTOR">Contractor</option>
                  <option value="ADMIN">Admin (Full System Control)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Job Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Senior Video Editor"
                  value={inviteForm.title}
                  onChange={(e) => setInviteForm({ ...inviteForm, title: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">
                  Password <span className="font-normal text-[#A3A3A3]">(min 8 chars)</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Set login password (min 8 characters)"
                  value={inviteForm.temporaryPassword}
                  onChange={(e) => setInviteForm({ ...inviteForm, temporaryPassword: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              {inviteError && (
                <div className="p-2 bg-rose-50 border border-rose-200 text-rose-700 rounded text-[11px]">
                  {inviteError}
                </div>
              )}

              <div className="pt-3 border-t border-[#F4F4F5] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(false)}
                  className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] hover:text-[#171717] rounded text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviteLoading || inviteForm.temporaryPassword.length < 8}
                  className="px-3 py-1.5 bg-[#171717] text-white hover:bg-black rounded text-xs font-medium disabled:opacity-50"
                >
                  {inviteLoading ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Super Admin Password Administration Modal */}
      {resetModalUser && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div 
            className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-lg shadow-xl p-5 space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5]">
              <div className="flex items-center gap-2">
                <Key size={16} className="text-[#171717]" />
                <h3 className="text-xs font-bold text-[#171717]">Administer Account Credentials</h3>
              </div>
              <button
                onClick={() => setResetModalUser(null)}
                className="text-[#737373] hover:text-[#171717] p-1"
              >
                <XIcon size={14} />
              </button>
            </div>

            <div className="p-3 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs space-y-1">
              <div className="font-semibold text-[#171717]">{resetModalUser.name}</div>
              <div className="text-[11px] text-[#737373] font-mono">{resetModalUser.email}</div>
              <div className="text-[10px] text-[#A3A3A3]">Role: {resetModalUser.role} • Status: {resetModalUser.status || 'Active'}</div>
            </div>

            {resetFeedback && (
              <div className={`p-2.5 rounded text-xs border ${
                resetFeedback.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {resetFeedback.message}
              </div>
            )}

            <form onSubmit={handleAdminResetSubmit} className="space-y-3">
              <div className="space-y-2">
                <label className="text-[11px] font-semibold text-[#171717]">Reset Method</label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className={`p-2.5 border rounded cursor-pointer transition-colors ${
                    resetType === 'email' ? 'border-[#171717] bg-[#FAFAFA] font-medium' : 'border-[#E5E5E5] text-[#737373]'
                  }`}>
                    <input
                      type="radio"
                      name="resetType"
                      checked={resetType === 'email'}
                      onChange={() => setResetType('email')}
                      className="sr-only"
                    />
                    <div>Send Reset Link</div>
                    <div className="text-[10px] text-[#737373] mt-0.5">Dispatches secure email link</div>
                  </label>

                  <label className={`p-2.5 border rounded cursor-pointer transition-colors ${
                    resetType === 'temp' ? 'border-[#171717] bg-[#FAFAFA] font-medium' : 'border-[#E5E5E5] text-[#737373]'
                  }`}>
                    <input
                      type="radio"
                      name="resetType"
                      checked={resetType === 'temp'}
                      onChange={() => setResetType('temp')}
                      className="sr-only"
                    />
                    <div>Set Temp Password</div>
                    <div className="text-[10px] text-[#737373] mt-0.5">Force change on next login</div>
                  </label>
                </div>
              </div>

              {resetType === 'temp' && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#171717]">Temporary Password</label>
                  <input
                    type="text"
                    required
                    value={tempPass}
                    onChange={(e) => setTempPass(e.target.value)}
                    placeholder="Enter temporary password (min 8 chars)"
                    className="w-full px-3 py-1.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs text-[#171717] focus:outline-none focus:border-[#171717] font-mono"
                  />
                  <p className="text-[10px] text-[#737373]">
                    User will be forced to change this password immediately upon their next authentication.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F4F4F5]">
                <button
                  type="button"
                  onClick={() => setResetModalUser(null)}
                  className="px-3 py-1.5 text-xs text-[#737373] hover:bg-[#F4F4F5] rounded border border-[#E5E5E5]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={resetLoading || (resetType === 'temp' && tempPass.length < 8)}
                  className="px-3.5 py-1.5 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded disabled:opacity-50"
                >
                  {resetLoading ? 'Processing...' : resetType === 'email' ? 'Dispatch Reset Email' : 'Assign Temp Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
