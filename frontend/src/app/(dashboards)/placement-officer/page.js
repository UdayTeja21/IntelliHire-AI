"use client";

import { motion } from 'framer-motion';
import { Users, GraduationCap, Building2, TrendingUp, Download, AlertTriangle, Zap, CheckCircle2, ChevronRight } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';

const topCompanies = [
  { name: 'Microsoft', hires: 42, avgPackage: '42 LPA', logo: 'M' },
  { name: 'Google', hires: 28, avgPackage: '45 LPA', logo: 'G' },
  { name: 'Amazon', hires: 35, avgPackage: '38 LPA', logo: 'A' },
  { name: 'Atlassian', hires: 15, avgPackage: '52 LPA', logo: 'At' },
];

export default function PlacementOfficerDashboard() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  const [metrics, setMetrics] = useState(null);
  const [trends, setTrends] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/placement-officer').then(res => {
      setMetrics(res.data.metrics);
      setTrends(res.data.trends);
      setAlerts(res.data.alerts);
      setLoading(false);
    }).catch(err => {
      console.error('Failed to fetch dashboard data', err);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div className="p-8 flex justify-center items-center h-full"><div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full"></div></div>;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 bg-slate-50 dark:bg-[#0b0f19] min-h-screen">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-between items-end"
      >
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Placement Analytics</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Track college-wide readiness, placement statistics, and AI insights.</p>
        </div>
        <button className="bg-white dark:bg-[#121629] border border-slate-200 dark:border-white/5 text-slate-700 dark:text-slate-300 px-5 py-2.5 rounded-full font-semibold flex items-center space-x-2 hover:bg-slate-50 dark:hover:bg-white/5 transition-all shadow-sm">
          <Download size={18} />
          <span>Export Report</span>
        </button>
      </motion.div>

      {/* Metrics Row */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        <StatCard title="Total Students" value={metrics?.total_students || 0} trend="Registered" icon={<Users className="text-blue-500" />} />
        <StatCard title="Overall ATS Average" value={metrics?.avg_ats || 0} trend="Out of 100" icon={<TrendingUp className="text-emerald-500" />} />
        <StatCard title="Companies Visited" value="12" trend="8 upcoming" icon={<Building2 className="text-purple-500" />} />
        <StatCard title="Eligible for Placement" value={metrics?.eligible || 0} trend="Highly ready" icon={<GraduationCap className="text-indigo-500" />} />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart Column */}
        <div className="lg:col-span-2 space-y-8">
          
          <div className="bg-white dark:bg-[#121629] p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-white/5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Placement Trends (YTD)</h2>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorOffers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorPlaced" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#fff', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                    itemStyle={{ color: '#e2e8f0' }}
                  />
                  <Area type="monotone" dataKey="offers" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorOffers)" />
                  <Area type="monotone" dataKey="placed" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorPlaced)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="bg-white dark:bg-[#121629] p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-white/5">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Top Recruiters</h2>
                <div className="space-y-4">
                  {topCompanies.map((company, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 flex items-center justify-center font-bold text-slate-700 dark:text-slate-300">
                          {company.logo}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{company.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{company.avgPackage} avg package</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-indigo-600 dark:text-indigo-400">{company.hires}</div>
                        <div className="text-[10px] uppercase font-semibold text-slate-400">Hires</div>
                      </div>
                    </div>
                  ))}
                </div>
             </div>

             <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-6 rounded-3xl shadow-xl border border-indigo-500/20 text-white relative overflow-hidden flex flex-col justify-between">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl transform translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
                
                <div>
                  <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center mb-6 border border-white/10">
                    <Zap className="text-amber-400" size={24} />
                  </div>
                  <h2 className="text-xl font-bold mb-2">Drive Readiness</h2>
                  <p className="text-indigo-200 text-sm leading-relaxed">Send an automated mock test to the {Math.max(0, (metrics?.total_students || 0) - (metrics?.eligible || 0))} remaining students to prepare for the upcoming tech drives.</p>
                </div>

                <button className="w-full mt-6 py-3 bg-white text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-100 transition-colors shadow-lg">
                  Launch Mock Drive
                </button>
             </div>
          </div>
        </div>

        {/* Right Column: AI Alerts */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#121629] p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-white/5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-6">AI Insights & Alerts</h2>
            <div className="space-y-4">
              {alerts.length === 0 ? (
                <div className="text-sm text-slate-500">No alerts at this time.</div>
              ) : (
                alerts.map((alert, idx) => (
                  <AlertItem 
                    key={idx}
                    type={alert.type}
                    icon={
                      alert.type === 'warning' ? <AlertTriangle size={18} className="text-amber-500" /> :
                      alert.type === 'success' ? <CheckCircle2 size={18} className="text-emerald-500" /> :
                      <Users size={18} className="text-blue-500" />
                    }
                    title={alert.title}
                    desc={alert.message}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, trend, icon }) {
  return (
    <div className="bg-white dark:bg-[#121629] p-6 rounded-3xl shadow-[0_2px_15px_-3px_rgba(0,0,0,0.05)] border border-slate-100 dark:border-white/5 relative overflow-hidden group">
      <div className="absolute -right-6 -top-6 w-24 h-24 bg-indigo-50 dark:bg-indigo-500/5 rounded-full blur-xl group-hover:bg-indigo-100 dark:group-hover:bg-indigo-500/10 transition-colors"></div>
      
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className="p-3 bg-slate-50 dark:bg-[#1a1f33] rounded-2xl border border-slate-100 dark:border-white/5 shadow-sm">
          {icon}
        </div>
      </div>
      <div className="text-3xl font-extrabold text-slate-900 dark:text-white mb-1 relative z-10">{value}</div>
      <h3 className="text-slate-500 dark:text-slate-400 text-sm font-semibold mb-2 relative z-10">{title}</h3>
      <div className="text-xs font-medium text-slate-400 dark:text-slate-500 relative z-10">
        {trend}
      </div>
    </div>
  );
}

function AlertItem({ type, title, desc, icon }) {
  const styles = {
    warning: 'bg-amber-50/50 border-amber-100 dark:bg-amber-500/5 dark:border-amber-500/10 hover:bg-amber-50 dark:hover:bg-amber-500/10',
    success: 'bg-emerald-50/50 border-emerald-100 dark:bg-emerald-500/5 dark:border-emerald-500/10 hover:bg-emerald-50 dark:hover:bg-emerald-500/10',
    info: 'bg-blue-50/50 border-blue-100 dark:bg-blue-500/5 dark:border-blue-500/10 hover:bg-blue-50 dark:hover:bg-blue-500/10',
  };

  return (
    <div className={`p-4 rounded-2xl border transition-colors ${styles[type]}`}>
      <div className="flex gap-3">
        <div className="mt-0.5">{icon}</div>
        <div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1">{title}</h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
        </div>
      </div>
    </div>
  );
}
