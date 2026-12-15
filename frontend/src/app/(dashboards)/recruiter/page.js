"use client";

import { motion } from 'framer-motion';
import { Users, Search, Filter, Star, MapPin, Building2, ChevronRight, TrendingUp, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';

const jobs = [
  { title: 'Senior Frontend Engineer', type: 'Full-time', applied: 142, screened: 28, interviewing: 12 },
  { title: 'Data Scientist Intern', type: 'Internship', applied: 350, screened: 45, interviewing: 8 },
];

export default function RecruiterDashboard() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  const [metrics, setMetrics] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/recruiter').then(res => {
      setMetrics(res.data.metrics);
      
      const colors = ['from-blue-500 to-indigo-600', 'from-emerald-400 to-emerald-600', 'from-orange-400 to-orange-600', 'from-purple-500 to-pink-600'];
      const mapped = res.data.candidates.map((c, idx) => ({
        ...c,
        avatar: c.name.split(' ').map(n=>n[0]).join('').substring(0,2).toUpperCase(),
        color: colors[idx % colors.length],
        score: c.ats_score, // use ats_score for radial dial
        match: c.match >= 85 ? 'Exceptional' : c.match >= 75 ? 'Strong' : 'Good'
      }));
      
      setCandidates(mapped);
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
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Recruiter Command Center</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Discover, evaluate, and hire top campus talent with AI precision.</p>
        </div>
        <div className="flex space-x-4">
          <button className="bg-white dark:bg-[#121629] border border-slate-200 dark:border-white/5 text-slate-700 dark:text-slate-300 px-6 py-2.5 rounded-full font-medium transition-all hover:bg-slate-50 dark:hover:bg-white/5 shadow-sm">
            Manage Roles
          </button>
          <button className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-6 py-2.5 rounded-full font-medium transition-all shadow-lg shadow-indigo-200 dark:shadow-indigo-900/20 flex items-center gap-2">
            <span>Post a New Job</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </motion.div>

      {/* Metrics Row */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <StatCard title="Total Candidates" value={metrics?.total_candidates || 0} trend="Active base" trendUp={true} icon={<Users className="text-blue-500" />} />
        <StatCard title="AI Shortlisted (ATS > 75)" value={metrics?.qualified || 0} trend="Top talent" trendUp={true} icon={<Star className="text-amber-500" />} />
        <StatCard title="Active Resumes" value={metrics?.active_pipelines || 0} trend="In pipeline" trendUp={true} icon={<Clock className="text-purple-500" />} />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Candidates */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-[#121629] rounded-3xl shadow-sm border border-slate-100 dark:border-white/5 overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">AI Recommended Candidates</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Best matches for your open roles based on AI screening.</p>
              </div>
              <div className="flex space-x-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Search skills, roles..." 
                    className="pl-10 pr-4 py-2 bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-white/10 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-slate-900 dark:text-white placeholder-slate-400 transition-all w-full sm:w-48"
                  />
                </div>
                <button className="p-2.5 border border-slate-200 dark:border-white/10 rounded-full hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                  <Filter size={18} className="text-slate-600 dark:text-slate-400" />
                </button>
              </div>
            </div>

            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="divide-y divide-slate-100 dark:divide-white/5"
            >
              {candidates.map((candidate, i) => (
                <motion.div 
                  key={i}
                  variants={itemVariants}
                  className="p-6 flex flex-col sm:flex-row sm:items-center justify-between hover:bg-slate-50 dark:hover:bg-white/5 transition-colors group cursor-pointer gap-4"
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${candidate.color} flex items-center justify-center text-white font-bold text-xl shadow-inner transform group-hover:scale-105 transition-transform`}>
                      {candidate.avatar}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                        {candidate.name}
                        {candidate.score >= 90 && <span className="bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">Top 10%</span>}
                      </h3>
                      <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">{candidate.role}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:max-w-[200px]">
                    {candidate.skills.map((skill, j) => (
                      <span key={j} className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs font-semibold border border-indigo-100 dark:border-indigo-500/20">
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto mt-4 sm:mt-0">
                    <div className="flex items-center gap-3">
                      <RadialProgress score={candidate.score} />
                      <div className="hidden sm:block">
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Match</div>
                        <div className="font-bold text-slate-900 dark:text-white text-sm">{candidate.match}</div>
                      </div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-white dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 flex items-center justify-center group-hover:bg-indigo-50 dark:group-hover:bg-indigo-500/20 group-hover:border-indigo-200 dark:group-hover:border-indigo-500/30 transition-all">
                      <ChevronRight size={16} className="text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
                    </div>
                  </div>
                </motion.div>
              ))}
              {candidates.length === 0 && (
                <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                  No candidates screened yet.
                </div>
              )}
            </motion.div>
            <div className="p-4 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/5 text-center">
              <button className="text-indigo-600 dark:text-indigo-400 font-semibold text-sm hover:underline">View all {metrics?.active_pipelines || 0} active candidates</button>
            </div>
          </div>
        </div>

        {/* Right Column: Active Jobs Funnel */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
            <h2 className="text-xl font-bold mb-1 relative z-10">Hire Faster with AI</h2>
            <p className="text-indigo-200 text-sm mb-6 relative z-10">IntelliHire automates screening so you only interview the best.</p>
            
            <div className="space-y-4 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center"><CheckCircle size={16} className="text-emerald-400" /></div>
                <span className="text-sm font-medium">85% reduction in screening time</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center"><CheckCircle size={16} className="text-emerald-400" /></div>
                <span className="text-sm font-medium">High quality candidate matches</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#121629] rounded-3xl shadow-sm border border-slate-100 dark:border-white/5 overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-white/5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Active Pipelines</h2>
            </div>
            <div className="p-6 space-y-6">
              {jobs.map((job, idx) => (
                <div key={idx} className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">{job.title}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{job.type}</p>
                    </div>
                    <span className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs px-2 py-1 rounded-md font-bold">Active</span>
                  </div>
                  
                  {/* Mini Funnel */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-slate-50 dark:bg-white/5 rounded-lg p-2 text-center">
                      <div className="text-lg font-bold text-slate-700 dark:text-slate-200">{job.applied}</div>
                      <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Applied</div>
                    </div>
                    <div className="bg-indigo-50 dark:bg-indigo-500/10 rounded-lg p-2 text-center">
                      <div className="text-lg font-bold text-indigo-700 dark:text-indigo-400">{job.screened}</div>
                      <div className="text-[10px] text-indigo-500 uppercase tracking-wider font-semibold">Screened</div>
                    </div>
                    <div className="bg-purple-50 dark:bg-purple-500/10 rounded-lg p-2 text-center">
                      <div className="text-lg font-bold text-purple-700 dark:text-purple-400">{job.interviewing}</div>
                      <div className="text-[10px] text-purple-500 uppercase tracking-wider font-semibold">Interview</div>
                    </div>
                  </div>
                </div>
              ))}
              <button className="w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 text-sm font-semibold hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                + View all pipelines
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, trend, trendUp, icon }) {
  return (
    <div className="bg-white dark:bg-[#121629] p-6 rounded-3xl shadow-[0_2px_15px_-3px_rgba(0,0,0,0.05)] border border-slate-100 dark:border-white/5 relative overflow-hidden group">
      {/* Decorative gradient blur */}
      <div className="absolute -right-10 -top-10 w-32 h-32 bg-indigo-50 dark:bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-100 dark:group-hover:bg-indigo-500/10 transition-colors"></div>
      
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className="p-3 bg-slate-50 dark:bg-[#1a1f33] rounded-2xl border border-slate-100 dark:border-white/5">
          {icon}
        </div>
        <div className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${trendUp ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'}`}>
          {trendUp ? <TrendingUp size={12} /> : <TrendingUp size={12} className="transform rotate-180" />}
          <span>{trend}</span>
        </div>
      </div>
      <h3 className="text-slate-500 dark:text-slate-400 text-sm font-semibold mb-1 relative z-10">{title}</h3>
      <div className="text-3xl font-extrabold text-slate-900 dark:text-white relative z-10">{value}</div>
    </div>
  );
}

function RadialProgress({ score }) {
  const circumference = 2 * Math.PI * 18;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  
  let colorClass = "text-emerald-500";
  if (score < 80) colorClass = "text-amber-500";
  if (score < 60) colorClass = "text-rose-500";

  return (
    <div className="relative w-12 h-12 flex items-center justify-center">
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 40 40">
        {/* Background circle */}
        <circle 
          cx="20" cy="20" r="18" 
          className="stroke-slate-100 dark:stroke-white/5" 
          strokeWidth="4" fill="none" 
        />
        {/* Progress circle */}
        <motion.circle 
          cx="20" cy="20" r="18" 
          className={`stroke-current ${colorClass}`} 
          strokeWidth="4" 
          fill="none" 
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          style={{ strokeDasharray: circumference }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{score}</span>
      </div>
    </div>
  );
}
