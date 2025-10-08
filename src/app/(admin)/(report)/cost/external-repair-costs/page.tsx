// "use client";
// import { useState, useCallback, useEffect } from "react";
// import dayjs from "dayjs";
// import buddhistEra from "dayjs/plugin/buddhistEra";
// import customParseFormat from "dayjs/plugin/customParseFormat";
// import PageBreadCrumb from "@/components/common/PageBreadCrumb";
// import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
// import SearchForm from "./searchForm";
// import callApi, { API_BASE_URL } from "@/services/api";
// import * as XLSX from "sheetjs-style";
// import { saveAs } from "file-saver";
// import { calculateElapsedTimeWithOverdue } from "@/utils/timeUtils";
// import StatusServiceBadge from "@/components/ui/badges/StatusServiceBadge";
// import Star from "@/components/ui/badges/StarDisplay";
// import ProgressBar from "@/components/ui/progressbar/ProgressBar";

// dayjs.extend(buddhistEra);
// dayjs.extend(customParseFormat);
// dayjs.locale("th");

// export interface ResponseApi {
//   total: number;
//   perPage: string;
//   page: string;
//   data: Data[];
// }

// export interface Data {
//   no: number;
//   month: string;
//   running_no: number;
//   expenses: string;
//   average: string;
// }

// // helper function
// const parseThaiMonthToIso = (thaiMonthText: string): string | null => {
//   if (!thaiMonthText) return null;

//   // รายชื่อเดือนภาษาไทย
//   const thaiMonths: Record<string, string> = {
//     มกราคม: "01",
//     กุมภาพันธ์: "02",
//     มีนาคม: "03",
//     เมษายน: "04",
//     พฤษภาคม: "05",
//     มิถุนายน: "06",
//     กรกฎาคม: "07",
//     สิงหาคม: "08",
//     กันยายน: "09",
//     ตุลาคม: "10",
//     พฤศจิกายน: "11",
//     ธันวาคม: "12",
//   };

//   // แยกข้อความ เช่น "กันยายน 2568"
//   const parts = thaiMonthText.trim().split(" ");
//   if (parts.length < 2) return null;

//   const [monthTh, yearTh] = parts;
//   const monthNum = thaiMonths[monthTh];
//   if (!monthNum) return null;

//   // แปลงปี พ.ศ. → ค.ศ.
//   const year = parseInt(yearTh, 10) - 543;

//   return `${year}-${monthNum}`; // → "2025-09"
// };

// export default function RepairBuildingConstructPage() {
//   // const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
//   const [filters, setFilters] = useState<any>({});
//   const [loading, setLoading] = useState(false);
//   const [data, setData] = useState<RowData[]>([]);
//   const [totalCount, setTotalCount] = useState<number>(0);
//   const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
//   const [detailLoading, setDetailLoading] = useState(false);
//   const [detailData, setDetailData] = useState<any[]>([]);

//   const handleRunningNoClick = async (row: RowData) => {
//     try {
//       setDetailLoading(true);

//       // ใช้ค่าที่ต้องการส่งจาก row เช่น month หรือ id
//       const isoMonth = parseThaiMonthToIso(row.month);
//       if (!isoMonth) throw new Error("ไม่สามารถแปลงเดือนจากข้อมูลได้");

//       // ✅ เรียก API อย่างถูกต้อง (ไม่มี response ก่อนหน้ามาใช้ใน URL)
//       const response = await callApi<any>(
//         `${API_BASE_URL}/v1/repair-service-assign-records/list?is_supplier=1&page=1&perPage=10&order=create_date&sort=desc&status=4&month=${isoMonth}`
//       );

//       console.log("HANDLE RUNNING NO CLICK ROW ::: ", row);

//       console.log("HANDLE RUNNING NO CLICK ::: ", response);

//       // ✅ ตรวจสอบข้อมูลก่อนเซ็ต
//       setDetailData(response?.data ?? []);
//     } catch (error) {
//       console.error("Error fetching supplier list:", error);
//       // TODO: แสดง toast/error message
//     } finally {
//       setDetailLoading(false);
//     }
//   };

//   const fetchData = useCallback(
//     async ({
//       page,
//       pageSize,
//       sortColumn,
//       sortDirection,
//     }: {
//       page: number;
//       pageSize: number;
//       sortColumn: string | null;
//       sortDirection: "asc" | "desc";
//     }) => {
//       setLoading(true);
//       const query = new URLSearchParams({
//         page: page.toString(),
//         perPage: pageSize.toString(),
//         order: sortColumn || "",
//         sort: sortDirection,
//         ...(filters.startMonth && {
//           start_date: beMonthToISO(filters.startMonth),
//         }),
//         ...(filters.endMonth && {
//           end_date: beMonthToISO(filters.endMonth),
//         }),
//         ...(filters.statusFilter && {
//           repair_type_id: filters.statusFilter.value,
//         }),
//         ...(filters.companyFilter && {
//           company_id: filters.companyFilter.value,
//         }),
//         ...(filters.partFilter && {
//           part_id: filters.partFilter.value,
//         }),
//         ...(filters.departmentFilter && {
//           department_id: filters.departmentFilter.value,
//         }),
//       });

