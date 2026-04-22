'use client';

import React, { useCallback, useState } from 'react';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import Star from '@/components/ui/badges/StarDisplay';
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import { calculateElapsedTimeWithOverdue } from '@/utils/timeUtils';
import PrintModal_V2 from '@/components/pdf/PrintModal_V2';
import { useAuth } from '@/context/auth/AuthContext';

interface AssignListItem {
  xVehicleID_c: string;
  EquipDescription: string;
  problem_detail: string;
  FileData: unknown[];
  repair_list?: Array<{ repair_list_name: string }>;
}

interface StaffItem {
  firstName_th: string;
  lastName_th: string;
}

interface SupplierItem {
  supplier_id: string;
  supplier_name: string;
}

interface WorkRecord extends RowData {
  ticket_no?: string;
  ticket_no_assign?: string;
  create_date?: string;
  service_contact?: string;
  serviceReq_assignList?: AssignListItem[];
  solution_detail?: string;
  assigned_date?: string;
  estimate_date?: string;
  finish_date?: string;
  diagnosis?: string;
  carry_out_repairs?: string;
  staff_list?: StaffItem[];
  supplier_list?: SupplierItem[];
  status?: string;
  is_assessment?: boolean;
  assessment_star?: number;
  serviceReq_id?: string | number;
}

interface ListAssignWorkProps {
  data: WorkRecord[];
  loading: boolean;
  totalCount: number;
  refetchTrigger: number;
  onFetchData: (params: {
    page: number;
    pageSize: number;
    sortColumn: string | null;
    sortDirection: 'asc' | 'desc';
  }) => void;
}

