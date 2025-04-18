'use client';
import * as React from 'react';
import { Suspense } from "react";
import { useState, useEffect } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import DynamicStepper, { StepData } from '@/components/ui/stepper/DynamicStepper';
import Select2 from '@/components/ui/select/Select2';


function DailyWorkRecordContent() {
    const router = useRouter();
    const params = useParams();
    const searchParams = useSearchParams();
    const mode = searchParams.get('mode') || 'view';
    const id = params.id as string;
    const isEditMode = id !== 'new';
    const isApproveMode = mode === 'approve';

    return (
        <div>
            <h1>งานประจำวัน</h1>
            {/* ตัวอย่างการแสดงค่า */}
            <div>mode: {mode}</div>
            <div>id: {id}</div>
            <div>isEditMode: {JSON.stringify(isEditMode)}</div>
            <div>isApproveMode: {JSON.stringify(isApproveMode)}</div>
        </div>
    );
}

export default function DailyWorkRecordPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <DailyWorkRecordContent />
        </Suspense>
    );
}