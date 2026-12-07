'use client';

import React from 'react';
import { 
  Users, 
  FolderKanban, 
  FileCheck2, 
  Receipt, 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  Building, 
  DollarSign, 
  AlertCircle,
  Wallet
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { KPICard } from './KPICard';
import { CashFlowChart } from './CashFlowChart';
import { RevenueBreakdownPanel } from './RevenueBreakdownPanel';
import { ActiveProjectsSection } from './ActiveProjectsSection';
import { TransactionsTable } from './TransactionsTable';
import { OperationalUpdates } from './OperationalUpdates';
import { formatCurrency, formatDate } from '@/lib/utils';

export const DashboardOverview: React.FC = () => {
  const { 
    clients, 
    projects, 
    deliverables, 
    tasks,
    meetings,
    expenses,
    transactions,
    investments,
    timeRange, 
    setTimeRange,
    isAdmin,
    isChair,
    isEmployee,
    canAccessFinancials,
    currentUser,
    totalClientContractValue,
    totalPaymentsReceived,
    totalOutstandingReceivables,
    totalActualExpenses,
    totalCompanyRevenueGenerated,
    totalAvailableCashAfterExpenses,
    totalInvestedAmount,
    totalInvestmentReturns,
    totalInvestmentProfit
  } = useAgency();

  const activeClientsCount = clients.filter(c => c.status === 'Active').length;
  const activeProjectsCount = projects.filter(p => p.status !== 'Completed').length;
  const pendingDeliverables = deliverables.filter(d => d.status !== 'Completed');
  const activeTasksCount = tasks.filter(t => t.status !== 'Completed').length;
  const upcomingMeetingsCount = meetings.filter(m => m.status === 'Scheduled' || m.status === 'In Progress').length;

  const clientsWithBalance = clients.filter(c => c.outstandingBalance > 0).length;
  const incomeTxnCount = transactions.filter(t => t.type === 'Income').length;
  const investmentRoiPct = totalInvestedAmount > 0
    ? ((totalInvestmentProfit / totalInvestedAmount) * 100).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 bg-white border border-[#E5E5E5] rounded p-3 sm:p-4">
        <div className="min-w-0">
          <h1 className="text-base sm:text-2xl font-bold text-[#171717] tracking-tight flex items-center flex-wrap gap-1.5 sm:gap-2">
            <span className="truncate">{isAdmin ? 'Welcome, Super Admin' : `Welcome back, ${currentUser.name}`}</span>
            <span className={`text-[9px] sm:text-[10px] font-semibold px-1.5 sm:px-2 py-0.5 rounded whitespace-nowrap flex-shrink-0 ${
              isAdmin 
                ? 'bg-[#171717] text-white' 
                : isChair 
                ? 'bg-purple-100 text-purple-800 border border-purple-200' 
                : 'bg-neutral-200 text-[#171717]'
            }`}>
              {isAdmin ? 'Admin' : isChair ? 'Chair Member' : 'Operational Staff'}
            </span>
          </h1>
          <p className="text-[11px] sm:text-xs text-[#737373] mt-0.5">
            {canAccessFinancials 
              ? 'Verified operational and dynamic financial overview of ODDHAUSE.' 
              : 'Operational workspace, assigned deliverables, tasks, and project execution.'}
          </p>
        </div>
      </div>

      {/* KPI Cards: Financial for Admin & Chair, Operational for Employees */}
      {canAccessFinancials ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5">
            <KPICard
              label="Total Amount Generated (Company Revenue)"
              value={formatCurrency(totalCompanyRevenueGenerated)}
              subValue={`₹${totalPaymentsReceived.toLocaleString('en-IN')} client + ₹${totalInvestmentProfit.toLocaleString('en-IN')} investment profit`}
              change="Realized Receipts"
              trend="up"
              meta="All revenue streams combined"
              icon={<DollarSign size={15} />}
            />
            <KPICard
              label="Available Money (After Expenses)"
              value={formatCurrency(totalAvailableCashAfterExpenses)}
              subValue={`₹${totalCompanyRevenueGenerated.toLocaleString('en-IN')} minus ₹${totalActualExpenses.toLocaleString('en-IN')} expenses`}
              change="Liquid Net Funds"
              trend="up"
              meta="Actual available cash"
              icon={<Wallet size={15} />}
            />
            <KPICard
              label="Total Client Contract Value"
              value={formatCurrency(totalClientContractValue)}
              subValue={`${clients.length} client account${clients.length === 1 ? '' : 's'}`}
              change="Master Contracts"
              trend="neutral"
              meta="Confirmed commercial scope"
              icon={<Receipt size={15} />}
            />
            <KPICard
              label="Outstanding Receivables"
              value={formatCurrency(totalOutstandingReceivables)}
              subValue={clientsWithBalance > 0 ? `Across ${clientsWithBalance} client${clientsWithBalance === 1 ? '' : 's'}` : 'All balances settled'}
              change={totalOutstandingReceivables > 0 ? 'Pending Collection' : 'Settled'}
              trend={totalOutstandingReceivables > 0 ? 'down' : 'neutral'}
              meta="Scheduled for collection"
              icon={<AlertCircle size={15} />}
            />
          </div>

          {/* Reconciled Financial Performance Bar */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-3.5">
            <div className="bg-white border border-[#E5E5E5] rounded p-2.5 sm:p-3.5 flex items-center justify-between gap-1.5 min-w-0">
              <div className="min-w-0">
                <span className="text-[9px] sm:text-[10px] font-semibold text-[#737373] uppercase tracking-wider block truncate">
                  Client Payments Received
                </span>
                <div className="text-sm sm:text-xl font-bold text-[#15803D] tabular-nums mt-0.5 truncate">
                  {formatCurrency(totalPaymentsReceived)}
                </div>
                <div className="text-[10px] sm:text-[11px] text-[#737373] mt-0.5 truncate">
                  {incomeTxnCount} verified income transaction{incomeTxnCount === 1 ? '' : 's'}
                </div>
              </div>
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
                <DollarSign size={14} className="sm:w-4 sm:h-4" />
              </div>
            </div>

            <div className="bg-white border border-[#E5E5E5] rounded p-2.5 sm:p-3.5 flex items-center justify-between gap-1.5 min-w-0">
              <div className="min-w-0">
                <span className="text-[9px] sm:text-[10px] font-semibold text-[#737373] uppercase tracking-wider block truncate">
                  Total Agency Expenses
                </span>
                <div className="text-sm sm:text-xl font-bold text-[#DC2626] tabular-nums mt-0.5 truncate">
                  -{formatCurrency(totalActualExpenses)}
                </div>
                <div className="text-[10px] sm:text-[11px] text-[#737373] mt-0.5 truncate">
                  {expenses.length} recorded expense{expenses.length === 1 ? '' : 's'}
                </div>
              </div>
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700 flex-shrink-0">
                <TrendingDown size={14} className="sm:w-4 sm:h-4" />
              </div>
            </div>

            <div className="col-span-2 md:col-span-1 bg-white border border-[#E5E5E5] rounded p-2.5 sm:p-3.5 flex items-center justify-between gap-1.5 min-w-0">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] sm:text-[10px] font-semibold text-[#737373] uppercase tracking-wider truncate">
                    Investment Profit (Added to Revenue)
                  </span>
                  <span className="text-[9px] bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.2 rounded font-medium whitespace-nowrap flex-shrink-0">
                    {investments.length} record{investments.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="text-sm sm:text-xl font-bold text-[#171717] tabular-nums mt-0.5 truncate">
                  {totalInvestmentProfit >= 0 ? '+' : ''}{formatCurrency(totalInvestmentProfit)} <span className="text-[10px] sm:text-xs font-medium text-[#15803D]">({Number(investmentRoiPct) >= 0 ? '+' : ''}{investmentRoiPct}%)</span>
                </div>
                <div className="text-[10px] sm:text-[11px] text-[#737373] mt-0.5 truncate">
                  Invested: {formatCurrency(totalInvestedAmount)} • Returned: {formatCurrency(totalInvestmentReturns)}
                </div>
              </div>
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-700 flex-shrink-0">
                <Building size={14} className="sm:w-4 sm:h-4" />
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Employee Operational KPI Cards */
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5">
          <KPICard
            label="Active Client Workspaces"
            value={activeClientsCount.toString()}
            subValue="Assigned corporate partners"
            change="Production Status"
            trend="neutral"
            meta="Active Client Portfolios"
            icon={<Users size={15} />}
          />
          <KPICard
            label="Assigned Projects"
            value={activeProjectsCount.toString()}
            subValue="In production pipeline"
            change="Active Workflows"
            trend="up"
            meta="Delivery milestones"
            icon={<FolderKanban size={15} />}
          />
          <KPICard
            label="Pending Deliverables"
            value={pendingDeliverables.length.toString()}
            subValue="Video, scripts, and designs"
            change="Requires Action"
            trend={pendingDeliverables.length > 0 ? 'down' : 'neutral'}
            meta="Quality review queue"
            icon={<FileCheck2 size={15} />}
          />
          <KPICard
            label="Operational Tasks"
            value={activeTasksCount.toString()}
            subValue={`${upcomingMeetingsCount} upcoming meetings`}
            change="Daily Queue"
            trend="neutral"
            meta="Personal schedule"
            icon={<Calendar size={15} />}
          />
        </div>
      )}

      {/* Centralized Operational Updates Section */}
      <OperationalUpdates />

      {/* Financial Charts & Revenue Breakdown (Admin & Chair Only) */}
      {canAccessFinancials && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-stretch">
          <div className="lg:col-span-2">
            <CashFlowChart />
          </div>
          <div className="lg:col-span-1">
            <RevenueBreakdownPanel />
          </div>
        </div>
      )}

      {/* Active Projects & Deliverables */}
      <div>
        <ActiveProjectsSection />
      </div>

      {/* Financial Ledger (Admin & Chair Only) */}
      {canAccessFinancials && (
        <div>
          <TransactionsTable />
        </div>
      )}
    </div>
  );
};
