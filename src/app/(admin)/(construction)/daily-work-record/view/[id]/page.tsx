"use client";
import * as React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { formatDate } from "@/utils/dateUtils"; // นำเข้าฟังก์ชัน
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import callApi, { API_BASE_URL } from "@/services/api";

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale("th");
export interface DailyWorkRecord {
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
  update_by: number;
  ticket_no: string;
  supplier_name: string;
  preOperation_image_array: string[];
  Projectinformation: Projectinformation;
  technicians: Technician[];
  workRecordsList: WorkRecordsList[];
}

export interface Projectinformation {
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

export interface Technician {
  running_no: number;
  laborWork_id: string;
  work_id: string;
  serviceReq_id: string;
  project_id: number;
  work_date: string;
  staff_id: number;
  start_time: string;
  end_time: string;
  start_ot_time: string;
  end_ot_time: string;
  start_card_time: any;
  end_card_time: any;
  labor_costs: number;
  working_hours: number;
  labor_costs_day: number;
  create_date: string;
  create_by: any;
  update_date: string;
  update_by?: number;
  staff_name: string;
  action_name: string;
}

export interface WorkRecordsList {
  running_no: number;
  workList_id: string;
  work_id: string;
  cate_id: number;
  progress: number;
  description: string;
  afterWork_image: string;
  work_qty: number;
  units: string;
  create_date: string;
  create_by: any;
  update_date: string;
  update_by: any;
  afterWork_image_array: string[];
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

interface UnderTakerOption {
  value: string;
  label: string;
  running_no: number;
}
interface ProjectApiResponse {
  id: string;
  text: string; // Note: Your API returns 'text', not 'name'
  project_code: string;
  fullAddress: string;
  serviceReq: ServiceReq[];
}
interface ServiceReq {
  serviceReq_id: string;
  ticket_no: string;
  project_note: any;
  problem_detail: string;
  project_name: any;
  project_code: any;
  EquipID: string;
  EquipDescription: string;
  EquipLocation: any;
  equip_location: any;
  project_id: any;
  engineerName: string;
  foremanName: string;
  head_technician: string;
  company_name: any;
  close_date: any;
  close_by: any;
  close_by_name: any;
  fullAddress: any;
}

interface SelectOption {
  id: string;
  text: string;
}

export default function BuildingNConstructionFormPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id as string;
  const mode = searchParams?.get("mode");
  const isViewMode = mode === "view";
  const [project, setProject] = useState<ServiceReq>();
  const [activeDailyWorkTab, setActiveDailyWorkTab] = useState<
    "worker" | "engineer" | "safety"
  >("worker");
  const [workCategories, setWorkCategories] = useState<SelectOption[]>([]);
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>("");
  const [weather, setWeather] = useState<any>("");

  // Daily work state
  const [dailyWorkData, setDailyWorkData] = useState<DailyWorkRecord>();

  useEffect(() => {
    const fetchViewData = async () => {
      if (!id) return;
      try {
        const data = await callApi<DailyWorkRecord>(
          `${API_BASE_URL}/v1/daily-work-record/view/${id}`,
          "GET",
        );
        console.log("Edit Data:", data);
        if (data) {
          setFormattedRequestDate(formatDate(data.work_date));
          setDailyWorkData(data);
          const selectedWeather = weatherOptions.find(
            (option) => option.value === String(data.weather),
          );
          setWeather(selectedWeather);
          if (data.serviceReq_id) {
            loadType(data.serviceReq_id);
          }
          loadProjectOptions(data.serviceReq_id);
          if (data.technicians.length > 0) {
            setActiveDailyWorkTab("worker");
          } else {
            setActiveDailyWorkTab("engineer");
          }
        }
      } catch (error) {
        console.error("Error loading edit data:", error);
      }
    };

    console.log("Fetching data for record ID:", id);
    fetchViewData();
  }, [id]);

