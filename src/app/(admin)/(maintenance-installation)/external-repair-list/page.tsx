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
import Star from '@/components/ui/badges/StarDisplay';
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import { encryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { useRouter } from 'next/navigation';
import callApi from '@/services/api';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
dayjs.extend(duration);

export default function ExternalRepairListPage() {
  const router = useRouter();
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
      company: 'xxxxxxxx',
      service_progress: 0,
      rating: 0,
      status: 'ส่งซ่อมภายนอก',
      status_detail:
        '<span style="color:red">ร้าน xxxxxxxxx</span><br/><span style="color:#0070f3">ระยะเวลาซ่อม<br/>0 วัน 2 ชม. 5 นาที</span>',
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
      company: 'xxxxxxxx',
      service_progress: 100,
      rating: 4,
      status: 'ดำเนินการเสร็จแล้ว',
      status_detail:
        '<span style="color:red">ร้าน xxxxxxxxx</span><br/><span style="color:#0070f3">ระยะเวลาซ่อม<br/>0 วัน 2 ชม. 5 นาที</span>',
    },
  ];

  const formatDateThaiTime = (dateString: string): string => {
    if (!dateString) return '';
    const date = dayjs(dateString);
    const buddhistYear = date.year() + 543;
    return `${date.format('DD/MM')}/${buddhistYear} ${date.format('HH:mm:ss')}`;
  };

  const formatRepairDuration = (time: number): string => {
    if (isNaN(time)) return '-';

    const days = Math.floor(time / 24);
    const hourWithDecimal = time % 24;

    const hours = Math.floor(hourWithDecimal);
    const minutes = Math.round((hourWithDecimal % 1) * 100); // เพราะ .3 คือ 30 นาที

    return `${days} วัน ${hours} ชม. ${minutes} นาที`;
  };

  const fetchServiceList = useCallback(async (params: any = {}) => {
    try {
      setLoading(true);
      const query = new URLSearchParams({
        page: (params.page ?? 1).toString(),
        perPage: (params.pageSize ?? 10).toString(),
        ...(params?.repairCode && { service_no: params.repairCode }),
        ...(params?.companyName && { company: params.companyName }),
        ...(params?.serviceTypeFilter && params.serviceTypeFilter !== '0' && { type: params.serviceTypeFilter }),
        ...(params?.statusFilter && params.statusFilter !== '0' && { status: params.statusFilter }),
        ...(params.startDate && { start_date: params.startDate }),
        ...(params.endDate && { end_date: params.endDate }),
      });

      const response = await callApi<{ data: any[]; total: number }>(
        `${API_BASE_URL}/v1/repair-service-records/list?${query.toString()}`
      );

      const enrichedData = response.data.map((item, index) => {
        const start = dayjs(item.start_date);
        const end = dayjs(item.end_date);
        const diff = end.diff(start, 'minute');

        let repairDuration = '';
        if (diff > 0) {
          const d = Math.floor(diff / 1440);
          const h = Math.floor((diff % 1440) / 60);
          const m = diff % 60;
          repairDuration = `${d > 0 ? d + ' วัน ' : ''}${h} ชม. ${m} นาที`;
        }

        return {
          ...item,
          id: (params.page - 1) * (params.pageSize ?? 10) + index + 1,
          service_no: `${item.ticket_no}<br/><span style="color:#0070f3"> ${item.ticket_no}-1</span>`,
          service_contact: `
        ${item.user_prefix_name ?? ''}${item.fullname ?? ''}<br/>
        ตำแหน่ง ${item.positions ?? '-'}<br/>
        <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
        <span style="color:#858585">โทร. ${item.phone ?? '-'}</span>
      `,
          result: item.result || '',
          detail: item.detail || '',
          // status_detail: item.shop_name
          //   ? `<span style="color:red">ร้าน ${item.shop_name}</span><br/><span style="color:#0070f3">ระยะเวลาซ่อม<br/>${item.repair_duration}</span>`
          //   : `<span style="color:#0070f3">ระยะเวลาซ่อม<br/>${item.repair_duration}</span>`,
          service_progress: Number(item.service_progress ?? 0),
        };
      });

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
  // Use original data with numeric IDs for display
  const externalRepairList: RowData[] = originalData;

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  const onView = (id: string | number) => {
    // If id is an encrypted string, decrypt it to get the original numeric ID
    // console.log(id)
    router.push('/external-repair-list/form/view');
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายการส่งซ่อมภายนอก"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รายการส่งซ่อมภายนอก']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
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
                id: 'ticket_no_assign',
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
                id: 'create_date',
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
                renderCell: (_, row) => {
                  const assignList = row.serviceReq_assignList;

                  if (!Array.isArray(assignList) || assignList.length === 0) {
                    return <span>-</span>;
                  }

                  return (
                    <div>
                      {assignList.map((assign: any, idx: number) => (
                        <div key={idx} className="mb-2">
                          <div className="font-medium text-gray-900">{assign.problem_detail}</div>

                          {/* bullet repair list */}
                          {Array.isArray(assign.repair_list) && assign.repair_list.length > 0 && (
                            <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                              {assign.repair_list.map((r: any, i: number) => (
                                <li key={i}>{r.repair_list_name}</li>
                              ))}
                            </ul>
                          )}

                          {/* คั่นระหว่างรายการ */}
                          {idx < assignList.length - 1 && (
                            <hr className="my-2 border-t border-gray-200" />
                          )}
                        </div>
                      ))}
                    </div>
                  );
                },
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
                id: 'assigned_date',
                label: 'วันที่เริ่ม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => formatDateThaiTime(row.assigned_date),
              },
              {
                id: 'estimate_date',
                label: 'เสร็จสิ้นภายในวันที่',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => formatDateThaiTime(row.estimate_date),
              },
              {
                id: 'company',
                label: 'บริษัท/ร้านซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => {
                  if (Array.isArray(row.supplier_list) && row.supplier_list.some((s: any) => s.supplier_id)) {
                    const supplierNames = row.supplier_list
                      .map((supplier: any) => supplier.supplier_name)
                      .join(', ');
                    return <>{supplierNames}</>;
                  }

                  return <></>;
                },
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <>
                    <StatusServiceBadge status={row.status as string} />
                    <div
                      className="mt-1"
                      dangerouslySetInnerHTML={{
                        __html: String(row.status_detail || '').replace(/\n/g, '<br />'),
                      }}
                    />
                    <div style={{ color: '#0070f3' }}>
                      ระยะเวลาซ่อม<br />
                      {formatRepairDuration(
                        typeof row.estimate_work_time === 'number' && !isNaN(row.estimate_work_time)
                          ? row.estimate_work_time
                          : 0
                      )}
                    </div>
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
                renderCell: (_, row) => (
                  <TableActions
                    id={row.serviceReq_id} // Encrypt the ID for security in URLs
                    // onView={(id) => onView(id)}
                    viewHref="/external-repair-list/form"
                    closeHref="/external-repair-list/form"
                    onPrint={(id) => handlePrint(id)}
                  />
                ),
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
