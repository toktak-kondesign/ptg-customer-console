"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import { formatDateThai } from "@/utils/dateUtils"; // นำเข้าฟังก์ชัน
import TableActions from "@/components/ui/table/TableActions";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import DynamicStepper, {
  StepData,
} from "@/components/ui/stepper/DynamicStepper";
import Select2 from "@/components/ui/select/Select2";
import ProjectModal from "@/components/ui/modal/ProjectModal";
import Radio from "@/components/form/input/Radio";
import Star from "@/components/ui/badges/StarDisplay";
import { Checkbox } from "antd";

interface EmployeeInfo {
  name: string;
  employeeId: string;
  position: string;
  department: string;
  section: string;
  division: string;
  company: string;
  departmentGroup: string;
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
interface Problem {
  id: number;
  equipment: EquipmentData | null;
  description: string;
  additionalDetails: string;
}

export default function BuildingNConstructionFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = (params?.id ?? "") as string; // 👈 ป้องกัน null
  const isEditMode = id !== "new";
  const isViewMode = id === "view";
 const [checkeds, setCheckeds] = useState({
    structure: false,
    electrical: true,
    plumbing: false,
  });

  const handleCheck = (key: string) => {
    setCheckeds((prev) => ({ ...prev, [key]: !prev[key as keyof typeof prev] }));
  };
  const [checked, setChecked] = useState<number>(0);
  const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo>({
    name: "John Doe",
    employeeId: "12345",
    position: "Manager",
    department: "IT Development",
    section: "",
    division: "กิจการ",
    company: "บริษัท ผาทองทุ่งสง จำกัด",
    departmentGroup: "",
  });

  const [repairItems, setRepairItems] = useState<string[]>([]);
  const [formattedCurrentDate, setFormattedCurrentDate] = useState<string>("");
  const [formattedRequestDate, setFormattedRequestDate] = useState<string>("");
  //   const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<string>("");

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

  const ticketDetails = {
    reqLog: [
      {
        serviceReqLog_id: 1,
        log_title: "บันทึกใบแจ้งซ่อม",
        log_date: "2025-10-08T17:44:00",
        log_by_name: "นายบุญกิจ อ่ำขัน",
        log_description: "บันทึกใบแจ้งซ่อมเลขที่ JR6810080001",
      },
    ],
  };

