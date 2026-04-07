import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Ticket, CheckCircle, Zap, AlertTriangle, Clock, ArrowRight, TrendingUp
} from 'lucide-react';
import { getAnalyticsOverview, getTickets } from '../api';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.4, 0, 0.2, 1] } },
};

function StatCard({ icon: Icon, label, value, color = 'gold', delay = 0 }) {
  return (
    <motion.div className="stat-card" variants={itemVariants}>
      <div className={`stat-icon ${color}`}>
        <Icon size={22} />
      </div>
      <div className="stat-info">
        <h4>{label}</h4>
        <div className="stat-value">{value}</div>
      </div>
    </motion.div>
  );
}

function getStatusBadge(status) {
  const map = {
    'New': 'badge-new',
    'Assigned': 'badge-assigned',
    'In Progress': 'badge-in-progress',
    'Pending Info': 'badge-pending-info',
    'Resolved': 'badge-resolved',
    'Closed': 'badge-closed',
  };
  return map[status] || 'badge-new';
}

function getSeverityBadge(severity) {
  const map = {
    'Critical': 'badge-critical',
    'High': 'badge-high',
    'Medium': 'badge-medium',
    'Low': 'badge-low',
  };
  return map[severity] || 'badge-medium';
}

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [ov, tk] = await Promise.all([
        getAnalyticsOverview(),
        getTickets({ limit: 5, sort_by: 'created_at', order: 'desc' }),
      ]);
      setOverview(ov.data);
      setRecentTickets(tk.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000); // Real-time refresh
    return () => clearInterval(interval);
  }, [fetchData]);

  const stats = useMemo(() => {
    if (!overview) return [];
    return [
      { icon: Ticket, label: 'Total Tickets', value: overview.total_tickets, color: 'gold' },
      { icon: Clock, label: 'Open', value: overview.open_tickets, color: 'info' },
      { icon: CheckCircle, label: 'Resolved', value: overview.resolved_tickets, color: 'success' },
      { icon: Zap, label: 'Auto-Resolved', value: overview.auto_resolved_tickets, color: 'purple' },
      { icon: AlertTriangle, label: 'Escalated', value: overview.escalated_tickets, color: 'danger' },
      { icon: TrendingUp, label: 'AI Success Rate', value: `${overview.auto_resolution_success_rate}%`, color: 'gold' },
    ];
  }, [overview]);

  if (loading) {
    return <div className="loading-spinner"><div className="spinner" /></div>;
  }

  return (
    <>
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Welcome back. Here's an overview of your ticketing system.</p>
      </div>
      <div className="page-body">
        <motion.div
          className="stats-grid"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {stats.map((s, i) => (
            <StatCard key={i} {...s} />
          ))}
        </motion.div>

        <motion.div
          className="card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          <div className="card-header">
            <h3>Recent Tickets</h3>
            <Link to="/tickets" className="btn btn-ghost btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Severity</th>
                  <th>Category</th>
                  <th>Department</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {recentTickets.map(ticket => (
                  <tr key={ticket.id} style={{ cursor: 'pointer' }} onClick={() => window.location.href = `/tickets/${ticket.id}`}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--gold-400)' }}>#{ticket.id}</td>
                    <td style={{ fontWeight: 500, maxWidth: '260px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ticket.title}</td>
                    <td><span className={`badge ${getStatusBadge(ticket.status)}`}>{ticket.status}</span></td>
                    <td><span className={`badge ${getSeverityBadge(ticket.severity)}`}>{ticket.severity}</span></td>
                    <td><span className="badge badge-dept">{ticket.category}</span></td>
                    <td style={{ color: 'var(--white-60)' }}>{ticket.department || '—'}</td>
                    <td style={{ fontSize: '12px', color: 'var(--white-40)', fontFamily: 'var(--font-mono)' }}>
                      {new Date(ticket.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {recentTickets.length === 0 && (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty-state">
                        <Ticket />
                        <h3>No tickets yet</h3>
                        <p>Submit your first ticket to get started</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </>
  );
}
