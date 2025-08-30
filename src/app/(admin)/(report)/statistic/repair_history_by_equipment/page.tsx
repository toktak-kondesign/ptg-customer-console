'use client';
import { useState, useCallback, useEffect } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import SearchForm from './searchForm';
import callApi, { API_BASE_URL } from '@/services/api';
export default function RepairHistoryByEquipment() {
    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="ประวัติการซ่อและบำรุงรักษา(แยกตาม Equipment)"
                pageName={['รายงาน', 'ประวัติการซ่อและบำรุงรักษา(แยกตาม Equipment)']}
                paths={['', '']}
            />
        </div>
    );
}