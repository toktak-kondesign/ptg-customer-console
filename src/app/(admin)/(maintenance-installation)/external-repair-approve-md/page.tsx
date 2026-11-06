'use client';

import React from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';

export default function ExternalRepairApproveMdPage() {
  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="อนุมัติใบแจ้งซ่อมภายนอก (MD)"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'อนุมัติใบแจ้งซ่อมภายนอก (MD)']}
        paths={['', '']}
      />
      <div className="min-h-[400px] rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* เนื้อหาหน้าอนุมัติใบแจ้งซ่อมภายนอก (MD) */}
      </div>
    </div>
  );
}

