"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
import ConstructPrintModal from "@/components/pdf/ConstructPrintModal";
import callApi, { API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/auth/AuthContext";

type ExistingFile = { id?: number; name: string; url: string };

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
  EquipLocation?: string | null;
}

export interface ServiceReqLog {
  running_no: number;
  serviceReqLog_id?: number | string;
  log_title: string;
  log_date: string;
  log_by_name: string;
  log_description: string;
}

type StatusOption = { id: number; text: string };

export interface BuildingRepairViewContentProps {
  projectServiceReqId: string;
  backPath?: string;
  breadcrumbBase?: string[];
  pageTitle?: string;
  fallbackAssessmentStar?: number | string | null;
  fallbackAssessmentRemark?: string | null;
}

export default function BuildingRepairViewContent({
  projectServiceReqId,
  backPath = "/repair-building-construct",
  breadcrumbBase = [
    "งานซ่อมอาคารและก่อสร้าง",
    "เปิดงานซ่อม / Project",
    "เพิ่มรายการแจ้งซ่อม",
  ],
  pageTitle = "เปิดงานซ่อม / Project",
  fallbackAssessmentStar = null,
  fallbackAssessmentRemark = "",
}: BuildingRepairViewContentProps) {
  const router = useRouter();
  const id = projectServiceReqId || "";
  const isEditMode = Boolean(id) && id !== "new";
  const isViewMode = id === "view";

  const [employeeInfo, setEmployeeInfo] = useState({
    name: "-",
    employeeId: "-",
    positions: "-",
    department: "-",
    section: "",
    division: "-",
    company: "-",
    departmentGroup: "",
  });

  const [repairItems, setRepairItems] = useState<Option[]>([]);
  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>("");
  const [statusOptions, setStatusOptions] = useState<StatusOption[]>([]);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [serviceReqLogs, setServiceReqLogs] = useState<ServiceReqLog[]>([]);
  const [attachedFiles, setAttachedFiles] = useState<ExistingFile[]>([]);
  const [serviceRequestSteps, setServiceRequestSteps] = useState<StepData[]>([
    {
      stepNumber: 1,
      title: "แจ้งซ่อม",
      name: undefined,
      position: undefined,
      dateTime: "",
      isActive: true,
    },
    { stepNumber: 2, title: "ผู้จัดการฝ่าย", isActive: false },
    { stepNumber: 3, title: "มอบหมายงานวิศวกร", isActive: false },
    { stepNumber: 4, title: "วิศวกรบันทึก BOQ", isActive: false },
    { stepNumber: 5, title: "ผู้จัดการฝ่ายอนุมัติ BOQ", isActive: false },
    { stepNumber: 6, title: "MD อนุมัติ BOQ", isActive: false },
  ]);

  const projectStatusOptions = [
    { value: "1", label: "รออนุมัติโครงการ" },
    { value: "2", label: "อยู่ระหว่างดำเนินงาน" },
    { value: "3", label: "ดำเนินการแล้วเสร็จ" },
    { value: "4", label: "ยกเลิก" },
  ];

  const [ticketNoText, setTicketNoText] = useState<string>("");
  const [statusText, setStatusText] = useState<string>("");
  const [serviceStatusId, setServiceStatusId] = useState<number | undefined>(
    undefined
  );
  const [projectStatusId, setProjectStatusId] = useState<number>(1);
  const [closeRemark, setCloseRemark] = useState<string>("");
  const [isCancelOpenNewProject, setIsCancelOpenNewProject] =
    useState<boolean>(false);
  const [description, setDescription] = useState<string>("");
  const [ownerPartName, setOwnerPartName] = useState<string>("");
  const [equipLocation, setEquipLocation] = useState<string>("");
  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Equipment>>(null);
  const [repairOptions, setRepairOptions] = useState<Option[]>([]);
  const [assessment, setAssessment] = useState<{
    assessment_star: number | string | null;
    assessment_remark: string;
  }>({
    assessment_star: null,
    assessment_remark: "",
  });
  const [repairRequestData, setRepairRequestData] = useState<any>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);

  const { user } = useAuth();

  useEffect(() => {
    (async () => {
      try {
        const data = await callApi<StatusOption[]>(
          `${API_BASE_URL}/v1/select/pjServiceStatus`,
          "POST",
          { search: "", length: "-1" }
        );
        setStatusOptions(Array.isArray(data) ? data : []);
      } catch {
        setStatusOptions([]);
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
        setEmployeeInfo((prev) => ({
          ...prev,
          name: prev.name === "-" ? (u.fullName_th ?? prev.name) : prev.name,
          employeeId:
            prev.employeeId === "-"
              ? (u.empCode ?? prev.employeeId)
              : prev.employeeId,
          positions:
            prev.positions === "-"
              ? (u.positions ?? prev.positions)
              : prev.positions,
          company:
            prev.company === "-"
              ? (u.company_name ?? prev.company)
              : prev.company,
          division:
            prev.division === "-"
              ? (u.part_name ?? prev.division)
              : prev.division,
          section: prev.section || (u.department_name ?? ""),
          departmentGroup:
            prev.departmentGroup || (u.subdepartment_name ?? ""),
        }));
      } catch {
        /* fallback */
      }
    })();
  }, [user]);

  const getServiceRequestSteps = (): StepData[] => {
    const stepDone = repairRequestData?.step_done || 0;
    const isNoBoq = Number((repairRequestData as any)?.is_boq) === 1;

    const baseSteps: StepData[] = [
      {
        stepNumber: 1,
        title: "แจ้งซ่อม",
        name: repairRequestData?.create_by_name || undefined,
        position: repairRequestData?.part_name
          ? `(${repairRequestData.part_name})`
          : undefined,
        dateTime: formatThaiDateWithAbbreviation(
          repairRequestData?.create_date
        ),
        isActive: stepDone >= 1,
      },
      {
        stepNumber: 2,
        title: "ผู้จัดการฝ่าย",
        name: repairRequestData?.approve_by_name_step2 || undefined,
        position: repairRequestData?.part_name_step2
          ? `(${repairRequestData.part_name_step2})`
          : undefined,
        dateTime: formatThaiDateWithAbbreviation(
          repairRequestData?.approve_date_step2
        ),
        isActive: stepDone >= 2,
      },
      {
        stepNumber: 3,
        title: isNoBoq ? "มอบหมายงานช่าง" : "มอบหมายงานวิศวกร",
        name: repairRequestData?.approve_by_name_step3 || undefined,
        position: repairRequestData?.part_name_step3
          ? `(${repairRequestData.part_name_step3})`
          : undefined,
        dateTime: formatThaiDateWithAbbreviation(
          repairRequestData?.approve_date_step3
        ),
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
        position: repairRequestData?.part_name_engineer
          ? `(${repairRequestData.part_name_engineer})`
          : undefined,
        dateTime: formatThaiDateWithAbbreviation(
          repairRequestData?.get_job_date
        ),
        isActive: stepDone >= 4,
      },
      {
        stepNumber: 5,
        title: "ผู้จัดการฝ่ายอนุมัติ BOQ",
        name: repairRequestData?.approve_by_name_step5 || undefined,
        position: repairRequestData?.part_name_step5
          ? `(${repairRequestData.part_name_step5})`
          : undefined,
        dateTime: formatThaiDateWithAbbreviation(
          repairRequestData?.approve_date_step5
        ),
        isActive: stepDone >= 5,
      },
      {
        stepNumber: 6,
        title: "MD อนุมัติ BOQ",
        name: repairRequestData?.approve_by_name_step6 || undefined,
        position: repairRequestData?.part_name_step6
          ? `(${repairRequestData.part_name_step6})`
          : undefined,
        dateTime: formatThaiDateWithAbbreviation(
          repairRequestData?.approve_date_step6
        ),
        isActive: stepDone >= 6,
      },
    ];
  };

  useEffect(() => {
    if (repairRequestData) {
      setServiceRequestSteps(getServiceRequestSteps());
    }
  }, [repairRequestData]);

  useEffect(() => {
    const now = new Date();
    setFormattedCurrentDate(formatDateThai(now));
  }, []);

  useEffect(() => {
    if (serviceStatusId == null) return;
    const found = statusOptions.find((s) => s.id === serviceStatusId);
    if (found) {
      setStatusText(found.text);
    } else if (repairRequestData?.status) {
      setStatusText(repairRequestData.status);
    } else {
      setStatusText("กำลังโหลดสถานะ…");
    }
  }, [serviceStatusId, statusOptions, repairRequestData?.status]);

  const resolveRepairTypeOption = async (
    repairTypeId: string | undefined | null
  ) => {
    if (!repairTypeId) return null;
    try {
      const data = await callApi<any[]>(
        `${API_BASE_URL}/v1/select/repair_type`,
        "POST",
        { search: "", is_flagtype: 3 }
      );
      const found = (data || []).find(
        (x: any) => (x.id ?? x.value) === repairTypeId
      );
      if (found) {
        return {
          value: String(found.id ?? found.value),
          label: String(
            found.text ?? found.label ?? found.name ?? "ไม่ทราบชื่อ"
          ),
          is_flagtype: found.is_flagtype ?? null,
        } as ReactSelectOption;
      }
    } catch {}
    return { value: repairTypeId, label: repairTypeId } as ReactSelectOption;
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
    } catch {}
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

  useEffect(() => {
    const fetchEditData = async () => {
      if (!isEditMode || id === "new") return;

      try {
        const res = await callApi<any>(
          `${API_BASE_URL}/v1/repair-building-construct/view/${id}`,
          "GET"
        );
        const list: ServiceReqListData[] =
          res.serviceReqList ?? res.serviceReqListData ?? [];

        const first = list[0];

        if (res?.create_by_name || res?.action_name || res?.empCode) {
          setEmployeeInfo((prev) => ({
            ...prev,
            name: res.create_by_name || res.action_name || prev.name,
            employeeId: res.empCode || prev.employeeId,
            positions: res.positions || prev.positions,
            company: res.company_name || prev.company,
            division: res.part_name || prev.division,
            section: res.department_name || prev.section,
            departmentGroup: res.subdepartment_name || prev.departmentGroup,
          }));
        }

        if (res.create_date) {
          const d = new Date(res.create_date);
          setFormattedCurrentDate(formatDateThai(d));
        }

        if (typeof res?.serviceStatus_id === "number") {
          setServiceStatusId(res.serviceStatus_id);
        }

        if (res?.projectStatus_id) {
          setProjectStatusId(Number(res.projectStatus_id));
        } else {
          setProjectStatusId(1);
        }
        setCloseRemark(res?.close_remark ?? "");
        setIsCancelOpenNewProject(Number(res?.is_cancelOpenNewProject) === 1);

        if (res?.ticket_no) setTicketNoText(res.ticket_no);
        if (res?.owner_part_name || res?.owner_part_code) {
          setOwnerPartName(res.owner_part_name || res.owner_part_code || "");
        }

        if (Array.isArray(res.serviceReqLog) && res.serviceReqLog.length > 0) {
          setServiceReqLogs(res.serviceReqLog);
        }

        const hasProjectStar =
          res.assessment_star !== null &&
          res.assessment_star !== undefined &&
          String(res.assessment_star).trim() !== "" &&
          Number(res.assessment_star) > 0;
        const hasProjectRemark =
          res.assessment_remark !== null &&
          res.assessment_remark !== undefined &&
          String(res.assessment_remark).trim() !== "";

        setAssessment({
          assessment_star: hasProjectStar
            ? res.assessment_star
            : (fallbackAssessmentStar ?? res.assessment_star ?? null),
          assessment_remark: hasProjectRemark
            ? res.assessment_remark
            : (fallbackAssessmentRemark ?? res.assessment_remark ?? ""),
        });

        setRepairRequestData(res);

        if (!first) return;

        const repairTypeId =
          first.repair_type_id || res.repair_type_id || "";
        const rtype = await resolveRepairTypeOption(repairTypeId);
        setSelectedOptionRepairType(rtype);

        if (rtype?.value) {
          await loadRepairItemOptions(rtype.value);
        }

        const equipId = first.EquipID;
        const equipLabel = first.EquipDescription || "";
        const equip = await resolveEquipmentOption(
          rtype?.value || "",
          equipId,
          equipLabel
        );
        setEquipmentDetail(equip);

        const selectedRepairItems: Option[] = (first.repair_list || []).map(
          (r) => ({
            id: String(r.repair_list_id),
            text: r.repair_list_name || r.repair_list_id,
          })
        );
        setRepairItems(selectedRepairItems);

        setDescription(first.problem_detail || "");
        setEquipLocation(first.EquipLocation || "");

        const existingFiles: ExistingFile[] = (first.FileData || [])
          .filter((f: any) => !!f?.file_name)
          .map((f: any) => ({
            name: String(f.file_name),
            url: String(f.linkFile ?? ""),
            id: f.file_id,
          }));

        setAttachedFiles(existingFiles);
      } catch (error) {
        console.error("Error loading building repair view data:", error);
      }
    };

    fetchEditData();
  }, [id, isEditMode, fallbackAssessmentStar, fallbackAssessmentRemark]);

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

  const handleAddNewProject = (projectData: { name: string; code: string }) => {
    Swal.fire({
      title: "เพิ่มโครงการสำเร็จ",
      text: `เพิ่มโครงการ ${projectData.name} เรียบร้อยแล้ว`,
      icon: "success",
    });
  };

  const pjServiceReqList =
    repairRequestData?.serviceReqList ??
    repairRequestData?.serviceReqListData ??
    [];

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle={pageTitle}
        pageName={breadcrumbBase}
        paths={["", backPath, ""]}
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
              <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  รายละเอียดการแจ้งซ่อม :{" "}
                  <span className="text-base text-semibold text-sky-700">
                    เลขที่ {ticketNoText}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="border-2 bg-red-50 border-red-500 px-2 py-1.5 rounded-sm text-sm">
                    สถานะ : {statusText}
                  </span>
                  {repairRequestData && (
                    <button
                      type="button"
                      onClick={() => setIsPrintModalOpen(true)}
                      title="พิมพ์ใบแจ้งซ่อมงานโครงการ"
                      className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-green-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-green-700"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="h-5 w-5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z"
                        />
                      </svg>
                      <span>พิมพ์</span>
                    </button>
                  )}
                </div>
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

              <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-3">
                {(ownerPartName || equipLocation) && (
                  <>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        หน่วยงานที่รับผิดชอบ:
                      </label>
                      <input
                        type="text"
                        value={ownerPartName || "-"}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        สถานที่:
                      </label>
                      <input
                        type="text"
                        value={equipLocation || "-"}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                  </>
                )}
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    สถานะโครงการ:
                  </label>
                  <input
                    type="text"
                    value={
                      projectStatusOptions.find(
                        (opt) => opt.value === projectStatusId.toString()
                      )?.label || "-"
                    }
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                  {projectStatusId === 4 && (
                    <div className="mt-2">
                      <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={isCancelOpenNewProject}
                          disabled
                          readOnly
                          className="h-4 w-4 rounded border-gray-300"
                        />
                        ยกเลิกเพื่อไปเปิดโครงการใหม่
                      </label>
                    </div>
                  )}
                </div>
              </div>

              {(projectStatusId === 3 || projectStatusId === 4) && (
                <div className="mt-2">
                  <label className="mb-1 block text-sm font-medium">
                    หมายเหตุ :
                  </label>
                  <textarea
                    placeholder="ระบุข้อความหมายเหตุ"
                    rows={4}
                    value={closeRemark}
                    readOnly
                    disabled={true}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 bg-gray-100 cursor-not-allowed"
                  />
                </div>
              )}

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
                    const imageExtensions = [
                      "jpg",
                      "jpeg",
                      "png",
                      "gif",
                      "bmp",
                      "webp",
                    ];
                    const isImage = imageExtensions.includes(extension || "");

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
                          {isImage && file.url ? (
                            <img
                              src={file.url}
                              alt={file.name}
                              className="h-10 w-10 object-cover rounded-md"
                            />
                          ) : (
                            getFileIcon()
                          )}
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

            <div className="flex justify-end border-t pt-4">
              <button
                type="button"
                onClick={() => router.push(backPath)}
                className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
              >
                ย้อนกลับ
              </button>
            </div>
          </div>
        </form>
      </div>

      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleAddNewProject}
      />

      {isPrintModalOpen && repairRequestData && (
        <ConstructPrintModal
          key={
            repairRequestData?.ticket_no_assign ||
            repairRequestData?.ticket_no ||
            id ||
            "no-project-ticket"
          }
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          data={{
            section1: {
              source: "repair_construction",
              type: repairRequestData?.ticket_no_assign ? 2 : 1,
              id: repairRequestData?.serviceReq_id || id,
              create_date: repairRequestData?.create_date
                ? String(repairRequestData.create_date).split(" ")[0]
                : "-",
              create_time: repairRequestData?.create_date
                ? String(repairRequestData.create_date).split(" ")[1] || "-"
                : "-",
              username:
                repairRequestData?.action_name ||
                repairRequestData?.create_by_name ||
                employeeInfo.name ||
                "-",
              user_code:
                repairRequestData?.empCode || employeeInfo.employeeId || "-",
              position:
                repairRequestData?.positions || employeeInfo.positions || "-",
              part_name:
                repairRequestData?.part_name || employeeInfo.division || "-",
              department:
                repairRequestData?.department_name ||
                employeeInfo.section ||
                "-",
              phone: repairRequestData?.user_phone || "-",
              problem_detail: pjServiceReqList?.[0]?.problem_detail || "-",
              ticket_no: repairRequestData?.ticket_no_assign
                ? repairRequestData.ticket_no_assign
                : repairRequestData?.ticket_no || ticketNoText || "-",
              ticket_no_assign: repairRequestData?.ticket_no_assign || "-",
              ticket_no_assign_origin:
                repairRequestData?.ticket_no_assign || null,
              ticket_no_assign_alt:
                repairRequestData?.ticket_no_assign || undefined,
              assigned_date: repairRequestData?.assigned_date || "-",
              estimate_date: repairRequestData?.estimate_date || "-",
              status: repairRequestData?.status || statusText || "-",
              serviceReq_assignList: Array.isArray(
                repairRequestData?.serviceReq_assignList
              )
                ? repairRequestData.serviceReq_assignList
                : [],
              serviceReqList: Array.isArray(pjServiceReqList)
                ? pjServiceReqList
                : [],
              diagnosis: repairRequestData?.diagnosis ?? "-",
              carry_out_repairs: repairRequestData?.carry_out_repairs ?? "-",
              serviceReq_date: repairRequestData?.serviceReq_date || "-",
              staff_list: Array.isArray(repairRequestData?.staff_list)
                ? repairRequestData.staff_list.map(
                    (staff: any) => `${staff.firstName_th} ${staff.lastName_th}`
                  )
                : [],
              logoUrl: user?.logo,
            },
            section2: [],
          }}
        />
      )}
    </div>
  );
}
