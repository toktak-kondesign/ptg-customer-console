"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { FiPlus, FiX, FiEdit, FiEdit2 } from "react-icons/fi";

import callApi, { API_BASE_URL } from "@/services/api";
import Swal from "sweetalert2";
import { showApiErrorAlert } from "@/utils/errorHandler";
import LoadingScreen from "@/components/common/LoadingScreen";
interface WorkItem {
  id: string;
  running_no?: number;
  categoryId: string;
  categoryName: string;
  detail: string;
  images: (File | string)[];
  progress: string;
  unit: string;
  qty: string;

  deleteFile?: string[];
  isEdit?: boolean;
}
interface DailyWorkRecord {
  running_no: number;
  work_id: string;
  serviceReq_id: string;
  project_id: number;
  weather: number;
  preOperation_image: string;
  work_type: number;
  work_date: string;
  work_time: any;
  supplier_id: any;
  work_status: number;
  company_id: string;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
  ticket_no: string;
  estimate_start_time: string;
  estimate_end_time: string;
  estimate_work_time: string;
  Projectinformation: Projectinformation;
  technicians: Technician[];
  workRecordsList?: WorkRecordsList[];
}

interface WorkRecordsList {
  afterWork_image: File[]; // อาร์เรย์ของไฟล์รูปภาพ
  afterWork_image_array: string[]; // ปกติเป็นอาร์เรย์ของ URL รูปภาพ (ถ้าเป็นค่าว่างใส่ string[] หรือ any[])
  cate_id: number; // ID หมวดหมู่ (เช่น 169)
  create_by: string | null; // ผู้สร้าง (จากตัวอย่างเป็น null)
  create_date: string; // วันที่สร้าง (Format: "YYYY-MM-DD HH:mm:ss")
  description: string; // รายละเอียด (เช่น "ทดสอบ")
  progress: number; // ความคืบหน้า (เช่น 50)
  running_no?: number; // ลำดับ (เช่น 18)
  units: string; // หน่วยนับ (เช่น "ตร.ม.")
  update_by: string | null; // ผู้แก้ไขล่าสุด
  update_date: string; // วันที่แก้ไขล่าสุด
  workList_id: string; // UUID ของรายการงาน
  work_id: string; // UUID ของงานหลัก
  work_qty: number; // จำนวนงาน (เช่น 15)
}

interface Projectinformation {
  running_no: number;
  project_id: string;
  project_code: string;
  project_name: string;
  address: string;
  province_id: string;
  district_id: string;
  subdistrict_id: string;
  zipcode: string;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
  is_delete: number;
  delete_date: any;
  delete_by: any;
  company_id: string;
  ref_project_id: any;
}
interface Technician {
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
  labor_costs_day: any;
  selected: boolean;
  calculateLaborHours?: CalculateLaborHours;
  calculateLaborCosts?: CalculateLaborCosts;
  actual_work_hours?: number;
  laborWork_id?: string;
  old_end_time?: string;
  salary: string;
  start_card_time: string;
  end_card_time: string;
  moneyLevel: string;
  minInLate: string;
  minOutBefor: string;
  shiftTimeIn: string;
  shiftTimeOut: string;
  staff_name?: string;
}

interface CalculateLaborHours {
  working_hours: number;
  deduction_hours: number;
  final_hours: number;
  actual_work_hours: number;
  reason: string;
}
interface CalculateLaborCosts {
  hourly_rate: number;
  total_cost: number;
}
interface ProjectApiResponse {
  serviceReq_id: string;
  ticket_no: string;
  engineerName: string;
  foremanName: string;
  problem_detail: string;
  fullAddress: string;
}

interface SelectOption {
  id: string;
  text: string;
  option?: Option;
}
interface Option {
  quantity: number;
  unit: string;
}

