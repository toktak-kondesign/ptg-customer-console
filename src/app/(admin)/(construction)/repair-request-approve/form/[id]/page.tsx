"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import { formatDateThai } from "@/utils/dateUtils"; // นำเข้าฟังก์ชัน
import { formatThaiDateWithAbbreviation } from "@/utils/dateTimeFormatUtils";
import TableActions from "@/components/ui/table/TableActions";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import DynamicStepper, {
  StepData,
} from "@/components/ui/stepper/DynamicStepper";
import Select2 from "@/components/ui/select/Select2";
import ProjectModal from "@/components/ui/modal/ProjectModal";
import Radio from "@/components/form/input/Radio";
import TextArea from "@/components/form/input/TextArea";
import Star from "@/components/ui/badges/StarDisplay";
import callApi, { API_BASE_URL } from "@/services/api";
import { Checkbox } from "antd";
import { getServiceStatusByRunningNo, REPAIR_TYPE_PJ } from "@/components/pj/constant";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";

interface EmployeeInfo {
  name: string;
  create_by_name: string;
  employeeId: string;
  position: string;
  positions: string | null;
  department: string;
  section: string;
  division: string;
  company: string;
  departmentGroup: string;
  department_name: string;
  company_name: string;
  company_id: string;
  part_id: string;
  part_name: string;
  department_id: string;
  serviceStatus_id: number;
  repair_type_id: string;
  project_id: string | null;
  bill_company_id: string | null;
  estimate_start_date: string | null;
  estimate_end_date: string | null;
  actual_start_date: string | null;
  actual_end_date: string | null;
  estimated_cost: number;
  actual_cost: number;
  step_done: number;
  user_prefix_name: string;
  user_firstName_th: string;
  user_lastName_th: string;
  empCode: string;
  ticket_no: string;
  assessment_star: string | number | null;
  assessment_remark: string | null;
}

interface EquipmentData {
  registrationNumber: string;
  engineNumber: string;
  equipmentType: string;
  phoneNumber: string;
  brand: string;
  model: string;
  employeeId: string;
  name: string;
}

export interface ReactSelectOption {
  value: string;
  label: string;
  option?: EquipmentOption;
  is_flagtype?: string | null;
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

export interface Equipment {
  id: string;
  text: string;
  option: EquipmentOption;
  /** react-select compatibility fields */
  value?: string;
  label?: string;
}

export interface Option {
  id: string;
  text: string;
}
interface Problem {
  id: number;
  equipment: EquipmentData | null;
  description: string;
  additionalDetails: string;
}

interface RepairRequestDetailResponse {
  serviceReq_id: string;
  running_no: number;
  ticket_no: string;
  serviceReq_date: string;
  create_date: string;
  create_by: number;
  create_by_name: string;
  empCode: string;
  positions: string | null;
  company_id: string;
  part_id: string;
  department_id: string;
  serviceStatus_id: number;
  repair_type_id: string;
  project_id: string | null;
  bill_company_id: string | null;
  estimate_start_date: string | null;
  estimate_end_date: string | null;
  actual_start_date: string | null;
  actual_end_date: string | null;
  estimated_cost: number;
  actual_cost: number;
  step_done: number;
  user_prefix_name: string;
  user_firstName_th: string;
  user_lastName_th: string;
  department_name: string;
  part_name: string;
  action_name: string;
  approve_date_step2: string | null;
  approve_by_step2: string | null;
  part_name_step2: string | null;
  approve_remark_step2: string | null;
  approve_by_name_step2: string | null;
  approve_date_step3: string | null;
  approve_by_step3: string | null;
  part_name_step3: string | null;
  approve_remark_step3: string | null;
  approve_by_name_step3: string | null;
  approve_date_step5: string | null;
  approve_by_step5: string | null;
  part_name_step5: string | null;
  approve_remark_step5: string | null;
  approve_by_name_step5: string | null;
  approve_date_step6: string | null;
  approve_by_step6: string | null;
  part_name_step6: string | null;
  approve_remark_step6: string | null;
  reCheck_remark?: string | null;
  approve_by_name_step6: string | null;
  get_job_date: string | null;
  engineer: string | null;
  part_name_engineer: string | null;
  engineer_name: string | null;
  serviceReqLog?: TicketLogItem[];
  serviceReqList: Array<{
    running_no: number;
    serviceReqList_id: string;
    EquipID: string;
    EquipDescription: string;
    xVehicleID_c: string;
    EquipEmpCode: string | null;
    repair_list_id: string;
    problem_detail: string;
    create_date: string;
    create_by: number;
    update_date: string | null;
    update_by: number | null;
    repair_type_id: string;
    serviceReq_id: string;
    fileData: Array<{
      file_id: number;
      serviceReqList_id: string;
      file_name: string;
      create_date: string | null;
      create_by: number | null;
      update_date: string | null;
      update_by: number | null;
      file_type: string;
      file_size: number | null;
      // URL ของไฟล์จาก API (เช่น https://.../uploads/...)
      linkFile?: string | null;
    }>;
  }>;
}

interface TicketLogItem {
  running_no: number;
  serviceReqLog_id: string;
  serviceReq_id: string;
  log_date: string;
  log_by: number;
  log_by_name: string;
  log_title: string;
  log_description: string;
}

interface TicketDetails extends SearchResultItem {
  reqLog: TicketLogItem[];
}

interface SearchResultItem {
  serviceReq_id: string;
  ticket_no: string;
  type_name: string | null;
  equipInfo: string | null;
}

export default function BuildingNConstructionFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = (params?.id ?? "") as string; // 👈 ป้องกัน null
  const isEditMode = id !== "new";
  const isViewMode = id === "view";
  const [checkeds, setCheckeds] = useState({
    structure: false,
    electrical: false,
    plumbing: false,
  });

