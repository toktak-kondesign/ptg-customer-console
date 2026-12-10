"use client";
import * as React from "react";
import { useState, useCallback, ChangeEvent, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPaperclip } from "@fortawesome/free-solid-svg-icons";
import Swal, { SweetAlertResult } from "sweetalert2";
import { useRouter } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import TableActions from "@/components/ui/table/TableActions";
import { Modal } from "@/components/ui/modal";
import StatusServiceBadge from "@/components/ui/badges/StatusServiceBadge";
import ProgressBar from "@/components/ui/progressbar/ProgressBar";
import { usePermissions } from "@/context/PermissionContext";
import callApi, { API_BASE_URL } from "@/services/api";
import DatepickerSearch from "@/components/form/DatepickerSearch";
import Input from "@/components/form/input/InputField";
import dayjs from "dayjs";
import Star from "@/components/ui/badges/StarDisplay";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import TextArea from "@/components/form/input/TextArea";
import { showApiErrorAlert } from "@/utils/errorHandler";
import { useAuth } from "@/context/auth/AuthContext";
import PrintModal_V2 from "@/components/pdf/PrintModal_V2";
import ConstructPrintModal from "@/components/pdf/ConstructPrintModal";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";

dayjs.extend(buddhistEra);
dayjs.locale("th");
export interface ResponseServiceRecords {
  data: ServiceRecords[];
  total: number;
  perPage: number;
  page: string;
}
export interface ServiceRecords {
  id: number;
  serviceReq_id: string;
  ticket_no: string;
  serviceReq_date: string;
  empCode: string;
  positions: string;
  company_id: string;
  user_prefix_name: string;
  action_name: string;
  cancel_reason: string | null;
  cancel_date: string | null;
  cancel_user: string | null;
  percen: string | null;
  serviceStatus_id?: number;
  pj_ticket_no?: string | null;
  pj_serviceReq_id?: string | null;
}
interface Search {
  search: string;
  company_id: string;
  status: string | null;
  type_id: string | null;
  start_date: string;
  end_date: string;
}
interface ReactSelectOption {
  value: string;
  label: string;
}