export default function DailyWorkRecordFormPage() {
  const router = useRouter();
  const params = useParams();
  const recordId = params?.id ? (params.id as string) : null;

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear() + 543; // Add 543 for Thai Year
    return `${day}/${month}/${year}`;
  };

  const timeToMinutes = (timeStr: string) => {
    if (!timeStr) return 0;
    const [hours, minutes] = timeStr.replace(".", ":").split(":").map(Number);
    return hours * 60 + minutes;
  };

  const [errors, setErrors] = useState<{
    workers?: string;
  }>({});

  const [workItemErrors, setWorkItemErrors] = useState<{
    currentCategory?: string;
    currentDetail?: string;
    quantity?: string;
  }>({});

  // States
  const [date, setDate] = useState<string>("");
  const [workers, setWorkers] = useState<Technician[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedWeather, setSelectedWeather] = useState("");
  const [selectedWorkers, setSelectedWorkers] = useState<number[]>([]);
  const [selectAllWorkers, setSelectAllWorkers] = useState(false);
  const [workItems, setWorkItems] = useState<WorkItem[]>([]);
  const [currentCategory, setCurrentCategory] = useState("");
  const [currentDeleteFile, setCurrentDeleteFile] = useState<string[]>([]);

  const [currentDetail, setCurrentDetail] = useState("");
  const [currentImages, setCurrentImages] = useState<(File | string)[]>([]);
  const [currentProgress, setCurrentProgress] = useState("0");
  const [currentQuantity, setCurrentQuantity] = useState("");
  const [workRecordsListDelete, setWorkRecordsListDelete] = useState<number[]>(
    [],
  );
  const [currentUnit, setCurrentUnit] = useState("");
  const [projects, setProjects] = useState<ProjectApiResponse[]>([]);
  const [selectedRepairId, setSelectedRepairId] = useState<string>("");
  const [workCategories, setWorkCategories] = useState<SelectOption[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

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

  const [workTimes, setWorkTimes] = useState({
    estimate_start_time: "", // Format "HH:mm"
    estimate_end_time: "", // Format "HH:mm"
    estimate_work_time: "", // Calculated result
  });

  const units = [
    { id: "1", name: "ตารางเมตร (ตร.ม.)", abbr: "ตร.ม.", type: "area" },
    { id: "2", name: "เมตร (ม.)", abbr: "ม.", type: "length" },
    { id: "3", name: "ลูกบาศก์เมตร (ลบ.ม.)", abbr: "ลบ.ม.", type: "volume" },
    { id: "4", name: "จุด", abbr: "จุด", type: "count" },
    { id: "5", name: "ชุด", abbr: "ชุด", type: "set" },
    { id: "6", name: "อัน", abbr: "อัน", type: "piece" },
    { id: "7", name: "แผ่น", abbr: "แผ่น", type: "piece" },
    { id: "8", name: "ต้น", abbr: "ต้น", type: "count" },
    { id: "9", name: "กิโลกรัม (กก.)", abbr: "กก.", type: "weight" },
    { id: "10", name: "ตัน", abbr: "ตัน", type: "weight" },
    { id: "11", name: "ลิตร (ล.)", abbr: "ล.", type: "volume" },
    { id: "12", name: "ถุง", abbr: "ถุง", type: "package" },
    { id: "13", name: "กระสอบ", abbr: "กระสอบ", type: "package" },
    { id: "14", name: "เส้น", abbr: "เส้น", type: "count" },
    { id: "15", name: "งาน", abbr: "งาน", type: "task" },
  ];

  const toggleWorkerSelection = (workerId: number) => {
    const isUnselecting = selectedWorkers.includes(workerId);

    // 1. Calculate the New Selection First
    const nextSelection = isUnselecting
      ? selectedWorkers.filter((id) => id !== workerId)
      : [...selectedWorkers, workerId];

    // 2. Batch State Updates
    setSelectedWorkers(nextSelection);
    setSelectAllWorkers(nextSelection.length === workers.length);

    // 3. Update Worker Data
    setWorkers((prevWorkers) =>
      prevWorkers.map((worker) => {
        if (worker.running_no !== workerId) return worker;

        if (isUnselecting) {
          return {
            ...worker,
            end_time: worker.old_end_time ?? "",
            actual_work_hours: 0,
            labor_costs_day: "",
          };
        } else {
          // Restore and calculate
          const restoreTime = worker.old_end_time || "";
          return calculateWorkerMetrics(worker, undefined, restoreTime);
        }
      }),
    );
  };

  const handleSelectAllWorkers = () => {
    if (selectAllWorkers) {
      // Uncheck All -> ล้างค่าเป็นว่างทั้งหมด
      setSelectedWorkers([]);
      setSelectAllWorkers(false);

      setWorkers((prevWorkers) =>
        prevWorkers.map((worker) => ({
          ...worker,
          end_time: worker.old_end_time ?? "",
          actual_work_hours: 0, // ล้างชั่วโมง
          labor_costs_day: "", // ล้างค่าแรง
        })),
      );
    } else {
      // Check All -> ดึงค่าเดิมกลับมาคำนวณ
      setSelectedWorkers(workers.map((w) => w.running_no));
      setSelectAllWorkers(true);

      setWorkers((prevWorkers) =>
        prevWorkers.map((worker) => {
          const restoreTime = worker.old_end_time || "";
          return calculateWorkerMetrics(worker, undefined, restoreTime);
        }),
      );
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setCurrentImages((prev) => [...prev, ...filesArray]);
    }
    e.target.value = "";
  };

  const removeImage = (imgIndex: number) => {
    const imageToRemove = currentImages[imgIndex];
    // เก็บชื่อไฟล์ ถ้าเป็นรูปจาก server
    if (typeof imageToRemove === "string") {
      const fileName = imageToRemove.split("/").pop() ?? "";
      if (fileName) {
        setCurrentDeleteFile((prev) => [...prev, fileName]);
      }
    }
    // ลบออกจาก preview
    setCurrentImages((prev) => prev.filter((_, i) => i !== imgIndex));
  };

  const validateWorkBeforeAddWorkItem = (): boolean => {
    const newErrors: {
      currentCategory?: string;
      currentDetail?: string;
      quantity?: string;
    } = {};
    let isValid = true;

    if (!currentDetail) {
      newErrors.currentDetail = "กรุณากรอกรายละเอียดการปฏิบัติงาน";
      isValid = false;
    }

    setWorkItemErrors(newErrors);
    return isValid;
  };
  const handleAddWorkItem = () => {
    const validate = validateWorkBeforeAddWorkItem();
    if (!validate) return;
    const oldItem = workItems.find((i) => i.id === editingId);
    const isEditMode = oldItem?.running_no != null;
    const newItem: WorkItem = {
      id: editingId ?? Math.random().toString(36).substr(2, 9),
      running_no: oldItem?.running_no,
      categoryId: currentCategory,
      categoryName:
        workCategories.find((c) => c.id === currentCategory)?.text || "",
      detail: currentDetail,
      qty: currentQuantity,
      unit: currentUnit,
      progress: currentProgress,
      images: currentImages,
      deleteFile:
        currentDeleteFile.length > 0
          ? [...(oldItem?.deleteFile ?? []), ...currentDeleteFile]
          : oldItem?.deleteFile,
      isEdit: isEditMode,
    };
    if (editingId) {
      setWorkItems((prev) =>
        prev.map((item) => (item.id === editingId ? newItem : item)),
      );
    } else {
      setWorkItems((prev) => [...prev, newItem]);
    }
    clearWorkItemForm();
    setCurrentDeleteFile([]);
  };
  const clearWorkItemForm = () => {
    setCurrentCategory("");
    setCurrentQuantity("");
    setCurrentUnit("");
    setCurrentDetail("");
    setCurrentProgress("0");
    setCurrentImages([]);
    setCurrentDeleteFile([]);
    setEditingId(null);
  };

  const handleRemoveWorkItem = (itemId: string) => {
    const itemToDelete = workItems.find((item) => item.id === itemId);

    const runningNo = itemToDelete?.running_no;

    if (runningNo != null) {
      setWorkRecordsListDelete((prev) => [...prev, runningNo]);
    }

    setWorkItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const validateWorkBeforeSubmit = (): boolean => {
    const newErrors: { project?: string; repair?: string; workers?: string } =
      {};
    let isValid = true;
    if (workItems.length === 0) {
      Swal.fire({
        title: "แจ้งเตือน",
        text: "กรุณาเพิ่มรายการปฏิบัติงานอย่างน้อย 1 รายการ",
        icon: "warning",
        confirmButtonText: "ตกลง",
        confirmButtonColor: "#3085d6", // Optional: Custom button color
      });
      isValid = false;
    }
    if (!selectedWorkers || selectedWorkers.length === 0) {
      newErrors.workers = "กรุณาเลือกชุดช่างที่มาปฏิบัติงาน";
      isValid = false;
    }
    setErrors(newErrors);
    return isValid;
  };

  const appendTechniciansData = (formData: FormData) => {
    selectedWorkers.forEach((id, index) => {
      const worker = workers.find((w) => w.running_no === id);
      if (!worker) return;
      const prefix = `technicians[${index}]`;
      const append = (key: string, value: any) => {
        formData.append(`${prefix}[${key}]`, String(value ?? ""));
      };
      append("user_id", worker.running_no);
      append("labor_costs", worker.labor_costs || "0");
      append("start_time", worker.start_time);
      append("end_time", worker.end_time); // This uses your calculated end_time
      append("start_ot_time", worker.start_ot_time);
      append("end_ot_time", worker.end_ot_time);
      append("working_hours", worker.actual_work_hours || "0");
      append("labor_costs_day", worker.labor_costs_day);
      append("laborWork_id", worker.laborWork_id);

      append("salary", worker.salary);
      append("start_card_time", worker.start_card_time);
      append("end_card_time", worker.end_card_time);
      append("moneyLevel", worker.moneyLevel);
      append("minInLate", worker.minInLate);
      append("minOutBefor", worker.minOutBefor);
    });
  };

  const appendWorkItemsData = (formData: FormData) => {
    workItems.forEach((item, index) => {
      const prefix = `workRecordsList[${index}]`;
      formData.append(`${prefix}[cate_id]`, item.categoryId);
      formData.append(`${prefix}[progress]`, item.progress);
      formData.append(`${prefix}[description]`, item.detail);
      formData.append(`${prefix}[units]`, item.unit ?? "");
      formData.append(`${prefix}[work_qty]`, item.qty ?? "");

      // -------------------
      // กรณีแก้ไขรายการเดิม
      // -------------------

      if (item.running_no != null) {
        formData.append(`${prefix}[running_no]`, String(item.running_no));
      }

      if (item.isEdit === true) {
        formData.append(`${prefix}[isEdit]`, "1");
      }

      // -------------------
      // delete file
      // -------------------

      if (item.deleteFile && item.deleteFile.length > 0) {
        formData.append(`${prefix}[deleteFile]`, item.deleteFile.join(","));
      }

      // -------------------
      // upload file ใหม่
      // -------------------

      if (Array.isArray(item.images) && item.images.length > 0) {
        item.images.forEach((image, imgIndex) => {
          if (image instanceof File) {
            formData.append(`file-${index}[${imgIndex}]`, image);
          }
        });
      }
    });
  };

  const handleSubmit = async () => {
    if (!validateWorkBeforeSubmit()) return;
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append("weather", selectedWeather);
      if (workRecordsListDelete.length > 0) {
        formData.append(
          "workRecordsListDelete",
          workRecordsListDelete.join(","),
        );
      }

      appendTechniciansData(formData);
      appendWorkItemsData(formData);

      const url = `${API_BASE_URL}/v1/daily-work-record/updatework/${recordId}`;
      const response = await callApi<any>(url, "POST", formData);
      if (response) {
        await Swal.fire({
          title: "สำเร็จ!",
          text: "บันทึกปิดงานเรียบร้อยแล้ว",
          icon: "success",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        });
        router.push("/daily-work-record");
      }
    } catch (error: any) {
      showApiErrorAlert(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    if (confirm("คุณต้องการยกเลิกการบันทึกหรือไม่?")) {
      router.push("/daily-work-record");
    }
  };

  const loadProjectOptions = () => {
    callApi<ProjectApiResponse[]>(
      `${API_BASE_URL}/v1/select/serviceReq-daily-work`,
      "POST",
      {
        search: "", // Empty search to get initial list
        length: "-1",
      },
    ).then((data) => {
      setProjects(data);
    });
  };

  useEffect(() => {
    const fetchEditData = async () => {
      if (!recordId) return;
      try {
        setIsLoading(true);
        const data = await callApi<DailyWorkRecord>(
          `${API_BASE_URL}/v1/daily-work-record/view/${recordId}`,
          "GET",
        );
        setIsLoading(false);
        console.log("Edit Data:", data);
        if (data) {
          if (data.serviceReq_id) {
            setSelectedRepairId(data.serviceReq_id);
            loadType(data.serviceReq_id);
          }
          setDate(formatDate(data.work_date));
          setSelectedWeather(String(data.weather));

          setWorkTimes({
            estimate_start_time: formatTimeInput(data?.estimate_start_time), // Format "HH:mm"
            estimate_end_time: formatTimeInput(data?.estimate_end_time), // Format "HH:mm"
            estimate_work_time: data?.estimate_work_time, // Calculated result
          });

          if (data.workRecordsList && Array.isArray(data.workRecordsList)) {
            const mappedItems: WorkItem[] = data.workRecordsList.map(
              (record: WorkRecordsList) => ({
                running_no: record.running_no,
                id: record.workList_id,
                categoryId: String(record.cate_id),
                categoryName: "", // This field isn't in WorkRecordsList; set a default or look it up
                detail: record.description || "",
                images: Array.isArray(record.afterWork_image_array)
                  ? record.afterWork_image_array
                  : record.afterWork_image_array
                    ? [record.afterWork_image_array]
                    : [],
                progress: String(record.progress), // Convert number to string
                unit: record.units,
                qty: String(record.work_qty), // Convert number to string
              }),
            );

            setWorkItems(mappedItems);
          }

          if (data.technicians && Array.isArray(data.technicians)) {
            const calculatedWorkers = data.technicians.map((tech) => {
              const safeEndTime = tech.end_time ? tech.end_time : "";
              const safeStartTime = tech.start_time ? tech.start_time : "";

              const techWithClone = {
                ...tech,
                actual_work_hours: Number(tech.working_hours) || 0,
                end_time: safeEndTime, // ค่าที่จะถูกใช้ใน Input และการคำนวณ
                start_time: safeStartTime,
                old_end_time: safeEndTime, // ค่าสำรอง (เผื่อต้องการ Revert หรือเช็คว่าเดิมมีค่าไหม)
              };
              if (tech.selected) {
                return calculateWorkerMetrics(techWithClone);
              }
              return techWithClone;
            });

            setWorkers(calculatedWorkers);
            const workerIds = calculatedWorkers.map((tech) => tech.running_no);

            setSelectedWorkers(workerIds);
            if (
              workerIds.length === calculatedWorkers.length &&
              calculatedWorkers.length > 0
            ) {
              setSelectAllWorkers(true);
            }
          }
        }
      } catch (error) {
        setIsLoading(false);
        console.error("Error loading edit data:", error);
      }
    };
    console.log("Fetching data for record ID:", recordId);
    loadProjectOptions();
    fetchEditData();
  }, [recordId]);

  const currentServiceReq = projects.find(
    (p) => p.serviceReq_id === selectedRepairId,
  );

  const calculateWorkerMetrics = (
    worker: Technician,
    newStartTime?: string,
    newEndTime?: string,
  ) => {
    const targetStartTime = newStartTime ?? worker.start_time ?? "";
    const targetEndTime = newEndTime ?? worker.end_time ?? "";

    const standardStartTimeStr = worker?.shiftTimeIn || "08:00";
    const standardEndTimeStr = worker?.shiftTimeOut || "17:00";
    const stdStartMin = timeToMinutes(standardStartTimeStr) ?? 480;
    const stdEndMin = timeToMinutes(standardEndTimeStr) ?? 1020;

    const shiftStandardHours =
      Math.max(0, (stdEndMin - stdStartMin) / 60 - 1) || 0;

    const rawStartMin = timeToMinutes(targetStartTime);
    const rawEndMin = timeToMinutes(targetEndTime);
    const dailyWage = parseFloat(worker?.labor_costs) || 0;

    const hourlyRate =
      shiftStandardHours > 0 ? dailyWage / shiftStandardHours : 0;

    const lunchStartMin = 720;
    const lunchEndMin = 780;

    let totalWorkedHours = 0; // ตัวเลขที่จะเอาไปคำนวณเงิน
    let actualWorkHours = 0; // ตัวเลขที่จะส่งกลับไปบันทึก (เป็น Number เสมอ)

    if (rawStartMin !== null && rawEndMin !== null && targetEndTime.trim()) {
      let netDurationMinutes = Math.max(0, rawEndMin - rawStartMin);

      // หักพักเที่ยง (Logic เดิม)
      if (rawStartMin < lunchStartMin && rawEndMin > lunchEndMin) {
        netDurationMinutes -= 60;
      } else if (
        rawStartMin < lunchStartMin &&
        rawEndMin > lunchStartMin &&
        rawEndMin <= lunchEndMin
      ) {
        netDurationMinutes -= rawEndMin - lunchStartMin;
      } else if (
        rawStartMin >= lunchStartMin &&
        rawStartMin < lunchEndMin &&
        rawEndMin > lunchEndMin
      ) {
        netDurationMinutes -= lunchEndMin - rawStartMin;
      }

      if (netDurationMinutes > 0) {
        if (netDurationMinutes < 30) {
          // --- ไม่ถึง 30 นาที: บันทึกเป็นทศนิยมตามนาทีจริง (0.01 - 0.29) ---
          totalWorkedHours = 0;
          actualWorkHours = netDurationMinutes / 100; // เช่น 25 นาที -> 0.25
        } else {
          // --- 30 นาทีขึ้นไป: ปัดเศษเป็นชั่วโมงเต็ม ---
          const hours = Math.floor(netDurationMinutes / 60);
          const mins = netDurationMinutes % 60;
          let calculatedHours = mins >= 30 ? hours + 1 : hours;

          totalWorkedHours = Math.min(shiftStandardHours, calculatedHours);
          actualWorkHours = totalWorkedHours;
        }
      }
    }

    let newTotalCost = totalWorkedHours * hourlyRate;
    if (newTotalCost > dailyWage) newTotalCost = dailyWage;

    return {
      ...worker,
      start_time: targetStartTime,
      end_time: targetEndTime,
      // ส่งกลับเป็น String หรือ Number ตาม Interface เดิมของคุณ
      // (ถ้าเดิมเป็น String ให้เติม .toFixed(2) ต่อท้าย actualWorkHours)
      actual_work_hours: actualWorkHours,
      working_hours: actualWorkHours.toFixed(2),
      labor_costs_day: (newTotalCost || 0).toFixed(2),
    };
  };

  const handleWorkerTimeChange = (
    workerId: number,
    field: "start_time" | "end_time",
    newValue: string,
  ) => {
    setWorkers((prevWorkers) =>
      prevWorkers.map((worker) => {
        if (worker.running_no !== workerId) return worker;
        if (field === "start_time") {
          return calculateWorkerMetrics(worker, newValue, worker.end_time);
        } else {
          return calculateWorkerMetrics(worker, worker.start_time, newValue);
        }
      }),
    );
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
      // Add this catch block
      .catch((error) => {
        // Check how your callApi returns errors.
        // Common patterns are error.status or error.response.status
        if (error.status === 404 || error?.response?.status === 404) {
          setWorkCategories([]);
        } else {
          // Optional: Handle other errors (e.g., console.error(error))
          console.error("Failed to load types:", error);
        }
      });
  };

  const formatTimeInput = (value: string | null | undefined) => {
    // 1. Properly return on null, undefined, or empty string
    if (!value) return "";

    // 2. Strip non-digits and limit to 4 characters
    const v = value.replace(/\D/g, "").slice(0, 4);

    // 3. Format as HH:mm if we have enough digits
    if (v.length >= 4) {
      return `${v.slice(0, 2)}:${v.slice(2, 4)}`;
    }

    return v;
  };

  // 2. Helper function to validate time on Blur (The Fixer)
  const validateAndFixTime = (timeString: string) => {
    if (!timeString) return "";

    // Split by colon or just take raw digits
    const clean = timeString.replace(":", "");

    // If user typed 1 digit (e.g. "9") -> "09:00"
    // If user typed 3 digits (e.g. "930") -> "09:30"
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

  const handleQuantityChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ): void => {
    const value = e.target.value;
    setCurrentQuantity(value);
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  const handleEditWorkItem = (item: WorkItem) => {
    // 1. นำข้อมูลจาก item กลับเข้าสู่ State ของฟอร์ม
    setCurrentCategory(item.categoryId);
    setCurrentQuantity(item.qty);
    setCurrentUnit(item.unit);
    setCurrentDetail(item.detail);
    setCurrentProgress(item.progress);
    setCurrentImages(item.images); // กรณีเป็น File object

    // 2. เก็บ ID ไว้เพื่อให้รู้ว่าตอนนี้อยู่ในโหมด "แก้ไข"
    setEditingId(item.id);

    setCurrentDeleteFile(item.deleteFile ?? []);

    // 3. (Optional) Scroll กลับขึ้นไปที่ฟอร์มเพื่อให้ผู้ใช้เห็น
    window.scrollTo({ top: 950, behavior: "smooth" });
  };

  console.log("WORK ITEMS ::: ", workItems);

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="แก้ไขบันทึกปิดงาน"
        pageName={[
          "งานซ่อมอาคารและก่อสร้าง",
          "บันทึกการปฎิบัติงานประจำวัน",
          "ช่างบันทึกส่งงานการปฏิบัติงาน",
        ]}
        paths={["", "/daily-work-record", "/daily-work-record/form"]}
      />

      <div className="mt-6 rounded-lg bg-white p-6 shadow-sm dark:bg-gray-800">
        <div className="space-y-6">
          {/* 1. วันที่ */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              วันที่
            </label>
            <input
              type="text"
              value={date}
              readOnly
              className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-2xl"
            />
          </div>

          {currentServiceReq && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                เลขที่ใบแจ้งซ่อม <span className="text-red-500">*</span>
              </label>

              {/* ค้นหาข้อมูล Repair ที่ตรงกับ ID ที่เลือก */}

              <input
                type="text"
                readOnly // ใช้ readOnly แทน disabled เพื่อให้ก๊อปปี้ข้อความได้แต่แก้ไม่ได้
                value={`${currentServiceReq.ticket_no} | ${currentServiceReq.problem_detail}`}
                className="w-full cursor-default rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-600 outline-none"
              />
            </div>
          )}

          {/* 3. สถานที่หน่วยงาน */}
          {currentServiceReq && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                สถานที่หน่วยงาน
              </label>
              <input
                type="text"
                value={currentServiceReq.fullAddress || ""}
                readOnly
                className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
              />
            </div>
          )}

          {/* 4. วิศวกร (Comes from Selected Ticket) */}
          {currentServiceReq && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                วิศวกร
              </label>
              <input
                type="text"
                // Use currentServiceReq, not index [0]
                value={currentServiceReq?.engineerName || ""}
                readOnly
                className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
              />
            </div>
          )}

          {/* 5. หัวหน้างาน (Comes from Selected Ticket) */}
          {currentServiceReq && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                หัวหน้างาน
              </label>
              <input
                type="text"
                // Use currentServiceReq, not index [0]
                value={currentServiceReq?.foremanName || ""}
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
            <div className="grid grid-cols-4 gap-4">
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
                เวลาปฏิบัติงานเริ่มต้น
              </label>
              <div className="flex h-[40px] overflow-hidden rounded-md border border-gray-300 focus-within:ring-1 focus-within:ring-blue-500">
                <div className="basis-4/5">
                  {" "}
                  {/* 80% Area */}
                  <input
                    type="text" // เปลี่ยนเป็น text เพื่อคุม format เอง
                    readOnly
                    name="estimate_start_time"
                    maxLength={5} // HH:mm คือ 5 ตัวอักษร
                    placeholder="HH:mm"
                    className="h-full w-full border-none bg-white px-3 text-sm outline-none focus:ring-0 focus-visible:ring-0"
                    value={workTimes.estimate_start_time || ""}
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
                    readOnly
                    maxLength={5}
                    placeholder="HH:mm"
                    className="h-full w-full border-none bg-white px-3 text-sm outline-none focus:ring-0 focus-visible:ring-0"
                    value={workTimes.estimate_end_time || ""}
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
                    value={workTimes.estimate_work_time || ""}
                  />
                </div>
                <div className="flex basis-1/5 items-center justify-center border-l border-gray-200 bg-gray-100 text-xs font-bold text-gray-500">
                  ชม.
                </div>
              </div>
            </div>
          </div>

          {/* 7. รายการชุดช่าง */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              รายการชุดช่างที่เลือกมาปฏิบัติงาน{" "}
              <span className="text-red-500">*</span>
            </label>
            <div
              className={`overflow-x-auto rounded-md border ${
                errors.workers ? "border-red-500" : "border-gray-300"
              }`}
            >
              <table className="min-w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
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
                  {workers.map((worker: Technician, index: number) => (
                    <tr
                      key={worker.running_no}
                      className="border-t border-gray-300 hover:bg-gray-50"
                    >
                      <td className="border-r border-gray-300 px-2 py-2 text-center">
                        {index + 1}
                      </td>
                      <td className="border-r border-gray-300 px-4 py-2">
                        {worker.staff_name}
                      </td>
                      <td className="border-r border-gray-300 px-2 py-2 text-center">
                        {worker.labor_costs}
                      </td>
                      <td className="border-r border-gray-300 px-2 py-2 text-center">
                        {selectedWorkers.includes(worker.running_no) ? (
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="HH:mm"
                            maxLength={5}
                            value={formatTimeInput(worker.start_time || "")}
                            onChange={(e) => {
                              const maskedValue = formatTimeInput(
                                e.target.value,
                              );
                              handleWorkerTimeChange(
                                worker.running_no,
                                "start_time",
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
                                  "start_time",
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
                        {selectedWorkers.includes(worker.running_no) ? (
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="HH:mm"
                            maxLength={5} // Max length including colons (e.g. 12:30)
                            value={formatTimeInput(worker.end_time || "")}
                            onChange={(e) => {
                              const maskedValue = formatTimeInput(
                                e.target.value,
                              );
                              handleWorkerTimeChange(
                                worker.running_no,
                                "end_time",
                                maskedValue,
                              );
                            }}
                            onBlur={(e) => {
                              // Fix invalid numbers when user leaves the box
                              const fixedValue = validateAndFixTime(
                                e.target.value,
                              );
                              if (fixedValue !== e.target.value) {
                                handleWorkerTimeChange(
                                  worker.running_no,
                                  "end_time",
                                  fixedValue,
                                );
                              }
                            }}
                            className="mx-auto block w-[110px] rounded border border-blue-400 bg-white px-1 py-1 text-center text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          />
                        ) : (
                          <span>{formatTimeInput(worker.end_time)}</span>
                        )}
                      </td>
                      <td className="border-r border-gray-300 px-2 py-2 text-center">
                        {worker.start_ot_time}
                      </td>
                      <td className="border-r border-gray-300 px-2 py-2 text-center">
                        {worker.end_ot_time}
                      </td>
                      <td className="border-r border-gray-300 px-2 py-2 text-center">
                        {worker.actual_work_hours &&
                        worker.actual_work_hours > 0 &&
                        worker.actual_work_hours < 0.3
                          ? parseInt(
                              worker?.actual_work_hours
                                .toFixed(2)
                                .replace("0.", ""),
                            ) + " นาที"
                          : worker.actual_work_hours}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {worker.labor_costs_day}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {errors.workers && (
              <p className="mt-1 text-xs text-red-500">{errors.workers}</p>
            )}
          </div>

          {/* 8. เพิ่มรายการปฏิบัติงาน */}
          <div className="rounded-lg border-2 border-dashed border-blue-300 bg-blue-50 p-6">
            <h3 className="mb-4 text-lg font-medium text-gray-800">
              {editingId ? "แก้ไข" : "เพิ่ม"}รายการปฏิบัติงาน
            </h3>

            <div className="space-y-4">
              {/* เลือกหมวดงาน */}
              <div className="grid grid-cols-[2fr_1fr_1fr] gap-4">
                <div className="">
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    หมวดการปฏิบัติงาน
                  </label>
                  <select
                    value={currentCategory}
                    onChange={(e) => {
                      const selectedId = e.target.value;
                      const selectedCat = workCategories.find(
                        (p) => parseInt(p.id) === parseInt(selectedId),
                      );
                      setCurrentCategory(selectedId);
                      // 2. อัปเดต Max Quantity และ Unit (ใช้ค่า Default ถ้าหาไม่เจอ)
                      // setCurrentQuantity(
                      //   parseFloat(currentQuantity) > maxQuantity
                      //     ? maxQuantity.toString()
                      //     : currentQuantity.toString(),
                      // );
                      // setMaxQuantity(selectedCat?.option?.quantity ?? 99999);
                      setCurrentUnit(selectedCat?.option?.unit ?? "");
                      // 3. ล้าง Error ถ้ามี
                      if (workItemErrors.currentCategory) {
                        setWorkItemErrors((prev) => ({
                          ...prev,
                          currentCategory: undefined,
                        }));
                      }
                    }}
                    className={`w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none ${
                      workItemErrors.currentCategory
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
                  {workItemErrors.currentCategory && (
                    <p className="mt-1 text-xs text-red-500">
                      {workItemErrors.currentCategory}
                    </p>
                  )}
                </div>
                <div className="">
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    ปริมาณงานที่ทำได้จริง
                  </label>
                  <input
                    type="number"
                    value={currentQuantity}
                    onChange={handleQuantityChange}
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                    placeholder="กรอกปริมาณงานที่ทำได้จริง"
                    min={0}
                    // max={maxQuantity}
                  />
                  {workItemErrors.quantity && (
                    <span className="text-xs text-red-500">
                      {workItemErrors.quantity}
                    </span>
                  )}
                </div>
                <div className="">
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    หน่วย
                  </label>
                  <input
                    type="text"
                    value={currentUnit}
                    readOnly={true}
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                    placeholder="หน่วย"
                  />
                </div>
              </div>
              {/* รายละเอียดการปฏิบัติงาน */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  รายละเอียดการปฏิบัติงาน{" "}
                  <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={currentDetail}
                  onChange={(e) => {
                    setCurrentDetail(e.target.value);
                    if (workItemErrors.currentDetail) {
                      setWorkItemErrors((prev) => ({
                        ...prev,
                        currentDetail: undefined,
                      }));
                    }
                  }}
                  rows={5}
                  placeholder="ระบุรายละเอียดการปฏิบัติงาน, ข้อสังเกต, หรือหมายเหตุ..."
                  className={`w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ${
                    workItemErrors.currentDetail
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 focus:border-blue-500"
                  }`}
                />
                {workItemErrors.currentDetail && (
                  <p className="mt-1 text-xs text-red-500">
                    {workItemErrors.currentDetail}
                  </p>
                )}
              </div>

              {/* ความคืบหน้างาน (Progress Bar) */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  ความคืบหน้างาน (%)
                </label>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600"></span>
                    <span className="text-2xl font-bold text-blue-600">
                      {currentProgress}%
                    </span>
                  </div>

                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-600 transition-all duration-300"
                      style={{ width: `${currentProgress}%` }}
                    ></div>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={currentProgress}
                    onChange={(e) => setCurrentProgress(e.target.value)}
                    className="w-full cursor-pointer accent-blue-600"
                    style={{
                      background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${currentProgress}%, #e5e7eb ${currentProgress}%, #e5e7eb 100%)`,
                    }}
                  />

                  <div className="flex gap-2">
                    {[0, 25, 50, 75, 100].map((percentage) => (
                      <button
                        key={percentage}
                        type="button"
                        onClick={() =>
                          setCurrentProgress(percentage.toString())
                        }
                        className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                          currentProgress === percentage.toString()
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

              {/* รูปภาพประกอบ */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  รูปภาพประกอบการปฏิบัติงาน
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                />
                {currentImages.length > 0 && (
                  <div className="mt-3 grid grid-cols-4 gap-3">
                    {currentImages.map((file, index) => (
                      <div key={index} className="relative">
                        <img
                          // แก้ตรงนี้: ถ้าเป็น File ให้สร้าง ObjectURL ถ้าเป็น string (จาก API) ให้ใช้ค่าเดิม
                          src={
                            file instanceof File
                              ? URL.createObjectURL(file)
                              : typeof file === "string"
                                ? file
                                : ""
                          }
                          alt={`Preview ${index + 1}`}
                          className="h-24 w-full rounded-md object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute -top-2 -right-2 rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                        >
                          <FiX className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ปุ่มเพิ่มรายการ */}
              <div className="flex justify-end gap-2">
                {/* 1. เพิ่มปุ่มยกเลิก (แสดงเฉพาะตอนแก้ไข) */}
                {editingId && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline" // หรือสีเทา
                    onClick={clearWorkItemForm} // ฟังก์ชันที่เราสร้างไว้ล้างค่าฟอร์ม
                    className="flex items-center gap-2"
                  >
                    <FiX className="h-4 w-4" />
                    ยกเลิก
                  </Button>
                )}

                {/* 2. ปุ่มหลัก (เปลี่ยนตามสถานะ editingId) */}
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={handleAddWorkItem}
                  className="flex items-center gap-2"
                >
                  {/* เปลี่ยน Icon */}
                  {editingId ? (
                    <FiEdit2 className="h-4 w-4" /> // หรือใช้ FiCheck
                  ) : (
                    <FiPlus className="h-4 w-4" />
                  )}

                  {/* เปลี่ยนข้อความ */}
                  {editingId ? "บันทึกการแก้ไข" : "เพิ่มรายการปฏิบัติงาน"}
                </Button>
              </div>
            </div>
          </div>

          {/* 9. รายการปฏิบัติงานที่บันทึกแล้ว */}

          {workItems.length > 0 && (
            <div>
              <h3 className="mb-4 text-lg font-medium text-gray-800">
                รายการปฏิบัติงานที่บันทึก ({workItems.length} รายการ)
              </h3>
              <div className="space-y-4">
                {workItems.map((item, index) => (
                  <div
                    key={item.id}
                    className="relative rounded-lg border border-gray-300 bg-white p-4 shadow-sm"
                  >
                    <div className="absolute top-3 right-3 z-10 flex gap-2">
                      {" "}
                      <button
                        type="button"
                        onClick={() => handleEditWorkItem(item)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-yellow-100 text-yellow-600 transition-colors hover:bg-yellow-200"
                        title="แก้ไขรายการ"
                      >
                        <FiEdit className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveWorkItem(item.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-600 transition-colors hover:bg-red-200"
                        title="ลบรายการนี้"
                      >
                        <FiX className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mr-8">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800">
                          รายการที่ {index + 1}
                        </span>
                        <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
                          ความคืบหน้า {item.progress}%
                        </span>
                      </div>

                      <h4 className="mb-2 font-medium text-gray-900">
                        {
                          workCategories.find(
                            (option) =>
                              String(option.id) === String(item.categoryId),
                          )?.text
                        }
                      </h4>
                      <p className="mb-3 text-sm whitespace-pre-wrap text-gray-700">
                        {item.detail}
                      </p>

                      {Array.isArray(item.images) && item.images.length > 0 && (
                        <div>
                          <p className="mb-2 text-sm font-medium text-gray-700">
                            รูปภาพประกอบ ({item.images.length} รูป)
                          </p>
                          <div className="grid grid-cols-6 gap-2">
                            {item.images.map((file, imgIndex) => {
                              // ตรวจสอบที่มาของรูปภาพ
                              const isFromServer = typeof file === "string";
                              const imageSrc = isFromServer
                                ? file
                                : URL.createObjectURL(file);
                              return (
                                <img
                                  key={imgIndex}
                                  src={imageSrc}
                                  alt="Preview"
                                  className="h-20 w-full rounded-md object-cover"
                                />
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. ปุ่มบันทึกและยกเลิก */}
          <div className="flex justify-end gap-3 border-t border-gray-200 pt-6">
            <Button
              type="button"
              size="md"
              variant="primary"
              disabled={isLoading}
              onClick={handleSubmit}
              className="primary-root px-2 py-2"
            >
              บันทึก
            </Button>
            <Button
              type="button"
              size="md"
              onClick={handleCancel}
              className="flex items-center rounded-lg border bg-red-800 px-2 py-2 text-sm font-medium text-white transition hover:bg-red-700"
            >
              ยกเลิก
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
