'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from "@/components/ui/badges/StatusServiceBadge";
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import SearchForm from './searchForm';
import callApi, { API_BASE_URL } from '@/services/api';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/th';
import Swal from 'sweetalert2';
import { useAuth } from '@/context/auth/AuthContext';
import Star from "@/components/ui/badges/StarDisplay";
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';
import { create } from 'domain';
import "dayjs/locale/th";

dayjs.extend(buddhistEra);
dayjs.locale("th");

const DATA_TABLE_ID = 'user-groups-tables';

export default function ServiceTypePage() {
  dayjs.extend(buddhistEra);
  dayjs.extend(customParseFormat);
  dayjs.locale('th');

  const [filters, setFilters] = useState<any>({});
  const [data, setData] = useState<RowData[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [isOpenReturn, setIsOpenReturn] = useState<boolean>(false);
  const [commentCancel, setCommentCancel] = useState('');
  const [commentReturn, setCommentReturn] = useState('');
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [isPickAssignOpen, setIsPickAssignOpen] = useState<boolean>(false);
  const [pendingRecord, setPendingRecord] = useState<RowData | null>(null);
  const [chosenAssign, setChosenAssign] = useState<any>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedAssign, setSelectedAssign] = useState(null);

  const formatDateThai = (dateString?: string) => {
    if (!dateString) return "-";
    return dayjs(dateString).format("DD/MM/BBBB HH:mm") + " น.";
  };


  const { user } = useAuth();
  const pathname = usePathname();

  const clearTableSavedState = () => {
    if (typeof window === 'undefined') return;
    const stateKey = `datatable_${DATA_TABLE_ID}_${(pathname || '').replace(/\//g, '_')}_state`;
    sessionStorage.removeItem(stateKey);
  };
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
      // setData(response.data || []);
    } catch (error) {
      console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
    } finally {
      setLoading(false);
    }
  };

  dayjs.extend(buddhistEra);
  dayjs.extend(customParseFormat);
  dayjs.locale('th');

  function parseThaiDate(thaiDateString: string, isEndDate = false): string {
    const date = dayjs(thaiDateString, 'D MMMM BBBB', 'th');
    if (!date.isValid()) return '';
    return date.format(`YYYY-MM-DD ${isEndDate ? '23:59:59' : '00:00:00'}`);
  }

  const formatDateThaiTime = (dateString: string): string => {
    if (!dateString) return '';
    const date = dayjs(dateString);
    const buddhistYear = date.year() + 543;
    return `${date.format('DD/MM')}/${buddhistYear} ${date.format('HH:mm:ss')}`;
  };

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
    setLoading(true);
    try {
      const merged = { ...filters, ...extraFilters };
      const query = new URLSearchParams({
        page: page.toString(),
        perPage: pageSize.toString(),
        order: sortColumn || '',
        sort: sortDirection,
        ...(merged.searchTerm && { search: merged.searchTerm }),
        // ...(merged.statusFilter && { serviceStatus_id: merged.statusFilter }),
        ...(merged.serviceTypeFilter && { service_type: merged.serviceTypeFilter }),
        ...(merged.startDate && {
          create_date_start: parseThaiDate(merged.startDate),
        }),
        ...(merged.endDate && {
          create_date_end: parseThaiDate(merged.endDate, true), // <-- ส่ง true เพื่อใช้เวลา 23:59:59
        }),
        ...(merged.company_id && { company_id: merged.company_id }),
        ...(merged.part_id && { part_id: merged.part_id }),
        ...(merged.department_id && { department_id: merged.department_id }),
        ...(merged.subdepartment_id && { subdepartment_id: merged.subdepartment_id }),
      });

      const response = await callApi<{
        data: any[];
        total: number;
      }>(`${API_BASE_URL}/v1/repair-service-records/listData?${query.toString()}&serviceStatus_id=2&includes_services=1`);

      const enrichedData = response.data.map((item, idx) => ({
        ...item,
        id: (page - 1) * pageSize + idx + 1,
        ticket_no: `${item.ticket_no}`,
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
    clearTableSavedState();
    setFilters(newFilters);
    setRefetchTrigger((prev) => prev + 1);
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
  // const handlePrint = (id: string | number) => {
  //   const found = data.find((item) => item.serviceReq_id === id);
  //   setSelectedRecord(found || null);
  //   setIsOpenPrint(true);
  //   console.log('HANDLE PRINT CLICKED :::', id);
  // };
  const handlePrint = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    if (!found) return;

    const hasAssign =
      Array.isArray((found as any).serviceReqAssignData) &&
      (found as any).serviceReqAssignData.length > 0;

    if (hasAssign) {
      // เปิด modal ให้เลือกรายการ ticket_no_assign ก่อน
      setPendingRecord(found);
      setIsPickAssignOpen(true);
    } else {
      // ทำงานเดิม ใช้ ticket_no
      setChosenAssign(null);
      setSelectedRecord(found || null);
      // setIsOpenPrint(true);
      setIsPrintModalOpen(true);
    }
  };

  const proceedPrintWithAssign = (assign: any) => {
    if (!pendingRecord) return;
    const a = JSON.parse(JSON.stringify(assign));

    const merged = {
      ...pendingRecord,
      ticket_no_assign: a?.ticket_no_assign,
      ticket_no: (pendingRecord as any)?.ticket_no,
      assigned_date: a?.assigned_date || (pendingRecord as any)?.assigned_date,
      estimate_date: a?.estimate_date || (pendingRecord as any)?.estimate_date,
      serviceReq_assignList: a?.serviceReq_assignList || [],
      diagnosis: a?.diagnosis ?? (pendingRecord as any)?.diagnosis,
      carry_out_repairs: a?.carry_out_repairs ?? (pendingRecord as any)?.carry_out_repairs,
      serviceReqAssign_id: a?.serviceReqAssign_id,
    };

    setChosenAssign(a);
    setSelectedRecord(merged as any);
    // setIsPickAssignOpen(false);
    // setIsOpenPrint(true);
    setSelectedAssign(assign);
    setIsPrintModalOpen(true)
  };

  // Handler for deleting
  const handleCancel = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    setSelectedRecord(found || null);
    setIsOpenCancel(true);
  };
  const handleSubmitCancel = async () => {
    if (!selectedRecord) return;

    try {
      const payload = {
        serviceReq_id: selectedRecord.serviceReq_id,
        cancel_date_date: dayjs().format("YYYY-MM-DD HH:mm"),
        cancel_reason: commentCancel,
        cancel_date_by: user?.running_no
      };

      await callApi(`${API_BASE_URL}/v1/repair-service-waiting-records/assign-cancel`, "POST", payload);


      Swal.fire('สำเร็จ', 'ยกเลิกรายการเรียบร้อยแล้ว', 'success');

      setIsOpenCancel(false);
      setCommentCancel('');
      setSelectedRecord(null);

      // รีเฟรชตาราง
      fetchServiceList();
    } catch (error) {
      console.error("ยกเลิกรายการล้มเหลว", error);
      Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถยกเลิกรายการได้', 'error');
    }
  };


  const handleReturn = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    setSelectedRecord(found || null);
    setIsOpenReturn(true);
  };
  const handleSubmitReturn = async () => {
    if (!selectedRecord) return;

    try {
      const payload = {
        serviceReq_id: selectedRecord.serviceReq_id,
        send_back_date: dayjs().format("YYYY-MM-DD HH:mm"),
        send_back_reason: commentReturn,
        send_back_by: user?.running_no
      };

      await callApi(`${API_BASE_URL}/v1/repair-service-waiting-records/assign-back`, "POST", payload);

      Swal.fire('สำเร็จ', 'ส่งกลับรายการเรียบร้อยแล้ว', 'success');

      setIsOpenReturn(false);
      setCommentReturn('');
      setSelectedRecord(null);

      fetchServiceList();
    } catch (error) {
      console.error("ส่งกลับรายการล้มเหลว", error);
      Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถส่งกลับรายการได้', 'error');
    }
  };

  const closeCancelModal = () => {
    setIsOpenCancel(false);
    setCommentCancel('');
    setSelectedRecord(null);
  };
  const closeReturnModal = () => {
    setIsOpenReturn(false);
    setCommentReturn('');
    setSelectedRecord(null);
  };

  return (
    <div className="p-4">

      <Modal
        isOpen={isPickAssignOpen}
        onClose={() => {
          setIsPickAssignOpen(false);
          setPendingRecord(null);
        }}
        className="max-w-[480px] p-5 lg:p-8"
      >
        <h4 className="mb-4 text-lg font-medium text-gray-800 dark:text-white/90">
          เลขที่แจ้งซ่อม {pendingRecord?.ticket_no}
        </h4>

        <div className="space-y-2">
          {Array.isArray((pendingRecord as any)?.serviceReqAssignData) &&
            (pendingRecord as any)?.serviceReqAssignData.map((assign: any) => (
              <button
                key={assign?.serviceReqAssign_id}
                type="button"
                title={assign?.ticket_no_assign}
                onClick={() => proceedPrintWithAssign(assign)}
                className="w-full rounded-md border px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                <div className="font-medium">
                  {assign?.ticket_no_assign || '-'}
                </div>
                <div className="text-xs text-gray-500">
                  วันที่มอบหมาย: {formatDateThai(assign?.assigned_date) ?? '-'}
                </div>
                <div className="text-xs text-gray-500">
                  ประเมินเสร็จ: {formatDateThai(assign?.estimate_date) ?? '-'}
                </div>
                {assign?.finish_date && (
                  <div className="text-xs text-gray-500">
                    เสร็จสิ้นภายในวันที่ {formatDateThai(assign?.finish_date) ?? '-'}
                  </div>
                )}
              </button>
            ))}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setIsPickAssignOpen(false);
              setPendingRecord(null);
            }}
            className="rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ปิด
          </button>
        </div>
      </Modal>

      <PrintModal_V2
        key={
          (selectedRecord as any)?.ticket_no_assign
          || (selectedRecord as any)?.ticket_no
          || 'no-ticket'
        }
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={{
          section1: {
            type: (selectedRecord as any)?.ticket_no_assign ? 2 : 1,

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

            // ใช้ ticket_no_assign ถ้ามี ไม่งั้น fallback ไป ticket_no เดิม
            ticket_no: (selectedRecord as any)?.ticket_no_assign
              ? (selectedRecord as any).ticket_no_assign
              : (selectedRecord as any)?.ticket_no || '-',

            // เก็บช่องนี้ไว้เผื่อ Template ภายใน PrintModal_V2 ต้องการแยกแสดง
            ticket_no_assign: (selectedRecord as any)?.ticket_no_assign || '-',
            ticket_no_assign_origin: (selectedRecord as any)?.ticket_no_assign || null,

            ticket_no_assign_alt: (selectedRecord as any)?.ticket_no_assign || undefined,

            // วันเวลาจาก assignment ถ้ามี (จะถูก set ตอน proceedPrintWithAssign)
            assigned_date: (selectedRecord as any)?.assigned_date || selectedRecord?.assigned_date || '-',
            estimate_date: (selectedRecord as any)?.estimate_date || selectedRecord?.estimate_date || '-',

            status: selectedRecord?.status || '-',

            // รายการงาน แทนที่ด้วยของ assignment ที่เลือกถ้ามี
            serviceReq_assignList: Array.isArray((selectedRecord as any)?.serviceReq_assignList)
              ? (selectedRecord as any).serviceReq_assignList
              : [],

            diagnosis: (selectedRecord as any)?.diagnosis ?? selectedRecord?.diagnosis ?? '-',
            carry_out_repairs: (selectedRecord as any)?.carry_out_repairs ?? selectedRecord?.carry_out_repairs ?? '-',

            serviceReq_date: selectedRecord?.serviceReq_date || '-',
            staff_list: Array.isArray((selectedRecord as any)?.staff_list)
              ? (selectedRecord as any).staff_list.map((staff: any) => `${staff.firstName_th} ${staff.lastName_th}`)
              : [],
            logoUrl: "/images/logo/logo.png",
          },
          section2: data,
        }}
      />

      <Modal
        isOpen={isOpenCancel}
        // onClose={() => setIsOpenCancel(false)}
        onClose={closeCancelModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ยกเลิกรายการแจ้งซ่อม
        </h4>

        <p>เลขที่แจ้งซ่อม : {selectedRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedRecord?.create_date ? `${selectedRecord.create_date} น.` : '-'}</p>

        {selectedRecord?.action_name ? (() => {
          const raw = selectedRecord.action_name.trim();
          const cleaned = raw.replace(/\n/g, '').replace(/\s\s+/g, ' ').trim();

          const nameMatch = cleaned.match(/^(.*?)<br\s*\/?>/i);
          const positionMatch = cleaned.match(/ตำแหน่ง\s(.*?)<br\s*\/?>/i);
          const departmentMatch = cleaned.match(/แผนก\s(.*?)<\/span>/i);
          const phoneMatch = cleaned.match(/โทร\.\s(.*?)<\/span>/i);

          return (
            <>
              <p>ผู้ขอรับบริการ : {nameMatch?.[1]?.trim() || '-'}</p>
              <p>ตำแหน่ง : {positionMatch?.[1]?.trim() || '-'}</p>
              <p>แผนก : {departmentMatch?.[1]?.trim() || '-'}</p>
              <p>โทร : {phoneMatch?.[1]?.trim() || '-'}</p>
            </>
          );
        })() : <p>ผู้ขอรับบริการ : -</p>}

        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการยกเลิกเพื่อบันทึกรายการ..."
          value={commentCancel}
          onChange={(e) => setCommentCancel(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={handleSubmitCancel}
            disabled={!commentCancel.trim()}
            className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition 
              ${!commentCancel.trim()
                ? 'bg-gray-400 cursor-not-allowed text-white'
                : 'bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 text-white'}
  `}
          >
            บันทึก
          </button>
          <button
            type="button"
            // onClick={() => setIsOpenCancel(false)}
            onClick={closeCancelModal}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <Modal
        isOpen={isOpenReturn}
        // onClose={() => setIsOpenReturn(false)}
        onClose={closeReturnModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ส่งกลับรายการแจ้งซ่อม
        </h4>

        <p>เลขที่แจ้งซ่อม : {selectedRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedRecord?.create_date ? `${selectedRecord.create_date} น.` : '-'}</p>

        {selectedRecord?.action_name ? (() => {
          const raw = selectedRecord.action_name.trim();
          const cleaned = raw.replace(/\n/g, '').replace(/\s\s+/g, ' ').trim();

          const nameMatch = cleaned.match(/^(.*?)<br\s*\/?>/i);
          const positionMatch = cleaned.match(/ตำแหน่ง\s(.*?)<br\s*\/?>/i);
          const departmentMatch = cleaned.match(/แผนก\s(.*?)<\/span>/i);
          const phoneMatch = cleaned.match(/โทร\.\s(.*?)<\/span>/i);

          return (
            <>
              <p>ผู้ขอรับบริการ : {nameMatch?.[1]?.trim() || '-'}</p>
              <p>ตำแหน่ง : {positionMatch?.[1]?.trim() || '-'}</p>
              <p>แผนก : {departmentMatch?.[1]?.trim() || '-'}</p>
              <p>โทร : {phoneMatch?.[1]?.trim() || '-'}</p>
            </>
          );
        })() : <p>ผู้ขอรับบริการ : -</p>}

        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการส่งกลับเพื่อบันทึกรายการ..."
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
            // onClick={() => setIsOpenReturn(false)}
            onClick={closeReturnModal}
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
            id={DATA_TABLE_ID}
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'ticket_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => (
                  <a
                    href={`/repair-service-waiting-assign/form/${row.serviceReq_id}?mode=view&type=undefined&no=`} // Adjust URL as needed
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#0d6efd", textDecoration: "underline" }}
                  >
                    {value}
                  </a>
                ),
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
                id: 'action_name',
                label: 'ผู้ขอรับบริการ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'detail',
                label: 'รายละเอียด',
                align: 'left',
                width: '200px',
                sortable: true,
                renderCell: (_: any, row: RowData) => {
                  // รองรับทั้งโครงสร้างใหม่และเก่า
                  const list =
                    (Array.isArray((row as any).serviceReq_assignList) && (row as any).serviceReq_assignList.length > 0
                      ? (row as any).serviceReq_assignList
                      : Array.isArray((row as any).serviceReqList)
                        ? (row as any).serviceReqList
                        : []) as any[];

                  if (!Array.isArray(list) || list.length === 0) {
                    return <span>-</span>;
                  }

                  return (
                    <div
                      style={{ minWidth: 200, maxWidth: 360, width: 360 }}
                      className="whitespace-normal break-words"
                    >
                      {list.map((item: any, idx: number) => {
                        // map ฟิลด์ให้ยืดหยุ่นกับตัวพิมพ์เล็ก/ใหญ่ และชื่อเดิม
                        const vehicle = item.xVehicleID_c ?? item.xvehicleid_c ?? '';
                        const equip = item.EquipDescription ?? item.equipDescription ?? '';
                        const problem = item.problem_detail ?? item.problemDetail ?? '';
                        const repairs = Array.isArray(item.repair_list) ? item.repair_list : [];

                        return (
                          <div key={item.serviceReqList_id ?? item.serviceReq_assignList_id ?? idx} className="mb-2">
                            <div className="font-medium text-gray-900">
                              {vehicle}{vehicle && equip ? ' | ' : ''}{equip}&nbsp;{row.isPM == 0 && (
                      <span className="inline-flex items-center rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700 ring-1 ring-inset ring-violet-300">
                        PM
                      </span>
                    )}{item.FileData.length > 0 ? (
                                <svg className="w-4 h-4 ml-2 inline-block text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                                </svg>
                              ) : ''}
                            </div>

                            {problem && <div className="text-gray-900">{problem}</div>}

                            {/* bullet repair list */}
                            {repairs.length > 0 && (
                              <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                                {repairs.map((r: any, i: number) => (
                                  <li key={r.repair_list_id ?? i}>{r.repair_list_name}</li>
                                ))}
                              </ul>
                            )}

                            {/* คั่นระหว่างรายการ */}
                            {idx < list.length - 1 && <hr className="my-2 border-t border-gray-200" />}
                          </div>
                        );
                      })}
                    </div>
                  );
                },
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
                nowrap: true,
                sortable: true,
                // renderCell: (value) => {
                //   // <StatusServiceBadge status={value as string} />
                //   return value;
                // },
                // renderCell: (_, row) => (
                //   <>
                //     {row.status && <StatusServiceBadge status={row.status as string} />}
                //     <div
                //       dangerouslySetInnerHTML={{
                //         __html: String(row.status_detail || '').replace(/\n/g, '<br />'),
                //       }}
                //     />
                //   </>
                // ),
                renderCell: (value, row: RowData) => (
                  <>
                    {value ? (
                      <StatusServiceBadge status={value.toString()} />
                    ) : (
                      ""
                    )}
                    <br />
                    {row.is_assessment ? (
                      <Star rating={row.assessment_star} />
                    ) : (
                      ""
                    )}
                  </>
                ),
              },
              {
                id: 'percen',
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
                    id={row.serviceReq_id} // Encrypt the ID for security in URLs
                    viewHref="/repair-service-waiting-assign/form"
                    assignHref="/repair-service-waiting-assign/form"
                    // repairOutsideHref="/repair-service-waiting-assign/repair-outside"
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
            defaultSortColumn="create_date"
            defaultSortDirection="desc"
            stateSave={true}
            stateDuration={0}
          // data={serviceReccords}
          // initialPageSize={10}   
          />
        </div>
      </div>
    </div>
  );
}
