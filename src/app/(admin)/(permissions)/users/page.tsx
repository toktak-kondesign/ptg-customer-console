'use client';
import * as React from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable, { RowData } from "@/components/ui/table/DataTable";
import TableActions from "@/components/ui/table/TableActions";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import Button from "@/components/ui/button/Button";
import { useRouter } from "next/navigation";


import SearchForm from "./form";


export default function UserStaffPage() {
    const router = useRouter();

    // State for search filters
    //const [searchTerm, setSearchTerm] = useState<string>('');
    //const [statusFilter, setStatusFilter] = useState<string>('');

    const originalData = [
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

    // Use original data with numeric IDs for display
    const userGroups: RowData[] = originalData;

    return (
        <div className="p-6">
            <PageBreadCrumb
                pageTitle="รายชื่อผู้เข้าใช้งาน"
                pageName={[
                    "กำหนดสิทธิ์การเข้าใช้งาน",
                    "รายชื่อผู้เข้าใช้งาน"
                ]}
                paths={[
                    '',
                    '/user-groups'
                ]}
            />

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
                <SearchForm />
            </div>

            <div className="mt-3">
                <div className="flex justify-end">
                    <Button
                        size="sm"
                        variant="secondary"
                        className="mt-6"
                        onClick={() => router.push('/user-groups/form/new')}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        เพิ่มข้อมูล
                    </Button>
                </div>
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
                            /* renderCell: (_, row) => (
                                <TableActions
                                    id={encryptId(row.id)} // Encrypt the ID for security in URLs
                                    permissionsHref="/user-groups/settings"
                                />
                            )*/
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
                            /*  renderCell: (_, row) => (
                                  <TableActions
                                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                                      editHref="/user-groups/form"
                                      onDelete={(id) => handleDelete(id)}
                                  />
                              )*/
                        },
                    ]}
                    data={userGroups}
                    hasPagination={true}
                    initialPageSize={1}
                    pageSizeOptions={[10, 25, 50, 100]}
                />
            </div>
        </div>
    );
}