  const mainData = {
    assessment_star: 0,
    assessment_remark: "-",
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

    setEmployeeInfo({
      name: "John Doe",
      employeeId: "12345",
      position: "Manager",
      department: "IT",
      section: "Development",
      division: "Software",
      departmentGroup: "",
      company: "บริษัท ผาทองทุ่งสง จำกัด",
    });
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

  const repairOptions: string[] = [
    "เปลี่ยนถ่ายน้ำมันเครื่อง",
    "เปลี่ยนถ่ายน้ำมันเกียร์",
    "เปลี่ยนถ่ายน้ำมันเบรค",
    "น้ำยาหม้อน้ำ",
    "อื่นๆ",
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
    }
  }, [isEditMode, id]);

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Show success message
    Swal.fire({
      title: "บันทึกสำเร็จ!",
      text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}ประเภทงานซ่อมเรียบร้อยแล้ว`,
      icon: "success",
      confirmButtonText: "ตกลง",
    }).then(() => {
      // Navigate back to the list page
      router.push("/repair-request-approve");
    });
  };

  // Handle cancel
  const handleBack = () => {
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
  const serviceRequestSteps: StepData[] = [
    {
      stepNumber: 1,
      title: "แจ้งซ่อม",
      name: "หทัยชนก สังข์แก้ว",
      position: "(พนักงานบริหารงานข้อมูล)",
      dateTime: "14 มี.ค. 2568 14:08 น.",
      isActive: true,
    },
    {
      stepNumber: 2,
      title: "ผู้จัดการฝ่าย",
      name: "มานะ ทดสอบ",
      position: "(ฝ่ายบริหารข้อมูล)",
      dateTime: "14 มี.ค. 2568 16:00 น.",
      isActive: true,
    },
    {
      stepNumber: 3,
      title: "ผู้จัดการฝ่ายอำนวยการ",
      isActive: false,
    },
    {
      stepNumber: 4,
      title: "วิศวกรที่ได้รับมอบหมาย",
      isActive: false,
    },
    {
      stepNumber: 5,
      title: "ผู้จัดการฝ่ายอนุมัติ BOQ",
      isActive: false,
    },
    {
      stepNumber: 6,
      title: "MD อนุมัติ BOQ",
      isActive: false,
    },
  ];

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
              <h2 className="mb-4 text-lg font-semibold">ข้อมูลผู้แจ้งซ่อม</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    ชื่อผู้แจ้งซ่อม:
                  </label>
                  <input
                    type="text"
                    value={employeeInfo.name}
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
                      value={employeeInfo.employeeId}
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
                      value={employeeInfo.position}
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
                    value={employeeInfo.company}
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
                    value={employeeInfo.division}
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
                    value={employeeInfo.section}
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
                    value={employeeInfo.departmentGroup}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">
                รายละเอียดการแจ้งซ่อม
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="mb-2">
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
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    ระบุประเภท: <span className="text-red-500"> *</span>
                  </label>
                  <select
                    value={equipmentType}
                    disabled
                    onChange={(e) => setEquipmentType(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  >
                    <option value="">เลือกประเภท</option>
                    <option value="building-n-contruction">
                      อาคาร & ก่อสร้าง
                    </option>
                  </select>
                </div>
                 <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    อาคาร & ก่อสร้าง: <span className="text-red-500"> *</span>
                  </label>
                  <select
                    value={equipmentType}
                    disabled
                    onChange={(e) => setEquipmentType(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  >
                    <option value="">เลือกประเภท</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="mb-2 md:col-span-3">
                  <div className="mb-2">
                    <label className="mb-1 block text-sm font-medium">
                      เลขที่โครงการ: <span className="text-red-500"> *</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <Select2
                        options={projectOptions}
                        value={selectedProject}
                        onChange={(value) => setSelectedProject(value)}
                        placeholder="เลือกเลขที่โครงการ"
                        className="flex-1"
                        isSearchable={true}
                        disabled
                      />
                    </div>
                  </div>
                </div>
                <div className="mb-2 md:col-span-9">
                  <div className="flex items-center justify-between ">
                    <label className="mb-1 block text-sm font-medium">
                      ชื่อโครงการ:
                    </label>
                    {/* <button
                      type="button"
                      disabled
                      onClick={() => setIsProjectModalOpen(true)}
                      className="mb-1 text-xs text-blue-600 hover:text-blue-800 flex items-center"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4 mr-1"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 4v16m8-8H4"
                        />
                      </svg>
                      เพิ่มโครงการใหม่
                    </button> */}
                  </div>
                  <input
                    type="text"
                    value={employeeInfo.departmentGroup}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
              </div>
              <div className="mt-4">
                <h2 className="mb-1 text-sm font-medium">
                  รายละเอียดของปัญหาที่แจ้งซ่อม{" "}
                  <span className="text-red-500">*</span>
                </h2>
                <h2 className="mb-1 text-sm font-medium">
                  รายละเอียดของปัญหาที่แจ้งซ่อม{" "}
                  <span className="text-red-500">*</span>
                </h2>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2">
                    <Checkbox
                      id="structure"
                      checked={checkeds.structure}
                      onChange={() => handleCheck("structure")}
                      disabled
                    />
                    <span>งานโครงสร้าง</span>
                  </label>

                  <label className="flex items-center gap-2">
                    <Checkbox
                      id="electrical"
                      checked={checkeds.electrical}
                      onChange={() => handleCheck("electrical")}
                      disabled
                    />
                    <span>งานระบบไฟฟ้า</span>
                  </label>

                  <label className="flex items-center gap-2">
                    <Checkbox
                      id="plumbing"
                      checked={checkeds.plumbing}
                      onChange={() => handleCheck("plumbing")}
                      disabled
                    />
                    <span>งานระบบประปา</span>
                  </label>
                </div>
                <textarea
                  placeholder="รายละเอียดที่ต้องการแจ้งซ่อม"
                  value={newProblem.additionalDetails}
                  rows={8}
                  disabled
                  onChange={(e) =>
                    setNewProblem({
                      ...newProblem,
                      additionalDetails: e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                ></textarea>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold mt-4">เอกสารแนบ</h2>
              <div className="mt-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-3">
                  {attachedFiles.map((file, index) => {
                    // Determine file type and icon
                    const getFileIcon = () => {
                      const extension = file.name
                        .split(".")
                        .pop()
                        ?.toLowerCase();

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
                        ["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(
                          extension || ""
                        )
                      ) {
                        return (
                          <svg
                            className="h-8 w-8 text-blue-500"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                            xmlns="http://www.w3.org/2000/svg"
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

                    return (
                      <Tooltip key={index} content={file.name}>
                        <div className="bg-white border rounded-lg p-4 shadow-sm flex flex-col items-center justify-center h-24 cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition duration-150">
                          {getFileIcon()}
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
                    {ticketDetails?.reqLog &&
                    ticketDetails.reqLog.length > 0 ? (
                      <ul
                        aria-label="Activity feed"
                        className="relative flex flex-col gap-12 py-12 pl-8 before:absolute before:top-0 before:left-8 before:h-full before:-translate-x-1/2 before:border before:border-dashed before:border-slate-200 after:absolute after:top-6 after:left-8 after:bottom-6 after:-translate-x-1/2 after:border after:border-slate-200 "
                      >
                        {ticketDetails.reqLog.map((log) => (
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
                    <Star rating={mainData.assessment_star} />
                    <p>
                      ความเห็นของผู้รับบริการ : {mainData.assessment_remark}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
          {/* <div className="flex justify-end space-x-4 border-t pt-6">
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
            >
              ย้อนกลับ
            </button>
          </div> */}
          {/* <div className="flex justify-end space-x-4 border-t pt-6">
            <button
              type="submit"
              className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
            >
              {isEditMode ? "บันทึกการเปลี่ยนแปลง" : "บันทึก"}
            </button>

            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
            >
              ยกเลิก
            </button>
          </div> */}
        </form>
      </div>

      {/* Modal สำหรับเพิ่มโครงการใหม่ - แยกออกมาไว้นอก form เพื่อป้องกันปัญหา nested form */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleAddNewProject}
      />
    </div>
  );
}
