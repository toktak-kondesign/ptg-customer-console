'use client';

import React from 'react';

const LoadingScreen = () => {
  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-white text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300 transition-colors">
      <div className="flex flex-col items-center space-y-4">
        <div className="w-16 h-16 border-4 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-lg font-semibold">กำลังโหลดข้อมูล...</p>
      </div>
    </div>
  );
};

export default LoadingScreen;
