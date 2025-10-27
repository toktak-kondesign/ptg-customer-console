"use client";
import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import { formatDateThai } from "@/utils/dateUtils";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import callApi, { API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/auth/AuthContext";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import TextArea from "@/components/form/input/TextArea";
import { showApiErrorAlert } from "@/utils/errorHandler";
import DynamicStepper, {
  StepData,
} from "@/components/ui/stepper/DynamicStepper";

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
  FileData: (File | { file_name: string; linkFile?: string })[];
  repair_list: RepairList[];
  latest_mileage: number | null;
  actual_mileage: number | null;
  working_hours: number | null;
}

interface ServiceReqData {
  running_no: number;
  serviceReq_id: string;
  ticket_no: string;
  serviceReq_date: string;
  create_date: string;
  create_by: number;
  create_by_name: string;
  empCode: string;
  positions: string;
  company_id: string;
  part_id: string;
  department_id: string;
  update_date: string;
  update_by: any;
  cancel_date_date: any;
  cancel_date_by: any;
  cancel_reason: string;
  is_assessment: any;
  serviceStatus_id: number;
  repair_type_id: string;
  approve_date: any;
  approve_by: any;
  approve_remark: any;
  send_back_date: string;
  send_back_by: number;
  send_back_reason: string;
  serviceReqListData: ServiceReqListData[];
}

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
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);

  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Equipment>>(null);

  const [deletedProblemIds, setDeletedProblemIds] = useState<string[]>([]);
  const [problemDetails, setProblemDetails] = useState<ServiceReqListData[]>(
    []
  );
  const [description, setDescription] = useState<string>("");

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

  /** Friendly Thai date */
  useEffect(() => {
    const now = new Date();
    setFormattedCurrentDate(formatDateThai(now));
  }, []);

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

    const incoming = Array.from(fileList);
    const invalids: string[] = [];
    const validFiles: File[] = [];

    incoming.forEach((file) => {
      if (!allowedTypes.includes(file.type)) {
        invalids.push(`${file.name}: ประเภทไฟล์ไม่รองรับ`);
        return;
      }
      if (file.size > maxSizeMB * 1024 * 1024) {
        invalids.push(`${file.name}: เกิน ${maxSizeMB}MB`);
        return;
      }
      validFiles.push(file);
    });

    if (invalids.length) {
      setFileError(invalids.join("\n"));
    } else {
      setFileError("");
    }

    if (validFiles.length) {
      setAttachedFiles((prev) => [...prev, ...validFiles]);
    }

    // ล้างค่า input เพื่อให้เลือกไฟล์ชื่อเดิมซ้ำได้
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ====== Validations (ขั้นต่ำที่ต้องมี) ======
    if (!selectedOptionRepairType?.value) {
      Swal.fire({ icon: "warning", title: "กรุณาเลือกประเภทซ่อม" });
      return;
    }
    if (!equipmentDetail?.option?.EquipID) {
      Swal.fire({ icon: "warning", title: "กรุณาเลือกอาคาร/อุปกรณ์" });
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
    { stepNumber: 3, title: "ผู้จัดการฝ่ายอำนวยการ", isActive: false },
    { stepNumber: 4, title: "วิศวกรที่ได้รับมอบหมาย", isActive: false },
    { stepNumber: 5, title: "ผู้จัดการฝ่ายอนุมัติ BOQ", isActive: false },
    { stepNumber: 6, title: "MD อนุมัติ BOQ", isActive: false },
  ];

  const fileObjectURLs = React.useMemo(() => {
    return attachedFiles.map((f) => URL.createObjectURL(f));
  }, [attachedFiles]);

  // cleanup: revoke URL เก่าทุกครั้งที่รายการเปลี่ยน/คอมโพเนนต์ unmount
  useEffect(() => {
    return () => {
      fileObjectURLs.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [fileObjectURLs]);

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="แจ้งซ่อมอาคารและก่อสร้าง"
        pageName={[
          "งานซ่อมอาคารและก่อสร้าง",
          "แจ้งซ่อมอาคารและก่อสร้าง",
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
                    placeholder="ระบุรายละเอียดเพิ่มเติม"
                    value={description || ""}
                    onChange={(value) => setDescription(value)}
                    className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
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

                <table className="mt-2 w-6/12 table-auto border-collapse">
                  <thead>
                    <tr className="text-left text-sm font-semibold text-gray-600">
                      <th className="border bg-gray-200 p-2 text-center">#</th>
                      <th className="border bg-gray-200 p-2">ชื่อไฟล์</th>
                      <th className="border bg-gray-200 p-2 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {attachedFiles.map((file, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="border p-2 text-sm text-gray-700 text-center">
                          {index + 1}
                        </td>

                        {/* ✅ เอา <td> ที่ซ้อนออก เหลือแค่หนึ่ง <td> */}
                        <td className="border p-2 text-sm text-gray-700 truncate">
                          <a
                            href={fileObjectURLs[index]}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline hover:opacity-80"
                            title="เปิดดูไฟล์ในแท็บใหม่"
                          >
                            {file.name}
                          </a>
                        </td>

                        <td className="border p-2 text-center">
                          <Tooltip content="ลบ">
                            <button
                              type="button"
                              onClick={() => removeFile(index)}
                              className="inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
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
                                  d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                />
                              </svg>
                            </button>
                          </Tooltip>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
