'use client';

import React, { useState } from 'react';
import { 
  Search, 
  Bell, 
  Sparkles, 
  Plus, 
  ChevronRight, 
  FolderPlus, 
  UserPlus, 
  FileCheck, 
  CheckSquare, 
  Receipt,
  TrendingDown,
  Calendar,
  PhoneCall,
  History,
  X,
  Menu
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';

interface TopBarProps {
  onOpenMobileMenu?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu }) => {
  const { 
    activeTab, 
    setActiveTab, 
    selectedClientId, 
    clients, 
    operationalUpdates, 
    isAdmin,
    isChair,
    currentUser,
    setIsCopilotOpen, 
    setIsCommandPaletteOpen, 
    setActiveModal 
  } = useAgency();

  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const selectedClient = clients.find(c => c.id === selectedClientId);

  const getBreadcrumb = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Overview / Dashboard';
      case 'clients':
        return selectedClient ? `Agency / Clients / ${selectedClient.name}` : 'Agency / Clients';
      case 'cold-calls':
        return 'Outreach / Cold Calls Tracker';
      case 'projects':
        return 'Agency / Projects & Deliverables';
      case 'deliverables':
        return 'Agency / Deliverables';
      case 'meetings':
        return 'Operations / Meetings & Schedule';
      case 'recycle-bin':
        return 'Governance / Recycle Bin & Recovery';
      case 'audit-logs':
        return 'Governance / Activity Audit Log';
      case 'tasks':
        return 'Agency / Operational Tasks';
      case 'expenses':
        return 'Agency / Project Expenses';
      case 'transactions':
        return 'Finance / Transactions Ledger';
      case 'invoices':
        return 'Finance / Invoices';
      case 'finance-analytics':
        return 'Finance / Treasury Analytics';
      case 'employees':
        return 'Administration / Employee Management';
      case 'roles':
        return 'Administration / Roles & Permissions';
      case 'settings':
        return 'Administration / System Settings';
      case 'backups':
        return 'Administration / Backups';
      default:
        return 'ODDHAUSE OS';
    }
  };

  return (
    <header className="h-14 bg-white border-b border-[#E5E5E5] px-3 md:px-5 flex items-center justify-between gap-2 flex-shrink-0 z-10">
      {/* Left: Mobile Menu Trigger + Breadcrumbs */}
      <div className="flex items-center gap-2 min-w-0 text-xs text-[#737373]">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="md:hidden p-1.5 -ml-1 text-[#171717] hover:bg-[#F4F4F5] rounded flex-shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu size={18} />
          </button>
        )}
        <span className="text-[#171717] font-medium truncate">{getBreadcrumb()}</span>
      </div>

      {/* Right Utility Controls */}
      <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
        {/* Search Field & Shortcut */}
        <button
          onClick={() => setIsCommandPaletteOpen(true)}
          className="flex items-center gap-2 px-2 sm:px-3 py-1.5 bg-[#F4F4F5] hover:bg-[#EBEBEF] text-[#737373] hover:text-[#171717] rounded text-xs border border-[#E5E5E5] transition-colors w-9 sm:w-60 md:w-72 justify-center sm:justify-between whitespace-nowrap"
          title="Search clients, projects, tasks..."
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Search size={13} className="text-[#A3A3A3] flex-shrink-0" />
            <span className="hidden sm:inline text-[11px] text-[#A3A3A3] truncate">Search clients, projects, tasks...</span>
          </div>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono bg-white text-[#737373] border border-[#E5E5E5] rounded whitespace-nowrap flex-shrink-0">
            Ctrl K
          </kbd>
        </button>

        {/* AI Copilot Button */}
        <button
          onClick={() => setIsCopilotOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-[#F4F4F5] text-[#171717] border border-[#E5E5E5] rounded text-xs font-medium transition-colors"
          title="Open AI Copilot"
        >
          <Sparkles size={13} className="text-[#171717]" />
          <span className="hidden sm:inline">Copilot</span>
        </button>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-1.5 text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] rounded relative transition-colors"
            title="Operational Updates"
          >
            <Bell size={16} />
            {operationalUpdates.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-[#DC2626] rounded-full" />
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-[calc(100vw-24px)] sm:w-80 bg-white border border-[#E5E5E5] shadow-lg rounded p-3 z-50 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#E5E5E5] mb-2">
                <span className="font-semibold text-[#171717]">Operational Updates</span>
                <span className="text-[10px] bg-[#F4F4F5] px-1.5 py-0.5 rounded text-[#737373]">
                  {operationalUpdates.length} active
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {operationalUpdates.length === 0 ? (
                  <div className="text-center py-4 text-[#A3A3A3] text-xs">
                    No active updates.
                  </div>
                ) : (
                  operationalUpdates.map(u => (
                    <div 
                      key={u.id}
                      className="p-2 rounded border text-xs bg-[#FAFAFA] border-[#E5E5E5] text-[#171717]"
                    >
                      <div className="flex items-center justify-between font-medium">
                        <span>{u.title}</span>
                        <span className="text-[10px] text-[#737373]">{u.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-[#525252] mt-0.5">{u.description}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="mt-2.5 pt-2 border-t border-[#E5E5E5] flex justify-end">
                <button 
                  onClick={() => setShowNotifications(false)}
                  className="text-[#737373] hover:text-[#171717] text-[11px]"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Action Button with Dropdown (Role-Aware) */}
        <div className="relative">
          <button
            onClick={() => setIsQuickMenuOpen(!isQuickMenuOpen)}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded transition-colors shadow-sm"
          >
            <Plus size={13} />
            <span className="hidden sm:inline">Create</span>
          </button>

          {isQuickMenuOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white border border-[#E5E5E5] shadow-lg rounded py-1 z-50 text-xs">
              <button
                onClick={() => { setActiveModal('new-project'); setIsQuickMenuOpen(false); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#F4F4F5] flex items-center gap-2 text-[#171717]"
              >
                <FolderPlus size={13} className="text-[#737373]" />
                <span>New Project</span>
              </button>
              <button
                onClick={() => { setActiveModal('new-deliverable'); setIsQuickMenuOpen(false); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#F4F4F5] flex items-center gap-2 text-[#171717]"
              >
                <FileCheck size={13} className="text-[#737373]" />
                <span>New Deliverable</span>
              </button>
              <button
                onClick={() => { setActiveModal('new-task'); setIsQuickMenuOpen(false); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#F4F4F5] flex items-center gap-2 text-[#171717]"
              >
                <CheckSquare size={13} className="text-[#737373]" />
                <span>New Task</span>
              </button>
              <button
                onClick={() => { setActiveModal('new-client'); setIsQuickMenuOpen(false); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#F4F4F5] flex items-center gap-2 text-[#171717]"
              >
                <UserPlus size={13} className="text-[#737373]" />
                <span>Add Client</span>
              </button>
              <button
                onClick={() => { setActiveTab('meetings'); setIsQuickMenuOpen(false); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#F4F4F5] flex items-center gap-2 text-[#171717]"
              >
                <Calendar size={13} className="text-[#737373]" />
                <span>Schedule Meeting</span>
              </button>
              <button
                onClick={() => { setActiveTab('cold-calls'); setIsQuickMenuOpen(false); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#F4F4F5] flex items-center gap-2 text-[#171717]"
              >
                <PhoneCall size={13} className="text-[#737373]" />
                <span>Cold Calls Tracker</span>
              </button>

              {/* Financial Actions for Admin & Chair */}
              <div className="border-t border-[#E5E5E5] my-1" />
              <button
                onClick={() => { setActiveModal('new-transaction'); setIsQuickMenuOpen(false); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#F4F4F5] flex items-center gap-2 text-[#171717]"
              >
                <Receipt size={13} className="text-[#737373]" />
                <span>New Transaction</span>
              </button>
              <button
                onClick={() => { setActiveModal('new-expense'); setIsQuickMenuOpen(false); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#F4F4F5] flex items-center gap-2 text-[#171717]"
              >
                <TrendingDown size={13} className="text-[#737373]" />
                <span>New Expense</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
