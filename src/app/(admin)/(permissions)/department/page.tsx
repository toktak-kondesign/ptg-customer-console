'use client';
import * as React from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import { useRouter } from 'next/navigation';
import { decryptId, encryptId } from '@/utils/idEncryption';
import Swal from 'sweetalert2';
import type { SweetAlertResult } from 'sweetalert2';
import TableActions from '@/components/ui/table/TableActions';
import DataTable, { RowData } from "@/components/ui/table/DataTable";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
export default function DepartmentPage() {
    const router = useRouter();
    const handleDelete = (id: string | number) => {
        // If id is an encrypted string, decrypt it to get the original numeric ID
        const numericId = typeof id === 'string' ? decryptId(id) : id;
        console.log(`Delete user group with ID: ${id} (decrypted: ${numericId})`);
        // Show confirmation dialog with SweetAlert2
        Swal.fire({
            title: 'คุณแน่ใจหรือไม่?',
            text: 'คุณต้องการลบกลุ่มผู้ใช้นี้ใช่หรือไม่?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'ใช่, ลบเลย!',
            cancelButtonText: 'ยกเลิก'
        }).then((result: SweetAlertResult) => {
            if (result.isConfirmed) {
                // Delete logic here
                console.log(`Confirmed delete for ID: ${id}`);

                // Show success message
                Swal.fire(
                    'ลบแล้ว!',
                    'กลุ่มผู้ใช้ถูกลบเรียบร้อยแล้ว',
                    'success'
                );
            }
        });
    };

    return (
        <div className="w-full p-4">
            <PageBreadCrumb
                pageTitle="ข้อมูลหน่วยงาน"
                pageName={[
                    "จัดการผู้ใช้งาน",
                    "ข้อมูลหน่วยงาน"
                ]}
                paths={[
                    '',
                    '/department'
                ]}
            />

            <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
                <div className="flex justify-end mb-2 mt-6">
                    <Button
                        size="sm"
                        variant="secondary"
                        className="primary-root text-white"
                        onClick={() => router.push('/department/form/new')}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        เพิ่มข้อมูล
                    </Button>
                </div>
                <DataTable
                    className="text-sm"
                    columns={[
                        { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
                        { id: 'company_name', label: 'ชื่อบริษัท', align: 'left', nowrap: true, sortable: true },
                        { id: 'address', label: 'ที่อยู่', align: 'left', sortable: true },
                        {
                            id: 'department',
                            label: 'แผนก',
                            align: 'center',
                            renderCell: (value: string | number, row: RowData) => (
                                <Tooltip content="จัดการข้อมูลแผนก">
                                    <button
                                        onClick={() => router.push(`/department/detail/${encryptId(row.id)}`)}
                                        className="text-blue-600 hover:text-blue-800"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Z" />
                                        </svg>
                                    </button>
                                </Tooltip>
                            ),
                            sortable: false,
                        },
                        { id: 'telephone', label: 'โทรศัพท์', align: 'left', nowrap: true, sortable: true },
                        { id: 'email', label: 'อีเมล', align: 'left', sortable: true },
                        {
                            id: 'status',
                            label: 'สถานะ',
                            align: 'center',
                            sortable: true,
                            nowrap: true,
                            renderCell: (value) => <StatusBadge status={value as string} />
                        },
                        {
                            id: 'actions',
                            label: 'ดำเนินการ',
                            align: 'center',
                            renderCell: (value: string | number, row: RowData) => (
                                <TableActions
                                    id={row.id}
                                    onEdit={() => router.push(`/department/form/${encryptId(row.id)}`)}
                                    onDelete={() => handleDelete(row.id)}
                                    editHref={`/department/form/${encryptId(row.id)}`}
                                />
                            ),
                            nowrap: true,
                            sortable: false,
                        },
                    ]}
                    data={[
                        {
                            id: 1,
                            company_name: 'บริษัท ปตท. จำกัด (มหาชน)',
                            address: '555 ถนนวิภาวดีรังสิต แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900',
                            telephone: '02-123-4567',
                            email: 'contact@ptt.co.th',
                            status: 'ใช้งาน'
                        },
                        {
                            id: 2,
                            company_name: 'บริษัท พีทีจี เอ็นเนอร์ยี จำกัด (มหาชน)',
                            address: '90 อาคารซีดับเบิ้ลยู ทาวเวอร์ เอ ชั้นที่ 33 ถนนรัชดาภิเษก แขวงห้วยขวาง เขตห้วยขวาง กรุงเทพฯ 10310',
                            telephone: '02-168-3377',
                            email: 'info@ptgenergy.co.th',
                            status: 'ใช้งาน'
                        }
                    ]}
                />
            </div>
        </div>
    );
}