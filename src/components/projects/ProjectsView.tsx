'use client';

import React, { useState } from 'react';
import { 
  FolderKanban, 
  Plus, 
  Search, 
  Calendar, 
  AlertCircle, 
  CheckCircle2, 
  DollarSign,
  Edit2,
  Trash2
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { formatCurrency, formatDate, getStatusColor } from '@/lib/utils';
import { Project, ProjectStatus, PriorityType } from '@/types';

export const ProjectsView: React.FC = () => {
  const { 
    projects, 
    selectedClientId, 
    setSelectedClientId, 
    setActiveModal, 
    updateProject, 
    deleteProject,
    requestDelete,
    setActiveTab
  } = useAgency();

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [inspectProject, setInspectProject] = useState<Project | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const ALL_STATUSES: ProjectStatus[] = [
    'Brief Received',
    'Planning',
    'Script Development',
    'In Production',
    'Review',
    'Approved',
    'Completed'
  ];

  const filteredProjects = projects.filter(p => {
    const matchesClient = !selectedClientId || p.clientId === selectedClientId;
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || 
                          p.clientName.toLowerCase().includes(search.toLowerCase()) ||
                          p.serviceCategory.toLowerCase().includes(search.toLowerCase());
    return matchesClient && matchesStatus && matchesSearch;
  });

  const handleSaveProjectEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;

    updateProject(editingProject.id, {
      title: editingProject.title,
      serviceCategory: editingProject.serviceCategory,
      description: editingProject.description,
      contractValue: Number(editingProject.contractValue) || 0,
      amountReceived: Number(editingProject.amountReceived) || 0,
      projectExpenses: Number(editingProject.projectExpenses) || 0,
      status: editingProject.status,
      progress: Number(editingProject.progress) || 0,
      deadline: editingProject.deadline
    });

    setEditingProject(null);
  };

  const handleDeleteProject = (proj: Project) => {
    requestDelete({
      recordType: 'Creative Project',
      recordName: proj.title,
      recordSubtitle: `${proj.clientName} • Value: ₹${(Number(proj.contractValue) || 0).toLocaleString('en-IN')}`,
      recordId: proj.id,
      impactDetails: [
        'Associated deliverables, tasks, and direct project expenses will move to the Recycle Bin together.',
        'Client progress indicators and financial metrics will dynamically recalculate.',
        'Safely held in the Recycle Bin for 10 days with full restoration capability.'
      ],
      confirmLabel: 'Move Project to Recycle Bin',
      onConfirm: () => {
        deleteProject(proj.id);
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-[#E5E5E5] rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#171717] tracking-tight">
            Client Projects & Production Workspaces
          </h2>
          <p className="text-xs text-[#737373] mt-0.5">
            Operational status across verified client accounts, contract values, and deadlines (Full CRUD for Admin & Chair)
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedClientId && (
            <button
              onClick={() => setSelectedClientId(null)}
              className="text-xs text-[#737373] hover:text-[#171717] px-2 py-1 bg-[#F4F4F5] rounded border border-[#E5E5E5]"
            >
              Clear Client Filter
            </button>
          )}
          <button
            onClick={() => setActiveModal('new-project')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-medium transition-colors"
          >
            <Plus size={13} />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-[#E5E5E5] rounded p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 bg-[#F4F4F5] px-2.5 py-1 rounded border border-[#E5E5E5] w-full sm:w-72">
          <Search size={13} className="text-[#A3A3A3]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects, client, services..."
            className="bg-transparent text-xs text-[#171717] focus:outline-none w-full"
          />
        </div>

        {/* Status Dropdown Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#737373]">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#F4F4F5] border border-[#E5E5E5] rounded px-2.5 py-1 text-xs text-[#171717] focus:outline-none"
          >
            <option value="All">All Statuses ({projects.length})</option>
            {ALL_STATUSES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredProjects.map((proj) => {
          const statusStyle = getStatusColor(proj.status);

          return (
            <div 
              key={proj.id}
              className="bg-white border border-[#E5E5E5] hover:border-[#D4D4D8] rounded p-4 flex flex-col justify-between transition-colors group"
            >
              <div>
                {/* Top Badge & Priority */}
                <div className="flex items-center justify-between mb-2">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                    {proj.status}
                  </span>
                  <span className="text-[10px] font-medium bg-[#F4F4F5] text-[#525252] border border-[#E5E5E5] px-1.5 py-0.2 rounded">
                    {proj.clientName}
                  </span>
                </div>

                {/* Title */}
                <h3 
                  className="font-semibold text-sm text-[#171717] leading-snug mb-1 group-hover:underline cursor-pointer"
                  onClick={() => setInspectProject(proj)}
                >
                  {proj.title}
                </h3>
                <div className="text-[11px] font-medium text-[#737373] mb-2.5">
                  Scope: {proj.serviceCategory}
                </div>

                {/* Description */}
                <p className="text-[11px] text-[#525252] mb-3 leading-relaxed">
                  {proj.description}
                </p>

                {/* Progress Bar */}
                <div className="space-y-1 mb-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#737373]">Progress</span>
                    <span className="font-semibold text-[#171717] tabular-nums">{proj.progress}%</span>
                  </div>
                  <div className="w-full bg-[#F4F4F5] h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#171717] rounded-full transition-all" 
                      style={{ width: `${proj.progress}%` }} 
                    />
                  </div>
                </div>

                {/* Financial Values */}
                <div className="grid grid-cols-3 gap-2 p-2 bg-[#F4F4F5] rounded border border-[#E5E5E5] text-xs mb-3">
                  <div>
                    <div className="text-[9px] text-[#737373] uppercase font-semibold">Contract Value</div>
                    <div className="font-semibold text-[#171717] tabular-nums mt-0.5">
                      {formatCurrency(proj.contractValue)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#737373] uppercase font-semibold">Amount Received</div>
                    <div className="font-semibold text-[#15803D] tabular-nums mt-0.5">
                      {formatCurrency(proj.amountReceived)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#737373] uppercase font-semibold">Project Expenses</div>
                    <div className="font-semibold text-[#DC2626] tabular-nums mt-0.5">
                      {formatCurrency(proj.projectExpenses)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-2.5 border-t border-[#F4F4F5] flex items-center justify-between text-xs">
                <div className="flex items-center gap-1 text-[11px] text-[#737373]">
                  <Calendar size={11} className="text-[#A3A3A3]" />
                  <span>
                    Deadline: {formatDate(proj.deadline)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setEditingProject(proj)}
                    className="p-1 hover:bg-[#F4F4F5] text-[#525252] hover:text-[#171717] rounded border border-[#E5E5E5] text-xs flex items-center gap-1 px-2"
                    title="Edit Project"
                  >
                    <Edit2 size={11} />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteProject(proj)}
                    className="p-1 hover:bg-rose-50 text-rose-600 rounded border border-rose-200 text-xs flex items-center gap-1 px-2"
                    title="Delete Project"
                  >
                    <Trash2 size={11} />
                    <span>Delete</span>
                  </button>
                  <button
                    onClick={() => { setSelectedClientId(proj.clientId); setActiveTab('deliverables'); }}
                    className="px-2 py-1 bg-white hover:bg-[#F4F4F5] border border-[#E5E5E5] rounded text-[11px] font-medium text-[#171717] transition-colors"
                  >
                    Deliverables ({proj.deliverablesCount})
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Project Modal */}
      {editingProject && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F4F4F5]">
              <h3 className="font-bold text-sm text-[#171717]">Edit Project</h3>
              <button 
                onClick={() => setEditingProject(null)}
                className="text-[#737373] hover:text-[#171717] text-xs font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProjectEdit} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Project Title</label>
                <input
                  type="text"
                  required
                  value={editingProject.title}
                  onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Service Scope</label>
                <input
                  type="text"
                  required
                  value={editingProject.serviceCategory}
                  onChange={(e) => setEditingProject({ ...editingProject, serviceCategory: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Description</label>
                <textarea
                  rows={2}
                  value={editingProject.description}
                  onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Contract Value (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingProject.contractValue}
                    onChange={(e) => setEditingProject({ ...editingProject, contractValue: Number(e.target.value) })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Received (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingProject.amountReceived}
                    onChange={(e) => setEditingProject({ ...editingProject, amountReceived: Number(e.target.value) })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Expenses (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingProject.projectExpenses}
                    onChange={(e) => setEditingProject({ ...editingProject, projectExpenses: Number(e.target.value) })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Status</label>
                  <select
                    value={editingProject.status}
                    onChange={(e) => setEditingProject({ ...editingProject, status: e.target.value as ProjectStatus })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  >
                    {ALL_STATUSES.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Progress %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editingProject.progress}
                    onChange={(e) => setEditingProject({ ...editingProject, progress: Number(e.target.value) })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Priority</label>
                  <select
                    value={editingProject.priority}
                    onChange={(e) => setEditingProject({ ...editingProject, priority: e.target.value as PriorityType })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Assigned Members (comma-separated)</label>
                  <input
                    type="text"
                    value={(editingProject.assignedMembers || []).join(', ')}
                    onChange={(e) => setEditingProject({
                      ...editingProject,
                      assignedMembers: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                    })}
                    placeholder="e.g. Alex, Sam"
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Start Date</label>
                  <input
                    type="date"
                    value={editingProject.startDate}
                    onChange={(e) => setEditingProject({ ...editingProject, startDate: e.target.value })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Deadline</label>
                  <input
                    type="date"
                    value={editingProject.deadline}
                    onChange={(e) => setEditingProject({ ...editingProject, deadline: e.target.value })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Description</label>
                <textarea
                  rows={2}
                  value={editingProject.description || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                  placeholder="Project scope and deliverables..."
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="pt-3 border-t border-[#F4F4F5] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] hover:text-[#171717] rounded text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#171717] text-white hover:bg-black rounded text-xs font-medium"
                >
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Inspector Modal */}
      {inspectProject && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-lg p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] text-[#737373] uppercase font-semibold">Project Operational Profile</span>
                <h3 className="font-bold text-sm text-[#171717]">{inspectProject.title}</h3>
                <span className="text-xs text-[#737373]">{inspectProject.clientName}</span>
              </div>
              <button 
                onClick={() => setInspectProject(null)}
                className="text-[#737373] hover:text-[#171717] text-xs font-semibold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#525252] leading-relaxed bg-[#F4F4F5] p-3 rounded border border-[#E5E5E5]">
              {inspectProject.description}
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#737373]">Update Status:</span>
                <select
                  value={inspectProject.status}
                  onChange={(e) => {
                    const newStatus = e.target.value as ProjectStatus;
                    updateProject(inspectProject.id, { status: newStatus });
                    setInspectProject({ ...inspectProject, status: newStatus });
                  }}
                  className="mt-1 w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-1.5 text-xs font-medium"
                >
                  {ALL_STATUSES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <span className="text-[#737373]">Progress %:</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={inspectProject.progress}
                  onChange={(e) => {
                    const newProg = parseInt(e.target.value) || 0;
                    updateProject(inspectProject.id, { progress: newProg });
                    setInspectProject({ ...inspectProject, progress: newProg });
                  }}
                  className="mt-1 w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-1.5 text-xs font-medium"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#E5E5E5] flex justify-end">
              <button
                onClick={() => setInspectProject(null)}
                className="px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
