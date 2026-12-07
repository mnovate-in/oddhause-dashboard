'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import oddhauseLogo from '@/lib/OddHause_WhiteBg-removebg-preview.png';
import { 
  LayoutDashboard, 
  Users, 
  FolderKanban, 
  FileCheck2, 
  Receipt, 
  TrendingDown, 
  LineChart, 
  ShieldCheck, 
  Settings, 
  HardDriveDownload,
  ChevronRight,
  UserCog,
  Building,
  Calendar,
  Trash2,
  PhoneCall,
  History,
  LogOut,
  KeyRound,
  FileText,
  X
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isMobileOpen = false, onCloseMobile }) => {
  const { 
    activeTab, 
    setActiveTab, 
    setSelectedClientId, 
    deliverables, 
    meetings,
    recycleBin,
    coldCalls,
    currentUser, 
    users, 
    switchUserAccount,
    isAdmin,
    isChair,
    logout,
    setIsAccountSettingsOpen
  } = useAgency();

  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);

  const pendingDeliverablesCount = deliverables.filter(d => d.status !== 'Completed').length;
  const upcomingMeetingsCount = meetings.filter(m => m.status === 'Scheduled' || m.status === 'In Progress').length;
  const pendingColdCallsCount = coldCalls.filter(c => c.callStatus === 'Not Started' || c.callStatus === 'Follow-Up Required').length;
  const recycleBinCount = recycleBin.length;

  const handleSelectNav = (id: string) => {
    setActiveTab(id);
    if (id !== 'clients') {
      setSelectedClientId(null);
    }
    onCloseMobile?.();
  };

  const sidebarContent = (
    <aside className="w-[240px] md:w-[205px] flex-shrink-0 bg-white border-r border-[#E5E5E5] flex flex-col h-[100dvh] md:h-screen select-none z-20">
      {/* Brand Header with Real Logo */}
      <div className="h-14 px-3 border-b border-[#E5E5E5] flex items-center justify-between gap-2">
        <div className="flex items-center min-w-0 flex-1 overflow-hidden py-1">
          <Image 
            src={oddhauseLogo} 
            alt="ODDHAUSE" 
            width={160} 
            height={43} 
            className="h-9 w-auto max-w-[145px] object-contain object-left"
            priority
          />
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <div className="px-1.5 py-0.5 text-[9px] font-mono font-medium bg-[#F4F4F5] text-[#525252] rounded border border-[#E5E5E5]">
            {isAdmin ? 'ADMIN' : isChair ? 'CHAIR' : 'STAFF'}
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="md:hidden p-1 text-[#737373] hover:text-[#171717] rounded hover:bg-[#F4F4F5]"
              aria-label="Close navigation menu"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Navigation Links — Simple & Understandable */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {/* MAIN NAVIGATION */}
        <div className="space-y-0.5">
          <div className="px-2 text-[10px] font-semibold text-[#A3A3A3] tracking-wider mb-1 uppercase">
            Operations
          </div>
          <button
            onClick={() => handleSelectNav('dashboard')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'dashboard' 
                ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <LayoutDashboard size={14} className={activeTab === 'dashboard' ? 'text-[#171717]' : 'text-[#737373]'} />
              <span>Overview</span>
            </div>
          </button>
          <button
            onClick={() => handleSelectNav('clients')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'clients' 
                ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Users size={14} className={activeTab === 'clients' ? 'text-[#171717]' : 'text-[#737373]'} />
              <span>Clients</span>
            </div>
          </button>
          <button
            onClick={() => handleSelectNav('cold-calls')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'cold-calls' 
                ? 'bg-[#137333]/10 text-[#137333] font-semibold border border-[#137333]/20' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <PhoneCall size={14} className={activeTab === 'cold-calls' ? 'text-[#137333]' : 'text-[#737373]'} />
              <span>Cold Calls</span>
            </div>
            {pendingColdCallsCount > 0 ? (
              <span className="text-[10px] bg-[#137333] text-white px-1.5 py-0.2 rounded font-mono font-medium">
                {pendingColdCallsCount}
              </span>
            ) : (
              <span className="text-[9px] bg-neutral-100 text-[#525252] px-1 rounded font-medium">
                Sheets
              </span>
            )}
          </button>
          <button
            onClick={() => handleSelectNav('projects')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'projects' 
                ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <FolderKanban size={14} className={activeTab === 'projects' ? 'text-[#171717]' : 'text-[#737373]'} />
              <span>Projects</span>
            </div>
          </button>
          <button
            onClick={() => handleSelectNav('deliverables')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'deliverables' 
                ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <FileCheck2 size={14} className={activeTab === 'deliverables' ? 'text-[#171717]' : 'text-[#737373]'} />
              <span>Deliverables</span>
            </div>
            {pendingDeliverablesCount > 0 && (
              <span className="text-[10px] bg-[#171717] text-white px-1.5 py-0.2 rounded font-mono font-medium">
                {pendingDeliverablesCount}
              </span>
            )}
          </button>
          <button
            onClick={() => handleSelectNav('meetings')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'meetings' 
                ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Calendar size={14} className={activeTab === 'meetings' ? 'text-[#171717]' : 'text-[#737373]'} />
              <span>Meetings</span>
            </div>
            {upcomingMeetingsCount > 0 && (
              <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.2 rounded font-mono font-medium">
                {upcomingMeetingsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => handleSelectNav('documents')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'documents' 
                ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <FileText size={14} className={activeTab === 'documents' ? 'text-[#171717]' : 'text-[#737373]'} />
              <span>{isAdmin ? 'Documents & SOPs' : isChair ? 'SOPs' : 'Assigned SOPs'}</span>
            </div>
            <span className="text-[9px] bg-rose-50 text-rose-700 border border-rose-200 px-1 rounded font-medium">
              PDF
            </span>
          </button>
          {(isAdmin || isChair) && (
            <button
              onClick={() => handleSelectNav('recycle-bin')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
                activeTab === 'recycle-bin' 
                  ? 'bg-rose-50 text-rose-800 font-semibold border border-rose-200' 
                  : 'text-[#737373] hover:text-rose-700 hover:bg-rose-50/50'
              }`}
            >
              <div className="flex items-center gap-2">
                <Trash2 size={14} className={activeTab === 'recycle-bin' ? 'text-rose-700' : 'text-[#737373]'} />
                <span>Recycle Bin</span>
              </div>
              {recycleBinCount > 0 && (
                <span className="text-[10px] bg-rose-600 text-white px-1.5 py-0.2 rounded font-mono font-medium">
                  {recycleBinCount}
                </span>
              )}
            </button>
          )}
        </div>

        {/* FINANCIAL RECONCILIATION */}
        <div className="space-y-0.5">
          <div className="px-2 text-[10px] font-semibold text-[#A3A3A3] tracking-wider mb-1 uppercase">
            Financials
          </div>
          <button
            onClick={() => handleSelectNav('transactions')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'transactions' 
                ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Receipt size={14} className={activeTab === 'transactions' ? 'text-[#171717]' : 'text-[#737373]'} />
              <span>Income Tracker</span>
            </div>
          </button>
          <button
            onClick={() => handleSelectNav('expenses')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'expenses' 
                ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <TrendingDown size={14} className={activeTab === 'expenses' ? 'text-[#171717]' : 'text-[#737373]'} />
              <span>Expense Tracker</span>
            </div>
          </button>
          <button
            onClick={() => handleSelectNav('investments')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'investments' 
                ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <LineChart size={14} className={activeTab === 'investments' ? 'text-[#171717]' : 'text-[#737373]'} />
              <span>Investment Tracker</span>
            </div>
            <span className="text-[9px] bg-purple-50 text-purple-700 border border-purple-200 px-1 rounded font-medium">
              IPO
            </span>
          </button>
          <button
            onClick={() => handleSelectNav('finance-analytics')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
              activeTab === 'finance-analytics' 
                ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Building size={14} className={activeTab === 'finance-analytics' ? 'text-[#171717]' : 'text-[#737373]'} />
              <span>Financial Reports</span>
            </div>
          </button>
        </div>

        {/* GOVERNANCE & AUDIT (Visible to Admin & Chair) */}
        {(isAdmin || isChair) && (
          <div className="space-y-0.5">
            <div className="px-2 text-[10px] font-semibold text-[#A3A3A3] tracking-wider mb-1 uppercase">
              Governance
            </div>
            <button
              onClick={() => handleSelectNav('audit-logs')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
                activeTab === 'audit-logs' 
                  ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                  : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
              }`}
            >
              <div className="flex items-center gap-2">
                <History size={14} className={activeTab === 'audit-logs' ? 'text-[#171717]' : 'text-[#737373]'} />
                <span>Activity Audit Log</span>
              </div>
            </button>
            {isAdmin && (
              <>
                <button
                  onClick={() => handleSelectNav('employees')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
                    activeTab === 'employees' 
                      ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                      : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <UserCog size={14} className={activeTab === 'employees' ? 'text-[#171717]' : 'text-[#737373]'} />
                    <span>Employee Mgmt</span>
                  </div>
                </button>
                <button
                  onClick={() => handleSelectNav('roles')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
                    activeTab === 'roles' 
                      ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                      : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className={activeTab === 'roles' ? 'text-[#171717]' : 'text-[#737373]'} />
                    <span>Roles & RBAC</span>
                  </div>
                </button>
                <button
                  onClick={() => handleSelectNav('backups')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
                    activeTab === 'backups' 
                      ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                      : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <HardDriveDownload size={14} className={activeTab === 'backups' ? 'text-[#171717]' : 'text-[#737373]'} />
                    <span>Backups</span>
                  </div>
                </button>
                <button
                  onClick={() => handleSelectNav('settings')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
                    activeTab === 'settings' 
                      ? 'bg-[#F4F4F5] text-[#171717] font-semibold' 
                      : 'text-[#737373] hover:text-[#171717] hover:bg-[#FAFAFA]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Settings size={14} className={activeTab === 'settings' ? 'text-[#171717]' : 'text-[#737373]'} />
                    <span>Settings</span>
                  </div>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Authenticated User Footer & Security Menu */}
      <div className="p-2.5 border-t border-[#E5E5E5] bg-white relative">
        <div 
          onClick={() => setShowAccountSwitcher(!showAccountSwitcher)}
          className="flex items-center justify-between p-1.5 rounded hover:bg-[#F4F4F5] transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className={`w-7 h-7 rounded text-white font-semibold text-xs flex items-center justify-center flex-shrink-0 ${
              isAdmin ? 'bg-[#171717]' : 'bg-neutral-600'
            }`}>
              {currentUser.avatar || currentUser.name.substring(0, 1)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#171717] truncate leading-tight">
                {currentUser.name}
              </div>
              <div className="text-[10px] text-[#737373] truncate leading-none mt-0.5">
                {isAdmin ? 'Admin' : isChair ? 'Chair Member' : 'Operational Staff'}
              </div>
            </div>
          </div>
          <ChevronRight size={13} className="text-[#A3A3A3] group-hover:text-[#171717]" />
        </div>

        {/* Authenticated Account Menu Dropdown */}
        {showAccountSwitcher && (
          <div className="absolute bottom-16 left-2 right-2 bg-white border border-[#E5E5E5] shadow-xl rounded-md p-2 z-50 text-xs space-y-1.5 animate-in fade-in zoom-in-95">
            <div className="px-2 py-1 border-b border-[#F4F4F5]">
              <div className="font-bold text-[#171717] text-xs truncate">{currentUser.name}</div>
              <div className="text-[10px] text-[#737373] truncate font-mono">{currentUser.email}</div>
              <div className="mt-1">
                <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-medium ${
                  isAdmin 
                    ? 'bg-[#171717] text-white' 
                    : isChair 
                    ? 'bg-purple-100 text-purple-800 border border-purple-200' 
                    : 'bg-neutral-100 text-[#525252]'
                }`}>
                  {currentUser.role}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setShowAccountSwitcher(false);
                setIsAccountSettingsOpen(true);
              }}
              className="w-full text-left p-1.5 rounded hover:bg-[#F4F4F5] text-[#171717] flex items-center gap-2 transition-colors"
            >
              <KeyRound size={13} className="text-[#737373]" />
              <span>Password & Security</span>
            </button>

            {isAdmin && (
              <button
                onClick={() => {
                  setShowAccountSwitcher(false);
                  handleSelectNav('employees');
                }}
                className="w-full text-left p-1.5 rounded hover:bg-[#F4F4F5] text-[#171717] flex items-center gap-2 transition-colors"
              >
                <UserCog size={13} className="text-[#737373]" />
                <span>User Management</span>
              </button>
            )}

            <div className="border-t border-[#F4F4F5] my-1" />

            <button
              onClick={() => {
                setShowAccountSwitcher(false);
                logout();
              }}
              className="w-full text-left p-1.5 rounded hover:bg-rose-50 text-rose-600 flex items-center gap-2 transition-colors font-medium"
            >
              <LogOut size={13} className="text-rose-500" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar (unchanged) */}
      <div className="hidden md:flex flex-shrink-0">{sidebarContent}</div>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
