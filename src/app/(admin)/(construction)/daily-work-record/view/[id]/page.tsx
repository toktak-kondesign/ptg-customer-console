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
  engineerName: string;
  foremanName: string;
  problem_detail: string;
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
  const [project, setProject] = useState<ProjectApiResponse>();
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
          "GET"
        );
        console.log("Edit Data:", data);
        if (data) {
          setFormattedRequestDate(formatDate(data.work_date));
          setDailyWorkData(data);
          const selectedWeather = weatherOptions.find(
            (option) => option.value === String(data.weather)
          );
          setWeather(selectedWeather);
          if (data.serviceReq_id) {
            loadType(data.serviceReq_id);
          }
          loadProjectOptions(data.Projectinformation.project_code);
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
    callApi<ProjectApiResponse[]>(
      `${API_BASE_URL}/v1/select/project-information`,
      "POST",
      {
        search: code, // Empty search to get initial list
        length: "-1",
        include_PJserviceReq: true,
      }
    ).then((data) => {
      setProject(data[0]);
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
            (record) => record.afterWork_image_array ?? []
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
        (prev - 1 + allDailyWorkImages.length) % allDailyWorkImages.length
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
      }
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

      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
        <form>
          <div className="space-y-6">
            <div className="mt-4 mb-4 flex justify-between items-center">
              <div className="flex items-center gap-4 text-lg px-4 py-2 bg-blue-300 border-blue-500 border rounded-sm">
                <label className="font-medium">
                  วันที่ : {formattedRequestDate}
                </label>
              </div>
              <button
                type="button"
                onClick={() => router.push("/daily-work-record")}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-5 h-5"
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
              <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                <span>ข้อมูลโครงการ</span>
                {/* <span className="border-2 bg-red-50 border-red-500 px-2 py-2 rounded-sm">
                  {" "}
                  สถานะ :
                </span> */}
              </h2>

              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                <div className="py-1">
                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      ชื่อโครงการ:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {dailyWorkData?.Projectinformation.project_name}
                    </span>
                  </div>
                  <div className="mt-1">
                    <span className="text-sm font-bold text-green-600">
                      เลขที่แจ้งซ่อม:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {
                        project?.serviceReq.find(
                          (opt) =>
                            opt.serviceReq_id ===
                            String(dailyWorkData?.serviceReq_id)
                        )?.ticket_no
                      } ({project?.serviceReq.find(
                          (opt) =>
                            opt.serviceReq_id ===
                            String(dailyWorkData?.serviceReq_id)
                        )?.problem_detail ?? '-'})
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      สถานที่หน่วยงาน:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {project?.fullAddress}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      วิศวกร:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {
                        project?.serviceReq.find(
                          (option) =>
                            option.serviceReq_id ===
                            String(dailyWorkData?.serviceReq_id)
                        )?.foremanName
                      }
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-bold text-gray-700">
                      หัวหน้างาน:
                    </span>
                    <span className="ml-2 text-sm text-gray-900">
                      {
                        project?.serviceReq.find(
                          (option) =>
                            option.serviceReq_id ===
                            String(dailyWorkData?.serviceReq_id)
                        )?.engineerName
                      }
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {isViewMode && (
              <div className="rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                  <span>การปฏิบัติงานประจำวัน</span>
                </h2>

                {/* Tab Navigation */}
                <div className="mt-4 border-b border-gray-200">
                  <nav className="flex space-x-4" aria-label="Tabs">
                    {activeDailyWorkTab === "worker" && (
                      <button
                        type="button"
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                          activeDailyWorkTab === "worker"
                            ? "border-blue-500 text-blue-600"
                            : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                        }`}
                      >
                        การปฏิบัติงานของช่าง
                      </button>
                    )}
                    {activeDailyWorkTab === "engineer" && (
                      <button
                        type="button"
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                          activeDailyWorkTab === "engineer"
                            ? "border-blue-500 text-blue-600"
                            : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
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
                        <div className="overflow-x-auto mt-4">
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
                                      {row.working_hours}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-right">
                                      {row.labor_costs_day.toLocaleString(
                                        "th-TH"
                                      )}
                                    </td>
                                  </tr>
                                )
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
                                      0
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
                        <h5 className="text-md font-semibold mb-3">
                          สภาพอากาศ :{" "}
                          <span
                            className={`${weather?.bgColor} rounded px-3 py-1`}
                          >
                            {weather?.label}
                          </span>
                        </h5>
                        <h5 className="text-md font-semibold mb-3">
                          รูปภาพก่อนการปฏิบัติงาน
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                          {dailyWorkData &&
                            dailyWorkData?.preOperation_image_array.map(
                              (image, index) => (
                                <div
                                  key={index}
                                  className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                  onClick={() => openLightbox(index)}
                                >
                                  <img
                                    src={image}
                                    alt={`งานประจำวัน ${index + 1}`}
                                    className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                  />
                                  <div className="absolute inset-0 transition-all flex items-center justify-center">
                                    <span className="text-white opacity-0 hover:opacity-100 text-2xl">
                                      🔍
                                    </span>
                                  </div>
                                </div>
                              )
                            )}
                        </div>
                      </div>
                      {dailyWorkData &&
                        dailyWorkData?.workRecordsList.map(
                          (
                            workRecordsList: WorkRecordsList,
                            recordIndex: number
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
                                  <h5 className="text-md font-semibold mb-3 bg-cyan-500 text-white relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-[10%] after:h-1.5 after:bg-amber-400">
                                    <div className="w-full flex justify-between items-center px-3 py-2">
                                      <span className="flex-1">
                                        {" "}
                                        หมวดงาน :{" "}
                                        {
                                          workCategories.find(
                                            (option) =>
                                              String(option.id) ===
                                              String(workRecordsList.cate_id)
                                          )?.text
                                        }
                                      </span>
                                      <span>
                                        ปริมาณงาน{" "}
                                        <span className="text-xl relative">
                                          {workRecordsList.work_qty}
                                        </span>{" "}
                                        {
                                          units.find(
                                            (option) =>
                                              String(option.id) ===
                                              String(workRecordsList.units)
                                          )?.name
                                        }{" "}
                                        |{" "}
                                        <span className="!text-yellow-200">
                                          ความคืบหน้า{" "}
                                          <span className="text-4xl relative left-2">
                                            {workRecordsList.progress}
                                            <span className="text-base">%</span>
                                          </span>
                                        </span>
                                      </span>
                                    </div>
                                  </h5>
                                </div>

                                <div className="bg-gray-50 p-4 rounded-lg">
                                  <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                    {workRecordsList.description}
                                  </p>
                                </div>

                                {/* Image Gallery */}
                                <div className="mt-6">
                                  <h5 className="text-md font-semibold mb-3">
                                    รูปภาพหลังการปฏิบัติงาน
                                  </h5>
                                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                                    {workRecordsList.afterWork_image_array.map(
                                      (image, imageIndex) => (
                                        <div
                                          key={imageIndex}
                                          className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                          onClick={() =>
                                            // The final index in the combined array is the starting index + the index within this list
                                            openLightbox(
                                              currentRecordStartIndex +
                                                imageIndex
                                            )
                                          }
                                        >
                                          <img
                                            src={image}
                                            alt={`งานประจำวัน ${
                                              imageIndex + 1
                                            }`}
                                            className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                          />
                                          <div className="absolute inset-0 transition-all flex items-center justify-center">
                                            <span className="text-white opacity-0 hover:opacity-100 text-2xl">
                                              🔍
                                            </span>
                                          </div>
                                        </div>
                                      )
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          }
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
                        <div className="px-2 py-2 bg-green-50 border border-green-300">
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
                        <h5 className="text-md font-semibold mb-3">
                          รูปภาพก่อนการปฏิบัติงาน
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                          {dailyWorkData &&
                            dailyWorkData?.preOperation_image_array.map(
                              (image, index) => (
                                <div
                                  key={index}
                                  className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                  onClick={() => openLightbox(index)}
                                >
                                  <img
                                    src={image}
                                    alt={`งานประจำวัน ${index + 1}`}
                                    className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                  />
                                  <div className="absolute inset-0 transition-all flex items-center justify-center">
                                    <span className="text-white opacity-0 hover:opacity-100 text-2xl">
                                      🔍
                                    </span>
                                  </div>
                                </div>
                              )
                            )}
                        </div>
                      </div>
                      {dailyWorkData &&
                        dailyWorkData?.workRecordsList.map(
                          (
                            workRecordsList: WorkRecordsList,
                            recordIndex: number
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
                                  <h5 className="text-md font-semibold mb-3 bg-cyan-500 text-white relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-[10%] after:h-1.5 after:bg-amber-400">
                                    <div className="w-full flex justify-between items-center px-3 py-2">
                                      <span className="flex-1">
                                        {" "}
                                        หมวดงาน :{" "}
                                        {
                                          workCategories.find(
                                            (option) =>
                                              String(option.id) ===
                                              String(workRecordsList.cate_id)
                                          )?.text
                                        }
                                      </span>
                                      <span>
                                        ความคืบหน้า{" "}
                                        <span className="text-4xl relative left-2">
                                          {workRecordsList.progress}
                                          <span className="text-base">%</span>
                                        </span>
                                      </span>
                                    </div>
                                  </h5>
                                </div>

                                <div className="bg-gray-50 p-4 rounded-lg">
                                  <h4 className="text-md font-semibold mb-3">
                                    รายละเอียดงานที่ทำ
                                  </h4>
                                  <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                    {workRecordsList.description}
                                  </p>
                                </div>

                                {/* Image Gallery */}

                                <div className="mt-6">
                                  <h5 className="text-md font-semibold mb-3">
                                    รูปภาพหลังการปฏิบัติงาน
                                  </h5>
                                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                                    {workRecordsList.afterWork_image_array.map(
                                      (image, imageIndex) => (
                                        <div
                                          key={imageIndex}
                                          className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                          onClick={() =>
                                            // The final index in the combined array is the starting index + the index within this list
                                            openLightbox(
                                              currentRecordStartIndex +
                                                imageIndex
                                            )
                                          }
                                        >
                                          <img
                                            src={image}
                                            alt={`งานประจำวัน ${
                                              imageIndex + 1
                                            }`}
                                            className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                          />
                                          <div className="absolute inset-0 transition-all flex items-center justify-center">
                                            <span className="text-white opacity-0 hover:opacity-100 text-2xl">
                                              🔍
                                            </span>
                                          </div>
                                        </div>
                                      )
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          }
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
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black bg-opacity-90">
            {/* Close button */}
            <button
              onClick={closeLightbox}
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
                src={allDailyWorkImages[currentImageIndex]}
                alt={`รูปภาพงานประจำวัน ${currentImageIndex + 1}`}
                className="max-w-full max-h-[90vh] object-contain"
              />
              <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-white text-lg bg-black bg-opacity-50 px-4 py-2 rounded">
                {currentImageIndex + 1} / {allDailyWorkImages.length}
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