  const loadProjectOptions = (code: string) => {
    callApi<ServiceReq[]>(
      `${API_BASE_URL}/v1/select/serviceReq-daily-work`,
      "POST",
      {
        search: "",
        length: "-1",
        close_condition: true,
      },
    ).then((data) => {
      // Look for the item that matches the code
      const selectedProject = data.find((item) => item.serviceReq_id === code);

      // Set the state only if the project is found
      if (selectedProject) {
        setProject(selectedProject);
      } else {
        console.warn(`Project with ID ${code} not found.`);
      }
    });
  };

  // Lightbox state
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Combined all images for lightbox
  const [allDailyWorkImages, setAllDailyWorkImages] = useState<string[]>([]); // Added string[] type
  useEffect(() => {
    if (dailyWorkData) {
      // 1. Get Pre-Operation images, default to empty array
      const preImages = dailyWorkData.preOperation_image_array ?? [];

      // 2. Collect ALL After-Work images from all records using flatMap
      const afterImages = dailyWorkData.workRecordsList
        ? dailyWorkData.workRecordsList.flatMap(
            (record) => record.afterWork_image_array ?? [],
          )
        : [];

      // 3. Combine them and set the state
      setAllDailyWorkImages([...preImages, ...afterImages]);
    }
  }, [dailyWorkData]);

  const openLightbox = useCallback((index: number) => {
    setCurrentImageIndex(index);
    setIsLightboxOpen(true);
  }, []);

  const closeLightbox = useCallback(() => {
    setIsLightboxOpen(false);
  }, []);

  const nextImage = useCallback(() => {
    setCurrentImageIndex((prev) => (prev + 1) % allDailyWorkImages.length);
  }, [allDailyWorkImages.length]);

