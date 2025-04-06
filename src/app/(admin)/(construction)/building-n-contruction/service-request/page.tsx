'use client';
import * as React from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/button/Button";
import DataTable from "@/components/ui/table/DataTable";
import { encryptId } from "@/utils/idEncryption";
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import TableActions from '@/components/ui/table/TableActions';
export default function ServiceRequestPage() {
    const router = useRouter();

    // Handler for print
    const handlePrint = (id: string | number) => {
        if (typeof window !== 'undefined') {
            window.print();
        } else {
            console.error('window is undefined, cannot print.');
        }
        console.log('HANDLE PRINT CLICKED :::', id);
    };

    // Handler for rating
    const handleRate = (id: string | number) => {
        setIsOpen(true);
    };


    // Handler for deleting
    const handleCancel = (id: string | number) => {
        setIsOpenCancel(true);
    };

    return (
        <>
            <div className="p-4">
                <PageBreadCrumb
                    pageTitle="แจ้งซ่อมอาคารและก่อสร้าง"
                    pageName={[
                        "งานซ่อมอาคารและก่อสร้าง",
                        "แจ้งซ่อมอาคารและก่อสร้าง"
                    ]}
                    paths={[
                        '',
                        '/building-n-contruction/service-request'
                    ]}
                />
            </div>
            <div className="space-y-6 rounded-lg shadow-md p-4 bg-white dark:bg-white/[0.03]">

                <div className="flex justify-end mb-3">
                    <Button
                        size="sm"
                        variant="secondary"
                        className="mt-4 primary-root text-white"
                        onClick={() => router.push('/building-n-contruction/service-request/form/new')}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        เพิ่มรายการแจ้งซ่อม
                    </Button>
                </div>

                <div className="mb-3 text-sm">
                    <DataTable
                        columns={[
                            { id: 'order', label: 'ลำดับ', align: 'center', width: '60px' },
                            { id: 'requestNo', label: 'เลขที่แจ้งซ่อม', align: 'center' },
                            { id: 'requestDate', label: 'วันที่แจ้งซ่อม', align: 'center' },
                            { id: 'requester', label: 'ผู้ขอรับบริการ', align: 'left', renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} /> },
                            { id: 'projectId', label: 'เลขที่โครงการ', align: 'center' },
                            { id: 'projectName', label: 'ชื่อโครงการ', align: 'center' },
                            {
                                id: 'status',
                                label: 'สถานะ',
                                align: 'center',
                                renderCell: (value) => (
                                    <StatusServiceBadge status={value as string} />
                                )
                            },
                            {
                                id: 'actions',
                                label: 'ดำเนินการ',
                                align: 'center',
                                renderCell: (_, row) => (
                                    row.status === 'ดำเนินการเสร็จแล้ว' ? (
                                        <TableActions
                                            id={encryptId(row.id)} // Encrypt the ID for security in URLs
                                            viewHref="/repair-service-records/form"
                                            onPrint={(id) => handlePrint(id)}
                                            onRate={(id) => handleRate(id)}
                                        />) :
                                        (
                                            <TableActions
                                                id={encryptId(row.id)} // Encrypt the ID for security in URLs
                                                viewHref="/repair-service-records/form"
                                                editHref="/repair-service-records/form"
                                                onPrint={(id) => handlePrint(id)}
                                                onCancel={(id) => handleCancel(id)}
                                            />
                                        )
                                ),
                            }
                        ]}
                        data={[
                            {
                                id: '1',
                                order: 1,
                                requestNo: '68-03-0001',
                                requestDate: '30/03/2568 10:25:51',
                                requester: 'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br/>แผนก xxxx<br/>โทร. 0000',
                                projectId: 'PTG6612-00001',
                                projectName: 'xxxxxxx',
                                status: 'รอผู้จัดการฝ่ายอนุมัติ',
                                actions: ''
                            }
                        ]}
                        hasPagination={true}
                        onRowClick={(row) => router.push(`/building-n-contruction/service-request/form/${encryptId(row.id)}/view`)}
                    />
                </div>
            </div>
        </>
    );
}
function setIsOpen(arg0: boolean) {
    throw new Error("Function not implemented.");
}

function setIsOpenCancel(arg0: boolean) {
    throw new Error("Function not implemented.");
}

