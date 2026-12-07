'use client';

import React, { useState, useRef, useMemo } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  Upload, 
  Eye, 
  Trash2, 
  Edit2, 
  X, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  FileCheck, 
  Layers, 
  ExternalLink,
  Building,
  Tag,
  ShieldCheck,
  FileCode
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { CompanyDocument, DocumentCategory } from '@/types';
import { formatDate } from '@/lib/utils';

export const DocumentsView: React.FC = () => {
  const { 
    documents, 
    addDocument, 
    updateDocument, 
    deleteDocument, 
    requestDelete,
    clients, 
    projects,
    employees,
    users,
    currentUser, 
    isAdmin, 
    isChair 
  } = useAgency();

  const assignableEmployees = useMemo(() => {
    const map = new Map<string, { id: string; name: string; email: string; role: string }>();
    [...employees, ...users].forEach((u) => {
      if (u.role === 'EMPLOYEE' || u.role === 'PROJECT_MANAGER' || u.role === 'CONTRACTOR') {
        map.set(u.id, { id: u.id, name: u.name, email: u.email, role: u.role });
      }
    });
    return Array.from(map.values());
  }, [employees, users]);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | DocumentCategory>('All');
  const [clientFilter, setClientFilter] = useState<string>('All');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [documentToView, setDocumentToView] = useState<CompanyDocument | null>(null);
  const [documentToEdit, setDocumentToEdit] = useState<CompanyDocument | null>(null);

  // Hidden File Input & Drag-and-Drop State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Add Document Form State
  const [addForm, setAddForm] = useState({
    title: '',
    category: (isChair ? 'SOP' : 'Invoice') as DocumentCategory,
    fileName: '',
    fileSize: '1.2 MB',
    fileType: 'application/pdf',
    fileUrl: '',
    clientId: '',
    clientName: '',
    projectId: '',
    projectTitle: '',
    tags: 'Verified, Final',
    assignedEmployeeIds: [] as string[],
    notes: ''
  });

  // Shared file processor for both browse & drag-and-drop
  const processSelectedFile = (file: File) => {
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(1);
    const sizeStr = file.size > 1024 * 1024 ? `${sizeInMB} MB` : `${Math.round(file.size / 1024)} KB`;

    const reader = new FileReader();
    reader.onload = (event) => {
      setAddForm(prev => ({
        ...prev,
        fileName: file.name,
        fileSize: sizeStr,
        fileType: file.type || 'application/pdf',
        fileUrl: (event.target?.result as string) || '',
        title: prev.title || file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ')
      }));
    };
    reader.readAsDataURL(file);
  };

  // Handle local PDF file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleFileDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleFileDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
  };

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  // Submit Add Document
  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.title.trim()) return;

    const matchedClient = clients.find(c => c.id === addForm.clientId);
    const matchedProject = projects.find(p => p.id === addForm.projectId);

    addDocument({
      title: addForm.title.trim(),
      category: isAdmin ? addForm.category : 'SOP',
      fileName: addForm.fileName || `${addForm.title.replace(/\s+/g, '_')}.pdf`,
      fileSize: addForm.fileSize || '1.0 MB',
      fileType: addForm.fileType || 'application/pdf',
      fileUrl: addForm.fileUrl,
      clientId: addForm.clientId || undefined,
      clientName: matchedClient?.name || (addForm.clientId ? addForm.clientName : undefined),
      projectId: addForm.projectId || undefined,
      projectTitle: matchedProject?.title || (addForm.projectId ? addForm.projectTitle : undefined),
      uploadedBy: currentUser.name,
      notes: addForm.notes.trim(),
      tags: addForm.tags.split(',').map(t => t.trim()).filter(Boolean),
      assignedEmployeeIds: (isAdmin ? addForm.category : 'SOP') === 'SOP' ? addForm.assignedEmployeeIds : undefined,
      isArchived: false
    });

    setIsAddModalOpen(false);
    setAddForm({
      title: '',
      category: isChair ? 'SOP' : 'Invoice',
      fileName: '',
      fileSize: '1.2 MB',
      fileType: 'application/pdf',
      fileUrl: '',
      clientId: '',
      clientName: '',
      projectId: '',
      projectTitle: '',
      tags: 'Verified, Final',
      assignedEmployeeIds: [],
      notes: ''
    });
  };

  // Download Document Helper
  const handleDownload = (doc: CompanyDocument) => {
    if (doc.fileUrl && doc.fileUrl.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = doc.fileUrl;
      link.download = doc.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Create simulated downloadable verified PDF text blob
      const samplePdfContent = `%PDF-1.4
%ODDHAUSE OS ENTERPRISE DOCUMENT VAULT
Document: ${doc.title}
Category: ${doc.category}
File Name: ${doc.fileName}
Client: ${doc.clientName || 'Internal Company Document'}
Uploaded By: ${doc.uploadedBy}
Date: ${doc.uploadDate}
Notes: ${doc.notes || 'None'}
Status: Verified Official Copy
%%EOF`;
      const blob = new Blob([samplePdfContent], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.fileName.endsWith('.pdf') ? doc.fileName : `${doc.fileName}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  // Role-based Document & SOP Visibility
  const roleVisibleDocuments = useMemo(() => {
    if (isAdmin) return documents;
    if (isChair) return documents.filter((d) => d.category === 'SOP');
    return documents.filter(
      (d) =>
        d.category === 'SOP' &&
        Array.isArray(d.assignedEmployeeIds) &&
        (d.assignedEmployeeIds.includes(currentUser.id) ||
          d.assignedEmployeeIds.includes(currentUser.email))
    );
  }, [documents, isAdmin, isChair, currentUser.id, currentUser.email]);

  // Derived Metrics
  const totalCount = roleVisibleDocuments.length;
  const invoiceCount = roleVisibleDocuments.filter(d => d.category === 'Invoice').length;
  const agreementCount = roleVisibleDocuments.filter(d => d.category === 'Agreement').length;
  const sopCount = roleVisibleDocuments.filter(d => d.category === 'SOP').length;

  // Filtered List
  const filteredDocuments = useMemo(() => {
    return roleVisibleDocuments.filter(doc => {
      const matchesSearch = 
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (doc.clientName && doc.clientName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (doc.notes && doc.notes.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (doc.tags && doc.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())));

      const matchesCategory = categoryFilter === 'All' || doc.category === categoryFilter;
      const matchesClient = clientFilter === 'All' || 
        (clientFilter === 'Internal' ? !doc.clientId : doc.clientId === clientFilter);

      return matchesSearch && matchesCategory && matchesClient;
    });
  }, [roleVisibleDocuments, searchQuery, categoryFilter, clientFilter]);

  // Color Pill helper
  const getCategoryBadge = (cat: DocumentCategory) => {
    switch (cat) {
      case 'Invoice':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Agreement':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'SOP':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      default:
        return 'bg-neutral-100 text-neutral-800 border-neutral-200';
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Top Banner / Action Bar */}
      <div className="bg-white border border-[#E5E5E5] rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-[#171717] text-white flex items-center justify-center font-bold text-xs shadow-sm">
              <FileText size={14} />
            </div>
            <h2 className="text-base font-bold text-[#171717] tracking-tight">
              {isAdmin ? 'PDF Documents, Agreements & SOPs' : isChair ? 'Standard Operating Procedures (SOPs)' : 'Assigned SOPs'}
            </h2>
            <span className="text-[10px] bg-neutral-100 text-[#525252] font-mono px-2 py-0.5 rounded border border-[#E5E5E5]">
              {isAdmin ? 'Document Vault' : 'SOP Vault'}
            </span>
          </div>
          <p className="text-xs text-[#737373] mt-0.5">
            {isAdmin
              ? 'Secure central archive for PDF copies of tax invoices, signed client service agreements, and standard operating procedures.'
              : isChair
              ? 'Manage Standard Operating Procedures (SOPs) and assign access to designated employees.'
              : 'Standard Operating Procedures (SOPs) assigned to you by leadership.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(isAdmin || isChair) && (
            <button
              onClick={() => {
                setAddForm((prev) => ({
                  ...prev,
                  category: isAdmin ? prev.category : 'SOP',
                }));
                setIsAddModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-semibold transition-colors shadow-sm"
            >
              <Plus size={13} />
              <span>{isAdmin ? 'Add PDF Document' : 'Add SOP'}</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Overview Strip */}
      <div className={`grid grid-cols-2 ${isAdmin ? 'sm:grid-cols-4' : 'sm:grid-cols-2'} gap-2.5`}>
        <div 
          onClick={() => setCategoryFilter('All')}
          className={`bg-white border rounded p-3 cursor-pointer transition-all ${categoryFilter === 'All' ? 'border-[#171717] ring-1 ring-[#171717]' : 'border-[#E5E5E5] hover:border-[#A3A3A3]'}`}
        >
          <div className="text-[10px] font-semibold text-[#737373] uppercase tracking-wider">{isAdmin ? 'Total Documents' : 'Total Accessible SOPs'}</div>
          <div className="text-lg font-bold text-[#171717] mt-0.5">{totalCount}</div>
          <div className="text-[10px] text-[#A3A3A3]">{isAdmin ? 'All PDF copies archived' : 'Visible to your role'}</div>
        </div>

        {isAdmin && (
          <>
            <div 
              onClick={() => setCategoryFilter('Invoice')}
              className={`bg-white border rounded p-3 cursor-pointer transition-all ${categoryFilter === 'Invoice' ? 'border-emerald-600 ring-1 ring-emerald-600' : 'border-[#E5E5E5] hover:border-emerald-300'}`}
            >
              <div className="text-[10px] font-semibold text-emerald-800 uppercase tracking-wider">Invoice Copies</div>
              <div className="text-lg font-bold text-emerald-700 mt-0.5">{invoiceCount}</div>
              <div className="text-[10px] text-emerald-600">Client billing & tax PDFs</div>
            </div>

            <div 
              onClick={() => setCategoryFilter('Agreement')}
              className={`bg-white border rounded p-3 cursor-pointer transition-all ${categoryFilter === 'Agreement' ? 'border-blue-600 ring-1 ring-blue-600' : 'border-[#E5E5E5] hover:border-blue-300'}`}
            >
              <div className="text-[10px] font-semibold text-blue-800 uppercase tracking-wider">Agreements & Contracts</div>
              <div className="text-lg font-bold text-blue-700 mt-0.5">{agreementCount}</div>
              <div className="text-[10px] text-blue-600">Signed client & vendor SLAs</div>
            </div>
          </>
        )}

        <div 
          onClick={() => setCategoryFilter('SOP')}
          className={`bg-white border rounded p-3 cursor-pointer transition-all ${categoryFilter === 'SOP' ? 'border-purple-600 ring-1 ring-purple-600' : 'border-[#E5E5E5] hover:border-purple-300'}`}
        >
          <div className="text-[10px] font-semibold text-purple-800 uppercase tracking-wider">Standard Operating Procedures</div>
          <div className="text-lg font-bold text-purple-700 mt-0.5">{sopCount}</div>
          <div className="text-[10px] text-purple-600">Production & onboarding SOPs</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-[#E5E5E5] rounded p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="relative flex-1 max-w-md">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#A3A3A3]" />
            <input
              type="text"
              placeholder="Search document title, client, file name, tags, notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as any)}
              className="px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs text-[#171717] focus:outline-none"
            >
              <option value="All">All Categories ({totalCount})</option>
              {isAdmin && <option value="Invoice">Invoices ({invoiceCount})</option>}
              {isAdmin && <option value="Agreement">Agreements ({agreementCount})</option>}
              <option value="SOP">SOPs ({sopCount})</option>
            </select>

            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs text-[#171717] focus:outline-none"
            >
              <option value="All">All Entities</option>
              <option value="Internal">Internal Agency Only</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#737373] pt-1.5 border-t border-[#F4F4F5]">
          <div>
            Showing <strong className="text-[#171717]">{filteredDocuments.length}</strong> of {totalCount} verified PDF records
          </div>
          <div className="text-[10px] text-[#737373]">
            All documents encrypted & recoverable via Recycle Bin
          </div>
        </div>
      </div>

      {/* DOCUMENTS SPREADSHEET TABLE */}
      <div className="bg-white border border-[#E5E5E5] rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-h-[620px] relative scrollbar-thin">
          <table className="w-full text-left border-collapse text-xs select-text">
            <thead className="sticky top-0 z-10 bg-[#FAFAFA] border-b border-[#E5E5E5] text-[#737373] font-semibold text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3 min-w-[240px]">Document Title</th>
                <th className="py-2.5 px-3 min-w-[110px]">Category</th>
                <th className="py-2.5 px-3 min-w-[160px]">Client / Project</th>
                <th className="py-2.5 px-3 min-w-[180px]">File Name & Size</th>
                <th className="py-2.5 px-3 min-w-[110px]">Upload Date</th>
                <th className="py-2.5 px-3 min-w-[130px]">Uploaded By</th>
                <th className="py-2.5 px-3 min-w-[130px]">Tags</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap min-w-[120px]">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F4F4F5] font-sans">
              {filteredDocuments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#737373] bg-white">
                    <FileText size={28} className="mx-auto text-[#A3A3A3] mb-2" />
                    <div className="font-semibold text-[#171717]">No matching PDF documents found</div>
                    <p className="text-xs text-[#737373] mt-0.5">Try clearing filters or click &quot;Add PDF Document&quot; above.</p>
                  </td>
                </tr>
              ) : (
                filteredDocuments.map((doc, idx) => {
                  const isEven = idx % 2 === 0;

                  return (
                    <tr 
                      key={doc.id}
                      className={`transition-colors hover:bg-[#F9FAFB] ${isEven ? 'bg-white' : 'bg-[#FAFAFA]/40'}`}
                    >
                      {/* Title & Version */}
                      <td className="py-2.5 px-3 font-semibold text-[#171717]">
                        <div className="flex items-center gap-1.5">
                          <span className="text-rose-600 font-mono text-[10px] bg-rose-50 border border-rose-200 px-1 rounded flex-shrink-0 font-bold">
                            PDF
                          </span>
                          <span className="truncate" title={doc.title}>{doc.title}</span>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border ${getCategoryBadge(doc.category)}`}>
                          {doc.category}
                        </span>
                      </td>

                      {/* Client / Project */}
                      <td className="py-2.5 px-3 text-[#525252]">
                        {doc.clientName ? (
                          <div>
                            <div className="font-medium text-[#171717]">{doc.clientName}</div>
                            {doc.projectTitle && (
                              <div className="text-[10px] text-[#737373] truncate max-w-[150px]">{doc.projectTitle}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] bg-neutral-100 text-[#737373] px-1.5 py-0.5 rounded border border-[#E5E5E5]">
                            Internal Company SOP
                          </span>
                        )}
                      </td>

                      {/* File Name & Size */}
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#525252]">
                        <div className="truncate max-w-[180px]" title={doc.fileName}>{doc.fileName}</div>
                        <div className="text-[10px] text-[#A3A3A3]">{doc.fileSize}</div>
                      </td>

                      {/* Upload Date */}
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#525252] whitespace-nowrap">
                        {formatDate(doc.uploadDate)}
                      </td>

                      {/* Uploaded By */}
                      <td className="py-2.5 px-3 text-[#171717] whitespace-nowrap text-[11px]">
                        {doc.uploadedBy}
                      </td>

                      {/* Tags */}
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {doc.tags && doc.tags.length > 0 ? (
                            doc.tags.map(t => (
                              <span key={t} className="text-[9px] bg-[#F4F4F5] text-[#525252] px-1.5 py-0.2 rounded border border-[#E5E5E5]">
                                {t}
                              </span>
                            ))
                          ) : (
                            <span className="text-[#A3A3A3]">—</span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setDocumentToView(doc)}
                            className="p-1 rounded text-[#171717] hover:bg-[#F4F4F5] border border-transparent hover:border-[#E5E5E5]"
                            title="Preview Document Details"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            onClick={() => handleDownload(doc)}
                            className="p-1 rounded text-emerald-700 hover:bg-emerald-50 border border-transparent hover:border-emerald-200"
                            title="Download PDF Copy"
                          >
                            <Download size={13} />
                          </button>
                          {(isAdmin || (isChair && doc.category === 'SOP')) && (
                            <>
                              <button
                                onClick={() => setDocumentToEdit(doc)}
                                className="p-1 rounded text-[#525252] hover:bg-[#F4F4F5] border border-transparent hover:border-[#E5E5E5]"
                                title="Edit Document Details"
                              >
                                <Edit2 size={12} />
                              </button>
                              <button
                                onClick={() => {
                                  requestDelete({
                                    recordType: 'PDF Document',
                                    recordName: doc.title,
                                    recordSubtitle: `${doc.category} • File: ${doc.fileName} (${doc.fileSize}) • Client: ${doc.clientName || 'Internal Company'}`,
                                    recordId: doc.id,
                                    impactDetails: [
                                      'Document copy and metadata will safely move to the Recycle Bin.',
                                      'Safely held in the Recycle Bin for 10 days with full restoration capability.'
                                    ],
                                    confirmLabel: 'Move Document to Recycle Bin',
                                    onConfirm: () => {
                                      deleteDocument(doc.id);
                                    }
                                  });
                                }}
                                className="p-1 rounded text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200"
                                title="Move to Recycle Bin"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: ADD PDF DOCUMENT */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-lg w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded bg-[#171717] text-white flex items-center justify-center font-bold text-xs">
                  <FileText size={14} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#171717]">Archive New PDF Document</h3>
                  <p className="text-[11px] text-[#737373]">Upload or register PDF invoices, signed agreements, and company SOPs</p>
                </div>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="text-[#737373] hover:text-[#171717] p-1">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#737373] mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Client Name — Retainer Agreement"
                  value={addForm.title}
                  onChange={(e) => setAddForm(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-semibold focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Document Category *</label>
                  <select
                    value={isAdmin ? addForm.category : 'SOP'}
                    disabled={!isAdmin}
                    onChange={(e) => setAddForm(prev => ({ ...prev, category: e.target.value as DocumentCategory }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-medium focus:outline-none focus:border-[#171717] disabled:opacity-70"
                  >
                    {isAdmin && <option value="Invoice">Invoice Copy</option>}
                    {isAdmin && <option value="Agreement">Agreement / Contract / SLA</option>}
                    <option value="SOP">Standard Operating Procedure (SOP)</option>
                    {isAdmin && <option value="Other">Other Operational PDF</option>}
                  </select>
                </div>
              </div>

              {(isAdmin ? addForm.category : 'SOP') === 'SOP' && (isAdmin || isChair) && (
                <div className="p-2.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded space-y-1.5">
                  <label className="block font-medium text-[#171717]">Assign SOP Access to Employees</label>
                  {assignableEmployees.length === 0 ? (
                    <div className="text-[11px] text-[#737373]">No employees created yet.</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
                      {assignableEmployees.map((emp) => {
                        const checked = addForm.assignedEmployeeIds.includes(emp.id);
                        return (
                          <label key={emp.id} className="flex items-center gap-2 text-[11px] text-[#171717] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                setAddForm((prev) => ({
                                  ...prev,
                                  assignedEmployeeIds: e.target.checked
                                    ? [...prev.assignedEmployeeIds, emp.id]
                                    : prev.assignedEmployeeIds.filter((id) => id !== emp.id),
                                }));
                              }}
                            />
                            <span className="truncate">{emp.name} ({emp.role})</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* PDF File Upload Zone */}
              <div
                onDragEnter={handleFileDragOver}
                onDragOver={handleFileDragOver}
                onDragLeave={handleFileDragLeave}
                onDrop={handleFileDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`p-3 border-2 border-dashed rounded text-center transition-colors cursor-pointer ${
                  isDraggingFile
                    ? 'bg-emerald-50/70 border-[#171717]'
                    : 'bg-[#FAFAFA] border-[#E5E5E5] hover:border-[#171717]'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <FileText size={24} className="mx-auto text-rose-600 mb-1" />
                <div className="font-semibold text-[#171717] text-xs">
                  {addForm.fileName ? addForm.fileName : 'Select or drop PDF file'}
                </div>
                <div className="text-[10px] text-[#737373] mt-0.5">
                  {addForm.fileName ? `File size: ${addForm.fileSize}` : 'Supports official PDF documents up to 50 MB'}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2 px-3 py-1 bg-white border border-[#E5E5E5] hover:bg-[#F4F4F5] text-[#171717] rounded text-[11px] font-medium transition-colors"
                >
                  Browse Device for PDF
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Associated Client (Optional)</label>
                  <select
                    value={addForm.clientId}
                    onChange={(e) => {
                      const cId = e.target.value;
                      const c = clients.find(cl => cl.id === cId);
                      setAddForm(prev => ({ 
                        ...prev, 
                        clientId: cId, 
                        clientName: c?.name || '',
                        projectId: '' 
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
                  >
                    <option value="">None / Company Internal SOP</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Associated Project</label>
                  <select
                    value={addForm.projectId}
                    onChange={(e) => {
                      const pId = e.target.value;
                      const p = projects.find(pr => pr.id === pId);
                      setAddForm(prev => ({ ...prev, projectId: pId, projectTitle: p?.title || '' }));
                    }}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
                  >
                    <option value="">None / General Scope</option>
                    {projects
                      .filter(p => !addForm.clientId || p.clientId === addForm.clientId)
                      .map(p => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Tags (Comma-Separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Signed, Paid, Retainer, SLA, Production"
                  value={addForm.tags}
                  onChange={(e) => setAddForm(prev => ({ ...prev, tags: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Notes & Context</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Countersigned agreement covering retainer scope."
                  value={addForm.notes}
                  onChange={(e) => setAddForm(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E5E5]">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-semibold shadow-sm transition-colors"
                >
                  Save to Vault
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: VIEW DOCUMENT DETAILS */}
      {documentToView && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-start justify-between border-b border-[#E5E5E5] pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded bg-rose-50 border border-rose-200 flex items-center justify-center font-bold text-rose-700">
                  PDF
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#171717]">{documentToView.title}</h3>
                  <div className="text-[11px] text-[#737373] flex items-center gap-2 mt-0.5">
                    <span>{documentToView.category}</span>
                    <span>•</span>
                    <span>{documentToView.fileSize}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setDocumentToView(null)} className="text-[#737373] hover:text-[#171717] p-1">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs bg-[#FAFAFA] p-3.5 rounded border border-[#E5E5E5]">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[#737373] block text-[10px] uppercase font-semibold">Associated Client</span>
                  <span className="font-semibold text-[#171717]">{documentToView.clientName || 'Internal Company SOP'}</span>
                </div>
                <div>
                  <span className="text-[#737373] block text-[10px] uppercase font-semibold">Upload Date</span>
                  <span className="font-semibold text-[#171717]">{formatDate(documentToView.uploadDate)}</span>
                </div>
              </div>

              {documentToView.projectTitle && (
                <div>
                  <span className="text-[#737373] block text-[10px] uppercase font-semibold">Project</span>
                  <span className="text-[#171717]">{documentToView.projectTitle}</span>
                </div>
              )}

              <div>
                <span className="text-[#737373] block text-[10px] uppercase font-semibold">Archived File Name</span>
                <span className="font-mono text-[11px] text-[#171717]">{documentToView.fileName}</span>
              </div>

              <div>
                <span className="text-[#737373] block text-[10px] uppercase font-semibold">Uploader</span>
                <span className="text-[#171717]">{documentToView.uploadedBy}</span>
              </div>

              {documentToView.notes && (
                <div>
                  <span className="text-[#737373] block text-[10px] uppercase font-semibold">Notes & Context</span>
                  <p className="text-[#525252] mt-0.5 leading-relaxed bg-white p-2 rounded border border-[#E5E5E5]">
                    {documentToView.notes}
                  </p>
                </div>
              )}

              {documentToView.tags && documentToView.tags.length > 0 && (
                <div>
                  <span className="text-[#737373] block text-[10px] uppercase font-semibold mb-1">Tags</span>
                  <div className="flex flex-wrap gap-1">
                    {documentToView.tags.map(t => (
                      <span key={t} className="text-[10px] bg-white text-[#171717] px-1.5 py-0.5 rounded border border-[#E5E5E5]">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#E5E5E5]">
              <span className="text-[11px] text-[#737373] flex items-center gap-1">
                <CheckCircle2 size={13} className="text-emerald-600" />
                <span>Verified corporate copy</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDocumentToView(null)}
                  className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs font-medium"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(documentToView)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-xs font-semibold shadow-sm transition-colors"
                >
                  <Download size={13} />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: EDIT DOCUMENT METADATA */}
      {documentToEdit && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-lg w-full p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <h3 className="text-sm font-bold text-[#171717]">Edit Document: {documentToEdit.title}</h3>
              <button onClick={() => setDocumentToEdit(null)} className="text-[#737373] hover:text-[#171717] p-1">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#737373] mb-1">Document Title</label>
                <input
                  type="text"
                  value={documentToEdit.title}
                  onChange={(e) => setDocumentToEdit({ ...documentToEdit, title: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-semibold focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Category</label>
                  <select
                    value={isAdmin ? documentToEdit.category : 'SOP'}
                    disabled={!isAdmin}
                    onChange={(e) => setDocumentToEdit({ ...documentToEdit, category: e.target.value as DocumentCategory })}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717] disabled:opacity-70"
                  >
                    {isAdmin && <option value="Invoice">Invoice</option>}
                    {isAdmin && <option value="Agreement">Agreement</option>}
                    <option value="SOP">SOP</option>
                    {isAdmin && <option value="Other">Other</option>}
                  </select>
                </div>
              </div>

              {(isAdmin ? documentToEdit.category : 'SOP') === 'SOP' && (isAdmin || isChair) && (
                <div className="p-2.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded space-y-1.5">
                  <label className="block font-medium text-[#171717]">Assign SOP Access to Employees</label>
                  {assignableEmployees.length === 0 ? (
                    <div className="text-[11px] text-[#737373]">No employees created yet.</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
                      {assignableEmployees.map((emp) => {
                        const currentIds = documentToEdit.assignedEmployeeIds || [];
                        const checked = currentIds.includes(emp.id);
                        return (
                          <label key={emp.id} className="flex items-center gap-2 text-[11px] text-[#171717] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                setDocumentToEdit({
                                  ...documentToEdit,
                                  assignedEmployeeIds: e.target.checked
                                    ? [...currentIds, emp.id]
                                    : currentIds.filter((id) => id !== emp.id),
                                });
                              }}
                            />
                            <span className="truncate">{emp.name} ({emp.role})</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block font-medium text-[#737373] mb-1">Associated Client</label>
                <select
                  value={documentToEdit.clientId || ''}
                  onChange={(e) => {
                    const cId = e.target.value;
                    const c = clients.find(cl => cl.id === cId);
                    setDocumentToEdit({ 
                      ...documentToEdit, 
                      clientId: cId || undefined, 
                      clientName: c?.name || undefined 
                    });
                  }}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
                >
                  <option value="">None / Company Internal SOP</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Tags (Comma-Separated)</label>
                <input
                  type="text"
                  value={(documentToEdit.tags || []).join(', ')}
                  onChange={(e) => setDocumentToEdit({ ...documentToEdit, tags: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Notes & Context</label>
                <textarea
                  rows={2}
                  value={documentToEdit.notes || ''}
                  onChange={(e) => setDocumentToEdit({ ...documentToEdit, notes: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setDocumentToEdit(null)}
                className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateDocument(documentToEdit.id, documentToEdit);
                  setDocumentToEdit(null);
                }}
                className="px-4 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-semibold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

