'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import { encryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { Modal } from '@/components/ui/modal';
import Swal, { SweetAlertResult } from 'sweetalert2';
import callApi from '@/services/api';

export default function ExternalRepairListPage() {
  const [isOpenStartWork, setIsOpenStartWork] = useState<boolean>(false);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<RowData[]>([]);
  const [filters, setFilters] = useState<any>(null);
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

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
      order_repair: 'xxxxxxxxx',
      results: 'xxxxx',
      service_progress: 0,
      responsible_person: 'นายมานะ มากมี',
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
      result: 'xxxxxxxxx<br/><span style="color:red">ค่าใช้จ่าย : 5,000 บาท</span>',
      start_date: '30/03/2568 13:25:51',
      end_date: '30/03/2568 17:25:51',
      order_repair: 'xxxxxxxxxxxxx',
      results: 'xxxxxxxxxxxx',
      service_progress: 100,
      status: 'ดำเนินการเสร็จแล้ว',
      responsible_person: 'นายดำ มากมี',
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
      result: 'xxxxxxxxx<br/><span style="color:red">ค่าใช้จ่าย : 5,000 บาท</span>',
      start_date: '30/03/2568 13:25:51',
      end_date: '30/03/2568 17:25:51',
      order_repair: 'xxxxxxxxxxxxxxx',
      results: 'xxxxxxxxxxxxx',
      service_progress: 100,
      status: 'พักใบงาน',
      responsible_person: 'นายมานะ มากมี',
      status_detail: '<span style="color:#0070f3">ระยะเวลาซ่อม<br/>0 วัน 2 ชม. 5 นาที</span>',
    },
  ];

  const fetchServiceList = useCallback(async (params: any = {}) => {
    try {
      setLoading(true);

      const query = new URLSearchParams({
        page: (params.page ?? 1).toString(),
        perPage: (params.pageSize ?? 10).toString(),
        ...(params.searchTerm && { search: params.searchTerm }),
        ...(params.statusFilter && { status: params.statusFilter }),
        ...(params.serviceTypeFilter && { service_type: params.serviceTypeFilter }),
        ...(params.startDate && { start_date: params.startDate }),
        ...(params.endDate && { end_date: params.endDate }),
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
        order_repair: item.order_repair || '',
        results: item.results || '',
        service_progress: Number(item.service_progress ?? 0),
        responsible_person: item.action_name || '',
        status: item.status || '',
        status_detail: item.repair_duration_text
          ? `<span style="color:#0070f3">ระยะเวลาซ่อม<br/>${item.repair_duration_text}</span>`
          : '',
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

  const handleStartWork = (id: string | number) => {
    setIsOpenStartWork(true);
  };

  const handleStopWork = async (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    console.log(found, " found record for id:", id);

    const result: SweetAlertResult = await Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: 'คุณต้องการยกเลิกการพักใบงานนี้ใช่หรือไม่?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#f00',
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก',
    });

    if (result.isConfirmed) {
      try {
        const response = await callApi<any>(
          `${API_BASE_URL}/v1/repair-service-records/unpause/${id}`,
          'POST'
        );

        if (response?.result === 'success') {
          Swal.fire({
            icon: 'success',
            title: 'สำเร็จ!',
            text: 'ใบงานถูกนำกลับมาทำงานต่อเรียบร้อยแล้ว',
            timer: 1500,
            showConfirmButton: false,
          });
          setRefetchTrigger((prev) => prev + 1);
          fetchServiceList({ ...filters, page: 1, pageSize: 10 });
        } else {
          throw new Error(response?.message || 'ไม่สามารถดำเนินการได้');
        }
      } catch (error) {
        console.error('Error stopping work:', error);
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: 'ไม่สามารถดำเนินการได้',
        });
      }
    }
  };

  return (
    <div className="p-4">
      <Modal
        isOpen={isOpenStartWork}
        onClose={() => setIsOpenStartWork(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          บันทึกพักใบงาน
        </h4>

        <p>เลขที่แจ้งซ่อม : {selectedRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedRecord?.serviceReq_date ?? '-'}</p>
        <p>ผู้ขอรับบริการ : {selectedRecord?.action_name?.replace(/<[^>]+>/g, '') ?? '-'}</p>

        {/* <p>ระบุเหตุผลที่ขอพักใบงาน </p> */}
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ขอพักใบงาน..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={() => setIsOpenStartWork(false)}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={() => setIsOpenStartWork(false)}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <PageBreadCrumb
        pageTitle="รายการซ่อมส่งงานช่าง"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รายการซ่อมส่งงานช่าง']}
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
                id: 'results',
                label: 'ผลการวินิฉัย',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'order_repair',
                label: 'คำสั่งให้ดำเนินการซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'action_name',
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
                renderCell: (_, row) => (
                  <TableActions
                    id={row.serviceReq_id} // Encrypt the ID for security in URLs
                    viewHref="/external-repair-list/form"
                    onStartWork={
                      row.status === 'พักใบงาน' ? undefined : (id) => handleStartWork(id)
                    }
                    onStopWork={
                      row.status === 'พักใบงาน' ? (id) => handleStopWork(id) : undefined}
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