//       const response = await callApi<ResponseApi>(
//         `${API_BASE_URL}/v1/report/cost/external-repair-costs?${query.toString()}`
//       );
//       const enrichedData = response.data.map((data, index) => ({
//         ...data,
//         id: (page - 1) * pageSize + index + 1,
//       }));
//       setData(enrichedData);
//       setTotalCount(response.total);
//       setLoading(false);
//     },
//     [refetchTrigger]
//   );

//   /* ――― helper: "มกราคม 2568" -> "2025-01" ――― */
//   const beMonthToISO = (thai: string) => {
//     if (!thai) return "";
//     const d = dayjs(thai, "MMMM BBBB", "th");
//     return d.isValid() ? d.format("YYYY-MM") : "";
//   };

//   const exportToExcel = async () => {
//     if (data.length === 0) return;

//     const exportData = data.map((r) => ({
//       ลำดับ: r.id,
//       "เดือน/ปี": r.month,
//       จำนวนใบงาน: r.running_no,
//       "ค่าใช้จ่ายรวม (บาท)": r.expenses,
//       "ค่าเฉลี่ย/งาน (บาท)": r.average,
//     }));

//     const ws = XLSX.utils.json_to_sheet(exportData);

//     type CellAlignment = {
//       horizontal?: "left" | "center" | "right";
//       vertical?: "top" | "center" | "bottom";
//       wrapText?: boolean;
//     };

//     const fieldAlignMap: Record<string, CellAlignment> = {
//       ลำดับ: { horizontal: "center" },
//       "เดือน/ปี": { horizontal: "left" },
//       จำนวนใบงาน: { horizontal: "center" },
//       "ค่าใช้จ่ายรวม (บาท)": { horizontal: "right" },
//       "ค่าเฉลี่ย/งาน (บาท)": { horizontal: "right" },
//     };

//     const range = XLSX.utils.decode_range(ws["!ref"]!);
//     const headers: string[] = [];

//     // Get headers (assume first row is header)
//     for (let C = range.s.c; C <= range.e.c; ++C) {
//       const cellRef = XLSX.utils.encode_cell({ c: C, r: range.s.r });
//       const cell = ws[cellRef];
//       headers.push(cell?.v);
//     }

//     // Apply alignment based on header
//     for (let R = range.s.r; R <= range.e.r; ++R) {
//       for (let C = range.s.c; C <= range.e.c; ++C) {
//         const cellRef = XLSX.utils.encode_cell({ c: C, r: R });
//         const cell = ws[cellRef];
//         if (!cell) continue;

//         const header = headers[C];
//         const alignStyle = fieldAlignMap[header];

//         if (alignStyle) {
//           cell.s = {
//             alignment: {
//               ...alignStyle,
//               vertical: "center",
//             },
//           };
//         }
//       }
//     }

//     // Calculate column widths based on max length of content + headers
//     const colWidths = headers.map((header) => {
//       const maxLength = Math.max(
//         header ? header.toString().length : 10,
//         ...exportData.map((row) => {
//           const val = row[header as keyof typeof row];
//           return val ? val.toString().length : 0;
//         })
//       );
//       return { wch: Math.min(maxLength + 2, 50) };
//     });

//     ws["!cols"] = colWidths;

//     const wb = XLSX.utils.book_new();
//     XLSX.utils.book_append_sheet(wb, ws, "Summary");

//     const excelBuffer = XLSX.write(wb, {
//       bookType: "xlsx",
//       type: "array",
//       cellStyles: true,
//     });

//     const blob = new Blob([excelBuffer], {
//       type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
//     });

//     saveAs(
//       blob,
//       `external_repair_summary_${dayjs().format("YYYYMMDD_HHmm")}.xlsx`
//     );
//   };

//   /* เอาค่าจาก SearchForm */
//   const handleSearch = (f: any) => setFilters(f);

//   useEffect(() => {
//     setRefetchTrigger((prev) => prev + 1);
//   }, [filters]);

//   const handleResetForm = () => {
//     setRefetchTrigger((prev) => prev + 1);
//   };

//   return (
//     <div className="p-4">
//       <PageBreadCrumb
//         pageTitle="สรุปค่าใช้จ่ายจากการส่งซ่อมภายนอก"
//         pageName={["รายงาน", "สรุปค่าใช้จ่ายจากการส่งซ่อมภายนอก"]}
//         paths={["", ""]}
//       />

//       <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
//         <SearchForm onSearch={handleSearch} onReset={handleResetForm} />

