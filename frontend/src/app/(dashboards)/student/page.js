"use client";

import { motion } from 'framer-motion';
import { Target, Award, BookOpen, Brain, Activity, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const progressData = [
  { name: 'Week 1', score: 45 },
  { name: 'Week 2', score: 52 },
  { name: 'Week 3', score: 68 },
  { name: 'Week 4', score: 74 },
  { name: 'Week 5', score: 85 },
];

export default function StudentDashboard() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Career Command Center</h1>
          <p className="text-gray-500 mt-1">Welcome back, Alex. Your placement readiness is improving!</p>
        </div>
        <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-full font-medium transition-all shadow-lg shadow-indigo-200 dark:shadow-indigo-900/20">
          Start Mock Interview
        </button>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard 
          title="Career Readiness" 
          value="85%" 
          trend="+12% this month"
          icon={<Target className="text-blue-500" />}
          color="blue"
        />
        <StatCard 
          title="Resume Health" 
          value="92/100" 
          trend="ATS Optimized"
          icon={<Award className="text-green-500" />}
          color="green"
        />
        <StatCard 
          title="Interview Confidence" 
          value="78%" 
          trend="Needs practice in HR"
          icon={<Brain className="text-purple-500" />}
          color="purple"
        />
        <StatCard 
          title="Skill Coverage" 
          value="64%" 
          trend="2 missing key skills"
          icon={<BookOpen className="text-orange-500" />}
          color="orange"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart Area */}
        <div className="lg:col-span-2 space-y-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700"
          >
            <h2 className="text-xl font-semibold mb-6">Placement Readiness Trend</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={progressData}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* AI Career Coach Advice */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-br from-indigo-500 to-purple-600 p-8 rounded-3xl text-white relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Brain size={120} />
            </div>
            <div className="relative z-10">
              <div className="flex items-center space-x-2 mb-4">
                <Brain size={24} />
                <h2 className="text-xl font-semibold">AI Coach Insights</h2>
              </div>
              <p className="text-indigo-100 text-lg mb-6 max-w-2xl">
                Your technical skills are strong, but your last mock interview showed a 15% drop in communication confidence during behavioral questions.
              </p>
              <button className="bg-white/20 hover:bg-white/30 backdrop-blur-md text-white px-6 py-2.5 rounded-full font-medium transition-all flex items-center space-x-2">
                <span>View Improvement Plan</span>
                <ArrowRight size={18} />
              </button>
            </div>
          </motion.div>
        </div>

        {/* Sidebar widgets */}
        <div className="space-y-8">
          {/* Today's Tasks */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700">
            <h2 className="text-lg font-semibold mb-4">Today's Tasks</h2>
            <div className="space-y-4">
              <TaskItem title="Complete System Design Mock" time="45 mins" completed={false} />
              <TaskItem title="Review Resume Feedback" time="15 mins" completed={true} />
              <TaskItem title="Apply for Google Internship" time="30 mins" completed={false} />
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700">
            <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
            <div className="space-y-6">
              <ActivityItem title="Technical Interview Completed" score="85/100" time="2h ago" />
              <ActivityItem title="Resume Score Improved" score="92/100" time="1d ago" />
              <ActivityItem title="Completed DSA Array Module" score="100%" time="2d ago" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, trend, icon, color }) {
  return (
    <motion.div 
      whileHover={{ y: -4 }}
      className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
    >
      <div className={`absolute top-0 right-0 w-24 h-24 bg-${color}-50 dark:bg-${color}-900/10 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110`} />
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
            {icon}
          </div>
        </div>
        <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">{title}</h3>
        <div className="flex items-baseline space-x-2">
          <span className="text-3xl font-bold">{value}</span>
        </div>
        <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {trend}
        </div>
      </div>
    </motion.div>
  );
}

function TaskItem({ title, time, completed }) {
  return (
    <div className="flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition-colors cursor-pointer">
      {completed ? (
        <CheckCircle2 className="text-green-500 flex-shrink-0" size={20} />
      ) : (
        <div className="w-5 h-5 rounded-full border-2 border-gray-300 dark:border-gray-600 flex-shrink-0" />
      )}
      <div className="flex-1">
        <p className={`font-medium text-sm ${completed ? 'text-gray-400 line-through' : ''}`}>{title}</p>
        <div className="flex items-center text-xs text-gray-500 mt-1">
          <Clock size={12} className="mr-1" />
          {time}
        </div>
      </div>
    </div>
  );
}

function ActivityItem({ title, score, time }) {
  return (
    <div className="relative pl-6 before:absolute before:left-[11px] before:top-2 before:bottom-[-24px] last:before:bottom-0 before:w-[2px] before:bg-gray-200 dark:before:bg-gray-700">
      <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center border-4 border-white dark:border-gray-800 z-10">
        <div className="w-2 h-2 rounded-full bg-indigo-500" />
      </div>
      <div>
        <p className="font-medium text-sm">{title}</p>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{score}</span>
          <span className="text-xs text-gray-400">{time}</span>
        </div>
      </div>
    </div>
  );
}
