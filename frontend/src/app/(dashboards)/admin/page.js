"use client";

export default function AdminDashboard() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Super Admin Control Panel</h1>
          <p className="text-gray-500 mt-1">Manage colleges, subscriptions, API usage, and system health.</p>
        </div>
      </div>
      
      <div className="bg-white dark:bg-gray-800 p-12 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 text-center">
        <h2 className="text-xl font-semibold mb-2">System Health & API Usage</h2>
        <p className="text-gray-500 max-w-md mx-auto">This dashboard allows monitoring of AI token usage (Groq/Gemini), database health, and managing feature flags.</p>
      </div>
    </div>
  );
}