//         <div className="overflow-x-auto mt-4">
//           <div className="flex justify-end mt-2 mb-4">
//             <button
//               onClick={exportToExcel}
//               disabled={loading || data.length === 0}
//               className={`rounded px-4 py-2 text-sm font-medium text-white transition
//       ${
//         loading || data.length === 0
//           ? "bg-gray-400 cursor-not-allowed"
//           : "bg-green-600 hover:bg-green-700"
//       }`}
//             >
//               Download Excel
//             </button>
//           </div>
//           <DataTable
//             id="external-expenses"
//             className="w-full text-sm"
//             columns={[
//               { id: "id", label: "ลำดับ", align: "center", nowrap: true },
//               {
//                 id: "month",
//                 label: "เดือน/ปี",
//                 align: "left",
//                 nowrap: true,
//               },
//               {
//                 id: "running_no",
//                 label: "จำนวนรายการ",
//                 align: "center",
//                 nowrap: true,
//                 // ทำให้ cell คลิกได้
//                 renderCell: (value, row) => (
//                   <button
//                     type="button"
//                     className="text-blue-600 underline underline-offset-2 hover:no-underline focus:outline-none focus:ring px-1"
//                     onClick={(e) => {
//                       e.stopPropagation(); // กันไม่ให้ไปยิง onRowClick ของทั้งแถว
//                       handleRunningNoClick(row); // โหลดข้อมูลตารางอีกตัว
//                     }}
//                     onKeyDown={(e) => {
//                       if (e.key === "Enter" || e.key === " ") {
//                         e.preventDefault();
//                         e.stopPropagation();
//                         handleRunningNoClick(row);
//                       }
//                     }}
//                     aria-label={`โหลดรายละเอียดเดือน ${row.month}`}
//                   >
//                     {value}
//                   </button>
//                 ),
//               },
//               {
//                 id: "expenses",
//                 label: "ค่าใช้จ่ายรวม (บาท)",
//                 align: "right",
//                 nowrap: true,
//               },
//               {
//                 id: "average",
//                 label: "ค่าเฉลี่ย/งาน (บาท)",
//                 align: "right",
//                 nowrap: true,
//               },
//             ]}
//             data={data}
//             hasPagination={true}
//             onFetchData={fetchData}
//             totalCount={totalCount}
//             isLoading={loading}
//             pageSizeOptions={[10, 25, 50, 100]}
//             defaultSortColumn="id" // เรียงลำดับเริ่มต้นด้วยคอลัมน์ที่มี id เป็น "name"
//             defaultSortDirection="desc" // เรียงลำดับแบบ descending
//             stateSave={true}
//             stateDuration={0}
//           />
//           <div className="mt-3">
//             <DataTable
//               key={refetchTrigger}
//               className="w-full text-sm"
//               id="user-groups-table"
//               columns={[
//                 { id: "id", label: "ลำดับ", align: "center", sortable: true },
//                 {
//                   id: "ticket_no_assign",
//                   label: "เลขที่แจ้งซ่อม",
//                   align: "left",
//                   nowrap: true,
//                   sortable: true,
//                   renderCell: (_, row) => (
//                     <div style={{ lineHeight: "1.2", margin: 0, padding: 0 }}>
//                       <a
//                         href={`/external-repair-list/form/${row.serviceReq_id}?mode=view&type=external&no=${row.ticket_no_assign}`}
//                         target="_blank"
//                         rel="noopener noreferrer"
//                         style={{
//                           textDecoration: "underline",
//                           color: "#0070f3",
//                           display: "inline-block",
//                           lineHeight: "1.2",
//                           margin: 0,
//                           padding: 0,
//                         }}
//                       >
//                         {row.ticket_no ?? "-"}
//                       </a>
//                       <br />
//                       <span
//                         style={{
//                           color: "#0070f3",
//                           lineHeight: "1.2",
//                           display: "inline-block",
//                           margin: 0,
//                           padding: 0,
//                         }}
//                       >
//                         {row.ticket_no_assign ?? ""}
//                       </span>
//                     </div>
//                   ),
//                 },
//                 {
//                   id: "create_date",
//                   label: "วันที่แจ้งซ่อม",
//                   align: "left",
//                   nowrap: true,
//                   sortable: true,
//                   renderCell: (value) => <p>{value && `${value} น.`}</p>,
//                   // renderCell: (_, row) => formatDateThaiTime(row.create_date),
//                 },
//                 {
//                   id: "service_contact",
//                   label: "ผู้ขอรับบริการ",
//                   align: "left",
//                   nowrap: true,
//                   sortable: true,
//                   renderCell: (value) => (
//                     <div dangerouslySetInnerHTML={{ __html: String(value) }} />
//                   ),
//                 },
//                 {
//                   id: "detail",
//                   label: "รายละเอียดของปัญหาที่แจ้งซ่อม",
//                   align: "left",
//                   width: "200px",
//                   sortable: true,
//                   renderCell: (_, row) => {
//                     const assignList = row.serviceReq_assignList;

