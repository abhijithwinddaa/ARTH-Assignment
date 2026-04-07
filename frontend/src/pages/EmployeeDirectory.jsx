import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Plus, X, Search, Mail, Briefcase, Tag, Activity
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getEmployees, createEmployee, updateEmployee, deactivateEmployee } from '../api';

const DEPARTMENTS = ['Engineering', 'DevOps', 'Finance', 'HR', 'IT', 'Product', 'Marketing', 'Legal'];

function getAvailBadge(a) {
  return { 'Available': 'badge-available', 'Busy': 'badge-busy', 'On Leave': 'badge-on-leave' }[a] || 'badge-available';
}

export default function EmployeeDirectory() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [form, setForm] = useState({
    name: '', email: '', department: 'Engineering', role: '', skill_tags: '', availability: 'Available'
  });

  const fetchEmployees = useCallback(async () => {
    try {
      const params = { active_only: true };
      if (deptFilter) params.department = deptFilter;
      const res = await getEmployees(params);
      setEmployees(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [deptFilter]);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  const filtered = useMemo(() => {
    if (!search) return employees;
    const q = search.toLowerCase();
    return employees.filter(e =>
      e.name.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      e.role.toLowerCase().includes(q) ||
      e.skill_tags.toLowerCase().includes(q)
    );
  }, [employees, search]);

  const openCreate = () => {
    setEditingEmp(null);
    setForm({ name: '', email: '', department: 'Engineering', role: '', skill_tags: '', availability: 'Available' });
    setShowModal(true);
  };

  const openEdit = (emp) => {
    setEditingEmp(emp);
    setForm({
      name: emp.name, email: emp.email, department: emp.department,
      role: emp.role, skill_tags: emp.skill_tags, availability: emp.availability,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingEmp) {
        await updateEmployee(editingEmp.id, form);
        toast.success('Employee updated');
      } else {
        await createEmployee(form);
        toast.success('Employee added');
      }
      setShowModal(false);
      fetchEmployees();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Operation failed');
    }
  };

  const handleDeactivate = async (emp) => {
    if (!window.confirm(`Deactivate ${emp.name}?`)) return;
    try {
      await deactivateEmployee(emp.id);
      toast.success(`${emp.name} deactivated`);
      fetchEmployees();
    } catch (e) {
      toast.error('Deactivation failed');
    }
  };

  return (
    <>
      <div className="page-header">
        <h2>Employee Directory</h2>
        <p>Manage team members, skills, and availability across departments</p>
      </div>
      <div className="page-body">
        <div className="filters-bar">
          <div className="search-input">
            <Search />
            <input placeholder="Search by name, email, role, skill..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
            <option value="">All Departments</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <button className="btn btn-primary btn-sm" onClick={openCreate} style={{ marginLeft: 'auto' }}>
            <Plus size={14} /> Add Employee
          </button>
        </div>

        {loading ? (
          <div className="loading-spinner"><div className="spinner" /></div>
        ) : (
          <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Role</th>
                    <th>Skills</th>
                    <th>Load</th>
                    <th>Avg Resolve</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(emp => (
                    <tr key={emp.id}>
                      <td style={{ fontWeight: 600, color: 'var(--white)' }}>{emp.name}</td>
                      <td style={{ fontSize: '13px', color: 'var(--white-60)' }}>{emp.email}</td>
                      <td><span className="badge badge-dept">{emp.department}</span></td>
                      <td style={{ color: 'var(--white-70)' }}>{emp.role}</td>
                      <td>
                        <div className="skill-tags">
                          {emp.skill_tags.split(',').filter(Boolean).slice(0, 3).map((s, i) => (
                            <span key={i} className="skill-tag">{s.trim()}</span>
                          ))}
                          {emp.skill_tags.split(',').filter(Boolean).length > 3 && (
                            <span className="skill-tag" style={{ opacity: 0.6 }}>+{emp.skill_tags.split(',').filter(Boolean).length - 3}</span>
                          )}
                        </div>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
                        <span style={{ color: emp.current_ticket_load > 3 ? 'var(--danger)' : 'var(--white-60)' }}>
                          {emp.current_ticket_load} tickets
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--white-60)' }}>
                        {emp.avg_resolution_time.toFixed(1)}h
                      </td>
                      <td><span className={`badge ${getAvailBadge(emp.availability)}`}>{emp.availability}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(emp)}>Edit</button>
                          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDeactivate(emp)}>×</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={9}>
                        <div className="empty-state">
                          <Users />
                          <h3>No employees found</h3>
                          <p>Try adjusting your search or add new team members</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => e.target === e.currentTarget && setShowModal(false)}
          >
            <motion.div
              className="modal"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <div className="modal-header">
                <h3>{editingEmp ? 'Edit Employee' : 'Add Employee'}</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}><X size={16} /></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleSubmit}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Full Name</label>
                      <input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Department</label>
                      <select className="form-select" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))}>
                        {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Role</label>
                      <input className="form-input" value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Skill Tags (comma separated)</label>
                    <input className="form-input" value={form.skill_tags} onChange={e => setForm(p => ({ ...p, skill_tags: e.target.value }))} placeholder="Python, React, Database, Server..." />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Availability</label>
                    <select className="form-select" value={form.availability} onChange={e => setForm(p => ({ ...p, availability: e.target.value }))}>
                      <option value="Available">Available</option>
                      <option value="Busy">Busy</option>
                      <option value="On Leave">On Leave</option>
                    </select>
                  </div>
                  <div className="modal-footer" style={{ padding: 0, paddingTop: '16px' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">{editingEmp ? 'Save Changes' : 'Add Employee'}</button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
