"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import { formatDateThai } from "@/utils/dateUtils";
import { formatThaiDateWithAbbreviation } from "@/utils/dateTimeFormatUtils";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import DynamicStepper, {
  StepData,
} from "@/components/ui/stepper/DynamicStepper";
import ProjectModal from "@/components/ui/modal/ProjectModal";
import Star from "@/components/ui/badges/StarDisplay";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import TextArea from "@/components/form/input/TextArea";
import { showApiErrorAlert } from "@/utils/errorHandler";

/** ========= เพิ่มสำหรับดึงข้อมูลแบบหน้า view ด้านล่าง ========= */
import callApi, { API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/auth/AuthContext";

type ExistingFile = { id?: number; name: string; url: string };

export interface User {
  running_no: number;
  user_id: string;
  prefix_id: string;
  prefix_name: string;
  firstName_th: string;
  lastName_th: string;
  firstName_en: string;
  lastName_en: string;
  fullName_th: string;
  fullName_en: string;
  company_id: string;
  company_code: string;
  company_name: string;
  is_mainCompany: number;
  part_id: string | null;
  part_name: string | null;
  department_id: string | null;
  department_name: string | null;
  subdepartment_id: string | null;
  subdepartment_name: string | null;
  positions: string | null;
  phone: string | null;
  email: string;
  password: string;
  username: string | null;
  group_id: string;
  group_name: string;
  hascode: string | null;
  status: number;
  last_visit_date: string;
  create_date: string | null;
  create_by: string | null;
  createByfullName: string | null;
  update_date: string | null;
  update_by: string | null;
  electronic_signature: string | null;
  action_name: string | null;
  empCode: string;
}

export interface Option {
  id: string;
  text: string;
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

export interface RepairList {
  running_no?: number;
  repair_list_id: string;
  repair_type_id?: string;
  repair_list_name: string;
  image_name?: string;
  hour?: number;
  minute?: number;
  status?: number;
  create_date?: any;
  create_by?: any;
  update_date?: string;
  update_by?: number;
  is_delete?: number;
  delete_date?: any;
  delete_by?: any;
}

export interface ServiceReqListData {
  running_no: number;
  serviceReqList_id: string;
  EquipID: string;
  EquipDescription: string;
  xVehicleID_c: string;
  EquipEmpCode: string;
  empName: string;
  repair_list_id: string;
  problem_detail: string;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
  repair_type_id: string;
  serviceReq_id: string;
  is_assign: number;
  FileData: ({ file_name: string; linkFile?: string } | File)[];
  repair_list: RepairList[];
  latest_mileage: number | null;
  actual_mileage: number | null;
  working_hours: number | null;
}

export interface ServiceReqLog {
  serviceReqLog_id: number | string;
  log_title: string;
  log_date: string;
  log_by_name: string;
  log_description: string;
}

export interface ServiceReqLog {
  running_no: number;
  serviceReqList_id: string;
  EquipID: string;
  EquipDescription: string;
  xVehicleID_c: string;
  EquipEmpCode: string;
  repair_list_id: string;
  problem_detail: string;
  repair_type_id: string;
  serviceReq_id: string;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
  FileData: LogFile[];
  repair_list: LogRepairList[];
  empName: string;
  empPhone: string;
}

export interface LogFile {
  file_id: number;
  serviceReqList_id: string;
  file_name: string;
  create_date: string;
  create_by: any;
  update_date: string;
  update_by: any;
  file_type: string;
  file_size: number;
  linkFile: string;
}

export interface LogRepairList {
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
  update_by: any;
  is_delete: number;
  delete_date: any;
  delete_by: any;
}

type StatusOption = { id: number; text: string };

/** ============== Component ============== */
export default function BuildingNConstructionFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = (params?.id ?? "") as string;
  const isEditMode = id !== "new";
  const isViewMode = id === "view";

  /** -------- states เดิมของ UI (คงไว้) -------- */
  const [checked, setChecked] = useState({
    structure: true,
    electrical: false,
    plumbing: false,
  });

  const handleCheck = (key: string) => {
    setChecked((prev) => ({ ...prev, [key]: !prev[key as keyof typeof prev] }));
  };

  const [employeeInfo, setEmployeeInfo] = useState({
    name: "John Doe",
    employeeId: "12345",
    positions: "Manager",
    department: "IT Development",
    section: "",
    division: "กิจการ",
    company: "บริษัท ผาทองทุ่งสง จำกัด",
    departmentGroup: "",
  });

  const [repairItems, setRepairItems] = useState<Option[]>([]);
  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>("");
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>("");
  const [statusOptions, setStatusOptions] = useState<StatusOption[]>([]);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [serviceReqLogs, setServiceReqLogs] = useState<ServiceReqLog[]>([]);
  const [projectOptions, setProjectOptions] = useState([
    { value: "project1", label: "project1, โครงการปรับปรุงอาคารสำนักงานใหญ่" },
    {
      value: "project2",
      label: "project2, โครงการก่อสร้างห้องประชุมสาขาเชียงใหม่",
    },
    { value: "project3", label: "project3, โครงการซ่อมแซมอาคารคลังสินค้า" },
    { value: "project4", label: "project4, โครงการติดตั้งระบบความปลอดภัย" },
    { value: "project5", label: "project5, โครงการปรับปรุงภูมิทัศน์" },
  ] as Array<{ value: string; label: string }>);

  const handleAddNewProject = (projectData: { name: string; code: string }) => {
    const newProjectValue = `project-${Date.now()}`;
    const newOption = {
      value: newProjectValue,
      label: `${projectData.name} (${projectData.code})`,
    };
    setProjectOptions((prev) => [...prev, newOption]);
    setSelectedProject(newProjectValue);
    Swal.fire({
      title: "เพิ่มโครงการสำเร็จ",
      text: `เพิ่มโครงการ ${projectData.name} เรียบร้อยแล้ว`,
      icon: "success",
    });
  };

  // mock เริ่มต้น (จะถูกแทนด้วย API)
  const [attachedFiles, setAttachedFiles] = useState<ExistingFile[]>([]);
  const [serviceRequestSteps, setServiceRequestSteps] = useState<StepData[]>([
    {
      stepNumber: 1,
      title: "แจ้งซ่อม",
      name: employeeInfo?.name,
      position: employeeInfo?.positions ?? "-",
      dateTime: formattedCurrentDate,
      isActive: true,
    },
    { stepNumber: 2, title: "ผู้จัดการฝ่าย", isActive: false },
    { stepNumber: 3, title: "มอบหมายงานวิศวกร", isActive: false },
    { stepNumber: 4, title: "วิศวกรบันทึก BOQ", isActive: false },
    { stepNumber: 5, title: "ผู้จัดการฝ่ายอนุมัติ BOQ", isActive: false },
    { stepNumber: 6, title: "MD อนุมัติ BOQ", isActive: false },
  ]);
  // stepper mock (จะ mark active ตาม approve step ให้บางส่วน)


  // แสดงเลขที่เอกสาร/สถานะบนหัวข้อ (คง UI เดิมไว้ แค่เปลี่ยนค่าข้างใน)
  const [ticketNoText, setTicketNoText] = useState<string>("");
  const [statusText, setStatusText] = useState<string>("");
  const [serviceStatusId, setServiceStatusId] = useState<number | undefined>(
    undefined
  );
  const [description, setDescription] = useState<string>("");
  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Equipment>>(null);
  const [repairOptions, setRepairOptions] = useState<Option[]>([]);
  const [assessment, setAssessment] = useState({
    assessment_star: null, // Or 0, depending on your data type
    assessment_remark: "",
  });
  const [repairRequestData, setRepairRequestData] = useState<any>(null);

  /** ====== เหมือนหน้า view ด้านล่าง: โหลด user ปัจจุบัน ====== */
  const { user } = useAuth();

  useEffect(() => {
    (async () => {
      try {
        // ส่วนใหญ่ select-* ใช้ POST; ถ้าของคุณเป็น GET ก็เปลี่ยนได้
        const data = await callApi<StatusOption[]>(
          `${API_BASE_URL}/v1/select/pjServiceStatus`,
          "POST",
          { search: "", length: "-1" } // ไม่จำเป็นก็ลบทิ้งได้
        );
        setStatusOptions(Array.isArray(data) ? data : []);
      } catch (e) {
        setStatusOptions([]); // fail ก็ปล่อยให้เป็นว่าง
      }
    })();
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const u = await callApi<any>(
          `${API_BASE_URL}/v1/users/view/${user.user_id}`,
          "GET"
        );
        // อัปเดตกล่อง "ข้อมูลผู้แจ้งซ่อม" ด้วยข้อมูลจริงของผู้ใช้งาน
        setEmployeeInfo((prev) => ({
          ...prev,
          name: u.fullName_th ?? prev.name,
          employeeId: u.empCode ?? prev.employeeId,
          positions: u.positions ?? prev.positions,
          company: u.company_name ?? prev.company,
          division: u.part_name ?? prev.division,
          section: u.department_name ?? prev.section,
          departmentGroup: u.subdepartment_name ?? prev.departmentGroup,
        }));
      } catch {
        /* ใช้ค่าเดิมหาก error */
      }
    })();
  }, [user]);

  // สร้างฟังก์ชัน getServiceRequestSteps เหมือนกับ BOQ-MD-approve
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
        isActive: stepDone >= 6,
      },
    ];
  };

  // อัปเดต serviceRequestSteps เมื่อ repairRequestData เปลี่ยน
  useEffect(() => {
    if (repairRequestData) {
      setServiceRequestSteps(getServiceRequestSteps());
    }
  }, [repairRequestData]);

  /** ====== วันที่ default เป็นวันนี้ (ถ้า API มี serviceReq_date จะ override) ====== */
  useEffect(() => {
    const now = new Date();
    setFormattedCurrentDate(formatDateThai(now));
    setFormattedRequestDate(formatDateThai(now));
  }, []);

  // เมื่อมี serviceStatusId หรือรายการสถานะ พร้อม → อัปเดตข้อความสถานะบนหัวข้อ
  useEffect(() => {
    if (serviceStatusId == null) return;

    // หา text จาก options
    const found = statusOptions.find((s) => s.id === serviceStatusId);
    if (found) {
      setStatusText(found.text);
    } else {
      // กรณีสถานะยังโหลดไม่ทัน/ไม่เจอ id
      setStatusText("กำลังโหลดสถานะ…");
    }
  }, [serviceStatusId, statusOptions]);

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
      label: `${item.option.xVehicleID_c} | ${item.text}`,
    }));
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
        repair_type_id: "",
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

  /** ====== ดึงข้อมูลแจ้งซ่อมจริง (แบบเดียวกับหน้า view ด้านล่าง) ====== */
  useEffect(() => {
    const fetchEditData = async () => {
      if (!isEditMode || id === "new") return;

      try {
        const res = await callApi<any>(
          `${API_BASE_URL}/v1/repair-building-construct/view/${id}`,
          "GET"
        );
        // API บางตัวใช้ serviceReqList หรือ serviceReqListData — รองรับทั้งคู่
        const list: ServiceReqListData[] =
          res.serviceReqList ?? res.serviceReqListData ?? [];

        const first = list[0];
        if (!first) return;

        // 4.1 วันที่ (ถ้ามี serviceReq_date ให้แสดงแทน today)
        if (res.create_date) {
          const d = new Date(res.create_date);
          setFormattedCurrentDate(formatDateThai(d));
        }

        // สถานะ (แปลงแบบง่าย ๆ จาก serviceStatus_id)
        if (typeof res?.serviceStatus_id === "number") {
          setServiceStatusId(res.serviceStatus_id);
        }

        // เลขที่ใบงาน
        if (res?.ticket_no) setTicketNoText(res.ticket_no);

        // 4.2 ประเภทซ่อม
        const repairTypeId =
          first.repair_type_id ||
          res.repair_type_id ||
          selectedOptionRepairType?.value ||
          "";
        const rtype = await resolveRepairTypeOption(repairTypeId);
        setSelectedOptionRepairType(rtype);

        // preload รายการอาการซ่อม (options) ตามประเภทซ่อม เพื่อให้ checkbox แสดงเต็ม
        if (rtype?.value) {
          await loadRepairItemOptions(rtype.value);
        }

        // 4.3 อาคาร/อุปกรณ์ (ใช้ EquipID + EquipDescription)
        const equipId = first.EquipID;
        const equipLabel = first.EquipDescription || "";
        const equip = await resolveEquipmentOption(
          rtype?.value || "",
          equipId,
          equipLabel
        );
        setEquipmentDetail(equip);

        if (Array.isArray(res.serviceReqLog) && res.serviceReqLog.length > 0) {
          setServiceReqLogs(res.serviceReqLog);
        }

        // 4.4 รายการอาการที่เลือกไว้ (repair_list)
        const selectedRepairItems: Option[] = (first.repair_list || []).map(
          (r) => ({
            id: String(r.repair_list_id),
            text: r.repair_list_name || r.repair_list_id,
          })
        );
        setRepairItems(selectedRepairItems);

        // 4.5 รายละเอียดเพิ่มเติม
        setDescription(first.problem_detail || "");

        // 4.6 ไฟล์เดิมจาก API → normalize เป็น {name,url}
        const existingFiles: ExistingFile[] = (first.FileData || [])
          .filter((f: any) => !!f?.file_name)
          .map((f: any) => ({
            name: String(f.file_name),
            url: String(f.linkFile ?? ""),
            id: f.file_id,
          }));

        setAssessment({
          assessment_star: res.assessment_star,
          assessment_remark: res.assessment_remark,
        });
        // รวมไฟล์เดิม (ExistingFile) + ไฟล์ใหม่ (File) ที่อาจมีค้างอยู่
        setAttachedFiles((prev) => [...existingFiles, ...prev]);

        // เก็บข้อมูลทั้งหมดไว้ใน repairRequestData เพื่อใช้ใน getServiceRequestSteps
        setRepairRequestData(res);
      } catch (error) {
        console.error("Error loading edit data:", error);
      }
    };

    fetchEditData();
  }, [id, isEditMode]);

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

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="เปิดงานซ่อม / Project"
        pageName={[
          "งานซ่อมอาคารและก่อสร้าง",
          "เปิดงานซ่อม / Project",
          "เพิ่มรายการแจ้งซ่อม",
        ]}
        paths={["", "/repair-building-construct", ""]}
      />

      <div className="mb-3 space-y-4 bg-white dark:bg-white/[0.03] rounded-lg shadow-md p-4">
        <DynamicStepper steps={serviceRequestSteps} />
      </div>

      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
        <form>
          <div className="space-y-6">
            {/* ข้อมูลผู้แจ้งซ่อม */}
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-orange-100">
                ข้อมูลผู้แจ้งซ่อม
              </h2>
              {/* hidden เก็บค่าเหมือนเดิม */}
              <input
                type="hidden"
                name="employeeName"
                value={employeeInfo.name}
              />
              <input
                type="hidden"
                name="employeeId"
                value={employeeInfo.employeeId}
              />
              <input
                type="hidden"
                name="employeePosition"
                value={employeeInfo.positions}
              />
              <input
                type="hidden"
                name="employeeCompany"
                value={employeeInfo.company}
              />
              <input
                type="hidden"
                name="employeeDivision"
                value={employeeInfo.division}
              />
              <input
                type="hidden"
                name="employeeSection"
                value={employeeInfo.section}
              />
              <input
                type="hidden"
                name="employeeDepartmentGroup"
                value={employeeInfo.departmentGroup}
              />

              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                <div className="mb-1 py-1">
                  <span className="text-sm font-medium text-gray-700">
                    ชื่อผู้แจ้งซ่อม:
                  </span>
                  <span className="ml-2 text-sm text-gray-900">
                    {employeeInfo.name}
                  </span>
                </div>
                <div className="py-1 flex">
                  <div className="mr-6">
                    <span className="text-sm font-medium text-gray-700">
                      รหัสพนักงาน:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {employeeInfo.employeeId}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">
                      ตำแหน่ง:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {employeeInfo.positions}
                    </span>
                  </div>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">
                    บริษัท:
                  </span>
                  <span className="ml-2 text-sm text-gray-900">
                    {employeeInfo.company}
                  </span>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">
                    ฝ่าย:
                  </span>
                  <span className="ml-2 text-sm text-gray-900">
                    {employeeInfo.division}
                  </span>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">
                    แผนก:
                  </span>
                  <span className="ml-2 text-sm text-gray-900">
                    {employeeInfo.section || "-"}
                  </span>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">
                    หน่วยงาน:
                  </span>
                  <span className="ml-2 text-sm text-gray-900">
                    {employeeInfo.departmentGroup || "-"}
                  </span>
                </div>
              </div>
            </div>

            {/* รายละเอียดการแจ้งซ่อม */}
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                <div>
                  รายละเอียดการแจ้งซ่อม :{" "}
                  <span className="text-base text-semibold text-sky-700">
                    เลขที่ {ticketNoText}
                  </span>
                </div>
                <span className="border-2 bg-red-50 border-red-500 px-2 py-2 rounded-sm">
                  สถานะ : {statusText}
                </span>
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    วันที่แจ้งซ่อม:
                  </label>
                  <input
                    type="text"
                    value={formattedCurrentDate}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>

                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    ระบุประเภท: <span className="text-red-500">*</span>
                  </label>
                  <AsyncSelect<ReactSelectOption, false>
                    instanceId="repair-type-select"
                    cacheOptions
                    defaultOptions
                    loadOptions={loadRepairTypeOptions}
                    onChange={(option) => {
                      setSelectedOptionRepairType(option);
                      setEquipmentDetail(null);
                      loadRepairItemOptions(option?.value || "");
                    }}
                    value={selectedOptionRepairType}
                    placeholder="กรุณาพิมพ์คำค้น"
                    isDisabled={true}
                  />
                </div>

                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    อาคาร & ก่อสร้าง: <span className="text-red-500">*</span>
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
                    onChange={setEquipmentDetail}
                    value={equipmentDetail}
                    placeholder="กรุณาพิมพ์คำค้น"
                    isDisabled={true}
                  />
                </div>
              </div>
              <div className="mt-4">
                <h2 className="mb-1 text-sm font-medium">
                  รายละเอียดของปัญหาที่แจ้งซ่อม{" "}
                  <span className="text-red-500">*</span>
                </h2>
                <div className="flex flex-col gap-2">
                  {repairOptions.map((item) => {
                    const isChecked = repairItems.some((i) => i.id === item.id);
                    return (
                      <div key={item.id} className="flex items-center gap-2">
                        <input
                          id={`opt-${item.id}`}
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked)
                              setRepairItems((prev) => [...prev, item]);
                            else
                              setRepairItems((prev) =>
                                prev.filter((i) => i.id !== item.id)
                              );
                          }}
                          disabled
                        />
                        <label htmlFor={`opt-${item.id}`} className="ml-1">
                          {item.text}
                        </label>
                      </div>
                    );
                  })}

                  <TextArea
                    placeholder="ระบุรายละเอียดเพิ่มเติม"
                    value={description || ""}
                    onChange={(value) => setDescription(value)}
                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-base font-semibold text-blue-800 dark:bg-gray-700/50 dark:border-gray-600 dark:text-cyan-300"
                    disabled
                  />
                </div>
              </div>
            </div>

            {/* เอกสารแนบ */}
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold mt-4">เอกสารแนบ</h2>
              <div className="mt-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-3">
                  {attachedFiles.map((file, index) => {
                    const extension = file.name.split(".").pop()?.toLowerCase();

                    // --- NEW: Define image extensions and check if file is an image ---
                    const imageExtensions = [
                      "jpg",
                      "jpeg",
                      "png",
                      "gif",
                      "bmp",
                      "webp",
                    ];
                    const isImage = imageExtensions.includes(extension || "");
                    // --- End of new code ---

                    const getFileIcon = () => {
                      if (extension === "pdf") {
                        return (
                          <svg
                            className="h-8 w-8 text-red-500"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
                              clipRule="evenodd"
                            />
                          </svg>
                        );
                      } else if (
                        // This logic is now a bit redundant but fine to keep as a fallback
                        ["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(
                          extension || ""
                        )
                      ) {
                        return (
                          <svg
                            className="h-8 w-8 text-blue-500"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                              clipRule="evenodd"
                            />
                          </svg>
                        );
                      } else if (
                        ["doc", "docx", "txt", "rtf"].includes(extension || "")
                      ) {
                        return (
                          <svg
                            className="h-8 w-8 text-blue-700"
                            fill="currentColor"
                            viewBox="0 0 20 20"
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
                          >
                            <path
                              fillRule="evenodd"
                              d="M5 4a3 3 0 00-3 3v6a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3H5zm0 2h10a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                        );
                      }
                      return (
                        <svg
                          className="h-8 w-8 text-gray-500"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
                            clipRule="evenodd"
                          />
                        </svg>
                      );
                    };

                    return (
                      <Tooltip key={index} content={file.name}>
                        <div
                          className="bg-white border rounded-lg p-4 shadow-sm flex flex-col items-center justify-center h-24 cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition duration-150"
                          onClick={() => {
                            if (file.url)
                              window.open(
                                file.url,
                                "_blank",
                                "noopener,noreferrer"
                              );
                          }}
                        >
                          {/* --- MODIFIED: Conditionally show <img> or icon --- */}
                          {isImage && file.url ? (
                            <img
                              src={file.url}
                              alt={file.name}
                              className="h-10 w-10 object-cover rounded-md"
                            />
                          ) : (
                            getFileIcon()
                          )}
                          {/* --- End of modification --- */}

                          <span className="mt-2 text-xs text-gray-500 truncate w-full text-center">
                            {file.name.length > 15
                              ? `${file.name.substring(0, 12)}...`
                              : file.name}
                          </span>
                        </div>
                      </Tooltip>
                    );
                  })}
                </div>
              </div>
            </div>

            {!isViewMode && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-md border p-4">
                  <div className="mt-4">
                    <h3 className="text-md mb-2 font-semibold">
                      ติดตามสถานะแจ้งซ่อม
                    </h3>
                    {(() => {
                      // Use API logs if available, otherwise fall back to the mock
                      if (serviceReqLogs && serviceReqLogs.length > 0) {
                        return (
                          <ul
                            aria-label="Activity feed"
                            className="relative flex flex-col gap-12 py-12 pl-8 before:absolute before:top-0 before:left-8 before:h-full before:-translate-x-1/2 before:border before:border-dashed before:border-slate-200 after:absolute after:top-6 after:left-8 after:bottom-6 after:-translate-x-1/2 after:border after:border-slate-200 "
                          >
                            {serviceReqLogs.map((log: ServiceReqLog) => (
                              <li
                                key={log.running_no}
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
                                      {new Date(
                                        log?.log_date
                                      ).toLocaleDateString("th-TH", {
                                        year: "numeric",
                                        month: "2-digit",
                                        day: "2-digit",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })}
                                    </span>
                                  </h4>
                                  <p className="text-sm text-slate-500">
                                    โดย: {log?.log_by_name ?? ""}
                                  </p>
                                  <p className="text-sm mt-1 text-slate-600 break-words whitespace-pre-line">
                                    {log.log_description}
                                  </p>
                                </div>
                              </li>
                            ))}
                          </ul>
                        );
                      } else {
                        return (
                          <div className="py-12 text-center text-gray-500">
                            ไม่พบข้อมูลการดำเนินการ
                          </div>
                        );
                      }
                    })()}
                  </div>
                </div>

                <div className="rounded-md border p-4">
                  <div className="mt-4">
                    <h3 className="text-md mb-2 font-semibold">
                      การประเมินความพึงพอใจ
                    </h3>
                    <Star rating={assessment.assessment_star ?? 0} />
                    <p>
                      ความเห็นของผู้รับบริการ : {assessment.assessment_remark}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>

      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleAddNewProject}
      />
    </div>
  );
}
