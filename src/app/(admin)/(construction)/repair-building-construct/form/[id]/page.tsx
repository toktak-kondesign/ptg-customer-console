"use client";
import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import { formatDateThai } from "@/utils/dateUtils";
import callApi, { API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/auth/AuthContext";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import TextArea from "@/components/form/input/TextArea";
import { showApiErrorAlert } from "@/utils/errorHandler";
import DynamicStepper, {
  StepData,
} from "@/components/ui/stepper/DynamicStepper";
import AttachedFileGrid from "@/components/files/AttachedFileGrid";
import { options } from "@fullcalendar/core/preact.js";
import { Option } from "antd/es/mentions";

/** =====================
 * Types
 * ===================== */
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

type ExistingFile = { id?: number; name: string; url: string };

/** =====================
 * Component
 * ===================== */
export default function BuildingNConstructionFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const isEditMode = id !== "new";
  const { user } = useAuth();

  const [userData, setUserData] = useState<User>();
  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [fileError, setFileError] = useState<string>("");

  const [repairItems, setRepairItems] = useState<Option[]>([]);
  const [repairOptions, setRepairOptions] = useState<Option[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachedFiles, setAttachedFiles] = useState<(File | ExistingFile)[]>(
    []
  );

  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Equipment>>(null);
  const [selectedOptionParts, setSelectedOptionParts] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [EquipLocation, setEquipLocation] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [deletedFileIds, setDeletedFileIds] = React.useState<number[]>([]);

  /** Load current user */
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const responseEditData = await callApi<User>(
          `${API_BASE_URL}/v1/users/view/${user.user_id}`,
          "GET"
        );
        setUserData({
          ...responseEditData,
          password: "",
          department_id: responseEditData.department_id ?? "",
          subdepartment_id: responseEditData.subdepartment_id ?? "",
        });
      } catch (error) {
        console.error("Error loading user data:", error);
      }
    })();
  }, [user]);

  // === VALIDATION (SweetAlert) ===
  // วางไว้ใต้โค้ด useState/useEffect ต่าง ๆ (ก่อน handleSubmit)
  const isProblemValid = React.useMemo(() => {
    const hasChecked = repairItems.length > 0;
    const hasDesc = !!(description && description.trim().length > 0);
    return hasChecked || hasDesc;
  }, [repairItems, description]);

  const validateBeforeSubmit = async () => {
    // 1) ประเภทซ่อม
    if (!selectedOptionRepairType?.value) {
      await Swal.fire({
        icon: "warning",
        title: "กรุณาเลือกประเภทซ่อม",
        text: "โปรดระบุประเภทงานซ่อมก่อนดำเนินการต่อ",
        confirmButtonText: "ตกลง",
      });
      return false;
    }

    // 2) อาคาร/ก่อสร้าง
    if (!equipmentDetail?.option?.EquipID) {
      await Swal.fire({
        icon: "warning",
        title: "กรุณาเลือกอาคาร/อุปกรณ์",
        text: "โปรดระบุอาคารหรืออุปกรณ์ที่ต้องการแจ้งซ่อม",
        confirmButtonText: "ตกลง",
      });
      return false;
    }

    // 3) อาการ >= 1 หรือมีรายละเอียดเพิ่มเติม
    if (!isProblemValid) {
      await Swal.fire({
        icon: "warning",
        title: "กรุณาระบุรายละเอียดงานซ่อม",
        text: "เลือกอาการอย่างน้อย 1 รายการ หรือกรอกรายละเอียดเพิ่มเติม",
        confirmButtonText: "ตกลง",
      });
      return false;
    }

    return true;
  };

  /** Friendly Thai date */
  useEffect(() => {
    const now = new Date();
    setFormattedCurrentDate(formatDateThai(now));
  }, []);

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

        // 4.4 รายการอาการที่เลือกไว้ (repair_list)
        const selectedRepairItems: Option[] = (first.repair_list || []).map(
          (r) => ({
            id: String(r.repair_list_id),
            text: r.repair_list_name || r.repair_list_id,
          })
        );
        setRepairItems(selectedRepairItems);

        const parts = res.owner_part_code;
        if (parts) {
          setSelectedOptionParts({
            value: parts,
            label: res.owner_part_name || parts,
          });
        }

        // 4.5 รายละเอียดเพิ่มเติม
        setDescription(first.problem_detail || "");

        setEquipLocation(res.serviceReqList?.[0]?.EquipLocation || "");

        // 4.6 ไฟล์เดิมจาก API → normalize เป็น {name,url}
        const existingFiles: ExistingFile[] = (first.FileData || [])
          .filter((f: any) => !!f?.file_name)
          .map((f: any) => ({
            name: String(f.file_name),
            url: String(f.linkFile ?? ""),
            id: f.file_id,
          }));

        // รวมไฟล์เดิม (ExistingFile) + ไฟล์ใหม่ (File) ที่อาจมีค้างอยู่
        setAttachedFiles((prev) => [...existingFiles, ...prev]);
      } catch (error) {
        console.error("Error loading edit data:", error);
      }
    };

    fetchEditData();
  }, [id, isEditMode]);

  /** Async selects loaders */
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
  const loadPartsOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<any[]>(`${API_BASE_URL}/v1/select/partsBycompanyLogin`, "POST", {
      search: inputValue,
    })
      .then((data) => {
        const options: ReactSelectOption[] = data.map((item: any) => ({
          value: item.id,
          label: item.text,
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
      label: `${item.option.EquipID} | ${item.option.xVehicleID_c} | ${item.text}`,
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

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "image/png",
      "image/jpeg",
    ];
    const maxSizeMB = 25;
    const maxSizeBytes = maxSizeMB * 1024 * 1024;

    const incoming = Array.from(fileList);
    const invalids: string[] = [];
    const validFiles: File[] = [];

    incoming.forEach((file) => {
      // Check type
      if (!allowedTypes.includes(file.type)) {
        invalids.push(`${file.name}: ประเภทไฟล์ไม่รองรับ`);
        return;
      }
      // Check size
      if (file.size > maxSizeBytes) {
        invalids.push(`${file.name}: ขนาดใหญ่เกิน ${maxSizeMB}MB`);
        return;
      }
      validFiles.push(file);
    });

    // Handle Errors: Show all error messages joined by a newline
    if (invalids.length > 0) {
      setFileError(invalids.join("\n"));
    } else {
      setFileError("");
    }

    // Handle Success: Append only valid files to the state
    if (validFiles.length > 0) {
      setAttachedFiles((prev) => [...prev, ...validFiles]);
    }

    // Clear input value so the same file(s) can be selected again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeFile = (index: number) => {
    setAttachedFiles((prev) => {
      const target = prev[index];

      // ถ้าเป็นไฟล์เดิม (ExistingFile) และมี id → เก็บไว้ใน deletedFileIds
      if (target && !(target instanceof File)) {
        const ef = target as ExistingFile;
        if (ef.id) {
          setDeletedFileIds((ids) => Array.from(new Set([...ids, ef.id!])));
        }
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ใช้ SweetAlert validation ทั้งหมด
    const ok = await validateBeforeSubmit();
    if (!ok) return;

    // ====== Validations (ขั้นต่ำที่ต้องมี) ======
    if (!selectedOptionRepairType?.value) {
      Swal.fire({ icon: "warning", title: "กรุณาเลือกประเภทซ่อม" });
      return;
    }
    if (!equipmentDetail?.option?.EquipID) {
      Swal.fire({ icon: "warning", title: "กรุณาเลือกอาคาร/อุปกรณ์" });
      return;
    }
    if (!selectedOptionParts?.value) {
      Swal.fire({ icon: "warning", title: "กรุณาเลือกฝ่ายที่รับผิดชอบ" });
      return;
    }

    if (
      repairItems.length === 0 &&
      (!description || description.trim() === "")
    ) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาเลือกอาการอย่างน้อย 1 รายการ หรือระบุรายละเอียดเพิ่มเติม",
      });
      return;
    }

    setIsLoading(true);

    // ====== Helper: local YYYY-MM-DD (ไม่ใช้ UTC เพื่อตรงเขตเวลา) ======
    const todayLocalISO = (() => {
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    })();

    // ====== URL/Method ======
    const method = isEditMode ? "POST" : "POST";
    const url = isEditMode
      ? `${API_BASE_URL}/v1/repair-building-construct/update/${id}`
      : `${API_BASE_URL}/v1/repair-building-construct/insert`;

    // ====== Build FormData: รูปแบบ fix ที่ list[0] ======
    const formData = new FormData();

    // วันที่ส่งตามตัวอย่าง API (YYYY-MM-DD)
    formData.append("serviceReq_date", todayLocalISO);

    // ระบุตามโจทย์: ส่งงานเดียว (fix) => 0
    formData.append("isMutipleService", "0");

    // list[0] core fields
    formData.append("list[0][repair_type_id]", selectedOptionRepairType.value);
    formData.append("list[0][EquipID]", String(equipmentDetail.option.EquipID));
    formData.append("list[0][problem_detail]", (description || "").trim());
    formData.append("list[0][EquipLocation]", EquipLocation || "");
    formData.append("list[0][owner_part_code]", selectedOptionParts?.value || "");

    // list[0][repair_list_id][i] จาก checkbox ที่เลือกไว้
    repairItems.forEach((opt, idx) => {
      formData.append(`list[0][repair_list_id][${idx}]`, opt.id);
    });

    // แนบไฟล์: ตามแพทเทิร์นเดิมที่ใช้ key file-<EquipID>[]
    attachedFiles.forEach((file) => {
      if (file instanceof File) {
        formData.append("file[]", file);
      }
    });

    if (isEditMode && deletedFileIds.length > 0) {
      formData.append("file_delete", deletedFileIds.join(","));
    }

    try {
      const resp = await callApi<any>(url, method, formData);
      if (resp) {
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}รายการแจ้งซ่อมเรียบร้อยแล้ว`,
          icon: "success",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        }).then(() => router.push("/repair-building-construct"));
      }
    } catch (error: any) {
      showApiErrorAlert(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => router.push("/repair-building-construct");

  const serviceRequestSteps: StepData[] = [
    {
      stepNumber: 1,
      title: "แจ้งซ่อม",
      name: userData?.fullName_th,
      position: userData?.positions ?? "-",
      dateTime: formattedCurrentDate,
      isActive: true,
    },
    { stepNumber: 2, title: "ผู้จัดการฝ่าย", isActive: false },
    { stepNumber: 3, title: "มอบหมายงานวิศวกร", isActive: false },
    { stepNumber: 4, title: "วิศวกรบันทึก BOQ", isActive: false },
    { stepNumber: 5, title: "ผู้จัดการฝ่ายอนุมัติ BOQ", isActive: false },
    { stepNumber: 6, title: "MD อนุมัติ BOQ", isActive: false },
  ];

  const fileObjectURLs = React.useMemo(() => {
    return attachedFiles.map((f) =>
      f instanceof File
        ? URL.createObjectURL(f)
        : (f as ExistingFile).url ?? undefined
    );
  }, [attachedFiles]);

  useEffect(() => {
    return () => {
      fileObjectURLs.forEach((u, i) => {
        if (u && attachedFiles[i] instanceof File) {
          URL.revokeObjectURL(u);
        }
      });
    };
  }, [fileObjectURLs, attachedFiles]);

  // cleanup: revoke URL เก่าทุกครั้งที่รายการเปลี่ยน/คอมโพเนนต์ unmount
  useEffect(() => {
    return () => {
      fileObjectURLs.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [fileObjectURLs]);

  const handlePreview = (
    idx: number,
    f: File | { name: string; url?: string }
  ) => {
    const externalUrl = (f as any).url;
    const blobUrl = fileObjectURLs?.[idx];

    let urlToOpen = externalUrl ?? blobUrl;

    // เผื่อกรณีเป็น File แต่ยังไม่มี objectURL (เช่น ปุ่มเรียกตรง)
    if (!urlToOpen && f instanceof File) {
      urlToOpen = URL.createObjectURL(f);
      setTimeout(() => URL.revokeObjectURL(urlToOpen!), 30_000);
    }

    if (urlToOpen) {
      window.open(urlToOpen, "_blank", "noopener,noreferrer");
    }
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
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* ข้อมูลผู้แจ้งซ่อม */}
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-orange-100">
                ข้อมูลผู้แจ้งซ่อม
              </h2>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                <div className="mb-1 py-1">
                  <span className="text-sm font-medium text-gray-700">
                    ชื่อผู้แจ้งซ่อม:
                  </span>
                  <span className="ml-2 text-sm text-gray-900">
                    {userData?.fullName_th}
                  </span>
                </div>
                <div className="py-1 flex">
                  <div className="mr-6">
                    <span className="text-sm font-medium text-gray-700">
                      รหัสพนักงาน:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {userData?.empCode}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">
                      ตำแหน่ง:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {userData?.positions ?? "-"}
                    </span>
                  </div>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">
                    บริษัท:
                  </span>
                  <span className="ml-2 text-sm text-gray-900">
                    {userData?.company_name}
                  </span>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">
                    ฝ่าย:
                  </span>
                  <span className="ml-2 text-sm text-gray-900">
                    {userData?.part_name}
                  </span>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">
                    แผนก:
                  </span>
                  <span className="ml-2 text-sm text-gray-900">
                    {userData?.department_name || "-"}
                  </span>
                </div>
                <div className="py-1">
                  <span className="text-sm font-medium text-gray-700">
                    หน่วยงาน:
                  </span>
                  <span className="ml-2 text-sm text-gray-900">
                    {userData?.subdepartment_name || "-"}
                  </span>
                </div>
              </div>
            </div>

            {/* รายละเอียดการแจ้งซ่อม */}
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                <div>รายละเอียดการแจ้งซ่อม</div>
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
                    isDisabled={!selectedOptionRepairType}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    หน่วยงานที่รับผิดชอบในการจัดทำ BOQ: <span className="text-red-500">*</span>
                  </label>
                  <AsyncSelect<ReactSelectOption, false>
                    instanceId="repair-type-select"
                    cacheOptions
                    defaultOptions
                    loadOptions={loadPartsOptions}
                    onChange={setSelectedOptionParts}
                    value={selectedOptionParts}
                    placeholder="กรุณาพิมพ์คำค้น"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    สถานที่{""}
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    placeholder="ระบุสถานที่"
                    value={EquipLocation}
                    onChange={(e) => setEquipLocation(e.target.value)}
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
                        />
                        <label htmlFor={`opt-${item.id}`} className="ml-1">
                          {item.text}
                        </label>
                      </div>
                    );
                  })}

                  <TextArea
                    placeholder="ระบุรายละเอียดโครงการ *"
                    value={description || ""}
                    onChange={(value) => setDescription(value)}
                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                    required
                  />
                </div>
              </div>
            </div>

            {/* เอกสารแนบ */}
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">เอกสารแนบ</h2>
              <div className="mt-4">
                <div className="flex flex-col gap-1">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".pdf,.xlsx,.docx,.png,.jpg,.jpeg"
                    onChange={handleFileUpload}
                    className="w-full rounded-md border p-2"
                    multiple
                  />
                  <p className="text-xs text-gray-500">
                    ** เอกสารแนบต้องเป็นไฟล์ .PDF .XLSX .DOCX .PNG .JPG/.JPEG
                    ขนาดไม่เกิน 25MB
                  </p>
                  {fileError && (
                    <p className="text-xs text-red-600 font-medium">
                      {fileError}
                    </p>
                  )}
                </div>
                <AttachedFileGrid
                  files={attachedFiles}
                  onDelete={(idx) => removeFile(idx)}
                  onItemClick={handlePreview}
                // ปรับแต่งเพิ่มได้
                // nameMax={18}
                // className="w-full"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-4 border-t pt-6">
            <button
              type="submit"
              disabled={isLoading}
              className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none disabled:opacity-60"
            >
              {isEditMode
                ? isLoading
                  ? "กำลังบันทึก..."
                  : "บันทึกการเปลี่ยนแปลง"
                : isLoading
                  ? "กำลังบันทึก..."
                  : "บันทึก"}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
            >
              ยกเลิก
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
