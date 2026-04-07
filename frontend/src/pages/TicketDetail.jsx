import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Brain, ThumbsUp, ThumbsDown, Send, Clock,
  User, Tag, Shield, MessageSquare, AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getTicket, updateTicketStatus, submitFeedback, addNote, getEmployees } from '../api';

function getStatusBadge(s) {
  return { 'New': 'badge-new', 'Assigned': 'badge-assigned', 'In Progress': 'badge-in-progress', 'Pending Info': 'badge-pending-info', 'Resolved': 'badge-resolved', 'Closed': 'badge-closed' }[s] || 'badge-new';
}
function getSeverityBadge(s) {
  return { 'Critical': 'badge-critical', 'High': 'badge-high', 'Medium': 'badge-medium', 'Low': 'badge-low' }[s] || 'badge-medium';
}
function getSentimentBadge(s) {
  return { 'Frustrated': 'badge-frustrated', 'Neutral': 'badge-neutral', 'Polite': 'badge-polite' }[s] || 'badge-neutral';
}

export default function TicketDetail() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noteText, setNoteText] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('Admin');
  const [newStatus, setNewStatus] = useState('');
  const [newAssignee, setNewAssignee] = useState('');

  const fetchTicket = useCallback(async () => {
    try {
      const [tRes, eRes] = await Promise.all([getTicket(id), getEmployees()]);
      setTicket(tRes.data);
      setEmployees(eRes.data);
      setNewStatus(tRes.data.status);
      setNewAssignee(tRes.data.assigned_to || '');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

  const handleStatusUpdate = async () => {
    try {
      await updateTicketStatus(id, {
        status: newStatus,
        assigned_to: newAssignee ? parseInt(newAssignee) : null,
      });
      toast.success('Ticket updated');
      fetchTicket();
    } catch (e) {
      toast.error('Update failed');
    }
  };

  const handleFeedback = async (helpful) => {
    try {
      await submitFeedback(id, helpful);
      toast.success(helpful ? 'Thanks for the feedback!' : 'Routing to a human agent...');
      fetchTicket();
    } catch (e) {
      toast.error('Feedback failed');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      await addNote(id, { content: noteText, author: noteAuthor, is_internal: true });
      setNoteText('');
      toast.success('Note added');
      fetchTicket();
    } catch (e) {
      toast.error('Failed to add note');
    }
  };

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!ticket) return <div className="page-body"><p>Ticket not found</p></div>;

  return (
    <>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/tickets" className="btn btn-ghost btn-sm"><ArrowLeft size={16} /></Link>
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--gold-400)' }}>#{ticket.id}</span>
              {ticket.title}
              {ticket.is_escalated && (
                <span className="badge badge-critical" style={{ fontSize: '10px' }}>
                  <AlertTriangle size={10} /> ESCALATED
                </span>
              )}
            </h2>
            <p>Submitted by {ticket.submitted_by} on {new Date(ticket.created_at).toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="page-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px' }}>
          {/* Left Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Description */}
            <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <div className="card-header"><h3>Description</h3></div>
              <div className="card-body">
                <p style={{ color: 'var(--white-70)', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{ticket.description}</p>
              </div>
            </motion.div>

            {/* AI Analysis */}
            <motion.div className="ai-analysis" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <div className="ai-analysis-header">
                <Brain size={18} style={{ color: 'var(--gold-400)' }} />
                <h4>AI Analysis</h4>
                <span className="badge" style={{ marginLeft: 'auto', background: 'rgba(212,160,23,0.15)', color: 'var(--gold-400)' }}>
                  {ticket.confidence_score}% confidence
                </span>
              </div>
              <div className="ai-analysis-body">
                <p style={{ color: 'var(--white-70)', marginBottom: '16px', lineHeight: 1.7 }}>{ticket.ai_summary}</p>
                <div className="ai-field-grid">
                  <div className="ai-field">
                    <label><Tag size={10} /> Category</label>
                    <span className="badge badge-dept">{ticket.category}</span>
                  </div>
                  <div className="ai-field">
                    <label><Shield size={10} /> Severity</label>
                    <span className={`badge ${getSeverityBadge(ticket.severity)}`}>{ticket.severity}</span>
                  </div>
                  <div className="ai-field">
                    <label>Sentiment</label>
                    <span className={`badge ${getSentimentBadge(ticket.sentiment)}`}>{ticket.sentiment}</span>
                  </div>
                  <div className="ai-field">
                    <label>Resolution Path</label>
                    <span className="value">{ticket.resolution_path}</span>
                  </div>
                  <div className="ai-field">
                    <label>Department</label>
                    <span className="value">{ticket.suggested_department || ticket.department}</span>
                  </div>
                  <div className="ai-field">
                    <label><Clock size={10} /> Est. Resolution</label>
                    <span className="value">{ticket.estimated_resolution_time}</span>
                  </div>
                </div>
                <div style={{ marginTop: '12px' }}>
                  <label style={{ fontSize: '11px', color: 'var(--white-40)', marginBottom: '4px', display: 'block' }}>AI Confidence</label>
                  <div className="confidence-bar" style={{ height: '8px' }}>
                    <div className="confidence-fill" style={{ width: `${ticket.confidence_score}%` }} />
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Auto Response */}
            {ticket.auto_response && (
              <motion.div className="auto-response" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <h5>🤖 Auto-Resolution Response</h5>
                <p>{ticket.auto_response}</p>
                {ticket.auto_resolve_helpful === null && (
                  <div className="feedback-buttons">
                    <span style={{ fontSize: '13px', color: 'var(--white-50)', marginRight: '8px' }}>Was this helpful?</span>
                    <button className="btn btn-success btn-sm" onClick={() => handleFeedback(true)}>
                      <ThumbsUp size={14} /> Yes
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleFeedback(false)}>
                      <ThumbsDown size={14} /> No
                    </button>
                  </div>
                )}
                {ticket.auto_resolve_helpful !== null && (
                  <div style={{ marginTop: '12px', fontSize: '13px', color: ticket.auto_resolve_helpful ? 'var(--success)' : 'var(--danger)' }}>
                    {ticket.auto_resolve_helpful ? '✅ Marked as helpful' : '❌ Marked as not helpful — re-routed to human'}
                  </div>
                )}
              </motion.div>
            )}

            {/* Notes */}
            <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <div className="card-header">
                <h3><MessageSquare size={16} /> Internal Notes</h3>
              </div>
              <div className="card-body">
                {ticket.notes && ticket.notes.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                    {ticket.notes.map(n => (
                      <div key={n.id} style={{ padding: '12px', background: 'var(--black-600)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gold-400)' }}>{n.author}</span>
                          <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--white-30)' }}>{new Date(n.created_at).toLocaleString()}</span>
                        </div>
                        <p style={{ fontSize: '13px', color: 'var(--white-70)', lineHeight: 1.6 }}>{n.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: '13px', color: 'var(--white-40)', marginBottom: '16px' }}>No notes yet</p>
                )}
                <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '8px' }}>
                  <input
                    className="form-input"
                    placeholder="Add a note..."
                    value={noteText}
                    onChange={e => setNoteText(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button type="submit" className="btn btn-primary btn-sm"><Send size={14} /></button>
                </form>
              </div>
            </motion.div>
          </div>

          {/* Right Column - Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Status & Assignment */}
            <motion.div className="card" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
              <div className="card-header"><h3>Status & Assignment</h3></div>
              <div className="card-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                    <option value="New">New</option>
                    <option value="Assigned">Assigned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Pending Info">Pending Info</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assign To</label>
                  <select className="form-select" value={newAssignee} onChange={e => setNewAssignee(e.target.value)}>
                    <option value="">Unassigned</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.department}) - {emp.current_ticket_load} tickets
                      </option>
                    ))}
                  </select>
                </div>
                <button className="btn btn-primary" onClick={handleStatusUpdate} style={{ width: '100%' }}>
                  Update Ticket
                </button>
              </div>
            </motion.div>

            {/* Details */}
            <motion.div className="card" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
              <div className="card-header"><h3>Details</h3></div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', color: 'var(--white-50)' }}>Status</span>
                  <span className={`badge ${getStatusBadge(ticket.status)}`}>{ticket.status}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', color: 'var(--white-50)' }}>Severity</span>
                  <span className={`badge ${getSeverityBadge(ticket.severity)}`}>{ticket.severity}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', color: 'var(--white-50)' }}>Department</span>
                  <span style={{ fontSize: '13px', color: 'var(--white-80)' }}>{ticket.department || '—'}</span>
                </div>
                {ticket.assignee && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', color: 'var(--white-50)' }}>Assignee</span>
                    <span style={{ fontSize: '13px', color: 'var(--gold-400)', fontWeight: 500 }}>{ticket.assignee.name}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', color: 'var(--white-50)' }}>Created</span>
                  <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--white-60)' }}>
                    {new Date(ticket.created_at).toLocaleString()}
                  </span>
                </div>
                {ticket.resolved_at && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', color: 'var(--white-50)' }}>Resolved</span>
                    <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--success)' }}>
                      {new Date(ticket.resolved_at).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Timeline */}
            <motion.div className="card" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
              <div className="card-header"><h3>Timeline</h3></div>
              <div className="card-body">
                <div className="timeline">
                  {ticket.timeline && ticket.timeline.map(t => (
                    <div key={t.id} className="timeline-item">
                      <div className="action">{t.action}</div>
                      {t.details && <div className="details">{t.details}</div>}
                      <div className="time">{new Date(t.created_at).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}
