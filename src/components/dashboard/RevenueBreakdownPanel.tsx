'use client';

import React, { useState } from 'react';
import { formatCurrency } from '@/lib/utils';
import { AlertCircle, CheckCircle, TrendingUp } from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';

export const RevenueBreakdownPanel: React.FC = () => {
  const { 
    clients, 
    expenses, 
    totalPaymentsReceived, 
    totalOutstandingReceivables, 
    totalActualExpenses,
    totalNetEarnings 
  } = useAgency();

  const [tab, setTab] = useState<'Collections' | 'Expenses'>('Collections');

  return (
    <div className="bg-white border border-[#E5E5E5] rounded p-4 flex flex-col h-full justify-between">
      <div>
        {/* Header with Switcher */}
        <div className="flex items-center justify-between pb-3 border-b border-[#F4F4F5] mb-3">
          <div>
            <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
              Commercial Allocation
            </h3>
            <p className="text-[11px] text-[#737373]">Cash received vs project expenses</p>
          </div>
          <div className="flex bg-[#F4F4F5] p-0.5 rounded border border-[#E5E5E5] text-[10px]">
            <button
              onClick={() => setTab('Collections')}
              className={`px-2 py-0.5 rounded font-medium transition-colors ${
                tab === 'Collections' ? 'bg-white text-[#171717] shadow-sm' : 'text-[#737373]'
              }`}
            >
              Collections
            </button>
            <button
              onClick={() => setTab('Expenses')}
              className={`px-2 py-0.5 rounded font-medium transition-colors ${
                tab === 'Expenses' ? 'bg-white text-[#171717] shadow-sm' : 'text-[#737373]'
              }`}
            >
              Expenses
            </button>
          </div>
        </div>

        {/* Collections Tab */}
        {tab === 'Collections' ? (
          <div className="space-y-3">
            {clients.map((c) => {
              const percent = totalPaymentsReceived > 0 
                ? Math.round((c.amountReceived / totalPaymentsReceived) * 100) 
                : 0;

              return (
                <div key={c.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#171717] truncate">{c.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#737373] text-[11px]">
                        {percent}%
                      </span>
                      <span className="font-semibold text-[#171717] tabular-nums">
                        {formatCurrency(c.amountReceived)}
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-[#F4F4F5] h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full bg-[#171717]" 
                      style={{ width: `${percent}%` }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Expenses Tab */
          <div className="space-y-3">
            {expenses.map((e) => {
              const percent = totalActualExpenses > 0 
                ? Math.round((e.amount / totalActualExpenses) * 100) 
                : 0;

              return (
                <div key={e.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#171717] truncate" title={e.notes}>
                      {e.clientName} ({e.category})
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#737373] text-[11px]">{percent}%</span>
                      <span className="font-semibold text-[#171717] tabular-nums">
                        {formatCurrency(e.amount)}
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-[#F4F4F5] h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#737373] rounded-full" 
                      style={{ width: `${percent}%` }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reconciled Balance Summary Footer */}
      <div className="mt-4 pt-3 border-t border-[#F4F4F5] space-y-2">
        <div className="bg-[#F4F4F5] rounded p-2.5 border border-[#E5E5E5] flex items-center justify-between text-xs">
          <div>
            <div className="text-[10px] text-[#737373] font-medium uppercase tracking-wide">
              Outstanding Balance
            </div>
            <div className="text-base font-bold text-[#DC2626] tabular-nums mt-0.5">
              {formatCurrency(totalOutstandingReceivables)}
            </div>
          </div>
          <div className="text-right">
            {(() => {
              const dueClients = clients.filter(c => c.outstandingBalance > 0);
              if (dueClients.length === 0) {
                return (
                  <>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#15803D]">
                      <CheckCircle size={12} />
                      All Settled
                    </span>
                    <div className="text-[10px] text-[#737373] mt-0.5">No pending balances</div>
                  </>
                );
              }
              return (
                <>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                    <AlertCircle size={12} />
                    {dueClients.length === 1 ? dueClients[0].name : `${dueClients.length} Clients`}
                  </span>
                  <div className="text-[10px] text-[#737373] mt-0.5">Pending receivable</div>
                </>
              );
            })()}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#737373] px-1">
          <span>Net after expenses:</span>
          <span className="font-bold text-[#15803D] tabular-nums">
            {formatCurrency(totalNetEarnings)}
          </span>
        </div>
      </div>
    </div>
  );
};
