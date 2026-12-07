'use client';

import React, { useMemo, useState } from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { formatCurrency } from '@/lib/utils';
import { useAgency } from '@/context/AgencyContext';

export const CashFlowChart: React.FC = () => {
  const { transactions, expenses, totalPaymentsReceived, totalActualExpenses, totalNetEarnings } = useAgency();
  const [period, setPeriod] = useState<'Actuals' | 'Cumulative'>('Actuals');

  const chartData = useMemo(() => {
    const monthlyMap = new Map<string, { sortKey: string; month: string; revenue: number; expenses: number }>();

    const getMonthEntry = (dateStr?: string) => {
      const parsed = dateStr ? new Date(dateStr) : null;
      if (!parsed || isNaN(parsed.getTime())) return null;
      const year = parsed.getFullYear();
      const monthIdx = parsed.getMonth();
      const sortKey = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
      const label = parsed.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      if (!monthlyMap.has(sortKey)) {
        monthlyMap.set(sortKey, { sortKey, month: label, revenue: 0, expenses: 0 });
      }
      return monthlyMap.get(sortKey)!;
    };

    transactions.forEach((t) => {
      const entry = getMonthEntry(t.date);
      if (!entry) return;
      const amt = Number(t.paymentReceived !== undefined ? t.paymentReceived : t.amount) || 0;
      if (t.type === 'Income') {
        entry.revenue += amt;
      } else if (t.type === 'Expense') {
        entry.expenses += amt;
      }
    });

    expenses.forEach((e) => {
      const entry = getMonthEntry(e.expenseDate);
      if (!entry) return;
      entry.expenses += Number(e.amount) || 0;
    });

    const sorted = Array.from(monthlyMap.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey));

    if (period === 'Cumulative') {
      let runningRevenue = 0;
      let runningExpenses = 0;
      return sorted.map((item) => {
        runningRevenue += item.revenue;
        runningExpenses += item.expenses;
        return {
          month: item.month,
          revenue: runningRevenue,
          expenses: runningExpenses,
        };
      });
    }

    return sorted.map(({ month, revenue, expenses: exp }) => ({
      month,
      revenue,
      expenses: exp,
    }));
  }, [transactions, expenses, period]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-[#E5E5E5] p-2.5 rounded shadow-sm text-xs">
          <div className="font-semibold text-[#171717] mb-1.5 pb-1 border-b border-[#F4F4F5]">
            {label}
          </div>
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-4 py-0.5">
              <span className="text-[#737373] flex items-center gap-1.5 text-[11px]">
                <span 
                  className="w-2 h-2 rounded-full inline-block" 
                  style={{ backgroundColor: entry.color }} 
                />
                {entry.name}:
              </span>
              <span className="font-semibold text-[#171717] tabular-nums text-[11px]">
                {formatCurrency(entry.value)}
              </span>
            </div>
          ))}
          {payload[0] && payload[1] && (
            <div className="mt-1.5 pt-1 border-t border-[#F4F4F5] flex items-center justify-between gap-4 text-[11px]">
              <span className="text-[#737373]">Net Operating Margin:</span>
              <span className="font-bold text-[#15803D] tabular-nums">
                {formatCurrency(payload[0].value - payload[1].value)}
              </span>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white border border-[#E5E5E5] rounded p-3 sm:p-4 flex flex-col h-full">
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 sm:mb-4">
        <div className="min-w-0">
          <h3 className="text-[11px] sm:text-xs font-semibold text-[#171717] uppercase tracking-wider truncate">
            Revenue & Expense Trends (Actual Collections)
          </h3>
          <p className="text-[10px] sm:text-[11px] text-[#737373] mt-0.5 truncate">
            Monotone cash pacing across verified client retainers (UPI) and project expenses
          </p>
        </div>
        
        {/* Period Selector Tabs */}
        <div className="flex items-center self-start sm:self-auto bg-[#F4F4F5] p-0.5 rounded border border-[#E5E5E5] flex-shrink-0">
          {(['Actuals', 'Cumulative'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-2.5 py-1 text-[11px] rounded font-medium transition-colors ${
                period === p 
                  ? 'bg-white text-[#171717] shadow-sm' 
                  : 'text-[#737373] hover:text-[#171717]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Chart Visualization */}
      <div className="flex-1 w-full min-h-[180px] sm:min-h-[260px]">
        {chartData.length === 0 ? (
          <div className="h-full min-h-[180px] sm:min-h-[260px] flex items-center justify-center text-[11px] sm:text-xs text-[#737373]">
            No verified transactions or expenses recorded yet.
          </div>
        ) : (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EEEEEE" vertical={false} />
            <XAxis 
              dataKey="month" 
              stroke="#A3A3A3" 
              fontSize={11} 
              tickLine={false} 
              axisLine={{ stroke: '#E5E5E5' }} 
            />
            <YAxis 
              stroke="#A3A3A3" 
              fontSize={11} 
              tickLine={false} 
              axisLine={false} 
              tickFormatter={(v) => `₹${v / 1000}k`} 
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend 
              verticalAlign="top" 
              align="right" 
              iconType="plainline" 
              iconSize={14}
              wrapperStyle={{ paddingBottom: '12px', fontSize: '11px' }} 
            />
            <Line 
              type="monotone" 
              dataKey="revenue" 
              name="Cash Received (UPI)" 
              stroke="#111111" 
              strokeWidth={2} 
              dot={{ r: 3, fill: '#111111' }} 
              activeDot={{ r: 5, stroke: '#111111', strokeWidth: 1 }} 
            />
            <Line 
              type="monotone" 
              dataKey="expenses" 
              name="Project Expenses" 
              stroke="#888888" 
              strokeWidth={1.5} 
              strokeDasharray="4 2"
              dot={{ r: 3, fill: '#888888' }} 
              activeDot={{ r: 5 }} 
            />
          </LineChart>
        </ResponsiveContainer>
        )}
      </div>

      {/* Summary Stats Footer */}
      <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-[#F4F4F5] grid grid-cols-3 gap-1.5 sm:gap-2 text-center text-[10px] sm:text-xs">
        <div className="min-w-0">
          <div className="text-[9px] sm:text-[10px] text-[#737373] uppercase tracking-wide truncate">Total Collections</div>
          <div className="font-semibold text-[#171717] tabular-nums mt-0.5 truncate">
            {formatCurrency(totalPaymentsReceived)}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-[9px] sm:text-[10px] text-[#737373] uppercase tracking-wide truncate">Total Expenses</div>
          <div className="font-semibold text-[#DC2626] tabular-nums mt-0.5 truncate">
            {formatCurrency(totalActualExpenses)}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-[9px] sm:text-[10px] text-[#737373] uppercase tracking-wide truncate">Net Agency Margin</div>
          <div className="font-semibold text-[#15803D] tabular-nums mt-0.5 truncate">
            {formatCurrency(totalNetEarnings)}
          </div>
        </div>
      </div>
    </div>
  );
};
