'use client';

import React, { useState } from 'react';
import { 
  FolderKanban, 
  Clock, 
  Calendar, 
  Users, 
  AlertCircle,
  Plus
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { getStatusColor, formatDate, formatCurrency } from '@/lib/utils';
import { Project } from '@/types';

export const ActiveProjectsSection: React.FC = () => {
  const { projects, setActiveTab, setActiveModal, setSelectedClientId } = useAgency();
  const [filter, setFilter] = useState<string>('All Clients');

  const filterOptions = [
    'All Clients',
    'Radiant Herb Luxe',
    'V Beyond Services',
    'Kathai Media',
    'The Growth Secret Media',
    'In Production',
    'Completed'
  ];

  const filteredProjects = projects.filter((project) => {
    if (filter === 'All Clients') return true;
    if (filter === 'In Production') return project.status === 'In Production';
    if (filter === 'Completed') return project.status === 'Completed';
    return project.clientName === filter;
  });

  return (
    <div className="bg-white border border-[#E5E5E5] rounded p-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F4F4F5]">
        <div>
          <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
            Active Projects & Deliverables Pipeline
          </h3>
          <p className="text-[11px] text-[#737373] mt-0.5">
            Operational status across verified client accounts, pending posters, and deadlines
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveModal('new-project')}
            className="flex items-center gap-1 px-2.5 py-1 bg-[#171717] text-white rounded text-[11px] font-medium hover:bg-black transition-colors"
          >
            <Plus size={12} />
            <span>New Project</span>
          </button>
          <button
            onClick={() => setActiveTab('projects')}
            className="text-[11px] font-medium text-[#737373] hover:text-[#171717] px-2 py-1 rounded hover:bg-[#F4F4F5]"
          >
            Inspect all ({projects.length})
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-2.5 text-xs no-scrollbar">
        {filterOptions.map((opt) => (
          <button
            key={opt}
            onClick={() => setFilter(opt)}
            className={`px-2.5 py-1 rounded text-[11px] whitespace-nowrap transition-colors font-medium ${
              filter === opt 
                ? 'bg-[#171717] text-white' 
                : 'bg-[#F4F4F5] text-[#737373] hover:text-[#171717] hover:bg-[#EBEBEF]'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      {/* Projects Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#E5E5E5] text-[10px] uppercase text-[#A3A3A3] font-semibold tracking-wider">
              <th className="py-2 px-3 font-semibold">Project Title & Scope</th>
              <th className="py-2 px-3 font-semibold">Client</th>
              <th className="py-2 px-3 font-semibold">Budget / Expense</th>
              <th className="py-2 px-3 font-semibold">Project Deadline</th>
              <th className="py-2 px-3 font-semibold">Progress</th>
              <th className="py-2 px-3 font-semibold">Operational Status</th>
              <th className="py-2 px-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F4F5]">
            {filteredProjects.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#A3A3A3]">
                  No projects match the selected filter.
                </td>
              </tr>
            ) : (
              filteredProjects.map((proj) => {
                const statusStyle = getStatusColor(proj.status);
                const isRHL = proj.clientName.includes('Radiant Herb Luxe');
                const isVB = proj.clientName.includes('V Beyond');

                return (
                  <tr key={proj.id} className="hover:bg-[#FAFAFA] transition-colors group">
                    {/* Project Title */}
                    <td className="py-2.5 px-3">
                      <div 
                        className="font-medium text-[#171717] group-hover:underline cursor-pointer"
                        onClick={() => { setSelectedClientId(proj.clientId); setActiveTab('projects'); }}
                      >
                        {proj.title}
                      </div>
                      <div className="text-[11px] text-[#737373] mt-0.5">
                        {proj.serviceCategory} • {proj.deliverablesCount} deliverables
                      </div>
                      {isVB && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200 mt-1 font-medium">
                          <AlertCircle size={10} />
                          Poster Designing remains pending
                        </span>
                      )}
                    </td>

                    {/* Client Name */}
                    <td className="py-2.5 px-3">
                      <span className="font-medium text-[#171717] text-[11px] bg-[#F4F4F5] px-2 py-0.5 rounded border border-[#E5E5E5]">
                        {proj.clientName}
                      </span>
                    </td>

                    {/* Contract Value & Expenses */}
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[#171717] tabular-nums">
                        {formatCurrency(proj.contractValue)}
                      </div>
                      <div className="text-[10px] text-[#737373] tabular-nums">
                        Expense: {formatCurrency(proj.projectExpenses)}
                      </div>
                    </td>

                    {/* Deadline */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-medium text-[#171717] text-[11px] tabular-nums">
                        <Calendar size={11} className={isRHL ? 'text-[#DC2626]' : 'text-[#A3A3A3]'} />
                        <span className={isRHL ? 'text-[#DC2626] font-bold' : ''}>
                          {formatDate(proj.deadline)}
                        </span>
                      </div>
                      {isRHL && (
                        <div className="text-[9px] text-[#DC2626] font-medium">Project End Date</div>
                      )}
                    </td>

                    {/* Progress Bar */}
                    <td className="py-2.5 px-3 min-w-[110px]">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-[#F4F4F5] h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-[#171717] rounded-full transition-all" 
                            style={{ width: `${proj.progress}%` }} 
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-[#171717] tabular-nums">
                          {proj.progress}%
                        </span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                        {proj.status}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => { setSelectedClientId(proj.clientId); setActiveTab('projects'); }}
                        className="px-2 py-1 bg-white hover:bg-[#F4F4F5] border border-[#E5E5E5] rounded text-[11px] font-medium text-[#171717] transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
