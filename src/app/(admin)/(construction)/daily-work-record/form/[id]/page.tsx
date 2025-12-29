"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { FiPlus, FiX } from "react-icons/fi";
import callApi, { API_BASE_URL } from "@/services/api";
import Swal from "sweetalert2";
import { showApiErrorAlert } from "@/utils/errorHandler";
import LoadingScreen from "@/components/common/LoadingScreen";
interface WorkItem {
  id: string;
  categoryId: string;
  categoryName: string;
  detail: string;
  images: File[];
  progress: string;
  unit: string;
  qty: string;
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
  Projectinformation: Projectinformation;
  technicians: Technician[];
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
interface ServiceReq {
  serviceReq_id: string;
  ticket_no: string;
  engineerName: string;
  foremanName: string;
}
interface ProjectApiResponse {
  id: string;
  text: string; // Note: Your API returns 'text', not 'name'
  project_code: string;
  fullAddress: string;
  serviceReq: ServiceReq[];
}
interface SelectOption {
  id: string;
  text: string;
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
  }>({});

  // States
  const [date, setDate] = useState<string>("");
  const [workers, setWorkers] = useState<Technician[]>([]);
  const [selectedWeather, setSelectedWeather] = useState("");
  const [selectedWorkers, setSelectedWorkers] = useState<number[]>([]);
  const [selectAllWorkers, setSelectAllWorkers] = useState(false);
  const [workItems, setWorkItems] = useState<WorkItem[]>([]);
  const [currentCategory, setCurrentCategory] = useState("");
  const [currentDetail, setCurrentDetail] = useState("");
  const [currentImages, setCurrentImages] = useState<File[]>([]);
  const [currentProgress, setCurrentProgress] = useState("0");
  const [currentQuantity, setCurrentQuantity] = useState("");
  const [currentUnit, setCurrentUnit] = useState("");
  const [projects, setProjects] = useState<ProjectApiResponse[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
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

    // 1. Update Selection
    setSelectedWorkers((prev) => {
      const newSelection = isUnselecting
        ? prev.filter((id) => id !== workerId)
        : [...prev, workerId];
      setSelectAllWorkers(newSelection.length === workers.length);
      return newSelection;
    });

    // 2. Update Data
    setWorkers((prevWorkers) =>
      prevWorkers.map((worker) => {
        if (worker.running_no !== workerId) return worker;

        if (isUnselecting) {
          // --- กรณีติ๊กออก: ล้างค่าเป็นว่างทั้งหมด ---
          return {
            ...worker,
            end_time: "", // แก้ตรงนี้จาก worker.old_end_time เป็น ""
            working_hours: "",
            labor_costs_day: "",
          };
        } else {
          // --- กรณีติ๊กเลือก: ดึงค่าเดิมกลับมาคำนวณ ---
          const restoreTime = worker.old_end_time || "";
          return calculateWorkerMetrics(worker, restoreTime);
        }
      })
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
          end_time: "", // ล้างเวลา
          working_hours: "", // ล้างชั่วโมง
          labor_costs_day: "", // ล้างค่าแรง
        }))
      );
    } else {
      // Check All -> ดึงค่าเดิมกลับมาคำนวณ
      setSelectedWorkers(workers.map((w) => w.running_no));
      setSelectAllWorkers(true);

      setWorkers((prevWorkers) =>
        prevWorkers.map((worker) => {
          const restoreTime = worker.old_end_time || "";
          return calculateWorkerMetrics(worker, restoreTime);
        })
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

  const removeImage = (index: number) => {
    setCurrentImages((prev) => prev.filter((_, i) => i !== index));
  };

  const validateWorkBeforeAddWorkItem = (): boolean => {
    const newErrors: { currentCategory?: string; currentDetail?: string } = {};
    let isValid = true;
    if (!currentCategory) {
      newErrors.currentCategory = "กรุณาเลือกหมวดงาน";
      isValid = false;
    }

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

    const category = workCategories.find(
      (c) => parseInt(c.id) === parseInt(currentCategory)
    );
    console.log("handleAddWorkItem", workCategories);
    console.log("handleAddWorkItem", currentCategory, category);
    if (!category) return;

    const newWorkItem: WorkItem = {
      id: Date.now().toString(),
      categoryId: currentCategory,
      categoryName: `${category.text}`,
      detail: currentDetail,
      images: currentImages,
      progress: currentProgress,
      unit: currentUnit,
      qty: currentQuantity,
    };

    setWorkItems((prev) => [...prev, newWorkItem]);
    setCurrentCategory("");
    setCurrentDetail("");
    setCurrentImages([]);
    setCurrentProgress("0");
    setCurrentQuantity("");
    setCurrentUnit("");
  };

  const handleRemoveWorkItem = (itemId: string) => {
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
      formData.append(`${prefix}[units]`, (item as any).unit || "");
      formData.append(`${prefix}[work_qty]`, (item as any).qty || "");

      if (item.images && item.images.length > 0) {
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
      appendTechniciansData(formData);
      appendWorkItemsData(formData);
      const url = `${API_BASE_URL}/v1/daily-work-record/closingwork/${recordId}`;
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
      `${API_BASE_URL}/v1/select/project-information`,
      "POST",
      {
        search: "", // Empty search to get initial list
        length: "-1",
        include_PJserviceReq: true,
      }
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
          `${API_BASE_URL}/v1/daily-work-record/dataEdit/${recordId}`,
          "GET"
        );
        setIsLoading(false);
        console.log("Edit Data:", data);
        if (data) {
          setSelectedProjectId(data.Projectinformation.project_id);
          if (data.serviceReq_id) {
            setSelectedRepairId(data.serviceReq_id);
            loadType(data.serviceReq_id);
          }
          setDate(formatDate(data.work_date));
          setSelectedWeather(String(data.weather));
          if (data.technicians && Array.isArray(data.technicians)) {
            const calculatedWorkers = data.technicians.map((tech) => {
              const safeEndTime = tech.end_time ? tech.end_time : "";
              const safeStartTime = tech.start_time ? tech.start_time : "";

              const techWithClone = {
                ...tech,
                actual_work_hours:
                  tech.calculateLaborHours?.actual_work_hours || 0,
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
            const workerIds = calculatedWorkers
              .filter((tech) => tech.selected)
              .map((tech) => tech.running_no);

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

  const currentProject = projects.find((p) => p.id === selectedProjectId);
  const currentServiceReq = currentProject?.serviceReq.find(
    (req) => req.serviceReq_id === selectedRepairId
  );

  // const calculateWorkerMetrics = (worker: Technician, newEndTime?: string) => {
  //   // ใช้งาน worker.end_time เดิม หากไม่มี newEndTime ระบุมา
  //   const targetEndTime =
  //     newEndTime !== undefined ? newEndTime : worker.end_time;

  //   // 1. Hourly Rate 💰
  //   // ค่าแรงรายวัน / 8 ชั่วโมง
  //   const dailyWage = parseFloat(worker.labor_costs) || 0;
  //   const hourlyRate = worker.calculateLaborCosts?.hourly_rate || 0; // อัตราค่าแรงต่อชั่วโมง (อาจเป็นทศนิยม)

  //   // 2. Prepare Time Data ⏰
  //   // แปลงเวลากลางและเวลาจริงให้เป็นนาทีเพื่อใช้ในการคำนวณส่วนต่างที่แม่นยำ
  //   const standardStartMin = timeToMinutes(worker.start_time);
  //   const standardEndMin = timeToMinutes(worker.end_time);
  //   const actualStartMin = timeToMinutes(worker.start_time);
  //   const actualEndMin = timeToMinutes(targetEndTime);

  //   // ชั่วโมงทำงานมาตรฐานคือ 8 ชั่วโมง
  //   let totalWorkedHours = parseFloat(worker.working_hours) - 1 || 0;

  //   // --- Logic Conditions ---
  //   if (actualStartMin === null || actualEndMin === null) {
  //     // หากเวลาเริ่มต้นหรือสิ้นสุดขาดหายไป ให้ใช้ค่าเริ่มต้น 4 ชั่วโมง
  //     totalWorkedHours = 0;
  //   } else {
  //     // A. คำนวณนาทีที่มาสายรวมกับนาทีที่กลับก่อน
  //     let lateMinutes = 0;
  //     if (standardStartMin && actualStartMin > standardStartMin + 10) {
  //       lateMinutes = actualStartMin - standardStartMin;
  //     }

  //     let earlyMinutes = 0;
  //     if (standardEndMin && actualEndMin < standardEndMin - 10) {
  //       earlyMinutes = standardEndMin - actualEndMin;
  //     }

  //     const totalPenaltyMinutes = lateMinutes + earlyMinutes;

  //     // B. การหักเวลาตามเงื่อนไข (หน่วยเป็นชั่วโมง)
  //     let penaltyHours = 0;

  //     // หัก 1 ชั่วโมง: 10 นาที < รวม <= 60 นาที
  //     if (totalPenaltyMinutes > 10 && totalPenaltyMinutes <= 60) {
  //       penaltyHours = 1;
  //     }
  //     // หัก 2 ชั่วโมง: 60 นาที < รวม <= 120 นาที
  //     else if (totalPenaltyMinutes > 60 && totalPenaltyMinutes <= 120) {
  //       penaltyHours = 2;
  //     }
  //     // หัก 4 ชั่วโมง: รวม > 120 นาที
  //     else if (totalPenaltyMinutes > 120) {
  //       penaltyHours = 4;
  //     }

  //     // หักชั่วโมงทำงานรวม (ผลลัพธ์จะเป็นจำนวนเต็ม)
  //     totalWorkedHours -= penaltyHours;
  //   }

  //   // ชั่วโมงทำงานรวมต้องไม่ติดลบ
  //   if (totalWorkedHours < 0) totalWorkedHours = 0;

  //   // 3. Calculate Cost 💵
  //   // คำนวณค่าแรงใหม่ และใช้ Math.round() เพื่อปัดเศษให้เป็นจำนวนเต็มเท่านั้น
  //   let newTotalCost = Math.round(totalWorkedHours * hourlyRate);
  //   // ตรวจสอบว่าไม่เกินค่าแรงรายวัน (ปัดเป็นจำนวนเต็มแล้ว)
  //   if (newTotalCost > dailyWage)
  //     newTotalCost = Math.round(dailyWage) + parseInt(worker.salary);

  //   // 4. Format Display (H.MM) ⏳
  //   // แสดงผลชั่วโมงทำงานเป็นจำนวนเต็มชั่วโมง
  //   const displayHours = `${totalWorkedHours}.00`;

  //   return {
  //     ...worker,
  //     end_time: targetEndTime,
  //     // ชั่วโมงทำงานจะถูกแสดงเป็น 'X.00' (เช่น 8.00, 4.00)
  //     actual_work_hours: parseFloat(displayHours),
  //     // ค่าแรงเป็นจำนวนเต็มเท่านั้น
  //     labor_costs_day: newTotalCost,
  //   };
  // };

  // const calculateWorkerMetrics = (worker: Technician, newEndTime?: string) => {
  //   // ใช้งาน worker.end_time เดิม หากไม่มี newEndTime ระบุมา
  //   const targetEndTime =
  //     newEndTime !== undefined ? newEndTime : worker.end_time;

  //   // 1. Hourly Rate 💰
  //   const dailyWage = parseFloat(worker.labor_costs) || 0;
  //   const hourlyRate = worker.calculateLaborCosts?.hourly_rate || 0;

  //   // 2. Prepare Time Data ⏰
  //   // หมายเหตุ: ตรงนี้ไม่ต้องใส่ default "08:00" ใน timeToMinutes แล้ว
  //   // เพราะเราต้องการรู้ว่ามันเป็น null จริงๆ เพื่อเข้าเงื่อนไข 4 ชม.
  //   const actualStartMin = timeToMinutes(worker.start_time);
  //   const actualEndMin = timeToMinutes(targetEndTime);

  //   // ตัวแปรสำหรับเก็บค่า earlyMinutes (ถ้ายังต้องการใช้แสดงผล)
  //   let earlyMinutes = 0;
  //   // คำนวณหา standardEndMin เพื่อใช้หา earlyMinutes (ถ้าจำเป็น)
  //   const standardEndMin = timeToMinutes("17:00");

  //   let totalWorkedHours = 0;

  //   // --- Logic Conditions ---

  //   // 1️⃣ กรณี: ไม่มีเวลาเข้า หรือ ไม่มีเวลาออก (ค่าเป็น null) -> ให้ 4 ชั่วโมง
  //   if (actualStartMin === 0 && actualEndMin === 0) {
  //     totalWorkedHours = 0;
  //   } else if (actualStartMin === 0 || actualEndMin === 0) {
  //     totalWorkedHours = 0;
  //   }
  //   // 2️⃣ กรณี: เวลาผิดปกติ (เวลาเข้า มากกว่า เวลาออก) -> ให้ 0 ชั่วโมง
  //   else if (actualStartMin > actualEndMin) {
  //     totalWorkedHours = 0;
  //   }
  //   // 3️⃣ กรณี: มีเวลาครบถ้วน -> คำนวณตามจริง (เวลาออก - เวลาเข้า)
  //   else {
  //     // หาผลต่างเป็นนาที
  //     const workedMinutes = actualEndMin - actualStartMin;

  //     // แปลงเป็นชั่วโมง
  //     let rawHours = workedMinutes / 60;

  //     // หักเวลาพัก 1 ชม. (ถ้าทำเกินหรือเท่ากับ 5 ชม.)
  //     if (rawHours >= 5) {
  //       rawHours -= 1;
  //     }

  //     // ปัดเศษทิ้งให้เหลือจำนวนเต็ม
  //     totalWorkedHours = Math.floor(rawHours);

  //     // (Optional) คำนวณ earlyMinutes สำหรับแสดงผล minOutBefor
  //     if (standardEndMin && actualEndMin < standardEndMin - 10) {
  //       earlyMinutes = standardEndMin - actualEndMin;
  //     }
  //   }

  //   // ป้องกันค่าติดลบ (กันเหนียว)
  //   if (totalWorkedHours < 0) totalWorkedHours = 0;

  //   // 3. Calculate Cost 💵
  //   let newTotalCost = Math.round(totalWorkedHours * hourlyRate);

  //   // ตรวจสอบว่าไม่เกินค่าแรงรายวัน
  //   if (newTotalCost > dailyWage) newTotalCost = Math.round(dailyWage);

  //   // บวกเงินเดือน (Base Salary)
  //   if (newTotalCost > 0) {
  //     newTotalCost += parseInt(worker.salary || "0");
  //   }

  //   // 4. Format Display (H.MM) ⏳
  //   const displayHours = `${totalWorkedHours}.00`;

  //   return {
  //     ...worker,
  //     end_time: targetEndTime,
  //     actual_work_hours: parseFloat(displayHours),
  //     labor_costs_day: newTotalCost,
  //     minOutBefor: earlyMinutes.toString(),
  //   };
  // };

  const calculateWorkerMetrics = (worker: Technician, newEndTime?: string) => {
    // ใช้งาน worker.end_time เดิม หากไม่มี newEndTime ระบุมา
    const targetEndTime =
      newEndTime !== undefined ? newEndTime : worker.end_time;

    // 1. Hourly Rate 💰
    const dailyWage = parseFloat(worker.labor_costs) || 0;
    const hourlyRate = worker.calculateLaborCosts?.hourly_rate || 0;

    // 2. Prepare Time Data ⏰
    const actualStartMin = timeToMinutes(worker.start_time);
    const actualEndMin = timeToMinutes(targetEndTime);
    const standardEndMin = timeToMinutes("17:00");

    let earlyMinutes = 0;
    let totalWorkedHours = 0;

    // --- Logic Conditions ---

    // 1️⃣ กรณี: ไม่มีเวลาเข้า หรือ ไม่มีเวลาออก (ค่าเป็น null)
    if (actualStartMin === 0 || actualEndMin === 0) {
      totalWorkedHours = 0;
    }
    // 2️⃣ กรณี: เวลาผิดปกติ (เวลาเข้า มากกว่า เวลาออก)
    else if (actualStartMin > actualEndMin) {
      totalWorkedHours = 0;
    }
    // 3️⃣ กรณี: มีเวลาครบถ้วน
    else {
      const workedMinutes = actualEndMin - actualStartMin;
      let rawHours = workedMinutes / 60;

      // หักเวลาพัก 1 ชม. (ถ้าทำเกินหรือเท่ากับ 5 ชม.)
      if (rawHours >= 5) {
        rawHours -= 1;
      }

      // ปัดเศษทิ้งให้เหลือจำนวนเต็ม
      totalWorkedHours = Math.floor(rawHours);

      // ✨ [ปรับปรุง] จำกัดชั่วโมงทำงานสูงสุดที่ 8 ชั่วโมง
      if (totalWorkedHours > 8) {
        totalWorkedHours = 8;
      }

      // (Optional) คำนวณ earlyMinutes สำหรับแสดงผล
      if (standardEndMin && actualEndMin < standardEndMin - 10) {
        earlyMinutes = standardEndMin - actualEndMin;
      }
    }

    // ป้องกันค่าติดลบ
    if (totalWorkedHours < 0) totalWorkedHours = 0;

    // 3. Calculate Cost 💵
    // คำนวณเงินจาก totalWorkedHours ที่ถูก limit ไว้ไม่เกิน 8 แล้ว
    let newTotalCost = Math.round(totalWorkedHours * hourlyRate);

    // ตรวจสอบว่าไม่เกินค่าแรงรายวัน
    if (newTotalCost > dailyWage) newTotalCost = Math.round(dailyWage);

    // บวกเงินเดือน (Base Salary)
    // if (newTotalCost > 0) {
    //   newTotalCost += parseInt(worker.salary || "0");
    // }

    // 4. Format Display (H.MM) ⏳
    const displayHours = `${totalWorkedHours}.00`;

    return {
      ...worker,
      end_time: targetEndTime,
      actual_work_hours: parseFloat(displayHours),
      labor_costs_day: newTotalCost,
      minOutBefor: earlyMinutes.toString(),
    };
  };

  const handleWorkerTimeChange = (workerId: number, newEndTime: string) => {
    setWorkers((prevWorkers) =>
      prevWorkers.map((worker) => {
        if (worker.running_no !== workerId) return worker;
        return calculateWorkerMetrics(worker, newEndTime);
      })
    );
  };

  const loadType = (id: string) => {
    callApi<SelectOption[]>(
      `${API_BASE_URL}/v1/select/PJserviceReqBOQL2`,
      "POST",
      {
        search: "",
        serviceReq_id: id,
      }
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

  const formatTimeInput = (value: string) => {
    const v = value.replace(/\D/g, "").slice(0, 4);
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

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="บันทึกปิดงาน"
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

          {/* 2. ชื่อโครงการ */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              ชื่อโครงการ <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedProjectId}
              disabled
              onChange={(e) => {
                const newProjectId = e.target.value;
                setSelectedProjectId(newProjectId);
                const project = projects.find((p) => p.id === newProjectId);
                if (project && project.serviceReq.length > 0) {
                  setSelectedRepairId(project.serviceReq[0].serviceReq_id);
                } else {
                  setSelectedRepairId("");
                }
              }}
              className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none`}
            >
              <option value="">-- เลือกโครงการ --</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.text}
                </option>
              ))}
            </select>
          </div>

          {currentProject && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                เลขที่ใบแจ้งซ่อม <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedRepairId}
                onChange={(e) => {
                  setSelectedRepairId(e.target.value);
                }}
                disabled
                className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none`}
              >
                {currentProject.serviceReq.map((req: ServiceReq) => (
                  <option key={req.serviceReq_id} value={req.serviceReq_id}>
                    {req.ticket_no}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 3. สถานที่หน่วยงาน */}
          {currentProject && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                สถานที่หน่วยงาน
              </label>
              <input
                type="text"
                value={currentProject.fullAddress || ""}
                readOnly
                className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
              />
            </div>
          )}
          {/* 4. พนักงานบริหารโครงการ (Comes from Selected Ticket) */}
          {currentServiceReq && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                พนักงานบริหารโครงการ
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

          {/* 5. ผู้ควบคุมงาน (Comes from Selected Ticket) */}
          {currentServiceReq && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                ผู้ควบคุมงาน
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
                    <th className="border-r border-t border-gray-300">
                      <input
                        type="checkbox"
                        checked={selectAllWorkers}
                        onChange={handleSelectAllWorkers}
                        className="h-4 w-4 cursor-pointer"
                      />
                    </th>
                    <th className="border-r border-t border-gray-300"></th>
                    <th className="border-r border-t border-gray-300"></th>
                    <th className="border-r border-t border-gray-300"></th>
                    <th className="border-r border-t border-gray-300 px-2 py-1 text-center text-xs">
                      เวลาเริ่ม
                    </th>
                    <th className="border-r border-t border-gray-300 px-2 py-1 text-center text-xs">
                      เวลาสิ้นสุด
                    </th>
                    <th className="border-r border-t border-gray-300 px-2 py-1 text-center text-xs">
                      เวลาเริ่ม
                    </th>
                    <th className="border-r border-t border-gray-300 px-2 py-1 text-center text-xs">
                      เวลาสิ้นสุด
                    </th>
                    <th className="border-r border-t border-gray-300"></th>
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
                        <input
                          type="checkbox"
                          checked={selectedWorkers.includes(worker.running_no)}
                          onChange={() =>
                            toggleWorkerSelection(worker.running_no)
                          }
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
                        {formatTimeInput(worker.start_time)}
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
                              // Apply the mask immediately
                              console.log("Raw input value:", e.target.value);
                              const maskedValue = formatTimeInput(
                                e.target.value
                              );

                              handleWorkerTimeChange(
                                worker.running_no,
                                maskedValue
                              );
                            }}
                            onBlur={(e) => {
                              // Fix invalid numbers when user leaves the box
                              const fixedValue = validateAndFixTime(
                                e.target.value
                              );
                              if (fixedValue !== e.target.value) {
                                handleWorkerTimeChange(
                                  worker.running_no,
                                  fixedValue
                                );
                              }
                            }}
                            className="mx-auto block w-[110px] rounded border border-blue-400 bg-white px-1 py-1 text-center text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                        {worker.actual_work_hours?.toFixed(2)}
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
              เพิ่มรายการปฏิบัติงาน
            </h3>

            <div className="space-y-4">
              {/* เลือกหมวดงาน */}
              <div className="grid grid-cols-[2fr_1fr_1fr] gap-4">
                <div className="">
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    หมวดการปฏิบัติงาน <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={currentCategory}
                    onChange={(e) => {
                      setCurrentCategory(e.target.value);
                      if (workItemErrors.currentCategory) {
                        setWorkItemErrors((prev) => ({
                          ...prev,
                          currentCategory: undefined,
                        }));
                      }
                    }}
                    className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none ${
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
                    onChange={(e) => setCurrentQuantity(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white"
                    placeholder="กรอกปริมาณงานที่ทำได้จริง"
                    min={0}
                  />
                </div>
                <div className="">
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    หน่วย
                  </label>
                  <select
                    value={currentUnit}
                    onChange={(e) => setCurrentUnit(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">-- เลือกหน่วย --</option>
                    {units.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.name}
                      </option>
                    ))}
                  </select>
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
                  className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white ${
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
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white"
                />
                {currentImages.length > 0 && (
                  <div className="mt-3 grid grid-cols-4 gap-3">
                    {currentImages.map((file, index) => (
                      <div key={index} className="relative">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`Preview ${index + 1}`}
                          className="h-24 w-full rounded-md object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute -right-2 -top-2 rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                        >
                          <FiX className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ปุ่มเพิ่มรายการ */}
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={handleAddWorkItem}
                  className="flex items-center gap-2"
                >
                  <FiPlus className="h-4 w-4" />
                  เพิ่มรายการปฏิบัติงาน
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
                    <button
                      type="button"
                      onClick={() => handleRemoveWorkItem(item.id)}
                      className="absolute right-2 top-2 rounded-full bg-red-500 p-1.5 text-white hover:bg-red-600"
                      title="ลบรายการนี้"
                    >
                      <FiX className="h-4 w-4" />
                    </button>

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
                        {item.categoryName}
                      </h4>
                      <p className="mb-3 whitespace-pre-wrap text-sm text-gray-700">
                        {item.detail}
                      </p>

                      {item.images.length > 0 && (
                        <div>
                          <p className="mb-2 text-sm font-medium text-gray-700">
                            รูปภาพประกอบ ({item.images.length} รูป)
                          </p>
                          <div className="grid grid-cols-6 gap-2">
                            {item.images.map((file, imgIndex) => (
                              <img
                                key={imgIndex}
                                src={URL.createObjectURL(file)}
                                alt={`Work ${index + 1} - Image ${
                                  imgIndex + 1
                                }`}
                                className="h-20 w-full rounded-md object-cover"
                              />
                            ))}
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
              className="px-2 primary-root py-2"
            >
              บันทึกส่งงาน
            </Button>
            <Button
              type="button"
              size="md"
              onClick={handleCancel}
              className="px-2 flex items-center rounded-lg border bg-red-800 py-2 text-sm font-medium text-white transition hover:bg-red-700"
            >
              ยกเลิก
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
