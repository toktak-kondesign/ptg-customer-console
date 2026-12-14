"use client";
import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import { formatDateTime } from "@/utils/dateUtils"; // นำเข้าฟังก์ชัน
import TableActions from "@/components/ui/table/TableActions";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import Datepicker from "@/components/form/Datepicker";
import callApi, { API_BASE_URL } from "@/services/api";
import dayjs from "dayjs";
import { useAuth } from "@/context/auth/AuthContext";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import TextArea from "@/components/form/input/TextArea";
import { showApiErrorAlert } from "@/utils/errorHandler";
import Input from "@/components/form/input/InputField";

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

interface ServiceReqListData {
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
  FileData: any[];
  repair_list: RepairList[];
  latest_mileage: number | null;
  actual_mileage: number | null;
  working_hours: number | null;
  is_flagtype?: string | number | null;
  owner_part_code?: string;
  owner_part_name?: string;
  EquipLocation?: string;
}

interface RepairList {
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
export interface Equipment {
  id: string;
  text: string;
  option: EquipmentOption;
}

export interface Option {
  id: string;
  text: string;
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
  current_mileage?: number | string | null;
  working_hours?: number | string | null;
}
interface ReactSelectOption {
  value: string;
  label: string;
  option?: EquipmentOption;
  is_flagtype?: string | number | null;
}

const BUILDING_CONSTRUCT_REPAIR_TYPE_ID =
  "FBDF1076-2424-44AD-95B1-0E0C0F2F6950";

const isBuildingConstructRepairType = (repairTypeId?: string | null) =>
  String(repairTypeId ?? "").trim().toUpperCase() ===
  BUILDING_CONSTRUCT_REPAIR_TYPE_ID;

export default function UserGroupFormPage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const isEditMode = id !== "new";
  const [createdDate, setCreatedDate] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [fileError, setFileError] = useState("");
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [repairItems, setRepairItems] = useState<Option[]>([]);
  const [repairOptions, setRepairOptions] = useState<Option[]>([]);
  const [userData, setUserData] = useState<User>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isFlagtype, setIsFlagType] = useState("");
  const [latestMileage, setLatestMileage] = useState("");
  const [actualMileage, setActualMileage] = useState("");
  const [workingHours, setWorkingHours] = useState("");
  const [requestDate, setRequestDate] = useState<string>(
    dayjs().format("YYYY-MM-DD")
  );
  const [deletedProblemIds, setDeletedProblemIds] = useState<string[]>([]);

  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Equipment>>(null);
  const [selectedOptionParts, setSelectedOptionParts] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipLocation, setEquipLocation] = useState<string>("");
  const [problemDetails, setProblemDetails] = useState<ServiceReqListData[]>(
    []
  );
  const [description, setDescription] = useState<string>();

  // ดึงข้อมูล USER
  useEffect(() => {
    if (!user) return;
    const fetchUserData = async () => {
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
    };
    fetchUserData();
  }, [user]);

  useEffect(() => {
    const fetchEditData = async () => {
      if (isEditMode && id !== "new") {
        try {
          const responseEditData = await callApi<ServiceReqData>(
            `${API_BASE_URL}/v1/repair-service-records/view/${id}`,
            "GET"
          );
          console.log("EDIT :: ", responseEditData);
          if (Number(responseEditData.serviceStatus_id) === 18) {
            await Swal.fire({
              icon: "warning",
              title: "ไม่สามารถแก้ไขได้",
              text: "รายการนี้ถูกส่งซ่อมงานโครงการแล้ว ไม่สามารถแก้ไขได้",
              confirmButtonText: "ตกลง",
            });
            router.push("/repair-service-records");
            return;
          }
          setCreatedDate(responseEditData.create_date);
          setRequestDate(responseEditData.serviceReq_date);
          setProblemDetails(responseEditData.serviceReqListData);
        } catch (error) {
          console.error("Error loading user data:", error);
        }
      }
    };
    fetchEditData();
  }, [id, isEditMode, router]);

  // Handle cancel
  const handleCancel = () => {
    router.push("/repair-service-records");
  };

  // Set default latestMileage (เลขไมล์ก่อนหน้า) จาก current_mileage ของอุปกรณ์ที่เลือก
  useEffect(() => {
    if (equipmentDetail?.option) {
      const mileage = equipmentDetail.option.current_mileage;
      if (mileage !== null && mileage !== undefined && mileage !== "") {
        setLatestMileage(String(mileage));
      } else {
        setLatestMileage("0");
      }
    } else {
      setLatestMileage("");
    }
  }, [equipmentDetail]);

  /* ปิดการเรียกใช้งาน API เลขไมล์ชั่วคราว รอทำ Job update*/

  // useEffect(() => {
  //   callApiActualMileage();
  // }, [equipmentDetail]);

  const callApiActualMileage = async () => {
    const carRegister = equipmentDetail?.option?.xVehicleID_c;

    // ไม่เรียก API ถ้า xVehicleID_c เป็น null, undefined, หรือ empty string
    if (!carRegister || carRegister.trim() === "") {
      console.log("Skip API call: xVehicleID_c is empty");
      return;
    }

    console.log("EQUIPMENT DETAIL 👷", equipmentDetail);
    const body = {
      carRegister: carRegister,
    };
    try {
      // เรียกผ่าน backend proxy แทนการเรียก external API โดยตรง เพื่อหลีกเลี่ยงปัญหา CORS
      const res = await callApi<any>("v1/equip/meterLogs", "POST", body);

      console.log("CALL API ACTUAL MILEAGE :: 🛻 ::", res);
      const ok = res?.status === "success";

      if (!ok) {
        const apiMsg = res?.message ?? "Unknown API error";
        throw new Error(`Request failed: ${apiMsg}`);
      }

      const logs = res?.results?.meterLogs;
      const hasLogs = Array.isArray(logs) && logs.length > 0;

      const meterInput = hasLogs ? logs[0].meterInput : ""; // <— ได้ค่า หรือ null ถ้าไม่มีข้อมูล
      console.log("meterInput:", meterInput);
      setActualMileage(meterInput);
    } catch (err) {
      console.error(err);
    }
  };

  const getNextRunningNo = () => {
    if (problemDetails.length === 0) return 1;

    const maxRunningNo = Math.max(
      ...problemDetails.map((item) => item.running_no ?? 0)
    );

    return maxRunningNo + 1;
  };

  const handleAddProblem = () => {
    const hasBuildingItem = problemDetails.some((item) =>
      isBuildingConstructRepairType(item.repair_type_id)
    );
    const isCurrentBuilding = isBuildingConstructRepairType(
      selectedOptionRepairType?.value
    );

    if (hasBuildingItem) {
      Swal.fire({
        icon: "warning",
        title: "ไม่สามารถเพิ่มรายการได้",
        text: "รายการแจ้งซ่อมอาคาร & สิ่งก่อสร้าง สามารถแจ้งได้ครั้งละ 1 รายการต่อ 1 ใบแจ้งซ่อม และไม่สามารถรวมกับประเภทอื่นได้",
      });
      return;
    }

    if (isCurrentBuilding && problemDetails.length > 0) {
      Swal.fire({
        icon: "warning",
        title: "ไม่สามารถรวมรายการต่างประเภทได้",
        text: "ไม่สามารถเพิ่มรายการอาคาร & สิ่งก่อสร้าง ร่วมกับรายการแจ้งซ่อมประเภทอื่นในใบแจ้งซ่อมเดียวกันได้ กรุณาสร้างใบแจ้งซ่อมแยก",
      });
      return;
    }

    if (!selectedOptionRepairType) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาเลือกประเภท",
        text: "โปรดเลือกประเภทก่อนเพิ่มรายการ",
      });
      return;
    }

    if (!equipmentDetail) {
      Swal.fire({
        icon: "warning",
        title: isCurrentBuilding
          ? "กรุณาเลือกอาคาร/อุปกรณ์"
          : "กรุณาเลือกเลขทะเบียน/เลขเครื่องยนต์",
        text: "โปรดเลือกอุปกรณ์ก่อนเพิ่มรายการ",
      });
      return;
    }

    if (isCurrentBuilding && !selectedOptionParts?.value) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาเลือกหน่วยงานที่รับผิดชอบ",
        text: "โปรดระบุหน่วยงานที่รับผิดชอบก่อนเพิ่มรายการ",
      });
      return;
    }

    if (String(isFlagtype) === "1") {
      const current = parseInt(actualMileage);
      const latest = parseInt(latestMileage);

      if (!actualMileage || isNaN(current) || current <= 0) {
        Swal.fire({
          icon: "warning",
          title: "กรุณาระบุเลขไมล์ปัจจุบัน",
          text: "โปรดระบุเลขไมล์ปัจจุบันก่อนเพิ่มรายการ",
        });
        return;
      }

      if (!isNaN(latest) && latest > 0 && current < latest) {
        Swal.fire({
          icon: "warning",
          title: "เลขไมล์ปัจจุบันไม่ถูกต้อง",
          text: `เลขไมล์ปัจจุบัน (${current.toLocaleString()}) ต้องไม่น้อยกว่าเลขไมล์ก่อนหน้า (${latest.toLocaleString()})`,
        });
        return;
      }
    }

    if (String(isFlagtype) === "2" && !workingHours) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาระบุชั่วโมงการทำงาน",
        text: "โปรดระบุชั่วโมงการทำงานก่อนเพิ่มรายการ",
      });
      return;
    }

    if (
      (!repairItems || repairItems.length === 0) &&
      (!description || description.trim() === "")
    ) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาใส่รายละเอียด",
        text: "โปรดเลือกรายการหรือกรอกรายละเอียดของปัญหาที่ต้องการแจ้งก่อนเพิ่มรายการ",
      });
      return;
    }

    const repairList: RepairList[] = repairItems.map((item, index) => ({
      repair_list_id: item.id,
      repair_list_name: item.text,
    }));

    if (equipmentDetail?.option && userData) {
      const eq = equipmentDetail.option;
      const newServiceReqList: ServiceReqListData = {
        running_no: getNextRunningNo(),
        serviceReqList_id: "",
        EquipID: eq.EquipID,
        EquipDescription: eq.Description,
        xVehicleID_c: eq.xVehicleID_c,
        EquipEmpCode: eq.empCode ?? "",
        empName: eq.empName ?? "",
        problem_detail: description ?? "",
        repair_type_id: selectedOptionRepairType?.value || "",
        serviceReq_id: "", // to be set later
        is_assign: 0,
        FileData: attachedFiles,
        repair_list: repairList,
        repair_list_id: "",
        create_date: "",
        create_by: 0,
        update_date: "",
        update_by: undefined,
        latest_mileage: isNaN(parseInt(latestMileage))
          ? 0
          : parseInt(latestMileage),
        actual_mileage: isNaN(parseInt(actualMileage))
          ? 0
          : parseInt(actualMileage),
        working_hours: isNaN(parseInt(workingHours))
          ? 0
          : parseInt(workingHours),
        is_flagtype: isFlagtype || null,
        owner_part_code: isCurrentBuilding
          ? selectedOptionParts?.value ?? ""
          : "",
        owner_part_name: isCurrentBuilding
          ? selectedOptionParts?.label ?? ""
          : "",
        EquipLocation: isCurrentBuilding ? equipLocation.trim() : "",
      };

      setProblemDetails([...problemDetails, newServiceReqList]);
      setDescription("");
      setAttachedFiles([]);
      setEquipmentDetail(null);
      setSelectedOptionRepairType(null);
      setSelectedOptionParts(null);
      setEquipLocation("");
      setRepairItems([]);
      setRepairOptions([]);
      setIsFlagType("");
      setWorkingHours("");
      setActualMileage("");
      setLatestMileage("");
    }
  };

  const handleDeleteProblem = (id: number | string) => {
    const deletedItem = problemDetails.find((item) => item.running_no === id);
    if (
      deletedItem?.serviceReqList_id !== "" &&
      deletedItem?.serviceReqList_id !== undefined &&
      deletedItem?.serviceReqList_id !== null
    ) {
      setDeletedProblemIds((prev) => [...prev, deletedItem.serviceReqList_id]);
    }

    setProblemDetails(problemDetails.filter((item) => item.running_no !== id));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) {
      return; // nothing selected or input cleared
    }

    const file = fileList[0];

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
      "image/png",
      "image/jpeg",
    ];

    const maxSizeMB = 25;

    if (!allowedTypes.includes(file.type)) {
      setFileError("ไฟล์ไม่รองรับ กรุณาเลือก .PDF .XLSX .DOCX .PNG .JPG");
      return;
    }

    if (file.size > maxSizeMB * 1024 * 1024) {
      setFileError(`ขนาดไฟล์ต้องไม่เกิน ${maxSizeMB}MB`);
      return;
    }

    setFileError("");
    if (event.target.files) {
      setAttachedFiles([...attachedFiles, ...Array.from(event.target.files)]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeFile = (index: number | string) => {
    setAttachedFiles(attachedFiles.filter((_, i) => i !== index));
  };

  useEffect(() => {
    if (isEditMode && createdDate) {
      // ถ้าอยู่ในโหมดแก้ไขให้ใช้เวลาจากข้อมูลเดิม
      setCurrentTime(new Date(createdDate));
      return;
    }

    // ไม่ใช่โหมดแก้ไข: ให้ทำงานแบบนับเวลาปกติทุกวินาที
    const timerId = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timerId);
  }, [isEditMode, createdDate]);

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format("YYYY-MM-DD");
  };

  const loadRepairTypeOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/repair_typeRepairService`,
      "POST",
      {
        search: inputValue,
      }
    ).then((data) => {
      // ซ่อนประเภท "อาคาร & สิ่งก่อสร้าง" (FBDF1076-2424-44AD-95B1-0E0C0F2F6950) ชั่วคราว (เมื่อพร้อมเปิดใช้งานให้เอา .filter นี้ออก)
      const options = data
        .filter((item: any) => !isBuildingConstructRepairType(item.id))
        .map((item: any) => ({
          value: item.id,
          label: item.text,
          is_flagtype:
            item.is_flagtype !== undefined && item.is_flagtype !== null
              ? String(item.is_flagtype)
              : null,
        }));
      callback(options);
    });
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
    repairTypeId: string,
    flagType?: string | number | null
  ): Promise<Equipment[]> => {
    if (!repairTypeId) return [];
    const isBuildingType = isBuildingConstructRepairType(repairTypeId);
    const endpoint = isBuildingType
      ? `${API_BASE_URL}/v1/select/PJEquipmentsByRepair_list/${repairTypeId}`
      : `${API_BASE_URL}/v1/select/EquipmentsByRepair_list/${repairTypeId}`;
    const data = await callApi<Equipment[]>(endpoint, "POST", {
      search: inputValue,
      length: "-1",
    });
    return data.map((item: Equipment) => ({
      ...item,
      value: item.id,
      label: isBuildingType
        ? `${item.option.EquipID} | ${item.option.xVehicleID_c} | ${item.text}`
        : `${item.option.xVehicleID_c} | ${item.text}`,
    }));
  };

  const loadRepairItemOptions = async (repairTypeId: string) => {
    if (!repairTypeId) return [];
    const data = await callApi<any[]>(
      `${API_BASE_URL}/v1/select/repairListByRepairType/${repairTypeId}`,
      "POST"
    );
    setRepairOptions(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (problemDetails.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "ยังไม่มีรายการที่แจ้งซ่อม",
        text: "กรุณาเพิ่มรายการแจ้งซ่อมก่อนส่งคำขอซ่อม",
      });
      return;
    }
    setIsLoading(true);
    const method = "POST";
    const url = isEditMode
      ? `${API_BASE_URL}/v1/repair-service-records/update/${id}`
      : `${API_BASE_URL}/v1/repair-service-records/insert`;

    const formData = new FormData();

    const repairTypeIds = problemDetails.map((p) => p.repair_type_id);
    const uniqueRepairTypeIds = new Set(repairTypeIds.filter(Boolean)); // กรองค่าที่ไม่ใช่ null/undefined/"" ก่อน

    if (uniqueRepairTypeIds.size <= 1) {
      formData.append("isMutipleService", "0"); // ทุกแถวมีประเภทเดียวกัน
    } else {
      formData.append("isMutipleService", "1"); // มีหลายประเภท
    }

    if (isEditMode) {
      formData.append("serviceReqList_delete_id", deletedProblemIds.join(","));
    }

    formData.append("serviceReq_date", requestDate.toString());
    problemDetails.forEach((problem, index) => {
      if (problem.serviceReqList_id && problem.serviceReqList_id.length > 0)
        return;
      formData.append(`list[${index}][problem_detail]`, problem.problem_detail);
      formData.append(
        `list[${index}][actual_mileage]`,
        String(problem.actual_mileage)
      );
      formData.append(
        `list[${index}][latest_mileage]`,
        String(problem.latest_mileage)
      );
      formData.append(
        `list[${index}][working_hours]`,
        String(problem.working_hours)
      );
      formData.append(`list[${index}][EquipID]`, problem.EquipID ?? "");
      formData.append(
        `list[${index}][repair_type_id]`,
        problem.repair_type_id ?? ""
      );
      if (problem.owner_part_code) {
        formData.append(
          `list[${index}][owner_part_code]`,
          problem.owner_part_code
        );
      }
      if (problem.EquipLocation) {
        formData.append(
          `list[${index}][EquipLocation]`,
          problem.EquipLocation
        );
      }

      problem.repair_list.forEach((item: RepairList, itemIdx: number) => {
        formData.append(
          `list[${index}][repair_list_id][${itemIdx}]`,
          item.repair_list_id
        );
      });
      problem.FileData?.forEach((file: File) => {
        formData.append(`file-${problem.EquipID}[]`, file);
      });
    });

    try {
      const response = await callApi<any>(url, method, formData);
      if (response) {
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}รายการแจ้งซ่อมเรียบร้อยแล้ว`,
          icon: "success",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        }).then(() => router.push("/repair-service-records"));
      }
    } catch (error: any) {
      setIsLoading(false);
      showApiErrorAlert(error);
    } finally {
      setIsLoading(false);
    }
  };

  console.log("isFlagtype", isFlagtype);

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="บันทึกรายการแจ้งซ่อม"
        pageName={[
          "แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์",
          "บันทึกรายการแจ้งซ่อม",
          isEditMode
            ? "แก้ไขบันทึกรายการแจ้งซ่อม"
            : "เพิ่มบันทึกรายการแจ้งซ่อม",
        ]}
        paths={["", "/repair-service-records"]}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* ข้อมูลผู้แจ้งซ่อม */}
            <div className="rounded-md border p-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    วันที่แจ้งซ่อม:
                  </label>
                  <input
                    type="text"
                    value={formatDateTime(currentTime)}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
              </div>
            </div>
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">ข้อมูลผู้แจ้งซ่อม</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    ชื่อผู้แจ้งซ่อม:
                  </label>
                  <input
                    type="text"
                    value={user?.user_name ?? ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2 flex gap-4 grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      รหัสพนักงาน:
                    </label>
                    <input
                      type="text"
                      value={userData?.empCode ?? ""}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-sm font-medium">
                      ตำแหน่ง :
                    </label>
                    <input
                      type="text"
                      value={userData?.positions ?? ""}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    บริษัท:
                  </label>
                  <input
                    type="text"
                    value={userData?.company_name ?? ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    ฝ่าย:
                  </label>
                  <input
                    type="text"
                    value={userData?.part_name ?? ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    แผนก:
                  </label>
                  <input
                    type="text"
                    value={userData?.department_name ?? ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    หน่วยงาน:
                  </label>
                  <input
                    type="text"
                    value={userData?.subdepartment_name ?? ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium text-red-800">
                    วันที่ต้องการเข้ารับบริการ :
                  </label>
                  <Datepicker
                    defaultDate={requestDate}
                    fixedPosition={false}
                    formatCallback={formatDateToGregorian}
                    onDateChange={(date) => setRequestDate(date)}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">
                รายละเอียดการแจ้งซ่อม
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    ระบุประเภท: <span className="text-red-500"> *</span>
                  </label>
                  <AsyncSelect<ReactSelectOption, false>
                    instanceId="repair-type-select"
                    cacheOptions
                    defaultOptions
                    loadOptions={loadRepairTypeOptions}
                    onChange={(option) => {
                      setSelectedOptionRepairType(option);
                      setEquipmentDetail(null);
                      setSelectedOptionParts(null);
                      setEquipLocation("");
                      setRepairItems([]);
                      loadRepairItemOptions(option?.value || "");
                      setIsFlagType(
                        option?.is_flagtype !== undefined &&
                          option?.is_flagtype !== null
                          ? String(option.is_flagtype)
                          : ""
                      );
                    }}
                    value={selectedOptionRepairType}
                    placeholder="กรุณาพิมพ์คำค้น"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    เลขที่/ชื่ออุปกรณ์: <span className="text-red-500"> *</span>
                  </label>
                  <AsyncSelect
                    instanceId="repair-item-select"
                    key={`${selectedOptionRepairType?.value || "no-type"}-${selectedOptionRepairType?.is_flagtype ?? ""}`}
                    cacheOptions
                    defaultOptions={!!selectedOptionRepairType}
                    loadOptions={(inputValue) =>
                      loadEquipmentOptions(
                        inputValue,
                        selectedOptionRepairType?.value || "",
                        selectedOptionRepairType?.is_flagtype
                      )
                    }
                    onChange={setEquipmentDetail}
                    value={equipmentDetail}
                    placeholder="กรุณาพิมพ์คำค้น"
                    isDisabled={!selectedOptionRepairType}
                  />
                </div>
              </div>

              {isBuildingConstructRepairType(selectedOptionRepairType?.value) && (
                <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="mb-2">
                    <label className="mb-1 block text-sm font-medium">
                      หน่วยงานที่รับผิดชอบ:{" "}
                      <span className="text-red-500"> *</span>
                    </label>
                    <AsyncSelect<ReactSelectOption, false>
                      instanceId="owner-parts-select"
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
                      สถานที่:
                    </label>
                    <input
                      type="text"
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                      placeholder="ระบุสถานที่"
                      value={equipLocation}
                      onChange={(e) => setEquipLocation(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* ข้อมูลอุปกรณ์ */}
              {equipmentDetail && (
                <div className="mt-4">
                  <h3 className="text-md mb-2 font-semibold">ข้อมูลอุปกรณ์</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        เลขทะเบียน:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.xVehicleID_c ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        เลขเครื่องยนต์:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.Model ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        ประเภทอุปกรณ์:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.equipType_name ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        เบอร์:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.XEquipTD_c ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        ยี่ห้อ:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.Brand ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        รุ่น:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.xBrand_c ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mt-4 mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        เลขที่ Equipment:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.EquipID ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>

                    {/* ผู้ครอบครอง */}
                    <div className="mt-4 mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        ผู้ครอบครอง:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.empName ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                  </div>

                  {isFlagtype && parseInt(isFlagtype) === 1 ? (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="mb-2">
                        <label className="mb-1 block text-sm font-medium">
                          เลขไมล์ก่อนหน้า:
                        </label>
                        <Input
                          type="number"
                          value={latestMileage || ""}
                          disabled
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "" || /^[0-9]*$/.test(val)) {
                              setLatestMileage(val);
                            }
                          }}
                          className="w-full rounded-md border border-gray-300 px-3 py-2"
                        />
                      </div>
                      <div className="mb-2">
                        <label className="mb-1 block text-sm font-medium">
                          เลขไมล์ปัจจุบัน:{" "}
                          <span className="text-red-500"> *</span>
                        </label>
                        <Input
                          type="text"
                          value={actualMileage || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "" || /^[0-9]*$/.test(val)) {
                              setActualMileage(val);
                            }
                          }}
                          className={`w-full rounded-md border px-3 py-2 ${
                            actualMileage &&
                            !isNaN(parseInt(actualMileage)) &&
                            !isNaN(parseInt(latestMileage)) &&
                            parseInt(latestMileage) > 0 &&
                            parseInt(actualMileage) < parseInt(latestMileage)
                              ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                              : "border-gray-300"
                          }`}
                        />
                        {actualMileage &&
                          !isNaN(parseInt(actualMileage)) &&
                          !isNaN(parseInt(latestMileage)) &&
                          parseInt(latestMileage) > 0 &&
                          parseInt(actualMileage) < parseInt(latestMileage) && (
                            <p className="mt-1 text-xs text-red-500">
                              * เลขไมล์ปัจจุบันต้องไม่น้อยกว่าเลขไมล์ก่อนหน้า (
                              {parseInt(latestMileage).toLocaleString()})
                            </p>
                          )}
                      </div>
                    </div>
                  ) : parseInt(isFlagtype) === 2 ? (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="mb-2">
                        <label className="mb-1 block text-sm font-medium">
                          ชั่วโมงการทำงาน:{" "}
                          <span className="text-red-500"> *</span>
                        </label>
                        <Input
                          type="text"
                          value={workingHours || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "" || /^[0-9]*$/.test(val)) {
                              setWorkingHours(val);
                            }
                          }}
                          className="w-full rounded-md border border-gray-300 px-3 py-2"
                        />
                      </div>
                      <div className="mb-2"></div>
                    </div>
                  ) : null}
                </div>
              )}

              <div className="mt-4">
                <h2 className="mb-4 text-lg font-semibold">
                  รายละเอียดของปัญหาที่แจ้งซ่อม{" "}
                  <span className="text-red-500"> *</span>
                </h2>
                {repairOptions.map((item) => {
                  const isChecked = repairItems.some((i) => i.id === item.id);
                  return (
                    <div key={item.id}>
                      <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                        <input
                          type="checkbox"
                          className="cursor-pointer"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setRepairItems([...repairItems, item]);
                            } else {
                              setRepairItems(
                                repairItems.filter((i) => i.id !== item.id)
                              );
                            }
                          }}
                        />
                        <span>{item.text}</span>
                      </label>
                    </div>
                  );
                })}
                <TextArea
                  placeholder="ระบุรายละเอียดเพิ่มเติม"
                  value={description}
                  onChange={(value) => setDescription(value)}
                  className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                ></TextArea>
                {/* <div className="rounded-md border p-4"> */}
                <h2 className="mb-4 text-lg font-semibold">เอกสารแนบ</h2>
                <div className="mt-4">
                  {/* <label className="block text-sm font-medium">เอกสารแนบ:</label> */}
                  <div className="flex flex-col gap-1">
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".pdf,.xlsx,.docx,.png,.jpg"
                      onChange={handleFileUpload}
                      className="w-full rounded-md border p-2"
                    />
                    <p className="text-xs text-grey-200">
                      ** เอกสารแนบต้องเป็นไฟล์ .PDF .XLSX .DOCX .PNG .JPG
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
                        <th className="border bg-gray-200 p-2 text-center">
                          #
                        </th>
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
                          <td className="border p-2 text-sm text-gray-700 truncate">
                            {file.name}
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
                <div className="mt-4 flex justify-start">
                  <button
                    type="button"
                    onClick={handleAddProblem}
                    className="rounded-md bg-blue-500 px-4 py-2 text-white"
                  >
                    [+] เพิ่มรายการ
                  </button>
                </div>
              </div>

              <hr className="my-4" />
              <div className="mt-4">
                <h3 className="text-md mb-2 font-semibold">
                  รายการที่แจ้งซ่อม
                </h3>
                <table className="w-full text-sm border-collapse  table-fixed">
                  <thead>
                    <tr>
                      <th className="border bg-gray-200 p-2 text-center w-[5%]">
                        ลำดับ
                      </th>
                      <th className="border bg-gray-200 p-2 text-center w-[20%]">
                        เลขทะเบียนรถ / รายละเอียดอุปกรณ์
                      </th>
                      <th className="border bg-gray-200 p-2 text-center w-[55%]">
                        รายละเอียดของปัญหาที่แจ้งซ่อม
                      </th>
                      <th className="border bg-gray-200 p-2 text-center w-[15%]">
                        เอกสารแนบ
                      </th>
                      <th className="border bg-gray-200 p-2 text-center w-[10%]">
                        ดำเนินการ
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {problemDetails.length > 0 ? (
                      problemDetails.map((problem, index) => {
                        const item = problem.repair_list; // เพราะเป็น array
                        return (
                          <tr key={problem.running_no}>
                            <td className="border p-2 text-center">
                              {index + 1}
                            </td>
                            <td className="border p-2">
                              <strong>ทะเบียน:</strong>{" "}
                              {problem?.xVehicleID_c ?? "-"}
                              <br />
                              <strong>อุปกรณ์:</strong>{" "}
                              {problem?.EquipDescription ?? "-"}
                              <br />
                              {typeof problem?.latest_mileage === "number" &&
                                problem.latest_mileage !== 0 && (
                                  <>
                                    <strong>เลขไมล์ก่อนหน้า:</strong>{" "}
                                    {problem.latest_mileage}
                                    <br />
                                  </>
                                )}
                              {typeof problem?.latest_mileage === "number" &&
                                problem.actual_mileage !== 0 && (
                                  <>
                                    <strong>เลขไมล์ปัจจุบัน:</strong>{" "}
                                    {problem.actual_mileage}
                                    <br />
                                  </>
                                )}
                              {typeof problem?.latest_mileage === "number" &&
                                problem.working_hours !== 0 && (
                                  <>
                                    <strong>ชั่วโมงการทำงาน:</strong>{" "}
                                    {problem.working_hours}
                                    <br />
                                  </>
                                )}
                              {problem?.owner_part_name && (
                                <>
                                  <strong>หน่วยงานที่รับผิดชอบ:</strong>{" "}
                                  {problem.owner_part_name}
                                  <br />
                                </>
                              )}
                              {problem?.EquipLocation && (
                                <>
                                  <strong>สถานที่:</strong>{" "}
                                  {problem.EquipLocation}
                                  <br />
                                </>
                              )}
                              <strong>ผู้รับผิดชอบ:</strong>{" "}
                              {problem?.empName || "-"}
                            </td>
                            <td className="border p-2 break-words whitespace-pre-wrap">
                              {item?.length > 0 ? (
                                <ul className="list-disc pl-4">
                                  {item.map((repair) => (
                                    <li key={repair.repair_list_id}>
                                      {repair.repair_list_name}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <span>-</span>
                              )}
                              <div className="break-words whitespace-pre-line">
                                <strong>รายละเอียดเพิ่มเติม:</strong>{" "}
                                {problem?.problem_detail || "-"}
                              </div>
                            </td>
                            <td className="border p-2 max-w-xs overflow-x-auto break-words whitespace-pre-line">
                              {problem.FileData &&
                                problem.FileData.length > 0 ? (
                                <ul className="list-disc pl-4">
                                  {problem.FileData.map((file, fileIndex) => {
                                    const isFileObject =
                                      typeof file === "object" &&
                                      file instanceof File;
                                    const isURLString =
                                      typeof file === "string";

                                    return (
                                      <li key={fileIndex}>
                                        <a
                                          href={
                                            isFileObject
                                              ? URL.createObjectURL(file)
                                              : file.linkFile
                                          }
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="ms-2 text-blue-600 underline break-all"
                                        >
                                          {isFileObject
                                            ? file.name
                                            : file.file_name}
                                        </a>
                                      </li>
                                    );
                                  })}
                                </ul>
                              ) : (
                                <span>-</span>
                              )}
                            </td>
                            <td className="border p-2 text-center sticky right-0 bg-white z-10 min-w-[80px]">
                              <TableActions
                                id={problem.running_no}
                                onDelete={(id) => handleDeleteProblem(id)}
                              />
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={4}
                          className="border p-4 text-center text-gray-500"
                        >
                          ไม่พบรายการ
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="flex justify-end space-x-4 border-t pt-6">
            {problemDetails.length > 0 && (
              <button
                type="submit"
                disabled={isLoading}
                className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {isLoading
                  ? "กำลังบันทึก..."
                  : isEditMode
                    ? "บันทึกการเปลี่ยนแปลง"
                    : "บันทึก"}
              </button>
            )}
            {/* <button
              type="button"
              onClick={handleCancel}
              className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
            >
              ยกเลิก
            </button> */}
            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
            >
              ย้อนกลับ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
