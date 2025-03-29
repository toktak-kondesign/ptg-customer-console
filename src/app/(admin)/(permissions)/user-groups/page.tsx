'use client';
import * as React from "react";
import { useState } from "react";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTable";
import TableActions from "@/components/ui/table/TableActions";
import StatusBadge from "@/components/ui/badges/StatusBadge";

export default function UserGroupPage() {
    // State for search filters
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('');

    // Mock data for user groups
    const userGroups: RowData[] = [
        {
            id: 1,
            name: 'เจ้าหน้าที่',
            permissions: 1,
            status: 'ใช้งาน',
            creator: 'คุปติกร ดำเนิน',
            created_at: '12/12/2567 15.24 น.'
        },
        {
            id: 2,
            name: 'ผู้ดูแลระบบ',
            permissions: 0,
            status: 'ใช้งาน',
            creator: 'คุปติกร ดำเนิน',
            created_at: '12/12/2567 15.23 น.'
        }
    ];

    // Handler for deleting user groups
    const handleDelete = (id: string | number) => {
        console.log(`Delete user group with ID: ${id}`);
        // Show confirmation dialog and handle deletion logic
        if (window.confirm('คุณต้องการลบกลุ่มผู้ใช้นี้ใช่หรือไม่?')) {
            // Delete logic here
            console.log(`Confirmed delete for ID: ${id}`);
        }
    };

    // Handler for search
    const handleSearch = () => {
        console.log('Search term:', searchTerm);
        console.log('Status filter:', statusFilter);
        // Implement actual search logic here
    };

    return (
        <div className="p-6">
            <PageBreadCrumb pageTitle="กลุ่มผู้เข้าใช้งาน" pageName={["กำหนดสิทธิ์การเข้าใช้งาน", "กลุ่มผู้เข้าใช้งาน"]} />
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                {/* Search and Filter */}
                <div className="flex justify-evenly space-y-6 gap-4 p-6 border bg-gray-50 border-gray-100 rounded-lg dark:bg-gray-800">
                    <div className="relative w-6/12">
                        <Label>ค้นหา</Label>
                        <Input
                            placeholder="ชื่อกลุ่ม"
                            type="text"
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="w-4/12">
                        <Label>สถานะ</Label>
                        <Select
                            placeholder="สถานะ"
                            options={[
                                { value: '0', label: 'ทั้งหมด' },
                                { value: '1', label: 'ใช้งาน' },
                                { value: '2', label: 'ปิด' },
                            ]}
                            onChange={(value) => setStatusFilter(value)}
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
                    <Button size="sm" variant="secondary" className="mt-6">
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
                            { id: 'name', label: 'ชื่อกลุ่ม', align: 'left', nowrap: true, sortable: true },
                            {
                                id: 'permissions',
                                label: 'กำหนดสิทธิ์การใช้งาน',
                                align: 'center',
                                sortable: false,
                                renderCell: (_, row) => (
                                    <TableActions
                                        id={row.id}
                                        permissionsHref="/permissions/user-groups/settings"
                                    />
                                )
                            },
                            {
                                id: 'status',
                                label: 'สถานะ',
                                align: 'center',
                                sortable: true,
                                renderCell: (value) => <StatusBadge status={value as string} />
                            },
                            { id: 'creator', label: 'ผู้บันทึกรายการ', align: 'left', nowrap: true, sortable: true },
                            { id: 'created_at', label: 'วันที่ดำเนินการ', align: 'center', nowrap: true, sortable: true },
                            {
                                id: 'actions',
                                label: 'ดำเนินการ',
                                align: 'center',
                                nowrap: true,
                                sortable: false,
                                renderCell: (_, row) => (
                                    <TableActions
                                        id={row.id}
                                        editHref="/permissions/user-groups/form"
                                        onDelete={(id) => handleDelete(id)}
                                    />
                                )
                            },
                        ]}
                        data={userGroups}
                    />
                </div>
            </div>
        </div>
    );
}