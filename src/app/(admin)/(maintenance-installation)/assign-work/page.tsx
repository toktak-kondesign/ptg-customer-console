'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import Star from '@/components/ui/badges/StarDisplay';
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import { encryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/ui/modal';
import callApi from '@/services/api';

export default function ExternalRepairListPage() {
  const router = useRouter();
  const [isOpenReturnWork, setIsOpenReturnWork] = useState<boolean>(false);
  const [isOpenBreakWork, setIsOpenBreakWork] = useState<boolean>(false);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [comment, setComment] = useState('');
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
      rating: 0,
      status: 'อยู่ระหว่างดำเนินการ',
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
      result: 'xxxxxxxxx',
      start_date: '30/03/2568 13:25:51',
      end_date: '30/03/2568 17:25:51',

      service_progress: 100,
      rating: 4,
      status: 'ดำเนินการเสร็จแล้ว',
      status_detail: '<span style="color:#0070f3">ระยะเวลาซ่อม<br/>0 วัน 2 ชม. 5 นาที</span>',
    },
    {
      id: 3,
      service_no: '68-03-0002<br/><span style="color:#0070f3"> 68-03-0002-1</span>',
      service_items: 2,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      detail: 'xxxxxxxxx',
      result: '',
      start_date: '30/03/2568 13:25:51',
      end_date: '30/03/2568 17:25:51',

      service_progress: 0,
      rating: 0,
      status: 'รออนุมัติคืนงาน',
      status_detail: '<span style="color:#0070f3">ระยะเวลาซ่อม<br/>0 วัน 2 ชม. 5 นาที</span>',
    },
  ];

  const fetchServiceList = useCallback(async (params: any = {}) => {
    try {
      setLoading(true);

      const query = new URLSearchParams({
        page: (params.page ?? 1).toString(),
        perPage: (params.pageSize ?? 10).toString(),
        ...(params?.repairCode && { repair_code: params.repairCode }),
        ...(params?.companyName && { company: params.companyName }),
        ...(params?.serviceTypeFilter && { service_type: params.serviceTypeFilter }),
        ...(params?.statusFilter && { status: params.statusFilter }),
        ...(params?.startDate && { start_date: params.startDate }),
        ...(params?.endDate && { end_date: params.endDate }),

      });

      const response = await callApi<{ data: any[]; total: number }>(
        `${API_BASE_URL}/v1/repair-service-records/list?${query.toString()}`
      );

      const enrichedData = response.data.map((item, index) => ({
        ...item,
        id: (params.page - 1) * (params.pageSize ?? 10) + index + 1,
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
    console.log(id);
    router.push('/assign-work/form/view');
  };

  // Handler for deleting
  const handleReturnWork = (id: string | number) => {
    setIsOpenReturnWork(true);
  };

  const handleBreakWork = (id: string | number) => {
    setIsOpenBreakWork(true);
  };

  const handleCancel = (id: string | number) => {
    setIsOpenCancel(true);
  };

  return (
    <div className="p-4">
      <Modal
        isOpen={isOpenReturnWork}
        onClose={() => setIsOpenReturnWork(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          คืนงานรายการแจ้งซ่อม
        </h4>

        <p>เลขที่แจ้งซ่อม : XXXXX</p>
        <p>วันที่แจ้ง : XXXXXXXXXX</p>
        <p>ผู้ขอรับบริการ : XXXXXXXXXXXXX</p>
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการคืนงาน..."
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
        isOpen={isOpenBreakWork}
        onClose={() => setIsOpenBreakWork(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ขอพักใบงานรายการแจ้งซ่อม
        </h4>

        <p>เลขที่แจ้งซ่อม : XXXXX</p>
        <p>วันที่แจ้ง : XXXXXXXXXX</p>
        <p>ผู้ขอรับบริการ : XXXXXXXXXXXXX</p>
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการขอพักใบงาน..."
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
        pageTitle="งานที่ได้รับมอบหมาย"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'งานที่ได้รับมอบหมาย']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        {/* <SearchForm /> */}
        <SearchForm onSearch={handleSearch} />
        {/* Search and Filter */}
        {/* <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            onClick={() => router.push('/assign-work/form/new')}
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
                    {row.status === 'ดำเนินการเสร็จแล้ว' && <Star rating={row.rating} />}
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
                    id={encryptId(row.id)} // Encrypt the ID for security in URLs
                    onView={(id) => onView(id)}
                    closeHref="/assign-work/close-work"
                    onReturnWork={(id) => handleReturnWork(id)}
                    onBreakWork={(id) => handleBreakWork(id)}
                    onPrint={(id) => handlePrint(id)}
                  />
                ),
              },
            ]}
            isLoading={loading}
            // data={data}
            data={externalRepairList}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </div>
  );
}
