'use client';
import * as React from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';

export default function PMPlistPage() {
    return (
        <div>
            <PageBreadCrumb
                pageTitle="จัดการแผนบำรุงรักษา"
                pageName={['เมนูหลัก', 'วางแผนการบำรุงรักษา']}
                paths={['', '']}
            />
        </div>
    );
}