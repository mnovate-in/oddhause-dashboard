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
    <div className="bg-white border border-[#E5E5E5] rounded p-2.5 sm:p-4 flex flex-col justify-between min-w-0">
      {/* Label & Icon */}
      <div className="flex items-start sm:items-center justify-between gap-1 text-[#737373] text-[9px] sm:text-[11px] font-semibold uppercase tracking-wider mb-1.5 sm:mb-2">
        <span className="leading-tight line-clamp-2 sm:line-clamp-none">{label}</span>
        {icon && <span className="text-[#A3A3A3] flex-shrink-0">{icon}</span>}
      </div>

      {/* Main Metric Value */}
      <div className="text-base sm:text-2xl font-bold text-[#171717] tracking-tight tabular-nums truncate">
        {value}
      </div>

      {/* Sub metrics & Trend Context */}
      <div className="mt-1.5 sm:mt-2.5 pt-1.5 sm:pt-2 border-t border-[#F4F4F5] flex items-center justify-between gap-1.5 text-[9px] sm:text-[11px] overflow-hidden">
        {change && (
          <div className="flex items-center gap-0.5 sm:gap-1 font-medium whitespace-nowrap flex-shrink-0">
            {trend === 'up' && (
              <span className="text-[#15803D] flex items-center whitespace-nowrap">
                <ArrowUpRight size={11} className="mr-0.5 sm:w-[13px] sm:h-[13px]" />
                {change}
              </span>
            )}
            {trend === 'down' && (
              <span className="text-[#DC2626] flex items-center whitespace-nowrap">
                <ArrowDownRight size={11} className="mr-0.5 sm:w-[13px] sm:h-[13px]" />
                {change}
              </span>
            )}
            {trend === 'neutral' && (
              <span className="text-[#737373] flex items-center whitespace-nowrap">
                <Minus size={11} className="mr-0.5 sm:w-[13px] sm:h-[13px]" />
                {change}
              </span>
            )}
          </div>
        )}
        {meta && (
          <span className="hidden sm:inline text-[#737373] truncate text-[11px] min-w-0">{meta}</span>
        )}
        {subValue && !meta && (
          <span className="hidden sm:inline text-[#737373] truncate text-[11px] min-w-0">{subValue}</span>
        )}
      </div>
    </div>
  );
};