export default function Page() {
  const router = useRouter();
  const { user } = useAuth();
  const { read_p, add_p, update_p } = usePermissions();
  const [cancelId, setCancelId] = useState<string | number | null>(null);
  const [activeRow, setActiveRow] = useState<RowData | null>(null);
  const [assessmentId, setAssessmentId] = useState<string | number | null>(
    null
  );

  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [serviceReccords, setServiceReccords] = useState<ServiceRecords[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionRepairStatus, setSelectedOptionRepairStatus] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [data, setData] = useState<RowData[]>([]);
  const [isOpenPrint, setIsOpenPrint] = useState<boolean>(false);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

  const [search, setSearch] = useState<Search>({
    search: "",
    company_id: "",
    status: "",
    type_id: "",
    start_date: "",
    end_date: "",
  });

  const [isPickAssignOpen, setIsPickAssignOpen] = useState<boolean>(false);
  const [pendingRecord, setPendingRecord] = useState<RowData | null>(null);
  const [chosenAssign, setChosenAssign] = useState<any>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedAssign, setSelectedAssign] = useState(null);
  const [selectedConstructRecord, setSelectedConstructRecord] =
    useState<any>(null);
  const [isConstructPrintModalOpen, setIsConstructPrintModalOpen] =
    useState<boolean>(false);

  const formatDateThai = (dateString?: string) => {
    if (!dateString) return "-";
    return dayjs(dateString).format("DD/MM/YYYY HH:mm") + " น.";
  };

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
      const query = new URLSearchParams({
        page: page.toString(),
        perPage: pageSize.toString(),
        order: sortColumn || "",
        sort: sortDirection,
        search: search.search ?? "",
        repair_type_id: search.type_id ?? "",
        serviceStatus_id: search.status ?? "",
        start_date: search.start_date ?? "",
        end_date: search.end_date ?? "",
      });

      const response = await callApi<ResponseServiceRecords>(
        `${API_BASE_URL}/v1/repair-service-records/list?${query.toString()}&includes_services=1`
      );
      const enrichedData = response.data.map((serviceRecords, index) => ({
        ...serviceRecords,
        id: (page - 1) * pageSize + index + 1,
      }));
      setServiceReccords(enrichedData);
      setData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger]
  );

  // const handlePrint = (id: string | number) => {
  //   const found = data.find((item) => item.serviceReq_id === id);
  //   setSelectedRecord(found || null);
  //   setIsOpenPrint(true);
  //   console.log('HANDLE PRINT CLICKED :::', id);
  // };
  const handlePrint = async (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    if (!found) return;

    if (
      (Number(found.serviceStatus_id) === 18 ||
        Boolean(found.pj_serviceReq_id)) &&
      found.pj_serviceReq_id
    ) {
      try {
        const pjData = await callApi<any>(
          `${API_BASE_URL}/v1/repair-building-construct/view/${found.pj_serviceReq_id}`,
          "GET"
        );
        const serviceReqList =
          pjData?.serviceReqList ?? pjData?.serviceReqListData ?? [];
        const mergedConstruct = {
          ...pjData,
          serviceReq_id: pjData?.serviceReq_id || found.pj_serviceReq_id,
          ticket_no: pjData?.ticket_no || found.pj_ticket_no || "-",
          action_name:
            pjData?.action_name ||
            pjData?.create_by_name ||
            found.action_name ||
            "-",
          empCode: pjData?.empCode || found.empCode || "-",
          positions: pjData?.positions || found.positions || "-",
          part_name: pjData?.part_name || found.part_name || "-",
          department_name:
            pjData?.department_name || found.department_name || "-",
          user_phone: pjData?.user_phone || found.user_phone || "-",
          serviceReq_date:
            pjData?.serviceReq_date || found.serviceReq_date || "-",
          create_date: pjData?.create_date || found.create_date || "",
          status: pjData?.status || found.status || "-",
          serviceReqList,
        };
        setSelectedConstructRecord(mergedConstruct);
        setIsConstructPrintModalOpen(true);
      } catch (error) {
        showApiErrorAlert(error);
      }
      return;
    }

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
      carry_out_repairs:
        a?.carry_out_repairs ?? (pendingRecord as any)?.carry_out_repairs,
      serviceReqAssign_id: a?.serviceReqAssign_id,
    };

    setChosenAssign(a);
    setSelectedRecord(merged as any);
    setSelectedAssign(assign);
    setIsPrintModalOpen(true);
  };

  const handleResetForm = () => {
    setSearch({
      search: "",
      company_id: "",
      status: "",
      type_id: "",
      start_date: "",
      end_date: "",
    });

    setSelectedOptionRepairType(null);
    setSelectedOptionRepairStatus(null);
    setResetKey((prev) => prev + 1); // บังคับให้ DatepickerSearch re-render
    setRefetchTrigger((prev) => prev + 1);
  };

  // Handler for rating
  const handleRate = (id: string | number) => {
    setIsOpen(true);
    setAssessmentId(id); // เก็บ id ที่ต้องการยกเลิก
  };

  const onCancel = (rowData: RowData) => {
    setCancelId(rowData.serviceReq_id); // เก็บ id ที่ต้องการยกเลิก
    setIsOpenCancel(true); // เปิด Modal
    setActiveRow(rowData);
  };

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format("YYYY-MM-DD");
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setSearch((prevData) => ({
      ...prevData,
      [name]:
        type === "radio"
          ? parseInt(value)
          : type === "checkbox"
            ? checked
              ? 1
              : 0
            : value,
    }));
  };

  const loadRepairTypeOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/repair_type`,
      "POST",
      {
        search: inputValue,
      }
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
      }));
      callback(options);
    });
  };

  const loadRepairStatusOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/serviceStatus`,
      "POST",
      {
        search: inputValue,
        status: "1,2,3,4,5,8,10,13,14,15,18",
      }
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
      }));
      callback(options);
    });
  };

  const handleAssessment = async () => {
    setIsOpen(false);

    Swal.fire({
      title: "ยืนยันการประเมินความพึงพอใจ?",
      text: "คุณต้องการบันทึกประเมินความพึงพอใจใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "ยืนยัน",
      cancelButtonText: "ยกเลิก",
    }).then(async (result: SweetAlertResult) => {
      if (result.isConfirmed && assessmentId !== null) {
        setLoading(true);
        try {
          const formData = new FormData();
          formData.append("is_assessment", "1");
          formData.append("assessment_remark", comment);
          formData.append("assessment_star", rating.toString());
          const response = await callApi(
            `${API_BASE_URL}/v1/repair-service-records/assessment/${assessmentId}`, // หรือส่งใน body ก็ได้
            "POST",
            formData
          );
          if (response) {
            Swal.fire({
              title: "ประเมินความพึงพอใจสำเร็จ",
              text: "ดำเนินการบันทึกประเมินความพึงพอใจเรียบร้อยแล้ว",
              icon: "success",
              showConfirmButton: false,
              timer: 1500,
              timerProgressBar: true,
            }).then(() => {
              setIsOpen(false);
              setRating(0);
              setHover(0);
              setComment("");
              setAssessmentId(null);
              setRefetchTrigger((prev) => prev + 1);
            });
          }
        } catch (error) {
          showApiErrorAlert(error);
        } finally {
          setLoading(false);
        }
      } else {
        setIsOpen(true);
      }
    });
  };

  const handleCancel = async () => {
    setIsOpenCancel(false);
    if (!comment.trim()) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาระบุเหตุผล",
        text: "คุณต้องกรอกเหตุผลในการยกเลิกก่อนดำเนินการต่อ",
      }).then(() => {
        setIsOpenCancel(true);
      });
      return;
    }

    Swal.fire({
      title: "ยืนยันการยกเลิก?",
      text: "คุณต้องการยกเลิกใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "ยืนยัน",
      cancelButtonText: "ยกเลิก",
    }).then(async (result: SweetAlertResult) => {
      if (result.isConfirmed && cancelId !== null) {
        setLoading(true);
        try {
          const formData = new FormData();
          formData.append("cancel_reason", comment);
          const response = await callApi(
            `${API_BASE_URL}/v1/repair-service-records/delete/${cancelId}`, // หรือส่งใน body ก็ได้
            "POST",
            formData
          );
          if (response) {
            Swal.fire({
              title: "ยกเลิกสำเร็จ",
              text: "ดำเนินการยกเลิกเรียบร้อยแล้ว",
              icon: "success",
              showConfirmButton: false,
              timer: 1500,
              timerProgressBar: true,
            }).then(() => {
              setActiveRow(null);
              setIsOpenCancel(false);
              setComment("");
              setCancelId(null); // clear ID หลังยกเลิก
              setRefetchTrigger((prev) => prev + 1);
            });
          }
        } catch (error) {
          showApiErrorAlert(error);
        } finally {
          setLoading(false);
        }
      } else {
        setIsOpenCancel(true);
      }
    });
  };

  const handleCloseCancelModal = () => {
    setIsOpenCancel(false);
    setComment("");
    setActiveRow(null);
    setCancelId(null);
  };

  const handleCloseAssessmentModal = () => {
    setIsOpen(false);
    setRating(0);
    setHover(0);
    setAssessmentId(null);
    setComment("");
  };

  return (
    <div className="p-2 md:p-4">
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
                  {assign?.ticket_no_assign || "-"}
                </div>
                <div className="text-xs text-gray-500">
                  วันที่มอบหมาย: {formatDateThai(assign?.assigned_date) ?? "-"}
                </div>
                <div className="text-xs text-gray-500">
                  ประเมินเสร็จ: {formatDateThai(assign?.estimate_date) ?? "-"}
                </div>
                {assign?.finish_date && (
                  <div className="text-xs text-gray-500">
                    เสร็จสิ้นภายในวันที่{" "}
                    {formatDateThai(assign?.finish_date) ?? "-"}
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
          (selectedRecord as any)?.ticket_no_assign ||
          (selectedRecord as any)?.ticket_no ||
          "no-ticket"
        }
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={{
          section1: {
            type: (selectedRecord as any)?.ticket_no_assign ? 2 : 1,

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

            // ใช้ ticket_no_assign ถ้ามี ไม่งั้น fallback ไป ticket_no เดิม
            ticket_no: (selectedRecord as any)?.ticket_no_assign
              ? (selectedRecord as any).ticket_no_assign
              : (selectedRecord as any)?.ticket_no || "-",

            // เก็บช่องนี้ไว้เผื่อ Template ภายใน PrintModal_V2 ต้องการแยกแสดง
            ticket_no_assign: (selectedRecord as any)?.ticket_no_assign || "-",
            ticket_no_assign_origin:
              (selectedRecord as any)?.ticket_no_assign || null,

            ticket_no_assign_alt:
              (selectedRecord as any)?.ticket_no_assign || undefined,

            // วันเวลาจาก assignment ถ้ามี (จะถูก set ตอน proceedPrintWithAssign)
            assigned_date:
              (selectedRecord as any)?.assigned_date ||
              selectedRecord?.assigned_date ||
              "-",
            estimate_date:
              (selectedRecord as any)?.estimate_date ||
              selectedRecord?.estimate_date ||
              "-",

            status: selectedRecord?.status || "-",

            // รายการงาน แทนที่ด้วยของ assignment ที่เลือกถ้ามี
            serviceReq_assignList: Array.isArray(
              (selectedRecord as any)?.serviceReq_assignList
            )
              ? (selectedRecord as any).serviceReq_assignList
              : [],

            diagnosis:
              (selectedRecord as any)?.diagnosis ??
              selectedRecord?.diagnosis ??
              "-",
            carry_out_repairs:
              (selectedRecord as any)?.carry_out_repairs ??
              selectedRecord?.carry_out_repairs ??
              "-",

            serviceReq_date: selectedRecord?.serviceReq_date || "-",
            staff_list: Array.isArray((selectedRecord as any)?.staff_list)
              ? (selectedRecord as any).staff_list.map(
                (staff: any) => `${staff.firstName_th} ${staff.lastName_th}`
              )
              : [],
            logoUrl: user?.logo,
          },
          section2: data,
        }}
      />

      {selectedConstructRecord && (
        <ConstructPrintModal
          key={
            selectedConstructRecord?.ticket_no_assign ||
            selectedConstructRecord?.ticket_no ||
            selectedConstructRecord?.serviceReq_id ||
            "no-construct-ticket"
          }
          isOpen={isConstructPrintModalOpen}
          onClose={() => {
            setIsConstructPrintModalOpen(false);
            setSelectedConstructRecord(null);
          }}
          data={{
            section1: {
              source: "repair_construction",
              type: selectedConstructRecord?.ticket_no_assign ? 2 : 1,
              id: selectedConstructRecord?.serviceReq_id,
              create_date: selectedConstructRecord?.create_date
                ? String(selectedConstructRecord.create_date).split(" ")[0]
                : "-",
              create_time: selectedConstructRecord?.create_date
                ? String(selectedConstructRecord.create_date).split(" ")[1] ||
                  "-"
                : "-",
              username:
                selectedConstructRecord?.action_name ||
                selectedConstructRecord?.create_by_name ||
                "-",
              user_code: selectedConstructRecord?.empCode || "-",
              position: selectedConstructRecord?.positions || "-",
              part_name: selectedConstructRecord?.part_name || "-",
              department: selectedConstructRecord?.department_name || "-",
              phone: selectedConstructRecord?.user_phone || "-",
              problem_detail:
                selectedConstructRecord?.serviceReqList?.[0]?.problem_detail ||
                "-",
              ticket_no: selectedConstructRecord?.ticket_no_assign
                ? selectedConstructRecord.ticket_no_assign
                : selectedConstructRecord?.ticket_no || "-",
              ticket_no_assign:
                selectedConstructRecord?.ticket_no_assign || "-",
              ticket_no_assign_origin:
                selectedConstructRecord?.ticket_no_assign || null,
              ticket_no_assign_alt:
                selectedConstructRecord?.ticket_no_assign || undefined,
              assigned_date: selectedConstructRecord?.assigned_date || "-",
              estimate_date: selectedConstructRecord?.estimate_date || "-",
              status: selectedConstructRecord?.status || "-",
              serviceReq_assignList: Array.isArray(
                selectedConstructRecord?.serviceReq_assignList
              )
                ? selectedConstructRecord.serviceReq_assignList
                : [],
              serviceReqList: Array.isArray(
                selectedConstructRecord?.serviceReqList
              )
                ? selectedConstructRecord.serviceReqList
                : [],
              diagnosis: selectedConstructRecord?.diagnosis ?? "-",
              carry_out_repairs:
                selectedConstructRecord?.carry_out_repairs ?? "-",
              serviceReq_date: selectedConstructRecord?.serviceReq_date || "-",
              staff_list: Array.isArray(selectedConstructRecord?.staff_list)
                ? selectedConstructRecord.staff_list.map(
                    (staff: any) => `${staff.firstName_th} ${staff.lastName_th}`
                  )
                : [],
              logoUrl: user?.logo,
            },
            section2: data,
          }}
        />
      )}

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ประเมินความพึงพอใจ
        </h4>
        {/* ดาวให้คะแนน */}
        <div className="mb-4 flex items-center justify-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              className="focus:outline-none"
            >
              <svg
                className={`h-8 w-8 transition-colors ${(hover || rating) >= star
                  ? "text-yellow-400"
                  : "text-gray-300"
                  }`}
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.176 3.617a1 1 0 00.95.69h3.8c.969 0 1.371 1.24.588 1.81l-3.073 2.234a1 1 0 00-.364 1.118l1.176 3.617c.3.921-.755 1.688-1.54 1.118l-3.073-2.234a1 1 0 00-1.176 0l-3.073 2.234c-.784.57-1.838-.197-1.539-1.118l1.175-3.617a1 1 0 00-.364-1.118L2.535 9.044c-.783-.57-.38-1.81.588-1.81h3.8a1 1 0 00.95-.69l1.176-3.617z" />
              </svg>
            </button>
          ))}
        </div>
        {/* กล่องความเห็น */}
        <TextArea
          rows={4}
          placeholder="ความเห็นของผู้รับบริการ..."
          value={comment}
          onChange={(value) => setComment(value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={handleAssessment}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={handleCloseAssessmentModal}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={isOpenCancel}
        onClose={handleCloseCancelModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ยกเลิก
        </h4>

        <p>เลขที่แจ้งซ่อม : {activeRow?.ticket_no}</p>
        <p>วันที่แจ้ง : {activeRow?.create_date}</p>
        <p>ผู้ขอรับบริการ : {activeRow?.action_name}</p>
        <p>ตำแหน่ง : {activeRow?.positions}</p>
        <p>แผนก : {activeRow?.department_name}</p>
        <p>โทร : {activeRow?.user_phone}</p>
        <br />
        {/* กล่องความเห็น */}
        <TextArea
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการยกเลิก..."
          value={comment || ""}
          onChange={(value) => setComment(value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={() => handleCancel()}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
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
        pageTitle="บันทึกรายการแจ้งซ่อม"
        pageName={["แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์", "บันทึกรายการแจ้งซ่อม"]}
        paths={["", ""]}
      />
      <div className="rounded-lg bg-white p-2 md:p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        {/* <SearchForm /> */}

        <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault(); // ป้องกันการ reload หน้า
              setRefetchTrigger((prev) => prev + 1); // ทำงานเหมือนปุ่มค้นหา
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label>ค้นหา</label>
                <Input
                  placeholder="ระบุเลขที่แจ้งซ่อม"
                  type="text"
                  name="search"
                  className="bg-white"
                  defaultValue={search.search || undefined}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <label>ประเภทงานซ่อม</label>
                <AsyncSelect<ReactSelectOption, false>
                  instanceId="repair-type-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadRepairTypeOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      type_id: option?.value ?? null, // ใช้ null แทน undefined
                    }));
                    setSelectedOptionRepairType(option);
                  }}
                  value={selectedOptionRepairType}
                  placeholder="ทั้งหมด"
                  isClearable={true}
                  menuPortalTarget={
                    typeof window !== "undefined" ? document.body : null
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>
              <div>
                <label>สถานะ</label>
                <AsyncSelect<ReactSelectOption, false>
                  instanceId="repair-status-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadRepairStatusOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      status: option?.value ?? null,
                    }));
                    setSelectedOptionRepairStatus(option);
                  }}
                  value={selectedOptionRepairStatus}
                  placeholder="ทั้งหมด"
                  isClearable={true}
                  menuPortalTarget={
                    typeof window !== "undefined" ? document.body : null
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              <DatepickerSearch
                key={`start-${resetKey}`}
                label="จากวันที่"
                defaultDate={search.start_date}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setSearch((prevData) => ({
                    ...prevData,
                    start_date: date,
                  }));
                }}
              // autoComplete="off"
              />
              <DatepickerSearch
                key={`end-${resetKey}`}
                label="ถึงวันที่"
                defaultDate={search.end_date}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setSearch((prevData) => ({
                    ...prevData,
                    end_date: date,
                  }));
                }}
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  type="submit"
                  className="mt-5 mr-2  primary-root"
                  onClick={() => setRefetchTrigger((prev) => prev + 1)}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="size-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                    />
                  </svg>
                  ค้นหา
                </Button>
                <Button
                  size="sm"
                  className="mt-5 bg-orange-500 text-white hover:bg-orange-600"
                  onClick={handleResetForm}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                  <span className="text-sm whitespace-nowrap">ล้างค่า</span>
                </Button>
              </div>
            </div>
          </form>
        </div>
        {/* Search and Filter */}
        <div className="flex justify-end">
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              onClick={() => router.push("/repair-service-records/form/new")}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4.5v15m7.5-7.5h-15"
                />
              </svg>
              เพิ่มข้อมูล
            </Button>
          )}
        </div>
        <div className="mt-3">
          <DataTable
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              {
                id: "id",
                label: "ลำดับ",
                align: "center",
                sortable: true,
                sortField: "running_no",
              },
              {
                id: "ticket_no",
                label: "เลขที่แจ้งซ่อม",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => (
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`/repair-service-records/view/${row.serviceReq_id}?mode=view&no=`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#0d6efd", textDecoration: "underline" }}
                      >
                        {value}
                      </a>
                      {/* {row.isPM == 0 && (
                        <span className="inline-flex items-center rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700 ring-1 ring-inset ring-violet-300">
                          PM
                        </span>
                      )} */}
                    </div>
                    {row.pj_ticket_no && (
                      <span className="inline-flex w-fit items-center rounded bg-purple-50 px-1.5 py-0.5 text-xs font-medium text-purple-700 ring-1 ring-inset ring-purple-200 dark:bg-purple-900/30 dark:text-purple-300">
                        โครงการ: {row.pj_ticket_no}
                      </span>
                    )}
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
                id: "action_name",
                label: "ผู้ขอรับบริการ",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (_, row: RowData) => {
                  const text = `${row.action_name}<br/>
                          ตำแหน่ง ${row.positions || "-"}<br />
                          <span style="color:#858585">แผนก ${row.department_name || "-"
                    }</span><br />
                          <span style="color:#858585">โทร. ${row.user_phone || "-"
                    }</span>`;
                  return <div dangerouslySetInnerHTML={{ __html: text }} />;
                },
              },
              {
                id: "detail",
                label: "รายละเอียด",
                align: "left",
                width: "200px",
                sortable: true,
                renderCell: (_, row) => {
                  const assignList = row.serviceReqList;

                  if (!Array.isArray(assignList) || assignList.length === 0) {
                    return <span>-</span>;
                  }

                  return (
                     <div className="flex items-center gap-1.5">
                      
                    <div
                      style={{ minWidth: 200, maxWidth: 360, width: 360 }}
                      className="whitespace-normal break-words"
                    >
                      {assignList.map((assign: any, idx: number) => (
                        <div key={idx} className="mb-2">
                          <div className="font-medium text-gray-900">
                            {assign.xVehicleID_c} | {assign.EquipDescription}{" "} {row.isPM == 0 && (
                      <span className="inline-flex items-center rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700 ring-1 ring-inset ring-violet-300">
                        PM
                      </span>
                    )}
                            {assign.FileData.length > 0 ? (
                              <FontAwesomeIcon
                                icon={faPaperclip}
                                className={`pr-2.5 w-5 h-5`}
                              />
                            ) : (
                              ""
                            )}
                          </div>
                          <div className=" text-gray-900">
                            {assign.problem_detail}
                          </div>
                          {/* bullet repair list */}
                          {Array.isArray(assign.repair_list) &&
                            assign.repair_list.length > 0 && (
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
                    </div>
                  );
                },
              },
              {
                id: "service_items",
                label: "จำนวนรายการ",
                align: "center",
                nowrap: true,
                sortable: true,
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center",
                sortable: true,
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

                    <div className="relative group max-w-[200px]">
                      <div
                        className="truncate text-center text-xs text-red-600"
                        dangerouslySetInnerHTML={{
                          __html:
                            row.serviceStatus_id === 5
                              ? row.cancel_reason ?? ""
                              : row.serviceStatus_id === 1
                                ? row.send_back_reason ?? ""
                                : row.serviceStatus_id === 10
                                  ? row.approve_remark ?? ""
                                  : "",
                        }}
                      />

                      {(row.serviceStatus_id === 5 && row.cancel_reason) ||
                        (row.serviceStatus_id === 1 && row.send_back_reason) ||
                        (row.serviceStatus_id === 10 && row.approve_remark) ? (
                        <div
                          className="absolute z-10 hidden w-max max-w-xs whitespace-normal rounded bg-black px-3 py-2 text-sm text-white shadow-lg text-center group-hover:block top-full mt-1 left-1/2 -translate-x-1/2"
                          dangerouslySetInnerHTML={{
                            __html:
                              row.serviceStatus_id === 5
                                ? row.cancel_reason
                                : row.serviceStatus_id === 1
                                  ? row.send_back_reason
                                  : row.serviceStatus_id === 10
                                    ? row.approve_remark
                                    : "",
                          }}
                        />
                      ) : null}
                    </div>
                  </>
                ),
              },
              {
                id: "percen",
                label: "% งานแล้วเสร็จ",
                align: "center",
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <ProgressBar
                    value={(value ?? 0) as number}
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
                renderCell: (_, row: RowData) =>
                  row.status === "ดำเนินการเสร็จแล้ว" ? (
                    <TableActions
                      id={row.serviceReq_id} // Encrypt the ID for security in URLs
                      viewHref={
                        read_p ? "/repair-service-records/view" : undefined
                      }
                      onPrint={read_p ? (id) => handlePrint(id) : undefined}
                      onRate={
                        update_p && !row.is_assessment
                          ? (id) => handleRate(id)
                          : undefined
                      }
                    />
                  ) : Number(row.serviceStatus_id) === 18 ? (
                    <TableActions
                      id={row.serviceReq_id}
                      viewHref={
                        read_p ? "/repair-service-records/view" : undefined
                      }
                      editHref={undefined}
                      onPrint={
                        read_p || update_p
                          ? (id) => handlePrint(id)
                          : undefined
                      }
                      onCancel={undefined}
                    />
                  ) : (
                    <TableActions
                      id={row.serviceReq_id} // Encrypt the ID for security in URLs\
                      viewHref={
                        read_p ? "/repair-service-records/view" : undefined
                      }
                      editHref={
                        update_p &&
                          row.serviceStatus_id != 5 &&
                          (row.serviceStatus_id === 1 ||
                            row.serviceStatus_id === 15)
                          ? "/repair-service-records/form"
                          : undefined
                      }
                      onPrint={
                        update_p && row.serviceStatus_id !== 5
                          ? (id) => handlePrint(id)
                          : undefined
                      }
                      onCancel={
                        update_p &&
                          row.serviceStatus_id !== 5 &&
                          row.serviceStatus_id === 1
                          ? () => onCancel(row)
                          : undefined
                      }
                    />
                  ),
              },
            ]}
            data={serviceReccords}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="id" // เรียงลำดับเริ่มต้นด้วยคอลัมน์ที่มี id เป็น "name"
            defaultSortDirection="desc" // เรียงลำดับแบบ descending
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
