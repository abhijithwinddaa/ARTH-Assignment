import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Filter, Ticket as TicketIcon, Eye } from 'lucide-react';
import { getTickets } from '../api';

function getStatusBadge(status) {
  const map = { 'New': 'badge-new', 'Assigned': 'badge-assigned', 'In Progress': 'badge-in-progress', 'Pending Info': 'badge-pending-info', 'Resolved': 'badge-resolved', 'Closed': 'badge-closed' };
  return map[status] || 'badge-new';
}

function getSeverityBadge(severity) {
  const map = { 'Critical': 'badge-critical', 'High': 'badge-high', 'Medium': 'badge-medium', 'Low': 'badge-low' };
  return map[severity] || 'badge-medium';
}

function getSentimentBadge(s) {
  const map = { 'Frustrated': 'badge-frustrated', 'Neutral': 'badge-neutral', 'Polite': 'badge-polite' };
  return map[s] || 'badge-neutral';
}

export default function TicketList() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  const fetchTickets = useCallback(async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (severityFilter) params.severity = severityFilter;
      if (deptFilter) params.department = deptFilter;
      const res = await getTickets(params);
      setTickets(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, severityFilter, deptFilter]);

  useEffect(() => {
    setLoading(true);
    const debounce = setTimeout(fetchTickets, 300);
    return () => clearTimeout(debounce);
  }, [fetchTickets]);

  // Auto-refresh every 10s
  useEffect(() => {
    const interval = setInterval(fetchTickets, 10000);
    return () => clearInterval(interval);
  }, [fetchTickets]);

  return (
    <>
      <div className="page-header">
        <h2>All Tickets</h2>
        <p>Browse, filter, and manage all support tickets</p>
      </div>
      <div className="page-body">
        <div className="filters-bar">
          <div className="search-input">
            <Search />
            <input
              placeholder="Search tickets..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="New">New</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Pending Info">Pending Info</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
          <select className="filter-select" value={severityFilter} onChange={e => setSeverityFilter(e.target.value)}>
            <option value="">All Severity</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select className="filter-select" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
            <option value="">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="DevOps">DevOps</option>
            <option value="Finance">Finance</option>
            <option value="HR">HR</option>
            <option value="IT">IT</option>
            <option value="Product">Product</option>
            <option value="Marketing">Marketing</option>
            <option value="Legal">Legal</option>
          </select>
          <Link to="/tickets/new" className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }}>
            + New Ticket
          </Link>
        </div>

        <motion.div
          className="card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {loading ? (
            <div className="loading-spinner"><div className="spinner" /></div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Submitted By</th>
                    <th>Status</th>
                    <th>Severity</th>
                    <th>Category</th>
                    <th>Sentiment</th>
                    <th>Department</th>
                    <th>Confidence</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map(t => (
                    <tr key={t.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--gold-400)', fontWeight: 600 }}>#{t.id}</td>
                      <td style={{ fontWeight: 500, maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</td>
                      <td style={{ color: 'var(--white-60)' }}>{t.submitted_by}</td>
                      <td><span className={`badge ${getStatusBadge(t.status)}`}>{t.status}</span></td>
                      <td><span className={`badge ${getSeverityBadge(t.severity)}`}>{t.severity}</span></td>
                      <td><span className="badge badge-dept">{t.category}</span></td>
                      <td><span className={`badge ${getSentimentBadge(t.sentiment)}`}>{t.sentiment}</span></td>
                      <td style={{ color: 'var(--white-60)' }}>{t.department || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--white-60)' }}>{t.confidence_score}%</span>
                          <div className="confidence-bar" style={{ width: '50px' }}>
                            <div className="confidence-fill" style={{ width: `${t.confidence_score}%` }} />
                          </div>
                        </div>
                      </td>
                      <td>
                        <Link to={`/tickets/${t.id}`} className="btn btn-ghost btn-sm">
                          <Eye size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {tickets.length === 0 && (
                    <tr>
                      <td colSpan={10}>
                        <div className="empty-state">
                          <TicketIcon />
                          <h3>No tickets found</h3>
                          <p>Try adjusting your filters or create a new ticket</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </div>
    </>
  );
}
