"use client";
import * as React from "react";
import { useState, useEffect, useCallback } from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import TableActions from "@/components/ui/table/TableActions";
import StatusServiceBadge from "@/components/ui/badges/StatusServiceBadge";
import Star from "@/components/ui/badges/StarDisplay";
import ProgressBar from "@/components/ui/progressbar/ProgressBar";
import SearchForm from "./searchForm";
import { useRouter } from "next/navigation";
import callApi, { API_BASE_URL } from "@/services/api";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import customParseFormat from "dayjs/plugin/customParseFormat";
import "dayjs/locale/th";
import duration from "dayjs/plugin/duration";
import { calculateElapsedTimeWithOverdue } from "@/utils/timeUtils";
import { useAuth } from "@/context/auth/AuthContext";
import PrintModal_V2 from "@/components/pdf/PrintModal_V2";
import { Modal } from "@/components/ui/modal";

dayjs.extend(duration);

export default function ExternalRepairRecordsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [data, setData] = useState<RowData[]>([]);
  const [filters, setFilters] = useState<any>(null);
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [selectedPO, setSelectedPO] = useState<any>(null);
  const [isPOModalOpen, setIsPOModalOpen] = useState<boolean>(false);

  dayjs.extend(buddhistEra);
  dayjs.extend(customParseFormat);
  dayjs.locale("th");

  function parseThaiDate(thaiDateString: string, isEndDate = false): string {
    const date = dayjs(thaiDateString, "D MMMM BBBB", "th");
    if (!date.isValid()) return "";
    return date.format(`YYYY-MM-DD ${isEndDate ? "23:59:59" : "00:00:00"}`);
  }

  const fetchServiceList = useCallback(
    async ({
      page = 1,
      pageSize = 10,
      sortColumn = "create_date",
      sortDirection = "desc",
      ...extraFilters
    }: {
      page?: number;
      pageSize?: number;
      sortColumn?: string | null;
      sortDirection?: "asc" | "desc";
      [key: string]: any;
    } = {}) => {
      setLoading(true);
      try {
        const merged = { ...filters, ...extraFilters };
        const query = new URLSearchParams({
          page: page.toString(),
          perPage: pageSize.toString(),
          order: sortColumn || "",
          sort: sortDirection,
          ...(merged?.searchTerm && { search: merged.searchTerm }),
          ...(merged?.supplier_id && { supplier_id: merged.supplier_id }),
          ...(merged?.statusFilter && { status: merged.statusFilter }),
          ...(merged.serviceTypeFilter && {
            service_type: merged.serviceTypeFilter,
          }),
          ...(merged.startDate && {
            create_date_start: parseThaiDate(merged.startDate),
          }),
          ...(merged.endDate && {
            create_date_end: parseThaiDate(merged.endDate, true),
          }),
        });

        const response = await callApi<{ data: any[]; total: number }>(
          `${API_BASE_URL}/v1/repair-service-assign-records-external_repair/list?${query.toString()}`
        );

        const enrichedData = response.data.map((item, idx) => {
          return {
            ...item,
            id: (page - 1) * pageSize + idx + 1,
            create_date: item.create_date,
            service_contact: `
          ${item.create_by_name ?? ""}<br/>
          ตำแหน่ง ${item.positions ?? "-"}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? "-"
              }</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? "-"}</span>
        `,
            detail: item.detail || "",
            solution_detail: (() => {
              const resultText = item.solution_detail ?? "";
              const cost = item.expenses ?? "";
              if (cost && !isNaN(Number(cost))) {
                const formattedCost = Number(cost).toLocaleString();
                return `${resultText}<br/><span style="color:red">ค่าใช้จ่าย : ${formattedCost} บาท</span>`;
              }
              return resultText;
            })(),
            assigned_date: item.assigned_date || "",
            estimate_date: item.estimate_date || "",
            service_progress: Number(item.service_progress ?? 0),
          };
        });

        setData(enrichedData);
        setTotalCount(response.total);
      } catch (error) {
        console.error("เกิดข้อผิดพลาดในการโหลดข้อมูล", error);
      } finally {
        setLoading(false);
      }
    },
    [refetchTrigger]
  );

  useEffect(() => {
    fetchServiceList({ statusFilter: "13", page: 1, pageSize: 10 });
  }, []);

  const handleSearch = (filters: any) => {
    setFilters(filters);
    setRefetchTrigger((prev) => prev + 1);
    fetchServiceList({ ...filters, page: 1, pageSize: 10 });
  };

  const handlePrint = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    setSelectedRecord(found || null);
    setIsOpenPrint(true);
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="บันทึกส่งซ่อมภายนอก"
        pageName={[
          "แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์",
          "บันทึกส่งซ่อมภายนอก",
        ]}
        paths={["", ""]}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm onSearch={handleSearch} />

        <div className="mt-3">
          <DataTable
            key={refetchTrigger}
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: "id", label: "ลำดับ", align: "center", sortable: true },
              {
                id: "ticket_no_assign",
                label: "เลขที่แจ้งซ่อม",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <div style={{ lineHeight: "1.2", margin: 0, padding: 0 }}>
                    <a
                      href={`/external-repair-records/form/${row.serviceReq_id}?mode=view&type=external&no=${row.ticket_no_assign}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        textDecoration: "underline",
                        color: "#0070f3",
                        display: "inline-block",
                        lineHeight: "1.2",
                        margin: 0,
                        padding: 0,
                      }}
                    >
                      {row.ticket_no ?? "-"}
                    </a>
                    <br />
                    <span
                      style={{
                        color: "#0070f3",
                        lineHeight: "1.2",
                        display: "inline-block",
                        margin: 0,
                        padding: 0,
                      }}
                    >
                      {row.ticket_no_assign ?? ""}
                    </span>
                  </div>
                ),
              },
              {
                id: "create_date",
                label: "วันที่แจ้งซ่อม",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p>{value && `${value} น.`}</p>,
              },
              {
                id: "service_contact",
                label: "ผู้ขอรับบริการ",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <div dangerouslySetInnerHTML={{ __html: String(value) }} />
                ),
              },
              {
                id: "detail",
                label: "รายละเอียดของปัญหาที่แจ้งซ่อม",
                align: "left",
                width: "200px",
                sortable: true,
                renderCell: (_, row) => {
                  const assignList = row.serviceReq_assignList;

                  if (!Array.isArray(assignList) || assignList.length === 0) {
                    return <span>-</span>;
                  }

                  return (
                    <div
                      style={{ minWidth: 200, maxWidth: 360, width: 360 }}
                      className="whitespace-normal break-words"
                    >
                      {assignList.map((assign: any, idx: number) => (
                        <div key={idx} className="mb-2">
                          <div className="font-medium text-gray-900">
                            {assign.xVehicleID_c} | {assign.EquipDescription}
                          </div>
                          <div className=" text-gray-900">
                            {assign.problem_detail}
                          </div>
                          {Array.isArray(assign.repair_list) &&
                            assign.repair_list.length > 0 && (
                              <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                                {assign.repair_list.map((r: any, i: number) => (
                                  <li key={i}>{r.repair_list_name}</li>
                                ))}
                              </ul>
                            )}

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
                id: "solution_detail",
                label: "ผลการดำเนินงาน",
                align: "left",
                width: "200px",
                sortable: true,
                renderCell: (value) => (
                  <div
                    style={{ minWidth: 200, maxWidth: 360, width: 360 }}
                    className="whitespace-normal break-words"
                    dangerouslySetInnerHTML={{
                      __html: String(value).replace(/\n/g, "<br />"),
                    }}
                  />
                ),
              },
              {
                id: "assigned_date",
                label: "วันที่เริ่ม",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p>{value && `${value} น.`}</p>,
              },
              {
                id: "finish_date",
                label: "เสร็จสิ้นภายในวันที่",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => {
                  const dateToShow =
                    row.status === "ดำเนินการเสร็จแล้ว" ? row.finish_date : "";

                  return <p>{dateToShow && `${dateToShow} น.`}</p>;
                },
              },
              {
                id: "action_name",
                label: "บริษัท/ร้านซ่อม",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => {
                  let supplierNames = "-";
                  if (
                    Array.isArray(row.supplier_list) &&
                    row.supplier_list.some((s: any) => s.supplier_id)
                  ) {
                    supplierNames = row.supplier_list
                      .map((supplier: any) => supplier.supplier_name)
                      .join(", ");
                  }

                  const poNumber = row.poNumber || row.po_no || row.po_number || row.po;

                  return (
                    <div>
                      <div>{supplierNames}</div>
                      {poNumber && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPO(row);
                            setIsPOModalOpen(true);
                          }}
                          className="mt-1 flex items-center gap-1 text-xs font-medium text-blue-600 underline hover:text-blue-800"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-3.5 w-3.5 text-blue-500"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                            />
                          </svg>
                          <span>PO: {poNumber}</span>
                        </button>
                      )}
                    </div>
                  );
                },
              },
              {
                id: "expenses",
                label: "ค่าใช้จ่าย(บาท)",
                align: "right",
                nowrap: true,
                sortable: true,
                renderCell: (value) => {
                  if (value === null || value === undefined || value === "") return "-";
                  const num = Number(value);
                  return isNaN(num)
                    ? String(value)
                    : num.toLocaleString("th-TH", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    });
                },
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center",
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => {
                  const { label, isOverdue } = calculateElapsedTimeWithOverdue(
                    row as any
                  );
                  return (
                    <>
                      {value ? (
                        <StatusServiceBadge status={value.toString()} />
                      ) : (
                        ""
                      )}
                      <div style={{ color: "#0070f3" }}>
                        ระยะเวลาซ่อม
                        <br />
                        {label}
                        {isOverdue && (
                          <span
                            style={{ color: "red", marginLeft: 4 }}
                            title="เกินเวลาที่ประเมินไว้"
                          >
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
                id: "percen",
                label: "% งานแล้วเสร็จ",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <ProgressBar
                    value={row.status === "ดำเนินการเสร็จแล้ว" ? 100 : 0}
                    height="6"
                    displayText={true}
                  />
                ),
              },
              {
                id: "actions",
                label: "ดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => {
                  const raw = String(row.ticket_no_assign ?? "");
                  const hasExistingPo = Boolean(
                    row.poNumber_temp ||
                      row.po_number_temp ||
                      row.poNumberTemp ||
                      row.po_temp ||
                      row.poNumber
                  );
                  return (
                    <TableActions
                      id={row.serviceReq_id}
                      viewHref="/external-repair-records/form"
                      viewType={{
                        type:
                          Array.isArray(row.supplier_list) &&
                            row.supplier_list.length > 0
                            ? "external"
                            : "internal",
                      }}
                      viewNo={raw}
                      editHref="/external-repair-records/purchase-order"
                      editNo={raw}
                      editTooltip={
                        hasExistingPo
                          ? "แก้ไขใบสั่งซื้อ (PO)"
                          : "สร้างใบสั่งซื้อ (PO)"
                      }
                      closeType={{
                        type:
                          Array.isArray(row.supplier_list) &&
                            row.supplier_list.length > 0
                            ? "external"
                            : "internal",
                      }}
                      closeNo={raw}
                      onPrint={(id) => handlePrint(id)}
                    />
                  );
                },
              },
            ]}
            isLoading={loading}
            data={data}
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
              ? selectedRecord.create_date.split(" ")[0]
              : "-",
            create_time: selectedRecord?.create_date
              ? selectedRecord.create_date.split(" ")[1] || "-"
              : "-",
            username: selectedRecord?.create_by_name || "-",
            user_code: selectedRecord?.empCode || "-",
            position: selectedRecord?.positions || "-",
            part_name: selectedRecord?.part_name || "-",
            department: selectedRecord?.department_name || "-",
            phone: selectedRecord?.user_phone || "-",
            ticket_no: selectedRecord?.ticket_no || "-",
            ticket_no_assign: selectedRecord?.ticket_no_assign || "-",
            assigned_date: selectedRecord?.assigned_date || "-",
            estimate_date: selectedRecord?.estimate_date || "-",
            status: selectedRecord?.status || "-",
            serviceReq_assignList: selectedRecord?.serviceReq_assignList || [],
            diagnosis: selectedRecord?.diagnosis || "-",
            carry_out_repairs: selectedRecord?.carry_out_repairs || "-",
            serviceReq_date: selectedRecord?.serviceReq_date || "-",
            staff_list: Array.isArray(selectedRecord?.staff_list)
              ? selectedRecord.staff_list.map(
                (staff: any) => `${staff.firstName_th} ${staff.lastName_th}`
              )
              : [],
            logoUrl: "/images/logo/logo.png",
          },
          section2: data,
        }}
      />

      {/* Modal แสดงรายละเอียด PO */}
      <Modal
        isOpen={isPOModalOpen}
        onClose={() => {
          setIsPOModalOpen(false);
          setSelectedPO(null);
        }}
        className="max-w-[560px] p-5 lg:p-6"
      >
        <div className="flex items-center justify-between border-b pb-3 mb-4 dark:border-gray-700">
          <h4 className="text-lg font-semibold text-gray-800 dark:text-white">
            รายละเอียดใบสั่งซื้อ (PO)
          </h4>
        </div>
        {selectedPO && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b pb-2 dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">เลขที่ PO:</span>
              <span className="font-semibold text-blue-600">
                {selectedPO.poNumber || selectedPO.po_no || selectedPO.po_number || selectedPO.po || "-"}
              </span>
            </div>
            <div className="flex justify-between border-b pb-2 dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">เลขที่แจ้งซ่อม:</span>
              <span className="font-medium text-gray-800 dark:text-gray-200">
                {selectedPO.ticket_no_assign || selectedPO.ticket_no || "-"}
              </span>
            </div>
            <div className="flex justify-between border-b pb-2 dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">บริษัท/ร้านซ่อม:</span>
              <span className="font-medium text-gray-800 dark:text-gray-200 text-right">
                {Array.isArray(selectedPO.supplier_list)
                  ? selectedPO.supplier_list.map((s: any) => s.supplier_name).join(", ")
                  : selectedPO.action_name || "-"}
              </span>
            </div>
            <div className="flex justify-between border-b pb-2 dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">วันที่ส่งซ่อม:</span>
              <span className="text-gray-800 dark:text-gray-200">
                {selectedPO.assigned_date ? `${selectedPO.assigned_date} น.` : "-"}
              </span>
            </div>
            <div className="flex justify-between border-b pb-2 dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">ค่าใช้จ่าย:</span>
              <span className="font-semibold text-red-600">
                {selectedPO.expenses
                  ? `${Number(selectedPO.expenses).toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })} บาท`
                  : "-"}
              </span>
            </div>
            {selectedPO.carry_out_repairs && (
              <div className="border-b pb-2 dark:border-gray-700">
                <span className="text-gray-500 dark:text-gray-400 block mb-1">
                  รายการสั่งซ่อม:
                </span>
                <span className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                  {selectedPO.carry_out_repairs}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-1">
              <span className="text-gray-500 dark:text-gray-400">สถานะการอนุมัติ:</span>
              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
                MD อนุมัติแล้ว (สร้าง PO เรียบร้อย)
              </span>
            </div>
          </div>
        )}
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setIsPOModalOpen(false);
              setSelectedPO(null);
            }}
            className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
          >
            ปิด
          </button>
        </div>
      </Modal>
    </div>
  );
}
