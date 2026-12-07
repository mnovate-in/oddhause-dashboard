'use client';

import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#F4F4F5] p-4 text-center">
      <div className="bg-white border border-[#E5E5E5] rounded p-6 max-w-sm w-full space-y-3">
        <div className="text-xl font-bold text-[#171717]">404 — Page Not Found</div>
        <p className="text-xs text-[#737373]">The requested view or page could not be located in ODDHAUSE OS.</p>
        <Link 
          href="/" 
          className="inline-block px-3 py-1.5 bg-[#171717] text-white rounded text-xs font-medium hover:bg-black transition-colors"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}

