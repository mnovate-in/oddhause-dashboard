'use client';

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  X, 
  FolderKanban, 
  Users, 
  Receipt, 
  CheckSquare, 
  Sparkles, 
  ArrowRight,
  Calendar,
  Trash2,
  PhoneCall,
  History,
  FileText
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';

export const CommandPalette: React.FC = () => {
  const { 
    isCommandPaletteOpen, 
    setIsCommandPaletteOpen, 
    clients, 
    projects, 
    tasks, 
    meetings,
    recycleBin,
    coldCalls,
    documents,
    isAdmin,
    isChair,
    setActiveTab, 
    setSelectedClientId,
    setActiveModal,
    setIsCopilotOpen
  } = useAgency();

  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isCommandPaletteOpen) {
      setQuery('');
    }
  }, [isCommandPaletteOpen]);

  if (!isCommandPaletteOpen) return null;

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(query.toLowerCase()) || 
    c.industry.toLowerCase().includes(query.toLowerCase())
  );

  const filteredProjects = projects.filter(p => 
    p.title.toLowerCase().includes(query.toLowerCase()) || 
    p.clientName.toLowerCase().includes(query.toLowerCase())
  );

  const filteredTasks = tasks.filter(t => 
    t.title.toLowerCase().includes(query.toLowerCase())
  );

  const filteredColdCalls = coldCalls.filter(c => 
    c.companyName.toLowerCase().includes(query.toLowerCase()) ||
    c.contactPerson.toLowerCase().includes(query.toLowerCase()) ||
    c.industry.toLowerCase().includes(query.toLowerCase())
  );

  const filteredDocuments = documents.filter(d => 
    d.title.toLowerCase().includes(query.toLowerCase()) ||
    d.fileName.toLowerCase().includes(query.toLowerCase()) ||
    d.category.toLowerCase().includes(query.toLowerCase()) ||
    (d.clientName && d.clientName.toLowerCase().includes(query.toLowerCase()))
  );

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    setActiveTab('clients');
    setIsCommandPaletteOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-start justify-center pt-20 px-4">
      <div 
        className="w-full max-w-xl bg-white rounded-md border border-[#E5E5E5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="h-12 px-3.5 border-b border-[#E5E5E5] flex items-center gap-2.5">
          <Search size={15} className="text-[#737373]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, clients, tasks..."
            className="flex-1 bg-transparent text-xs text-[#171717] focus:outline-none placeholder-[#A3A3A3]"
          />
          <kbd className="text-[10px] bg-[#F4F4F5] px-1.5 py-0.5 rounded text-[#737373] border border-[#E5E5E5]">
            ESC
          </kbd>
          <button 
            onClick={() => setIsCommandPaletteOpen(false)}
            className="text-[#737373] hover:text-[#171717] p-1"
          >
            <X size={14} />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 text-xs space-y-3">
          {/* Quick Actions */}
          {!query && (
            <div>
              <div className="px-2 py-1 text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">
                Quick Actions
              </div>
              <div className="space-y-0.5">
                <button
                  onClick={() => { setActiveModal('new-project'); setIsCommandPaletteOpen(false); }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                >
                  <div className="flex items-center gap-2">
                    <FolderKanban size={13} className="text-[#737373]" />
                    <span>Create new project</span>
                  </div>
                  <ArrowRight size={11} className="text-[#A3A3A3]" />
                </button>
                <button
                  onClick={() => { setActiveModal('new-task'); setIsCommandPaletteOpen(false); }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                >
                  <div className="flex items-center gap-2">
                    <CheckSquare size={13} className="text-[#737373]" />
                    <span>Create new task</span>
                  </div>
                  <ArrowRight size={11} className="text-[#A3A3A3]" />
                </button>
                <button
                  onClick={() => { setActiveModal('new-transaction'); setIsCommandPaletteOpen(false); }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                >
                  <div className="flex items-center gap-2">
                    <Receipt size={13} className="text-[#737373]" />
                    <span>Record ledger transaction</span>
                  </div>
                  <ArrowRight size={11} className="text-[#A3A3A3]" />
                </button>
                <button
                  onClick={() => { setActiveTab('cold-calls'); setIsCommandPaletteOpen(false); }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                >
                  <div className="flex items-center gap-2">
                    <PhoneCall size={13} className="text-[#137333]" />
                    <span>Open Cold Calls Tracker ({coldCalls.length} prospects)</span>
                  </div>
                  <ArrowRight size={11} className="text-[#A3A3A3]" />
                </button>
                {(isAdmin || isChair) && (
                  <button
                    onClick={() => { setActiveTab('audit-logs'); setIsCommandPaletteOpen(false); }}
                    className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                  >
                    <div className="flex items-center gap-2">
                      <History size={13} className="text-[#171717]" />
                      <span>Open Activity Audit Log</span>
                    </div>
                    <ArrowRight size={11} className="text-[#A3A3A3]" />
                  </button>
                )}
                <button
                  onClick={() => { setActiveTab('meetings'); setIsCommandPaletteOpen(false); }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                >
                  <div className="flex items-center gap-2">
                    <Calendar size={13} className="text-[#737373]" />
                    <span>Open Meetings & Schedule</span>
                  </div>
                  <ArrowRight size={11} className="text-[#A3A3A3]" />
                </button>
                <button
                  onClick={() => { setActiveTab('recycle-bin'); setIsCommandPaletteOpen(false); }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                >
                  <div className="flex items-center gap-2">
                    <Trash2 size={13} className="text-rose-600" />
                    <span>Open Recycle Bin ({recycleBin.length} items)</span>
                  </div>
                  <ArrowRight size={11} className="text-[#A3A3A3]" />
                </button>
                <button
                  onClick={() => { setIsCopilotOpen(true); setIsCommandPaletteOpen(false); }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles size={13} className="text-[#171717]" />
                    <span>Open AI Copilot</span>
                  </div>
                  <ArrowRight size={11} className="text-[#A3A3A3]" />
                </button>
              </div>
            </div>
          )}

          {/* Clients Results */}
          {filteredClients.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">
                Clients ({filteredClients.length})
              </div>
              <div className="space-y-0.5">
                {filteredClients.map(c => (
                  <button
                    key={c.id}
                    onClick={() => handleSelectClient(c.id)}
                    className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded bg-[#171717] text-white text-[9px] font-bold flex items-center justify-center">
                        {c.logo}
                      </div>
                      <span className="font-medium">{c.name}</span>
                      <span className="text-[#737373] text-[11px]">• {c.industry}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Projects Results */}
          {filteredProjects.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">
                Projects ({filteredProjects.length})
              </div>
              <div className="space-y-0.5">
                {filteredProjects.map(p => (
                  <button
                    key={p.id}
                    onClick={() => { setActiveTab('projects'); setIsCommandPaletteOpen(false); }}
                    className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                  >
                    <div className="flex items-center gap-2">
                      <FolderKanban size={13} className="text-[#737373]" />
                      <span className="font-medium truncate max-w-xs">{p.title}</span>
                    </div>
                    <span className="text-[10px] text-[#737373]">{p.clientName}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tasks Results */}
          {filteredTasks.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">
                Tasks ({filteredTasks.length})
              </div>
              <div className="space-y-0.5">
                {filteredTasks.map(t => (
                  <button
                    key={t.id}
                    onClick={() => { setActiveTab('tasks'); setIsCommandPaletteOpen(false); }}
                    className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                  >
                    <div className="flex items-center gap-2">
                      <CheckSquare size={13} className="text-[#737373]" />
                      <span className="truncate max-w-xs">{t.title}</span>
                    </div>
                    <span className="text-[10px] bg-[#F4F4F5] px-1 rounded">{t.status}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Cold Calls Prospects Results */}
          {filteredColdCalls.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">
                Cold Call Prospects ({filteredColdCalls.length})
              </div>
              <div className="space-y-0.5">
                {filteredColdCalls.map(c => (
                  <button
                    key={c.id}
                    onClick={() => { setActiveTab('cold-calls'); setIsCommandPaletteOpen(false); }}
                    className="w-full text-left px-2.5 py-1.5 hover:bg-[#F4F4F5] rounded flex items-center justify-between text-[#171717]"
                  >
                    <div className="flex items-center gap-2">
                      <PhoneCall size={13} className="text-[#137333]" />
                      <span className="truncate max-w-xs font-medium">{c.companyName}</span>
                      <span className="text-[#737373] text-[11px]">({c.contactPerson})</span>
                    </div>
                    <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1 rounded">
                      {c.callStatus}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="h-8 px-3.5 bg-[#F4F4F5] border-t border-[#E5E5E5] flex items-center justify-between text-[10px] text-[#737373]">
          <span>Use <b>↑</b> <b>↓</b> to navigate</span>
          <span>ODDHAUSE Enterprise Global Registry</span>
        </div>
      </div>
    </div>
  );
};
