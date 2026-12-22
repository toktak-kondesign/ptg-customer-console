"use client";
import * as React from "react";
import { useState, useCallback, ChangeEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPaperclip } from "@fortawesome/free-solid-svg-icons";
import { useRouter } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import TableActions from "@/components/ui/table/TableActions";
import { Modal } from "@/components/ui/modal";
import StatusServiceBadge from "@/components/ui/badges/StatusServiceBadge";
import callApi, { API_BASE_URL } from "@/services/api";
import Input from "@/components/form/input/InputField";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import DatepickerSearch from "@/components/form/DatepickerSearch";
import dayjs from "dayjs";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import { usePermissions } from "@/context/PermissionContext";
import ConstructPrintModal from "@/components/pdf/ConstructPrintModal";
import TextArea from "@/components/form/input/TextArea";
import Swal, { SweetAlertResult } from "sweetalert2";
import { showApiErrorAlert } from "@/utils/errorHandler";
import Star from "@/components/ui/badges/StarDisplay";
import { set } from "zod";
export interface ResponseRepairRecords {
  total: number;
  perPage: string;
  page: string;
  data: ServiceRecords[];
}
export interface Equipment {
  id: string;
  text: string;
  option: EquipmentOption;
  /** react-select compatibility fields */
  value?: string;
  label?: string;
}

export interface EquipmentOption {
  Id: number;
  ref_company: string;
  EquipID: string;
  InActive: number;
  Description: string;
  StatusID: string;
  SerialNum: string;
  Brand: string;
  Model: string;
  equipType_code: string;
  Comments: any;
  xBrand_c: string;
  xFuelType_c: any;
  xFuelType2_c: any;
  xGasTank_c: any;
  xgpS_c: any;
  xHorsepower_c: any;
  xrfiD_c: any;
  xTow_c: any;
  xTrafficCone_c: any;
  xVehicleID_c: string;
  xWheel_c: number;
  xWorkType_c: any;
  xHead_c: any;
  xTrail_c: number;
  xCarTail_c: any;
  xTypeAcc_c: any;
  xGasType_c: any;
  xIsCrane_c: number;
  create_by: any;
  create_date: any;
  update_by: any;
  update_date: any;
  xColor_c: any;
  company_id: string;
  Equipments_id: string;
  empCode: any;
  repair_type_id: string;
  xVehicleIDNGV_c: any;
  XEquipTD_c: any;
  equipType_name: string;
  empPhone: string;
  empName: string;
}

export interface ServiceRecords {
  id: number;
  running_no: number;
  serviceReq_id: string;
  create_date: string;
  create_by: number;
  ticket_no: string;
  jr_ticket_no?: string | null;
  serviceReq_date: string;
  serviceStatus_id: number;
  user_phone: string;
  department_name: string;
  status: string;
  action_name: string;
  serviceReqList: ServiceReqList[];
  projectStatus_id?: number | null;
  close_remark?: string | null;
}

export interface ServiceReqList {
  running_no: number;
  serviceReqList_id: string;
  EquipID: string;
  EquipDescription: string;
  xVehicleID_c: string;
  EquipEmpCode?: string;
  repair_list_id: string;
  problem_detail: string;
  repair_type_id: string;
  serviceReq_id: string;
  create_date: string;
  create_by: number;
  update_date?: string;
  update_by: any;
  FileData: FileDaum[];
  repair_list: RepairList[];
  empName: string;
  empPhone: string;
}

export interface FileDaum {
  file_id: number;
  serviceReqList_id: string;
  file_name: string;
  create_date?: string;
  create_by: any;
  update_date?: string;
  update_by: any;
  file_type: string;
  file_size?: number;
  linkFile: string;
}

export interface RepairList {
  running_no: number;
  repair_list_id: string;
  repair_type_id: string;
  repair_list_name: string;
  image_name: string;
  hour: number;
  minute: number;
  status: number;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by?: number;
  is_delete: number;
  delete_date: any;
  delete_by: any;
}

interface ReactSelectOption {
  value: string;
  label: string;
}

interface Search {
  search: string;
  project_id: string | null;
  status: string | null;
  start_date: string;
  end_date: string;
  equip_id: string | null;
  project_status_id: string | null;
  repairType_id: string | null;
}

export interface Option {
  id: string;
  text: string;
}