  const handleCheck = (key: string) => {
    setCheckeds((prev) => ({ ...prev, [key]: !prev[key as keyof typeof prev] }));
  };

  const [checked, setChecked] = useState<number>(0);
  const [reason, setReason] = useState<string>('');
  const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo>({} as EmployeeInfo);


  const [repairRequestData, setRepairRequestData] = useState<RepairRequestDetailResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);

  const [repairItems, setRepairItems] = useState<Option[]>([]);
  const [repairOptions, setRepairOptions] = useState<Option[]>([]);
  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Equipment>>(null);
  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>("");
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>("");
  //   const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<string>("");

  // Lightbox state for image attachments
  const [isImageLightboxOpen, setIsImageLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // ข้อมูล options สำหรับ โครงการ
  const [projectOptions, setProjectOptions] = useState<
    Array<{ value: string; label: string }>
  >([
    { value: "project1", label: "project1, โครงการปรับปรุงอาคารสำนักงานใหญ่" },
    {
      value: "project2",
      label: "project2, โครงการก่อสร้างห้องประชุมสาขาเชียงใหม่",
    },
    { value: "project3", label: "project3, โครงการซ่อมแซมอาคารคลังสินค้า" },
    { value: "project4", label: "project4, โครงการติดตั้งระบบความปลอดภัย" },
    { value: "project5", label: "project5, โครงการปรับปรุงภูมิทัศน์" },
  ]);

  const handleSelectResult = async (ticket_no: string) => {
    try {
      const data = await callApi<TicketDetails>(
        `${API_BASE_URL}/v1/brc/track-repair-status/view/${ticket_no}`,
        'GET',
      );
      setTicketDetails(data);
    } catch (err: any) {
      setTicketDetails(null);
    }
  };

  const fetchRepairRequestData = async (serviceReqId: string) => {
    if (!serviceReqId || serviceReqId === 'new' || serviceReqId === 'view') {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const url = `/v1/brc/management-list-by-servicereq_id/${serviceReqId}`;
      console.log('API URL:', url);

      const response = await callApi<RepairRequestDetailResponse>(url, 'GET');

      if (response) {
        setRepairRequestData(response);

        // Update employee info with API data
        setEmployeeInfo(response as unknown as EmployeeInfo);

        // Update formatted dates
        if (response.create_date) {
          setFormattedRequestDate(response.create_date);
        }

        // Fetch ticket details for tracking status
        if (response.ticket_no) {
          handleSelectResult(response.ticket_no);
        }
      }
    } catch (err: any) {
      console.error('Error fetching repair request data:', err);
      setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
    } finally {
      setLoading(false);
    }
  };

  // ฟังก์ชันสำหรับการเพิ่มโครงการใหม่
  const handleAddNewProject = (projectData: { name: string; code: string }) => {
    // สร้าง project ใหม่และเพิ่มลงใน options
    const newProjectValue = `project-${Date.now()}`;
    const newOption = {
      value: newProjectValue,
      label: `${projectData.name} (${projectData.code})`,
    };

    // Update projectOptions และ select โครงการใหม่
    // หมายเหตุ: ในการพัฒนาจริงคุณควรใช้ API เพื่อบันทึกข้อมูลลงฐานข้อมูล
    // จากนั้นค่อยดึงข้อมูลมาแสดงใหม่
    setProjectOptions([...projectOptions, newOption]);
    setSelectedProject(newProjectValue);

    // แสดงข้อความแจ้งเตือนการเพิ่มโครงการสำเร็จ
    Swal.fire({
      title: "เพิ่มโครงการสำเร็จ",
      text: `เพิ่มโครงการ ${projectData.name} เรียบร้อยแล้ว`,
      icon: "success",
      confirmButtonText: "ตกลง",
    });
  };

  useEffect(() => {
    const now = new Date();
    setFormattedCurrentDate(formatDateThai(now));
    setFormattedRequestDate(formatDateThai(now));

    setEmployeeInfo(repairRequestData as unknown as EmployeeInfo);
  }, []);

  const [equipmentType, setEquipmentType] = useState<string>(
    "building-n-contruction"
  );
  const [selectedEquipment, setSelectedEquipment] = useState<string>("");
  const [equipmentDetails, setEquipmentDetails] =
    useState<EquipmentData | null>(null);
  const [problemDetails, setProblemDetails] = useState<Problem[]>([]);
  const [newProblem, setNewProblem] = useState<Problem>({
    id: 0,
    equipment: null,
    description: "",
    additionalDetails: "",
  });
  const attachedFiles = [
    { name: "แบบแปลนก่อสร้าง_1.pdf" },
    { name: "แบบแปลนก่อสร้าง_2.pdf" },
    { name: "แบบแปลนก่อสร้าง_3.pdf" },
  ];
  // ข้อมูลอุปกรณ์สมมติ (แทนที่ด้วยข้อมูลจริงจาก API หรือฐานข้อมูล)
  const equipmentOptions = [
    { id: "REG001", text: "REG001 (รถเก๋ง)" },
    { id: "ENG002", text: "ENG002 (รถเก๋ง)" },
    // ... รายการอุปกรณ์อื่น ๆ
  ];


  const equipmentData: { [key: string]: EquipmentData } = {
    REG001: {
      registrationNumber: "กก-81 สุรินทร์",
      engineNumber: "ENG-8888",
      equipmentType: "รถเก๋ง",
      phoneNumber: "081-123-4567",
      brand: "Toyota",
      model: "Camry",
      employeeId: "EMP123", // ข้อมูลผู้ใช้สมมติ
      name: "ประกาศิต ศรีมุกดา",
    },
    ENG002: {
      registrationNumber: "กก-99 กรุงเทพมหานคร",
      engineNumber: "ENG-5678",
      equipmentType: "รถเก๋ง",
      phoneNumber: "081-123-4567",
      brand: "Toyota",
      model: "Yaris",
      employeeId: "EMP123", // ข้อมูลผู้ใช้สมมติ
      name: "ประกาศิต ศรีมุกดา",
    },
    // ... ข้อมูลอุปกรณ์อื่น ๆ
  };

  useEffect(() => {
    if (selectedEquipment && equipmentData[selectedEquipment]) {
      setEquipmentDetails(equipmentData[selectedEquipment]);
    } else {
      setEquipmentDetails(null);
    }
  }, [selectedEquipment, equipmentData]);

  useEffect(() => {
    if (isEditMode) {
      fetchRepairRequestData(id);
    }
  }, [isEditMode, id]);

  const loadRepairTypeOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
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

  const loadEquipmentOptions = async (
    inputValue: string,
    repairTypeId: string
  ): Promise<Equipment[]> => {
    if (!repairTypeId) return [];
    const data = await callApi<Equipment[]>(
      `${API_BASE_URL}/v1/select/PJEquipmentsByRepair_list/${repairTypeId}`,
      "POST",
      { search: inputValue, length: "-1" }
    );
    return data.map((item) => ({
      ...item,
      value: item.id,
      label: `${item.text}`,
    }));
  };

  const loadRepairItemOptions = async (repairTypeId: string) => {
    if (!repairTypeId) return setRepairOptions([]);
    const data = await callApi<any[]>(
      `${API_BASE_URL}/v1/select/repairListByRepairType/${repairTypeId}`,
      "POST"
    );
    const mapped: Option[] = data.map((d) => ({
      id: String(d.id ?? d.value ?? ""),
      text: d.text,
    }));
    setRepairOptions(mapped);
  };

  // ดึง option ของประเภทซ่อมจาก API เพื่อหา label
  const resolveRepairTypeOption = async (id: string | undefined | null) => {
    if (!id) return null;
    try {
      const data = await callApi<any[]>(
        `${API_BASE_URL}/v1/select/repair_type`,
        "POST",
        { search: "", is_flagtype: 3 }
      );
      const found = (data || []).find((x: any) => (x.id ?? x.value) === id);
      if (found) {
        return {
          value: String(found.id ?? found.value),
          label: String(
            found.text ?? found.label ?? found.name ?? "ไม่ทราบชื่อ"
          ),
          is_flagtype: found.is_flagtype ?? null,
        } as ReactSelectOption;
      }
    } catch { }
    // fallback
    return { value: id, label: id } as ReactSelectOption;
  };

  // ดึง option ของอุปกรณ์/อาคารจาก API เพื่อหา label (ถ้าไม่มี ใช้ของเดิมจาก response)
  const resolveEquipmentOption = async (
    repairTypeId: string,
    equipId: string,
    fallbackLabel: string
  ): Promise<Equipment> => {
    try {
      const list = await loadEquipmentOptions("", repairTypeId);
      const found = list.find(
        (x) =>
          x.option?.EquipID === equipId ||
          x.id === equipId ||
          x.value === equipId
      );
      if (found) return found;
    } catch { }
    // fallback สร้าง object พอให้ AsyncSelect แสดงผลได้
    return {
      id: equipId,
      text: fallbackLabel,
      option: {
        Id: 0,
        ref_company: "",
        EquipID: equipId,
        InActive: 0,
        Description: fallbackLabel,
        StatusID: "",
        SerialNum: "",
        Brand: "",
        Model: "",
        equipType_code: "",
        Comments: null,
        xBrand_c: "",
        xFuelType_c: null,
        xFuelType2_c: null,
        xGasTank_c: null,
        xgpS_c: null,
        xHorsepower_c: null,
        xrfiD_c: null,
        xTow_c: null,
        xTrafficCone_c: null,
        xVehicleID_c: "",
        xWheel_c: 0,
        xWorkType_c: null,
        xHead_c: null,
        xTrail_c: 0,
        xCarTail_c: null,
        xTypeAcc_c: null,
        xGasType_c: null,
        xIsCrane_c: 0,
        create_by: null,
        create_date: null,
        update_by: null,
        update_date: null,
        xColor_c: null,
        company_id: "",
        Equipments_id: "",
        empCode: null,
        repair_type_id: repairTypeId,
        xVehicleIDNGV_c: null,
        XEquipTD_c: null,
        equipType_name: "",
        empPhone: "",
        empName: "",
      },
      value: equipId,
      label: fallbackLabel,
    };
  };

  // Set initial values for AsyncSelect when repairRequestData is loaded
  useEffect(() => {
    if (repairRequestData?.repair_type_id && repairRequestData?.serviceReqList?.[0]) {
      (async () => {
        // Resolve repair type option
        const rtype = await resolveRepairTypeOption(repairRequestData.repair_type_id);
        setSelectedOptionRepairType(rtype);

        // Load repair item options
        if (rtype?.value) {
          await loadRepairItemOptions(rtype.value);
        }

        // Resolve equipment option
        const firstItem = repairRequestData.serviceReqList[0];
        const equipLabel = `${firstItem.EquipID} | ${firstItem.EquipDescription}`;
        const equip = await resolveEquipmentOption(
          repairRequestData.repair_type_id,
          firstItem.EquipID,
          equipLabel
        );
        setEquipmentDetail(equip);
      })();
    }
  }, [repairRequestData]);

  // Update repairItems when repairOptions are loaded
  useEffect(() => {
    if (repairRequestData?.serviceReqList?.[0]?.repair_list_id && repairOptions.length > 0) {
      const repairListId = repairRequestData.serviceReqList[0].repair_list_id;
      const repairIds = repairListId.split(/[,/]/).map(id => id.trim()).filter(id => id.length > 0);

      const selectedRepairItems: Option[] = [];
      repairIds.forEach(id => {
        const found = repairOptions.find(opt =>
          opt.id === id ||
          opt.id.replace(/[ID]$/i, '') === id.replace(/[ID]$/i, '')
        );
        if (found) {
          selectedRepairItems.push(found);
        }
      });
      setRepairItems(selectedRepairItems);
    }
  }, [repairOptions, repairRequestData]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (checked === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'ระบุสถานะ',
        text: 'กรุณาระบุสถานะ อนุมัติ หรือ ไม่อนุมัติ',
      });
      return;
    }

    // Check if reason is required for rejection only
    if (checked === 2 && !reason.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'ระบุเหตุผล',
        text: 'กรุณาระบุเหตุผลสำหรับการไม่อนุมัติ',
      });
      return;
    }

    const requestData = {
      serviceReq_id: repairRequestData?.serviceReq_id || '',
      status: checked === 1 ? 3 : 2, // อนุมัติ=3, ไม่อนุมัติ=2
      ticket_no: repairRequestData?.ticket_no || "-",
      approve_remark: reason.trim()
    };

    const method = 'POST';
    const url = `/v1/brc/management-approve`;

    try {
      const response = await callApi<any>(url, method, requestData);
      if (response) {
        Swal.fire({
          title: 'สำเร็จ!',
          text: `บันทึกสถานะอนุมัติใบแจ้งซ่อมเรียบร้อยแล้ว`,
          icon: 'success',
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        }).then(() => router.push('/repair-request-approve'));
      }
    } catch (error: any) {
      console.error('Error submitting approval:', error);
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  };

  // Handle cancel
  const handleCancel = () => {
    router.push("/repair-request-approve");
  };

  const handleAddProblem = () => {
    if (equipmentDetails) {
      setProblemDetails([
        ...problemDetails,
        {
          ...newProblem,
          id: problemDetails.length + 1,
          equipment: equipmentDetails,
        },
      ]);
      setNewProblem({
        id: 0,
        equipment: null,
        description: "",
        additionalDetails: "",
      });
    }
  };

  const handleDeleteProblem = (id: number | string) => {
    setProblemDetails(problemDetails.filter((item) => item.id !== id));
  };

  //   const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
  //     if (event.target.files) {
  //       setAttachedFiles([...attachedFiles, ...Array.from(event.target.files)]);
  //     }
  //   };

  //   const removeFile = (index: number | string) => {
  //     setAttachedFiles(attachedFiles.filter((_, i) => i !== index));
  //   };
  // สร้าง mock data สำหรับแสดงผลใน stepper



  const getServiceRequestSteps = (): StepData[] => {
    const stepDone = repairRequestData?.step_done || 0;
    const isNoBoq = Number((repairRequestData as any)?.is_boq) === 1;

    const baseSteps: StepData[] = [
      {
        stepNumber: 1,
        title: "แจ้งซ่อม",
        name: repairRequestData?.create_by_name || undefined,
        position: repairRequestData?.part_name ? `(${repairRequestData.part_name})` : undefined,
        dateTime: formatThaiDateWithAbbreviation(repairRequestData?.create_date),
        isActive: stepDone >= 1,
      },
      {
        stepNumber: 2,
        title: "ผู้จัดการฝ่าย",
        name: repairRequestData?.approve_by_name_step2 || undefined,
        position: repairRequestData?.part_name_step2 ? `(${repairRequestData.part_name_step2})` : undefined,
        dateTime: formatThaiDateWithAbbreviation(repairRequestData?.approve_date_step2),
        isActive: stepDone >= 2,
        // isActive: repairRequestData?.part_name ? true : stepDone >= 2,
      },
      {
        stepNumber: 3,
        title: isNoBoq ? "มอบหมายงานช่าง" : "มอบหมายงานวิศวกร",
        name: repairRequestData?.approve_by_name_step3 || undefined,
        position: repairRequestData?.part_name_step3 ? `(${repairRequestData.part_name_step3})` : undefined,
        dateTime: formatThaiDateWithAbbreviation(repairRequestData?.approve_date_step3),
        isActive: stepDone >= 3 || isNoBoq,
      },
    ];

    if (isNoBoq) {
      return baseSteps;
    }

    return [
      ...baseSteps,
      {
        stepNumber: 4,
        title: "วิศวกรบันทึก BOQ",
        name: repairRequestData?.engineer_name || undefined,
        position: repairRequestData?.part_name_engineer ? `(${repairRequestData.part_name_engineer})` : undefined,
        dateTime: formatThaiDateWithAbbreviation(repairRequestData?.get_job_date),
        isActive: stepDone >= 4,
      },
      {
        stepNumber: 5,
        title: "ผู้จัดการฝ่ายอนุมัติ BOQ",
        name: repairRequestData?.approve_by_name_step5 || undefined,
        position: repairRequestData?.part_name_step5 ? `(${repairRequestData.part_name_step5})` : undefined,
        dateTime: formatThaiDateWithAbbreviation(repairRequestData?.approve_date_step5),
        isActive: stepDone >= 5,
      },
      {
        stepNumber: 6,
        title: "MD อนุมัติ BOQ",
        name: repairRequestData?.approve_by_name_step6 || undefined,
        position: repairRequestData?.part_name_step6 ? `(${repairRequestData.part_name_step6})` : undefined,
        dateTime: formatThaiDateWithAbbreviation(repairRequestData?.approve_date_step6),
        remark: getServiceStatusByRunningNo(repairRequestData?.serviceStatus_id as number)?.serviceStatus_name === "อนุมัติ"
          ? undefined
          : (repairRequestData?.approve_date_step6 && repairRequestData?.reCheck_remark)
            ? repairRequestData.reCheck_remark
            : undefined,
        isActive: stepDone >= 6,
      },
    ];
  };

  const serviceRequestSteps = getServiceRequestSteps();

  // Prepare image files list from attachments (for lightbox preview)
  const imageFiles =
    (repairRequestData?.serviceReqList?.[0]?.fileData ?? []).filter(
      (file: any) => {
        const name =
          "file_name" in file
            ? file.file_name
            : file.name ||
            (file.linkFile
              ? String(file.linkFile).split("/").pop()
              : "");
        const extension = name
          .split(".")
          .pop()
          ?.toLowerCase();
        return (
          ["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(
            extension || ""
          ) && !!file.linkFile
        );
      }
    );

  const openImageLightbox = (index: number) => {
    if (index >= 0 && index < imageFiles.length) {
      setCurrentImageIndex(index);
      setIsImageLightboxOpen(true);
    }
  };

  const closeImageLightbox = () => {
    setIsImageLightboxOpen(false);
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) =>
      imageFiles.length > 0 ? (prev + 1) % imageFiles.length : 0
    );
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) =>
      imageFiles.length > 0
        ? (prev - 1 + imageFiles.length) % imageFiles.length
        : 0
    );
  };

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!isImageLightboxOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeImageLightbox();
      } else if (e.key === "ArrowLeft") {
        prevImage();
      } else if (e.key === "ArrowRight") {
        nextImage();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isImageLightboxOpen, imageFiles.length]);

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่าย)"
        pageName={[
          "งานซ่อมอาคารและก่อสร้าง",
          "อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่าย)",
          "รายละเอียดอนุมัติใบแจ้งซ่อม",
        ]}
        paths={["", "/repair-request-approve", ""]}
      />

      <div className="mb-3 space-y-4 bg-white dark:bg-white/[0.03] rounded-lg shadow-md p-4">
        <DynamicStepper steps={serviceRequestSteps} />
      </div>

      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* ข้อมูลผู้แจ้งซ่อม */}
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-orange-100">ข้อมูลผู้แจ้งซ่อม</h2>
              {/* Hidden inputs to store data */}
              <input type="hidden" name="employeeName" value={employeeInfo?.create_by_name} />
              <input type="hidden" name="employeeId" value={employeeInfo?.empCode} />
              <input type="hidden" name="employeePosition" value={employeeInfo?.positions ?? ''} />
              <input type="hidden" name="employeeCompany" value={employeeInfo?.company_name} />
              <input type="hidden" name="employeeDivision" value={employeeInfo?.part_name} />
              <input type="hidden" name="employeeSection" value={employeeInfo?.department_name} />
              <input type="hidden" name="employeeDepartmentGroup" value={employeeInfo?.departmentGroup} />

              {/* Clean text display of user information */}
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                <div className="mb-1 py-1">
                  <span className="text-sm font-medium text-gray-700">ชื่อผู้แจ้งซ่อม:</span>
                  <span className="ml-2 text-sm text-gray-900">{employeeInfo?.create_by_name || '-'}</span>
                </div>
                <div className="py-1 flex">
                  <div className="mr-6">
                    <span className="text-sm font-medium text-gray-700">รหัสพนักงาน:</span>
                    <span className="ml-2 text-sm text-gray-900">{employeeInfo?.empCode || '-'}</span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">ตำแหน่ง:</span>
                    <span className="ml-2 text-sm text-gray-900">{employeeInfo?.positions || '-'}</span>
                  </div>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">บริษัท:</span>
                  <span className="ml-2 text-sm text-gray-900">{employeeInfo?.company_name || '-'}</span>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">ฝ่าย:</span>
                  <span className="ml-2 text-sm text-gray-900">{employeeInfo?.part_name || '-'}</span>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">แผนก:</span>
                  <span className="ml-2 text-sm text-gray-900">{employeeInfo?.department_name || '-'}</span>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">หน่วยงาน:</span>
                  <span className="ml-2 text-sm text-gray-900">{employeeInfo?.departmentGroup || '-'}</span>
                </div>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                <div> รายละเอียดการแจ้งซ่อม : <span className="text-base text-semibold text-sky-700">เลขที่ {repairRequestData?.ticket_no || '-'}</span></div>
                <span className="border-2 bg-red-50 border-red-500 px-2 py-2 rounded-sm"> สถานะ : {getServiceStatusByRunningNo(repairRequestData?.serviceStatus_id as number)?.serviceStatus_name || '-'}</span>
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="mb-2">
                  <div className="mb-2">
                    <label className="mb-1 block text-sm font-medium">
                      วันที่แจ้งซ่อม:
                    </label>
                    <input
                      type="text"
                      // value={repairRequestData?.create_date || formattedCurrentDate}
                      value={repairRequestData?.create_date ?? ''}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    ระบุประเภท: <span className="text-red-500"> *</span>
                  </label>
                  <AsyncSelect<ReactSelectOption, false>
                    instanceId="repair-type-select"
                    cacheOptions
                    defaultOptions
                    loadOptions={loadRepairTypeOptions}
                    value={selectedOptionRepairType}
                    placeholder="กรุณาพิมพ์คำค้น"
                    isDisabled={true}
                    styles={{
                      control: (provided) => ({
                        ...provided,
                        backgroundColor: '#f3f4f6',
                        cursor: 'not-allowed',
                      }),
                    }}
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    อาคาร & ก่อสร้าง: <span className="text-red-500"> *</span>
                  </label>
                  <AsyncSelect<Equipment, false>
                    instanceId="repair-item-select"
                    key={selectedOptionRepairType?.value || "no-type"}
                    cacheOptions
                    defaultOptions={!!selectedOptionRepairType}
                    loadOptions={(inputValue) =>
                      loadEquipmentOptions(
                        inputValue,
                        selectedOptionRepairType?.value || ""
                      )
                    }
                    value={equipmentDetail}
                    placeholder="กรุณาพิมพ์คำค้น"
                    isDisabled={true}
                    styles={{
                      control: (provided) => ({
                        ...provided,
                        backgroundColor: '#f3f4f6',
                        cursor: 'not-allowed',
                      }),
                    }}
                  />
                </div>
              </div>

              <div className="mt-4">
                <h2 className="mb-1 text-sm font-medium">
                  รายละเอียดของปัญหาที่แจ้งซ่อม{" "}
                  <span className="text-red-500">*</span>
                </h2>
                <div className="space-y-2">
                  {repairOptions.length > 0 ? (
                    repairOptions.map((item) => {
                      const isChecked = repairItems.some((i) => i.id === item.id ||
                        i.id.replace(/[ID]$/i, '') === item.id.replace(/[ID]$/i, ''));
                      return (
                        <div key={item.id} className="flex items-start gap-4">
                          <div className="flex items-center min-w-[400px]">
                            <input
                              id={`opt-${item.id}`}
                              type="checkbox"
                              disabled={true}
                              checked={isChecked}
                              className="h-4 w-4 rounded border-gray-300"
                            />
                            <label htmlFor={`opt-${item.id}`} className="ml-2 text-sm text-gray-700">
                              {item.text}
                            </label>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-sm text-gray-500">ไม่มีรายการ</div>
                  )}
                </div>
                <textarea
                  placeholder="รายละเอียดที่ต้องการแจ้งซ่อม"
                  value={repairRequestData?.serviceReqList?.[0]?.problem_detail || newProblem.additionalDetails}
                  rows={8}
                  disabled
                  onChange={(e) =>
                    setNewProblem({
                      ...newProblem,
                      additionalDetails: e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-base font-semibold text-blue-800 dark:bg-gray-700/50 dark:border-gray-600 dark:text-cyan-300"
                ></textarea>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold mt-4">เอกสารแนบ</h2>
              {(repairRequestData?.serviceReqList?.[0]?.fileData ?? []).length > 0 && (
                <div className="mt-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-3">
                    {(repairRequestData?.serviceReqList?.[0]?.fileData ?? []).map((file: any, index: number) => {
                      const fileName =
                        "file_name" in file
                          ? file.file_name
                          : file.name ||
                          (file.linkFile
                            ? String(file.linkFile).split("/").pop()
                            : "");
                      const fileUrl: string | undefined =
                        (file.linkFile as string | undefined) || undefined;

                      const extension = fileName
                        .split(".")
                        .pop()
                        ?.toLowerCase();
                      const isImage =
                        ["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(
                          extension || ""
                        ) && !!fileUrl;

                      // Determine file type and icon (for non-image files)
                      const getFileIcon = () => {
                        if (extension === "pdf") {
                          return (
                            <svg
                              className="h-8 w-8 text-red-500"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                fillRule="evenodd"
                                d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
                                clipRule="evenodd"
                              />
                            </svg>
                          );
                        } else if (
                          ["doc", "docx", "txt", "rtf"].includes(
                            extension || ""
                          )
                        ) {
                          return (
                            <svg
                              className="h-8 w-8 text-blue-700"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                fillRule="evenodd"
                                d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
                                clipRule="evenodd"
                              />
                            </svg>
                          );
                        } else if (
                          ["xls", "xlsx", "csv"].includes(extension || "")
                        ) {
                          return (
                            <svg
                              className="h-8 w-8 text-green-600"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                fillRule="evenodd"
                                d="M5 4a3 3 0 00-3 3v6a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3H5zm0 2h10a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z"
                                clipRule="evenodd"
                              />
                            </svg>
                          );
                        } else {
                          return (
                            <svg
                              className="h-8 w-8 text-gray-500"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                fillRule="evenodd"
                                d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
                                clipRule="evenodd"
                              />
                            </svg>
                          );
                        }
                      };

                      // If image file with URL -> show thumbnail + lightbox (no new tab)
                      if (isImage && fileUrl) {
                        const imageIndex = imageFiles.findIndex(
                          (img: any) => img.file_id === file.file_id
                        );

                        return (
                          <Tooltip key={index} content={fileName}>
                            <button
                              type="button"
                              onClick={() => openImageLightbox(imageIndex)}
                              className="block w-full"
                            >
                              <div className="bg-white border rounded-lg p-1 shadow-sm flex items-center justify-center h-24 cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition duration-150">
                                <img
                                  src={fileUrl}
                                  alt={fileName}
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                            </button>
                          </Tooltip>
                        );
                      }

                      // Non-image files -> use icon + name
                      return (
                        <Tooltip key={index} content={fileName}>
                          <div className="bg-white border rounded-lg p-4 shadow-sm flex flex-col items-center justify-center h-24 cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition duration-150">
                            {getFileIcon()}
                            <span className="mt-2 text-xs text-gray-500 truncate w-full text-center">
                              {fileName.length > 15
                                ? `${fileName.substring(0, 12)}...`
                                : fileName}
                            </span>
                          </div>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {!isViewMode && (
              <div className="rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold">สถานะ</h2>
                <div className="mb-2 flex items-center space-x-4">
                  <Radio
                    label="รออนุมัติ"
                    value="0"
                    id="0"
                    name="0"
                    checked={checked === 0}
                    onChange={() => setChecked(0)}
                  />
                  <Radio
                    label="อนุมัติ"
                    value="1"
                    id="1"
                    name="1"
                    checked={checked === 1}
                    onChange={() => setChecked(1)}
                  />
                  <Radio
                    label="ไม่อนุมัติ"
                    value="2"
                    id="2"
                    name="2"
                    checked={checked === 2}
                    onChange={() => setChecked(2)}
                  />
                </div>
                <TextArea
                  className="mt-2 w-full px-3 py-2"
                  placeholder="ระบุเหตุผล"
                  rows={4}
                  value={reason}
                  onChange={(value) => setReason(value)}
                  disabled={checked === 0}
                />
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-4 border-t pt-6">
            <button
              type="submit"
              disabled={checked === 0 || (checked === 2 && !reason.trim())}
              className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition focus:ring-4 focus:ring-blue-300 focus:outline-none ${checked === 0 || (checked === 2 && !reason.trim())
                ? 'bg-gray-400 cursor-not-allowed'
                : 'primary-root hover:bg-blue-700'
                }`}
            >
              {isEditMode ? "บันทึก" : "บันทึก"}
            </button>

            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
            >
              ยกเลิก
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mt-6">
            <div className="rounded-md border p-4">
              <div className="mt-4">
                <h3 className="text-md mb-2 font-semibold">
                  ติดตามสถานะแจ้งซ่อม
                </h3>
                {(repairRequestData?.serviceReqLog && repairRequestData.serviceReqLog.length > 0) || (ticketDetails?.reqLog && ticketDetails.reqLog.length > 0) ? (
                  <ul
                    aria-label="Activity feed"
                    className="relative flex flex-col gap-12 py-12 pl-8 before:absolute before:top-0 before:left-8 before:h-full before:-translate-x-1/2 before:border before:border-dashed before:border-slate-200 after:absolute after:top-6 after:left-8 after:bottom-6 after:-translate-x-1/2 after:border after:border-slate-200 "
                  >
                    {(repairRequestData?.serviceReqLog && repairRequestData.serviceReqLog.length > 0
                      ? repairRequestData.serviceReqLog
                      : ticketDetails?.reqLog || []
                    ).map((log) => (
                      <li
                        key={log.serviceReqLog_id}
                        className="relative pl-8"
                      >
                        <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-blue-500 ring-2 ring-white">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth="1.5"
                            stroke="currentColor"
                            className="w-5 h-5"
                            role="presentation"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                            />
                          </svg>
                        </span>
                        <div className="flex flex-col flex-1 gap-0">
                          <h4 className="text-base font-medium text-blue-500">
                            {log.log_title}
                            <span className="text-base text-green-500 ms-2">
                              {new Date(log.log_date).toLocaleDateString(
                                "th-TH",
                                {
                                  year: "numeric",
                                  month: "2-digit",
                                  day: "2-digit",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </span>
                          </h4>
                          <p className="text-sm text-slate-500">
                            โดย: {log.log_by_name}
                          </p>
                          <p className="text-sm mt-1 text-slate-600 break-words whitespace-pre-line">
                            {log.log_description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="py-12 text-center text-gray-500">
                    ไม่พบข้อมูลการดำเนินการ
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-md border p-4">
              <div className="mt-4">
                <h3 className="text-md mb-2 font-semibold">
                  การประเมินความพึงพอใจ
                </h3>
                <Star rating={employeeInfo?.assessment_star ?? 0} />
                <p>
                  ความเห็นของผู้รับบริการ : {employeeInfo?.assessment_remark ?? '-'}
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Modal สำหรับเพิ่มโครงการใหม่ - แยกออกมาไว้นอก form เพื่อป้องกันปัญหา nested form */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleAddNewProject}
      />
      {/* Image Lightbox for attachment previews */}
      {isImageLightboxOpen &&
        imageFiles.length > 0 &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black bg-opacity-90">
            {/* Close button */}
            <button
              onClick={closeImageLightbox}
              className="absolute top-4 right-4 text-white text-4xl hover:text-gray-300 z-10"
              aria-label="Close"
            >
              ×
            </button>

            {/* Previous button */}
            <button
              onClick={prevImage}
              className="absolute left-4 text-white text-6xl hover:text-gray-300 z-10"
              aria-label="Previous"
            >
              ‹
            </button>

            {/* Image */}
            <div className="relative max-w-7xl max-h-screen p-4">
              <img
                src={imageFiles[currentImageIndex]?.linkFile as string}
                alt={`ไฟล์แนบ ${currentImageIndex + 1}`}
                className="max-w-full max-h-[90vh] object-contain"
              />
              <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-white text-lg bg-black bg-opacity-50 px-4 py-2 rounded">
                {currentImageIndex + 1} / {imageFiles.length}
              </div>
            </div>

            {/* Next button */}
            <button
              onClick={nextImage}
              className="absolute right-4 text-white text-6xl hover:text-gray-300 z-10"
              aria-label="Next"
            >
              ›
            </button>

            {/* Keyboard navigation hint */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white text-sm opacity-50">
              กดลูกศร ← → เพื่อเปลี่ยนภาพ | กด ESC เพื่อปิด
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
