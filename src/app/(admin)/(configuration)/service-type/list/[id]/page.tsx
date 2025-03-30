'use client';
import * as React from "react";
import { useState } from "react";
import { useRouter,useParams } from "next/navigation";
import Swal from 'sweetalert2';
import type { SweetAlertResult } from 'sweetalert2';
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTable";
import TableActions from "@/components/ui/table/TableActions";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import { encryptId, decryptId } from "@/utils/idEncryption";

export default function ServiceTypePage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;

    // Original data from API (with numeric IDs)
    const originalData = [
        {
            id: 1,
            image: '',
            name: 'น้ำมันเครื่อง',
            period: '0 วัน 00:30:00 ชม.',
            status: 'ใช้งาน',
        },
        {
            id: 2,
            image: '',
            name: 'น้ำมันเกียร์',
            period: '0 วัน 00:30:00 ชม.',
            status: 'ใช้งาน',
        },
        {
            id: 3,
            image: '',
            name: 'น้ำมันเบรค',
            period: '0 วัน 00:30:00 ชม.',
            status: 'ใช้งาน',
        },
        {
            id: 4,
            image: '',
            name: 'น้ำยาหม้อน้ำ',
            period: '0 วัน 00:30:00 ชม.',
            status: 'ใช้งาน',
        },
    ];

    // Use original data with numeric IDs for display
    const serviceTypeList: RowData[] = originalData;

    // Handler for deleting user groups
    const handleDelete = (id: string | number) => {
        // If id is an encrypted string, decrypt it to get the original numeric ID
        const numericId = typeof id === 'string' ? decryptId(id) : id;
        console.log(`Delete user group with ID: ${id} (decrypted: ${numericId})`);
        // Show confirmation dialog with SweetAlert2
        Swal.fire({
            title: 'คุณแน่ใจหรือไม่?',
            text: 'คุณต้องการลบรายการบำรุงรักษาใช่หรือไม่?',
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
                    'รายการบำรุงรักษาถูกลบเรียบร้อยแล้ว',
                    'success'
                );
            }
        });
    };

    return (
        <div className="p-4">
            <PageBreadCrumb pageTitle="รายการบำรุงรักษา" pageName={["ตั้งค่าข้อมูลพื้นฐาน", "ประเภทงานซ่อม","รายการบำรุงรักษา"]} paths={['','/service-type']} />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex justify-start">
                    <h1> ประเภทงานซ่อม :: ยานพาหนะ</h1>
                </div>
                <div className="flex justify-end">
                    <Button
                        size="sm"
                        variant="secondary"
                        className="mt-6"
                        onClick={() => router.push(`/service-type/list/form/${id}/new`)}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        เพิ่มข้อมูล
                    </Button>
                </div>

                <div className="mt-3">
                    <DataTable
                        className="w-full text-sm"
                        id="user-groups-table"
                        columns={[
                            { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
                            { id: 'image', label: 'รูปภาพ', align: 'left', nowrap: true, sortable: true },
                            { id: 'name', label: 'รายการซ่อมบำรุง', align: 'left', nowrap: true, sortable: true },
                            { id: 'period', label: 'ระยะเวลาดำเนินการ', align: 'left', nowrap: true, sortable: true },
                            {
                                id: 'status',
                                label: 'สถานะ',
                                align: 'center',
                                sortable: true,
                                renderCell: (value) => <StatusBadge status={value as string} />
                            },
                            {
                                id: 'actions',
                                label: 'ดำเนินการ',
                                align: 'center',
                                nowrap: true,
                                sortable: false,
                                renderCell: (_, row) => (
                                    <TableActions
                                        id={encryptId(row.id)} // Encrypt the ID for security in URLs
                                        editHref={`/service-type/list/form/${id}`}
                                        onDelete={(id) => handleDelete(id)}
                                    />
                                )
                            },
                        ]}
                        data={serviceTypeList}
                        hasPagination={true}
                        initialPageSize={10}
                        pageSizeOptions={[10, 25, 50, 100]}
                    />
                </div>
            </div>
        </div>
    );
}