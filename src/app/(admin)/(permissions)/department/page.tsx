'use client';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';

export default function DepartmentPage() {
    return (
        <div>
            <PageBreadCrumb
                pageTitle="จัดการผู้ใช้งาน"
                pageName={[
                    "จัดการผู้ใช้งาน",
                    "ข้อมูลหน่วยงาน"
                ]}
                paths={[
                    '',
                    '/department'
                ]}
            />
        </div>
    );
}