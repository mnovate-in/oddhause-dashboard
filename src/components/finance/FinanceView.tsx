'use client';

import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  Plus, 
  Download, 
  FileText, 
  Receipt, 
  TrendingUp, 
  TrendingDown, 
  Building, 
  Calendar, 
  Wallet,
  Trash2,
  Edit2,
  Check,
  X,
  Lock
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { formatCurrency, formatDate } from '@/lib/utils';
import { CashFlowChart } from '../dashboard/CashFlowChart';
import { RevenueBreakdownPanel } from '../dashboard/RevenueBreakdownPanel';
import { TransactionsTable } from '../dashboard/TransactionsTable';
import { ExpenseItem, InvestmentRecord } from '@/types';

interface FinanceViewProps {
  initialSubTab?: 'overview' | 'expenses' | 'investments' | 'invoices' | 'transactions';
}

export const FinanceView: React.FC<FinanceViewProps> = ({ initialSubTab = 'overview' }) => {
  const { 
    clients,
    invoices, 
    updateInvoiceStatus, 
    deleteInvoice,
    requestDelete,
    setActiveModal, 
    setActiveTab,
    exportTransactionsToCSV, 
    transactions,
    expenses,
    updateExpense,
    deleteExpense,
    investments,
    addInvestment,
    updateInvestment,
    deleteInvestment,
    canAccessFinancials,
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

  const [subTab, setSubTab] = useState<'overview' | 'expenses' | 'investments' | 'invoices' | 'transactions'>(initialSubTab);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Editing state for Investment
  const [editingInvestment, setEditingInvestment] = useState<InvestmentRecord | null>(null);
  const [isNewInvestmentModalOpen, setIsNewInvestmentModalOpen] = useState(false);
  const [newInvestmentForm, setNewInvestmentForm] = useState({
    investmentDate: new Date().toISOString().split('T')[0],
    investmentType: 'IPO Allocation',
    investedIn: 'Jio Platforms IPO',
    investedAmount: 13428,
    returnsIn: 'Demat Equity Returns',
    returnsAmount: 16038,
    profitAmount: 2610,
    lossAmount: 0,
    paidBy: 'Mohammed Nadeem A',
    status: 'Completed' as const
  });

  // Editing state for Expense
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);

  const handleSaveInvestmentEdit = () => {
    if (editingInvestment) {
      updateInvestment(editingInvestment.id, {
        investedIn: editingInvestment.investedIn,
        investedAmount: Number(editingInvestment.investedAmount),
        returnsAmount: Number(editingInvestment.returnsAmount),
        profitAmount: Number(editingInvestment.profitAmount),
        status: editingInvestment.status
      });
      setEditingInvestment(null);
    }
  };

  const handleCreateInvestment = (e: React.FormEvent) => {
    e.preventDefault();
    const invested = Number(newInvestmentForm.investedAmount);
    const returns = Number(newInvestmentForm.returnsAmount);
    const profit = returns - invested;
    addInvestment({
      investmentDate: newInvestmentForm.investmentDate,
      investmentType: newInvestmentForm.investmentType,
      investedIn: newInvestmentForm.investedIn,
      investedAmount: invested,
      returnsIn: newInvestmentForm.returnsIn,
      returnsAmount: returns,
      profitAmount: profit > 0 ? profit : 0,
      lossAmount: profit < 0 ? Math.abs(profit) : 0,
      paidBy: newInvestmentForm.paidBy,
      status: newInvestmentForm.status
    });
    setIsNewInvestmentModalOpen(false);
  };

  const handleSaveExpenseEdit = () => {
    if (editingExpense) {
      updateExpense(editingExpense.id, {
        category: editingExpense.category,
        amount: Number(editingExpense.amount),
        notes: editingExpense.notes
      });
      setEditingExpense(null);
    }
  };

  if (!canAccessFinancials) {
    return (
      <div className="bg-white border border-[#E5E5E5] rounded-lg p-10 text-center max-w-xl mx-auto my-12 shadow-sm space-y-3">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto border border-rose-200">
          <Lock size={22} />
        </div>
        <h2 className="text-base font-bold text-[#171717]">Confidential Financial Treasury</h2>
        <p className="text-xs text-[#737373] leading-relaxed">
          Access to company financial ledgers, revenue statements, expense records, and investment balances is strictly restricted to Super Admin and Chair members.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Navigation Sub-Tabs */}
      <div className="flex bg-white border border-[#E5E5E5] p-1 rounded text-xs gap-1 overflow-x-auto">
        <button
          onClick={() => setSubTab('overview')}
          className={`px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap ${
            subTab === 'overview' ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
          }`}
        >
          Financial Overview
        </button>
        <button
          onClick={() => setSubTab('transactions')}
          className={`px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap ${
            subTab === 'transactions' ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
          }`}
        >
          Income Tracker ({transactions.length})
        </button>
        <button
          onClick={() => setSubTab('expenses')}
          className={`px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap ${
            subTab === 'expenses' ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
          }`}
        >
          Expense Tracker ({formatCurrency(totalActualExpenses)})
        </button>
        <button
          onClick={() => setSubTab('investments')}
          className={`px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
            subTab === 'investments' ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
          }`}
        >
          <span>Investment Tracker</span>
          <span className="text-[10px] bg-purple-100 text-purple-800 px-1 rounded">+{formatCurrency(totalInvestmentProfit)}</span>
        </button>
        <button
          onClick={() => setSubTab('invoices')}
          className={`px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap ${
            subTab === 'invoices' ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
          }`}
        >
          Invoices & Receivables ({invoices.length})
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          className="px-3 py-1.5 rounded font-medium transition-colors whitespace-nowrap text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] flex items-center gap-1.5 ml-auto border border-dashed border-[#E5E5E5]"
          title="Open PDF Document Vault"
        >
          <FileText size={12} className="text-rose-600" />
          <span>PDF Vault: Invoices, Agreements & SOPs</span>
        </button>
      </div>

      {/* Overview Tab Content */}
      {subTab === 'overview' && (
        <div className="space-y-4">
          {/* Dynamic 4 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white border border-[#E5E5E5] rounded p-4">
              <span className="text-[10px] font-semibold text-[#737373] uppercase tracking-wider">Total Revenue Generated</span>
              <div className="text-2xl font-bold text-[#171717] tabular-nums mt-1">{formatCurrency(totalCompanyRevenueGenerated)}</div>
              <div className="text-[11px] text-[#737373] mt-1">₹{totalPaymentsReceived.toLocaleString('en-IN')} client + ₹{totalInvestmentProfit.toLocaleString('en-IN')} IPO profit</div>
            </div>
            <div className="bg-white border border-[#E5E5E5] rounded p-4">
              <span className="text-[10px] font-semibold text-[#737373] uppercase tracking-wider">Available Money (After Expenses)</span>
              <div className="text-2xl font-bold text-[#15803D] tabular-nums mt-1">{formatCurrency(totalAvailableCashAfterExpenses)}</div>
              <div className="text-[11px] text-[#15803D] mt-1 font-medium">After ₹{totalActualExpenses.toLocaleString('en-IN')} actual expenses</div>
            </div>
            <div className="bg-white border border-[#E5E5E5] rounded p-4">
              <span className="text-[10px] font-semibold text-[#737373] uppercase tracking-wider">Client Contract Value</span>
              <div className="text-2xl font-bold text-[#171717] tabular-nums mt-1">{formatCurrency(totalClientContractValue)}</div>
              <div className="text-[11px] text-[#737373] mt-1">Across {clients.length} active client{clients.length === 1 ? '' : 's'}</div>
            </div>
            <div className="bg-white border border-[#E5E5E5] rounded p-4">
              <span className="text-[10px] font-semibold text-[#737373] uppercase tracking-wider">Outstanding Receivable</span>
              <div className="text-2xl font-bold text-[#DC2626] tabular-nums mt-1">{formatCurrency(totalOutstandingReceivables)}</div>
              <div className="text-[11px] text-[#737373] mt-1">{totalOutstandingReceivables > 0 ? 'Pending client receivables' : 'All balances settled'}</div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-stretch">
            <div className="lg:col-span-2">
              <CashFlowChart />
            </div>
            <div className="lg:col-span-1">
              <RevenueBreakdownPanel />
            </div>
          </div>
        </div>
      )}

      {/* Expense Tracker Tab */}
      {subTab === 'expenses' && (
        <div className="bg-white border border-[#E5E5E5] rounded p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F4F4F5]">
            <div>
              <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
                Agency Expense Tracker (Direct Operational Expenses)
              </h3>
              <p className="text-[11px] text-[#737373] mt-0.5">
                Total Expenses: <b>{formatCurrency(totalActualExpenses)}</b>. Automatically deducted from company revenue.
              </p>
            </div>
            <button
              onClick={() => setActiveModal('new-expense')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-medium transition-colors"
            >
              <Plus size={13} />
              <span>Record Expense</span>
            </button>
          </div>

          {/* Expenses Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E5E5] text-[10px] uppercase text-[#737373] font-semibold bg-[#FAFAFA]">
                  <th className="py-2.5 px-3">Amount Spent On/By</th>
                  <th className="py-2.5 px-3">Amount Spent for</th>
                  <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                  <th className="py-2.5 px-3">Notes</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#FAFAFA]">
                    <td className="py-3 px-3 font-bold text-[#171717] whitespace-nowrap">{exp.clientName}</td>
                    <td className="py-3 px-3">
                      <span className="text-[11px] font-medium text-[#171717]">
                        {exp.category}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-[#DC2626] tabular-nums whitespace-nowrap">
                      {formatCurrency(exp.amount)}
                    </td>
                    <td className="py-3 px-3 text-[#525252] text-[11px] max-w-md">{exp.notes}</td>
                    <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => setEditingExpense(exp)}
                        className="px-2 py-0.5 bg-neutral-100 hover:bg-neutral-200 text-[#171717] rounded text-[10px] font-medium"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          requestDelete({
                            recordType: 'Agency Expense',
                            recordName: `${exp.clientName} — ₹${(Number(exp.amount) || 0).toLocaleString('en-IN')}`,
                            recordSubtitle: `Category: ${exp.category} • Date: ${exp.expenseDate}`,
                            recordId: exp.id,
                            impactDetails: [
                              'Expense totals and company net available cash will dynamically recalculate.',
                              'Safely held in the Recycle Bin for 10 days with full restoration capability.'
                            ],
                            confirmLabel: 'Move Expense to Recycle Bin',
                            onConfirm: () => {
                              deleteExpense(exp.id);
                            }
                          });
                        }}
                        className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-[10px] font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Investment Tracker Tab (Integrated in Company Revenue) */}
      {subTab === 'investments' && (
        <div className="bg-white border border-[#E5E5E5] rounded p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F4F4F5]">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
                  Investment Tracker (Added to Company Revenue)
                </h3>
                <span className="text-[10px] bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.2 rounded font-medium">
                  Revenue Stream
                </span>
              </div>
              <p className="text-[11px] text-[#737373] mt-0.5">
                Capital investments and returns are tracked and dynamically added to total company revenue generated.
              </p>
            </div>
            <button
              onClick={() => setIsNewInvestmentModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-medium transition-colors"
            >
              <Plus size={13} />
              <span>Add Investment Record</span>
            </button>
          </div>

          {/* Investment Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded p-3">
              <span className="text-[10px] font-semibold text-[#737373] uppercase">Total Invested</span>
              <div className="text-lg font-bold text-[#171717] tabular-nums mt-0.5">
                {formatCurrency(totalInvestedAmount)}
              </div>
              <div className="text-[10px] text-[#737373] mt-0.5">Principal deployed</div>
            </div>
            <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded p-3">
              <span className="text-[10px] font-semibold text-[#737373] uppercase">Total Returns</span>
              <div className="text-lg font-bold text-[#171717] tabular-nums mt-0.5">
                {formatCurrency(totalInvestmentReturns)}
              </div>
              <div className="text-[10px] text-[#737373] mt-0.5">Realized return value</div>
            </div>
            <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded p-3">
              <span className="text-[10px] font-semibold text-[#737373] uppercase">Net Profit (To Revenue)</span>
              <div className="text-lg font-bold text-[#15803D] tabular-nums mt-0.5">
                +{formatCurrency(totalInvestmentProfit)}
              </div>
              <div className="text-[10px] text-[#15803D] mt-0.5 font-medium">+19.44% ROI Added</div>
            </div>
            <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded p-3">
              <span className="text-[10px] font-semibold text-[#737373] uppercase">Revenue Impact</span>
              <div className="text-lg font-bold text-purple-700 tabular-nums mt-0.5">
                Integrated
              </div>
              <div className="text-[10px] text-[#737373] mt-0.5">Added to total generated</div>
            </div>
          </div>

          {/* Investment Table - Image 3 Exact Columns */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E5E5] text-[10px] uppercase text-[#737373] font-semibold bg-[#FAFAFA]">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Invested on</th>
                  <th className="py-2.5 px-3">Invested In</th>
                  <th className="py-2.5 px-3 text-right">Invested Amount (₹)</th>
                  <th className="py-2.5 px-3">Returns In</th>
                  <th className="py-2.5 px-3 text-right">Returns Amount (₹)</th>
                  <th className="py-2.5 px-3 text-right">Profit Amount</th>
                  <th className="py-2.5 px-3 text-right">Loss Amount</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {investments.map(inv => (
                  <tr key={inv.id} className="hover:bg-[#FAFAFA]">
                    <td className="py-3 px-3 text-[#737373] tabular-nums whitespace-nowrap">{formatDate(inv.investmentDate)}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded font-semibold italic">
                        {inv.investmentType}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-bold text-[#171717] whitespace-nowrap">{inv.investedIn}</td>
                    <td className="py-3 px-3 text-right font-semibold text-[#171717] tabular-nums whitespace-nowrap">
                      {formatCurrency(inv.investedAmount)}
                    </td>
                    <td className="py-3 px-3 text-[#525252] whitespace-nowrap">{inv.returnsIn}</td>
                    <td className="py-3 px-3 text-right font-semibold text-[#171717] tabular-nums whitespace-nowrap">
                      {formatCurrency(inv.returnsAmount)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-[#15803D] tabular-nums whitespace-nowrap">
                      +{formatCurrency(inv.profitAmount)}
                    </td>
                    <td className="py-3 px-3 text-right text-[#737373] tabular-nums whitespace-nowrap">
                      {formatCurrency(inv.lossAmount || 0)}
                    </td>
                    <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => setEditingInvestment(inv)}
                        className="px-2 py-0.5 bg-neutral-100 hover:bg-neutral-200 text-[#171717] rounded text-[10px] font-medium"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          requestDelete({
                            recordType: 'Treasury Investment',
                            recordName: `${inv.investedIn} — ₹${(Number(inv.investedAmount) || 0).toLocaleString('en-IN')}`,
                            recordSubtitle: `Asset Class: ${inv.investmentType} • Status: ${inv.status} • Date: ${inv.investmentDate}`,
                            recordId: inv.id,
                            impactDetails: [
                              'Treasury assets and deployed investment capital will dynamically recalculate.',
                              'Safely held in the Recycle Bin for 10 days with full restoration capability.'
                            ],
                            confirmLabel: 'Move Investment to Recycle Bin',
                            onConfirm: () => {
                              deleteInvestment(inv.id);
                            }
                          });
                        }}
                        className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-[10px] font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-purple-50/50 border border-purple-200 rounded text-xs text-purple-900 leading-relaxed">
            <b>Integrated Revenue Policy:</b> Investment returns and profit (+{formatCurrency(totalInvestmentProfit)}) are added directly into company revenue generated ({formatCurrency(totalCompanyRevenueGenerated)}), resulting in an available company balance of <b>{formatCurrency(totalAvailableCashAfterExpenses)}</b> after direct expenses.
          </div>
        </div>
      )}

      {/* Invoices Tab */}
      {subTab === 'invoices' && (
        <div className="bg-white border border-[#E5E5E5] rounded p-4 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[#F4F4F5]">
            <h3 className="font-semibold text-xs text-[#171717] uppercase tracking-wider">
              Client Invoices & Settlement Records
            </h3>
            <button
              onClick={() => setActiveModal('new-invoice')}
              className="px-2.5 py-1 bg-[#171717] text-white rounded text-[11px] font-medium"
            >
              + Create Invoice
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E5E5] text-[10px] uppercase text-[#A3A3A3] font-semibold">
                  <th className="py-2.5 px-3">Invoice ID</th>
                  <th className="py-2.5 px-3">Client</th>
                  <th className="py-2.5 px-3">Issue Date</th>
                  <th className="py-2.5 px-3">Due Date</th>
                  <th className="py-2.5 px-3">Total Amount</th>
                  <th className="py-2.5 px-3">Amount Paid</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {invoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-[#FAFAFA]">
                    <td className="py-2.5 px-3 font-mono font-medium text-[#171717]">{inv.id}</td>
                    <td className="py-2.5 px-3 font-medium text-[#171717]">{inv.clientName}</td>
                    <td className="py-2.5 px-3 text-[#737373] tabular-nums">{formatDate(inv.issueDate)}</td>
                    <td className="py-2.5 px-3 text-[#737373] tabular-nums">{formatDate(inv.dueDate)}</td>
                    <td className="py-2.5 px-3 font-semibold text-[#171717] tabular-nums">{formatCurrency(inv.totalAmount)}</td>
                    <td className="py-2.5 px-3 font-semibold text-[#15803D] tabular-nums">{formatCurrency(inv.amountPaid)}</td>
                    <td className="py-2.5 px-3">
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${
                        inv.status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        inv.status === 'Partially Paid' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        'bg-neutral-100 text-[#171717] border-neutral-300'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-1">
                      {inv.status !== 'Paid' ? (
                        <button
                          onClick={() => updateInvoiceStatus(inv.id, 'Paid')}
                          className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[10px] font-medium"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <button
                          onClick={() => updateInvoiceStatus(inv.id, 'Sent')}
                          className="px-2 py-1 bg-neutral-100 text-[#171717] rounded text-[10px]"
                        >
                          Unmark
                        </button>
                      )}
                      <button
                        onClick={() => {
                          requestDelete({
                            recordType: 'Client Invoice',
                            recordName: `${inv.clientName} — Invoice #${inv.id}`,
                            recordSubtitle: `Amount: ₹${(Number(inv.totalAmount) || 0).toLocaleString('en-IN')} • Due: ${inv.dueDate} • Status: ${inv.status}`,
                            recordId: inv.id,
                            impactDetails: [
                              'Accounts receivable and outstanding client payment balances will dynamically recalculate.',
                              'Safely held in the Recycle Bin for 10 days with full restoration capability.'
                            ],
                            confirmLabel: 'Move Invoice to Recycle Bin',
                            onConfirm: () => {
                              deleteInvoice(inv.id);
                            }
                          });
                        }}
                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-[10px]"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Income Tracker / Transactions Tab */}
      {subTab === 'transactions' && (
        <TransactionsTable />
      )}

      {/* Edit Investment Modal */}
      {editingInvestment && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#F4F4F5]">
              <h3 className="font-bold text-xs uppercase tracking-wider text-[#171717]">Edit Investment Record</h3>
              <button onClick={() => setEditingInvestment(null)} className="text-[#737373] hover:text-[#171717]">
                <X size={15} />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div>
                <label className="text-[#737373] block mb-1">Invested In</label>
                <input
                  type="text"
                  value={editingInvestment.investedIn}
                  onChange={e => setEditingInvestment({ ...editingInvestment, investedIn: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[#737373] block mb-1">Invested Amount (₹)</label>
                  <input
                    type="number"
                    value={editingInvestment.investedAmount}
                    onChange={e => setEditingInvestment({ ...editingInvestment, investedAmount: Number(e.target.value) })}
                    className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[#737373] block mb-1">Returns Amount (₹)</label>
                  <input
                    type="number"
                    value={editingInvestment.returnsAmount}
                    onChange={e => {
                      const returns = Number(e.target.value);
                      const profit = returns - Number(editingInvestment.investedAmount);
                      setEditingInvestment({ ...editingInvestment, returnsAmount: returns, profitAmount: profit });
                    }}
                    className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="text-[#737373] block mb-1">Realized Profit Amount (₹)</label>
                <input
                  type="number"
                  value={editingInvestment.profitAmount}
                  onChange={e => setEditingInvestment({ ...editingInvestment, profitAmount: Number(e.target.value) })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs font-bold text-[#15803D]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                onClick={() => setEditingInvestment(null)}
                className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] rounded text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveInvestmentEdit}
                className="px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Investment Modal */}
      {isNewInvestmentModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#F4F4F5]">
              <h3 className="font-bold text-xs uppercase tracking-wider text-[#171717]">New Investment Entry</h3>
              <button onClick={() => setIsNewInvestmentModalOpen(false)} className="text-[#737373] hover:text-[#171717]">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleCreateInvestment} className="space-y-2 text-xs">
              <div>
                <label className="text-[#737373] block mb-1">Investment Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jio Platforms IPO"
                  value={newInvestmentForm.investedIn}
                  onChange={e => setNewInvestmentForm({ ...newInvestmentForm, investedIn: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[#737373] block mb-1">Invested Amount (₹)</label>
                  <input
                    type="number"
                    required
                    value={newInvestmentForm.investedAmount}
                    onChange={e => setNewInvestmentForm({ ...newInvestmentForm, investedAmount: Number(e.target.value) })}
                    className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[#737373] block mb-1">Returns Amount (₹)</label>
                  <input
                    type="number"
                    required
                    value={newInvestmentForm.returnsAmount}
                    onChange={e => setNewInvestmentForm({ ...newInvestmentForm, returnsAmount: Number(e.target.value) })}
                    className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
                <button
                  type="button"
                  onClick={() => setIsNewInvestmentModalOpen(false)}
                  className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] rounded text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium"
                >
                  Add Investment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Expense Modal */}
      {editingExpense && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#F4F4F5]">
              <h3 className="font-bold text-xs uppercase tracking-wider text-[#171717]">Edit Expense Item</h3>
              <button onClick={() => setEditingExpense(null)} className="text-[#737373] hover:text-[#171717]">
                <X size={15} />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div>
                <label className="text-[#737373] block mb-1">Category</label>
                <input
                  type="text"
                  value={editingExpense.category}
                  onChange={e => setEditingExpense({ ...editingExpense, category: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[#737373] block mb-1">Amount (₹)</label>
                <input
                  type="number"
                  value={editingExpense.amount}
                  onChange={e => setEditingExpense({ ...editingExpense, amount: Number(e.target.value) })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[#737373] block mb-1">Notes</label>
                <input
                  type="text"
                  value={editingExpense.notes}
                  onChange={e => setEditingExpense({ ...editingExpense, notes: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                onClick={() => setEditingExpense(null)}
                className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] rounded text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveExpenseEdit}
                className="px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium"
              >
                Save Expense
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
