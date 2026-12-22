'use client';
import * as React from 'react';
import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
// import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId, decryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { Modal } from '@/components/ui/modal';
import TextArea from 'antd/es/input/TextArea';
import { FaPaperclip } from 'react-icons/fa';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import callApi, { API_BASE_URL } from '@/services/api';
import Swal from 'sweetalert2';
import { getServiceStatusByRunningNo } from '@/components/pj/constant';
import { formatDateTimeThai } from '@/utils/dateTimeFormatUtils';
import ConstructPrintModal from '@/components/pdf/ConstructPrintModal';


// Interface for API response
interface RepairRequestResponse {
  total: number;
  perPage: string;
  page: string;
  data: any[];
}

// Interface for search parameters
interface SearchParams {
  includes_list?: number;
  ticket_no?: string;
  perPage?: number;
  page?: number;
  status?: number;
  start_date?: string;
  end_date?: string;
  project_id?: string;
}

export default function RepairRequestApprovePage() {
  const router = useRouter();
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [comment, setComment] = useState("");
  const [activeRow, setActiveRow] = useState<RowData | null>(null);
  const [cancelId, setCancelId] = useState<string | number | null>(null);

  // API states
  const [repairRequestData, setRepairRequestData] = useState<RowData[]>([]);
  const [rawData, setRawData] = useState<any[]>([]); // เก็บ raw data จาก API สำหรับ print
  const [selectedRecord, setSelectedRecord] = useState<any>({} as any);
  const [selectedPrintRecord, setSelectedPrintRecord] = useState<any>(null); // สำหรับ print modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [pendingRecord, setPendingRecord] = useState<RowData | null>(null);
  const [isPickAssignOpen, setIsPickAssignOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [searchParams, setSearchParams] = useState<SearchParams>({
    includes_list: 1,
    perPage: 10,
    page: 1,
    status: 1
  });

  // Original data from API (with numeric IDs) - fallback data
  // const originalData = [
  //   {
  //     id: 1,
  //     service_no: 'JR6803300001',
  //     service_items: 1,
  //     service_date: '30/03/2568 10:25:51',
  //     service_contact:
  //       'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
  //     problem: (
  //       <div className="text-start">
  //         <span className="text-cyan-600" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
  //           MT630601124 | อาคารโรงโม่ 3 <FaPaperclip />
  //         </span>
  //         <div className="text-gray-700">โครงการ : ติดตั้งระบบความปลอดภัย</div>
  //         <Tooltip
  //           content={
  //             <div className="text-sm">
  //               Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
  //             </div>
  //           }
  //           side="top"
  //         >
  //           <p className="min-w-sm max-w-sm text-sm text-gray-400 line-clamp-3 text-start overflow-hidden cursor-help" style={{ wordBreak: 'break-word' }}>
  //             Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
  //           </p>
  //         </Tooltip>
  //       </div>
  //     ),
  //     repair_location: 'อาคารโรงโม่ 3 นาพรุ',
  //     approver: '',
  //     status: 'รออนุมัติเปิดใบแจ้งซ่อม',
  //   },
  //   {
  //     id: 2,
  //     service_no: 'JR6803300002',
  //     service_items: 1,
  //     service_date: '30/03/2568 10:25:51',
  //     service_contact:
  //       'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',

  //     problem: (
  //       <div className="text-start">
  //         <span className="text-cyan-600" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
  //           MT630601124 | อาคารโรงโม่ 3 <FaPaperclip />
  //         </span>
  //         <div className="text-gray-700">โครงการ : ติดตั้งระบบความปลอดภัย</div>
  //         <Tooltip
  //           content={
  //             <div className="text-sm">
  //               Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
  //             </div>
  //           }
  //           side="top"
  //         >
  //           <p className="min-w-sm max-w-sm text-sm text-gray-400 line-clamp-3 text-start overflow-hidden cursor-help" style={{ wordBreak: 'break-word' }}>
  //             Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
  //           </p>
  //         </Tooltip>
  //       </div>
  //     ),
  //     repair_location: 'อาคารโรงโม่ 3 นาพรุ',
  //     approver: 'นายผู้จัดการฝ่าย<br /><span style="color:#858585;font-size:12px">วันที่ 31/03/2568<br />10:25:51<span><br />',
  //     status: 'รอผู้จัดการฝ่ายอำนวยการอนุมัติ',
  //   },
  // ];

  // Function to fetch repair request data from API (for DataTableApi)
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
      setError(null);

      try {
        const orderField = sortColumn || 'running_no';
        // Force desc when sorting by running_no
        const sortDir = orderField === 'running_no' ? 'desc' : (sortDirection || 'desc');

        const queryParams = new URLSearchParams({
          page: page.toString(),
          perPage: pageSize.toString(),
          order: orderField,
          sort: sortDir,
          includes_list: '1',
        });

        // Add search params
        if (searchParams.ticket_no) queryParams.append('ticket_no', searchParams.ticket_no);
        if (searchParams.status) queryParams.append('status', String(searchParams.status));
        if (searchParams.start_date) queryParams.append('start_date', searchParams.start_date);
        if (searchParams.end_date) queryParams.append('end_date', searchParams.end_date);
        if (searchParams.project_id) queryParams.append('project_id', searchParams.project_id);
        queryParams.append('page_name', 'repair-request-approve');
        const url = `/v1/brc/management-list?${queryParams.toString()}`;
        const response = await callApi<RepairRequestResponse>(url, 'GET');

        setSelectedRecord(response.data[0] || {});
        // เก็บ raw data สำหรับ print
        setRawData(response.data || []);
        setTotalCount(response.total || 0);

        // Transform API data to match table format
        const transformedData = response.data.map((item: any, index: number) => {
          // API ส่ง serviceStatus_id เป็น number (1, 2, 3...) ซึ่งตรงกับ running_no ใน constant
          const serviceStatusIdFromApi = item.serviceStatus_id as number;
          const statusData = getServiceStatusByRunningNo(serviceStatusIdFromApi);
          const statusName = statusData?.serviceStatus_name ?? '';

          return {
            id: (page - 1) * pageSize + index + 1,
            serviceReq_id: item.serviceReq_id || '',
            serviceStatus_id: item.serviceStatus_id,
            ticket_no: item.ticket_no || '',
            jr_ticket_no: (item as any).jr_ticket_no || '',
            ticket_no_assign: item.ticket_no_assign || '',
            service_items: item.serviceReqList?.length || 1,
            create_date: item.create_date || '',
            service_contact: `
          ${item.create_by_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
        `,
            problem: (
              <div className="text-start">
                {item.serviceReqList && item.serviceReqList.length > 0 ? (
                  <>
                    {item.serviceReqList.map((reqItem: any, idx: number) => (
                      <div key={idx}>
                        <span className="text-cyan-600" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {reqItem.EquipID || ''} | {reqItem.EquipDescription || ''} {reqItem.fileData && reqItem.fileData.length > 0 && <span><FaPaperclip /></span>}
                        </span>
                        <div className="text-gray-700">
                          โครงการ :{' '}
                          {item.project_name ||
                            item.projectName ||
                            reqItem.project_name ||
                            reqItem.projectName ||
                            'ไม่ระบุโครงการ'}
                        </div>
                        {/* รายละเอียดปัญหา แบบ tooltip + line-clamp-3 (เหมือน repair-building-construct) */}
                        {reqItem.problem_detail ? (
                          <Tooltip
                            side="top"
                            content={
                              <div className="text-sm">{reqItem.problem_detail}</div>
                            }
                          >
                            <p
                              className="line-clamp-3 max-w-sm cursor-help overflow-hidden text-start text-sm font-bold text-blue-800"
                              style={{ wordBreak: 'break-word' }}
                            >
                              {reqItem.problem_detail}
                            </p>
                          </Tooltip>
                        ) : (
                          <p className="text-sm text-gray-400">-</p>
                        )}
                        {/* คั่นระหว่างรายการ */}
                        {idx < item.serviceReqList.length - 1 && (
                          <hr className="my-2 border-t border-gray-200" />
                        )}
                      </div>
                    ))}
                  </>
                ) : (
                  <div className="text-gray-500"></div>
                )}
              </div>
            ),
            repair_location: item.serviceReqList && item.serviceReqList.length > 0 ? item.serviceReqList[0].EquipDescription || '' : '',
            approver: item.action_name ? `${item.action_name}<br /><span style="color:#858585;font-size:12px">วันที่ ${item.create_date?.split(' ')[0] || ''}<br />${item.create_date?.split(' ')[1] || ''}<span><br />` : '',
            status: statusName,
            // Keep raw data for modal
            create_by_name: item.create_by_name || '',
            positions: item.positions || '',
            department_name: item.department_name || '',
            user_phone: item.user_phone || '',
            // เก็บ raw data สำหรับ print
            ...item, // spread raw data เพื่อให้มีข้อมูลครบ
          };
        });

        setRepairRequestData(transformedData);
      } catch (err: any) {
        console.error('Error fetching repair request data:', err);
        setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
        setRepairRequestData([]);
        setSelectedRecord({} as any);
      } finally {
        setLoading(false);
      }
    },
    [refetchTrigger, searchParams]
  );

  // Handler for print
  const handlePrint = (id: string | number) => {
    // หา record จาก raw data ก่อน (ข้อมูลจาก API โดยตรง)
    let found = rawData.find((item: any) => item.serviceReq_id === id);

    // ถ้าไม่เจอใน raw data ลองหาใน transformed data (ซึ่งมี raw data spread ไว้แล้ว)
    if (!found) {
      const foundTransformed = repairRequestData.find((item) => item.serviceReq_id === id);
      if (!foundTransformed) {
        console.warn('Record not found for print:', id);
        return;
      }
      found = foundTransformed as any;
    }

    console.log('found', found);

    const hasAssign =
      Array.isArray((found as any).serviceReqAssignData) &&
      (found as any).serviceReqAssignData.length > 0;

    console.log('hasAssign', hasAssign);
    if (hasAssign) {
      // เปิด modal ให้เลือกรายการ ticket_no_assign ก่อน
      setPendingRecord(found);
      setIsPickAssignOpen(true);
    } else {
      // ทำงานเดิม ใช้ ticket_no
      setSelectedPrintRecord(found || null);
      setIsPrintModalOpen(true);
    }
  };

  const handleCancel = (id: string | number) => {
    // Find the selected record by serviceReq_id
    const record = repairRequestData.find(item => item.serviceReq_id === id);
    if (record) {
      // Set selected record with all required properties
      setSelectedRecord({
        serviceReq_id: record.serviceReq_id,
        ticket_no: record.ticket_no,
        create_date: record.create_date,
        create_by_name: record.create_by_name,
        positions: record.positions,
        department_name: record.department_name,
        user_phone: record.user_phone,
      });
    }
    setIsOpenCancel(true);
  };

  const handleCloseCancelModal = () => {
    setIsOpenCancel(false);
    setComment("");
    setActiveRow(null);
    setCancelId(null);
  };

  // Function to handle cancel API call
  const handleCancelSubmit = async () => {
    if (!selectedRecord || !comment.trim()) {
      alert('กรุณาระบุเหตุผลที่ต้องการยกเลิก');
      return;
    }

    try {
      const cancelData = {
        serviceReq_id: selectedRecord.serviceReq_id,
        ticket_no: selectedRecord.ticket_no,
        cancel_reason: comment.trim()
      };

      const response = await callApi('/v1/brc/management-cancel', 'POST', cancelData);

      Swal.fire('สำเร็จ', 'ยกเลิกใบแจ้งซ่อมเรียบร้อยแล้ว', 'success');

      // Close modal and refresh data
      handleCloseCancelModal();
      setRefetchTrigger((prev) => prev + 1);

    } catch (err: any) {
      console.error('Error canceling repair request:', err);
      Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถยกเลิกได้', 'error');
    }
  };

  // Function to handle search with new parameters
  const handleSearch = (newParams: Partial<SearchParams>) => {
    // Check if this is a reset (has default reset params and no search filters)
    const isReset = newParams.includes_list === 1 &&
      newParams.perPage === 10 &&
      newParams.page === 1 &&
      (newParams.status === undefined || newParams.status === null) &&
      (newParams.ticket_no === undefined || newParams.ticket_no === '') &&
      (newParams.project_id === undefined || newParams.project_id === '') &&
      (newParams.start_date === undefined || newParams.start_date === '') &&
      (newParams.end_date === undefined || newParams.end_date === '');

    let updatedParams;
    if (isReset) {
      updatedParams = {
        includes_list: 1,
        perPage: 10,
        page: 1,
        status: 1
      };
    } else {
      // For normal search, merge with existing params
      updatedParams = { ...searchParams, ...newParams, page: 1 };
      if (newParams.status == undefined && newParams.status != 12) {
        updatedParams.status = newParams.status;
      }
    }

    setSearchParams(updatedParams);
    // Trigger refetch for DataTableApi
    setRefetchTrigger((prev) => prev + 1);
  };

  return (

    <div className="p-4">
      <ConstructPrintModal
        key={
          (selectedPrintRecord as any)?.ticket_no_assign ||
          (selectedPrintRecord as any)?.ticket_no ||
          "no-ticket"
        }
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={{
          section1: {
            source: 'repair_construction', // ระบุว่ามาจาก repair_construction เพื่อ map ข้อมูลให้ถูกต้อง
            type: (selectedPrintRecord as any)?.ticket_no_assign ? 2 : 1,
            id: selectedPrintRecord?.serviceReq_id,
            create_date: selectedPrintRecord?.create_date
              ? selectedPrintRecord.create_date.split(" ")[0]
              : "-",
            create_time: selectedPrintRecord?.create_date
              ? selectedPrintRecord.create_date.split(" ")[1] || "-"
              : "-",
            username: selectedPrintRecord?.create_by_name || selectedPrintRecord?.action_name || "-",
            user_code: selectedPrintRecord?.empCode || "-",
            position: selectedPrintRecord?.positions || "-",
            part_name: selectedPrintRecord?.part_name || "-",
            department: selectedPrintRecord?.department_name || "-",
            phone: selectedPrintRecord?.user_phone || "-",
            problem_detail: selectedPrintRecord?.serviceReqList?.[0]?.problem_detail || "-",
            ticket_no: (selectedPrintRecord as any)?.ticket_no_assign
              ? (selectedPrintRecord as any).ticket_no_assign
              : (selectedPrintRecord as any)?.ticket_no || "-",
            ticket_no_assign: (selectedPrintRecord as any)?.ticket_no_assign || "-",
            ticket_no_assign_origin:
              (selectedPrintRecord as any)?.ticket_no_assign || null,
            ticket_no_assign_alt:
              (selectedPrintRecord as any)?.ticket_no_assign || undefined,
            assigned_date:
              (selectedPrintRecord as any)?.assigned_date ||
              selectedPrintRecord?.assigned_date ||
              "-",
            estimate_date:
              (selectedPrintRecord as any)?.estimate_date ||
              selectedPrintRecord?.estimate_date ||
              "-",
            status: selectedPrintRecord?.status || "-",
            serviceReq_assignList: Array.isArray(
              (selectedPrintRecord as any)?.serviceReq_assignList
            )
              ? (selectedPrintRecord as any).serviceReq_assignList.map((item: any) => ({
                ...item,
                xVehicleID_c: item.EquipID || item.xVehicleID_c || "",
              }))
              : Array.isArray(selectedPrintRecord?.serviceReqList)
                ? selectedPrintRecord.serviceReqList.map((item: any) => ({
                  ...item,
                  xVehicleID_c: item.EquipID || item.xVehicleID_c || "",
                }))
                : [],
            diagnosis:
              (selectedPrintRecord as any)?.diagnosis ??
              selectedPrintRecord?.diagnosis ??
              "-",
            carry_out_repairs:
              (selectedPrintRecord as any)?.carry_out_repairs ??
              selectedPrintRecord?.carry_out_repairs ??
              "-",
            serviceReq_date: selectedPrintRecord?.serviceReq_date || selectedPrintRecord?.create_date || "-",
            staff_list: Array.isArray((selectedPrintRecord as any)?.staff_list)
              ? (selectedPrintRecord as any).staff_list.map(
                (staff: any) => `${staff.firstName_th} ${staff.lastName_th}`
              )
              : [],
          },
          section2: rawData.map((item: any) => ({
            ...item,
            // Map empCode ไปที่ user_part_code สำหรับรหัสพนักงาน
            user_part_code: item.empCode || item.user_part_code || "",
            // Map serviceReqList ให้ EquipID ไปที่ xVehicleID_c
            serviceReqList: Array.isArray(item.serviceReqList)
              ? item.serviceReqList.map((reqItem: any) => ({
                ...reqItem,
                xVehicleID_c: reqItem.EquipID || reqItem.xVehicleID_c || "",
              }))
              : item.serviceReqList,
          })),
        }}
      />

      <Modal
        isOpen={isOpenCancel}
        onClose={handleCloseCancelModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ยกเลิก
        </h4>
        <p>เลขที่แจ้งซ่อม : {selectedRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedRecord?.create_date ?? '-'}</p>
        <p>ผู้ขอรับบริการ : {selectedRecord?.create_by_name ?? '-'}</p>
        <p>ตำแหน่ง : {selectedRecord?.positions ?? '-'}</p>
        <p>แผนก : {selectedRecord?.department_name ?? '-'}</p>
        <p>โทร : {selectedRecord?.user_phone ?? '-'}</p>
        <br />
        {/* กล่องความเห็น */}
        <TextArea
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการยกเลิก..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2 mt-2">
          <button
            type="submit"
            onClick={handleCancelSubmit}
            className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition 
              ${!comment.trim()
                ? 'bg-gray-400 cursor-not-allowed text-white'
                : 'bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 text-white'}`}
            disabled={loading || !comment.trim()}
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={handleCloseCancelModal}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <PageBreadCrumb
        pageTitle="อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่าย)"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่าย)']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm onSearch={handleSearch} />
        {/* Search and Filter */}

        <div className="mt-3">

          <DataTable
            key={`datatable-${refetchTrigger}`}
            className="w-full text-sm"
            id={`repair-request-approve-table-${refetchTrigger}`}
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true, sortField: 'running_no' },
              {
                id: 'ticket_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => (
                  <div className="flex flex-col gap-1">
                    <a
                      href={`/repair-request-approve/view/${row.serviceReq_id}?mode=view&type=undefined&no=`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#0d6efd', textDecoration: 'underline' }}
                    >
                      {value}
                    </a>
                    {row.jr_ticket_no && (
                      <span className="inline-flex w-fit items-center rounded bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200 dark:bg-blue-900/30 dark:text-blue-300">
                        แจ้งซ่อม: {row.jr_ticket_no}
                      </span>
                    )}
                  </div>
                ),
              },
              {
                id: 'create_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p style={{ marginTop: 0 }}>{value && `${value} น.`}</p>,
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
                id: 'problem',
                label: 'ปัญหาที่แจ้งซ่อม',
                align: 'center',
                sortable: true,
                renderCell: (value) => <div className="text-blue-800">{value}</div>,
              },
              {
                id: 'approver',
                label: 'ผู้อนุมัติ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value, row: RowData) => {
                  const statusApproveRaw =
                    (row as any).status_approve ??
                    (row as any).approve_status ??
                    (row as any).statusApprove ??
                    (row as any).approveStatus ??
                    null;
                  const statusApprove = Number(statusApproveRaw ?? 0);

                  const approveByName =
                    statusApprove === 1
                      ? (row as any).approve_by_name_step5
                      : statusApprove === 2
                        ? (row as any).approve_by_name_step6
                        : (row as any).approve_by_name_step5 || (row as any).approve_by_name_step6 || '';

                  const approveDateRaw =
                    statusApprove === 1
                      ? (row as any).approve_date_step5
                      : statusApprove === 2
                        ? (row as any).approve_date_step6
                        : (row as any).approve_date_step5 || (row as any).approve_date_step6 || '';

                  const approveDateTime = approveDateRaw ? formatDateTimeThai(String(approveDateRaw)) : '';
                  const approveDate = approveDateTime ? approveDateTime.split(' ')[0] : '';

                  return (
                    <>
                      <StatusServiceBadge status={value as string} />
                      <br />
                      <div className="relative group max-w-[280px] mx-auto text-center flex flex-col items-center">
                        <div
                          className="truncate text-center text-xs text-red-600 w-full"
                          dangerouslySetInnerHTML={{
                            __html:
                              row.serviceStatus_id === 11
                                ? (row.cancel_reason ?? '')
                                : row.serviceStatus_id === 9
                                  ? (row.approve_remark ?? '')
                                  : '',
                          }}
                        />

                        {(row.serviceStatus_id === 11 && row.cancel_reason) ||
                          (row.serviceStatus_id === 9 && row.approve_remark) ? (
                          <div
                            className="absolute z-[9999] hidden w-max max-w-xs whitespace-normal rounded bg-black px-3 py-2 text-xs text-white shadow-lg text-center group-hover:block bottom-full mb-1 left-1/2 -translate-x-1/2"
                            dangerouslySetInnerHTML={{
                              __html:
                                row.serviceStatus_id === 11
                                  ? (row.cancel_reason ?? '')
                                  : (row.approve_remark ?? ''),
                            }}
                          />
                        ) : null}

                        {row.serviceStatus_id === 9 && (
                          <div className="mt-1 text-[11px] leading-tight text-gray-700">
                            <div className="whitespace-nowrap">by {approveByName || '-'}</div>
                            <div className="whitespace-nowrap">วันที่อนุมัติ {approveDate || '-'}</div>
                          </div>
                        )}
                      </div>
                    </>
                  );
                },
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => (
                  <>
                    <TableActions
                      id={String(row.serviceReq_id)}
                      viewHref={`/repair-request-approve/view`}
                      onPrint={(id) => handlePrint(id)}
                      approveHref={row.serviceStatus_id === 1 ? `/repair-request-approve/form` : undefined}
                      onCancel={row.serviceStatus_id === 1 ? (id) => handleCancel(id) : undefined}
                    />
                  </>
                ),
              },
            ]}
            data={repairRequestData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="running_no"
            defaultSortDirection="desc"
            stateSave={false}
            stateDuration={0}
          />

        </div>
      </div>
    </div>
  );
}
