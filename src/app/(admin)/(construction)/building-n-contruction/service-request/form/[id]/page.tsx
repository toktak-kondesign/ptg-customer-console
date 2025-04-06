'use client';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import DynamicStepper, { StepData } from '@/components/ui/stepper/DynamicStepper';

export default function BuildingNConstructionFormPage() {
    // สร้าง mock data สำหรับแสดงผลใน stepper
    const serviceRequestSteps: StepData[] = [
        {
            stepNumber: 1,
            title: 'แจ้งซ่อม',
            name: 'หทัยชนก สังข์แก้ว',
            position: '(พนักงานบริหารงานข้อมูล)',
            dateTime: '14 มี.ค. 2568 14:08 น.',
            isActive: true
        },
        {
            stepNumber: 2,
            title: 'ผู้จัดการฝ่าย',
            isActive: false
        },
        {
            stepNumber: 3,
            title: 'ผู้จัดการฝ่ายอำนวยการ',
            isActive: false
        },
        {
            stepNumber: 4,
            title: 'วิศวกรที่ได้รับมอบหมาย',
            isActive: false
        },
        {
            stepNumber: 5,
            title: 'ผู้จัดการฝ่ายอนุมัติ BOQ',
            isActive: false
        },
        {
            stepNumber: 6,
            title: 'MD อนุมัติ BOQ',
            isActive: false
        }
    ];

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="งานซ่อมอาคารและก่อสร้าง"
                pageName={[
                    "งานซ่อมอาคารและก่อสร้าง",
                    "แจ้งซ่อมอาคารและก่อสร้าง"
                ]}
                paths={[
                    '',
                    '/building-n-contruction/service-request'
                ]}
            />

            <div className="mb-3 space-y-4 bg-white dark:bg-white/[0.03] rounded-lg shadow-md p-4">
                <DynamicStepper steps={serviceRequestSteps} />
            </div>
        </div>
    );
}