//                     if (!Array.isArray(assignList) || assignList.length === 0) {
//                       return <span>-</span>;
//                     }

//                     return (
//                       <div
//                         style={{ minWidth: 200, maxWidth: 360, width: 360 }}
//                         className="whitespace-normal break-words"
//                       >
//                         {assignList.map((assign: any, idx: number) => (
//                           <div key={idx} className="mb-2">
//                             <div className="font-medium text-gray-900">
//                               {assign.xVehicleID_c} | {assign.EquipDescription}
//                               &nbsp;
//                               {assign.FileData.length > 0 ? (
//                                 <svg
//                                   className="w-4 h-4 ml-2 inline-block text-gray-500"
//                                   fill="none"
//                                   stroke="currentColor"
//                                   viewBox="0 0 24 24"
//                                 >
//                                   <path
//                                     strokeLinecap="round"
//                                     strokeLinejoin="round"
//                                     strokeWidth={2}
//                                     d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
//                                   />
//                                 </svg>
//                               ) : (
//                                 ""
//                               )}
//                             </div>
//                             <div className=" text-gray-900">
//                               {assign.problem_detail}
//                             </div>
//                             {/* bullet repair list */}
//                             {Array.isArray(assign.repair_list) &&
//                               assign.repair_list.length > 0 && (
//                                 <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
//                                   {assign.repair_list.map(
//                                     (r: any, i: number) => (
//                                       <li key={i}>{r.repair_list_name}</li>
//                                     )
//                                   )}
//                                 </ul>
//                               )}

//                             {/* คั่นระหว่างรายการ */}
//                             {idx < assignList.length - 1 && (
//                               <hr className="my-2 border-t border-gray-200" />
//                             )}
//                           </div>
//                         ))}
//                       </div>
//                     );
//                   },
//                 },
//                 {
//                   id: "solution_detail",
//                   label: "ผลการดำเนินงาน",
//                   align: "left",
//                   width: "200px",
//                   sortable: true,
//                   renderCell: (value) => (
//                     <div
//                       style={{ minWidth: 200, maxWidth: 360, width: 360 }}
//                       className="whitespace-normal break-words"
//                       dangerouslySetInnerHTML={{
//                         __html: String(value).replace(/\n/g, "<br />"),
//                       }}
//                     />
//                   ),
//                 },
//                 {
//                   id: "assigned_date",
//                   label: "วันที่เริ่ม",
//                   align: "left",
//                   nowrap: true,
//                   sortable: true,
//                   renderCell: (value) => <p>{value && `${value} น.`}</p>,
//                   // renderCell: (_, row) => formatDateThaiTime(row.assigned_date),
//                 },
//                 {
//                   // id: 'estimate_date',
//                   id: "finish_date",
//                   label: "เสร็จสิ้นภายในวันที่",
//                   align: "left",
//                   nowrap: true,
//                   sortable: true,
//                   renderCell: (_, row) => {
//                     const dateToShow =
//                       row.status === "ดำเนินการเสร็จแล้ว"
//                         ? row.finish_date
//                         : "";
//                     // row.status === 'ดำเนินการเสร็จแล้ว'
//                     // ? row.finish_date
//                     // : row.estimate_date;

//                     return <p>{dateToShow && `${dateToShow} น.`}</p>;
//                   },
//                 },
//                 {
//                   id: "action_name",
//                   label: "บริษัท/ร้านซ่อม",
//                   align: "left",
//                   nowrap: true,
//                   sortable: true,
//                   renderCell: (_, row) => {
//                     if (
//                       Array.isArray(row.supplier_list) &&
//                       row.supplier_list.some((s: any) => s.supplier_id)
//                     ) {
//                       const supplierNames = row.supplier_list
//                         .map((supplier: any) => supplier.supplier_name)
//                         .join(", ");
//                       return <>{supplierNames}</>;
//                     }

