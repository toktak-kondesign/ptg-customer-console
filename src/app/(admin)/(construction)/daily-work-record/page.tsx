'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import { formatDateThai } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import DynamicStepper, { StepData } from '@/components/ui/stepper/DynamicStepper';
import Select2 from '@/components/ui/select/Select2';

export default function DailyWorkRecordPage() {
    const router = useRouter();
    const params = useParams();
    const searchParams = useSearchParams();
    const mode = searchParams.get('mode') || 'view'; // ค่าเริ่มต้นเป็น view
    const id = params.id as string;
    const isEditMode = id !== 'new';
    const isApproveMode = mode === 'approve';
    return (
        <div>
            <h1>งานประจำวัน</h1>
        </div>
    );
}