'use client';
import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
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

export default function AffiliateCompanyPage() {
    const router = useRouter();

    // State for search filters
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('');

    // Original data from API (with numeric IDs)
    const originalData = [
        {
            id: 1,
            companyName: 'บริษัท ผาทองทุ่งสง จำกัด',
            taxID: '0000000000000',
            address: 'เลขที่ 47/1 ถ.ท่าแพใต้ ต.ปากแพรก อ.ทุ่งสง จ.นครศรีธรรมราช 80110',
            tel: '1634',
            fax: '',
            email: 'demo@gmail.com',
            status: 'ปกติ',
        },
    ];

    // Use original data with numeric IDs for display
    const affiliateCompany: RowData[] = originalData;

    // Handler for deleting user groups
    const handleDelete = (id: string | number) => {
        // If id is an encrypted string, decrypt it to get the original numeric ID
        const numericId = typeof id === 'string' ? decryptId(id) : id;
        console.log(`Delete user group with ID: ${id} (decrypted: ${numericId})`);
        // Show confirmation dialog with SweetAlert2
        Swal.fire({
            title: 'คุณแน่ใจหรือไม่?',
            text: 'คุณต้องการลบบริษัทในเครือนี้ใช่หรือไม่?',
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
                    'บริษัทในเครือถูกลบเรียบร้อยแล้ว',
                    'success'
                );
            }
        });
    };

    // Handler for search
    const handleSearch = () => {
        console.log('Search term:', searchTerm);
        console.log('Status filter:', statusFilter);
        // Implement actual search logic here
    };

    return (
        <div className="p-4">
            <PageBreadCrumb pageTitle="บริษัทในเครือ" pageName={["ตั้งค่าข้อมูลพื้นฐาน", "บริษัทในเครือ"]} paths={['', '']} />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                {/* Search and Filter */}
                <div className="flex justify-evenly space-y-6 gap-4 px-6 py-2 border bg-gray-50 border-gray-100 rounded-lg dark:bg-gray-800">
                    <div className="relative w-10/12">
                        <Label>คำค้น</Label>
                        <Input
                            placeholder="ระบุชื่อบริษัท หรือ เลขประจำตัวผู้เสียภาษี"
                            type="text"
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="w-2/12">
                        <Button
                            size="sm"
                            className="w-full mt-6 primary-root"
                            onClick={handleSearch}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                            </svg>
                            ค้นหา
                        </Button>
                    </div>
                </div>
                {/* Search and Filter */}

                <div className="flex justify-end">
                    <Button
                        size="sm"
                        variant="secondary"
                        className="mt-6"
                        onClick={() => router.push('/affiliate-company/form/new')}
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
                            { id: 'companyName', label: 'ชื่อบริษัท', align: 'left', nowrap: true, sortable: true },
                            { id: 'taxID', label: 'เลขประจำตัวผู้เสียภาษี', align: 'left', nowrap: true, sortable: true },
                            { id: 'address', label: 'ที่อยู่', align: 'left', nowrap: true, sortable: true },
                            { id: 'tel', label: 'โทรศัพท์', align: 'left', nowrap: true, sortable: true },
                            { id: 'fax', label: 'โทรสาร', align: 'left', nowrap: true, sortable: true },
                            { id: 'email', label: 'อีเมล', align: 'left', nowrap: true, sortable: true },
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
                                        editHref="/affiliate-company/form"
                                        onDelete={(id) => handleDelete(id)}
                                    />
                                )
                            },
                        ]}
                        data={affiliateCompany}
                        hasPagination={true}
                        initialPageSize={10}
                        pageSizeOptions={[10, 25, 50, 100]}

                    />
                </div>
            </div>
        </div>
    );
}