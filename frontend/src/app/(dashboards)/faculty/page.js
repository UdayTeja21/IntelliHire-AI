"use client";

export default function FacultyDashboard() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Faculty Dashboard</h1>
          <p className="text-gray-500 mt-1">Monitor your batch's progress and subject analytics.</p>
        </div>
      </div>
      
      <div className="bg-white dark:bg-gray-800 p-12 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 text-center">
        <h2 className="text-xl font-semibold mb-2">Subject Skill Analytics</h2>
        <p className="text-gray-500 max-w-md mx-auto">This section will show student progress mapped to specific course subjects and help detect weak students early.</p>
      </div>
    </div>
  );
}
