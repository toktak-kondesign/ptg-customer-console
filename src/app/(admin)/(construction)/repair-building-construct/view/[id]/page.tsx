"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import { formatDateThai } from "@/utils/dateUtils";
import TableActions from "@/components/ui/table/TableActions";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import DynamicStepper, {
  StepData,
} from "@/components/ui/stepper/DynamicStepper";
import Select2 from "@/components/ui/select/Select2";
import ProjectModal from "@/components/ui/modal/ProjectModal";
import Radio from "@/components/form/input/Radio";
import { Checkbox } from "antd";
import Star from "@/components/ui/badges/StarDisplay";

/** ========= เพิ่มสำหรับดึงข้อมูลแบบหน้า view ด้านล่าง ========= */
import callApi, { API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/auth/AuthContext";

/** ==== Types (ย่อให้พอใช้งาน) ==== */
type ExistingFile = { name: string; path: string };

interface ServiceReqListItem {
  EquipID: string;
  EquipDescription: string;
  repair_type_id: string;
  repair_list_id?: string; // อาจมาเป็น "repairTypeId/repairListId"
  problem_detail?: string;
  repair_list?: { repair_list_id: string; repair_list_name?: string }[];
  FileData?: { file_id?: number; file_name: string; linkFile?: string }[];
}

interface ViewApiShape {
  ticket_no?: string;
  serviceReq_date?: string; // "YYYY-MM-DD"
  create_by?: number;
  create_by_name?: string;
  create_date?: string;
  empCode?: string;
  positions?: string | null;
  serviceReqList?: ServiceReqListItem[];
  serviceReqListData?: ServiceReqListItem[];
  repair_type_id?: string;
  serviceStatus_id?: number;
  approve_date_step2?: string | null;
  approve_date_step3?: string | null;
  approve_date_step5?: string | null;
  approve_date_step6?: string | null;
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
  const [statusOptions, setStatusOptions] = useState<StatusOption[]>([]);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<string>("");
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

  const [equipmentType, setEquipmentType] = useState<string>(
    "building-n-contruction"
  );
  const [selectedEquipment, setSelectedEquipment] = useState<string>("");

  type EquipmentData = {
    registrationNumber: string;
    engineNumber: string;
    equipmentType: string;
    phoneNumber: string;
    brand: string;
    model: string;
    employeeId: string;
    name: string;
  };
  const [equipmentDetails, setEquipmentDetails] =
    useState<EquipmentData | null>(null);

  type Problem = {
    id: number;
    equipment: EquipmentData | null;
    description: string;
    additionalDetails: string;
  };
  const [problemDetails, setProblemDetails] = useState<Problem[]>([]);
  const [newProblem, setNewProblem] = useState<Problem>({
    id: 0,
    equipment: null,
    description: "",
    additionalDetails: "",
  });

  // mock เริ่มต้น (จะถูกแทนด้วย API)
  const [attachedFiles, setAttachedFiles] = useState<ExistingFile[]>([
    { name: "แบบแปลนก่อสร้าง_1.pdf", path: "" },
    { name: "แบบแปลนก่อสร้าง_2.pdf", path: "" },
    { name: "แบบแปลนก่อสร้าง_3.pdf", path: "" },
    { name: "บริเวณหน้าอาคาร.jpg", path: "" },
  ]);

  // stepper mock (จะ mark active ตาม approve step ให้บางส่วน)
   const serviceRequestSteps: StepData[] = [
     {
       stepNumber: 1,
       title: "แจ้งซ่อม",
       name: employeeInfo?.name,
       position: employeeInfo?.position ?? "-",
       dateTime: formattedCurrentDate,
       isActive: true,
     },
     { stepNumber: 2, title: "ผู้จัดการฝ่าย", isActive: false },
     { stepNumber: 3, title: "ผู้จัดการฝ่ายอำนวยการ", isActive: false },
     { stepNumber: 4, title: "วิศวกรที่ได้รับมอบหมาย", isActive: false },
     { stepNumber: 5, title: "ผู้จัดการฝ่ายอนุมัติ BOQ", isActive: false },
     { stepNumber: 6, title: "MD อนุมัติ BOQ", isActive: false },
   ];

  // แสดงเลขที่เอกสาร/สถานะบนหัวข้อ (คง UI เดิมไว้ แค่เปลี่ยนค่าข้างใน)
  const [ticketNoText, setTicketNoText] = useState<string>("JR6803300001");
  const [statusText, setStatusText] = useState<string>(
    "รออนุมัติเปิดใบแจ้งซ่อม"
  );

  const [serviceStatusId, setServiceStatusId] = useState<number | undefined>(
    undefined
  );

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
          position: u.positions ?? prev.position,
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

  /** ====== ดึงข้อมูลแจ้งซ่อมจริง (แบบเดียวกับหน้า view ด้านล่าง) ====== */
  useEffect(() => {
    if (!isEditMode || !id || id === "new") return;

    (async () => {
      try {
        const res = await callApi<ViewApiShape>(
          `${API_BASE_URL}/v1/repair-building-construct/view/${id}`,
          "GET"
        );

        // วันที่
        if (res?.create_date) {
          const d = new Date(res.create_date.replace(" ", "T"));
          setFormattedCurrentDate(formatDateThai(d));
        }

        // เลขที่ใบงาน
        if (res?.ticket_no) setTicketNoText(res.ticket_no);

        // สถานะ (แปลงแบบง่าย ๆ จาก serviceStatus_id)
        if (typeof res?.serviceStatus_id === "number") {
          setServiceStatusId(res.serviceStatus_id);
        }

        // ดึง list รายการ (รองรับ 2 key)
        const list = (res.serviceReqList ??
          res.serviceReqListData ??
          []) as ServiceReqListItem[];
        const first = list[0];
        if (first) {
          // รายละเอียดปัญหา
          setNewProblem((p) => ({
            ...p,
            additionalDetails: first.problem_detail || "",
          }));

          // ติ๊กหมวดหมู่ (ดัดแปลงแบบ heuristic ถ้ายังไม่มี mapping จริง)
          // คุณสามารถ map จาก repair_type_id -> structure/electrical/plumbing ได้เองภายหลัง
          setChecked((prev) => ({
            structure: true,
            electrical: false,
            plumbing: false,
          }));

          // ไฟล์แนบ
          const files: ExistingFile[] =
            (first.FileData ?? [])
              .filter((f) => !!f.file_name)
              .map((f) => ({
                name: String(f.file_name),
                path: String(f.linkFile ?? ""),
              })) ?? [];
          if (files.length) setAttachedFiles(files);
        }
      } catch (err) {
        console.error("load view error:", err);
      }
    })();
  }, [id, isEditMode]);

  /** ====== ที่เหลือคง UI เดิมทั้งหมด ====== */

  // ticket log mock (เดิม)
  const ticketDetails = {
    reqLog: [
      {
        serviceReqLog_id: 1,
        log_title: "บันทึกใบแจ้งซ่อม",
        log_date: "2025-10-08T17:44:00",
        log_by_name: "นายบุญกิจ อ่ำขัน",
        log_description: `บันทึกใบแจ้งซ่อมเลขที่ ${ticketNoText}`,
      },
    ],
  };

  const mainData = { assessment_star: 0, assessment_remark: "-" };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    Swal.fire({
      title: "บันทึกสำเร็จ!",
      text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}ประเภทงานซ่อมเรียบร้อยแล้ว`,
      icon: "success",
      confirmButtonText: "ตกลง",
    }).then(() => router.push("/repair-building-construct"));
  };

  const handleCancel = () => router.push("/repair-building-construct");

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
                value={employeeInfo.position}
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
                      {employeeInfo.position}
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

                {/* ช่องเลือกเดิม ทั้งหมด disabled คงเดิม */}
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
                    <option value="">เลขที่/ชื่ออาคาร</option>
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2">
                    <Checkbox
                      id="structure"
                      disabled
                      checked={checked.structure}
                      onChange={() => handleCheck("structure")}
                    />
                    <span>งานโครงสร้าง</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox
                      id="electrical"
                      disabled
                      checked={checked.electrical}
                      onChange={() => handleCheck("electrical")}
                    />
                    <span>งานระบบไฟฟ้า</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox
                      id="plumbing"
                      disabled
                      checked={checked.plumbing}
                      onChange={() => handleCheck("plumbing")}
                    />
                    <span>งานระบบประปา</span>
                  </label>
                </div>

                <div className="mt-4">
                  <h3 className="text-sm font-bold text-gray-700 mb-1">
                    รายละเอียดของปัญหาที่แจ้งซ่อม :
                  </h3>
                  <div className="mt-1 p-3 bg-gray-50 rounded-md border border-gray-200 min-h-[100px]">
                    <p className="text-sm text-gray-900 whitespace-pre-wrap">
                      {newProblem.additionalDetails || (
                        <span className="text-gray-400 italic">
                          ไม่มีรายละเอียดเพิ่มเติม
                        </span>
                      )}
                    </p>
                  </div>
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
                            if (file.path)
                              window.open(
                                file.path,
                                "_blank",
                                "noopener,noreferrer"
                              );
                          }}
                        >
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

          {/* ปุ่มเดิม */}
          {/* <div className="flex justify-end space-x-4 border-t pt-6">
            ...
          </div> */}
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
