'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Sparkles, 
  X, 
  Send, 
  Bot,
  Shuffle,
  HelpCircle,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { formatCurrency } from '@/lib/utils';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  dataCard?: {
    title: string;
    items: { label: string; value: string }[];
  };
}

export const AICopilotDrawer: React.FC = () => {
  const { 
    isCopilotOpen, 
    setIsCopilotOpen,
    currentUser,
    clients,
    projects,
    deliverables,
    tasks,
    transactions,
    invoices,
    expenses,
    investments,
    meetings,
    coldCalls,
    users,
    recycleBin,
    totalClientContractValue,
    totalContractValueWithTGS,
    totalPaymentsReceived,
    totalOutstandingReceivables,
    totalActualExpenses,
    totalNetEarnings,
    totalCompanyRevenueGenerated,
    totalAvailableCashAfterExpenses,
    totalInvestedAmount,
    totalInvestmentReturns,
    totalInvestmentProfit
  } = useAgency();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-01',
      sender: 'assistant',
      text: `Good day ${currentUser?.name || 'Nadeem'}. I am your autonomous agency copilot. I am reading live ODDHAUSE commercial records, client workspaces, active projects, expenses, cold calls, meetings, and treasury. How can I assist you right now?`,
      timestamp: 'Just now'
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);

  // Dynamic question pool generator reading live state
  const questionPool = useMemo(() => {
    const pool: string[] = [
      'What is our current available cash after expenses?',
      'Who owes us outstanding payments right now?',
      'Summarize total revenue and verified receipts across all clients.',
      'List our actual project expenses and deducted vendor costs.',
      'What are our investment tracker details and Jio IPO profit?',
      'Which deliverables are currently pending delivery?',
      'What is the progress and status of our active projects?',
      'Which cold calls require follow-up or are overdue?',
      'What meetings are currently scheduled?',
      'What tasks are currently pending or marked high priority?',
      'Show our liquid net funds in the agency treasury.',
      'How much total revenue has ODDHAUSE generated to date?',
      'Which clients are marked as Active vs Completed?',
      'Show the breakdown of website hosting and backend expenses.',
      'What is the status of our latest payments and UPI transactions?',
      'Who are the members of the ODDHAUSE team and their roles?',
      'Are there any records currently in the Recycle Bin?',
      'What is our highest contract value client?'
    ];

    // Contextual questions for each existing client
    clients.forEach(c => {
      pool.push(`What is the operational and payment status of ${c.name}?`);
      if (c.outstandingBalance > 0) {
        pool.push(`How much does ${c.name} owe in outstanding balance?`);
      }
    });

    // Contextual questions for projects
    projects.forEach(p => {
      pool.push(`What is the deadline and completion progress of ${p.title}?`);
    });

    // Contextual cold call questions
    if (coldCalls.some(c => c.priority === 'High')) {
      pool.push('Which cold call prospects are marked as High Priority?');
    }
    if (coldCalls.some(c => c.followUpStatus === 'Overdue' || c.followUpStatus === 'Scheduled')) {
      pool.push('Which prospect follow-ups are overdue or scheduled next?');
    }

    // Contextual task questions
    if (tasks.some(t => t.priority === 'High' && t.status !== 'Completed')) {
      pool.push('What high-priority tasks are waiting to be done?');
    }

    return pool;
  }, [clients, projects, deliverables, tasks, coldCalls]);

  // Pick random questions from pool
  const getRandomQuestions = useCallback((count = 3): string[] => {
    const shuffled = [...questionPool].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }, [questionPool]);

  const [suggestedQueries, setSuggestedQueries] = useState<string[]>([]);

  // Initialize and rotate when drawer opens
  useEffect(() => {
    if (isCopilotOpen) {
      setSuggestedQueries(getRandomQuestions(3));
    }
  }, [isCopilotOpen, getRandomQuestions]);

  const handleShuffle = () => {
    setSuggestedQueries(getRandomQuestions(3));
  };

  const handleSend = (queryText?: string) => {
    const textToSend = queryText || input.trim();
    if (!textToSend) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!queryText) setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const lower = textToSend.toLowerCase();
      let replyText = '';
      let dataCard: ChatMessage['dataCard'] = undefined;

      // 1. SPECIFIC CLIENT MATCH
      const matchedClient = clients.find(c => 
        lower.includes(c.name.toLowerCase()) || 
        (c.slug && lower.includes(c.slug.toLowerCase())) ||
        (c.name.toLowerCase().includes('radiant') && (lower.includes('radiant') || lower.includes('rhl'))) ||
        (c.name.toLowerCase().includes('beyond') && (lower.includes('beyond') || lower.includes('vb'))) ||
        (c.name.toLowerCase().includes('kathai') && lower.includes('kathai')) ||
        (c.name.toLowerCase().includes('growth secret') && (lower.includes('growth secret') || lower.includes('tgs')))
      );

      if (matchedClient) {
        const clientProjects = projects.filter(p => p.clientId === matchedClient.id || p.clientName.toLowerCase() === matchedClient.name.toLowerCase());
        const clientDeliverables = deliverables.filter(d => d.clientId === matchedClient.id || d.clientName.toLowerCase() === matchedClient.name.toLowerCase());
        const clientExpenses = expenses.filter(e => e.clientId === matchedClient.id || e.clientName.toLowerCase() === matchedClient.name.toLowerCase());
        const totalClientExpenses = clientExpenses.reduce((sum, e) => sum + e.amount, 0);
        const pendingDelivs = clientDeliverables.filter(d => d.status !== 'Completed');

        replyText = `**${matchedClient.name} — Client Workspace Summary**:
• **Status**: ${matchedClient.status} | **Payment Status**: ${matchedClient.paymentStatus}
• **Commercial Terms**: Total Charged: **₹${matchedClient.contractValue.toLocaleString('en-IN')}** | Received: **₹${matchedClient.amountReceived.toLocaleString('en-IN')}** | Outstanding Balance: **₹${matchedClient.outstandingBalance.toLocaleString('en-IN')}**
• **Scope / Services**: ${matchedClient.scopeOfWork?.join(', ') || 'Digital Marketing & Content Production'}
• **Linked Projects**: ${clientProjects.map(p => `${p.title} (${p.progress}% completed)`).join('; ') || 'Active engagement'}
• **Expenses Deducted**: ₹${totalClientExpenses.toLocaleString('en-IN')}${clientExpenses.length > 0 ? ` (${clientExpenses.map(e => `${e.category}: ₹${e.amount.toLocaleString('en-IN')}`).join(', ')})` : ''}
• **Deliverables**: ${clientDeliverables.length} tracked (${clientDeliverables.length - pendingDelivs.length} completed, ${pendingDelivs.length} pending)${pendingDelivs.length > 0 ? `\n• **Pending Items**: ${pendingDelivs.map(d => d.title).join(', ')}` : ''}`;

        dataCard = {
          title: `${matchedClient.name} Overview`,
          items: [
            { label: 'Contract Value', value: `₹${matchedClient.contractValue.toLocaleString('en-IN')}` },
            { label: 'Amount Received', value: `₹${matchedClient.amountReceived.toLocaleString('en-IN')}` },
            { label: 'Outstanding Balance', value: `₹${matchedClient.outstandingBalance.toLocaleString('en-IN')}` },
            { label: 'Payment Status', value: matchedClient.paymentStatus || 'Pending' },
            { label: 'Active Expenses', value: `₹${totalClientExpenses.toLocaleString('en-IN')}` }
          ]
        };
      }
      // 2. RECEIVABLES & BALANCES (Who owes money?)
      else if (
        lower.includes('outstanding') || 
        lower.includes('receivable') || 
        lower.includes('owe') || 
        lower.includes('balance') || 
        lower.includes('pending payment') ||
        lower.includes('due amount')
      ) {
        const owingClients = clients.filter(c => (Number(c.outstandingBalance) || 0) > 0);
        if (owingClients.length > 0) {
          const breakdown = owingClients.map(c => 
            `• **${c.name}**: ₹${Number(c.outstandingBalance).toLocaleString('en-IN')} pending (Contract: ₹${c.contractValue.toLocaleString('en-IN')} | Received: ₹${c.amountReceived.toLocaleString('en-IN')} | Status: ${c.paymentStatus})`
          ).join('\n');

          replyText = `**Outstanding Receivables Report**:
Currently, total outstanding balance across all clients is **₹${totalOutstandingReceivables.toLocaleString('en-IN')}**.

${breakdown}

All other accounts (e.g. V Beyond Services, Kathai Media) have **₹0** outstanding balance (Paid Fully).`;

          dataCard = {
            title: 'Outstanding Receivables',
            items: [
              ...owingClients.map(c => ({
                label: c.name,
                value: `₹${Number(c.outstandingBalance).toLocaleString('en-IN')}`
              })),
              { label: 'Total Receivables', value: `₹${totalOutstandingReceivables.toLocaleString('en-IN')}` }
            ]
          };
        } else {
          replyText = `**Outstanding Receivables**: All clients have fully paid their contract balances. Total outstanding receivables is **₹0**.`;
        }
      }
      // 3. AVAILABLE CASH / REVENUE / TREASURY / LIQUIDITY
      else if (
        lower.includes('available cash') || 
        lower.includes('available money') || 
        lower.includes('liquid') || 
        lower.includes('treasury') || 
        lower.includes('how much money') ||
        lower.includes('total revenue') ||
        lower.includes('amount generated') ||
        lower.includes('funds') ||
        lower.includes('net earnings')
      ) {
        replyText = `**ODDHAUSE Live Treasury & Revenue Summary**:
• **Total Company Revenue Generated**: **₹${totalCompanyRevenueGenerated.toLocaleString('en-IN')}** (₹${totalPaymentsReceived.toLocaleString('en-IN')} client receipts + ₹${totalInvestmentProfit.toLocaleString('en-IN')} realized Jio IPO profit)
• **Payments Received from Clients**: **₹${totalPaymentsReceived.toLocaleString('en-IN')}** (100% realized via verified UPI)
• **Total Actual Expenses Deducted**: **₹${totalActualExpenses.toLocaleString('en-IN')}** (Hosting, domain, backend & logo outsourcing)
• **Liquid Available Cash (After Expenses)**: **₹${totalAvailableCashAfterExpenses.toLocaleString('en-IN')}** (₹${totalCompanyRevenueGenerated.toLocaleString('en-IN')} minus ₹${totalActualExpenses.toLocaleString('en-IN')})
• **Agency Net Operating Earnings**: **₹${totalNetEarnings.toLocaleString('en-IN')}** (₹${totalPaymentsReceived.toLocaleString('en-IN')} client received - ₹${totalActualExpenses.toLocaleString('en-IN')} expenses)
• **Outstanding Client Receivables**: **₹${totalOutstandingReceivables.toLocaleString('en-IN')}**`;

        dataCard = {
          title: 'ODDHAUSE Financial Snapshot',
          items: [
            { label: 'Company Revenue', value: `₹${totalCompanyRevenueGenerated.toLocaleString('en-IN')}` },
            { label: 'Payments Received', value: `₹${totalPaymentsReceived.toLocaleString('en-IN')}` },
            { label: 'Actual Expenses', value: `₹${totalActualExpenses.toLocaleString('en-IN')}` },
            { label: 'Available Cash', value: `₹${totalAvailableCashAfterExpenses.toLocaleString('en-IN')}` },
            { label: 'Pending Receivables', value: `₹${totalOutstandingReceivables.toLocaleString('en-IN')}` }
          ]
        };
      }
      // 4. EXPENSES TRACKER
      else if (
        lower.includes('expense') || 
        lower.includes('cost') || 
        lower.includes('spending') || 
        lower.includes('deducted') || 
        lower.includes('hosting') || 
        lower.includes('domain') || 
        lower.includes('backend support')
      ) {
        const expenseItems = expenses.map(e => 
          `• **${e.clientName || 'General Agency'}** (${e.category}): **₹${e.amount.toLocaleString('en-IN')}** — *${e.notes}* (${e.expenseDate})`
        ).join('\n');

        replyText = `**Verified Agency Expense Ledger**:
Total deducted expenses stand at **₹${totalActualExpenses.toLocaleString('en-IN')}**.

${expenseItems}

• **Net Operating Balance**: **₹${totalNetEarnings.toLocaleString('en-IN')}** (Client receipts ₹${totalPaymentsReceived.toLocaleString('en-IN')} minus ₹${totalActualExpenses.toLocaleString('en-IN')} expenses).`;

        dataCard = {
          title: 'Project Expenses Breakdown',
          items: [
            ...expenses.map(e => ({
              label: `${e.clientName || 'Agency'} (${e.category})`,
              value: `₹${e.amount.toLocaleString('en-IN')}`
            })),
            { label: 'Total Deducted Expenses', value: `₹${totalActualExpenses.toLocaleString('en-IN')}` }
          ]
        };
      }
      // 5. INVESTMENTS / IPO / JIO
      else if (
        lower.includes('invest') || 
        lower.includes('ipo') || 
        lower.includes('jio') || 
        lower.includes('stock') || 
        lower.includes('return')
      ) {
        replyText = `**Investment Portfolio (Segregated Treasury)**:
• **Instrument**: Jio Platforms IPO
• **Investment Date**: 28 October 2026
• **Paid By**: Mohammed Nadeem A
• **Principal Invested**: **₹${totalInvestedAmount.toLocaleString('en-IN')}**
• **Realized Returns**: **₹${totalInvestmentReturns.toLocaleString('en-IN')}**
• **Net Realized Profit**: **+₹${totalInvestmentProfit.toLocaleString('en-IN')}** (+19.44% ROI)
• **Loss Recorded**: **₹0**

*Note: In accordance with ODDHAUSE accounting standards, investment capital is segregated from client revenue, and realized profit is pooled directly into available company funds.*`;

        dataCard = {
          title: 'Jio Platforms IPO Returns',
          items: [
            { label: 'Invested Capital', value: `₹${totalInvestedAmount.toLocaleString('en-IN')}` },
            { label: 'Total Returns', value: `₹${totalInvestmentReturns.toLocaleString('en-IN')}` },
            { label: 'Net Profit', value: `+₹${totalInvestmentProfit.toLocaleString('en-IN')} (+19.4%)` },
            { label: 'Investor', value: 'Mohammed Nadeem A' }
          ]
        };
      }
      // 6. DELIVERABLES (Pending or All)
      else if (lower.includes('deliverable') || lower.includes('pending work')) {
        const pending = deliverables.filter(d => d.status !== 'Completed');
        const completed = deliverables.filter(d => d.status === 'Completed');

        const pendingList = pending.map((d, idx) => 
          `${idx + 1}. **${d.title}** (${d.clientName}) — Due: ${d.dueDate} | Status: *${d.status}* | Assignee: ${d.assignee}`
        ).join('\n');

        replyText = `**Deliverables Pipeline & Status**:
• **Pending Deliverables**: ${pending.length}
• **Completed Deliverables**: ${completed.length}

${pendingList.length > 0 ? `**Currently In Progress / Pending**:\n${pendingList}` : 'All deliverables are currently completed!'}

Deliverables for Radiant Herb Luxe are tracked independently until the **30 November 2026** milestone.`;

        dataCard = {
          title: 'Deliverables Status',
          items: [
            { label: 'Total Tracked', value: `${deliverables.length}` },
            { label: 'Pending', value: `${pending.length}` },
            { label: 'Completed', value: `${completed.length}` },
            { label: 'Completion Rate', value: `${deliverables.length > 0 ? Math.round((completed.length / deliverables.length) * 100) : 0}%` }
          ]
        };
      }
      // 7. PROJECTS STATUS & DEADLINES
      else if (lower.includes('project') || lower.includes('deadline') || lower.includes('progress')) {
        const projectSummary = projects.map(p => 
          `• **${p.title}** (${p.clientName}): **${p.progress}% completed** | Status: *${p.status}* | Deadline: ${p.deadline} | Contract: ₹${p.contractValue.toLocaleString('en-IN')} (Received: ₹${p.amountReceived.toLocaleString('en-IN')})`
        ).join('\n');

        replyText = `**Active Projects Overview**:
Currently tracking ${projects.length} project workspaces:

${projectSummary}`;

        dataCard = {
          title: 'Active Projects',
          items: projects.map(p => ({
            label: p.title,
            value: `${p.progress}% (${p.status})`
          }))
        };
      }
      // 8. COLD CALLS / PROSPECTS / LEADS
      else if (
        lower.includes('cold call') || 
        lower.includes('prospect') || 
        lower.includes('lead') || 
        lower.includes('follow-up') || 
        lower.includes('outreach')
      ) {
        const totalLeads = coldCalls.length;
        const doneCount = coldCalls.filter(c => c.callStatus === 'Done' || c.callStatus === 'Completed').length;
        const followUpReq = coldCalls.filter(c => c.callStatus === 'Follow-Up Required' || c.followUpStatus === 'Scheduled' || c.followUpStatus === 'Overdue');
        const highPriority = coldCalls.filter(c => c.priority === 'High');

        replyText = `**Cold Call Prospect Management**:
• **Total Tracked Prospects**: **${totalLeads}**
• **Calls Completed / Done**: **${doneCount}**
• **Follow-Ups Required / Scheduled**: **${followUpReq.length}**
• **High Priority Leads**: **${highPriority.length}**

${followUpReq.length > 0 ? `**Key Prospects Requiring Action**:\n${followUpReq.slice(0, 4).map(c => 
  `• **${c.companyName}** (${c.contactPerson}) — Status: *${c.callStatus}* | Priority: ${c.priority} | Follow-up: ${c.followUpDate || 'TBD'}`
).join('\n')}` : 'No overdue follow-ups at this time.'}`;

        dataCard = {
          title: 'Cold Call Pipeline',
          items: [
            { label: 'Total Prospects', value: `${totalLeads}` },
            { label: 'Calls Completed', value: `${doneCount}` },
            { label: 'Follow-Ups Needed', value: `${followUpReq.length}` },
            { label: 'High Priority', value: `${highPriority.length}` }
          ]
        };
      }
      // 9. MEETINGS
      else if (lower.includes('meeting') || lower.includes('calendar') || lower.includes('schedule')) {
        const upcoming = meetings.filter(m => m.status === 'Scheduled' || m.status === 'In Progress');
        if (upcoming.length > 0) {
          const list = upcoming.map(m => 
            `• **${m.title}**: ${m.meetingDate} at ${m.scheduledStartTime}-${m.scheduledEndTime} (${m.clientName || 'Internal'}) | Participants: ${m.participants?.join(', ') || 'Nadeem'}`
          ).join('\n');
          replyText = `**Upcoming Scheduled Meetings**:\n${list}`;
        } else {
          replyText = `**Meetings Status**: No meetings are currently scheduled. All past syncs have concluded.`;
        }
      }
      // 10. TASKS & TO-DO
      else if (lower.includes('task') || lower.includes('to-do') || lower.includes('assigned')) {
        const activeTasks = tasks.filter(t => t.status !== 'Completed');
        const highPriorityTasks = activeTasks.filter(t => t.priority === 'High');

        replyText = `**Team Task Board**:
• **Active Pending Tasks**: **${activeTasks.length}**
• **High Priority Tasks**: **${highPriorityTasks.length}**

${activeTasks.slice(0, 5).map(t => 
  `• **${t.title}** — Assignee: ${t.assignee} | Priority: ${t.priority} | Status: *${t.status}* | Due: ${t.dueDate}`
).join('\n')}`;

        dataCard = {
          title: 'Tasks Summary',
          items: [
            { label: 'Active Tasks', value: `${activeTasks.length}` },
            { label: 'High Priority', value: `${highPriorityTasks.length}` }
          ]
        };
      }
      // 11. INVOICES
      else if (lower.includes('invoice') || lower.includes('billing')) {
        const invoiceSummary = invoices.map(i => 
          `• **INV-${i.id.slice(0, 6)}** (${i.clientName}): ₹${i.totalAmount.toLocaleString('en-IN')} — Status: *${i.status}* (Due: ${i.dueDate})`
        ).join('\n');
        replyText = `**Invoices Ledger** (${invoices.length} invoices):\n${invoiceSummary || 'No standalone invoices recorded.'}`;
      }
      // 12. TEAM / USERS
      else if (lower.includes('team') || lower.includes('user') || lower.includes('member') || lower.includes('who is')) {
        const userSummary = users.map(u => 
          `• **${u.name}**: ${u.role} (${u.email}) — Status: ${u.status}`
        ).join('\n');
        replyText = `**ODDHAUSE Team & Access Control**:\n${userSummary}`;
      }
      // 13. RECYCLE BIN
      else if (lower.includes('recycle') || lower.includes('bin') || lower.includes('deleted')) {
        if (recycleBin.length > 0) {
          replyText = `**Recycle Bin**: Currently holds **${recycleBin.length}** items preserved with 30-day retention:\n` +
            recycleBin.map(r => `• **${r.recordName}** (${r.recordType}) — Deleted on ${r.deletedAt}`).join('\n');
        } else {
          replyText = `**Recycle Bin**: The Recycle Bin is completely empty. No records are currently staged for permanent deletion.`;
        }
      }
      // 14. GENERAL / MULTI-ENTITY SEARCH FALLBACK
      else {
        // Search if any entity matches a keyword
        const matchedProjects = projects.filter(p => lower.includes(p.title.toLowerCase()));
        const matchedDeliverables = deliverables.filter(d => lower.includes(d.title.toLowerCase()));
        const matchedTasks = tasks.filter(t => lower.includes(t.title.toLowerCase()));
        const matchedLeads = coldCalls.filter(c => lower.includes(c.companyName.toLowerCase()) || lower.includes(c.contactPerson.toLowerCase()));

        if (matchedProjects.length > 0 || matchedDeliverables.length > 0 || matchedTasks.length > 0 || matchedLeads.length > 0) {
          replyText = `**Live Knowledge Base Matches for "${textToSend}"**:
` + (matchedProjects.length ? `• **Projects**: ${matchedProjects.map(p => `${p.title} (${p.progress}%)`).join(', ')}\n` : '') +
            (matchedDeliverables.length ? `• **Deliverables**: ${matchedDeliverables.map(d => `${d.title} (${d.status})`).join(', ')}\n` : '') +
            (matchedTasks.length ? `• **Tasks**: ${matchedTasks.map(t => `${t.title} [${t.status}]`).join(', ')}\n` : '') +
            (matchedLeads.length ? `• **Cold Calls**: ${matchedLeads.map(l => `${l.companyName} (${l.callStatus})`).join(', ')}\n` : '');
        } else {
          replyText = `**ODDHAUSE Executive Briefing**:
• **Company Revenue Generated**: **₹${totalCompanyRevenueGenerated.toLocaleString('en-IN')}**
• **Payments Received**: **₹${totalPaymentsReceived.toLocaleString('en-IN')}** (UPI Verified)
• **Liquid Cash Available**: **₹${totalAvailableCashAfterExpenses.toLocaleString('en-IN')}**
• **Deducted Project Expenses**: **₹${totalActualExpenses.toLocaleString('en-IN')}**
• **Outstanding Receivables**: **₹${totalOutstandingReceivables.toLocaleString('en-IN')}** (Radiant Herb Luxe balance)
• **Active Client Workspaces**: ${clients.filter(c => c.status === 'Active').length} active (${clients.map(c => c.name).join(', ')})
• **Active Projects**: ${projects.length} in progress
• **Deliverables**: ${deliverables.filter(d => d.status !== 'Completed').length} pending delivery
• **Realized Investment Profit**: **₹${totalInvestmentProfit.toLocaleString('en-IN')}** (Jio Platforms IPO)`;
        }

        dataCard = {
          title: 'ODDHAUSE Executive Summary',
          items: [
            { label: 'Company Revenue', value: `₹${totalCompanyRevenueGenerated.toLocaleString('en-IN')}` },
            { label: 'Available Cash', value: `₹${totalAvailableCashAfterExpenses.toLocaleString('en-IN')}` },
            { label: 'Pending Receivables', value: `₹${totalOutstandingReceivables.toLocaleString('en-IN')}` },
            { label: 'Realized Net Profit', value: `₹${totalNetEarnings.toLocaleString('en-IN')}` }
          ]
        };
      }

      const botMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'assistant',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        dataCard
      };

      setMessages(prev => [...prev, botMsg]);
      setIsTyping(false);
    }, 450);
  };

  const handleAskRandom = () => {
    const randomQuery = questionPool[Math.floor(Math.random() * questionPool.length)];
    if (randomQuery) {
      handleSend(randomQuery);
    }
  };

  if (!isCopilotOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-[440px] max-w-full bg-white border-l border-[#E5E5E5] shadow-2xl z-50 flex flex-col">
      {/* Header */}
      <div className="h-14 px-4 border-b border-[#E5E5E5] flex items-center justify-between bg-white">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-[#171717] flex items-center justify-center text-white">
            <Bot size={13} />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#171717]">ODDHAUSE AI Copilot</div>
            <div className="text-[10px] text-[#737373]">Live Dynamic Agency Knowledge Base</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleAskRandom}
            title="Ask a random question"
            className="flex items-center gap-1 text-[11px] font-medium text-[#171717] bg-[#F4F4F5] hover:bg-[#E5E5E5] px-2 py-1 rounded transition-colors"
          >
            <Shuffle size={11} />
            <span>Random Question</span>
          </button>
          <button 
            onClick={() => setIsCopilotOpen(false)}
            className="p-1 rounded text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5]"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Suggested Quick Prompts with Random Shuffle */}
      <div className="p-2.5 border-b border-[#E5E5E5] bg-[#F4F4F5]/70">
        <div className="flex items-center justify-between mb-1.5 px-0.5">
          <span className="text-[10px] font-semibold text-[#737373] uppercase tracking-wider flex items-center gap-1">
            <Sparkles size={11} className="text-[#171717]" /> Suggested Questions
          </span>
          <button
            onClick={handleShuffle}
            title="Shuffle suggested questions"
            className="flex items-center gap-1 text-[10px] text-[#737373] hover:text-[#171717] px-1.5 py-0.5 rounded hover:bg-[#E5E5E5] transition-colors"
          >
            <Shuffle size={10} />
            <span>Shuffle</span>
          </button>
        </div>
        <div className="overflow-x-auto whitespace-nowrap space-x-1.5 flex text-[11px] pb-0.5 scrollbar-thin">
          {suggestedQueries.map((query, i) => (
            <button
              key={i}
              onClick={() => handleSend(query)}
              className="px-2.5 py-1 bg-white border border-[#E5E5E5] rounded text-[#404040] hover:text-[#171717] hover:border-[#171717] transition-colors flex-shrink-0 text-left max-w-[280px] truncate"
              title={query}
            >
              {query}
            </button>
          ))}
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {messages.map(msg => (
          <div 
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div className="text-[10px] text-[#A3A3A3] mb-1 px-1">
              {msg.sender === 'user' ? (currentUser?.name || 'Nadeem') : 'ODDHAUSE AI'} • {msg.timestamp}
            </div>
            <div 
              className={`p-3 rounded text-xs leading-relaxed max-w-[92%] ${
                msg.sender === 'user'
                  ? 'bg-[#171717] text-white'
                  : 'bg-[#F4F4F5] text-[#171717] border border-[#E5E5E5]'
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.text}</div>
              {msg.dataCard && (
                <div className="mt-2.5 pt-2 border-t border-[#E5E5E5] bg-white p-2.5 rounded text-xs shadow-sm">
                  <div className="font-semibold text-[#171717] mb-1.5 text-[11px] uppercase tracking-wide">
                    {msg.dataCard.title}
                  </div>
                  <div className="space-y-1">
                    {msg.dataCard.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-[11px]">
                        <span className="text-[#737373]">{item.label}:</span>
                        <span className="font-semibold text-[#171717]">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex items-center gap-1.5 text-xs text-[#737373] italic py-1 px-2">
            <Sparkles size={12} className="animate-spin text-[#171717]" />
            Reading live ODDHAUSE records across modules...
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-[#E5E5E5] bg-white">
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Copilot any question about clients, revenue, tasks..."
            className="flex-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded px-3 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="p-2 bg-[#171717] disabled:bg-[#A3A3A3] text-white rounded transition-colors"
          >
            <Send size={14} />
          </button>
        </form>
        <div className="text-[10px] text-[#A3A3A3] mt-1.5 text-center">
          Live reading active across Clients, Projects, Tasks, Leads, Treasury & Meetings
        </div>
      </div>
    </div>
  );
};