export default function RepairBuildingConstructPage() {
  const { read_p, add_p, update_p } = usePermissions();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [cancelId, setCancelId] = useState<string | number | null>(null);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [comment, setComment] = useState("");
  const [data, setData] = useState<RowData[]>([]);
  const [serviceReccords, setServiceReccords] = useState<ServiceRecords[]>([]);
  const [selectedOptionProject, setSelectedOptionProject] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionRepairStatus, setSelectedOptionRepairStatus] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [assessmentId, setAssessmentId] = useState<string | number | null>(
    null,
  );
  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [
    selectedOptionRepairProjectStatus,
    setSelectedOptionRepairProjectStatus,
  ] = useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Equipment>>(null);
  const [repairOptions, setRepairOptions] = useState<Option[]>([]);

  const [pendingRecord, setPendingRecord] = useState<RowData | null>(null);
  const [activeRow, setActiveRow] = useState<RowData | null>(null);
  const [isPickAssignOpen, setIsPickAssignOpen] = useState<boolean>(false);
  const [search, setSearch] = useState<Search>({
    search: "",
    status: "",
    project_id: "",
    start_date: "",
    end_date: "",
    equip_id: "",
    project_status_id: "",
    repairType_id: "",
  });

  const handleResetForm = () => {
    setSearch({
      search: "",
      status: "",
      project_id: "",
      start_date: "",
      end_date: "",
      equip_id: "",
      project_status_id: "",
      repairType_id: "",
    });

    setSelectedOptionProject(null);
    setSelectedOptionRepairStatus(null);
    setResetKey((prev) => prev + 1); // บังคับให้ DatepickerSearch re-render
    setRefetchTrigger((prev) => prev + 1);
  };

  const handleCloseAssessmentModal = () => {
    setIsOpen(false);
    setRating(0);
    setHover(0);
    setAssessmentId(null);
    setComment("");
  };

  // Handler for print
  const handlePrint = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    console.log("found", found);

    if (!found) return;

    const hasAssign =
      Array.isArray((found as any).serviceReqAssignData) &&
      (found as any).serviceReqAssignData.length > 0;

    console.log("hasAssign", hasAssign);
    if (hasAssign) {
      // เปิด modal ให้เลือกรายการ ticket_no_assign ก่อน
      setPendingRecord(found);
      setIsPickAssignOpen(true);
    } else {
      // ทำงานเดิม ใช้ ticket_no
      setSelectedRecord(found || null);
      setIsPrintModalOpen(true);
    }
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

  // Handler for deleting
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
            `${API_BASE_URL}/v1/repair-building-construct/assessment/${assessmentId}`, // หรือส่งใน body ก็ได้
            "POST",
            formData,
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
            `${API_BASE_URL}/v1/repair-building-construct/delete/${cancelId}`, // หรือส่งใน body ก็ได้
            "POST",
            formData,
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
        search: search.search.trim() ?? "",
        project_id: search.project_id ?? "",
        serviceStatus_id: search.status ?? "",
        start_date: search.start_date ?? "",
        end_date: search.end_date ?? "",
        projectStatus_id: search.project_status_id ?? "",
        EquipID: search.equip_id ?? "",
        repairType_id: search.repairType_id ?? "",
      });

      const response = await callApi<ResponseRepairRecords>(
        `${API_BASE_URL}/v1/repair-building-construct/list?${query.toString()}`,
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
    [refetchTrigger],
  );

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
            : value.trim(), // ★ ตัดช่องว่างหน้าและหลังทุกครั้งที่พิมพ์
    }));
  };

  const loadProjectOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/project-information`,
      "POST",
      {
        search: inputValue,
      },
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
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/pjServiceStatus`,
      "POST",
      {
        search: inputValue,
        // status: "1,2,3,4,5,8,10,13,14,15",
      },
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
      }));
      callback(options);
    });
  };

  const loadRepairProjectStatusOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/PJprojectStatus`,
      "POST",
      {
        search: inputValue,
        // status: "1,2,3,4,5,8,10,13,14,15",
      },
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
      }));
      callback(options);
    });
  };

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format("YYYY-MM-DD");
  };

  const handleCloseCancelModal = () => {
    setIsOpenCancel(false);
    setComment("");
    setActiveRow(null);
    setCancelId(null);
  };

  const loadRepairTypeOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    callApi<any[]>(`${API_BASE_URL}/v1/select/repair_type`, "POST", {
      search: inputValue,
      is_flagtype: 3,
    })
      .then((data) => {
        const options: ReactSelectOption[] = data.map((item: any) => ({
          value: item.id,
          label: item.text,
          is_flagtype: item.is_flagtype ?? null,
        }));
        callback(options);
      })
      .catch(() => callback([]));
  };

  const loadRepairItemOptions = async (repairTypeId: string) => {
    if (!repairTypeId) return setRepairOptions([]);
    const data = await callApi<any[]>(
      `${API_BASE_URL}/v1/select/repairListByRepairType/${repairTypeId}`,
      "POST",
    );
    const mapped: Option[] = data.map((d) => ({
      id: String(d.id ?? d.value ?? ""),
      text: d.text,
    }));
    setRepairOptions(mapped);
  };

  const loadEquipmentOptions = async (
    inputValue: string,
    repairTypeId: string,
  ): Promise<Equipment[]> => {
    if (!repairTypeId) return [];
    const data = await callApi<Equipment[]>(
      `${API_BASE_URL}/v1/select/PJEquipmentsByRepair_list/${repairTypeId}`,
      "POST",
      { search: inputValue, length: "-1" },
    );
    return data.map((item) => ({
      ...item,
      value: item.id,
      label: `${item.option.xVehicleID_c} | ${item.text}`,
    }));
  };

  return (
    <div className="p-4">
      <ConstructPrintModal
        key={
          (selectedRecord as any)?.ticket_no_assign ||
          (selectedRecord as any)?.ticket_no ||
          "no-ticket"
        }
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={{
          section1: {
            source: "repair_construction",
            type: (selectedRecord as any)?.ticket_no_assign ? 2 : 1,

            id: selectedRecord?.serviceReq_id,

            create_date: selectedRecord?.create_date
              ? selectedRecord.create_date.split(" ")[0]
              : "-",
            create_time: selectedRecord?.create_date
              ? selectedRecord.create_date.split(" ")[1] || "-"
              : "-",

            username: selectedRecord?.action_name || "-",
            user_code: selectedRecord?.empCode || "-",
            position: selectedRecord?.positions || "-",
            part_name: selectedRecord?.part_name || "-",
            department: selectedRecord?.department_name || "-",
            phone: selectedRecord?.user_phone || "-",
            problem_detail:
              selectedRecord?.serviceReqList?.[0]?.problem_detail || "-",
            // ใช้ ticket_no_assign ถ้ามี ไม่งั้น fallback ไป ticket_no เดิม
            ticket_no: (selectedRecord as any)?.ticket_no_assign
              ? (selectedRecord as any).ticket_no_assign
              : (selectedRecord as any)?.ticket_no || "-",

            // เก็บช่องนี้ไว้เผื่อ Template ภายใน PrintModal ต้องการแยกแสดง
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
              (selectedRecord as any)?.serviceReq_assignList,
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
                (staff: any) => `${staff.firstName_th} ${staff.lastName_th}`,
              )
              : [],
          },
          section2: data,
        }}
      />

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
        pageTitle="เปิดงานซ่อม / Project"
        pageName={["งานซ่อมอาคารและก่อสร้าง", "เปิดงานซ่อม / Project"]}
        paths={["", ""]}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <div className="rounded-lg border border-gray-100 bg-gray-50 px-6 py-2 text-sm shadow-sm dark:bg-gray-800">
          <form
            onSubmit={(e) => {
              e.preventDefault(); // ป้องกันการ reload หน้า
              setRefetchTrigger((prev) => prev + 1); // ทำงานเหมือนปุ่มค้นหา
            }}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium">ค้นหา</label>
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
                <label className="mb-1 block text-sm font-medium">
                  โครงการ
                </label>
                <AsyncSelect<ReactSelectOption, false>
                  instanceId="repair-type-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadProjectOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      project_id: option?.value ?? null, // ใช้ null แทน undefined
                    }));
                    setSelectedOptionProject(option);
                  }}
                  value={selectedOptionProject}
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
                <label className="mb-1 block text-sm font-medium">
                  สถานะการอนุมัติ
                </label>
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

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  สถานะโครงการ
                </label>
                <AsyncSelect<ReactSelectOption, false>
                  instanceId="repair-pj-status-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadRepairProjectStatusOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      project_status_id: option?.value ?? null,
                    }));
                    setSelectedOptionRepairProjectStatus(option);
                  }}
                  value={selectedOptionRepairProjectStatus}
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
                <label className="mb-1 block text-sm font-medium">
                  ระบุประเภท
                </label>
                <AsyncSelect<ReactSelectOption, false>
                  instanceId="repair-type-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadRepairTypeOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      repairType_id: option?.value || null,
                    }));
                    setSelectedOptionRepairType(option);
                    setEquipmentDetail(null);
                    loadRepairItemOptions(option?.value || "");
                  }}
                  value={selectedOptionRepairType}
                  placeholder="กรุณาพิมพ์คำค้น"
                  isClearable={true}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  อาคาร & ก่อสร้าง
                </label>
                <AsyncSelect<Equipment, false>
                  instanceId="repair-item-select"
                  key={selectedOptionRepairType?.value || "no-type"}
                  cacheOptions
                  defaultOptions={!!selectedOptionRepairType}
                  loadOptions={(inputValue) =>
                    loadEquipmentOptions(
                      inputValue,
                      selectedOptionRepairType?.value || "",
                    )
                  }
                  onChange={(option) => {
                    setEquipmentDetail(option);
                    setSearch((prevParams) => ({
                      ...prevParams,
                      equip_id: option?.value || null,
                    }));
                  }}
                  value={equipmentDetail}
                  placeholder="กรุณาพิมพ์คำค้น"
                  isDisabled={!selectedOptionRepairType}
                  isClearable={true}
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                  className="primary-root mt-5 mr-2"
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
                    className="h-5 w-5"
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
              onClick={() => router.push("/repair-building-construct/form/new")}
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
              เพิ่มรายการแจ้งซ่อม
            </Button>
          )}
        </div>
        รายการแจ้งซ่อม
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
                  <div className="flex flex-col gap-1">
                    <a
                      href={`/repair-building-construct/view/${row.serviceReq_id}?mode=view&no=`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#0d6efd", textDecoration: "underline" }}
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
                renderCell: (_, row: RowData) => {
                  const text = `${row.action_name}<br/>
                                        ตำแหน่ง ${row.user_positions || "-"}<br />
                                        <span style="color:#858585">แผนก ${row.department_name || "-"
                    }</span><br />
                                        <span style="color:#858585">โทร. ${row.user_phone || "-"
                    }</span>`;
                  return <div dangerouslySetInnerHTML={{ __html: text }} />;
                },
              },
              {
                id: "problem",
                label: "ปัญหาที่แจ้งซ่อม",
                align: "left",
                width: "200px",
                sortable: true,
                renderCell: (_, row) => {
                  const assignList = row.serviceReqList;

                  if (!Array.isArray(assignList) || assignList.length === 0) {
                    return <span>-</span>;
                  }

                  return (
                    <div
                      style={{ minWidth: 200, maxWidth: 360, width: 360 }}
                      className="text-start break-words whitespace-normal"
                    >
                      {assignList.map((assign: ServiceReqList, idx: number) => {
                        const hasFiles =
                          Array.isArray(assign.FileData) &&
                          assign.FileData.length > 0;
                        const detailText = assign.problem_detail ?? "";

                        return (
                          <div key={idx} className="mb-2">
                            {/* บรรทัดแรก: รหัส | อุปกรณ์ + คลิปถ้ามีไฟล์ */}
                            <span
                              className="text-cyan-600"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              {assign.xVehicleID_c} | {assign.EquipDescription}
                              {hasFiles ? (
                                <FontAwesomeIcon
                                  icon={faPaperclip}
                                  className="h-4 w-4"
                                />
                              ) : null}
                            </span>

                            {/* บรรทัดสอง: แผนก : <department_name> (ใช้ข้อมูลจาก row) */}
                            {row.department_name && (
                              <div className="text-gray-700">
                                แผนก : {row.department_name}
                              </div>
                            )}

                            {/* รายละเอียดปัญหา แบบ tooltip + line-clamp-3 */}
                            {detailText ? (
                              <Tooltip
                                side="top"
                                content={
                                  <div className="text-sm">{detailText}</div>
                                }
                              >
                                <p
                                  className="line-clamp-3 max-w-sm cursor-help overflow-hidden text-start text-sm font-bold text-blue-800"
                                  style={{ wordBreak: "break-word" }}
                                >
                                  {detailText}
                                </p>
                              </Tooltip>
                            ) : (
                              <p className="text-sm text-gray-400">-</p>
                            )}

                            {/* คั่นรายการ เมื่อไม่ใช่อันสุดท้าย */}
                            {idx < assignList.length - 1 && (
                              <hr className="my-2 border-t border-gray-200" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                },
              },
              {
                id: "repair_location",
                label: "สถานที่",
                align: "center",
                sortable: true,
                renderCell: (_, row) => {
                  const assignList = row.serviceReqList;

                  if (!Array.isArray(assignList) || assignList.length === 0) {
                    return <span>-</span>;
                  }

                  return (
                    <div
                      style={{ minWidth: 50, maxWidth: 200, width: 100 }}
                      className="text-center break-words whitespace-normal"
                    >
                      {assignList.map((assign: ServiceReqList, idx: number) => (
                        <div key={idx} className="mb-1">
                          {assign.EquipDescription ?? "-"}
                        </div>
                      ))}
                    </div>
                  );
                },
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

                    {/* MODIFIED: Added mx-auto to center this div block */}
                    <div className="group relative mx-auto max-w-[200px]">
                      <div
                        className="truncate text-center text-xs text-red-600"
                        dangerouslySetInnerHTML={{
                          __html:
                            row.serviceStatus_id === 11
                              ? (row.cancel_reason ?? "")
                              : row.serviceStatus_id === 9
                                ? (row.approve_remark ?? "")
                                : "",
                        }}
                      />

                      {(row.serviceStatus_id === 11 && row.cancel_reason) ||
                        (row.serviceStatus_id === 9 && row.approve_remark) ? (
                        <div
                          className="absolute top-full left-1/2 z-10 mt-1 hidden w-max max-w-xs -translate-x-1/2 rounded bg-black px-3 py-2 text-center text-sm whitespace-normal text-white shadow-lg group-hover:block"
                          dangerouslySetInnerHTML={{
                            __html:
                              row.serviceStatus_id === 11
                                ? row.cancel_reason
                                : row.serviceStatus_id === 9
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
                id: "projectStatus",
                label: "สถานะโครงการ",
                align: "left",
                sortable: true,
                nowrap: false,
                width: "200px",
                renderCell: (_, row) => {
                  const projectStatusId = (row as any).projectStatus_id;
                  const closeRemark = (row as any).close_remark;
                  const projectStatusMap: { [key: number]: string } = {
                    1: "รออนุมัติโครงการ",
                    2: "อยู่ระหว่างดำเนินงาน",
                    3: "ดำเนินการแล้วเสร็จ",
                    4: "ยกเลิก",
                  };
                  const statusText = projectStatusId
                    ? projectStatusMap[projectStatusId] || "-"
                    : "-";
                  const remarkText = closeRemark || "-";
                  return (
                    <div
                      className="text-left text-xs"
                      style={{ minWidth: "200px", width: "200px", display: "block" }}
                    >
                      <div>
                        <strong>สถานะ :</strong> {statusText}
                      </div>
                      <div>
                        <strong>หมายเหตุ :</strong> {remarkText}
                      </div>
                    </div>
                  );
                },
                ...({ tdStyle: { minWidth: "200px", width: "200px" } } as any),
              },
              {
                id: "actions",
                label: "ดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: false,
                renderCell: (_, row) =>
                  row.projectStatus_id == 3 ? (
                    <TableActions
                      id={row.serviceReq_id} // Encrypt the ID for security in URLs
                      viewHref={
                        read_p ? "/repair-building-construct/view" : undefined
                      }
                      onPrint={update_p ? (id) => handlePrint(id) : undefined}
                      onRate={
                        update_p && !row.is_assessment
                          ? (id) => handleRate(id)
                          : undefined
                      }
                    />
                  ) : (
                    <TableActions
                      id={row.serviceReq_id} // Encrypt the ID for security in URLs
                      viewHref={
                        read_p ? "/repair-building-construct/view" : undefined
                      }
                      editHref={
                        update_p && row.serviceStatus_id <= 2
                          ? "/repair-building-construct/form"
                          : undefined
                      }
                      onPrint={update_p ? (id) => handlePrint(id) : undefined}
                      onCancel={
                        update_p && row.serviceStatus_id <= 1
                          ? (id) => onCancel(row)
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
