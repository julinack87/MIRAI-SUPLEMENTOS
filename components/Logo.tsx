'use client';

import { Activity } from 'lucide-react';

export function Logo() {
  return (
    <div className="flex items-center gap-2 select-none">
      <div className="bg-red-600 text-white p-1.5 rounded-lg flex items-center justify-center shadow-lg shadow-red-500/20">
        <Activity size={20} className="animate-pulse" />
      </div>
      <div>
        <h1 className="text-sm font-black uppercase tracking-wider text-gray-900 leading-none">
          Mirai
        </h1>
        <p className="text-[9px] font-bold text-red-600 uppercase tracking-widest leading-none mt-0.5">
          Suplementos
        </p>
      </div>
    </div>
  );
}
