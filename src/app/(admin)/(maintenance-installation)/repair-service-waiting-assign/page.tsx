'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusExternalRepairBadge';
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import SearchForm from './searchForm';
import callApi from '@/services/api';
import dayjs from 'dayjs';

export default function ServiceTypePage() {
  const [filters, setFilters] = useState<any>({});
  const [data, setData] = useState<RowData[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [isOpenReturn, setIsOpenReturn] = useState<boolean>(false);
  const [comment, setComment] = useState('');
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

  const fetchServiceListold = async (params?: any) => {
    try {
      setLoading(true);
      const query = new URLSearchParams({
        ...params,
        ...(params?.searchTerm && { search: params.searchTerm }),
        ...(params?.statusFilter && { status: params.statusFilter }),
        ...(params?.dateRange && {
          startDate: params.dateRange.startDate,
          endDate: params.dateRange.endDate,
        })
      });

      const response = await callApi<{
        data: any[];
        total: number;
      }>(
        `${API_BASE_URL}/v1/repair-service-records/list?${query.toString()}`
      );
      console.log('response', response);


      // setData(response.data || []);
    } catch (error) {
      console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDateThaiTime = (dateString: string): string => {
    if (!dateString) return '';
    const date = dayjs(dateString);
    const buddhistYear = date.year() + 543;
    return `${date.format('DD/MM')}/${buddhistYear} ${date.format('HH:mm:ss')}`;
  };

  const fetchServiceList = useCallback(async (params: any = {}) => {
    setLoading(true);
    try {
      const merged = { ...filters, ...params };
      const query = new URLSearchParams({
        page: (merged.page ?? 1).toString(),
        perPage: (merged.pageSize ?? 10).toString(),
        ...(merged.searchTerm && { search: merged.searchTerm }),
        ...(merged.statusFilter && { serviceStatus_id: merged.statusFilter }),
        ...(merged.serviceTypeFilter && { type: merged.serviceTypeFilter }),
        ...(merged.startDate && { startDate: merged.startDate }),
        ...(merged.endDate && { endDate: merged.endDate }),
        ...(merged.company_id && { company_id: merged.company_id }),
        ...(merged.part_id && { part_id: merged.part_id }),
        ...(merged.department_id && { department_id: merged.department_id }),
        ...(merged.subdepartment_id && { subdepartment_id: merged.subdepartment_id }),
      });

      const response = await callApi<{
        data: any[];
        total: number;
      }>(`${API_BASE_URL}/v1/repair-service-records/list?${query.toString()}`);
      console.log('response', response);

      const enrichedData = response.data.map((item, index) => ({
        ...item,
        id: (params.page - 1) * (params.pageSize ?? 10) + index + 1,
        ticket_no: `${item.ticket_no}`,
        serviceReq_date: item.serviceReq_date,
        // ${item.user_prefix_name ?? ''}
        action_name: `
          ${item.action_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
        `,
        service_items: item.service_items || '',
        result: (() => {
          const resultText = item.result ?? '';
          const cost = item.cost_amount ?? null;
          if (cost && !isNaN(Number(cost))) {
            const formattedCost = Number(cost).toLocaleString();
            return `${resultText}<br/><span style="color:red">ค่าใช้จ่าย : ${formattedCost} บาท</span>`;
          }
          return resultText;
        })(),
        status: item.status || '',
        service_progress: Number(item.service_progress ?? 0),
      }));

      setData(enrichedData);
      setTotalCount(response.total);
    } catch (error) {
      console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
    } finally {
      setLoading(false);
    }
  }, [filters, refetchTrigger]);

  const handleSearch = (newFilters: any) => {
    setFilters(newFilters);
    fetchServiceList({ page: 1, pageSize: 10, ...newFilters });
  };
  // const handleSearch = (filters: any) => {
  //   setFilters(filters);
  //   fetchServiceList(filters);
  // };
  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      service_no: '68-03-0001',
      service_items: 2,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      service_progress: 0,
      status: 'รอมอบหมายงานช่าง',
    },
    {
      id: 2,
      service_no: '68-03-0001',
      service_items: 1,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      service_progress: 0,
      status: 'รอมอบหมายงานช่าง',
    },
  ];
  // Use original data with numeric IDs for display
  const serviceReccords: RowData[] = originalData;

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  // Handler for deleting
  const handleCancel = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    setSelectedRecord(found || null);
    setIsOpenCancel(true);
  };

  const handleReturn = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    setSelectedRecord(found || null);
    setIsOpenReturn(true);
  };

  return (
    <div className="p-4">
      <Modal
        isOpen={isOpenCancel}
        onClose={() => setIsOpenCancel(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ยกเลิกรายการแจ้งซ่อม
        </h4>

        <p>เลขที่แจ้งซ่อม : {selectedRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedRecord?.serviceReq_date ?? '-'}</p>
        <p>ผู้ขอรับบริการ : {selectedRecord?.action_name?.replace(/<[^>]+>/g, '') ?? '-'}</p>
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการยกเลิก..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={() => setIsOpenCancel(false)}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={() => setIsOpenCancel(false)}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <Modal
        isOpen={isOpenReturn}
        onClose={() => setIsOpenReturn(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ส่งกลับรายการแจ้งซ่อม
        </h4>

        <p>เลขที่แจ้งซ่อม : {selectedRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedRecord?.serviceReq_date ?? '-'}</p>
        <p>ผู้ขอรับบริการ : {selectedRecord?.action_name?.replace(/<[^>]+>/g, '') ?? '-'}</p>
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการส่งกลับ..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={() => setIsOpenCancel(false)}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={() => setIsOpenCancel(false)}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <PageBreadCrumb
        pageTitle="รอมอบหมายงานช่าง"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รอมอบหมายงานช่าง']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}

        <SearchForm onSearch={handleSearch} />
        {/* Search and Filter */}
        <div className="mt-3">
          <DataTable
            key={refetchTrigger}
            className="w-full text-sm"
            id="user-groups-tables"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'ticket_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'serviceReq_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => formatDateThaiTime(row.serviceReq_date),
              },
              {
                id: 'action_name',
                label: 'ผู้ขอรับบริการ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'service_items',
                label: 'จำนวนรายการ',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => {
                  const val = Number(row.service_items);
                  return isNaN(val) ? 0 : val;
                }
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                // renderCell: (value) => {
                //   // <StatusServiceBadge status={value as string} />
                //   return value;
                // },
                renderCell: (_, row) => (
                  <>
                    {row.status && <StatusServiceBadge status={row.status as string} />}
                    <div
                      dangerouslySetInnerHTML={{
                        __html: String(row.status_detail || '').replace(/\n/g, '<br />'),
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
                renderCell: (_, row) => (
                  <TableActions
                    id={row.serviceReq_id} // Encrypt the ID for security in URLs
                    viewHref="/repair-service-waiting-assign/form"
                    assignHref="/repair-service-waiting-assign/form"
                    repairOutsideHref="/repair-service-waiting-assign/repair-outside"
                    onPrint={(id) => handlePrint(id)}
                    onReturn={(id) => handleReturn(id)}
                    onCancel={(id) => handleCancel(id)}
                  />
                ),
              },
            ]}
            // data={originalData}
            data={data}
            hasPagination={true}
            onFetchData={fetchServiceList}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="id"
            defaultSortDirection="desc"
          // data={serviceReccords}
          // initialPageSize={10}   
          />
        </div>
      </div>
    </div>
  );
}
