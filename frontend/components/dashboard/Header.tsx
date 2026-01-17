"use client";

import { Box, RefreshCw } from "lucide-react";

export const Header = () => {
  return (
    <nav className="sticky top-0 z-40 bg-white border-b border-slate-200 px-8 h-12 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center">
          <Box className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900 leading-tight">Orchestrator</h1>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Fincart Logistics Platform</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 bg-blue-50/50 border border-blue-100 px-3 py-1.5 rounded-full">
          <RefreshCw className="w-3 h-3 text-blue-600 animate-spin-slow" />
          <span className="text-[10px] font-bold text-blue-700 uppercase tracking-tight">System Sync Active</span>
        </div>
      </div>
    </nav>
  );
};