//                     return <></>;
//                   },
//                 },
//                 {
//                   id: "status",
//                   label: "สถานะ",
//                   align: "center",
//                   nowrap: true,
//                   sortable: true,
//                   renderCell: (value, row: RowData) => {
//                     const { label, isOverdue } =
//                       calculateElapsedTimeWithOverdue(row as any);
//                     return (
//                       <>
//                         {value ? (
//                           <StatusServiceBadge status={value.toString()} />
//                         ) : (
//                           ""
//                         )}
//                         <div style={{ color: "#0070f3" }}>
//                           ระยะเวลาซ่อม
//                           <br />
//                           {label}
//                           {isOverdue && (
//                             <span
//                               style={{ color: "red", marginLeft: 4 }}
//                               title="เกินเวลาที่ประเมินไว้"
//                             >
//                               ⏰
//                             </span>
//                           )}
//                         </div>
//                         {row.is_assessment ? (
//                           <Star rating={row.assessment_star} />
//                         ) : (
//                           ""
//                         )}
//                         {row.evaluation_grade && row.evaluation_score && (
//                           <div style={{ fontSize: "12px" }}>
//                             เกรด : {row.evaluation_grade} | คะแนน :{" "}
//                             {row.evaluation_score}
//                           </div>
//                         )}
//                       </>
//                     );
//                   },
//                 },
//                 {
//                   id: "percen",
//                   label: "% งานแล้วเสร็จ",
//                   align: "left",
//                   nowrap: true,
//                   sortable: true,
//                   renderCell: (_, row) => (
//                     <ProgressBar
//                       value={row.status === "ดำเนินการเสร็จแล้ว" ? 100 : 0}
//                       height="6"
//                       displayText={true}
//                     />
//                   ),
//                 },
//               ]}
//               isLoading={loading}
//               data={data}
//               // data={externalRepairList}
//               totalCount={totalCount}
//               hasPagination={true}
//               initialPageSize={10}
//               pageSizeOptions={[10, 25, 50, 100]}
//               onFetchData={fetchServiceList}
//               defaultSortColumn="create_date"
//               defaultSortDirection="desc"
//               stateSave={true}
//               stateDuration={0}
//             />
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

"use client";
import { useState, useCallback, useEffect } from "react";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import customParseFormat from "dayjs/plugin/customParseFormat";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import SearchForm from "./searchForm";
import callApi, { API_BASE_URL } from "@/services/api";
import * as XLSX from "sheetjs-style";
import { saveAs } from "file-saver";
import { calculateElapsedTimeWithOverdue } from "@/utils/timeUtils";
import StatusServiceBadge from "@/components/ui/badges/StatusServiceBadge";
import Star from "@/components/ui/badges/StarDisplay";
import ProgressBar from "@/components/ui/progressbar/ProgressBar";

dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.locale("th");

export interface ResponseApi {
  total: number;
  perPage: string;
  page: string;
  data: Data[];
}

export interface Data {
  no: number;
  month: string;
  running_no: number;
  expenses: string;
  average: string;
}

/* ――― helper: "กันยายน 2568" -> "2025-09" ――― */
const parseThaiMonthToIso = (thaiMonthText: string): string | null => {
  if (!thaiMonthText) return null;
  const thaiMonths: Record<string, string> = {
    มกราคม: "01",
    กุมภาพันธ์: "02",
    มีนาคม: "03",
    เมษายน: "04",
    พฤษภาคม: "05",
    มิถุนายน: "06",
    กรกฎาคม: "07",
    สิงหาคม: "08",
    กันยายน: "09",
    ตุลาคม: "10",
    พฤศจิกายน: "11",
    ธันวาคม: "12",
  };
  const parts = thaiMonthText.trim().split(" ");
  if (parts.length < 2) return null;
  const [monthTh, yearTh] = parts;
  const monthNum = thaiMonths[monthTh];
  if (!monthNum) return null;
  const year = parseInt(yearTh, 10) - 543;
  return `${year}-${monthNum}`;
};

/* ――― helper: "มกราคม 2568" -> "2025-01" ――― */
const beMonthToISO = (thai: string) => {
  if (!thai) return "";
  const d = dayjs(thai, "MMMM BBBB", "th");
  return d.isValid() ? d.format("YYYY-MM") : "";
};

