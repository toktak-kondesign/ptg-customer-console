'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Swal, { SweetAlertResult } from 'sweetalert2';

import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import TableActions from '@/components/ui/table/TableActions';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import StatusBadge from '@/components/ui/badges/StatusBadge';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import callApi, { API_BASE_URL } from '@/services/api';
import Input from '@/components/form/input/InputField';
import { usePermissions } from '@/context/PermissionContext';
export interface ResponseDeviceType {
  data: DeviceType[];
  total: number;
  perPage: number;
  page: string;
}

export interface DeviceType {
  id: number;
  running_no: number;
  count_equipments: number;
  equipType_id: string;
  equipType_code: string;
  equipType_name: string;
  type_name: string;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  company_id: string;
  repair_type: string;
  user_prefix_name: any;
  user_firstName_th: any;
  user_lastName_th: any;
  action_name: string;
}

export default function DeviceTypePage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [deviceTypeData, setDeviceTypeData] = useState<DeviceType[]>([]);
  const [search, setSearch] = useState<string>('');
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  // Fetch deviceType data

  const fetchData = useCallback(
    async ({
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }: {
      page: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: 'asc' | 'desc';
    }) => {
      setLoading(true);
      const query = new URLSearchParams({
        page: page.toString(),
        perPage: pageSize.toString(),
        order: sortColumn || 'running_no',
        sort: sortDirection,
        search: search,
      });

      const response = await callApi<ResponseDeviceType>(
        `${API_BASE_URL}/v1/devicetype/list?${query.toString()}`,
      );
      const enrichedData = response.data.map((devicetype, index) => ({
        ...devicetype,
        id: (page - 1) * pageSize + index + 1,
      }));
      setDeviceTypeData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger],
  );

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: 'คุณต้องการลบประเภทอุปกรณ์นี้ใช่หรือไม่?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'ใช่, ลบเลย!',
      cancelButtonText: 'ยกเลิก',
    }).then(async (result: SweetAlertResult) => {
      if (result.isConfirmed) {
        // Delete logic here
        setLoading(true);
        const responseDeleteData = await callApi(
          `${API_BASE_URL}/v1/devicetype/delete/${id}`,
          'DELETE',
        );
        if (responseDeleteData) {
          setLoading(false);
          Swal.fire('ลบแล้ว!', 'ข้อมูลประเภทอุปกรณ์ถูกลบเรียบร้อยแล้ว', 'success');
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
        }
      }
    });
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ประเภทอุปกรณ์"
        pageName={['ตั้งค่าข้อมูลพื้นฐาน', 'ข้อมูลอุปกรณ์', 'ประเภทอุปกรณ์']}
        paths={['', '']}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {/* Search and Filter */}
        <form
          onSubmit={(e) => {
            e.preventDefault(); // ป้องกันการ reload หน้า
            setRefetchTrigger((prev) => prev + 1);
          }}
        >
          <div className="flex justify-evenly space-y-6 gap-4 px-6 py-2 border bg-gray-50 border-gray-100 rounded-lg dark:bg-gray-800">
            <div className="relative w-12/12">
              <label>ค้นหา</label>
              <Input
                placeholder="ระบุประเภทอุปกรณ์"
                type="text"
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-2/12">
              <Button
                size="sm"
                className="w-full mt-6 primary-root"
                onClick={() => setRefetchTrigger((prev) => prev + 1)}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="size-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                  />
                </svg>
                ค้นหา
              </Button>
            </div>
          </div>
        </form>
        {/* Search and Filter */}

        <div className="flex justify-end">
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              onClick={() => router.push('/device-type/form/new')}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-6"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              เพิ่มข้อมูล
            </Button>
          )}
        </div>

        <div className="mt-3">
          <DataTable
            key={refetchTrigger}
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              {
                id: 'id',
                label: 'ลำดับ',
                align: 'center',
                sortable: true,
                sortField: 'running_no',
              },
              {
                id: 'equipType_code',
                label: 'รหัสประเภทอุปกรณ์',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'equipType_name',
                label: 'ชื่อประเภทอุปกรณ์',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'type_name',
                label: 'ประเภทงานซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'count_equipments',
                label: 'จำนวนอุปกรณ์',
                align: 'right',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value: string | number) => <StatusBadge status={value.toString()} />,
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => (
                  <TableActions
                    id={row.equipType_id} // Encrypt the ID for security in URLs
                    editHref={update_p ? '/device-type/form' : undefined}
                    onDelete={delete_p ? (id) => handleDelete(id) : undefined}
                  />
                ),
              },
            ]}
            data={deviceTypeData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="id"
            defaultSortDirection="desc"
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
