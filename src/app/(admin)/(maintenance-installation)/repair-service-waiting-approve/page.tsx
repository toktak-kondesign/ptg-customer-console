'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
// import { useRouter } from 'next/navigation';
// import Swal from 'sweetalert2';
// import type { SweetAlertResult } from 'sweetalert2';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import { encryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import callApi from '@/services/api';

export default function ExternalRepairListPage() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<RowData[]>([]);
  const [filters, setFilters] = useState<any>(null);
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [refetchTrigger, setRefetchTrigger] = useState(0);

  //   const router = useRouter();
  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      service_no: '68-03-0001<br/><span style="color:#0070f3"> 68-03-0001-1</span>',
      service_items: 1,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      detail: 'xxxxxxxxx',
      result: '',
      start_date: '30/03/2568 13:25:51',
      end_date: '30/03/2568 17:25:51',
      service_progress: 50,
      responsible_person: 'นายมานะ มากมี',
      status: 'รออนุมัติพักใบงาน',
      status_detail: '<span style="color:#0070f3">ระยะเวลาซ่อม<br/>0 วัน 2 ชม. 5 นาที</span>',
    },
    {
      id: 2,
      service_no: '68-03-0002<br/><span style="color:#0070f3"> 68-03-0002-1</span>',
      service_items: 2,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      detail: 'xxxxxxxxx',
      result: 'xxxxxxxxx<br/><span style="color:red">ค่าใช้จ่าย : 5,000 บาท</span>',
      start_date: '30/03/2568 13:25:51',
      end_date: '30/03/2568 17:25:51',
      service_progress: 30,
      status: 'รออนุมัติคืนงาน',
      responsible_person: 'นายดำ มากมี',
      status_detail: '<span style="color:#0070f3">ระยะเวลาซ่อม<br/>0 วัน 2 ชม. 5 นาที</span>',
    },
  ];
  // Use original data with numeric IDs for display
  const externalRepairList: RowData[] = originalData;

  const fetchServiceList = useCallback(async (params: any = {}) => {
    try {
      setLoading(true);

      const query = new URLSearchParams({
        page: (params.page ?? 1).toString(),
        perPage: (params.pageSize ?? 10).toString(),
        ...(params.searchTerm && { search: params.searchTerm }),
        ...(params.statusFilter && { status: params.statusFilter }),
        ...(params.startDate && { startDate: params.startDate }),
        ...(params.endDate && { endDate: params.endDate }),
        ...(params.company_id && { company_id: params.company_id }),
        ...(params.part_id && { part_id: params.part_id }),
        ...(params.department_id && { department_id: params.department_id }),
        ...(params.subdepartment_id && { subdepartment_id: params.subdepartment_id }),
      });

      const response = await callApi<{ data: any[]; total: number }>(
        `${API_BASE_URL}/v1/repair-service-records/list?${query.toString()}`
      );

      const enrichedData = response.data.map((item, index) => ({
        ...item,
        id: (params.page - 1) * (params.pageSize ?? 10) + index + 1,
        service_no: `${item.ticket_no}<br/><span style="color:#0070f3"> ${item.ticket_no}-1</span>`,
        service_date: item.serviceReq_date,
        service_contact: `
          ${item.user_prefix_name ?? ''}${item.fullname ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.phone ?? '-'}</span>
        `,
        detail: item.detail || '',
        result: (() => {
          const resultText = item.result ?? '';
          const cost = item.cost_amount ?? null;
          if (cost && !isNaN(Number(cost))) {
            const formattedCost = Number(cost).toLocaleString();
            return `${resultText}<br/><span style="color:red">ค่าใช้จ่าย : ${formattedCost} บาท</span>`;
          }
          return resultText;
        })(),
        start_date: item.start_date || '',
        end_date: item.end_date || '',
        responsible_person: item.action_name || '',
        status: item.status || '',
        status_detail: item.repair_duration_text
          ? `<span style="color:#0070f3">ระยะเวลาซ่อม<br/>${item.repair_duration_text}</span>`
          : '',
        service_progress: Number(item.service_progress ?? 0),
      }));

      setData(enrichedData);
    } catch (error) {
      console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
    } finally {
      setLoading(false);
    }
  }, [refetchTrigger]);

  useEffect(() => {
    fetchServiceList({ page: 1, pageSize: 10 });
  }, []);

  const handleSearch = (filters: any) => {
    setFilters(filters);
    fetchServiceList({ ...filters, page: 1, pageSize: 10 });
  };

  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    }
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายการซ่อมรออนุมัติ"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รายการซ่อมรออนุมัติ']}
        paths={['', '']}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {/* Search and Filter */}
        {/* <SearchForm /> */}
        <SearchForm onSearch={handleSearch} />

        {/* Search and Filter */}
        {/* <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            onClick={() => router.push('/external-repair-list/form/new')}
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
        </div> */}
        <div className="mt-3">
          <DataTable
            key={refetchTrigger}
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'service_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <div
                    dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
                  />
                ),
              },
              {
                id: 'service_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'service_contact',
                label: 'ผู้ขอรับบริการ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'detail',
                label: 'รายละเอียดของปัญหาที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'result',
                label: 'ผลการดำเนินงาน',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <div
                    dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
                  />
                ),
              },
              {
                id: 'start_date',
                label: 'วันที่เริ่ม',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'end_date',
                label: 'เสร็จสิ้นภายในวันที่',
                align: 'left',
                nowrap: true,
                sortable: true,
              },

              {
                id: 'responsible_person',
                label: 'ผู้รับผิดชอบ',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (_, row) => (
                  <>
                    <StatusServiceBadge status={row.status as string} />
                    <div
                      dangerouslySetInnerHTML={{
                        __html: String(row.status_detail).replace(/\n/g, '<br />'),
                      }}
                    />
                  </>
                ),
              },
              {
                id: 'service_progress',
                label: '% งานแล้วเสร็จ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <ProgressBar value={value as number} height="6" displayText={true} />
                ),
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => {
                  const approveHref =
                    row.status === 'รออนุมัติพักใบงาน'
                      ? '/repair-service-waiting-approve/approve'
                      : row.status === 'รออนุมัติคืนงาน'
                        ? '/repair-service-waiting-approve/return-work'
                        : '';

                  return (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref="/repair-service-waiting-approve/view"
                      approveHref={approveHref}
                      onPrint={(id) => handlePrint(id)}
                    />
                  );
                },
              },
            ]}
            isLoading={loading}
            data={data}
            // data={externalRepairList}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </div>
  );
}
