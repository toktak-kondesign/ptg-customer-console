'use client';
import * as React from "react";
import { useState } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";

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