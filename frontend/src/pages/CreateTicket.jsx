import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, Sparkles, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { createTicket } from '../api';

export default function CreateTicket() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    submitted_by: '',
    submitted_email: '',
  });

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.submitted_by) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const res = await createTicket(form);
      const ticket = res.data;
      toast.success(
        ticket.resolution_path === 'Auto-resolve'
          ? '✨ Ticket auto-resolved by AI!'
          : `Ticket #${ticket.id} created and assigned`,
        { duration: 4000 }
      );
      navigate(`/tickets/${ticket.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create ticket');
    } finally {
      setLoading(false);
    }
  }, [form, navigate]);

  return (
    <>
      <div className="page-header">
        <h2>Submit a Ticket</h2>
        <p>Describe your issue and our AI will analyze, categorize, and route it automatically.</p>
      </div>
      <div className="page-body">
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          style={{ maxWidth: '720px' }}
        >
          <div className="card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={16} style={{ color: 'var(--gold-400)' }} />
              New Support Ticket
            </h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Your Name *</label>
                  <input
                    className="form-input"
                    name="submitted_by"
                    value={form.submitted_by}
                    onChange={handleChange}
                    placeholder="John Doe"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    className="form-input"
                    name="submitted_email"
                    type="email"
                    value={form.submitted_email}
                    onChange={handleChange}
                    placeholder="john@company.com"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Subject *</label>
                <input
                  className="form-input"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Brief summary of your issue"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Provide detailed information about your issue. Include error messages, steps to reproduce, or any relevant context..."
                  rows={6}
                  required
                  style={{ minHeight: '150px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="loading-pulse" />
                      AI is analyzing...
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      Submit Ticket
                    </>
                  )}
                </button>
                {loading && (
                  <span style={{ fontSize: '13px', color: 'var(--white-40)' }}>
                    This may take a few seconds
                  </span>
                )}
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    </>
  );
}