const ListAssignWork: React.FC<ListAssignWorkProps> = ({
  data,
  loading,
  totalCount,
  refetchTrigger,
  onFetchData,
  // onStartWork,
  // onStopWork,
  // onPrint,
  // setSelectedRecord,
}) => {
  const { user } = useAuth();
  // const handleStartWork = (id: string | number) => {
  //   if (onStartWork) {
  //     onStartWork(id);
  //   }
  // };

  // const handleStopWork = (id: string | number) => {
  //   if (onStopWork) {
  //     onStopWork(id);
  //   }
  // };

  // const handlePrint = (id: string | number) => {
  //   if (onPrint) {
  //     onPrint(id);
  //   }
  // };
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const handlePrint = (id: string | number) => {
    // ใช้ ticket_no_assign แทน serviceReqAssign_id เพราะมี serviceReqAssign_id ซ้ำกัน
    const found = data.find((item) => item.ticket_no_assign === id);
    setSelectedRecord(found || null);
    setIsOpenPrint(true);
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  const fetchServiceList = useCallback(
    (params: {
      page: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: 'asc' | 'desc';
    }) => {
      onFetchData(params);
    },
    [onFetchData],
  );

  return (
    <div className="mb-4">
      <PrintModal_V2
        key={selectedRecord?.ticket_no_assign || 'no-ticket'}
        isOpen={isOpenPrint}
        onClose={() => setIsOpenPrint(false)}
        data={{
          section1: {
            type: 2, // ใช้ type 2 สำหรับ assignment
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
            // ใช้ ticket_no_assign เป็นหลัก
            ticket_no: selectedRecord?.ticket_no_assign || '-',
            ticket_no_assign: selectedRecord?.ticket_no_assign || '-',
            assigned_date: selectedRecord?.assigned_date || '-',
            estimate_date: selectedRecord?.estimate_date || '-',
            status: selectedRecord?.status || '-',
            serviceReq_assignList: selectedRecord?.serviceReq_assignList || [],
            diagnosis: selectedRecord?.diagnosis || '-',
            carry_out_repairs: selectedRecord?.carry_out_repairs || '-',
            serviceReq_date: selectedRecord?.serviceReq_date || '-',
            staff_list: Array.isArray(selectedRecord?.staff_list)
              ? selectedRecord.staff_list.map(
                (staff: any) => `${staff?.firstName_th} ${staff?.lastName_th}`,
              )
              : [],
            logoUrl: user?.logo,
          },
          section2: data,
        }}
      />
      <DataTable
        key={refetchTrigger}
        className="w-full text-sm"
        id="user-groups-table"
        columns={[
          { id: 'id', label: 'ลำดับ', align: 'center', sortable: false },
          {
            id: 'ticket_no_assign',
            label: 'เลขที่แจ้งซ่อม',
            align: 'left',
            nowrap: true,
            sortable: false,
            renderCell: (_, row) => (
              <div className="m-0 p-0 leading-tight">
                <a
                  href={`/repair-service-records/tracking/${row.ticket_no}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline inline-block m-0 p-0 leading-tight"
                >
                  {row.ticket_no ?? '-'}
                </a>
                <br />
                <span className="text-blue-600 inline-block m-0 p-0 leading-tight">
                  {row.ticket_no_assign ?? ''}
                </span>
              </div>
            ),
          },
          // {
          //   id: 'create_date',
          //   label: 'วันที่แจ้งซ่อม',
          //   align: 'left',
          //   nowrap: true,
          //   sortable: true,
          //   renderCell: (value) => <p>{value && `${value} น.`}</p>,
          // },
          // {
          //   id: 'service_contact',
          //   label: 'ผู้ขอรับบริการ',
          //   align: 'left',
          //   nowrap: true,
          //   sortable: true,
          //   renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
          // },
          {
            id: 'detail',
            label: 'รายละเอียดของปัญหาที่แจ้งซ่อม',
            align: 'left',
            width: '200px',
            sortable: false,
            renderCell: (_, row) => {
              const assignList = row.serviceReq_assignList;

              if (!Array.isArray(assignList) || assignList.length === 0) {
                return <span>-</span>;
              }

              return (
                <div className="whitespace-normal break-words min-w-[200px] w-[360px] max-w-[360px]">
                  {assignList.map((assign: AssignListItem, idx: number) => (
                    <div key={idx} className="mb-2">
                      <div className="font-medium text-gray-900 whitespace-normal break-words">
                        {assign.xVehicleID_c} | {assign.EquipDescription}&nbsp;
                        {assign.FileData.length > 0 ? (
                          <svg
                            className="w-4 h-4 ml-2 inline-block text-gray-500"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                            />
                          </svg>
                        ) : (
                          ''
                        )}
                      </div>
                      <div className=" text-gray-900 whitespace-normal break-words">
                        {assign.problem_detail}
                      </div>

                      {/* bullet repair list */}
                      {Array.isArray(assign.repair_list) && assign.repair_list.length > 0 && (
                        <ul className="list-disc pl-5 mt-1 text-sm text-gray-700 whitespace-normal break-words">
                          {assign.repair_list.map((r, i: number) => (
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
            sortable: false,
            renderCell: (value) => (
              <div
                className="break-all min-w-[200px] w-[360px] max-w-[360px]"
                dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
              />
            ),
          },
          {
            id: 'assigned_date',
            label: 'วันที่เริ่ม',
            align: 'left',
            nowrap: true,
            sortable: false,
            renderCell: (value) => <p>{value && `${value} น.`}</p>,
          },
          {
            id: 'estimate_date',
            label: 'เสร็จสิ้นภายในวันที่',
            align: 'left',
            nowrap: true,
            sortable: false,
            renderCell: (_, row) => {
              const estimateDate = row.estimate_date;
              const finishDate = row.finish_date;
              if (finishDate) {
                return <p>{finishDate && `${finishDate} น.`}</p>;
              } else {
                return <p>{estimateDate && `${estimateDate} น.`}</p>;
              }
            },
          },
          {
            id: 'diagnosis',
            label: 'ผลการวินิฉัย',
            align: 'left',
            nowrap: true,
            sortable: false,
            width: '200px',
            renderCell: (value) => (
              <div
                className="whitespace-normal break-words min-w-[200px] w-[360px] max-w-[360px]"
                dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
              />
            ),
          },
          {
            id: 'carry_out_repairs',
            label: 'คำสั่งให้ดำเนินการซ่อม',
            align: 'left',
            nowrap: true,
            sortable: false,
            width: '200px',
            renderCell: (value) => (
              <div
                className="whitespace-normal break-words min-w-[200px] w-[360px] max-w-[360px]"
                dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
              />
            ),
          },
          {
            id: 'action_name',
            label: 'ผู้รับผิดชอบ',
            align: 'left',
            nowrap: true,
            sortable: false,
            renderCell: (_, row) => {
              if (Array.isArray(row.staff_list) && row.staff_list.length > 0) {
                const staffNames = row.staff_list
                  .map((staff: StaffItem) => `${staff.firstName_th} ${staff.lastName_th}`)
                  .join(', ');
                return <>{staffNames}</>;
              }

              if (
                Array.isArray(row.supplier_list) &&
                row.supplier_list.some((s: SupplierItem) => s.supplier_id)
              ) {
                const supplierNames = row.supplier_list
                  .map((supplier: SupplierItem) => supplier.supplier_name)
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
            sortable: false,
            renderCell: (value, row: RowData) => {
              const workRow = row as WorkRecord;
              const { label, isOverdue } = calculateElapsedTimeWithOverdue(workRow as never);
              return (
                <>
                  {value ? <StatusServiceBadge status={value.toString()} /> : ''}
                  <div className="text-blue-600">
                    ระยะเวลาซ่อม
                    <br />
                    {label}
                    {isOverdue && (
                      <span className="text-red-500 ml-1" title="เกินเวลาที่ประเมินไว้">
                        ⏰
                      </span>
                    )}
                  </div>
                  {workRow.is_assessment && workRow.assessment_star !== undefined ? (
                    <Star rating={workRow.assessment_star} />
                  ) : (
                    ''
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
            sortable: false,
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
                  id={row.ticket_no_assign}
                  viewHref="/external-repair-list/form"
                  viewType={{
                    type:
                      Array.isArray(row.supplier_list) && row.supplier_list.length > 0
                        ? 'external'
                        : 'internal',
                  }}
                  viewNo={raw}
                  // onStartWork={
                  //   row.status === 'พักใบงาน' ||
                  //   row.status === 'ส่งซ่อมภายนอก' ||
                  //   row.status === 'ดำเนินการเสร็จแล้ว' ||
                  //   row.status === 'คืนงาน'
                  //     ? undefined
                  //     : (id) => {
                  //         if (setSelectedRecord) setSelectedRecord(row);
                  //         handleStartWork(id);
                  //       }
                  // }
                  // onStopWork={
                  //   row.status === 'ส่งซ่อมภายนอก' ||
                  //   row.status === 'ดำเนินการเสร็จแล้ว' ||
                  //   row.status === 'คืนงาน'
                  //     ? undefined
                  //     : row.status === 'พักใบงาน'
                  //     ? (id) => {
                  //         if (setSelectedRecord) setSelectedRecord(row);
                  //         handleStopWork(id);
                  //       }
                  //     : undefined
                  // }
                  onPrint={(id) => handlePrint(id)}
                />
              );
            },
          },
        ]}
        isLoading={loading}
        data={data}
        totalCount={totalCount}
        hasPagination={false}
        initialPageSize={10}
        pageSizeOptions={[10, 25, 50, 100]}
        onFetchData={fetchServiceList}
        defaultSortColumn="create_date"
        defaultSortDirection="desc"
        stateSave={true}
        stateDuration={0}
      />
    </div>
  );
};

export default ListAssignWork;
