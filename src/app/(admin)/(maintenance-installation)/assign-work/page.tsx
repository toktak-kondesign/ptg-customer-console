'use client';
import * as React from 'react';
import { useState, useEffect, useCallback, Suspense, useRef } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import Star from '@/components/ui/badges/StarDisplay';
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import { encryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { useRouter, useSearchParams } from 'next/navigation';
import { Modal } from '@/components/ui/modal';
import callApi, { API_BASE_URL } from '@/services/api';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import { useAuth } from '@/context/auth/AuthContext';
import Swal, { SweetAlertResult } from 'sweetalert2';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { calculateElapsedTimeWithOverdue } from '@/utils/timeUtils';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';

dayjs.extend(customParseFormat);

dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale('th');

interface FilterData {
  searchTerm?: string;
  serviceTypeFilter?: string;
  statusFilter?: string;
  startDate?: string;
  endDate?: string;
  company_id?: string;
  part_id?: string;
  department_id?: string;
  subdepartment_id?: string;
}

const SearchParamsHandler = ({ onFiltersChange }: { onFiltersChange: (f: FilterData) => void; }) => {
  const searchParams = useSearchParams();
  const appliedRef = React.useRef(false);

  useEffect(() => {
    if (appliedRef.current) return; // กันยิงซ้ำ
    const urlStatus = searchParams?.get('status');
    if (urlStatus && urlStatus !== '') {
      onFiltersChange({ statusFilter: urlStatus });
      appliedRef.current = true;
    }
  }, [searchParams, onFiltersChange]);

  return null;
};

function parseThaiDate(thaiDateString: string, isEndDate = false): string {
  const date = dayjs(thaiDateString, 'D MMMM BBBB', 'th');
  if (!date.isValid()) return '';
  return date.format(`YYYY-MM-DD ${isEndDate ? '23:59:59' : '00:00:00'}`);
}


export default function ExternalRepairListPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [isOpenReturnWork, setIsOpenReturnWork] = useState<boolean>(false);
  const [isOpenBreakWork, setIsOpenBreakWork] = useState<boolean>(false);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [comment, setComment] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<RowData[]>([]);

  // Default status filter
  const defaultStatusFilter = '3,4,6,7,8,9,11,12';

  // Filters state with default value - will be updated by SearchParamsHandler
  const [filters, setFilters] = useState<FilterData>({ statusFilter: defaultStatusFilter });
  // const filtersRef = useRef<FilterData>({ statusFilter: defaultStatusFilter });
  const fetchServiceListRef = useRef<any>(null);

  // Callback function to handle filter changes from URL params
  const handleFiltersChange = useCallback((newFilters: FilterData) => {
    setFilters((prev: FilterData) => {
      const updated = { ...prev, ...newFilters };
      return updated;
    });
  }, []);

  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  // const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [now, setNow] = useState(dayjs());
  const [commentReturn, setCommentReturn] = useState('');
  const [commentStartWork, setCommentStartWork] = useState('');
  const [suspendRemarkId, setSuspendRemarkId] = useState(2)
  const [isOpenStartWork, setIsOpenStartWork] = useState<boolean>(false);
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(dayjs());
    }, 60000); // อัปเดตทุก 1 นาที

    return () => clearInterval(interval);
  }, []);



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

  useEffect(() => {
    if (user?.running_no) {
      // Get status from URL query parameter
      const urlParams = new URLSearchParams(window.location.search);
      const statusFromUrl = urlParams.get('status');
      const initialStatusFilter = statusFromUrl || defaultStatusFilter;

      setFilters({ statusFilter: initialStatusFilter }); // กำหนด filters เริ่มต้นตาม URL parameter
    }
  }, [user?.running_no]);

  const lastRequestId = useRef(0);

  const fetchServiceList = useCallback(async ({
    page = 1,
    pageSize = 10,
    sortColumn = 'create_date',
    sortDirection = 'desc',
    ...extraFilters
  }: {
    page?: number;
    pageSize?: number;
    sortColumn?: string | null;
    sortDirection?: 'asc' | 'desc';
    [key: string]: any;
  } = {}) => {
    if (!user?.running_no) return;
    const reqId = ++lastRequestId.current;
    setLoading(true);
    try {
      const merged = { ...filters, ...extraFilters }
      const query = new URLSearchParams({
        page: page.toString(),
        perPage: pageSize.toString(),
        order: sortColumn || '',
        sort: sortDirection,
        ...(merged.searchTerm && { search: merged.searchTerm }),
        ...(merged.statusFilter && { status: merged.statusFilter }),
        ...(merged.serviceTypeFilter && { service_type: merged.serviceTypeFilter }),
        ...(merged.startDate && { create_date_start: parseThaiDate(merged.startDate) }),
        ...(merged.endDate && { create_date_end: parseThaiDate(merged.endDate, true) }),
        ...(merged.company_id && { company_id: merged.company_id }),
        ...(merged.part_id && { part_id: merged.part_id }),
        ...(merged.department_id && { department_id: merged.department_id }),
        ...(merged.subdepartment_id && { subdepartment_id: merged.subdepartment_id }),
        staff_id: user.running_no.toString(),
        is_assign_work: '1',
      });

      const response = await callApi<{ data: any[]; total: number }>(
        `${API_BASE_URL}/v1/repair-service-assign-records/list?${query.toString()}`
      );

      if (reqId !== lastRequestId.current) return;

      const enrichedData = response.data.map((item, idx) => ({
        ...item,
        id: (page - 1) * pageSize + idx + 1,
        ticket_no: item.ticket_no,
        ticket_no_assign: item.ticket_no_assign,
        create_date: item.create_date,
        service_contact: `
          ${item.create_by_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
        `,
        detail: item.detail || '',
        solution_detail: (() => {
          const resultText = item.solution_detail ?? '';
          const cost = item.expenses ?? "";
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
        service_progress: Number(item.service_progress ?? 0),
      }));
      setData(enrichedData);
      setTotalCount(response.total);
    } catch (error) {
      console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
    } finally {
      if (reqId === lastRequestId.current) setLoading(false);
    }
  }, [user?.running_no, filters]);

  // อัปเดต fetchServiceListRef เมื่อ fetchServiceList ถูกสร้าง
  useEffect(() => {
    fetchServiceListRef.current = fetchServiceList;
  }, [fetchServiceList]);

  // อัปเดต filtersRef เมื่อ filters เปลี่ยน
  // useEffect(() => {
  //   console.log('Updating filtersRef.current:', filters);
  //   filtersRef.current = filters;
  // }, [filters]);

  // เรียก fetchServiceList เมื่อ filters เปลี่ยน
  useEffect(() => {
    if (user?.running_no && fetchServiceListRef.current) {
      fetchServiceListRef.current({ page: 1, pageSize: 10, ...filters });
    }
  }, [user?.running_no, JSON.stringify(filters)]);

  // useEffect(() => {
  //   fetchServiceList({ page: 1, pageSize: 10 ,...newFilters});
  // }, []);

  const handleSearch = (newFilters: any) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  // Use original data with numeric IDs for display
  const externalRepairList: RowData[] = originalData;

  // Handler for print
  const handlePrint = (row: RowData) => {
    setSelectedRecord(row);
    setIsOpenPrint(true);
  };

  const onView = (id: string | number) => {
    // If id is an encrypted string, decrypt it to get the original numeric ID
    console.log(id);
    router.push('/assign-work/form/view');
  };

  // Handler for deleting
  const handleReturnWork = (id: string | number) => {
    const found = data.find((item) => item.serviceReqAssign_id === id);
    setSelectedRecord(found || null);
    setIsOpenReturnWork(true);
  };

  const handleBreakWork = (id: string | number) => {
    const found = data.find((item) => item.serviceReqAssign_id === id);
    setSelectedRecord(found || null);
    setIsOpenBreakWork(true);
  };

  const handleCancel = (id: string | number) => {
    const found = data.find((item) => item.serviceReqAssign_id === id);
    setSelectedRecord(found || null);
    setIsOpenCancel(true);
  };
  const handleSubmitReturn = async () => {
    if (!selectedRecord) return;

    try {
      const payload = {
        serviceReqAssign_id: selectedRecord.serviceReqAssign_id,
        reject_reason: commentReturn,
        // send_back_by: user?.running_no
      };

      await callApi(`${API_BASE_URL}/v1/repair-service-assign-records/return-repair`, "POST", payload);

      Swal.fire('สำเร็จ', ' คืนงานรายการแจ้งซ่อมเรียบร้อยแล้ว', 'success');

      setIsOpenReturnWork(false);
      setCommentReturn('');
      setSelectedRecord(null);

      if (fetchServiceListRef.current) {
        fetchServiceListRef.current({ page: 1, pageSize: 10, ...filters });
      }
    } catch (error) {
      console.error(" คืนงานรายการแจ้งซ่อมล้มเหลว", error);
      Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถ คืนงานรายการแจ้งซ่อมได้', 'error');
    }
  };

  const closeReturnModal = () => {
    setIsOpenReturnWork(false);
    setCommentReturn('');
    setSelectedRecord(null);
  };

  const handleStopWork = async (id: string | number) => {
    const found = data.find((item) => item.serviceReqAssign_id === id);
    setSelectedRecord(found || null);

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
        const payload = {
          serviceReqAssign_id: found?.serviceReqAssign_id,
        };

        const response = await callApi<any>(
          `${API_BASE_URL}/v1/repair-service-assign-records/continue`,
          'POST',
          payload
        );

        if (response?.status === true) {
          Swal.fire({
            icon: 'success',
            title: 'สำเร็จ!',
            text: 'ใบงานถูกนำกลับมาทำงานต่อเรียบร้อยแล้ว',
            timer: 1500,
            showConfirmButton: false,
          });
          fetchServiceList({ ...filters, page: 1, pageSize: 10 });
        } else {
          throw new Error(response?.message || 'ไม่สามารถดำเนินการได้');
        }
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: 'ไม่สามารถดำเนินการได้',
        });
      }
    }
  };

  const handleStartWork = (id: string | number) => {
    const found = data.find((item) => item.serviceReqAssign_id === id);
    setSelectedRecord(found || null);
    setIsOpenStartWork(true); (true);
  };

  const handleSubmitStartWork = async () => {
    if (!selectedRecord) return;

    try {
      const payload = {
        serviceReqAssign_id: selectedRecord.serviceReqAssign_id,
        suspend_StartDate: dayjs().format("YYYY-MM-DD HH:mm"),
        suspend_remark: commentStartWork,
        suspend_remark_id: suspendRemarkId
      };

      await callApi(`${API_BASE_URL}/v1/repair-service-assign-records/pause-repair`, "POST", payload);


      Swal.fire('สำเร็จ', 'บันทึกพักใบงานเรียบร้อยแล้ว', 'success');

      setIsOpenStartWork(false);
      setCommentStartWork('');
      setSelectedRecord(null);

      // รีเฟรชตาราง
      if (fetchServiceListRef.current) {
        fetchServiceListRef.current({ page: 1, pageSize: 10, ...filters });
      }
    } catch (error) {
      console.error("บันทึกพักใบงานล้มเหลว", error);
      Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถบันทึกพักใบงานได้', 'error');
    }
  };

  const closelStartWorkModal = () => {
    setIsOpenStartWork(false);
    setCommentStartWork('');
    setSelectedRecord(null);
  };

  return (
    <div className="p-4">
      <Suspense fallback={null}>
        <SearchParamsHandler onFiltersChange={handleFiltersChange} />
      </Suspense>

      <PrintModal_V2
        isOpen={isOpenPrint}
        onClose={() => setIsOpenPrint(false)}
        data={{
          section1: {
            id: selectedRecord?.serviceReq_id,
            create_date: selectedRecord?.create_date
              ? selectedRecord.create_date.split(' ')[0]
              : '-',
            create_time: selectedRecord?.create_date
              ? selectedRecord.create_date.split(' ')[1] || '-'
              : '-',
            username: selectedRecord?.create_by_name || '-',
            user_code: selectedRecord?.empCode || '-',
            position: selectedRecord?.positions || '-',
            part_name: selectedRecord?.part_name || '-',
            department: selectedRecord?.department_name || '-',
            phone: selectedRecord?.user_phone || '-',
            ticket_no: selectedRecord?.ticket_no || '-',
            ticket_no_assign: selectedRecord?.ticket_no_assign || '-',
            assigned_date: selectedRecord?.assigned_date || '-',
            estimate_date: selectedRecord?.estimate_date || '-',
            status: selectedRecord?.status || '-',
            serviceReq_assignList: selectedRecord?.serviceReq_assignList || [],
            diagnosis: selectedRecord?.diagnosis || '-',
            carry_out_repairs: selectedRecord?.carry_out_repairs || '-',
            serviceReq_date: selectedRecord?.serviceReq_date || '-',
            staff_list: Array.isArray(selectedRecord?.staff_list)
              ? selectedRecord.staff_list.map((staff: any) => `${staff.firstName_th} ${staff.lastName_th}`)
              : [],
            logoUrl: "/images/logo/logo.png",
          },
          section2: data,
        }}
      />
      <Modal
        isOpen={isOpenReturnWork}
        onClose={closeReturnModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          คืนงานรายการแจ้งซ่อม
        </h4>

        {selectedRecord?.ticket_no_assign ? (
          <p>
            เลขที่แจ้งซ่อม :&nbsp;
            <span
              dangerouslySetInnerHTML={{
                __html: selectedRecord.ticket_no_assign.replace(
                  /<[^>]+>/g,
                  '' // ลบ tag ก่อน
                ).replace(
                  /(JR\d{10})\s(JR\d{10}-\d+)/,
                  (_: any, normal: any, highlighted: any) => `${normal} <span style="color:#0070f3">${highlighted}</span>`
                )
              }}
            />
          </p>
        ) : (
          <p>เลขที่แจ้งซ่อม : -</p>
        )}
        <p>วันที่แจ้ง : {selectedRecord?.create_date ? `${selectedRecord.create_date} น.` : '-'}</p>
        {selectedRecord?.create_by_name ? (() => {
          return (
            <>
              <p>ผู้ขอรับบริการ : {selectedRecord.create_by_name || '-'}</p>
              <p>ตำแหน่ง : {selectedRecord.positions || '-'}</p>
              <p>แผนก : {selectedRecord.department_name || '-'}</p>
              <p>โทร : {selectedRecord.user_phone || '-'}</p>
            </>
          );
        })() : <p>ผู้ขอรับบริการ : -</p>}
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการคืนงาน..."
          value={commentReturn}
          onChange={(e) => setCommentReturn(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={handleSubmitReturn}
            disabled={!commentReturn.trim()}
            className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition 
              ${!commentReturn.trim()
                ? 'bg-gray-400 cursor-not-allowed text-white'
                : 'bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 text-white'}
  `}
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={closeReturnModal}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <Modal
        isOpen={isOpenStartWork}
        onClose={closelStartWorkModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ขอพักใบงานรายการแจ้งซ่อม
        </h4>

        {selectedRecord?.ticket_no_assign ? (
          <p>
            เลขที่แจ้งซ่อม :&nbsp;
            <span
              dangerouslySetInnerHTML={{
                __html: selectedRecord.ticket_no_assign.replace(
                  /<[^>]+>/g,
                  '' // ลบ tag ก่อน
                ).replace(
                  /(JR\d{10})\s(JR\d{10}-\d+)/,
                  (_: any, normal: any, highlighted: any) => `${normal} <span style="color:#0070f3">${highlighted}</span>`
                )
              }}
            />
          </p>
        ) : (
          <p>เลขที่แจ้งซ่อม : -</p>
        )}
        <p>วันที่แจ้ง : {selectedRecord?.create_date ? `${selectedRecord.create_date} น.` : '-'}</p>
        {selectedRecord?.create_by_name ? (() => {
          return (
            <>
              <p>ผู้ขอรับบริการ : {selectedRecord.create_by_name || '-'}</p>
              <p>ตำแหน่ง : {selectedRecord.positions || '-'}</p>
              <p>แผนก : {selectedRecord.department_name || '-'}</p>
              <p>โทร : {selectedRecord.user_phone || '-'}</p>
              <p>อื่น ๆ , เบิกอะไหล่ </p>


              <div className="flex items-center ">
                <label className=" ">
                  เหตุผล :<span className="text-red-500"> </span>
                </label>

                <label className=" mr-2 cursor-pointer">
                  <input
                    type="radio"
                    className="mr-2 "
                    name="status"
                    id="statusOpen"
                    value={1}
                    required
                    checked={suspendRemarkId === 1}
                    onChange={() => setSuspendRemarkId(1)}
                  />
                  เบิกอะไหล่</label>

                <label className=" cursor-pointer">
                  <input
                    type="radio"
                    className="mr-2"
                    name="status"
                    id="statusOff"
                    value={2}
                    required
                    checked={suspendRemarkId === 2}
                    onChange={() => setSuspendRemarkId(2)}
                  />
                  อื่น ๆ</label>
              </div>

            </>
          );
        })() : <p>ผู้ขอรับบริการ : -</p>}
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ขอพักใบงานเพื่อบันทึกรายการ..."
          value={commentStartWork}
          onChange={(e) => setCommentStartWork(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={handleSubmitStartWork}
            disabled={!commentStartWork.trim()}
            className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition 
              ${!commentStartWork.trim()
                ? 'bg-gray-400 cursor-not-allowed text-white'
                : 'bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 text-white'}
  `}
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={closelStartWorkModal}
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
        <SearchForm onSearch={handleSearch} initialFilters={filters} />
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
            // key={refetchTrigger}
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
                renderCell: (_, row) => (
                  <div style={{ lineHeight: '1.2', margin: 0, padding: 0 }}>
                    <a
                      href={`/assign-work/form/${row.serviceReqAssign_id}?mode=view&type=internal&no=${row.ticket_no_assign}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        textDecoration: 'underline',
                        color: '#0070f3',
                        display: 'inline-block',
                        lineHeight: '1.2',
                        margin: 0,
                        padding: 0,
                      }}
                    >
                      {row.ticket_no ?? '-'}
                    </a>
                    <br />
                    <span style={{ color: '#0070f3', lineHeight: '1.2', display: 'inline-block', margin: 0, padding: 0 }}>
                      {row.ticket_no_assign ?? ''}
                    </span>
                  </div>
                )
              },
              {
                id: 'create_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p>{value && `${value} น.`}</p>,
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
                width: '200px',
                sortable: true,
                renderCell: (_, row) => {
                  const assignList = row.serviceReq_assignList;

                  if (!Array.isArray(assignList) || assignList.length === 0) {
                    return <span>-</span>;
                  }

                  return (
                    <div style={{ minWidth: 200, maxWidth: 360, width: 360 }} className="whitespace-normal break-words">
                      {assignList.map((assign: any, idx: number) => (
                        <div key={idx} className="mb-2">
                          <div className="font-medium text-gray-900">
                            {assign.xVehicleID_c} | {assign.EquipDescription}&nbsp;
                            {assign.FileData.length > 0 ? (
                              <svg className="w-4 h-4 ml-2 inline-block text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                              </svg>
                            ) : ''}
                          </div>
                          {assign.problem_detail ? (
                            <Tooltip
                              side="top"
                              content={
                                <div className="max-w-xs whitespace-normal text-sm" style={{ wordBreak: 'break-word' }}>
                                  {assign.problem_detail}
                                </div>
                              }
                            >
                              <div className="line-clamp-4 cursor-help text-gray-900" style={{ wordBreak: 'break-word' }}>
                                {assign.problem_detail}
                              </div>
                            </Tooltip>
                          ) : (
                            <div className="text-gray-900">-</div>
                          )}

                          {/* bullet repair list */}
                          {Array.isArray(assign.repair_list) && assign.repair_list.length > 0 && (
                            <Tooltip
                              side="top"
                              content={
                                <ul className="max-w-xs list-disc whitespace-normal pl-4 text-sm" style={{ wordBreak: 'break-word' }}>
                                  {assign.repair_list.map((r: any, i: number) => (
                                    <li key={i}>{r.repair_list_name}</li>
                                  ))}
                                </ul>
                              }
                            >
                              <ul className="line-clamp-4 cursor-help list-disc pl-5 mt-1 text-sm text-gray-700">
                                {assign.repair_list.map((r: any, i: number) => (
                                  <li key={i}>{r.repair_list_name}</li>
                                ))}
                              </ul>
                            </Tooltip>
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
                id: 'solution_detail',
                label: 'ผลการดำเนินงาน',
                align: 'left',
                width: '200px',
                sortable: true,
                renderCell: (value) => (
                  <div style={{ minWidth: 200, maxWidth: 360, width: 360 }} className="whitespace-normal break-words"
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
                renderCell: (value) => <p>{value && `${value} น.`}</p>,
              },
              {
                id: 'estimate_date',
                label: 'เสร็จสิ้นภายในวันที่',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p>{value && `${value} น.`}</p>,
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => {
                  const { label, isOverdue } = calculateElapsedTimeWithOverdue(row as any);
                  return (
                    <>
                      {value ? (
                        <StatusServiceBadge status={value.toString()} />
                      ) : (
                        ""
                      )}
                      <div style={{ color: '#0070f3' }}>
                        ระยะเวลาซ่อม<br />
                        {label}
                        {isOverdue && (
                          <span style={{ color: 'red', marginLeft: 4 }} title="เกินเวลาที่ประเมินไว้">
                            ⏰
                          </span>
                        )}
                      </div>
                      {row.is_assessment ? (
                        <Star rating={row.assessment_star} />
                      ) : (
                        ""
                      )}
                    </>
                  );
                },
              },
              {
                id: 'percen',
                label: '% งานแล้วเสร็จ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <ProgressBar
                    value={row.status === 'ดำเนินการเสร็จแล้ว' ? 100 : 0}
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
                renderCell: (_, row) => {
                  const raw = String(row.ticket_no_assign ?? '');

                  return (
                    <TableActions
                      id={row.serviceReqAssign_id} // Encrypt the ID for security in URLs
                      // onView={(id) => onView(id)}
                      viewHref="/assign-work/form"
                      viewType={{
                        type: Array.isArray(row.supplier_list) && row.supplier_list.length > 0 ? 'external' : 'internal',
                      }}
                      viewNo={raw}
                      closeHref={
                        row.status === 'รออนุมัติพักใบงาน' || row.status === 'รออนุมัติปิดใบแจ้งซ่อม' ||
                          row.status === 'รออนุมัติคืนงาน' || row.status === 'ดำเนินการเสร็จแล้ว'
                          || row.status === 'คืนงาน'
                          ? undefined :
                          "/assign-work/close-work"}
                      closeType={{
                        type: Array.isArray(row.supplier_list) && row.supplier_list.length > 0 ? 'external' : 'internal',
                      }}
                      closeNo={raw}
                      onReturnWork={
                        row.status === 'รออนุมัติพักใบงาน' || row.status === 'รออนุมัติปิดใบแจ้งซ่อม' ||
                          row.status === 'รออนุมัติคืนงาน' || row.status === 'ดำเนินการเสร็จแล้ว'
                          || row.status === 'คืนงาน'
                          ? undefined
                          : (id) => {
                            handleReturnWork(id);
                          }
                        // (id) => handleReturnWork(id)
                      }
                      // onBreakWork={(id) => handleBreakWork(id)}
                      onStartWork={
                        row.status === 'รออนุมัติพักใบงาน' || row.status === 'รออนุมัติปิดใบแจ้งซ่อม' ||
                          row.status === 'รออนุมัติคืนงาน' || row.status === 'ดำเนินการเสร็จแล้ว' || row.status === 'พักใบงาน'
                          || row.status === 'คืนงาน'
                          ? undefined
                          : (id) => {
                            setSelectedRecord(row);
                            handleStartWork(id);
                          }
                      }
                      onStopWork={
                        row.status === 'รออนุมัติพักใบงาน' || row.status === 'รออนุมัติปิดใบแจ้งซ่อม' ||
                          row.status === 'รออนุมัติคืนงาน' || row.status === 'ดำเนินการเสร็จแล้ว' || row.status === 'คืนงาน'
                          ? undefined
                          : row.status === 'พักใบงาน'
                            ? (id) => {
                              setSelectedRecord(row);
                              handleStopWork(id);
                            }
                            : undefined
                      }
                      onPrint={() => handlePrint(row)}
                      // requestSparePartsHref="/assign-work/spare-parts"
                      onRequestSpareParts={() => {
                        // กำหนด URL และค่าที่จะส่งไปได้อย่างอิสระตรงนี้เลยครับ
                        router.push(`/assign-work/spare-parts/${row.ticket_no_assign}`)
                      }}
                      // isShowRequestSparePart={row.serviceStatus_id === 3 && user?.group_level === 5}
                      isShowRequestSparePart={row.serviceStatus_id === 3}
                    />
                  )
                }
              },
            ]}
            isLoading={loading}
            data={data}
            // data={externalRepairList}
            totalCount={totalCount}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
            onFetchData={fetchServiceList}
            defaultSortColumn="create_date"
            defaultSortDirection="desc"
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
