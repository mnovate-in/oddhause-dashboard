'use client';

import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

interface KPICardProps {
  label: string;
  value: string | number;
  subValue?: string;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  meta?: string;
  icon?: React.ReactNode;
}

export const KPICard: React.FC<KPICardProps> = ({
  label,
  value,
  subValue,
  change,
  trend = 'neutral',
  meta,
  icon
}) => {
  return (
    <div className="bg-white border border-[#E5E5E5] rounded p-4 flex flex-col justify-between">
      {/* Label & Icon */}
      <div className="flex items-center justify-between text-[#737373] text-[11px] font-semibold uppercase tracking-wider mb-2">
        <span>{label}</span>
        {icon && <span className="text-[#A3A3A3]">{icon}</span>}
      </div>

      {/* Main Metric Value */}
      <div className="text-2xl font-bold text-[#171717] tracking-tight tabular-nums">
        {value}
      </div>

      {/* Sub metrics & Trend Context */}
      <div className="mt-2.5 pt-2 border-t border-[#F4F4F5] flex items-center justify-between text-[11px]">
        {change && (
          <div className="flex items-center gap-1 font-medium">
            {trend === 'up' && (
              <span className="text-[#15803D] flex items-center">
                <ArrowUpRight size={13} className="mr-0.5" />
                {change}
              </span>
            )}
            {trend === 'down' && (
              <span className="text-[#DC2626] flex items-center">
                <ArrowDownRight size={13} className="mr-0.5" />
                {change}
              </span>
            )}
            {trend === 'neutral' && (
              <span className="text-[#737373] flex items-center">
                <Minus size={13} className="mr-0.5" />
                {change}
              </span>
            )}
          </div>
        )}
        {meta && (
          <span className="text-[#737373] truncate text-[11px]">{meta}</span>
        )}
        {subValue && !meta && (
          <span className="text-[#737373] text-[11px]">{subValue}</span>
        )}
      </div>
    </div>
  );
};

