"use client";
import * as React from "react";
import { useState, useCallback, ChangeEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import TableActions from "@/components/ui/table/TableActions";
import { Modal } from "@/components/ui/modal";
import StatusServiceBadge from "@/components/ui/badges/StatusServiceBadge";
import DatepickerSearch from "@/components/form/DatepickerSearch";
import type { SingleValue } from "react-select";
import Input from "@/components/form/input/InputField";
import callApi, { API_BASE_URL } from "@/services/api";
import Swal from "sweetalert2";
import { showApiErrorAlert } from "@/utils/errorHandler";
import DailyWorkPrintModal from "@/components/pdf/DailyWorkPrintModal";
import dayjs from "dayjs";
import { usePermissions } from "@/context/PermissionContext";
import { useAuth } from "@/context/auth/AuthContext";
import DailyWorkQrCodeModal from "@/components/daily-work-record/DailyWorkQrCodeModal";
import SelectHeadTechnician from "@/components/select/SelectHeadTechnician";
import { BsQrCode } from "react-icons/bs";

type DynamicSelectProps = {
  onChange?: (option: any) => void;
  styles?: Record<string, (...args: any[]) => any>;
  [key: string]: any;
};

// react-select depends on browser-generated IDs and portals. Keep it client-only
// so the Admin page has identical server/client markup during hydration.
const AsyncSelect = dynamic(() => import("react-select/async"), {
  ssr: false,
  loading: () => <div className="h-[38px] w-full animate-pulse rounded-md border border-gray-300 bg-gray-50" />,
}) as React.ComponentType<DynamicSelectProps>;

const Select = dynamic(() => import("react-select"), {
  ssr: false,
  loading: () => <div className="h-[38px] w-full animate-pulse rounded-md border border-gray-300 bg-gray-50" />,
}) as React.ComponentType<DynamicSelectProps>;

const formatDateToGregorian = (date: dayjs.Dayjs) => {
  return date.format("YYYY-MM-DD");
};
interface ReactSelectOption {
  value: string;
  label: string;
  projectId?: string;
  engineerName?: string;
  foremanName?: string;
  fullAddress?: string;
}

interface ServiceReq {
  serviceReq_id: string;
  ticket_no: string;
  engineerName: string;
  foremanName: string;
  problem_detail: string;
  project_id?: string | number | null;
  fullAddress?: string;
}

interface ProjectApiResponse {
  id: string;
  text: string; // Note: Your API returns 'text', not 'name'
  project_code: string;
  fullAddress: string;
  serviceReq: ServiceReq[];
}

interface WorkerApiResponse {
  running_no: number;
  empCode: string;
  user_id: string;
  full_name: string;
  labor_costs: string;
  start_time: string;
  end_time: string;
  start_ot_time: string;
  end_ot_time: string;
  working_hours: string;
  labor_costs_day: string;
  salary: string;
  start_card_time: string;
  end_card_time: string;
  moneyLevel: string;
  minInLate: string;
  minOutBefor: string;
}

interface Search {
  search: string;
  project_id: string | null;
  status: string | null;
  start_date: string;
  end_date: string;
  engineer_id: string | null;
  foreman_id: string | null;
  head_technician_id: string | null;
  contractor_id: string | null;
  create_by: string | null;
  work_type: string | null;
}

interface ResponseTableRecords {
  total: number;
  perPage: string;
  page: string;
  data: TableRecords[];
}
interface TableRecords {
  work_id: string;
  ticket_no: string;
  Pj_ticket_no: string;
  PjserviceReq_id: string;
  problem_detail?: string;
  project_id?: string | number | null;
  fullAddress?: string;
  project_code: string;
  project_name: string;
  work_date: string;
  work_status: number;
  laborCount: number;
  work_statusName: string;
  projectStatus_id?: number | string | null;
  supplier: any[];
  action_name: string;
}

interface SelectOption {
  id: string;
  text: string;
  engineerName?: string;
  foremanName?: string;
}
interface SupplierListResponse {
  data: Array<{
    supplier_id: string;
    supplier_code: string;
    supplier_name: string;
  }>;
}

const formatSupplierLabel = (supplier: SupplierListResponse["data"][number]) =>
  supplier.supplier_code
    ? `[${supplier.supplier_code}] ${supplier.supplier_name}`
    : supplier.supplier_name;

export default function RepairBuildingConstructPage() {
  console.log("RepairBuildingConstructPage Rendered");
  const { add_p, update_p, delete_p } = usePermissions();
  const { user } = useAuth();
  const router = useRouter();
  const [isOpenAddWork, setIsOpenAddWork] = useState<boolean>(false);
  const [isOpenInspect, setIsOpenInspect] = useState<boolean>(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [workRecordMode, setWorkRecordMode] = useState<"add" | "update">("add");

  const [workDate, setWorkDate] = useState<string>("");
  // Form states for Add Work Modal
  const [projects, setProjects] = useState<ProjectApiResponse[]>([]);
  const [contractors, setContractors] = useState<SelectOption[]>([]);
  const [workCategories, setWorkCategories] = useState<SelectOption[]>([]);

  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedRepairId, setSelectedRepairId] = useState<string>("");

  const [selectedWeather, setSelectedWeather] = useState("1");

  const [workers, setWorkers] = useState<WorkerApiResponse[]>([]);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<number[]>([]);
  const [uploadedImages, setUploadedImages] = useState<File[]>([]);
  const [selectAllWorkers, setSelectAllWorkers] = useState(false);
  // Form states for Inspect Modal
  const [inspectDate, setInspectDate] = useState("");
  const [inspectTime, setInspectTime] = useState("");
  const [inspectContractor, setInspectContractor] = useState("");
  const [inspectWorkCategory, setInspectWorkCategory] = useState("");
  const [inspectNotes, setInspectNotes] = useState("");
  const [inspectProgress, setInspectProgress] = useState("0");
  const [inspectImages, setInspectImages] = useState<File[]>([]);
  const [detailWork, setDetailWork] = useState("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoadingScreen, setIsLoadingScreen] = useState<boolean>(false);

  const [resetKey, setResetKey] = useState(0);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [data, setData] = useState<RowData[]>([]);
  const [selectedRepair, setSelectedRepair] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedInspectRepair, setSelectedInspectRepair] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedSearchProjects, setSelectedSearchProjects] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedSearchEngineer, setSelectedSearchEngineer] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedSearchForeman, setSelectedSearchForeman] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedSearchHeadTechnician, setSelectedSearchHeadTechnician] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedSearchContractor, setSelectedSearchContractor] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedSearchCreator, setSelectedSearchCreator] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const serviceOptionsTimeoutRef =
    React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const [search, setSearch] = useState<Search>({
    search: "",
    status: "",
    project_id: "",
    start_date: "",
    end_date: "",
    engineer_id: "",
    foreman_id: "",
    head_technician_id: "",
    contractor_id: "",
    create_by: "",
    work_type: "",
  });

  const handleSearchHeadTechnicianChange = useCallback(
    (option: SingleValue<ReactSelectOption>) => {
      setSelectedSearchHeadTechnician(option);
      setSearch((prevParams) => ({
        ...prevParams,
        head_technician_id: option?.value ?? null,
      }));
    },
    [],
  );

  const handleSearchCreatorChange = useCallback(
    (option: SingleValue<ReactSelectOption>) => {
      setSelectedSearchCreator(option);
      setSearch((prevParams) => ({
        ...prevParams,
        create_by: option?.value ?? null,
      }));
    },
    [],
  );

  useEffect(() => {
    setIsMounted(true);
    setWorkDate(formatDateToGregorian(dayjs()));
  }, []);

  useEffect(() => {
    return () => {
      if (serviceOptionsTimeoutRef.current) {
        clearTimeout(serviceOptionsTimeoutRef.current);
      }
    };
  }, []);

  const statusOptions = [
    { value: "1", label: "เข้าทำงานแล้ว" },
    { value: "2", label: "ส่งงานแล้ว" },
  ];
  const workTypeOptions = [
    { value: "1", label: "บันทึกงานช่าง" },
    { value: "2", label: "บันทึกงาน ผรม." },
  ];

  const [workTimes, setWorkTimes] = useState({
    estimate_start_time: "", // Format "HH:mm"
    estimate_end_time: "", // Format "HH:mm"
    estimate_work_time: "", // Calculated result
  });

  useEffect(() => {
    const { estimate_start_time, estimate_end_time } = workTimes;

    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

    if (
      timeRegex.test(estimate_start_time) &&
      timeRegex.test(estimate_end_time)
    ) {
      const [startH, startM] = estimate_start_time.split(":").map(Number);
      const [endH, endM] = estimate_end_time.split(":").map(Number);

      const startTotal = startH * 60 + startM;
      const endTotal = endH * 60 + endM;

      if (endTotal >= startTotal) {
        let diffTotal = endTotal - startTotal;

        const lunchStart = 720; // 12:00
        const lunchEnd = 780; // 13:00

        // ✅ ปรับเงื่อนไขเป็น >= เพื่อให้ครอบคลุมคนที่เลิกงานตอน 13:00 พอดี
        // ถ้าเริ่มก่อนเที่ยง (หรือเที่ยงพอดี) และ เลิกงานตั้งแต่บ่ายโมงเป็นต้นไป
        if (startTotal <= lunchStart && endTotal >= lunchEnd) {
          diffTotal -= 60;
        }

        diffTotal = Math.max(0, diffTotal);

        const hours = Math.floor(diffTotal / 60);
        const minutes = diffTotal % 60;

        setWorkTimes((prev) => ({
          ...prev,
          estimate_work_time: `${hours}:${minutes.toString().padStart(2, "0")}`,
        }));
      } else {
        setWorkTimes((prev) => ({ ...prev, estimate_work_time: "0:00" }));
      }
    }
  }, [workTimes.estimate_start_time, workTimes.estimate_end_time]);

  const handleResetForm = () => {
    setSearch({
      search: "",
      status: "",
      project_id: "",
      start_date: "",
      end_date: "",
      engineer_id: "",
      foreman_id: "",
      head_technician_id: "",
      contractor_id: "",
      create_by: "",
      work_type: "",
    });
    setSelectedSearchProjects(null);
    setSelectedSearchHeadTechnician(null);
    setSelectedSearchCreator(null);
    setResetKey((prev) => prev + 1); // บังคับให้ DatepickerSearch re-render
    setRefetchTrigger((prev) => prev + 1);
  };

  const [errors, setErrors] = useState<{
    repair?: string;
    workers?: string;
    contractor?: string;
    workCategory?: string;
    estimate_time?: string;
  }>({});

  // Handler for print
  const handlePrint = (id: string | number) => {
    const found = data.find((item: RowData) => item.work_id === id);
    console.log("found", found);
    if (!found) return;
    // ทำงานเดิม ใช้ ticket_no
    setSelectedRecord(found || null);
    setIsPrintModalOpen(true);
  };

  const handleSaved = (id: string | number) => {
    console.log("🔥 handleSaved called with ID:", id);
    try {
      router.push(`/daily-work-record/form/${id}`);
    } catch (error) {
      console.error("❌ Error in handleSaved:", error);
    }
  };

  const handleDelete = async (id: string | number) => {
    const confirmation = await Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบรายการบันทึกการปฏิบัติงานนี้ใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "ใช่, ลบเลย!",
      cancelButtonText: "ยกเลิก",
    });
    if (!confirmation.isConfirmed) return;

    setLoading(true);
    try {
      await callApi(`${API_BASE_URL}/v1/daily-work-record/delete/${id}`, "DELETE");
      await Swal.fire("ลบแล้ว!", "ข้อมูลถูกลบเรียบร้อยแล้ว", "success");
      setRefetchTrigger((previous) => previous + 1);
    } catch (error: any) {
      showApiErrorAlert(error);
    } finally {
      setLoading(false);
    }
  };

  // Get current date
  const getCurrentDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = today.getFullYear() + 543; // Buddhist year
    return `${day}/${month}/${year}`;
  };

  // Weather options
  const weatherOptions = [
    {
      value: "1",
      label: "แจ่มใส",
      bgColor: "bg-yellow-300",
      textColor: "text-gray-900",
    },
    {
      value: "2",
      label: "มีเมฆเล็กน้อย",
      bgColor: "bg-gray-400",
      textColor: "text-white",
    },
    {
      value: "3",
      label: "ฝนตกน้อย",
      bgColor: "bg-blue-400",
      textColor: "text-white",
    },
    {
      value: "4",
      label: "ฝนตกหนัก",
      bgColor: "bg-red-500",
      textColor: "text-white",
    },
  ];

  // Toggle worker selection
  const toggleWorkerSelection = (runningNo: number) => {
    setSelectedWorkerIds((prev) => {
      const newSelection = prev.includes(runningNo)
        ? prev.filter((id) => id !== runningNo) // Remove
        : [...prev, runningNo]; // Add
      setSelectAllWorkers(newSelection.length === workers.length);

      return newSelection;
    });
  };

  // Handle select all workers
  const handleSelectAllWorkers = () => {
    if (selectAllWorkers) {
      setSelectedWorkerIds([]);
      setSelectAllWorkers(false);
    } else {
      const activeIds = workers.flatMap((w) =>
        w.start_time ? [w.running_no] : [],
      );
      setSelectedWorkerIds(activeIds);
      setSelectAllWorkers(true);
    }
  };

  // Handle image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setUploadedImages((prev) => [...prev, ...filesArray]);
    }
    e.target.value = "";
  };

  // Remove uploaded image
  const removeImage = (index: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const validateWorkBeforeSubmit = (): boolean => {
    const newErrors: {
      project?: string;
      repair?: string;
      workers?: string;
      estimate_time?: string; // สำหรับช่องเวลา
    } = {};
    let isValid = true;

    // 2. Validate Repair Ticket
    if (!selectedRepairId) {
      newErrors.repair = "กรุณาเลือกใบแจ้งซ่อม";
      isValid = false;
    }

    // 3. Validate Workers
    if (!selectedWorkerIds || selectedWorkerIds.length === 0) {
      newErrors.workers = "กรุณาเลือกชุดช่างที่มาปฏิบัติงาน";
      isValid = false;
    }

    // 4. Validate Time (เช็คค่าว่างและรูปแบบ HH:mm)
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!workTimes.estimate_start_time || !workTimes.estimate_end_time) {
      newErrors.estimate_time = "กรุณาระบุเวลาเริ่ม-สิ้นสุดให้ครบถ้วน";
      isValid = false;
    } else if (
      !timeRegex.test(workTimes.estimate_start_time) ||
      !timeRegex.test(workTimes.estimate_end_time)
    ) {
      newErrors.estimate_time = "รูปแบบเวลาไม่ถูกต้อง";
      isValid = false;
    }

    console.log(isValid);
    console.log("error", newErrors);
    setErrors(newErrors);
    return isValid;
  };

  const handleSubmitWorkRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = validateWorkBeforeSubmit();
    if (!ok) return;
    setIsLoading(true);

    const method = "POST";
    const url = `${API_BASE_URL}/v1/daily-work-record/insert`;
    const formData = new FormData();
    formData.append("work_date", workDate);
    formData.append("serviceReq_id", selectedRepairId);
    formData.append("weather", selectedWeather);

    formData.append("estimate_start_time", workTimes.estimate_start_time);
    formData.append("estimate_end_time", workTimes.estimate_end_time);
    formData.append("estimate_work_time", workTimes.estimate_work_time);

    selectedWorkerIds.forEach((id: number, idx: number) => {
      const worker = workers.find((w) => w.running_no === id);
      if (worker) {
        formData.append(`technicians[${idx}][user_id]`, `${worker.running_no}`);
        formData.append(
          `technicians[${idx}][labor_costs]`,
          worker.labor_costs || "0",
        );
        formData.append(
          `technicians[${idx}][start_time]`,
          worker.start_time || "",
        );
        formData.append(`technicians[${idx}][end_time]`, worker.end_time || "");
        formData.append(
          `technicians[${idx}][start_ot_time]`,
          worker.start_ot_time || "",
        );
        formData.append(
          `technicians[${idx}][end_ot_time]`,
          worker.end_ot_time || "",
        );
        formData.append(
          `technicians[${idx}][working_hours]`,
          worker.working_hours || "",
        );
        formData.append(
          `technicians[${idx}][labor_costs_day]`,
          worker.labor_costs_day || "",
        );

        formData.append(`technicians[${idx}][salary]`, worker.salary || "");
        formData.append(
          `technicians[${idx}][start_card_time]`,
          worker.start_card_time || "",
        );
        formData.append(
          `technicians[${idx}][end_card_time]`,
          worker.end_card_time || "",
        );
        formData.append(
          `technicians[${idx}][moneyLevel]`,
          worker.moneyLevel || "",
        );
        formData.append(
          `technicians[${idx}][minInLate]`,
          worker.minInLate || "",
        );
        formData.append(
          `technicians[${idx}][minOutBefor]`,
          worker.minOutBefor || "",
        );
      }
    });

    uploadedImages.forEach((file) => {
      if (file instanceof File) {
        formData.append("file[]", file);
      }
    });

    try {
      const resp = await callApi<any>(url, method, formData);
      if (resp) {
        Swal.fire({
          title: "สำเร็จ!",
          text: `${workRecordMode === "update" ? "แก้ไข" : "เพิ่ม"
            }รายการปฏิบัติงานเรียบร้อยแล้ว`,
          icon: "success",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        });
      }
    } catch (error: any) {
      showApiErrorAlert(error);
    } finally {
      setIsLoading(false);
      setSelectedRepair(null);
      setSelectedRepairId("");
      setSelectedWeather("1");
      setSelectedWorkerIds([]);
      setUploadedImages([]);
      setIsOpenAddWork(false);
      setSelectAllWorkers(false);
      setDetailWork("");
      setWorkTimes({
        estimate_start_time: "",
        estimate_end_time: "",
        estimate_work_time: "",
      });
      setRefetchTrigger((prev) => prev + 1);
    }
  };

  // Handle cancel
  const handleCancelWorkRecord = () => {
    setSelectedRepair(null);
    setSelectedRepairId("");
    setSelectedWeather("1");
    setSelectedWorkerIds([]);
    setUploadedImages([]);
    setSelectAllWorkers(false);
    setIsOpenAddWork(false);
    setDetailWork("");
    setWorkTimes({
      estimate_start_time: "",
      estimate_end_time: "",
      estimate_work_time: "",
    });
  };

  // Handle image upload for inspect
  const handleInspectImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setInspectImages((prev) => [...prev, ...filesArray]);
    }
  };

  // Remove uploaded inspect image
  const removeInspectImage = (index: number) => {
    setInspectImages((prev) => prev.filter((_, i) => i !== index));
  };

  const validateInspectBeforeSubmit = (): boolean => {
    const newErrors: {
      repair?: string;
      contractor?: string;
      workCategory?: string;
    } = {};
    let isValid = true;
    if (!selectedRepairId) {
      newErrors.repair = "กรุณาเลือกใบแจ้งซ่อม";
      isValid = false;
    }

    if (!inspectContractor) {
      newErrors.contractor = "กรุณาเลือกบริษัทผู้รับเหมา";
      isValid = false;
    }

    if (!inspectWorkCategory) {
      newErrors.workCategory = "กรุณาเลือกหมวดงานที่ปฏิบัติ ";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  // Handle submit inspect
  const handleSubmitInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = validateInspectBeforeSubmit();
    if (!ok) return;
    setIsLoading(true);
    const method = "POST";
    const url = `${API_BASE_URL}/v1/daily-work-record/insertSuppliers`;
    const formData = new FormData();
    formData.append("work_date", inspectDate);
    formData.append("work_time", inspectTime);

    formData.append("project_id", selectedProjectId);
    formData.append("serviceReq_id", selectedRepairId);
    formData.append("weather", selectedWeather);
    formData.append("supplier_id", inspectContractor);
    formData.append("cate_id", inspectWorkCategory);
    formData.append("description", inspectNotes);
    formData.append("progress", inspectProgress);

    uploadedImages.forEach((file) => {
      if (file instanceof File) {
        formData.append("preOperation_image[]", file);
      }
    });

    inspectImages.forEach((file) => {
      if (file instanceof File) {
        formData.append("afterWork_image[]", file);
      }
    });

    try {
      const resp = await callApi<any>(url, method, formData);
      if (resp) {
        Swal.fire({
          title: "สำเร็จ!",
          text: `${workRecordMode === "update" ? "แก้ไข" : "เพิ่ม"
            }รายการตรวจงานผู้รับเหมาเรียบร้อยแล้ว`,
          icon: "success",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        });
      }
    } catch (error: any) {
      showApiErrorAlert(error);
    } finally {
      setIsLoading(false);
      setSelectedProjectId("");
      setSelectedRepairId("");
      setSelectedInspectRepair(null);
      setInspectDate("");
      setInspectTime("");
      setInspectContractor("");
      setInspectWorkCategory("");
      setInspectNotes("");
      setInspectProgress("");
      setSelectedWeather("1");
      setUploadedImages([]);
      setInspectImages([]);
      setIsOpenInspect(false);
      setRefetchTrigger((prev) => prev + 1);
    }
  };

  // Handle cancel inspect
  const handleCancelInspect = () => {
    setSelectedProjectId("");
    setSelectedRepairId("");
    setSelectedInspectRepair(null);
    setInspectDate("");
    setInspectTime("");
    setInspectContractor("");
    setInspectWorkCategory("");
    setInspectNotes("");
    setSelectedWeather("1");
    setInspectImages([]);
    setUploadedImages([]);
    setInspectProgress("");
    setIsOpenInspect(false);
  };

  const prepareModalWorkForm = (
    mode: "add" | "update",
    id: string | number | null = null,
  ) => {
    console.log("Preparing modal for mode:", mode, "with ID:", id);
    setWorkRecordMode(mode);
    setIsOpenAddWork(true);
    loadProjectOptions();
    loadWorkers(workDate);
  };

  const prepareModalInspectForm = (
    mode: "add" | "update",
    id: string | number | null = null,
  ) => {
    console.log("Preparing modal for mode:", mode, "with ID:", id);
    setIsOpenInspect(true);
    setInspectDate(formatDateToGregorian(dayjs()));
    setInspectTime(
      new Date().toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    );
    loadProjectOptions();
    loadContractors();
  };

  const loadProjectOptions = () => {
    callApi<ProjectApiResponse[]>(
      `${API_BASE_URL}/v1/select/project-information`,
      "POST",
      {
        search: "", // Empty search to get initial list
        length: "-1",
        include_PJserviceReq: true,
      },
    ).then((data) => {
      setProjects(data);
    });
  };

  const loadContractors = (search = "") => {
    const query = new URLSearchParams({
      page: "1",
      perPage: "50",
      order: "running_no",
      sort: "asc",
      search,
    });

    callApi<SupplierListResponse>(
      `${API_BASE_URL}/v1/supplier/list?${query.toString()}`,
    )
      .then((data) => {
        setContractors(
          data.data.map((supplier) => ({
            id: supplier.supplier_id,
            text: formatSupplierLabel(supplier),
          })),
        );
      })
      .catch(() => {
        setContractors([]);
      });
  };

  const loadType = (id: string) => {
    callApi<SelectOption[]>(
      `${API_BASE_URL}/v1/select/PJserviceReqBOQL2`,
      "POST",
      {
        search: "",
        serviceReq_id: id,
      },
    )
      .then((data) => {
        setWorkCategories(data);
      })
      .catch((error) => {
        if (error.status === 404 || error?.response?.status === 404) {
          setWorkCategories([]);
        } else {
          console.error("Failed to load types:", error);
        }
      });
  };

  const loadWorkers = (date: string) => {
    if (!date) return;
    setIsLoadingScreen(true);
    callApi<WorkerApiResponse[]>(
      `${API_BASE_URL}/v1/daily-work-record/technician-list/${date}`,
      "GET",
    ).then((data) => {
      const processedData = data.map((worker) => ({
        ...worker,
        start_time: worker.start_time || "",
      }));

      setWorkers(processedData);
      setIsLoadingScreen(false);
    });
  };

  const currentProject = projects.find((p) => p.id === selectedProjectId);

  const mapServiceToRepairOption = (
    item: ServiceReq,
    project?: ProjectApiResponse,
  ): ReactSelectOption => ({
    value: item.serviceReq_id,
    label: `${item.ticket_no} | ${item.problem_detail}`,
    projectId: item.project_id ? String(item.project_id) : project?.id,
    foremanName: item.foremanName,
    engineerName: item.engineerName,
    fullAddress: item.fullAddress || project?.fullAddress,
  });

  const getProjectIdByRepair = useCallback(
    (repairId: string, option?: SingleValue<ReactSelectOption>) => {
      const projectIdFromOptions =
        projects.find((project) =>
          project.serviceReq.some((req) => req.serviceReq_id === repairId),
        )?.id ?? "";
      return projectIdFromOptions || option?.projectId || "";
    },
    [projects],
  );

  useEffect(() => {
    if (selectedProjectId || !selectedInspectRepair?.value) return;

    const projectId = getProjectIdByRepair(
      selectedInspectRepair.value,
      selectedInspectRepair,
    );

    if (projectId) {
      setSelectedProjectId(projectId);
    }
  }, [getProjectIdByRepair, selectedInspectRepair, selectedProjectId]);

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
        status: search.status ?? "",
        start_date: search.start_date ?? "",
        end_date: search.end_date ?? "",
        engineer_id: search.engineer_id ?? "",
        foreman_id: search.foreman_id ?? "",
        head_technician: search.head_technician_id ?? "",
        contractor_id: search.contractor_id ?? "",
        create_by: search.create_by ?? "",
        work_type: search.work_type ?? "",
      });

      const response = await callApi<ResponseTableRecords>(
        `${API_BASE_URL}/v1/daily-work-record/list?${query.toString()}`,
      );
      const enrichedData = response.data.map((data: any, index: number) => ({
        ...data,
        id: (page - 1) * pageSize + index + 1,
      }));
      setData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger],
  );

  const formatTimeInput = (value: string) => {
    // 1. ลบทุกอย่างที่ไม่ใช่ตัวเลข
    const digits = value.replace(/\D/g, "").slice(0, 4);

    let hh = digits.slice(0, 2);
    let mm = digits.slice(2);

    // 2. ตรวจสอบชั่วโมง (ไม่เกิน 23)
    if (hh.length === 2) {
      if (parseInt(hh) > 23) hh = "23";
    }

    // 3. ตรวจสอบนาที (ไม่เกิน 59)
    if (mm.length === 2) {
      if (parseInt(mm) > 59) mm = "59";
    }

    // 4. คืนค่าพร้อม Format :
    if (digits.length > 2) {
      return `${hh}:${mm}`;
    }
    return hh;
  };

  const handleSearchInputChange = (e: ChangeEvent<HTMLInputElement>) => {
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

  const loadServicesOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    if (serviceOptionsTimeoutRef.current) {
      clearTimeout(serviceOptionsTimeoutRef.current);
    }

    serviceOptionsTimeoutRef.current = setTimeout(() => {
      callApi<ServiceReq[]>(
        `${API_BASE_URL}v1/select/serviceReq-daily-work`,
        "POST",
        {
          search: inputValue,
          length: "-1",
        },
      )
        .then((data) => {
          const options = (data || []).map((item) =>
            mapServiceToRepairOption(item),
          );
          callback(options);
        })
        .catch((error) => {
          console.error("API Error:", error);
          callback([]);
        });
    }, 300);
  };

  const loadInspectServicesOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    if (serviceOptionsTimeoutRef.current) {
      clearTimeout(serviceOptionsTimeoutRef.current);
    }

    serviceOptionsTimeoutRef.current = setTimeout(() => {
      callApi<ServiceReq[]>(
        `${API_BASE_URL}v1/select/serviceReq-daily-work`,
        "POST",
        {
          search: inputValue,
          length: "-1",
          is_project: true,
        },
      )
        .then((data) => {
          const options = (data || []).map((item) =>
            mapServiceToRepairOption(item),
          );
          callback(options);
        })
        .catch((error) => {
          console.error("API Error:", error);
          callback([]);
        });
    }, 300);
  };

  const loadSearchProjectOptions = (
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
    }).catch(() => {
      callback([]);
    });
  };

  const loadSearchEngineerOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/userByCompanyLogin`,
      "POST",
      {
        search: inputValue,
        getAll: true,
      },
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
      }));
      callback(options);
    });
  };

  const loadSearchContractorOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void,
  ) => {
    const query = new URLSearchParams({
      page: "1",
      perPage: "50",
      order: "running_no",
      sort: "asc",
      search: inputValue,
    });

    callApi<SupplierListResponse>(
      `${API_BASE_URL}/v1/supplier/list?${query.toString()}`,
    )
      .then((data) => {
        callback(
          data.data.map((supplier) => ({
            value: supplier.supplier_id,
            label: formatSupplierLabel(supplier),
          })),
        );
      })
      .catch(() => {
        callback([]);
      });
  };

  // 2. Helper function to validate time on Blur (The Fixer)
  const validateAndFixTime = (timeString: string) => {
    if (!timeString) return "";
    const clean = timeString.replace(":", "");
    let h = 0,
      m = 0;

    if (clean.length === 1) {
      h = parseInt(clean);
    } else if (clean.length === 2) {
      h = parseInt(clean);
    } else if (clean.length === 3) {
      h = parseInt(clean.substring(0, 1));
      m = parseInt(clean.substring(1));
    } else {
      // 4 digits
      h = parseInt(clean.substring(0, 2));
      m = parseInt(clean.substring(2));
    }

    // Validate 24h Limits
    if (h > 23) h = 23;
    if (m > 59) m = 59;

    // Return formatted HH:mm
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
  };

  const handleWorkerTimeChange = (workerId: number, newStartTime: string) => {
    setWorkers((prevWorkers) =>
      prevWorkers.map((worker) => {
        if (worker.running_no !== workerId) return worker;
        return {
          ...worker,
          start_time: newStartTime,
        };
      }),
    );
  };

  return (
    <div className="p-4">
      <DailyWorkPrintModal
        key={
          (selectedRecord as any)?.ticket_no_assign ||
          (selectedRecord as any)?.ticket_no ||
          "no-ticket"
        }
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={selectedRecord}
      />
      <DailyWorkQrCodeModal
        open={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
      />
      {/* Add Work Record Modal */}
      <Modal
        isOpen={isOpenAddWork}
        onClose={() => {
          setIsOpenAddWork(false);
          handleCancelWorkRecord();
        }}
        disableBackdropClose={true}
        disableEscClose={true}
        className="max-h-[90vh] max-w-6xl overflow-y-auto p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          {workRecordMode === "add"
            ? "เพิ่มรายการปฏิบัติงาน"
            : "บันทึกปิดงาน - แก้ไขรายการปฏิบัติงาน"}
        </h4>

        <div className="space-y-4">
          {/* 1. วันที่และเวลา */}
          <div className={`grid grid-cols-1 gap-4`}>
            <div>
              {/* <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                วันที่
              </label> */}
              {/* <input type="text" value={getCurrentDate()} readOnly /> */}
              <DatepickerSearch
                key={`workdate-${isMounted}`}
                label="วันที่"
                // className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-2xl"
                defaultDate={workDate || formatDateToGregorian(dayjs())}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setWorkDate(date);
                  loadWorkers(date);
                }}
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              เลขที่ใบแจ้งซ่อม <span className="text-red-500">*</span>
            </label>
            <AsyncSelect
              instanceId="services-select"
              cacheOptions
              defaultOptions
              loadOptions={loadServicesOptions}
              onChange={(option) => {
                setSelectedRepairId(option?.value ?? "");
                if (errors.repair) {
                  setErrors((prev) => ({ ...prev, repair: undefined }));
                }
                setSelectedRepair(option);
              }}
              value={selectedRepair}
              placeholder="เลือกใบแจ้งซ่อม"
              isClearable={true}
              menuPortalTarget={isMounted ? document.body : null}
              menuPosition="fixed"
              styles={{
                menuPortal: (base) => ({
                  ...base,
                  zIndex: 999999, // Set this higher than your Modal's z-index
                }),
                menu: (base) => ({
                  ...base,
                  zIndex: 999999,
                }),
              }}
            />
            {errors.repair && (
              <p className="mt-1 text-xs text-red-500">{errors.repair}</p>
            )}
          </div>

          {/* 3. สถานที่หน่วยงาน */}
          {selectedRepair && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                สถานที่หน่วยงาน
              </label>
              <input
                type="text"
                value={selectedRepair.fullAddress || ""}
                readOnly
                className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
              />
            </div>
          )}

          {/* 4. วิศวกร (Comes from Selected Ticket) */}
          {selectedRepair && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                วิศวกร
              </label>
              <input
                type="text"
                value={selectedRepair.engineerName || ""}
                readOnly
                className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
              />
            </div>
          )}

          {/* 5. หัวหน้างาน (Comes from Selected Ticket) */}
          {selectedRepair && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                หัวหน้างาน
              </label>
              <input
                type="text"
                value={selectedRepair?.foremanName || ""}
                readOnly
                className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
              />
            </div>
          )}

          {/* 6. สภาพอากาศ */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              สภาพอากาศ <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-4 gap-4 space-y-2">
              {weatherOptions.map((weather) => (
                <label
                  key={weather.value}
                  className={`flex h-full cursor-pointer items-center gap-3 rounded-md px-4 py-2 ${weather.bgColor} ${weather.textColor}`}
                >
                  <input
                    type="radio"
                    name="weather"
                    value={weather.value}
                    checked={selectedWeather === weather.value}
                    onChange={(e) => setSelectedWeather(e.target.value)}
                    className="h-4 w-4"
                  />
                  <span className="font-medium">{weather.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* เริ่มต้น */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                กำหนดเวลาปฏิบัติงานเริ่มต้น
              </label>
              <div className="flex h-[40px] overflow-hidden rounded-md border border-gray-300 focus-within:ring-1 focus-within:ring-blue-500">
                <div className="basis-4/5">
                  {" "}
                  {/* 80% Area */}
                  <input
                    type="text" // เปลี่ยนเป็น text เพื่อคุม format เอง
                    name="estimate_start_time"
                    maxLength={5} // HH:mm คือ 5 ตัวอักษร
                    placeholder="HH:mm"
                    className="h-full w-full border-none bg-white px-3 text-sm outline-none focus:ring-0 focus-visible:ring-0"
                    value={workTimes.estimate_start_time}
                    onChange={(e) => {
                      const formatted = formatTimeInput(e.target.value);
                      setWorkTimes((p) => ({
                        ...p,
                        estimate_start_time: formatted,
                      }));
                    }}
                  />
                </div>
                <div className="flex basis-1/5 items-center justify-center border-l border-gray-300 bg-gray-50 text-xs font-medium text-gray-500">
                  น.
                </div>
              </div>
            </div>

            {/* สิ้นสุด */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                สิ้นสุด
              </label>
              <div className="flex h-[40px] overflow-hidden rounded-md border border-gray-300 focus-within:ring-1 focus-within:ring-blue-500">
                <div className="basis-4/5">
                  {" "}
                  {/* 80% Area */}
                  <input
                    type="text"
                    name="estimate_end_time"
                    maxLength={5}
                    placeholder="HH:mm"
                    className="h-full w-full border-none bg-white px-3 text-sm outline-none focus:ring-0 focus-visible:ring-0"
                    value={workTimes.estimate_end_time}
                    onChange={(e) => {
                      const formatted = formatTimeInput(e.target.value);
                      setWorkTimes((p) => ({
                        ...p,
                        estimate_end_time: formatted,
                      }));
                    }}
                  />
                </div>
                <div className="flex basis-1/5 items-center justify-center border-l border-gray-300 bg-gray-50 text-xs font-medium text-gray-500">
                  น.
                </div>
              </div>
            </div>

            {/* จำนวนชั่วโมง */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                จำนวน
              </label>
              <div className="flex h-[40px] overflow-hidden rounded-md border border-gray-200 bg-gray-50">
                <div className="basis-4/5">
                  {" "}
                  {/* 80% Area */}
                  <input
                    type="text"
                    readOnly
                    className="h-full w-full border-none bg-transparent px-3 text-sm font-bold text-blue-700 focus:ring-0"
                    value={workTimes.estimate_work_time}
                  />
                </div>
                <div className="flex basis-1/5 items-center justify-center border-l border-gray-200 bg-gray-100 text-xs font-bold text-gray-500">
                  ชม.
                </div>
              </div>
            </div>
            {errors.estimate_time && (
              <p className="mt-1 text-xs text-red-500">
                {errors.estimate_time}
              </p>
            )}
          </div>

          {/* 7. รายการชุดช่าง */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              รายการชุดช่างที่เลือกมาปฏิบัติงาน
            </label>
            <div
              className={`overflow-x-auto rounded-md border ${errors.workers ? "border-red-500" : "border-gray-300"
                }`}
            >
              <table className="min-w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border-r border-gray-300 px-2 py-2 text-center">
                      เลือก
                    </th>
                    <th className="border-r border-gray-300 px-2 py-2 text-center">
                      no.
                    </th>
                    <th className="border-r border-gray-300 px-4 py-2 text-left">
                      รายชื่อ
                    </th>
                    <th className="border-r border-gray-300 px-2 py-2 text-center">
                      ค่าแรง
                    </th>
                    <th
                      className="border-r border-gray-300 px-2 py-2 text-center"
                      colSpan={2}
                    >
                      เวลาทำงานปกติ
                    </th>
                    <th
                      className="border-r border-gray-300 px-2 py-2 text-center"
                      colSpan={2}
                    >
                      ต่อ OT
                    </th>
                    <th className="border-r border-gray-300 px-2 py-2 text-center">
                      จำนวน ชม.
                    </th>
                    <th className="px-2 py-2 text-center">ค่าแรง / กิจกรรม</th>
                  </tr>
                  <tr className="bg-gray-50">
                    <th className="border-t border-r border-gray-300">
                      <input
                        type="checkbox"
                        checked={selectAllWorkers}
                        onChange={() => {
                          handleSelectAllWorkers(); // Your existing logic
                          if (errors.workers) {
                            setErrors((prev) => ({
                              ...prev,
                              workers: undefined,
                            }));
                          }
                        }}
                        className="h-4 w-4 cursor-pointer"
                      />
                    </th>
                    <th className="border-t border-r border-gray-300"></th>
                    <th className="border-t border-r border-gray-300"></th>
                    <th className="border-t border-r border-gray-300"></th>
                    <th className="border-t border-r border-gray-300 px-2 py-1 text-center text-xs">
                      เวลาเริ่ม
                    </th>
                    <th className="border-t border-r border-gray-300 px-2 py-1 text-center text-xs">
                      เวลาสิ้นสุด
                    </th>
                    <th className="border-t border-r border-gray-300 px-2 py-1 text-center text-xs">
                      เวลาเริ่ม
                    </th>
                    <th className="border-t border-r border-gray-300 px-2 py-1 text-center text-xs">
                      เวลาสิ้นสุด
                    </th>
                    <th className="border-t border-r border-gray-300"></th>
                    <th className="border-t border-gray-300"></th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingScreen ? (
                    <tr>
                      <td colSpan={10} className="py-4 text-center">
                        Loading...
                      </td>
                    </tr>
                  ) : (
                    workers.map((worker, index) => (
                      <tr
                        key={worker.running_no}
                        className="border-t border-gray-300 hover:bg-gray-50"
                      >
                        <td className="border-r border-gray-300 px-2 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={selectedWorkerIds.includes(
                              worker.running_no,
                            )}
                            onChange={() => {
                              toggleWorkerSelection(worker.running_no);
                              if (errors.workers) {
                                setErrors((prev) => ({
                                  ...prev,
                                  workers: undefined,
                                }));
                              }
                            }}
                            disabled={!worker.start_time}
                            className="h-4 w-4"
                          />
                        </td>
                        <td className="border-r border-gray-300 px-2 py-2 text-center">
                          {index + 1}
                        </td>
                        <td className="border-r border-gray-300 px-4 py-2">
                          {worker.full_name}
                        </td>
                        <td className="border-r border-gray-300 px-2 py-2 text-center">
                          {worker.labor_costs}
                        </td>
                        <td className="border-r border-gray-300 px-2 py-2 text-center">
                          {/* {formatTimeInput(worker.start_time)} */}
                          {selectedWorkerIds.includes(worker.running_no) ? (
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="HH:mm"
                              maxLength={5} // Max length including colons (e.g. 12:30)
                              value={formatTimeInput(worker.start_time || "")}
                              onChange={(e) => {
                                const maskedValue = formatTimeInput(
                                  e.target.value,
                                );
                                handleWorkerTimeChange(
                                  worker.running_no,
                                  maskedValue,
                                );
                              }}
                              onBlur={(e) => {
                                const fixedValue = validateAndFixTime(
                                  e.target.value,
                                );
                                if (fixedValue !== e.target.value) {
                                  handleWorkerTimeChange(
                                    worker.running_no,
                                    fixedValue,
                                  );
                                }
                              }}
                              className="mx-auto block w-[110px] rounded border border-blue-400 bg-white px-1 py-1 text-center text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            />
                          ) : (
                            <span>{formatTimeInput(worker.start_time)}</span>
                          )}
                        </td>
                        <td className="border-r border-gray-300 px-2 py-2 text-center">
                          {workRecordMode === "add" ? "" : worker.end_time}
                        </td>
                        <td className="border-r border-gray-300 px-2 py-2 text-center">
                          {worker.start_ot_time}
                        </td>
                        <td className="border-r border-gray-300 px-2 py-2 text-center">
                          {worker.end_ot_time}
                        </td>
                        <td className="border-r border-gray-300 px-2 py-2 text-center">
                          {workRecordMode === "add" ? "" : worker.working_hours}
                        </td>
                        <td className="px-2 py-2 text-center">
                          {workRecordMode === "add"
                            ? ""
                            : worker.labor_costs_day}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {errors.workers && (
              <p className="mt-1 text-xs text-red-500">{errors.workers}</p>
            )}
          </div>

          {/* หมวดงานที่ปฏิบัติ */}
          {workRecordMode == "update" && (
            <>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  หมวดงานที่ปฏิบัติ <span className="text-red-500">*</span>
                </label>
                <select
                  value={inspectWorkCategory}
                  onChange={(e) => setInspectWorkCategory(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="">-- เลือกหมวดงาน --</option>
                  {workCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.text}
                    </option>
                  ))}
                </select>
              </div>
              {/* หมายเหตุ / รายละเอียดการปฏิบัติงาน */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  รายละเอียดการปฏิบัติงาน
                </label>
                <textarea
                  value={detailWork}
                  onChange={(e) => setDetailWork(e.target.value)}
                  rows={8}
                  placeholder="ระบุรายละเอียดการปฏิบัติงาน, ข้อสังเกต, หรือหมายเหตุ..."
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              {/* ความคืบหน้างาน (Progress Bar) */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  ความคืบหน้างาน (%)
                </label>
                <div className="-mt-3 space-y-3">
                  {/* Progress Value Display */}
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600"></span>
                    <span className="text-2xl font-bold text-blue-600">
                      {inspectProgress}%
                    </span>
                  </div>

                  {/* Progress Bar Visual */}
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-600 transition-all duration-300"
                      style={{ width: `${inspectProgress}%` }}
                    ></div>
                  </div>

                  {/* Range Slider */}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={inspectProgress}
                    onChange={(e) => setInspectProgress(e.target.value)}
                    className="w-full cursor-pointer accent-blue-600"
                    style={{
                      background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${inspectProgress}%, #e5e7eb ${inspectProgress}%, #e5e7eb 100%)`,
                    }}
                  />

                  {/* Quick Percentage Buttons */}
                  <div className="flex gap-2">
                    {[0, 25, 50, 75, 100].map((percentage) => (
                      <button
                        key={percentage}
                        type="button"
                        onClick={() =>
                          setInspectProgress(percentage.toString())
                        }
                        className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${inspectProgress === percentage.toString()
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                      >
                        {percentage}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 8. รูปภาพก่อนปฏิบัติงาน */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              รูปภาพก่อนปฏิบัติงาน
            </label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageUpload}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            {uploadedImages.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {uploadedImages.map((file, index) => (
                  <div key={index} className="relative">
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`Preview ${index + 1}`}
                      className="h-24 w-full rounded-md object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute -top-2 -right-2 rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                    >
                      <svg
                        className="h-4 w-4"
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
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleSubmitWorkRecord}
            disabled={isLoading}
            className="primary-root flex items-center rounded-lg px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={handleCancelWorkRecord}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>

      {/* Inspect Contractor Work Modal */}
      <Modal
        isOpen={isOpenInspect}
        onClose={() => {
          setIsOpenInspect(false);
          handleCancelInspect();
        }}
        disableBackdropClose={true}
        disableEscClose={true}
        className="max-h-[90vh] max-w-4xl overflow-y-auto p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          บันทึกตรวจงานผู้รับเหมา
        </h4>

        <div className="space-y-4">
          {/* 1. วันที่และเวลา */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <DatepickerSearch
                key={`inspect-date-${inspectDate}`}
                label="วันที่"
                defaultDate={inspectDate || formatDateToGregorian(dayjs())}
                formatCallback={formatDateToGregorian}
                onDateChange={setInspectDate}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                เวลาที่ตรวจงาน
              </label>
              <input
                type="time"
                value={inspectTime}
                onChange={(event) => setInspectTime(event.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-2xl"
              />
            </div>
          </div>

          {/* 2. เลขที่ใบแจ้งซ่อม */}
          <div className="mt-4">
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              เลขที่ใบแจ้งซ่อม <span className="text-red-500">*</span>
            </label>
            <AsyncSelect
              instanceId="inspect-services-select"
              cacheOptions
              defaultOptions
              loadOptions={loadInspectServicesOptions}
              onChange={(option) => {
                if (!option?.value) {
                  setSelectedProjectId("");
                  setSelectedRepairId("");
                  setSelectedInspectRepair(null);
                  setInspectWorkCategory("");
                  setWorkCategories([]);
                  if (errors.repair) {
                    setErrors((prev) => ({ ...prev, repair: undefined }));
                  }
                  return;
                }

                const projectId = getProjectIdByRepair(option.value, option);
                setSelectedProjectId(projectId);
                setSelectedRepairId(option.value);
                setSelectedInspectRepair(option);
                setInspectWorkCategory("");
                setWorkCategories([]);
                loadType(option.value);

                if (errors.repair) {
                  setErrors((prev) => ({ ...prev, repair: undefined }));
                }
              }}
              value={selectedInspectRepair}
              placeholder="เลือกใบแจ้งซ่อม"
              isClearable={true}
              menuPortalTarget={isMounted ? document.body : null}
              menuPosition="fixed"
              styles={{
                control: (base, state) => ({
                  ...base,
                  borderColor: errors.repair
                    ? "#ef4444"
                    : state.isFocused
                      ? "#3b82f6"
                      : "#d1d5db",
                  borderRadius: "0.375rem",
                  boxShadow: "none",
                  minHeight: "38px",
                  "&:hover": {
                    borderColor: errors.repair
                      ? "#ef4444"
                      : state.isFocused
                        ? "#3b82f6"
                        : "#d1d5db",
                  },
                }),
                menuPortal: (base) => ({ ...base, zIndex: 999999 }),
                menu: (base) => ({ ...base, zIndex: 999999 }),
              }}
            />
            {errors.repair && (
              <p className="mt-1 text-xs text-red-500">{errors.repair}</p>
            )}
          </div>

          {/* 3. สถานที่หน่วยงาน */}
          {selectedInspectRepair && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                สถานที่หน่วยงาน
              </label>
              <input
                type="text"
                value={
                  selectedInspectRepair.fullAddress ||
                  currentProject?.fullAddress ||
                  ""
                }
                readOnly
                className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
              />
            </div>
          )}

          {/* 4. บริษัทผู้รับเหมา */}
          {selectedRepairId && (
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                บริษัทผู้รับเหมา <span className="text-red-500">*</span>
              </label>
              <AsyncSelect
                instanceId="inspect-contractor-select"
                cacheOptions
                defaultOptions
                loadOptions={loadSearchContractorOptions}
                value={
                  inspectContractor
                    ? {
                      value: inspectContractor,
                      label:
                        contractors.find(
                          (contractor) => contractor.id === inspectContractor,
                        )?.text ?? "",
                    }
                    : null
                }
                onChange={(option) => {
                  setInspectContractor(option?.value ?? "");
                  if (errors.contractor) {
                    setErrors((prev) => ({ ...prev, contractor: undefined }));
                  }
                }}
                placeholder="เลือกบริษัทผู้รับเหมา"
                isClearable={true}
                menuPortalTarget={isMounted ? document.body : null}
                menuPosition="fixed"
                styles={{
                  control: (base, state) => ({
                    ...base,
                    borderColor: errors.contractor
                      ? "#ef4444"
                      : state.isFocused
                        ? "#3b82f6"
                        : "#d1d5db",
                    borderRadius: "0.375rem",
                    boxShadow: "none",
                    minHeight: "38px",
                    "&:hover": {
                      borderColor: errors.contractor
                        ? "#ef4444"
                        : state.isFocused
                          ? "#3b82f6"
                          : "#d1d5db",
                    },
                  }),
                  menuPortal: (base) => ({ ...base, zIndex: 999999 }),
                  menu: (base) => ({ ...base, zIndex: 999999 }),
                }}
              />
              {errors.contractor && (
                <p className="mt-1 text-xs text-red-500">{errors.contractor}</p>
              )}
            </div>
          )}

          {/* 5. หมวดงานที่ปฏิบัติ */}
          {selectedRepairId && (
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                หมวดงานที่ปฏิบัติ <span className="text-red-500">*</span>
              </label>
              <select
                value={inspectWorkCategory}
                onChange={(e) => {
                  setInspectWorkCategory(e.target.value);
                  if (errors.workCategory) {
                    setErrors((prev) => ({ ...prev, workCategory: undefined }));
                  }
                }}
                className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${errors.workCategory
                  ? "border-red-500 focus:border-red-500"
                  : "border-gray-300 focus:border-blue-500"
                  }`}
              >
                <option value="">-- เลือกหมวดงาน --</option>
                {workCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.text}
                  </option>
                ))}
              </select>
              {errors.workCategory && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.workCategory}
                </p>
              )}
            </div>
          )}

          {/* 6. สภาพอากาศ */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              สภาพอากาศ <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-4 gap-4 space-y-2">
              {weatherOptions.map((weather) => (
                <label
                  key={weather.value}
                  className={`flex h-full cursor-pointer items-center gap-3 rounded-md px-4 py-2 ${weather.bgColor} ${weather.textColor}`}
                >
                  <input
                    type="radio"
                    name="weather"
                    value={weather.value}
                    checked={selectedWeather === weather.value}
                    onChange={(e) => setSelectedWeather(e.target.value)}
                    className="h-4 w-4"
                  />
                  <span className="font-medium">{weather.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 6. หมายเหตุ/ผลการตรวจงาน */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              หมายเหตุ / ผลการตรวจงาน
            </label>
            <textarea
              value={inspectNotes}
              onChange={(e) => setInspectNotes(e.target.value)}
              rows={5}
              placeholder="ระบุรายละเอียดผลการตรวจงาน, ข้อสังเกต, หรือหมายเหตุ..."
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              ความคืบหน้า (%)
            </label>
            <input
              type="text"
              value={inspectProgress}
              onChange={(e) => setInspectProgress(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              รูปภาพก่อนปฏิบัติงาน
            </label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageUpload}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            {uploadedImages.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {uploadedImages.map((file, index) => (
                  <div key={index} className="relative">
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`Preview ${index + 1}`}
                      className="h-24 w-full rounded-md object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute -top-2 -right-2 rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                    >
                      <svg
                        className="h-4 w-4"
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
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          {/* 6. รูปภาพผลการตรวจงาน */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              รูปภาพผลการตรวจงาน
            </label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleInspectImageUpload}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            {inspectImages.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {inspectImages.map((file, index) => (
                  <div key={index} className="relative">
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`Inspect Preview ${index + 1}`}
                      className="h-24 w-full rounded-md object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeInspectImage(index)}
                      className="absolute -top-2 -right-2 rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                    >
                      <svg
                        className="h-4 w-4"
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
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleSubmitInspect}
            className="primary-root flex items-center rounded-lg px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={handleCancelInspect}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>

      <PageBreadCrumb
        pageTitle="บันทึกการปฎิบัติงานประจำวัน"
        pageName={["งานซ่อมอาคารและก่อสร้าง", "บันทึกการปฎิบัติงานประจำวัน"]}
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  ค้นหา
                </label>
                <Input
                  placeholder="ระบุเลขที่แจ้งซ่อม, รายละเอียดโครงการ, เลขที่บันทึกประจำวัน"
                  type="text"
                  name="search"
                  className="h-[38px] bg-white text-sm"
                  defaultValue={search.search || undefined}
                  onChange={handleSearchInputChange}
                />
              </div>
              <DatepickerSearch
                key={`start-${resetKey}`}
                label="วันที่ปฏิบัติงาน"
                defaultDate={search.start_date}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setSearch((prevData) => ({
                    ...prevData,
                    start_date: date,
                  }));
                }}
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
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  สถานะ
                </label>
                <Select
                  instanceId="status-select"
                  placeholder="ทั้งหมด"
                  options={statusOptions}
                  isClearable={true}
                  value={
                    statusOptions.find((opt) => opt.value === search.status) ||
                    null
                  }
                  // 2. ONCHANGE: Extract the value string from the object
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      status: option ? option.value : "",
                    }));
                  }}
                  className="text-sm"
                  styles={{
                    control: (base) => ({
                      ...base,
                      borderColor: "#d1d5db", // Tailwind gray-300
                      borderRadius: "0.375rem", // Tailwind rounded-md
                      minHeight: "38px",
                    }),
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  menuPortalTarget={isMounted ? document.body : null}
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  โครงการ
                </label>
                <AsyncSelect
                  instanceId="project-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadSearchProjectOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      project_id: option?.value ?? null, // ใช้ null แทน undefined
                    }));
                    setSelectedSearchProjects(option);
                  }}
                  value={selectedSearchProjects}
                  placeholder="ทั้งหมด"
                  isClearable={true}
                  menuPortalTarget={isMounted ? document.body : null}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  วิศวกร
                </label>
                <AsyncSelect
                  instanceId="engineer-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadSearchEngineerOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      engineer_id: option?.value ?? null, // ใช้ null แทน undefined
                    }));
                    setSelectedSearchEngineer(option);
                  }}
                  value={selectedSearchEngineer}
                  placeholder="ทั้งหมด"
                  isClearable={true}
                  menuPortalTarget={isMounted ? document.body : null}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  ผู้ควบคุมงาน
                </label>
                <AsyncSelect
                  instanceId="foreman-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadSearchEngineerOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      foreman_id: option?.value ?? null, // ใช้ null แทน undefined
                    }));
                    setSelectedSearchForeman(option);
                  }}
                  value={selectedSearchForeman}
                  placeholder="ทั้งหมด"
                  isClearable={true}
                  menuPortalTarget={isMounted ? document.body : null}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  หัวหน้าช่าง
                </label>
                <SelectHeadTechnician
                  value={selectedSearchHeadTechnician}
                  onChange={handleSearchHeadTechnicianChange}
                  companyId={user?.company_id ?? null}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  ผู้รับเหมา
                </label>
                <AsyncSelect
                  instanceId="contractor-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadSearchContractorOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      contractor_id: option?.value ?? null, // ใช้ null แทน undefined
                    }));
                    setSelectedSearchContractor(option);
                  }}
                  value={selectedSearchContractor}
                  placeholder="ทั้งหมด"
                  isClearable={true}
                  menuPortalTarget={isMounted ? document.body : null}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>

            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  ผู้บันทึก
                </label>
                <SelectHeadTechnician
                  instanceId="daily-work-record-creator-select"
                  value={selectedSearchCreator}
                  onChange={handleSearchCreatorChange}
                  companyId={user?.company_id ?? null}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  ประเภท
                </label>
                <Select
                  instanceId="work-type-select"
                  placeholder="ทั้งหมด"
                  options={workTypeOptions}
                  isClearable={true}
                  value={
                    workTypeOptions.find((option) => option.value === search.work_type) ||
                    null
                  }
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      work_type: option?.value ?? null,
                    }));
                  }}
                  className="text-sm"
                  menuPortalTarget={isMounted ? document.body : null}
                  styles={{
                    control: (base) => ({
                      ...base,
                      borderColor: "#d1d5db",
                      borderRadius: "0.375rem",
                      minHeight: "38px",
                    }),
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>
              <div className="flex items-end justify-end gap-2 lg:col-start-6">
                <Button
                  size="sm"
                  type="submit"
                  className="primary-root"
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
                  className="bg-orange-500 text-white hover:bg-orange-600"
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
        <div className="mt-3 pt-5">
          {add_p === 1 && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={isLoading}
                className="mt-0 mb-4 !border-[#333333] !bg-[#d9c2ff] !font-bold hover:!bg-[#b895ff]"
                onClick={() => setIsQrModalOpen(true)}
              >
                <BsQrCode aria-hidden="true" className="text-xl" />
                สร้าง QR Code
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="mt-0 mb-4 !border-[#444444] !bg-[#fffa71] !font-bold hover:!bg-[#ffaf47fc]"
                onClick={() => {
                  prepareModalWorkForm("add", null);
                }}
              >
                <svg
                  height="32px"
                  width="32px"
                  version="1.1"
                  id="Capa_1"
                  xmlns="http://www.w3.org/2000/svg"
                  xmlnsXlink="http://www.w3.org/1999/xlink"
                  viewBox="0 0 71.457 71.457"
                  xmlSpace="preserve"
                  fill="#000000"
                >
                  <g id="SVGRepo_bgCarrier" strokeWidth={0} />
                  <g
                    id="SVGRepo_tracerCarrier"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <g id="SVGRepo_iconCarrier">
                    {" "}
                    <path
                      style={{ fill: "#231F20" }}
                      d="M19.538,23.485c0.02-0.685,0.082-2.768,1.558-3.325c1.46-0.551,2.964,0.948,3.251,1.254 c0.377,0.403,0.356,1.036-0.047,1.414c-0.404,0.375-1.036,0.356-1.414-0.047c-0.347-0.367-0.897-0.734-1.106-0.741 c0.014,0.028-0.208,0.349-0.243,1.504c-0.11,3.731,2.743,4.773,2.864,4.815c0.31,0.108,0.553,0.364,0.641,0.68l0.046,0.168 c0.017,0.06,0.027,0.121,0.033,0.183c0.825,9.836,8.605,13.019,12.244,13.019s11.419-3.182,12.244-13.019 c0.005-0.061,0.016-0.121,0.032-0.18l0.046-0.168c0.088-0.322,0.332-0.58,0.649-0.685c0.114-0.04,2.967-1.082,2.857-4.813 c-0.038-1.272-0.303-1.533-0.306-1.536c-0.124,0.023-0.689,0.399-1.044,0.774c-0.379,0.4-1.011,0.419-1.413,0.042 c-0.401-0.378-0.423-1.008-0.046-1.411c0.287-0.306,1.79-1.805,3.251-1.254c1.476,0.558,1.538,2.641,1.558,3.325 c0.109,3.698-2.075,5.741-3.632,6.521c-1.051,9.93-8.88,14.403-14.195,14.403S24.221,39.936,23.17,30.005 C21.613,29.226,19.429,27.184,19.538,23.485z M22.099,16.792C22.099,3.017,33.101,0,37.34,0c4.253,0,15.291,3.017,15.291,16.792 c0,0.438-0.286,0.826-0.705,0.956l-1.558,0.481l-1.389,1.538c-0.19,0.211-0.46,0.33-0.742,0.33c-0.032,0-0.063-0.001-0.095-0.004 c-0.309-0.03-0.585-0.2-0.75-0.461c-0.061-0.087-2.069-2.829-10.027-2.835c-8.044,0.006-10.008,2.809-10.027,2.837 c-0.171,0.256-0.458,0.429-0.765,0.452c-0.306,0.028-0.614-0.088-0.821-0.317l-1.389-1.538l-1.558-0.481 C22.384,17.619,22.099,17.231,22.099,16.792z M24.111,16.059l1.104,0.341c0.172,0.053,0.326,0.152,0.447,0.285l0.845,0.936 c1.322-1.13,4.38-2.819,10.858-2.824c6.478,0.004,9.537,1.694,10.859,2.824l0.844-0.935c0.121-0.134,0.275-0.232,0.447-0.286 l1.104-0.341C50.18,2.388,37.471,2,37.34,2C37.21,2,24.548,2.388,24.111,16.059z M26.405,13.627c-0.187-0.52,0.083-1.093,0.602-1.28 c1.413-0.509,2.86-0.886,4.321-1.179c-0.227-0.8-0.455-1.6-0.665-2.403c-0.068-0.258-0.029-0.533,0.107-0.762 c0.136-0.23,0.358-0.396,0.617-0.46c3.966-0.995,7.988-0.995,11.954,0c0.259,0.065,0.481,0.23,0.617,0.46 c0.136,0.229,0.175,0.504,0.107,0.762c-0.21,0.802-0.438,1.602-0.665,2.403c1.461,0.293,2.908,0.67,4.321,1.179 c0.52,0.187,0.789,0.76,0.602,1.28c-0.147,0.408-0.531,0.661-0.941,0.662c-0.112,0-0.227-0.02-0.339-0.06 c-6.242-2.248-13.117-2.248-19.359,0C27.165,14.415,26.593,14.146,26.405,13.627z M33.31,10.841c2.692-0.359,5.417-0.359,8.109,0 c0.151-0.528,0.303-1.055,0.446-1.584c-2.992-0.613-6.011-0.613-9.002,0C33.007,9.786,33.159,10.313,33.31,10.841z M70.32,32.224 v5.108c0,0.536-0.286,1.031-0.75,1.299l-3.674,2.121v12.558c0,0.028-0.007,0.053-0.008,0.08c1.211,0.175,2.134,0.577,2.783,1.228 c1.194,1.201,1.185,2.886,1.177,4.373l-0.001,6.939c0,3.005-2.445,5.45-5.45,5.45c-3.005,0-5.45-2.445-5.45-5.45l-0.001-6.939 c-0.008-1.487-0.017-3.172,1.177-4.373c0.648-0.652,1.572-1.053,2.783-1.228c-0.001-0.027-0.008-0.053-0.008-0.08v-1.539 c-1.027-3.481-3.123-6.704-5.941-9.243l-2.758,7.851v21.078H37.365H20.534V50.379l-2.859-8.137c-3.937,3.24-6.539,7.58-7.099,12.155 c0.093,0.076,0.205,0.137,0.289,0.221c1.194,1.201,1.185,2.886,1.177,4.373l-0.001,6.94c0,3.005-2.445,5.45-5.45,5.45 c-3.005,0-5.45-2.445-5.45-5.45l-0.001-6.939c-0.008-1.487-0.017-3.172,1.177-4.373c0.462-0.465,1.066-0.8,1.81-1.021v-5.294 c0-0.552,0.448-1,1-1H5.84v-9.639c0-0.414,0.336-0.75,0.75-0.75s0.75,0.336,0.75,0.75v9.639h0.714c0.552,0,1,0.448,1,1v3.43 c1.168-4.387,3.992-8.435,7.921-11.485l-0.296-0.842c-0.183-0.521,0.091-1.092,0.612-1.275c0.522-0.184,1.092,0.091,1.275,0.612 l0.101,0.289c1.356-0.885,2.817-1.659,4.369-2.296c0.255-0.105,0.543-0.1,0.794,0.015c0.251,0.114,0.444,0.328,0.533,0.589 c1.758,5.181,6.816,8.529,12.886,8.529c6.071,0,11.129-3.348,12.887-8.529c0.088-0.261,0.281-0.475,0.533-0.589 c0.251-0.115,0.539-0.12,0.794-0.015c1.612,0.662,3.126,1.51,4.531,2.494l0.171-0.486c0.183-0.521,0.753-0.795,1.275-0.612 c0.521,0.183,0.795,0.754,0.612,1.275l-0.385,1.096c2.118,1.782,3.894,3.914,5.229,6.253v-6.004l-3.674-2.121 c-0.464-0.268-0.75-0.763-0.75-1.299v-5.108c0-0.829,0.671-1.5,1.5-1.5s1.5,0.671,1.5,1.5v4.242l2.924,1.688l2.924-1.688v-4.242 c0-0.829,0.671-1.5,1.5-1.5S70.32,31.395,70.32,32.224z M6.126,52.618h0.928v-3.314H6.126V52.618z M9.735,67.334H7.698 c-0.552,0-1-0.448-1-1s0.448-1,1-1h2.341l0-1.688H7.698c-0.552,0-1-0.448-1-1s0.448-1,1-1h2.342l0-1.822H7.698c-0.552,0-1-0.448-1-1 s0.448-1,1-1h2.325c-0.041-0.741-0.171-1.387-0.577-1.795c-0.491-0.494-1.452-0.745-2.856-0.745s-2.365,0.25-2.856,0.745 c-0.608,0.611-0.602,1.748-0.595,2.952l0.001,6.95c0,1.902,1.548,3.45,3.45,3.45C7.992,69.381,9.196,68.538,9.735,67.334z M23.625,52.599c0-0.352-0.286-0.638-0.638-0.638c-0.352,0-0.638,0.286-0.638,0.638c0,0.352,0.286,0.638,0.638,0.638 C23.339,53.237,23.625,52.951,23.625,52.599z M46.393,62.333c0-0.552-0.448-1-1-1H29.337c-0.552,0-1,0.448-1,1s0.448,1,1,1h16.056 C45.945,63.333,46.393,62.885,46.393,62.333z M37.365,53.237c0.352,0,0.638-0.286,0.638-0.638c0-0.352-0.286-0.638-0.638-0.638 c-0.352,0-0.638,0.286-0.638,0.638C36.727,52.951,37.013,53.237,37.365,53.237z M52.381,52.599c0-0.352-0.286-0.638-0.638-0.638 c-0.352,0-0.638,0.286-0.638,0.638c0,0.352,0.286,0.638,0.638,0.638C52.095,53.237,52.381,52.951,52.381,52.599z M55.304,41.191 c-1.139-0.841-2.363-1.584-3.664-2.193c-2.32,5.424-7.85,8.871-14.392,8.871c-6.542,0-12.073-3.448-14.393-8.874 c-1.242,0.571-2.412,1.241-3.505,1.986l3.223,9.175h14.79h14.79L55.304,41.191z M67.252,56.029 c-0.491-0.494-1.453-0.745-2.856-0.745c-1.404,0-2.365,0.25-2.856,0.745c-0.406,0.409-0.536,1.054-0.577,1.795h2.325 c0.552,0,1,0.448,1,1s-0.448,1-1,1h-2.343l0,1.822h2.343c0.552,0,1,0.448,1,1s-0.448,1-1,1h-2.342l0,1.688h2.342 c0.552,0,1,0.448,1,1s-0.448,1-1,1H61.25c0.539,1.204,1.743,2.047,3.145,2.047c1.902,0,3.45-1.548,3.45-3.45l0.001-6.95 C67.853,57.777,67.86,56.641,67.252,56.029z M37.979,24.528v4.953h-2.228c-0.552,0-1,0.448-1,1s0.448,1,1,1h3.228 c0.552,0,1-0.448,1-1v-5.953c0-0.552-0.448-1-1-1S37.979,23.976,37.979,24.528z"
                    />{" "}
                  </g>
                </svg>
                บันทึกปฏิบัติงานช่าง
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={isLoading}
                className="mt-0 mb-4 !border-[#333333] !bg-[#98d2ff] !font-bold hover:!bg-[#16a2ff]"
                onClick={() => prepareModalInspectForm("add", null)}
              >
                <svg
                  fill="#000000"
                  height="32px"
                  width="32px"
                  version="1.1"
                  id="Layer_1"
                  xmlns="http://www.w3.org/2000/svg"
                  xmlnsXlink="http://www.w3.org/1999/xlink"
                  viewBox="0 0 512 512"
                  xmlSpace="preserve"
                >
                  <g id="SVGRepo_bgCarrier" strokeWidth={0} />
                  <g
                    id="SVGRepo_tracerCarrier"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <g id="SVGRepo_iconCarrier">
                    {" "}
                    <g>
                      {" "}
                      <g>
                        {" "}
                        <g>
                          {" "}
                          <path d="M417.616,353.666c-0.829-10.837-9.892-19.408-20.937-19.408h-20.948c-8.596,0-15.994,5.193-19.247,12.602H335.31 l-27.034-10.121v-9.636c31.732-13.771,53.991-45.397,53.991-82.135v-1.663c14.84-3.638,25.887-17.045,25.887-32.99 c0-1.524-0.111-3.021-0.306-4.493v-44.267c3.995-4.028,6.468-9.567,6.468-15.675v-3.487c0-11.148-8.238-20.381-18.941-22 c-4.178-25.79-16.65-49.128-34.762-66.912v-5.015c0-4.466-3.618-8.084-8.084-8.084c-1.951,0-3.739,0.691-5.136,1.841 c-10.398-7.639-22.086-13.66-34.711-17.68v-2.157C292.682,10.041,282.641,0,270.298,0h-28.599 c-12.342,0-22.384,10.041-22.384,22.385v2.157c-12.625,4.019-24.313,10.041-34.711,17.68c-1.396-1.15-3.185-1.841-5.135-1.841 c-4.466,0-8.084,3.618-8.084,8.084v5.015c-18.112,17.784-30.584,41.124-34.762,66.914c-10.701,1.619-18.94,10.853-18.94,22v3.487 c0,5.945,2.354,11.339,6.162,15.338v49.096c0,15.945,11.046,29.352,25.887,32.99v1.663c0,36.738,22.258,68.363,53.991,82.134 v9.626l-27.06,10.133h-21.201c-3.253-7.409-10.651-12.602-19.247-12.602h-20.948c-11.053,0-20.12,8.582-20.938,19.429 c-34.78,14.103-57.773,47.873-57.773,85.802v51.491c0,11.59,9.429,21.019,21.019,21.019h44.757h46.817h155.747 c4.466,0,8.084-3.618,8.084-8.084c0-4.466-3.618-8.084-8.084-8.084H157.259v-18.343h197.453v18.343h-20.714 c-4.466,0-8.084,3.619-8.084,8.084c0,4.466,3.618,8.084,8.084,8.084h28.798h46.817h44.811c11.59,0,21.019-9.429,21.019-21.019 v-51.492C475.443,401.534,452.43,367.755,417.616,353.666z M94.246,409.917v85.915H57.573c-2.675,0-4.851-2.176-4.851-4.851 v-51.492c0-29.01,16.291-55.086,41.524-68.018V409.917z M141.064,495.832h-30.649v-77.829h30.649V495.832z M141.065,401.835 h-30.649v-42.509v-4.047h-0.001c0-2.674,2.176-4.851,4.851-4.851h20.948c2.63,0,4.766,2.107,4.838,4.721 c0,0.009-0.001,0.017,0,0.026c0.003,0.102,0.008,0.203,0.014,0.308V401.835z M321.741,359.045l-33.111,52.871l-21.004-14.555 l35.297-45.362L321.741,359.045z M362.267,226.172V194.5c3.085,1.591,5.682,4.046,7.409,7.073 c0.006,0.012,0.014,0.024,0.021,0.036c0.494,0.87,0.912,1.787,1.255,2.741c0.044,0.123,0.081,0.248,0.123,0.372 c0.11,0.33,0.21,0.663,0.301,1.001c0.044,0.165,0.087,0.331,0.126,0.498c0.082,0.346,0.152,0.697,0.212,1.051 c0.171,0.991,0.272,2.005,0.272,3.044C371.985,217.222,368.032,223.222,362.267,226.172z M362.268,177.298v-9.14h9.411v12.972 C368.79,179.407,365.625,178.105,362.268,177.298z M340.613,78.086c9.011,12.331,15.383,26.638,18.321,42.029h-18.321V78.086z M292.681,41.623c11.765,4.403,22.485,10.858,31.763,18.891v59.601h-31.763V41.623z M241.699,16.168h28.599 c3.428,0,6.216,2.789,6.216,6.216v8.208v89.522h-41.029V30.593v-8.208h-0.001C235.484,18.957,238.272,16.168,241.699,16.168z M187.552,60.514c9.279-8.034,19.999-14.488,31.763-18.891v78.492h-31.763V60.514z M171.384,78.086v42.028h-18.321 C156.002,104.725,162.374,90.417,171.384,78.086z M149.73,226.172c-5.763-2.95-9.717-8.951-9.717-15.858 c0-0.548,0.033-1.088,0.082-1.623c0.013-0.146,0.03-0.291,0.046-0.435c0.051-0.44,0.117-0.874,0.199-1.304 c0.019-0.098,0.032-0.198,0.053-0.296c0.107-0.511,0.238-1.014,0.389-1.508c0.037-0.119,0.078-0.236,0.116-0.354 c0.13-0.397,0.274-0.788,0.43-1.172c0.049-0.12,0.095-0.24,0.147-0.359c0.204-0.471,0.425-0.933,0.667-1.383 c0.034-0.064,0.073-0.124,0.109-0.188c0.217-0.39,0.45-0.77,0.694-1.14c0.076-0.114,0.152-0.229,0.23-0.342 c0.269-0.388,0.55-0.769,0.848-1.134c0.025-0.031,0.048-0.064,0.073-0.095c0.324-0.392,0.669-0.765,1.026-1.129 c0.093-0.094,0.188-0.185,0.282-0.277c0.297-0.29,0.606-0.57,0.923-0.839c0.082-0.069,0.161-0.142,0.245-0.21 c0.392-0.32,0.798-0.624,1.217-0.911c0.089-0.06,0.181-0.116,0.272-0.176c0.349-0.23,0.707-0.447,1.072-0.652 c0.115-0.065,0.23-0.13,0.347-0.193c0.081-0.043,0.167-0.079,0.249-0.121V226.172z M149.732,177.317h-0.001 c-0.05,0.012-0.097,0.03-0.147,0.042c-0.753,0.189-1.496,0.403-2.228,0.641c-0.156,0.051-0.31,0.106-0.466,0.158 c-0.716,0.244-1.424,0.506-2.117,0.794c-0.039,0.016-0.079,0.03-0.116,0.046c-0.721,0.304-1.426,0.639-2.121,0.992 c-0.15,0.075-0.3,0.152-0.448,0.231c-0.677,0.356-1.344,0.728-1.993,1.126c-0.026,0.016-0.054,0.029-0.081,0.045v-13.234h9.718 V177.317z M139.96,151.99c-3.368,0-6.108-2.741-6.108-6.109v-3.487h-0.001c0-3.368,2.74-6.109,6.108-6.109h3.761h83.68h57.197 h83.679h3.761c3.368,0,6.109,2.741,6.109,6.109v3.487c0,3.368-2.741,6.109-6.109,6.109h-17.854H157.815H139.96z M165.899,244.968 V236.2v-51.77v-16.272h180.2v16.272v51.77v8.768c0,34.005-23.271,62.673-54.723,70.931c-0.291,0.077-0.584,0.147-0.876,0.219 c-0.791,0.197-1.587,0.382-2.388,0.552c-0.33,0.07-0.659,0.142-0.99,0.208c-0.952,0.19-1.91,0.362-2.875,0.515 c-0.13,0.021-0.26,0.046-0.391,0.067c-1.08,0.165-2.17,0.3-3.264,0.416c-0.324,0.034-0.65,0.061-0.974,0.092 c-0.821,0.077-1.646,0.14-2.475,0.189c-0.334,0.019-0.668,0.041-1.004,0.056c-1.119,0.051-2.242,0.085-3.374,0.085h-33.54 c-1.131,0-2.254-0.034-3.373-0.085c-0.335-0.015-0.67-0.037-1.005-0.056c-0.827-0.049-1.65-0.112-2.469-0.189 c-0.327-0.03-0.654-0.057-0.981-0.093c-1.093-0.116-2.18-0.251-3.257-0.415c-0.138-0.022-0.276-0.049-0.414-0.071 c-0.956-0.151-1.906-0.322-2.849-0.51c-0.335-0.067-0.668-0.139-1.002-0.21c-0.795-0.17-1.587-0.354-2.373-0.549 c-0.295-0.073-0.592-0.144-0.886-0.221C189.168,307.638,165.899,278.972,165.899,244.968z M209.047,351.998l35.297,45.362 l-21.004,14.555l-33.111-52.871L209.047,351.998z M247.887,461.324h-90.655v-0.003v-51.403V363.03h16.416l40.484,64.645 c1.173,1.872,3.06,3.183,5.225,3.628c0.271,0.055,0.541,0.097,0.813,0.124c0.125,0.013,0.25,0.012,0.375,0.019 c0.147,0.008,0.293,0.023,0.44,0.023c0,0,0.001,0,0.002,0c0.363,0,0.723-0.033,1.081-0.082c0.088-0.012,0.177-0.026,0.265-0.04 c0.713-0.121,1.407-0.336,2.066-0.643c0.081-0.038,0.161-0.077,0.24-0.117c0.326-0.165,0.646-0.345,0.949-0.555l22.299-15.452 V461.324z M219.889,339.568v-7.209c0.307,0.068,0.617,0.126,0.924,0.191c0.253,0.054,0.507,0.107,0.76,0.158 c1.23,0.247,2.465,0.469,3.706,0.664c0.253,0.04,0.507,0.077,0.761,0.114c1.27,0.189,2.544,0.354,3.822,0.487 c0.207,0.022,0.414,0.039,0.621,0.059c1.342,0.132,2.687,0.237,4.037,0.308c0.123,0.006,0.246,0.009,0.369,0.015 c1.443,0.069,2.89,0.11,4.34,0.11h0.001h0.001h33.539h0.001c1.452,0,2.9-0.041,4.345-0.11c0.12-0.005,0.24-0.009,0.36-0.015 c1.354-0.07,2.703-0.178,4.05-0.309c0.202-0.019,0.404-0.037,0.606-0.057c1.284-0.135,2.563-0.3,3.839-0.489 c0.247-0.037,0.495-0.073,0.74-0.111c1.246-0.196,2.488-0.418,3.724-0.667c0.248-0.05,0.494-0.101,0.741-0.153 c0.312-0.066,0.623-0.124,0.935-0.193v7.209L256,385.977L219.889,339.568z M354.712,409.916v51.403h-90.656v-46.761 l22.328,15.471c0.304,0.21,0.623,0.39,0.949,0.555c0.08,0.041,0.16,0.08,0.24,0.117c0.66,0.307,1.353,0.523,2.066,0.643 c0.088,0.015,0.176,0.028,0.265,0.04c0.358,0.049,0.719,0.082,1.081,0.082c0,0,0.001,0,0.002,0c0.147,0,0.293-0.014,0.44-0.023 c0.125-0.007,0.25-0.007,0.375-0.019c0.272-0.028,0.543-0.069,0.813-0.124c2.164-0.445,4.052-1.756,5.225-3.628l40.484-64.645 h16.389V409.916z M370.88,355.483c0.006-0.103,0.011-0.205,0.014-0.309c0-0.009-0.001-0.017,0-0.026 c0.069-2.614,2.205-4.72,4.837-4.72h20.948c2.674,0,4.851,2.176,4.851,4.851v4.029v42.526H370.88V355.483z M401.529,495.832 h-0.001h-30.621v-26.427c0-0.183-0.015-0.362-0.027-0.542v-50.86h30.649V495.832z M459.274,490.981 c0,2.674-2.176,4.851-4.851,4.851h-36.727v-85.914v-38.474c25.265,12.922,41.578,39.009,41.578,68.046V490.981z" />{" "}
                          <circle cx="214.704" cy="220.343" r="10.779" />{" "}
                          <circle cx="297.293" cy="220.343" r="10.779" />{" "}
                          <path d="M284.855,201.372c0.132-0.055,13.681-5.202,29.804,0.175c0.848,0.282,1.711,0.417,2.558,0.417 c3.385,0,6.539-2.142,7.668-5.53c1.412-4.236-0.876-8.815-5.112-10.226c-21.978-7.328-40.215-0.135-40.982,0.175 c-4.139,1.675-6.136,6.387-4.464,10.527C276.002,201.047,280.708,203.045,284.855,201.372z" />{" "}
                          <path d="M227.127,201.388c4.136,1.648,8.817-0.355,10.486-4.48c1.674-4.139-0.324-8.852-4.465-10.526 c-0.764-0.308-19.004-7.499-40.982-0.175c-4.236,1.412-6.524,5.991-5.112,10.226c1.13,3.388,4.284,5.53,7.668,5.53 c0.847,0,1.71-0.135,2.558-0.417C213.299,196.207,226.817,201.27,227.127,201.388z" />{" "}
                          <path d="M228.971,260.918c-3.929,2.121-5.393,7.027-3.27,10.955c5.552,10.281,17.435,16.924,30.271,16.924 s24.718-6.643,30.271-16.924c2.122-3.929,0.657-8.833-3.27-10.955c-3.931-2.122-8.834-0.656-10.955,3.27 c-2.769,5.128-9.067,8.44-16.046,8.44s-13.275-3.312-16.046-8.44C237.805,260.262,232.902,258.797,228.971,260.918z" />{" "}
                          <path d="M255.971,251.83c4.466,0,8.084-3.619,8.084-8.084V215.72c0-4.466-3.618-8.084-8.084-8.084 c-4.466,0-8.084,3.619-8.084,8.084v28.025C247.887,248.21,251.507,251.83,255.971,251.83z" />{" "}
                        </g>{" "}
                      </g>{" "}
                    </g>{" "}
                  </g>
                </svg>
                บันทึกตรวจงานผู้รับเหมา
              </Button>
            </div>
          )}
          <DataTable
            key={`datatable-${refetchTrigger}`}
            className="w-full text-sm"
            id={`daily-work-table-${refetchTrigger}`}
            columns={[
              { id: "id", label: "ลำดับ", align: "center", sortable: true },
              {
                id: "ticket_no",
                label: "เลขที่บันทึกประจำวัน",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "Pj_ticket_no",
                label: "เลขที่แจ้งซ่อม",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "problem_detail",
                label: "ชื่องานแจ้งซ่อม",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "project_code",
                label: "เลขที่โครงการ",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "project_name",
                label: "ชื่อโครงการ",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "engineer_name",
                label: "วิศวกร",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "foreman_name",
                label: "หัวหน้างาน",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "work_date",
                label: "วันที่ปฏิบัติงาน",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "max_working_hours",
                label: "จำนวนชั่วโมง",
                align: "center",
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <p>
                    {row.work_statusName === "ส่งงานแล้ว"
                      ? row.max_working_hours
                      : ""}
                  </p>
                ),
              },
              {
                id: "laborCount",
                label: "จำนวนพนักงาน",
                align: "center",
                nowrap: true,
                sortable: true,
              },
              {
                id: "supplier_name",
                label: "บริษัทผู้รับเหมา",
                align: "center",
                nowrap: true,
                sortable: true,
              },
              {
                id: "work_statusName",
                label: "สถานะ",
                align: "center",
                sortable: true,
                renderCell: (value) => (
                  <StatusServiceBadge status={value as string} />
                ),
              },
              {
                id: "action_name",
                label: "ผู้บันทึก",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <div dangerouslySetInnerHTML={{ __html: String(value) }} />
                ),
              },
              {
                id: "actions",
                label: "ดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => {
                  const canDelete = delete_p && Number(row.projectStatus_id) === 2;

                  return row.work_statusName === "ส่งงานแล้ว" ? (
                    <TableActions
                      id={row.work_id} // Encrypt the ID for security in URLs
                      editHref={
                        update_p ? `/daily-work-record/edit` : undefined
                      }
                      viewHref={`/daily-work-record/view`}
                      onPrint={(id) => handlePrint(id)}
                      onDelete={canDelete ? (id) => handleDelete(id) : undefined}
                    />
                  ) : (
                    <TableActions
                      id={row.work_id} // Encrypt the ID for security in URLs
                      viewHref={`/daily-work-record/view`}
                      onSaveed={add_p ? (id) => handleSaved(id) : undefined}
                      onPrint={(id) => handlePrint(id)}
                      onDelete={canDelete ? (id) => handleDelete(id) : undefined}
                    />
                  );
                },
              },
            ]}
            data={data}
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
