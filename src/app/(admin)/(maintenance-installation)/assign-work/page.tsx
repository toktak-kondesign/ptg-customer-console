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
import dayjs from 'dayjs';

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
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [now, setNow] = useState(dayjs());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(dayjs());
    }, 60000); // อัปเดตทุก 1 นาที

    return () => clearInterval(interval);
  }, []);
  const calculateElapsedTime = (assignedDate: string): string => {
    const now = dayjs(); // อย่าลืมกำหนด now ด้วย

    // เช็คว่ารูปแบบตรงกับ dd/MM/yyyy HH:mm และเป็น พ.ศ.
    const buddhistDateRegex = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;
    const match = assignedDate.match(buddhistDateRegex);

    let parsedDate: dayjs.Dayjs;

    if (match) {
      const [, day, month, buddhistYear, hour, minute] = match;
      const gregorianYear = parseInt(buddhistYear, 10) - 543;
      const formatted = `${day}/${month}/${gregorianYear} ${hour}:${minute}`;
      parsedDate = dayjs(formatted, 'DD/MM/YYYY HH:mm');
    } else {
      // ใช้ dayjs ตามปกติถ้าไม่ได้อยู่ในรูปแบบพิเศษ
      parsedDate = dayjs(assignedDate);
    }

    if (!parsedDate.isValid()) return '-';

    const diffInMinutes = now.diff(parsedDate, 'minute');
    const days = Math.floor(diffInMinutes / 1440);
    const hours = Math.floor((diffInMinutes % 1440) / 60);
    const minutes = diffInMinutes % 60;

    return `${days} วัน ${hours} ชม. ${minutes} นาที`;
  };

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

  const formatDateThaiTime = (dateString: string): string => {
    if (!dateString) return '';
    const date = dayjs(dateString);
    const buddhistYear = date.year() + 543;
    return `${date.format('DD/MM')}/${buddhistYear} ${date.format('HH:mm:ss')}`;
  };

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
      function parseThaiDate(thaiDateStr: string): string {
        const [date, time] = thaiDateStr.split(' ');
        const [day, month, year] = date.split('/').map(Number);
        const engYear = year - 543;
        return `${engYear}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}T${time}`;
      }

      const enrichedData = response.data.map((item, index) => {
        const start = item.start_date ? parseThaiDate(item.start_date) : null;
        const end = item.end_date ? parseThaiDate(item.end_date) : null;

        let durationText = '';
        if (start && end) {
          const startDate = new Date(start);
          const endDate = new Date(end);
          const diffMs = endDate.getTime() - startDate.getTime();
          const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
          const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
          const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
          durationText = `<span style="color:#0070f3">ระยะเวลาซ่อม<br/>${days} วัน ${hours} ชม. ${minutes} นาที</span>`;
        }

        return {
          ...item,
          id: (params.page - 1) * (params.pageSize ?? 10) + index + 1,
          ticket_no_assign: `${item.ticket_no ?? "-"}<br/><span style="color:#0070f3"> ${item.ticket_no_assign ?? ""}</span>`,
          create_date: item.create_date,
          service_contact: `
          ${item.create_by_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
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
          assigned_date: item.assigned_date || '',
          estimate_date: item.estimate_date || '',
          order_repair: item.order_repair || '',
          diagnosis: item.diagnosis || '',
          carry_out_repairs: item.carry_out_repairs || '',
          responsible_person: item.action_name || '',
          // status_detail: item.repair_duration_text
          //   ? `<span style="color:#0070f3">ระยะเวลาซ่อม<br/>${item.repair_duration_text}</span>`
          //   : '',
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
    console.log(id);
    router.push('/assign-work/form/view');
  };

  // Handler for deleting
  const handleReturnWork = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    setSelectedRecord(found || null);
    setIsOpenReturnWork(true);
  };

  const handleBreakWork = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    setSelectedRecord(found || null);
    setIsOpenBreakWork(true);
  };

  const handleCancel = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    setSelectedRecord(found || null);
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

        <p>เลขที่แจ้งซ่อม : {selectedRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedRecord?.serviceReq_date ?? '-'}</p>
        <p>ผู้ขอรับบริการ : {selectedRecord?.action_name?.replace(/<[^>]+>/g, '') ?? '-'}</p>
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

        <p>เลขที่แจ้งซ่อม : {selectedRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedRecord?.serviceReq_date ?? '-'}</p>
        <p>ผู้ขอรับบริการ : {selectedRecord?.action_name?.replace(/<[^>]+>/g, '') ?? '-'}</p>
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
                renderCell: (_, row) => formatDateThaiTime(row.create_date),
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
                      {row.assigned_date ? calculateElapsedTime(row.assigned_date) : '-'}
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
                  <ProgressBar
                    value={typeof value === 'number' && !isNaN(value) ? value : 0}
                    height="6"
                    displayText={true}
                  />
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
