'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import oddhauseLogo from '@/lib/OddHause_WhiteBg-removebg-preview.png';
import { useAgency } from '@/context/AgencyContext';
import LoginPage from './login/page';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { AICopilotDrawer } from '@/components/layout/AICopilotDrawer';
import { ActionModals } from '@/components/modals/ActionModals';
import { AccountSettingsModal } from '@/components/modals/AccountSettingsModal';
import { DeleteConfirmationModal } from '@/components/modals/DeleteConfirmationModal';

import { DashboardOverview } from '@/components/dashboard/DashboardOverview';
import { ClientsView } from '@/components/clients/ClientsView';
import { ProjectsView } from '@/components/projects/ProjectsView';
import { DeliverablesView } from '@/components/deliverables/DeliverablesView';
import { TeamTasksView } from '@/components/tasks/TeamTasksView';
import { FinanceView } from '@/components/finance/FinanceView';
import { AdminView } from '@/components/admin/AdminView';
import { MeetingsView } from '@/components/meetings/MeetingsView';
import { RecycleBinView } from '@/components/recycle-bin/RecycleBinView';
import { ColdCallsView } from '@/components/cold-calls/ColdCallsView';
import { AuditLogsView } from '@/components/audit-logs/AuditLogsView';
import { DocumentsView } from '@/components/documents/DocumentsView';

export default function HomePage() {
  const { 
    activeTab, 
    isAuthenticated, 
    isLoadingAuth, 
    isAccountSettingsOpen, 
    setIsAccountSettingsOpen 
  } = useAgency();

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // 1. Session verification loading screen
  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-[#F4F4F5] flex flex-col items-center justify-center p-4">
        <div className="bg-white border border-[#E5E5E5] rounded-lg p-8 shadow-sm text-center max-w-sm w-full space-y-4">
          <Image 
            src={oddhauseLogo} 
            alt="ODDHAUSE" 
            width={160} 
            height={44} 
            className="h-9 w-auto mx-auto object-contain"
            priority
          />
          <div className="flex items-center justify-center gap-2 text-xs text-[#737373]">
            <Loader2 size={14} className="animate-spin text-[#171717]" />
            <span>Verifying enterprise security session...</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated -> Display Corporate Login Page
  if (!isAuthenticated) {
    return <LoginPage />;
  }

  // 3. Authenticated -> Render Full Dashboard
  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardOverview />;
      case 'clients':
        return <ClientsView />;
      case 'cold-calls':
        return <ColdCallsView />;
      case 'projects':
        return <ProjectsView />;
      case 'deliverables':
        return <DeliverablesView />;
      case 'meetings':
        return <MeetingsView />;
      case 'documents':
        return <DocumentsView />;
      case 'recycle-bin':
        return <RecycleBinView />;
      case 'audit-logs':
        return <AuditLogsView />;
      case 'tasks':
        return <TeamTasksView />;
      case 'expenses':
        return <FinanceView initialSubTab="expenses" />;
      case 'transactions':
        return <FinanceView initialSubTab="transactions" />;
      case 'investments':
        return <FinanceView initialSubTab="investments" />;
      case 'invoices':
        return <FinanceView initialSubTab="invoices" />;
      case 'finance-analytics':
        return <FinanceView initialSubTab="overview" />;
      case 'employees':
        return <AdminView initialSubTab="employees" />;
      case 'roles':
        return <AdminView initialSubTab="rbac" />;
      case 'backups':
        return <AdminView initialSubTab="backups" />;
      case 'settings':
        return <AdminView initialSubTab="leadership" />;
      default:
        return <DashboardOverview />;
    }
  };

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#F4F4F5]">
      {/* Fixed Left Navigation Sidebar (Desktop) & Slide-Over Drawer (Mobile) */}
      <Sidebar
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Surface */}
      <div className="flex-1 flex flex-col min-w-0 h-[100dvh] overflow-hidden">
        {/* Compact Top Navigation Bar */}
        <TopBar onOpenMobileMenu={() => setIsMobileSidebarOpen(true)} />

        {/* Analytical Workspace Area */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-5 bg-[#F4F4F5]">
          <div className="max-w-[1600px] mx-auto">
            {renderActiveView()}
          </div>
        </main>
      </div>

      {/* Global Overlays & Modals */}
      <CommandPalette />
      <AICopilotDrawer />
      <ActionModals />
      <DeleteConfirmationModal />
      <AccountSettingsModal 
        isOpen={isAccountSettingsOpen} 
        onClose={() => setIsAccountSettingsOpen(false)} 
      />
    </div>
  );
}

