import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend, AreaChart, Area
} from 'recharts';
import {
  BarChart3, Ticket, CheckCircle, Zap, AlertTriangle, Clock, TrendingUp, PieChart as PieIcon
} from 'lucide-react';
import { getAnalyticsOverview, getDepartmentLoad, getTopCategories, getResolutionTimeByDept } from '../api';

const GOLD_COLORS = ['#d4a017', '#f0c953', '#b8860b', '#facc15', '#fde047', '#8b6914', '#daa520', '#c4961a'];

const chartTooltipStyle = {
  contentStyle: {
    background: '#1a1a1a',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '10px',
    fontSize: '13px',
    color: '#fff',
    boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
  },
  itemStyle: { color: '#fff' },
  labelStyle: { color: 'rgba(255,255,255,0.6)' },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function Analytics() {
  const [overview, setOverview] = useState(null);
  const [deptLoad, setDeptLoad] = useState([]);
  const [categories, setCategories] = useState([]);
  const [resTimes, setResTimes] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [ov, dept, cats, times] = await Promise.all([
        getAnalyticsOverview(),
        getDepartmentLoad(),
        getTopCategories(),
        getResolutionTimeByDept(),
      ]);
      setOverview(ov.data);
      setDeptLoad(dept.data);
      setCategories(cats.data);
      setResTimes(times.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 20000);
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
      { icon: TrendingUp, label: 'Success Rate', value: `${overview.auto_resolution_success_rate}%`, color: 'gold' },
    ];
  }, [overview]);

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-header">
        <h2>Analytics</h2>
        <p>Track performance, department loads, and AI resolution metrics</p>
      </div>
      <div className="page-body">
        <motion.div className="stats-grid" variants={containerVariants} initial="hidden" animate="visible">
          {stats.map((s, i) => (
            <motion.div key={i} className="stat-card" variants={itemVariants}>
              <div className={`stat-icon ${s.color}`}><s.icon size={22} /></div>
              <div className="stat-info">
                <h4>{s.label}</h4>
                <div className="stat-value">{s.value}</div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {overview && (
          <motion.div
            className="card"
            style={{ marginBottom: '20px', padding: '20px 24px' }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <Clock size={16} style={{ color: 'var(--gold-400)' }} />
              <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--white-80)' }}>Average Resolution Time</span>
            </div>
            <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--white)', letterSpacing: '-1px' }}>
              {overview.avg_resolution_time_hours.toFixed(1)} <span style={{ fontSize: '16px', fontWeight: 500, color: 'var(--white-50)' }}>hours</span>
            </div>
          </motion.div>
        )}

        <div className="charts-grid">
          {/* Department Load */}
          <motion.div className="chart-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <h3 className="chart-title"><BarChart3 size={16} style={{ display: 'inline', marginRight: '6px', color: 'var(--gold-400)' }} />Department-wise Ticket Load</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={deptLoad} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="department" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...chartTooltipStyle} />
                <Bar dataKey="count" name="Tickets" radius={[6, 6, 0, 0]}>
                  {deptLoad.map((_, idx) => (
                    <Cell key={idx} fill={GOLD_COLORS[idx % GOLD_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Category Distribution */}
          <motion.div className="chart-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <h3 className="chart-title"><PieIcon size={16} style={{ display: 'inline', marginRight: '6px', color: 'var(--gold-400)' }} />Top 5 Categories This Week</h3>
            {categories.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={categories}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    dataKey="count"
                    nameKey="category"
                    paddingAngle={4}
                    strokeWidth={0}
                  >
                    {categories.map((_, idx) => (
                      <Cell key={idx} fill={GOLD_COLORS[idx % GOLD_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip {...chartTooltipStyle} />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)' }}
                    iconType="circle"
                    iconSize={8}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state"><p>No category data yet</p></div>
            )}
          </motion.div>

          {/* Resolution Time by Department */}
          <motion.div className="chart-card" style={{ gridColumn: 'span 2' }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
            <h3 className="chart-title"><TrendingUp size={16} style={{ display: 'inline', marginRight: '6px', color: 'var(--gold-400)' }} />Average Resolution Time by Department</h3>
            {resTimes.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={resTimes} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <defs>
                    <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d4a017" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#d4a017" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="department" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} unit="h" />
                  <Tooltip {...chartTooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="avg_hours"
                    name="Avg Hours"
                    stroke="#d4a017"
                    strokeWidth={2}
                    fill="url(#goldGradient)"
                    dot={{ r: 4, fill: '#d4a017', strokeWidth: 2, stroke: '#1a1a1a' }}
                    activeDot={{ r: 6, fill: '#f0c953', stroke: '#d4a017' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state"><p>No resolution data yet</p></div>
            )}
          </motion.div>
        </div>
      </div>
    </>
  );
}