export default function RepairBuildingConstructPage() {
  // ─── Global states ──────────────────────────────────────────────────────────
  const [filters, setFilters] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<RowData[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);

  // ─── Detail table states ────────────────────────────────────────────────────
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<any[]>([]);
  const [detailTotalCount, setDetailTotalCount] = useState<number>(0);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedMonthLabel, setSelectedMonthLabel] = useState<string | null>(
    null
  );
  const [selectedMonthIso, setSelectedMonthIso] = useState<string | null>(null);

  // ─── Top table: server-side fetch ───────────────────────────────────────────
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
      sortDirection: "asc" | "desc";
    }) => {
      setLoading(true);
      try {
        const query = new URLSearchParams({
          page: page.toString(),
          perPage: pageSize.toString(),
          order: sortColumn || "",
          sort: sortDirection,
          ...(filters.startMonth && {
            start_date: beMonthToISO(filters.startMonth),
          }),
          ...(filters.endMonth && { end_date: beMonthToISO(filters.endMonth) }),
          ...(filters.statusFilter && {
            repair_type_id: filters.statusFilter.value,
          }),
          ...(filters.companyFilter && {
            company_id: filters.companyFilter.value,
          }),
          ...(filters.partFilter && { part_id: filters.partFilter.value }),
          ...(filters.departmentFilter && {
            department_id: filters.departmentFilter.value,
          }),
        });

        const response = await callApi<ResponseApi>(
          `${API_BASE_URL}/v1/report/cost/external-repair-costs?${query.toString()}`
        );

        const enrichedData = response.data.map((r, index) => ({
          ...r,
          id: (page - 1) * pageSize + index + 1,
        }));

        setData(enrichedData);
        setTotalCount(response.total);
      } finally {
        setLoading(false);
      }
    },
    [refetchTrigger] // รีเฟรชเมื่อ trigger เปลี่ยน (จากค้นหา/รีเซ็ต)
  );

  // ─── Bottom table: server-side fetch (per selected month) ───────────────────
  const fetchDetailData = useCallback(
    async ({
      page = 1,
      pageSize = 10,
      sortColumn = "create_date",
      sortDirection = "desc",
    }: {
      page?: number;
      pageSize?: number;
      sortColumn?: string | null;
      sortDirection?: "asc" | "desc";
    }) => {
      if (!selectedMonthIso) return; // ยังไม่เลือกเดือนจากการคลิกตารางบน

      try {
        setDetailLoading(true);

        const query = new URLSearchParams({
          is_supplier: "1",
          page: String(page),
          perPage: String(pageSize),
          order: sortColumn || "create_date",
          sort: sortDirection || "desc",
          status: "4", // ตาม requirement ตารางล่างโชว์งานเสร็จสิ้น
          month: selectedMonthIso, // เดือนรูปแบบ YYYY-MM จากการคลิก
        });

        // ใช้ endpoint รายการใบงาน (ภายนอก)
        const response = await callApi<{ data: any[]; total: number }>(
          `${API_BASE_URL}/v1/repair-service-assign-records/list?${query.toString()}`
        );

        const enrichedData = (response.data ?? []).map((item, idx) => {
          // คำนวณช่วงเวลาซ่อมแบบเดียวกับ fetchServiceList
          const start = dayjs(item.start_date);
          const end = dayjs(item.end_date);
          const diff = end.diff(start, "minute");

          let repairDuration = "";
          if (diff > 0) {
            const d = Math.floor(diff / 1440);
            const h = Math.floor((diff % 1440) / 60);
            const m = diff % 60;
            repairDuration = `${d > 0 ? d + " วัน " : ""}${h} ชม. ${m} นาที`;
          }

          // รวมข้อความ solution_detail + แสดงค่าใช้จ่าย
          const solutionDetailHtml = (() => {
            const resultText = item.solution_detail ?? "";
            const cost = item.expenses ?? "";
            if (cost && !isNaN(Number(cost))) {
              const formattedCost = Number(cost).toLocaleString();
              return `${resultText}<br/><span style="color:red">ค่าใช้จ่าย : ${formattedCost} บาท</span>`;
            }
            return resultText;
          })();

          return {
            ...item,
            id: (page - 1) * pageSize + idx + 1,
            create_date: item.create_date,
            // service_contact เป็น HTML เหมือนด้านบน
            service_contact: `
            ${item.create_by_name ?? ""}<br/>
            ตำแหน่ง ${item.positions ?? "-"}<br/>
            <span style="color:#858585">แผนก ${
              item.department_name ?? "-"
            }</span><br/>
            <span style="color:#858585">โทร. ${item.user_phone ?? "-"}</span>
          `,
            detail: item.detail || "",
            solution_detail: solutionDetailHtml,
            assigned_date: item.assigned_date || "",
            estimate_date: item.estimate_date || "",
            // เพิ่ม field เผื่อจะใช้โชว์เวลาซ่อม
            repair_duration: repairDuration,
            // ให้คอลัมน์ ProgressBar ใช้
            service_progress: Number(item.service_progress ?? 0),
          };
        });

        setDetailData(enrichedData);
        setDetailTotalCount(response.total ?? 0);
      } catch (e) {
        console.error("fetchDetailData error:", e);
        setDetailData([]);
        setDetailTotalCount(0);
      } finally {
        setDetailLoading(false);
      }
    },
    [selectedMonthIso]
  );

  // ─── Click on running_no: set month & show detail & reset to page 1 ────────
  const handleRunningNoClick = (row: RowData) => {
    const isoMonth = parseThaiMonthToIso(row.month);
    if (!isoMonth) {
      console.error("ไม่สามารถแปลงเดือนจากข้อมูลได้");
      return;
    }

    setSelectedMonthLabel(row.month); // เช่น "กันยายน 2568"
    setSelectedMonthIso(isoMonth); // เช่น "2025-09"
    setShowDetail(true);

    // เคลียร์ข้อมูลเก่าก่อนโหลดใหม่ (ให้เห็น loading ชัด)
    setDetailData([]);
    setDetailTotalCount(0);

    // ✅ รีเฟรชคีย์ให้ DataTable ล่างรีเซ็ตไปหน้าแรกเสมอ (ดู key ด้านล่าง)
    setRefetchTrigger((prev) => prev + 1);
  };

  // ─── Export Excel (top table) ──────────────────────────────────────────────
  const exportToExcel = async () => {
    if (data.length === 0) return;

    const exportData = data.map((r) => ({
      ลำดับ: r.id,
      "เดือน/ปี": r.month,
      จำนวนใบงาน: r.running_no,
      "ค่าใช้จ่ายรวม (บาท)": r.expenses,
      "ค่าเฉลี่ย/งาน (บาท)": r.average,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);

    type CellAlignment = {
      horizontal?: "left" | "center" | "right";
      vertical?: "top" | "center" | "bottom";
      wrapText?: boolean;
    };

    const fieldAlignMap: Record<string, CellAlignment> = {
      ลำดับ: { horizontal: "center" },
      "เดือน/ปี": { horizontal: "left" },
      จำนวนใบงาน: { horizontal: "center" },
      "ค่าใช้จ่ายรวม (บาท)": { horizontal: "right" },
      "ค่าเฉลี่ย/งาน (บาท)": { horizontal: "right" },
    };

    const range = XLSX.utils.decode_range(ws["!ref"]!);
    const headers: string[] = [];

    // headers (row 0)
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellRef = XLSX.utils.encode_cell({ c: C, r: range.s.r });
      const cell = ws[cellRef];
      headers.push(cell?.v);
    }

    // apply alignment by header
    for (let R = range.s.r; R <= range.e.r; ++R) {
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cellRef = XLSX.utils.encode_cell({ c: C, r: R });
        const cell = ws[cellRef];
        if (!cell) continue;
        const header = headers[C];
        const alignStyle = fieldAlignMap[header];
        if (alignStyle) {
          (cell as any).s = {
            alignment: { ...alignStyle, vertical: "center" },
          };
        }
      }
    }

    // autosize
    const colWidths = headers.map((header) => {
      const maxLength = Math.max(
        header ? header.toString().length : 10,
        ...exportData.map((row) => {
          const val = row[header as keyof typeof row];
          return val ? val.toString().length : 0;
        })
      );
      return { wch: Math.min(maxLength + 2, 50) };
    });

    (ws as any)["!cols"] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Summary");

    const excelBuffer = XLSX.write(wb, {
      bookType: "xlsx",
      type: "array",
      cellStyles: true,
    });

    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(
      blob,
      `external_repair_summary_${dayjs().format("YYYYMMDD_HHmm")}.xlsx`
    );
  };

  // ─── Search / Reset handlers ───────────────────────────────────────────────
  const handleSearch = (f: any) => setFilters(f);

  useEffect(() => {
    // refetch top table
    setRefetchTrigger((prev) => prev + 1);
    // hide & reset bottom table when search changes
    setShowDetail(false);
    setDetailData([]);
    setDetailTotalCount(0);
    setSelectedMonthLabel(null);
    setSelectedMonthIso(null);
  }, [filters]);

  const handleResetForm = () => {
    setRefetchTrigger((prev) => prev + 1);
    setShowDetail(false);
    setDetailData([]);
    setDetailTotalCount(0);
    setSelectedMonthLabel(null);
    setSelectedMonthIso(null);
  };

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="สรุปค่าใช้จ่ายจากการส่งซ่อมภายนอก"
        pageName={["รายงาน", "สรุปค่าใช้จ่ายจากการส่งซ่อมภายนอก"]}
        paths={["", ""]}
      />

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <SearchForm onSearch={handleSearch} onReset={handleResetForm} />

        <div className="overflow-x-auto mt-4">
          {/* Export */}
          <div className="flex justify-end mt-2 mb-4">
            <button
              onClick={exportToExcel}
              disabled={loading || data.length === 0}
              className={`rounded px-4 py-2 text-sm font-medium text-white transition
              ${
                loading || data.length === 0
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-green-600 hover:bg-green-700"
              }`}
            >
              Download Excel
            </button>
          </div>

          {/* ── Top summary table ───────────────────────────────────────────── */}
          <DataTable
            id="external-expenses"
            className="w-full text-sm"
            columns={[
              { id: "id", label: "ลำดับ", align: "center", nowrap: true },
              { id: "month", label: "เดือน/ปี", align: "left", nowrap: true },
              {
                id: "running_no",
                label: "จำนวนรายการ",
                align: "center",
                nowrap: true,
                renderCell: (value, row) => (
                  <button
                    type="button"
                    className="text-blue-600 underline underline-offset-2 hover:no-underline focus:outline-none focus:ring px-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRunningNoClick(row);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        handleRunningNoClick(row);
                      }
                    }}
                    aria-label={`โหลดรายละเอียดเดือน ${row.month}`}
                  >
                    {value}
                  </button>
                ),
              },
              {
                id: "expenses",
                label: "ค่าใช้จ่ายรวม (บาท)",
                align: "right",
                nowrap: true,
              },
              {
                id: "average",
                label: "ค่าเฉลี่ย/งาน (บาท)",
                align: "right",
                nowrap: true,
              },
            ]}
            data={data}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="id"
            defaultSortDirection="desc"
            stateSave={true}
            stateDuration={0}
          />

          {/* ── Bottom detail table (hidden until click) ───────────────────── */}
          {showDetail && (
            <div className="mt-6 border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold">
                  รายการส่งซ่อมภายนอกเดือน{" "}
                  {selectedMonthLabel ?? "-"}
                </h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="rounded px-3 py-1.5 text-sm bg-gray-200 hover:bg-gray-300"
                    onClick={() => {
                      setShowDetail(false);
                      setDetailData([]);
                      setDetailTotalCount(0);
                      setSelectedMonthLabel(null);
                      setSelectedMonthIso(null);
                    }}
                  >
                    ซ่อนตาราง
                  </button>
                </div>
              </div>
              <DataTable
                key={`${selectedMonthIso ?? "none"}-${refetchTrigger}`} // รีเซ็ต instance → initialPage=1 ทำงานเสมอ
                id="external-expenses-detail"
                className="w-full text-sm"
                hasPagination={true}
                onFetchData={fetchDetailData} // ← ฟังก์ชันใหม่ที่แปลงข้อมูลตามต้องการ
                isLoading={detailLoading}
                data={detailData}
                totalCount={detailTotalCount}
                initialPageSize={10}
                pageSizeOptions={[10, 25, 50, 100]}
                defaultSortColumn="create_date"
                defaultSortDirection="desc"
                stateSave={false}
                columns={[
                  { id: "id", label: "ลำดับ", align: "center", sortable: true },
                  {
                    id: "ticket_no_assign",
                    label: "เลขที่แจ้งซ่อม",
                    align: "left",
                    nowrap: true,
                    sortable: true,
                    renderCell: (_: any, row: any) => (
                      <div style={{ lineHeight: "1.2", margin: 0, padding: 0 }}>
                        <a
                          href={`/external-repair-list/form/${row.serviceReq_id}?mode=view&type=external&no=${row.ticket_no_assign}`}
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
                      <div
                        dangerouslySetInnerHTML={{ __html: String(value) }}
                      />
                    ),
                  },
                  {
                    id: "detail",
                    label: "รายละเอียดของปัญหาที่แจ้งซ่อม",
                    align: "left",
                    width: "200px",
                    sortable: true,
                    renderCell: (_: any, row: any) => {
                      const assignList = row.serviceReq_assignList;
                      if (!Array.isArray(assignList) || assignList.length === 0)
                        return <span>-</span>;
                      return (
                        <div
                          style={{ minWidth: 200, maxWidth: 360, width: 360 }}
                          className="whitespace-normal break-words"
                        >
                          {assignList.map((assign: any, idx: number) => (
                            <div key={idx} className="mb-2">
                              <div className="font-medium text-gray-900">
                                {assign.xVehicleID_c} |{" "}
                                {assign.EquipDescription}
                                {assign.FileData.length > 0 && (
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
                                )}
                              </div>
                              <div className=" text-gray-900">
                                {assign.problem_detail}
                              </div>
                              {Array.isArray(assign.repair_list) &&
                                assign.repair_list.length > 0 && (
                                  <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                                    {assign.repair_list.map(
                                      (r: any, i: number) => (
                                        <li key={i}>{r.repair_list_name}</li>
                                      )
                                    )}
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
                    renderCell: (_: any, row: any) => {
                      const dateToShow =
                        row.status === "ดำเนินการเสร็จแล้ว"
                          ? row.finish_date
                          : "";
                      return <p>{dateToShow && `${dateToShow} น.`}</p>;
                    },
                  },
                  {
                    id: "action_name",
                    label: "บริษัท/ร้านซ่อม",
                    align: "left",
                    nowrap: true,
                    sortable: true,
                    renderCell: (_: any, row: any) => {
                      if (
                        Array.isArray(row.supplier_list) &&
                        row.supplier_list.some((s: any) => s.supplier_id)
                      ) {
                        const supplierNames = row.supplier_list
                          .map((s: any) => s.supplier_name)
                          .join(", ");
                        return <>{supplierNames}</>;
                      }
                      return <></>;
                    },
                  },
                  {
                    id: "status",
                    label: "สถานะ",
                    align: "center",
                    nowrap: true,
                    sortable: true,
                    renderCell: (value, row: RowData) => {
                      const { label, isOverdue } =
                        calculateElapsedTimeWithOverdue(row as any);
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
                          {(row as any).is_assessment ? (
                            <Star rating={(row as any).assessment_star} />
                          ) : (
                            ""
                          )}
                          {(row as any).evaluation_grade &&
                            (row as any).evaluation_score && (
                              <div style={{ fontSize: "12px" }}>
                                เกรด : {(row as any).evaluation_grade} | คะแนน :{" "}
                                {(row as any).evaluation_score}
                              </div>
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
                    renderCell: (_: any, row: any) => (
                      <ProgressBar
                        value={row.status === "ดำเนินการเสร็จแล้ว" ? 100 : 0}
                        height="6"
                        displayText={true}
                      />
                    ),
                  },
                ]}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
