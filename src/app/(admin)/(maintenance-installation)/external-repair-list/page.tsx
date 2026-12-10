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
import callApi, { API_BASE_URL } from '@/services/api';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/th';
import duration from 'dayjs/plugin/duration';
import { calculateElapsedTimeWithOverdue } from '@/utils/timeUtils';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';
import { Modal } from '@/components/ui/modal';
import Swal from 'sweetalert2';
import { useAuth } from '@/context/auth/AuthContext';
import { PoDetailModal } from '@/components/Po/PoDetailModal';
import { Tag } from 'antd';
import { FileTextOutlined } from '@ant-design/icons';

dayjs.extend(duration);

export default function ExternalRepairListPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [data, setData] = useState<RowData[]>([]);
  const [filters, setFilters] = useState<any>({ status: '4,8,16,17', statusFilter: '4,8,16,17' });
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [now, setNow] = useState(dayjs());
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [commentCancel, setCommentCancel] = useState('');
  const [selectedPoNumber, setSelectedPoNumber] = useState<string | null>(null);
  const [isPOModalOpen, setIsPOModalOpen] = useState<boolean>(false);
  const { user } = useAuth();

  dayjs.extend(buddhistEra);
  dayjs.extend(customParseFormat);
  dayjs.locale('th');

  function parseThaiDate(thaiDateString: string, isEndDate = false): string {
    const date = dayjs(thaiDateString, 'D MMMM BBBB', 'th');
    if (!date.isValid()) return '';
    return date.format(`YYYY-MM-DD ${isEndDate ? '23:59:59' : '00:00:00'}`);
  }

  // useEffect(() => {
  //   const interval = setInterval(() => {
  //     setNow(dayjs());
  //   }, 60000); // อัปเดตทุก 1 นาที

  //   return () => clearInterval(interval);
  // }, []);
  // const calculateElapsedTime = (assignedDate: string): string => {
  //   const start = dayjs(assignedDate);
  //   if (!start.isValid()) return '-';

  //   const diffInMinutes = now.diff(start, 'minute');
  //   const days = Math.floor(diffInMinutes / 1440); // 60*24
  //   const hours = Math.floor((diffInMinutes % 1440) / 60);
  //   const minutes = diffInMinutes % 60;

  //   return `${days} วัน ${hours} ชม. ${minutes} นาที`;
  // };
  // const calculateElapsedTime = (assignedDate: string): string => {
  //   const now = dayjs(); // อย่าลืมกำหนด now ด้วย

  //   // เช็คว่ารูปแบบตรงกับ dd/MM/yyyy HH:mm และเป็น พ.ศ.
  //   const buddhistDateRegex = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;
  //   const match = assignedDate.match(buddhistDateRegex);

  //   let parsedDate: dayjs.Dayjs;

  //   if (match) {
  //     const [, day, month, buddhistYear, hour, minute] = match;
  //     const gregorianYear = parseInt(buddhistYear, 10) - 543;
  //     const formatted = `${day}/${month}/${gregorianYear} ${hour}:${minute}`;
  //     parsedDate = dayjs(formatted, 'DD/MM/YYYY HH:mm');
  //   } else {
  //     // ใช้ dayjs ตามปกติถ้าไม่ได้อยู่ในรูปแบบพิเศษ
  //     parsedDate = dayjs(assignedDate);
  //   }

  //   if (!parsedDate.isValid()) return '-';

  //   const diffInMinutes = now.diff(parsedDate, 'minute');
  //   const days = Math.floor(diffInMinutes / 1440);
  //   const hours = Math.floor((diffInMinutes % 1440) / 60);
  //   const minutes = diffInMinutes % 60;

  //   return `${days} วัน ${hours} ชม. ${minutes} นาที`;
  // };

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
        ...(merged?.searchTerm && { search: merged.searchTerm }),
        ...(merged?.supplier_id && { supplier_id: merged.supplier_id }),
        ...(merged?.statusFilter && { status: merged.statusFilter }),
        ...(merged.serviceTypeFilter && merged.serviceTypeFilter !== 'all' && { service_type: merged.serviceTypeFilter }),
        ...(merged.startDate && {
          create_date_start: parseThaiDate(merged.startDate),
        }),
        ...(merged.endDate && {
          create_date_end: parseThaiDate(merged.endDate, true), // <-- ส่ง true เพื่อใช้เวลา 23:59:59
        }),
      });

      const response = await callApi<{ data: any[]; total: number }>(
        `${API_BASE_URL}/v1/repair-service-assign-records/list?is_supplier=1&${query.toString()}`
      );

      const rows = Array.isArray(response?.data) ? response.data : [];
      const enrichedData = rows.map((item, idx) => {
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
          id: (page - 1) * pageSize + idx + 1,          // ticket_no_assign: `${item.ticket_no ?? "-"}<br/><span style="color:#0070f3"> ${item.ticket_no_assign ?? ""}</span>`,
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
          // status_detail: item.shop_name
          //   ? `<span style="color:red">ร้าน ${item.shop_name}</span><br/><span style="color:#0070f3">ระยะเวลาซ่อม<br/>${item.repair_duration}</span>`
          //   : `<span style="color:#0070f3">ระยะเวลาซ่อม<br/>${item.repair_duration}</span>`,
          assigned_date: item.assigned_date || '',
          estimate_date: item.estimate_date || '',

          service_progress: Number(item.service_progress ?? 0),
        };
      });

      setData(enrichedData);
      setTotalCount(Number(response?.total ?? 0));
    } catch (error) {
      console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
      setData([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // useEffect(() => {
  //   fetchServiceList({ page: 1, pageSize: 10 });
  // }, []);

  const handleSearch = (newFilters: any) => {
    setFilters(newFilters);
    setRefetchTrigger((prev) => prev + 1);
    fetchServiceList({ page: 1, pageSize: 10, ...newFilters });
  };
  // Use original data with numeric IDs for display
  const externalRepairList: RowData[] = originalData;

  // Handler for print
  const handlePrint = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    setSelectedRecord(found || null);
    setIsOpenPrint(true);
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  const onView = (id: string | number) => {
    // If id is an encrypted string, decrypt it to get the original numeric ID
    // console.log(id)
    router.push('/external-repair-list/form/view');
  };

  // Handler for canceling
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
        serviceReqAssign_id: selectedRecord.serviceReqAssign_id,
        cancel_reason: commentCancel
      };

      await callApi(`${API_BASE_URL}/v1/repair-service-assign-records/supplier-cancel`, "POST", payload);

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

  const closeCancelModal = () => {
    setIsOpenCancel(false);
    setCommentCancel('');
    setSelectedRecord(null);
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
                renderCell: (_, row) => (
                  <div style={{ lineHeight: '1.2', margin: 0, padding: 0 }}>
                    <a
                      href={`/external-repair-list/form/${row.serviceReq_id}?mode=view&type=external&no=${row.ticket_no_assign}`}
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
                // renderCell: (_, row) => formatDateThaiTime(row.create_date),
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
                          <div className=" text-gray-900">{assign.problem_detail}</div>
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
                // renderCell: (_, row) => formatDateThaiTime(row.assigned_date),
              },
              {
                // id: 'estimate_date',
                id: 'finish_date',
                label: 'เสร็จสิ้นภายในวันที่',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => {
                  const dateToShow =
                    row.status === 'ดำเนินการเสร็จแล้ว'
                      ? row.finish_date
                      : '';
                  // row.status === 'ดำเนินการเสร็จแล้ว'
                  // ? row.finish_date
                  // : row.estimate_date;

                  return <p>{dateToShow && `${dateToShow} น.`}</p>;
                },
              },
              {
                id: 'action_name',
                label: 'บริษัท/ร้านซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => {
                  const supplierNames =
                    Array.isArray(row.supplier_list) && row.supplier_list.some((s: any) => s.supplier_id)
                      ? row.supplier_list
                          .map((supplier: any) => supplier.supplier_name)
                          .join(', ')
                      : '';

                  const poNumber = row.poNumber || row.po_no || row.po_number || row.po;

                  return (
                    <div>
                      {supplierNames && <div>{supplierNames}</div>}
                      {poNumber && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPoNumber(String(poNumber));
                            setIsPOModalOpen(true);
                          }}
                          className="mt-1 inline-flex text-left"
                        >
                          <Tag
                            color="success"
                            icon={<FileTextOutlined />}
                            className="m-0 cursor-pointer font-medium hover:opacity-85"
                          >
                            PO: {poNumber}
                          </Tag>
                        </button>
                      )}
                    </div>
                  );
                },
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
                      {row.evaluation_grade && row.evaluation_score && (
                        <div style={{ fontSize: '12px' }}>
                          เกรด : {row.evaluation_grade} | คะแนน : {row.evaluation_score}
                        </div>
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
                // renderCell: (_, row) => (
                //   <TableActions
                //     id={row.serviceReq_id} // Encrypt the ID for security in URLs
                //     // onView={(id) => onView(id)}
                //     viewHref="/external-repair-list/form"
                //     viewType={{
                //       type: Array.isArray(row.supplier_list) && row.supplier_list.length > 0 ? 'external' : 'internal',
                //     }}
                //     viewNo={row.ticket_no_assign}
                //     closeHref={
                //       row.status === 'ดำเนินการเสร็จแล้ว'
                //         ? undefined :
                //         "/external-repair-list/form"}
                //     closeType={{
                //       type: Array.isArray(row.supplier_list) && row.supplier_list.length > 0 ? 'external' : 'internal',
                //     }}
                //     closeNo={row.ticket_no_assign}
                //     onPrint={(id) => handlePrint(id)}
                //   />
                // ),

                renderCell: (_, row) => {
                  // --- ดึงเลขด้านหลังเครื่องหมาย ‘-’ ---
                  const raw = String(row.ticket_no_assign ?? '');
                  return (
                    <TableActions
                      id={row.serviceReq_id}
                      viewHref="/external-repair-list/form"
                      viewType={{
                        type:
                          Array.isArray(row.supplier_list) && row.supplier_list.length > 0
                            ? 'external'
                            : 'internal',
                      }}
                      viewNo={raw}
                      closeHref={
                        row.status === 'ดำเนินการเสร็จแล้ว'
                          ? undefined
                          : '/external-repair-list/form'
                      }
                      closeType={{
                        type:
                          Array.isArray(row.supplier_list) && row.supplier_list.length > 0
                            ? 'external'
                            : 'internal',
                      }}
                      closeNo={raw}
                      onPrint={(id) => handlePrint(id)}
                      onCancel={row.status === 'ดำเนินการเสร็จแล้ว' ? undefined : (id) => handleCancel(id)}
                    />
                  );
                },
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
        isOpen={isOpenCancel}
        onClose={closeCancelModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ยกเลิกรายการแจ้งซ่อม
        </h4>

        <p>เลขที่แจ้งซ่อม : {selectedRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedRecord?.create_date ? `${selectedRecord.create_date} น.` : '-'}</p>

        {selectedRecord?.service_contact ? (() => {
          const raw = selectedRecord.service_contact.trim();
          const cleaned = raw.replace(/\n/g, '').replace(/\s\s+/g, ' ').trim();

          const nameMatch = selectedRecord?.create_by_name;
          const positionMatch = selectedRecord?.positions;
          const departmentMatch = selectedRecord?.department_name;
          const phoneMatch = selectedRecord?.user_phone;

          return (
            <>
              <p>ผู้ขอรับบริการ : {nameMatch || '-'}</p>
              <p>ตำแหน่ง : {positionMatch || '-'}</p>
              <p>แผนก : {departmentMatch || '-'}</p>
              <p>โทร : {phoneMatch || '-'}</p>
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
            onClick={closeCancelModal}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>

      <PoDetailModal
        open={isPOModalOpen}
        poNumber={selectedPoNumber}
        onCancelled={() => setRefetchTrigger((prev) => prev + 1)}
        onClose={() => {
          setIsPOModalOpen(false);
          setSelectedPoNumber(null);
        }}
      />
    </div>
  );
}
