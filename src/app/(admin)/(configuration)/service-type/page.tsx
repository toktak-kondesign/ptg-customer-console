'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Swal, { SweetAlertResult } from 'sweetalert2';

import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import TableActions from '@/components/ui/table/TableActions';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import StatusBadge from '@/components/ui/badges/StatusBadge';
import callApi from '@/services/api';
import Input from '@/components/form/input/InputField';
import Image from 'next/image';
import { usePermissions } from '@/context/PermissionContext';
import { API_BASE_URL } from '@/services/api';

export interface ResponseServiceType {
  data: ServiceType[];
  total: number;
  perPage: number;
  page: string;
}

export interface ServiceType {
  id: number;
  running_no: number;
  count_equipments: number;
  repair_type_id: string;
  type_name: string;
  image_name: string | File | undefined | null;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  is_delete: number;
  delete_date: any;
  delete_by: any;
  company_id: string;
  user_prefix_name: any;
  user_firstName_th: any;
  user_lastName_th: any;
  action_name: string;
}

type ImageValue = string | File | undefined | null;

export default function ServiceTypePage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [serviceTypeData, setServiceTypeData] = useState<ServiceType[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  function ImagePreview({ value }: { value: ImageValue }) {
    const [src, setSrc] = useState<string>('/images/no-image.png');

    useEffect(() => {
      if (value instanceof File) {
        const url = URL.createObjectURL(value);
        setSrc(url);
        return () => URL.revokeObjectURL(url);
      } else if (typeof value === 'string' && value.trim().length > 0) {
        const trimmedValue = value.trim();

        if (isValidUrl(trimmedValue)) {
          setSrc(trimmedValue); // URL เต็ม
        } else {
          const encodedPath = trimmedValue.split('/').map(encodeURIComponent).join('/');
          setSrc(`${API_BASE_URL}/${encodedPath}`); // path ในระบบ
        }
      } else {
        setSrc('/images/no-image.png');
      }
    }, [value]);

    function isValidUrl(str: string): boolean {
      return /^https?:\/\//i.test(str);
    }

    console.log('src', src);

    return (
      <Image
        src={src}
        alt="Service Type Image"
        width={64}
        height={64}
        className="object-cover rounded-md"
      />
    );
  }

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
        order: sortColumn || '',
        sort: sortDirection,
        search: search,
        status: statusFilter,
      });

      const response = await callApi<ResponseServiceType>(
        `${API_BASE_URL}/v1/servicetype/list?${query.toString()}`,
      );
      console.log(`response`, response);

      const enrichedData = response.data.map((servicetype, index) => ({
        ...servicetype,
        id: (page - 1) * pageSize + index + 1,
      }));
      setServiceTypeData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger],
  );

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: 'คุณต้องการลบประเภทซ่อมนี้ใช่หรือไม่?',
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
          `${API_BASE_URL}/v1/servicetype/delete/${id}`,
          'DELETE',
        );
        if (responseDeleteData) {
          setLoading(false);
          Swal.fire('ลบแล้ว!', 'ข้อมูลประเภทซ่อมถูกลบเรียบร้อยแล้ว', 'success');
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
        }
      }
    });
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ประเภทงานซ่อม"
        pageName={['ตั้งค่าข้อมูลพื้นฐาน', 'ประเภทงานซ่อม']}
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
            <div className="relative w-6/12">
              <label>ค้นหา</label>
              <Input
                placeholder="ระบุประเภทงานซ่อม"
                type="text"
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-4/12">
              <label>สถานะ</label>
              <select
                id="seach_status"
                name="seach_status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
              >
                <option value="">ทั้งหมด</option>
                <option value="0">ใช้งาน</option>
                <option value="1">ปิด</option>
              </select>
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
              onClick={() => router.push('/service-type/form/new')}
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
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'image_name',
                label: 'รูปภาพ',
                align: 'left',
                nowrap: true,
                sortable: false,
                renderCell: (value) => (
                  <div className="w-16 h-16 relative">
                    <ImagePreview value={typeof value === 'number' ? '' : value} />
                  </div>
                ),
              },
              {
                id: 'type_name',
                label: 'ประเภทงานซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: value }} />,
              },
              {
                id: 'count_equipments',
                label: 'จำนวนอุปกรณ์',
                align: 'right',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: value }} />,
              },
              {
                id: 'list',
                label: 'รายการซ่อมบำรุง',
                align: 'center',
                sortable: false,
                renderCell: (_, row) => (
                  <TableActions
                    id={row.repair_type_id} // Encrypt the ID for security in URLs
                    listHref="/service-type/list"
                  />
                ),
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
                    id={row.repair_type_id} // Encrypt the ID for security in URLs
                    editHref={update_p ? '/service-type/form' : undefined}
                    onDelete={delete_p ? (id) => handleDelete(id) : undefined}
                  />
                ),
              },
            ]}
            data={serviceTypeData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
