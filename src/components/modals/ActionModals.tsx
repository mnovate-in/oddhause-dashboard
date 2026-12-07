'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { Project, Deliverable, ProjectStatus, TaskStatus, TaskPriority, PriorityType, DeliverableStatus } from '@/types';

export const ActionModals: React.FC = () => {
  const { 
    activeModal, 
    setActiveModal, 
    clients, 
    projects, 
    addClient, 
    addProject, 
    addDeliverable, 
    addTask, 
    addTransaction, 
    addInvoice,
    addExpense 
  } = useAgency();

  // State for Project Form
  const [projectForm, setProjectForm] = useState({
    title: '',
    clientId: clients[0]?.id || '',
    serviceCategory: 'Creative Management & Production',
    contractValue: 10000,
    deadline: '2026-11-30',
    description: '',
    priority: 'Medium' as PriorityType,
    status: 'In Production' as ProjectStatus
  });

  // State for Deliverable Form
  const [delivForm, setDelivForm] = useState({
    title: '',
    projectId: projects[0]?.id || '',
    serviceType: 'Poster Designing',
    format: 'Poster' as Deliverable['format'],
    version: 'v1.0',
    status: 'Draft' as DeliverableStatus,
    assignee: 'Mohammed Nadeem A',
    dueDate: '2026-11-30'
  });

  // State for Task Form
  const [taskForm, setTaskForm] = useState({
    title: '',
    assignee: 'Mohammed Nadeem A',
    status: 'To Do' as TaskStatus,
    priority: 'Medium' as TaskPriority,
    dueDate: '2026-11-30',
    description: '',
    clientId: clients[0]?.id || '',
    projectId: projects[0]?.id || ''
  });

  // State for Transaction Form (Income & Ledger Record)
  const [txnForm, setTxnForm] = useState({
    clientOrVendor: clients[0]?.name || 'Kathai Media',
    paidBy: 'Mohammed Nadeem A',
    serviceProvided: 'Video Editing, Post-Production Retainer',
    description: 'Video Editing & Creative Service Settlement',
    category: 'Client Contract Payment',
    type: 'Income' as 'Income' | 'Expense',
    entity: 'ODDHAUSE' as const,
    status: 'Completed' as const,
    paymentStatus: 'Paid Fully',
    paymentMethod: 'UPI' as const,
    date: new Date().toISOString().split('T')[0],
    projectValue: 5000,
    amount: 5000,
    dueAmount: 0,
    notes: 'Payment verified and deposited.'
  });

  // State for Expense Form
  const [expenseForm, setExpenseForm] = useState({
    clientId: clients[0]?.id || '',
    category: 'Website Backend & Hosting',
    amount: 1000,
    expenseDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  // State for Invoice Form
  const [invoiceForm, setInvoiceForm] = useState({
    clientId: clients[0]?.id || '',
    description: 'Creative Deliverables Retainer',
    amount: 5000,
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]
  });

  // State for Client Form
  const [clientForm, setClientForm] = useState({
    name: '',
    slug: '',
    logo: 'OH',
    status: 'Active' as const,
    industry: 'Media & Production',
    scopeOfWork: 'Video Editing, Poster Designing',
    accountManager: 'Mohammed Nadeem A',
    contactPerson: '',
    contactEmail: '',
    notes: '',
    contractValue: 5000,
    amountReceived: 5000,
    outstandingBalance: 0
  });

  if (!activeModal) return null;

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    const c = clients.find(cl => cl.id === projectForm.clientId);
    addProject({
      title: projectForm.title,
      clientId: projectForm.clientId,
      clientName: c ? c.name : 'ODDHAUSE Client',
      serviceCategory: projectForm.serviceCategory,
      status: projectForm.status,
      progress: 0,
      assignedMembers: ['Mohammed Nadeem A'],
      startDate: new Date().toISOString().split('T')[0],
      deadline: projectForm.deadline,
      contractValue: Number(projectForm.contractValue),
      amountReceived: 0,
      outstandingAmount: Number(projectForm.contractValue),
      projectExpenses: 0,
      netEarnings: 0,
      description: projectForm.description || 'Production deliverables pipeline for client scope.',
      deliverablesCount: 1,
      completedDeliverablesCount: 0,
      priority: projectForm.priority
    });
    setActiveModal(null);
  };

  const handleCreateDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    const p = projects.find(proj => proj.id === delivForm.projectId);
    addDeliverable({
      projectId: delivForm.projectId,
      projectTitle: p ? p.title : 'Creative Production Project',
      clientId: p ? p.clientId : (clients[0]?.id || ''),
      clientName: p ? p.clientName : (clients[0]?.name || ''),
      title: delivForm.title,
      serviceType: delivForm.serviceType,
      format: delivForm.format,
      version: delivForm.version,
      status: delivForm.status,
      assignee: delivForm.assignee,
      dueDate: delivForm.dueDate,
      notes: 'Deliverable queued in production pipeline.'
    });
    setActiveModal(null);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    const c = clients.find(cl => cl.id === taskForm.clientId);
    const p = projects.find(pr => pr.id === taskForm.projectId);
    addTask({
      title: taskForm.title,
      assignee: taskForm.assignee,
      status: taskForm.status,
      priority: taskForm.priority,
      dueDate: taskForm.dueDate,
      description: taskForm.description,
      clientId: taskForm.clientId,
      clientName: c ? c.name : undefined,
      projectId: taskForm.projectId,
      projectTitle: p ? p.title : undefined
    });
    setActiveModal(null);
  };

  const handleCreateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const received = Number(txnForm.amount) || 0;
    const projVal = Number(txnForm.projectValue) || received;
    const due = Number(txnForm.dueAmount) !== undefined ? Number(txnForm.dueAmount) : Math.max(0, projVal - received);
    const company = txnForm.clientOrVendor.trim();

    const matchingClient = clients.find(c => 
      c.name.toLowerCase() === company.toLowerCase() ||
      c.slug.toLowerCase() === company.toLowerCase()
    );

    addTransaction({
      clientOrVendor: company,
      clientId: matchingClient?.id,
      paidBy: txnForm.paidBy || 'Mohammed Nadeem A',
      serviceProvided: txnForm.serviceProvided || txnForm.description || 'Production Service',
      projectValue: projVal,
      paymentReceived: received,
      amount: received,
      paymentStatus: due === 0 ? 'Paid Fully' : (txnForm.paymentStatus || 'Installment'),
      paymentMethod: txnForm.paymentMethod || 'UPI',
      dueAmount: due,
      totalAmountAfterExpenses: received,
      notes: txnForm.notes || '',
      description: txnForm.serviceProvided || txnForm.description || 'Client operational transaction',
      category: txnForm.category,
      type: txnForm.type,
      entity: 'ODDHAUSE',
      status: txnForm.status,
      date: txnForm.date,
      isConfirmedScreenshot: true
    });
    setActiveModal(null);
  };

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const c = clients.find(cl => cl.id === expenseForm.clientId);
    addExpense({
      clientId: expenseForm.clientId,
      clientName: c ? c.name : 'Agency Operations',
      category: expenseForm.category,
      amount: Number(expenseForm.amount),
      expenseDate: expenseForm.expenseDate,
      notes: expenseForm.notes || 'Recorded agency operational expense'
    });
    setActiveModal(null);
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find(c => c.id === invoiceForm.clientId) || clients[0];
    const amt = Number(invoiceForm.amount);
    addInvoice({
      clientId: client?.id || 'client-1',
      clientName: client?.name || 'ODDHAUSE Client',
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: invoiceForm.dueDate,
      items: [{ 
        id: `item-${Date.now()}`, 
        description: invoiceForm.description, 
        quantity: 1, 
        unitPrice: amt, 
        total: amt 
      }],
      subtotal: amt,
      tax: 0,
      totalAmount: amt,
      amountPaid: 0,
      status: 'Sent'
    });
    setActiveModal(null);
  };

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    addClient({
      name: clientForm.name,
      slug: clientForm.name.toLowerCase().replace(/\s+/g, '-'),
      logo: clientForm.name.substring(0, 2).toUpperCase(),
      status: clientForm.status,
      industry: clientForm.industry,
      scopeOfWork: clientForm.scopeOfWork.split(',').map(s => s.trim()),
      accountManager: clientForm.accountManager,
      contactPerson: clientForm.contactPerson || 'Account Lead',
      contactEmail: clientForm.contactEmail || 'contact@client.com',
      notes: clientForm.notes,
      activeProjectsCount: 1,
      pendingDeliverablesCount: 1,
      contractValue: Number(clientForm.contractValue),
      amountReceived: Number(clientForm.amountReceived),
      outstandingBalance: Number(clientForm.outstandingBalance),
      projectExpenses: 0,
      netEarnings: Number(clientForm.amountReceived),
      paymentMethod: 'UPI',
      paymentStatus: 'Paid Fully'
    });
    setActiveModal(null);
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-md p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-[#F4F4F5]">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#171717]">
            {activeModal === 'new-project' && 'Create Creative Project'}
            {activeModal === 'new-deliverable' && 'Add Deliverable'}
            {activeModal === 'new-task' && 'Create Operational Task'}
            {activeModal === 'new-transaction' && 'Record Ledger Entry'}
            {activeModal === 'new-expense' && 'Record Agency Expense'}
            {activeModal === 'new-client' && 'Onboard Client Workspace'}
            {activeModal === 'new-invoice' && 'Generate Client Invoice'}
          </h3>
          <button 
            onClick={() => setActiveModal(null)}
            className="text-[#737373] hover:text-[#171717] p-1"
          >
            <X size={15} />
          </button>
        </div>

        {/* New Project Form */}
        {activeModal === 'new-project' && (
          <form onSubmit={handleCreateProject} className="space-y-3 text-xs">
            <div>
              <label className="text-[#737373] block mb-1">Project Title</label>
              <input
                required
                type="text"
                placeholder="e.g. Brand Creative Management"
                value={projectForm.title}
                onChange={e => setProjectForm({ ...projectForm, title: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none focus:border-[#171717]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#737373] block mb-1">Client</label>
                <select
                  value={projectForm.clientId}
                  onChange={e => setProjectForm({ ...projectForm, clientId: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                >
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[#737373] block mb-1">Client Contract Value (₹)</label>
                <input
                  type="number"
                  value={projectForm.contractValue}
                  onChange={e => setProjectForm({ ...projectForm, contractValue: Number(e.target.value) })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#737373] block mb-1">Target Deadline</label>
                <input
                  type="date"
                  value={projectForm.deadline}
                  onChange={e => setProjectForm({ ...projectForm, deadline: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[#737373] block mb-1">Priority</label>
                <select
                  value={projectForm.priority}
                  onChange={e => setProjectForm({ ...projectForm, priority: e.target.value as PriorityType })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium"
              >
                Create Project
              </button>
            </div>
          </form>
        )}

        {/* New Deliverable Form */}
        {activeModal === 'new-deliverable' && (
          <form onSubmit={handleCreateDeliverable} className="space-y-3 text-xs">
            <div>
              <label className="text-[#737373] block mb-1">Deliverable Title</label>
              <input
                required
                type="text"
                placeholder="e.g. Poster Designing Package"
                value={delivForm.title}
                onChange={e => setDelivForm({ ...delivForm, title: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[#737373] block mb-1">Associated Project</label>
              <select
                value={delivForm.projectId}
                onChange={e => setDelivForm({ ...delivForm, projectId: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.title} ({p.clientName})</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#737373] block mb-1">Format</label>
                <select
                  value={delivForm.format}
                  onChange={e => setDelivForm({ ...delivForm, format: e.target.value as Deliverable['format'] })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                >
                  <option value="Poster">Poster</option>
                  <option value="Video 4K">Video 4K</option>
                  <option value="Carousel">Carousel</option>
                  <option value="Copy Doc">Copy Doc</option>
                  <option value="Web Architecture">Web Architecture</option>
                  <option value="Brand Identity">Brand Identity</option>
                </select>
              </div>
              <div>
                <label className="text-[#737373] block mb-1">Target Due Date</label>
                <input
                  type="date"
                  value={delivForm.dueDate}
                  onChange={e => setDelivForm({ ...delivForm, dueDate: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium"
              >
                Save Deliverable
              </button>
            </div>
          </form>
        )}

        {/* New Task Form */}
        {activeModal === 'new-task' && (
          <form onSubmit={handleCreateTask} className="space-y-3 text-xs">
            <div>
              <label className="text-[#737373] block mb-1">Task Title</label>
              <input
                required
                type="text"
                placeholder="e.g. Complete pending poster design for V Beyond"
                value={taskForm.title}
                onChange={e => setTaskForm({ ...taskForm, title: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#737373] block mb-1">Assignee</label>
                <input
                  type="text"
                  value={taskForm.assignee}
                  onChange={e => setTaskForm({ ...taskForm, assignee: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[#737373] block mb-1">Priority</label>
                <select
                  value={taskForm.priority}
                  onChange={e => setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium"
              >
                Add Task
              </button>
            </div>
          </form>
        )}

        {/* New Expense Form */}
        {activeModal === 'new-expense' && (
          <form onSubmit={handleCreateExpense} className="space-y-3 text-xs">
            <div>
              <label className="text-[#737373] block mb-1">Associated Client / Account</label>
              <select
                value={expenseForm.clientId}
                onChange={e => setExpenseForm({ ...expenseForm, clientId: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
              >
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#737373] block mb-1">Category</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Website Backend & Hosting"
                  value={expenseForm.category}
                  onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[#737373] block mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  value={expenseForm.amount}
                  onChange={e => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[#737373] block mb-1">Date</label>
              <input
                type="date"
                required
                value={expenseForm.expenseDate}
                onChange={e => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[#737373] block mb-1">Notes / Item Details</label>
              <input
                type="text"
                placeholder="e.g. Domain purchase and server hosting"
                value={expenseForm.notes}
                onChange={e => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium"
              >
                Record Expense
              </button>
            </div>
          </form>
        )}

        {/* New Transaction Form (Income Tracker Record Entry) */}
        {activeModal === 'new-transaction' && (
          <form onSubmit={handleCreateTransaction} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#737373] block mb-1 font-medium">Company / Brand Name *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Kathai Media / Radiant Herb Luxe / New Company"
                  value={txnForm.clientOrVendor}
                  onChange={e => {
                    const val = e.target.value;
                    const matched = clients.find(c => c.name.toLowerCase() === val.trim().toLowerCase());
                    setTxnForm({ 
                      ...txnForm, 
                      clientOrVendor: val,
                      paidBy: matched?.accountManager || txnForm.paidBy
                    });
                  }}
                  list="client-names-list"
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs font-semibold focus:outline-none focus:border-[#171717]"
                />
                <datalist id="client-names-list">
                  {clients.map(c => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
                <span className="text-[10px] text-[#737373] mt-0.5 block">
                  Select existing client or type new to auto-provision in Clients & Projects.
                </span>
              </div>
              <div>
                <label className="text-[#737373] block mb-1 font-medium">Who Paid the Money (Paid By) *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Mohammed Nadeem A / Client Payer"
                  value={txnForm.paidBy}
                  onChange={e => setTxnForm({ ...txnForm, paidBy: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>
            </div>

            <div>
              <label className="text-[#737373] block mb-1 font-medium">Service Provided *</label>
              <input
                required
                type="text"
                placeholder="e.g. Video Editing, Poster Designing, Web Infrastructure"
                value={txnForm.serviceProvided}
                onChange={e => setTxnForm({ ...txnForm, serviceProvided: e.target.value, description: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none focus:border-[#171717]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[#737373] block mb-1 font-medium">Project Value (₹) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={txnForm.projectValue}
                  onChange={e => {
                    const pVal = Number(e.target.value);
                    const rec = Number(txnForm.amount) || 0;
                    const due = Math.max(0, pVal - rec);
                    setTxnForm({ 
                      ...txnForm, 
                      projectValue: pVal,
                      dueAmount: due,
                      paymentStatus: due === 0 ? 'Paid Fully' : 'Installment'
                    });
                  }}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>
              <div>
                <label className="text-[#737373] block mb-1 font-medium">Payment Received (₹) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={txnForm.amount}
                  onChange={e => {
                    const rec = Number(e.target.value);
                    const pVal = Number(txnForm.projectValue) || rec;
                    const due = Math.max(0, pVal - rec);
                    setTxnForm({ 
                      ...txnForm, 
                      amount: rec,
                      dueAmount: due,
                      paymentStatus: due === 0 ? 'Paid Fully' : 'Installment'
                    });
                  }}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs font-bold text-emerald-800 focus:outline-none focus:border-[#171717]"
                />
              </div>
              <div>
                <label className="text-[#737373] block mb-1 font-medium">Due Amount (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={txnForm.dueAmount}
                  onChange={e => setTxnForm({ ...txnForm, dueAmount: Number(e.target.value) })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 p-2 bg-[#FAFAFA] border border-[#E5E5E5] rounded">
              <div>
                <label className="text-[#737373] block mb-1 font-medium">Payment Method *</label>
                <select
                  value={txnForm.paymentMethod}
                  onChange={e => setTxnForm({ ...txnForm, paymentMethod: e.target.value as any })}
                  className="w-full bg-white border border-[#E5E5E5] rounded p-1.5 text-xs focus:outline-none focus:border-[#171717]"
                >
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer (IMPS/NEFT)</option>
                  <option value="Wire Transfer">Wire Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="text-[#737373] block mb-1 font-medium">Payment Status *</label>
                <select
                  value={txnForm.paymentStatus}
                  onChange={e => setTxnForm({ ...txnForm, paymentStatus: e.target.value })}
                  className="w-full bg-white border border-[#E5E5E5] rounded p-1.5 text-xs focus:outline-none focus:border-[#171717]"
                >
                  <option value="Paid Fully">Paid Fully</option>
                  <option value="Installment">Installment</option>
                  <option value="Advance Received">Advance Received</option>
                  <option value="Pending">Pending</option>
                  <option value="Verified">Verified</option>
                </select>
              </div>

              <div>
                <label className="text-[#737373] block mb-1 font-medium">Operational Status</label>
                <select
                  value={txnForm.status}
                  onChange={e => setTxnForm({ ...txnForm, status: e.target.value as any })}
                  className="w-full bg-white border border-[#E5E5E5] rounded p-1.5 text-xs focus:outline-none focus:border-[#171717]"
                >
                  <option value="Completed">Completed</option>
                  <option value="In progress">In progress</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#737373] block mb-1 font-medium">Payment Date *</label>
                <input
                  type="date"
                  required
                  value={txnForm.date}
                  onChange={e => setTxnForm({ ...txnForm, date: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>
              <div>
                <label className="text-[#737373] block mb-1 font-medium">Transaction Type</label>
                <select
                  value={txnForm.type}
                  onChange={e => setTxnForm({ ...txnForm, type: e.target.value as 'Income' | 'Expense' })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none focus:border-[#171717]"
                >
                  <option value="Income">Income (Revenue / Received)</option>
                  <option value="Expense">Expense (Project Cost)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[#737373] block mb-1 font-medium">Notes & Remarks</label>
              <textarea
                rows={2}
                placeholder="e.g. UPI Ref: 43109823423, 100% full settlement, Screenshot verified on device"
                value={txnForm.notes}
                onChange={e => setTxnForm({ ...txnForm, notes: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none focus:border-[#171717]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] hover:text-[#171717] rounded text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-semibold shadow-sm transition-colors"
              >
                Record Income Entry
              </button>
            </div>
          </form>
        )}

        {/* Add Client Form */}
        {activeModal === 'new-client' && (
          <form onSubmit={handleCreateClient} className="space-y-3 text-xs">
            <div>
              <label className="text-[#737373] block mb-1">Client Name</label>
              <input
                required
                type="text"
                placeholder="e.g. Horizon Media"
                value={clientForm.name}
                onChange={e => setClientForm({ ...clientForm, name: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[#737373] block mb-1">Industry</label>
              <input
                type="text"
                value={clientForm.industry}
                onChange={e => setClientForm({ ...clientForm, industry: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[#737373] block mb-1">Scope of Work (comma-separated)</label>
              <input
                type="text"
                value={clientForm.scopeOfWork}
                onChange={e => setClientForm({ ...clientForm, scopeOfWork: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#737373] block mb-1">Contract Value (₹)</label>
                <input
                  type="number"
                  value={clientForm.contractValue}
                  onChange={e => setClientForm({ ...clientForm, contractValue: Number(e.target.value) })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[#737373] block mb-1">Amount Received (₹)</label>
                <input
                  type="number"
                  value={clientForm.amountReceived}
                  onChange={e => setClientForm({ ...clientForm, amountReceived: Number(e.target.value) })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium"
              >
                Create Client
              </button>
            </div>
          </form>
        )}

        {/* Add Invoice Form */}
        {activeModal === 'new-invoice' && (
          <form onSubmit={handleCreateInvoice} className="space-y-3 text-xs">
            <div>
              <label className="text-[#737373] block mb-1">Client</label>
              <select 
                value={invoiceForm.clientId}
                onChange={e => setInvoiceForm({ ...invoiceForm, clientId: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
              >
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[#737373] block mb-1">Service Description</label>
              <input 
                type="text"
                required
                value={invoiceForm.description}
                onChange={e => setInvoiceForm({ ...invoiceForm, description: e.target.value })}
                className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#737373] block mb-1">Amount (₹)</label>
                <input 
                  type="number" 
                  required
                  value={invoiceForm.amount}
                  onChange={e => setInvoiceForm({ ...invoiceForm, amount: Number(e.target.value) })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs" 
                />
              </div>
              <div>
                <label className="text-[#737373] block mb-1">Due Date</label>
                <input 
                  type="date"
                  required
                  value={invoiceForm.dueDate}
                  onChange={e => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
                  className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs" 
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium"
              >
                Issue Invoice
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