  const prevImage = useCallback(() => {
    setCurrentImageIndex(
      (prev) =>
        (prev - 1 + allDailyWorkImages.length) % allDailyWorkImages.length,
    );
  }, [allDailyWorkImages.length]);

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!isLightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        prevImage();
      } else if (e.key === "ArrowRight") {
        nextImage();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLightboxOpen, currentImageIndex, closeLightbox, prevImage, nextImage]);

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

  const formatTimeInput = (value: string) => {
    const v = value.replace(/\D/g, "").slice(0, 4);
    if (v.length >= 4) {
      return `${v.slice(0, 2)}:${v.slice(2, 4)}`;
    }
    return v;
  };

  const loadType = (id: string) => {
    callApi<SelectOption[]>(
      `${API_BASE_URL}/v1/select/PJserviceReqBOQL2`,
      "POST",
      {
        search: "", // Empty search to get initial list
        serviceReq_id: id,
      },
    ).then((data) => {
      setWorkCategories(data);
    });
  };

  console.log("project", project);
  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="บันทึกการปฎิบัติงานประจำวัน"
        pageName={[
          "งานซ่อมอาคารและก่อสร้าง",
          "บันทึกการปฎิบัติงานประจำวัน",
          "รายละเอียดบันทึกการปฎิบัติงานประจำวัน",
        ]}
        paths={["", "/daily-work-record/", ""]}
      />

      <div className="rounded-lg bg-white p-8 text-sm shadow dark:bg-gray-800">
        <form>
          <div className="space-y-6">
            <div className="mt-4 mb-4 flex items-center justify-between">
              <div className="flex items-center gap-4 rounded-sm border border-blue-500 bg-blue-300 px-4 py-2 text-lg">
                <label className="font-medium">
                  วันที่ : {formattedRequestDate}
                </label>
              </div>
              <button
                type="button"
                onClick={() => router.push("/daily-work-record")}
                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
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
                    d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                  />
                </svg>
                ย้อนกลับ
              </button>
            </div>
            {/* ข้อมูลผู้แจ้งซ่อม */}
            <div className="rounded-md border p-4">
              <h2 className="-m-4 mb-4 flex justify-between bg-gray-200 p-2 text-lg font-semibold">
                <span>ข้อมูลโครงการ</span>
              </h2>
              <div className="grid grid-cols-1 gap-2">
                <div className="py-1">
                  <div className="mt-1">
                    <span className="text-sm font-bold text-green-600">
                      เลขที่แจ้งซ่อม:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {project?.ticket_no || "-"}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      อุปกรณ์:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {`${project?.EquipID || "-"} | ${project?.EquipDescription || "-"}`}
                    </span>
                  </div>

                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      โครงการหลัก:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {project?.project_name || "-"}
                    </span>
                  </div>

                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      ชื่อโครงการ:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {project?.problem_detail || "-"}
                    </span>
                  </div>

                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      รายละเอียดเพิ่มเติม:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {project?.project_note || "-"}
                    </span>
                  </div>

                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      สถานที่หน่วยงาน:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {project?.EquipLocation || "-"}
                    </span>
                  </div>

                  <br />
                  <span className="font-bold text-gray-700">ผู้ควบคุมงาน</span>
                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      วิศวกร:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {project?.engineerName || "-"}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      หัวหน้างาน:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {project?.foremanName || "-"}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      หัวหน้าช่าง:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {project?.head_technician || "-"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {isViewMode && (
              <div className="rounded-md border p-4">
                <h2 className="-m-4 mb-4 flex justify-between bg-gray-200 p-2 text-lg font-semibold">
                  <span>การปฏิบัติงานประจำวัน</span>
                </h2>

                {/* Tab Navigation */}
                <div className="mt-4 border-b border-gray-200">
                  <nav className="flex space-x-4" aria-label="Tabs">
                    {activeDailyWorkTab === "worker" && (
                      <button
                        type="button"
                        className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                          activeDailyWorkTab === "worker"
                            ? "border-blue-500 text-blue-600"
                            : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
                        }`}
                      >
                        การปฏิบัติงานของช่าง
                      </button>
                    )}
                    {activeDailyWorkTab === "engineer" && (
                      <button
                        type="button"
                        className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                          activeDailyWorkTab === "engineer"
                            ? "border-blue-500 text-blue-600"
                            : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
                        }`}
                      >
                        วิศวกรตรวจงานผู้รับเหมา
                      </button>
                    )}
                  </nav>
                </div>

                {/* Tab Content: Worker */}
                {activeDailyWorkTab === "worker" && (
                  <div className="mt-4 mb-4">
                    {/* Daily Work Table */}
                    {dailyWorkData &&
                      dailyWorkData?.technicians?.length > 0 && (
                        <div className="mt-4 overflow-x-auto">
                          <table className="w-full border-collapse border border-gray-400 text-xs">
                            <thead className="bg-gray-100">
                              <tr>
                                <th
                                  rowSpan={2}
                                  className="border border-gray-400 px-2 py-2"
                                >
                                  no.
                                </th>
                                <th
                                  rowSpan={2}
                                  className="border border-gray-400 px-2 py-2"
                                >
                                  รายชื่อ
                                </th>
                                <th
                                  rowSpan={2}
                                  className="border border-gray-400 px-2 py-2"
                                >
                                  ค่าแรง
                                </th>
                                <th
                                  colSpan={2}
                                  className="border border-gray-400 px-2 py-2"
                                >
                                  เวลาทำงานปกติ
                                </th>
                                <th
                                  colSpan={2}
                                  className="border border-gray-400 px-2 py-2"
                                >
                                  ต่อ OT
                                </th>
                                <th
                                  rowSpan={2}
                                  className="border border-gray-400 px-2 py-2"
                                >
                                  จำนวน ชม.
                                </th>
                                <th
                                  rowSpan={2}
                                  className="border border-gray-400 px-2 py-2"
                                >
                                  ค่าแรง / กิจกรรม
                                </th>
                              </tr>
                              <tr>
                                <th className="border border-gray-400 px-2 py-1">
                                  เวลาเริ่ม
                                </th>
                                <th className="border border-gray-400 px-2 py-1">
                                  เวลาสิ้นสุด
                                </th>
                                <th className="border border-gray-400 px-2 py-1">
                                  เวลาเริ่ม
                                </th>
                                <th className="border border-gray-400 px-2 py-1">
                                  เวลาสิ้นสุด
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {dailyWorkData?.technicians.map(
                                (row: Technician, index) => (
                                  <tr
                                    key={row.running_no}
                                    className={
                                      index % 2 === 0
                                        ? "bg-white"
                                        : "bg-gray-50"
                                    }
                                  >
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                      {++index}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2">
                                      {row.staff_name}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                      {row.labor_costs}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                      {formatTimeInput(row.start_time)}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                      {formatTimeInput(row.end_time)}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                      {formatTimeInput(row.start_ot_time)}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                      {formatTimeInput(row.end_ot_time)}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                      {row.working_hours &&
                                      row.working_hours > 0 &&
                                      row.working_hours < 0.3
                                        ? parseInt(
                                            row?.working_hours
                                              .toFixed(2)
                                              .replace("0.", ""),
                                          ) + " นาที"
                                        : row.working_hours}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-right">
                                      {row.labor_costs_day.toLocaleString("th-TH", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                    </td>
                                  </tr>
                                ),
                              )}
                              <tr className="bg-gray-200 font-semibold">
                                <td
                                  colSpan={8}
                                  className="border border-gray-400 px-2 py-2 text-center"
                                >
                                  รวม
                                </td>
                                <td className="border border-gray-400 px-2 py-2 text-right">
                                  {dailyWorkData.technicians
                                    .reduce(
                                      (sum, row) => sum + row.labor_costs_day,
                                      0,
                                    )
                                    .toLocaleString("th-TH", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    <div>
                      <h4 className="mt-4 mb-2 text-lg font-semibold">
                        รายละเอียดการปฏิบัติงาน
                      </h4>
                      <div className="mt-6">
                        <h5 className="text-md mb-3 font-semibold">
                          สภาพอากาศ :{" "}
                          <span
                            className={`${weather?.bgColor} rounded px-3 py-1`}
                          >
                            {weather?.label}
                          </span>
                        </h5>
                        <h5 className="text-md mb-3 font-semibold">
                          รูปภาพก่อนการปฏิบัติงาน
                        </h5>
                        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                          {dailyWorkData &&
                            dailyWorkData?.preOperation_image_array.map(
                              (image, index) => (
                                <div
                                  key={index}
                                  className="relative aspect-square cursor-pointer overflow-hidden rounded-lg border-2 border-gray-200 transition-all hover:border-blue-500 hover:shadow-lg"
                                  onClick={() => openLightbox(index)}
                                >
                                  <img
                                    src={image}
                                    alt={`งานประจำวัน ${index + 1}`}
                                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-110"
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center transition-all">
                                    <span className="text-2xl text-white opacity-0 hover:opacity-100">
                                      🔍
                                    </span>
                                  </div>
                                </div>
                              ),
                            )}
                        </div>
                      </div>
                      {dailyWorkData &&
                        dailyWorkData?.workRecordsList.map(
                          (
                            workRecordsList: WorkRecordsList,
                            recordIndex: number,
                          ) => {
                            // Calculate the starting index for the current workRecordsList's images
                            let currentRecordStartIndex =
                              dailyWorkData.preOperation_image_array?.length ??
                              0;

                            // Add the count of all AFTER images from previous records (before this recordIndex)
                            for (let i = 0; i < recordIndex; i++) {
                              currentRecordStartIndex +=
                                dailyWorkData.workRecordsList[i]
                                  .afterWork_image_array?.length ?? 0;
                            }

                            return (
                              <div key={`workRecordsList-${recordIndex}`}>
                                <div className="mt-6">
                                  <h5 className="text-md relative mb-3 bg-cyan-500 font-semibold text-white after:absolute after:bottom-0 after:left-0 after:h-1.5 after:w-[10%] after:bg-amber-400 after:content-['']">
                                    <div className="flex w-full items-center justify-between px-3 py-2">
                                      <span className="flex-1">
                                        {" "}
                                        หมวดงาน :{" "}
                                        {
                                          workCategories.find(
                                            (option) =>
                                              String(option.id) ===
                                              String(workRecordsList.cate_id),
                                          )?.text
                                        }
                                      </span>
                                      <span>
                                        ปริมาณงาน{" "}
                                        <span className="relative text-xl">
                                          {workRecordsList.work_qty}
                                        </span>{" "}
                                        {workRecordsList.units}|{" "}
                                        <span className="!text-yellow-200">
                                          ความคืบหน้า{" "}
                                          <span className="relative left-2 text-4xl">
                                            {workRecordsList.progress}
                                            <span className="text-base">%</span>
                                          </span>
                                        </span>
                                      </span>
                                    </div>
                                  </h5>
                                </div>

                                <div className="rounded-lg bg-gray-50 p-4">
                                  <p className="text-sm leading-relaxed whitespace-pre-line text-gray-700">
                                    {workRecordsList.description}
                                  </p>
                                </div>

                                {/* Image Gallery */}
                                <div className="mt-6">
                                  <h5 className="text-md mb-3 font-semibold">
                                    รูปภาพหลังการปฏิบัติงาน
                                  </h5>
                                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                                    {workRecordsList.afterWork_image_array.map(
                                      (image, imageIndex) => (
                                        <div
                                          key={imageIndex}
                                          className="relative aspect-square cursor-pointer overflow-hidden rounded-lg border-2 border-gray-200 transition-all hover:border-blue-500 hover:shadow-lg"
                                          onClick={() =>
                                            // The final index in the combined array is the starting index + the index within this list
                                            openLightbox(
                                              currentRecordStartIndex +
                                                imageIndex,
                                            )
                                          }
                                        >
                                          <img
                                            src={image}
                                            alt={`งานประจำวัน ${
                                              imageIndex + 1
                                            }`}
                                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-110"
                                          />
                                          <div className="absolute inset-0 flex items-center justify-center transition-all">
                                            <span className="text-2xl text-white opacity-0 hover:opacity-100">
                                              🔍
                                            </span>
                                          </div>
                                        </div>
                                      ),
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          },
                        )}
                    </div>
                  </div>
                )}

                {/* Tab Content: Engineer */}
                {activeDailyWorkTab === "engineer" && (
                  <div className="mt-4 mb-4">
                    <div>
                      <h4 className="mt-4 mb-0 text-lg font-semibold">
                        รายละเอียดการปฏิบัติงาน
                      </h4>

                      <div className="py-1">
                        <div className="border border-green-300 bg-green-50 px-2 py-2">
                          <span className="text-base font-bold text-gray-700">
                            บริษัท:
                          </span>
                          <span className="ml-2 text-base font-medium text-gray-900">
                            {dailyWorkData?.supplier_name}
                          </span>
                        </div>
                      </div>

                      {/* Image Gallery */}
                      <div className="mt-6">
                        <h5 className="text-md mb-3 font-semibold">
                          รูปภาพก่อนการปฏิบัติงาน
                        </h5>
                        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                          {dailyWorkData &&
                            dailyWorkData?.preOperation_image_array.map(
                              (image, index) => (
                                <div
                                  key={index}
                                  className="relative aspect-square cursor-pointer overflow-hidden rounded-lg border-2 border-gray-200 transition-all hover:border-blue-500 hover:shadow-lg"
                                  onClick={() => openLightbox(index)}
                                >
                                  <img
                                    src={image}
                                    alt={`งานประจำวัน ${index + 1}`}
                                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-110"
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center transition-all">
                                    <span className="text-2xl text-white opacity-0 hover:opacity-100">
                                      🔍
                                    </span>
                                  </div>
                                </div>
                              ),
                            )}
                        </div>
                      </div>
                      {dailyWorkData &&
                        dailyWorkData?.workRecordsList.map(
                          (
                            workRecordsList: WorkRecordsList,
                            recordIndex: number,
                          ) => {
                            // Calculate the starting index for the current workRecordsList's images
                            let currentRecordStartIndex =
                              dailyWorkData.preOperation_image_array?.length ??
                              0;

                            // Add the count of all AFTER images from previous records (before this recordIndex)
                            for (let i = 0; i < recordIndex; i++) {
                              currentRecordStartIndex +=
                                dailyWorkData.workRecordsList[i]
                                  .afterWork_image_array?.length ?? 0;
                            }

                            return (
                              <div key={`workRecordsList-${recordIndex}`}>
                                <div className="mt-6">
                                  <h5 className="text-md relative mb-3 bg-cyan-500 font-semibold text-white after:absolute after:bottom-0 after:left-0 after:h-1.5 after:w-[10%] after:bg-amber-400 after:content-['']">
                                    <div className="flex w-full items-center justify-between px-3 py-2">
                                      <span className="flex-1">
                                        {" "}
                                        หมวดงาน :{" "}
                                        {
                                          workCategories.find(
                                            (option) =>
                                              String(option.id) ===
                                              String(workRecordsList.cate_id),
                                          )?.text
                                        }
                                      </span>
                                      <span>
                                        ความคืบหน้า{" "}
                                        <span className="relative left-2 text-4xl">
                                          {workRecordsList.progress}
                                          <span className="text-base">%</span>
                                        </span>
                                      </span>
                                    </div>
                                  </h5>
                                </div>

                                <div className="rounded-lg bg-gray-50 p-4">
                                  <h4 className="text-md mb-3 font-semibold">
                                    รายละเอียดงานที่ทำ
                                  </h4>
                                  <p className="text-sm leading-relaxed whitespace-pre-line text-gray-700">
                                    {workRecordsList.description}
                                  </p>
                                </div>

                                {/* Image Gallery */}

                                <div className="mt-6">
                                  <h5 className="text-md mb-3 font-semibold">
                                    รูปภาพหลังการปฏิบัติงาน
                                  </h5>
                                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                                    {workRecordsList.afterWork_image_array.map(
                                      (image, imageIndex) => (
                                        <div
                                          key={imageIndex}
                                          className="relative aspect-square cursor-pointer overflow-hidden rounded-lg border-2 border-gray-200 transition-all hover:border-blue-500 hover:shadow-lg"
                                          onClick={() =>
                                            // The final index in the combined array is the starting index + the index within this list
                                            openLightbox(
                                              currentRecordStartIndex +
                                                imageIndex,
                                            )
                                          }
                                        >
                                          <img
                                            src={image}
                                            alt={`งานประจำวัน ${
                                              imageIndex + 1
                                            }`}
                                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-110"
                                          />
                                          <div className="absolute inset-0 flex items-center justify-center transition-all">
                                            <span className="text-2xl text-white opacity-0 hover:opacity-100">
                                              🔍
                                            </span>
                                          </div>
                                        </div>
                                      ),
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          },
                        )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Lightbox for Daily Work Images */}
      {isLightboxOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="bg-opacity-90 fixed inset-0 z-[10000] flex items-center justify-center bg-black">
            {/* Close button */}
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 z-10 text-4xl text-white hover:text-gray-300"
              aria-label="Close"
            >
              ×
            </button>

            {/* Previous button */}
            <button
              onClick={prevImage}
              className="absolute left-4 z-10 text-6xl text-white hover:text-gray-300"
              aria-label="Previous"
            >
              ‹
            </button>

            {/* Image */}
            <div className="relative max-h-screen max-w-7xl p-4">
              <img
                src={allDailyWorkImages[currentImageIndex]}
                alt={`รูปภาพงานประจำวัน ${currentImageIndex + 1}`}
                className="max-h-[90vh] max-w-full object-contain"
              />
              <div className="bg-opacity-50 absolute bottom-8 left-1/2 -translate-x-1/2 transform rounded bg-black px-4 py-2 text-lg text-white">
                {currentImageIndex + 1} / {allDailyWorkImages.length}
              </div>
            </div>

            {/* Next button */}
            <button
              onClick={nextImage}
              className="absolute right-4 z-10 text-6xl text-white hover:text-gray-300"
              aria-label="Next"
            >
              ›
            </button>

            {/* Keyboard navigation hint */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 transform text-sm text-white opacity-50">
              กดลูกศร ← → เพื่อเปลี่ยนภาพ | กด ESC เพื่อปิด
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
