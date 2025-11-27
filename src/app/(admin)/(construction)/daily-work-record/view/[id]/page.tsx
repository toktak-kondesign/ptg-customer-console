"use client";
import * as React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Select, { MultiValue } from "react-select";
import { AsyncPaginate, type LoadOptions } from "react-select-async-paginate";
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
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import callApi, { API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/auth/AuthContext";
import Checkbox from "@/components/form/input/Checkbox";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import {
  getServiceStatusByRunningNo,
  REPAIR_TYPE_PJ,
} from "@/components/pj/constant";

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale("th");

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
  type: string;
}

interface UnderTakerOption {
  value: string;
  label: string;
  running_no: number;
}

interface SupplierOption {
  value: string;
  label: string;
  running_no: number;
}

interface User {
  running_no: number;
  user_id: string;
  prefix_name: string;
  firstName_th: string;
  lastName_th: string;
  company_id: string;
  company_name: string;
}

// Interface สำหรับ Child Item (รายการย่อย)
interface ChildItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
  // ราคาตาม BOQ แต่ละหมวด
  materialPricePerUnit: number;
  materialTotal: number;
  laborPricePerUnit: number;
  laborTotal: number;
  laborExternalPricePerUnit: number;
  laborExternalTotal: number;
  otherPricePerUnit: number;
  otherTotal: number;
}

// Interface สำหรับ Parent Item (รายการหลัก)
interface ParentItem {
  id: string;
  itemNo: number;
  name: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
  totalPrice: number;
  materialPricePerUnit: number;
  materialTotal: number;
  laborPricePerUnit: number;
  laborTotal: number;
  laborExternalPricePerUnit: number;
  laborExternalTotal: number;
  children: ChildItem[];
  isEditing?: boolean;
}

export default function BuildingNConstructionFormPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id as string;
  const mode = searchParams?.get("mode");
  const isEditMode = id !== "new";
  const isViewMode = mode === "view";
  const { user } = useAuth();

  const [activeDailyWorkTab, setActiveDailyWorkTab] = useState<
    "worker" | "engineer" | "safety"
  >("worker");

  // Fix hydration error - only render select components on client
  const [isMounted, setIsMounted] = useState(false);

  const [checked, setChecked] = useState<number>(0);
  const [options, setOptions] = useState<UnderTakerOption[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<UnderTakerOption[]>(
    []
  );
  const [selectedSuppliers, setSelectedSuppliers] = useState<SupplierOption[]>(
    []
  );
  const [acceptTerms, setAcceptTerms] = useState(false);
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

  // Daily work state
  const [dailyWorkData, setDailyWorkData] = useState<
    Array<{
      id: number;
      name: string;
      wageRate: number;
      activities: number;
      normalStart: string;
      normalEnd: string;
      otStart: string;
      otEnd: string;
      totalWage: number;
      wagePerActivity: number;
    }>
  >([]);
  //   const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] =
    useState<string>("PTG6612-00001");

  const loadDailyWorkData = useCallback(() => {
    const mockData = [
      {
        id: 1,
        name: "นายวรินทร์ เมืองลาย",
        wageRate: 600,
        activities: 1,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 8.0,
        wagePerActivity: 600,
      },
      {
        id: 2,
        name: "นายธวัชชัย ทองสุข",
        wageRate: 550,
        activities: 1,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 8.0,
        wagePerActivity: 550,
      },
      {
        id: 3,
        name: "นายสำเริง ฉางวัง",
        wageRate: 550,
        activities: 1,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 8.0,
        wagePerActivity: 550,
      },
      {
        id: 4,
        name: "นายสุดใจ บัวเดช",
        wageRate: 440,
        activities: 1,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 8.0,
        wagePerActivity: 440,
      },
      {
        id: 5,
        name: "นายสมรักษ์ แก้วอุดม",
        wageRate: 490,
        activities: 1,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 8.0,
        wagePerActivity: 490,
      },
      {
        id: 6,
        name: "นายบรรจบ รอดสีแสน",
        wageRate: 400,
        activities: 1,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 8.0,
        wagePerActivity: 400,
      },
    ];
    setDailyWorkData(mockData);
  }, []);
  // State สำหรับจัดการ Parent-Child Items
  const [projectItems, setProjectItems] = useState<ParentItem[]>([
    {
      id: "parent-1",
      itemNo: 1,
      name: "งานคอนกรีตผสมเสร็จ",
      quantity: 100.0,
      unit: "คิว",
      pricePerUnit: 3175.0,
      total: 317500.0,
      laborPricePerUnit: 80,
      laborTotal: 8000,
      laborExternalPricePerUnit: 0,
      laborExternalTotal: 0,
      materialPricePerUnit: 0,
      materialTotal: 0,
      totalPrice: 325500.0,
      children: [
        {
          id: "child-1-1",
          name: "คอนกรีตผสมเสร็จ St240Ksc.",
          quantity: 100,
          unit: "คิว",
          pricePerUnit: 1800.0,
          laborPricePerUnit: 0,
          laborTotal: 0,
          laborExternalPricePerUnit: 0,
          laborExternalTotal: 0,
          materialPricePerUnit: 0,
          materialTotal: 0,
          otherPricePerUnit: 0,
          otherTotal: 0,
          total: 180000.0,
        },
        {
          id: "child-1-2",
          name: "วายเมท3.8มม.",
          quantity: 50.0,
          unit: "ตร.ม",
          pricePerUnit: 2750.0,
          laborPricePerUnit: 0,
          laborTotal: 0,
          laborExternalPricePerUnit: 0,
          laborExternalTotal: 0,
          materialPricePerUnit: 0,
          materialTotal: 0,
          otherPricePerUnit: 0,
          otherTotal: 0,
          total: 137500.0,
        },
        {
          id: "child-1-3",
          name: "ค่าแรงเทคอนกรีต",
          quantity: 100,
          unit: "ตร.ม",
          pricePerUnit: 0,
          laborPricePerUnit: 80,
          laborTotal: 8000,
          laborExternalPricePerUnit: 0,
          laborExternalTotal: 0,
          materialPricePerUnit: 0,
          materialTotal: 0,
          otherPricePerUnit: 0,
          otherTotal: 0,
          total: 8000,
        },
      ],
    },
  ]);
  // State สำหรับ inline editing (สำหรับอนาคต)
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingChildId, setEditingChildId] = useState<string | null>(null);

  // State สำหรับจัดการ Tab
  const [activeExpenseTab, setActiveExpenseTab] = useState<
    "estimated" | "actual"
  >("estimated");

  // ข้อมูล options สำหรับ ประเภทอาคาร
  const buildingTypeOptions = [
    { value: "PTG-M", label: "PTG-M" },
    { value: "PTG-MD", label: "PTG-MD" },
  ];

  // ข้อมูล options สำหรับ โครงการ
  const [projectOptions, setProjectOptions] = useState<
    Array<{ value: string; label: string }>
  >([
    {
      value: "PTG6612-00003",
      label: "PTG6612-00003, โครงการปรับปรุงอาคารสำนักงานใหญ่",
    },
    {
      value: "PTG6612-00002",
      label: "PTG6612-00002, โครงการก่อสร้างห้องประชุมสาขาเชียงใหม่",
    },
    {
      value: "PTG6612-00004",
      label: "PTG6612-00004, โครงการซ่อมแซมอาคารคลังสินค้า",
    },
    {
      value: "PTG6612-00001",
      label: "PTG6612-00001, โครงการติดตั้งระบบความปลอดภัย",
    },
    {
      value: "PTG6612-00005",
      label: "PTG6612-00005, โครงการปรับปรุงภูมิทัศน์",
    },
  ]);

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

  // ==================== Functions สำหรับจัดการ Parent Items ====================

  // เพิ่ม Parent Item ใหม่
  const handleAddParentItem = async () => {
    const { value: formValues } = await Swal.fire({
      title: "เพิ่มรายการหลัก",
      html: `
                <div style="text-align: left; padding: 0 10px;">
                    <div class="form-group">
                        <label class="form-label">ชื่อรายการ <span style="color: #ef4444;">*</span></label>
                        <input id="parent-name" class="compact-input" placeholder="ระบุชื่อรายการ" />
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                        <div class="form-group">
                            <label class="form-label">ปริมาณ</label>
                            <input id="parent-quantity" type="number" class="compact-input" placeholder="0" step="0.01" />
                        </div>
                        <div class="form-group">
                            <label class="form-label">หน่วย</label>
                            <input id="parent-unit" class="compact-input" placeholder="เช่น ตร.ว, ตร.ม" />
                        </div>
                    </div>
                </div>
            `,
      width: "500px",
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "เพิ่มรายการ",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#3085d6",
      customClass: {
        popup: "compact-modal",
        title: "compact-title",
      },
      preConfirm: () => {
        const name = (
          document.getElementById("parent-name") as HTMLInputElement
        )?.value;
        const quantity = parseFloat(
          (document.getElementById("parent-quantity") as HTMLInputElement)
            ?.value || "0"
        );
        const unit = (
          document.getElementById("parent-unit") as HTMLInputElement
        )?.value;

        if (!name) {
          Swal.showValidationMessage("กรุณาระบุชื่อรายการ");
          return false;
        }

        return { name, quantity, unit };
      },
    });

    if (formValues) {
      const newItemNo = projectItems.length + 1;

      const newParentItem: ParentItem = {
        id: `parent-${Date.now()}`,
        itemNo: newItemNo,
        name: formValues.name,
        quantity: formValues.quantity,
        unit: formValues.unit || "",
        totalPrice: 0,
        children: [],
      };

      setProjectItems([...projectItems, newParentItem]);

      Swal.fire({
        title: "เพิ่มรายการสำเร็จ!",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    }
  };

  // แก้ไข Parent Item
  const handleUpdateParentItem = (
    itemId: string,
    field: keyof ParentItem,
    value: any
  ) => {
    setProjectItems((prevItems) =>
      prevItems.map((item) => {
        if (item.id === itemId) {
          const updatedItem = { ...item, [field]: value };
          // คำนวณ totalPrice ใหม่ถ้าจำเป็น
          if (field === "quantity" || field === "unit") {
            updatedItem.totalPrice = calculateParentTotal(updatedItem);
          }
          return updatedItem;
        }
        return item;
      })
    );
  };

  // ลบ Parent Item (พร้อม Children)
  const handleDeleteParentItem = (itemId: string) => {
    const item = projectItems.find((p) => p.id === itemId);
    if (!item) return;

    Swal.fire({
      title: "ยืนยันการลบ",
      html: `
                <p>คุณต้องการลบรายการ "<strong>${
                  item.name
                }</strong>" หรือไม่?</p>
                ${
                  item.children.length > 0
                    ? `<p class="text-red-600 mt-2">รายการนี้มีรายการย่อย ${item.children.length} รายการ<br/>ซึ่งจะถูกลบไปด้วย</p>`
                    : ""
                }
            `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "ใช่, ลบเลย",
      cancelButtonText: "ยกเลิก",
    }).then((result) => {
      if (result.isConfirmed) {
        setProjectItems((prevItems) =>
          prevItems.filter((p) => p.id !== itemId)
        );
        Swal.fire("ลบสำเร็จ!", "รายการถูกลบเรียบร้อยแล้ว", "success");
      }
    });
  };

  // คำนวณยอดรวมของ Parent Item จาก Children
  const calculateParentTotal = (parentItem: ParentItem): number => {
    return parentItem.children.reduce((sum, child) => sum + child.total, 0);
  };

  // ==================== Functions สำหรับจัดการ Child Items ====================

  // เพิ่ม Child Item ใหม่
  const handleAddChildItem = async (parentId: string) => {
    const parent = projectItems.find((p) => p.id === parentId);
    if (!parent) return;

    const { value: formValues } = await Swal.fire({
      title: `เพิ่มรายการย่อย - ${parent.name}`,
      html: `
                <div class="scroll-container" style="text-align: left;">
                    <div class="form-group">
                        <label class="form-label">ชื่อรายการย่อย <span style="color: #ef4444;">*</span></label>
                        <input id="child-name" class="compact-input" placeholder="ระบุชื่อรายการย่อย" />
                    </div>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                        <div class="form-group">
                            <label class="form-label">ปริมาณ</label>
                            <input id="child-quantity" type="number" class="compact-input" placeholder="0" step="0.01" value="0" />
                        </div>
                        <div class="form-group">
                            <label class="form-label">หน่วย</label>
                            <input id="child-unit" class="compact-input" placeholder="เช่น ตร.ว, ตร.ม" />
                        </div>
                    </div>

                    <div class="section-divider">
                        <div class="section-title">ค่าวัสดุ</div>
                        <div class="form-group">
                            <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                            <input id="child-price" type="number" class="compact-input" placeholder="0.00" step="0.01" value="0" />
                        </div>
                    </div>

                    <div class="section-divider">
                        <div class="section-title">ค่าแรงผู้รับเหมาภายใน (PTG)</div>
                        <div class="form-group">
                            <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                            <input id="child-labor" type="number" class="compact-input" placeholder="0.00" step="0.01" value="0" />
                        </div>
                    </div>

                    <div class="section-divider">
                        <div class="section-title">ค่าแรงผู้รับเหมาภายนอก (Outsourcing)</div>
                        <div class="form-group">
                            <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                            <input id="child-equipment" type="number" class="compact-input" placeholder="0.00" step="0.01" value="0" />
                        </div>
                    </div>

                    <div class="section-divider">
                        <div class="section-title">ค่าจ้างเหมา (วัสดุ+ค่าแรง)</div>
                        <div class="form-group">
                            <label class="form-label">ราคาต่อหน่วย (บาท)</label>
                            <input id="child-other" type="number" class="compact-input" placeholder="0.00" step="0.01" value="0" />
                        </div>
                    </div>
                </div>
            `,
      width: "550px",
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "เพิ่มรายการ",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#3085d6",
      customClass: {
        popup: "compact-modal",
      },
      preConfirm: () => {
        const name = (document.getElementById("child-name") as HTMLInputElement)
          ?.value;
        const quantity = parseFloat(
          (document.getElementById("child-quantity") as HTMLInputElement)
            ?.value || "0"
        );
        const unit = (document.getElementById("child-unit") as HTMLInputElement)
          ?.value;
        const pricePerUnit = parseFloat(
          (document.getElementById("child-price") as HTMLInputElement)?.value ||
            "0"
        );
        const laborPricePerUnit = parseFloat(
          (document.getElementById("child-labor") as HTMLInputElement)?.value ||
            "0"
        );
        const equipmentPricePerUnit = parseFloat(
          (document.getElementById("child-equipment") as HTMLInputElement)
            ?.value || "0"
        );
        const otherPricePerUnit = parseFloat(
          (document.getElementById("child-other") as HTMLInputElement)?.value ||
            "0"
        );

        if (!name) {
          Swal.showValidationMessage("กรุณาระบุชื่อรายการย่อย");
          return false;
        }

        return {
          name,
          quantity,
          unit,
          pricePerUnit,
          laborPricePerUnit,
          equipmentPricePerUnit,
          otherPricePerUnit,
        };
      },
    });

    if (formValues) {
      const newChildItem: ChildItem = {
        id: `child-${Date.now()}`,
        name: formValues.name,
        quantity: formValues.quantity,
        unit: formValues.unit || "",
        pricePerUnit: formValues.pricePerUnit,
        total: formValues.quantity * formValues.pricePerUnit,
        materialPricePerUnit: formValues.pricePerUnit,
        materialTotal: formValues.quantity * formValues.pricePerUnit,
        laborPricePerUnit: formValues.laborPricePerUnit,
        laborTotal: formValues.quantity * formValues.laborPricePerUnit,
        laborExternalPricePerUnit: formValues.equipmentPricePerUnit,
        laborExternalTotal:
          formValues.quantity * formValues.equipmentPricePerUnit,
        otherPricePerUnit: formValues.otherPricePerUnit,
        otherTotal: formValues.quantity * formValues.otherPricePerUnit,
      };

      setProjectItems((prevItems) =>
        prevItems.map((item) => {
          if (item.id === parentId) {
            const updatedChildren = [...item.children, newChildItem];
            const newTotalPrice = updatedChildren.reduce(
              (sum, child) => sum + child.total,
              0
            );
            return {
              ...item,
              children: updatedChildren,
              totalPrice: newTotalPrice,
            };
          }
          return item;
        })
      );

      Swal.fire({
        title: "เพิ่มรายการสำเร็จ!",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    }
  };

  // แก้ไข Child Item
  const handleUpdateChildItem = (
    parentId: string,
    childId: string,
    field: keyof ChildItem,
    value: any
  ) => {
    setProjectItems((prevItems) =>
      prevItems.map((parent) => {
        if (parent.id === parentId) {
          const updatedChildren = parent.children.map((child) => {
            if (child.id === childId) {
              const updatedChild = { ...child, [field]: value };
              // คำนวณยอดรวมอัตโนมัติ
              if (field === "quantity" || field === "pricePerUnit") {
                updatedChild.total =
                  updatedChild.quantity * updatedChild.pricePerUnit;
              }
              if (field === "quantity" || field === "materialPricePerUnit") {
                updatedChild.materialTotal =
                  updatedChild.quantity * updatedChild.materialPricePerUnit;
              }
              if (field === "quantity" || field === "laborPricePerUnit") {
                updatedChild.laborTotal =
                  updatedChild.quantity * updatedChild.laborPricePerUnit;
              }
              if (
                field === "quantity" ||
                field === "laborExternalPricePerUnit"
              ) {
                updatedChild.laborExternalTotal =
                  updatedChild.quantity *
                  updatedChild.laborExternalPricePerUnit;
              }
              if (field === "quantity" || field === "otherPricePerUnit") {
                updatedChild.otherTotal =
                  updatedChild.quantity * updatedChild.otherPricePerUnit;
              }
              return updatedChild;
            }
            return child;
          });

          // อัปเดต totalPrice ของ parent
          const newTotalPrice = updatedChildren.reduce(
            (sum, child) => sum + child.total,
            0
          );

          return {
            ...parent,
            children: updatedChildren,
            totalPrice: newTotalPrice,
          };
        }
        return parent;
      })
    );
  };

  // ลบ Child Item
  const handleDeleteChildItem = (parentId: string, childId: string) => {
    const parent = projectItems.find((p) => p.id === parentId);
    const child = parent?.children.find((c) => c.id === childId);

    if (!child) return;

    Swal.fire({
      title: "ยืนยันการลบ",
      html: `คุณต้องการลบรายการ "<strong>${child.name}</strong>" หรือไม่?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "ใช่, ลบเลย",
      cancelButtonText: "ยกเลิก",
    }).then((result) => {
      if (result.isConfirmed) {
        setProjectItems((prevItems) =>
          prevItems.map((parent) => {
            if (parent.id === parentId) {
              const updatedChildren = parent.children.filter(
                (c) => c.id !== childId
              );
              const newTotalPrice = updatedChildren.reduce(
                (sum, child) => sum + child.total,
                0
              );
              return {
                ...parent,
                children: updatedChildren,
                totalPrice: newTotalPrice,
              };
            }
            return parent;
          })
        );
        Swal.fire("ลบสำเร็จ!", "รายการถูกลบเรียบร้อยแล้ว", "success");
      }
    });
  };

  // คำนวณยอดรวมทั้งหมด
  const calculateGrandTotal = (): number => {
    return projectItems.reduce((sum, parent) => sum + parent.totalPrice, 0);
  };

  useEffect(() => {
    const now = new Date();
    setFormattedCurrentDate(formatDateThai(now));
    setFormattedRequestDate(formatDateThai(now));

    // Set default date for daily work to today
    setSelectedWorkDateObj(dayjs());

    // Load initial daily work data
    const mockData = [
      {
        id: 1,
        name: "นายวรินทร์ เมืองลาย",
        wageRate: 600,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 1.0,
        wagePerActivity: 600,
      },
      {
        id: 2,
        name: "นายธวัชชัย ทองสุข",
        wageRate: 550,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 1.0,
        wagePerActivity: 550,
      },
      {
        id: 3,
        name: "นายสำเริง ฉางวัง",
        wageRate: 550,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 1.0,
        wagePerActivity: 550,
      },
      {
        id: 4,
        name: "นายสุดใจ บัวเดช",
        wageRate: 440,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 1.0,
        wagePerActivity: 440,
      },
      {
        id: 5,
        name: "นายสมรักษ์ แก้วอุดม",
        wageRate: 490,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 1.0,
        wagePerActivity: 490,
      },
      {
        id: 6,
        name: "นายบรรจบ รอดสีแสน",
        wageRate: 400,
        normalStart: "8.00",
        normalEnd: "17.00",
        otStart: "",
        otEnd: "",
        totalWage: 1.0,
        wagePerActivity: 400,
      },
    ];

    setDailyWorkData(mockData);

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

    // Mark component as mounted to prevent hydration errors
    setIsMounted(true);
  }, []);

  // Clean up invalid query parameters
  useEffect(() => {
    const typeParam = searchParams?.get("type");
    const noParam = searchParams?.get("no");

    if (
      typeParam === "undefined" ||
      typeParam === "null" ||
      noParam === "" ||
      noParam === null
    ) {
      const newUrl = new URL(window.location.href);
      if (typeParam === "undefined" || typeParam === "null") {
        newUrl.searchParams.delete("type");
      }
      if (noParam === "" || noParam === null) {
        newUrl.searchParams.delete("no");
      }
      window.history.replaceState({}, "", newUrl.toString());
    }
  }, [searchParams]);

  // Fetch undertaker list when user is available
  useEffect(() => {
    if (user?.company_id) {
      fetchUnderTakerList();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.company_id]);

  // Set mock data for View Mode
  useEffect(() => {
    if (isViewMode) {
      // Mock data for selected workers (ช่าง PTG)
      setChecked(0); // เลือกใช้คนงานของ PTG
      //   setSelectedOptions([
      //     { value: "1", label: "นายวรินทร์ เมืองลาย - ช่างก่อสร้าง" },
      //     { value: "2", label: "นายธวัชชัย ทองสุข - ช่างไฟฟ้า" },
      //     { value: "3", label: "นายสำเริง ฉางวัง - ช่างประปา" },
      //     { value: "4", label: "นายสุดใจ บัวเดช - ช่างเชื่อม" },
      //     { value: "5", label: "นายสมรักษ์ แก้วอุดม - ช่างเชื่อม" },
      //     { value: "6", label: "นายบรรจบ รอดสีแสน - ช่างเชื่อม" },
      //   ]);

      // Mock data for documents (ส่วนที่ 2)
      setConstructionDocs({
        boq: {
          checked: true,
          file: new File([""], "BOQ_โครงการปรับปรุงอาคาร_2024.xlsx", {
            type: "application/vnd.ms-excel",
          }),
        },
        workPlan: {
          checked: true,
          file: new File([""], "แผนการดำเนินงาน_ปี2568.pdf", {
            type: "application/pdf",
          }),
        },
        safetyPlan: { checked: false, file: null },
        certificate: { checked: false, file: null },
        layout: { checked: false, file: null },
        other: { checked: false, file: null },
      });
    }
  }, [isViewMode]);

  const [equipmentType, setEquipmentType] = useState<string>(
    "building-n-contruction"
  );

  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [workDays, setWorkDays] = useState<string>("");
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [activeCalendar, setActiveCalendar] = useState<
    "start" | "end" | "work" | null
  >(null);
  const [selectedEquipment, setSelectedEquipment] = useState<string>("");

  // Refs for calendar positioning
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const [equipmentDetails, setEquipmentDetails] =
    useState<EquipmentData | null>(null);
  const [problemDetails, setProblemDetails] = useState<Problem[]>([]);
  const [newProblem, setNewProblem] = useState<Problem>({
    id: 0,
    equipment: null,
    description: "",
    additionalDetails: "",
    type: "boq",
  });
  const attachedFiles = [
    { name: "แบบแปลนก่อสร้าง_1.pdf", path: "" },
    { name: "แบบแปลนก่อสร้าง_2.pdf", path: "" },
    { name: "แบบแปลนก่อสร้าง_3.pdf", path: "" },
    { name: "บริเวณหน้าอาคาร.jpg", path: "" },
  ];

  // State for construction documents
  const [constructionDocs, setConstructionDocs] = useState({
    boq: { checked: false, file: null as File | null },
    workPlan: { checked: false, file: null as File | null },
    safetyPlan: { checked: false, file: null as File | null },
    certificate: { checked: false, file: null as File | null },
    other: { checked: false, files: [] as File[], description: "" },
  });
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

  // Format date as Buddhist Era (BE)
  // Format date as Buddhist Era (BE)
  // State for date options dropdown
  const [dateOptions, setDateOptions] = useState<
    Array<{ value: string; label: string; dateObj: dayjs.Dayjs }>
  >([]);
  const formatToBuddhistDate = (date: dayjs.Dayjs | null): string => {
    if (!date) return "";
    return date.format("DD MMMM BBBB"); // BBBB is Buddhist year in Thai
  };

  // Generate date options after formatToBuddhistDate is available
  useEffect(() => {
    const options = [];
    for (let i = 0; i < 5; i++) {
      const date = dayjs().subtract(i, "day");
      options.push({
        value: date.format("YYYY-MM-DD"),
        label: formatToBuddhistDate(date),
        dateObj: date,
      });
    }
    setDateOptions(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle date selection
  const handleDateSelect = (date: dayjs.Dayjs) => {
    console.log(
      "Date selected:",
      date.format("YYYY-MM-DD"),
      "for:",
      activeCalendar
    );

    if (activeCalendar === "start") {
      setStartDate(formatToBuddhistDate(date));
      setStartDateObj(date);
    } else if (activeCalendar === "end") {
      setEndDate(formatToBuddhistDate(date));
      setEndDateObj(date);
    } else if (activeCalendar === "work") {
      setSelectedWorkDateObj(date);
    }

    setCalendarOpen(false);
    setActiveCalendar(null);
  };

  // Open calendar for specific input
  const openCalendar = (type: "start" | "end" | "work") => {
    console.log("Opening calendar for:", type);
    console.log("Current calendarOpen state:", calendarOpen);
    setActiveCalendar(type);
    setCalendarOpen(true);
    console.log("Calendar should now be open");
  };

  // Handle Escape key to close calendar
  useEffect(() => {
    if (!calendarOpen) return;

    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        console.log("Escape key pressed, closing calendar");
        setCalendarOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscapeKey);

    return () => {
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [calendarOpen]);

  // Debug: Track calendarOpen state changes
  useEffect(() => {
    console.log("calendarOpen state changed to:", calendarOpen);
    console.log("activeCalendar:", activeCalendar);
  }, [calendarOpen, activeCalendar]);

  // Store actual dayjs objects for date comparison
  const [startDateObj, setStartDateObj] = React.useState<dayjs.Dayjs | null>(
    null
  );
  const [endDateObj, setEndDateObj] = React.useState<dayjs.Dayjs | null>(null);
  const [selectedWorkDateObj, setSelectedWorkDateObj] =
    React.useState<dayjs.Dayjs | null>(null);

  // Lightbox state
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Mock daily work images
  const dailyWorkImages = [
    "/images/dailyWorks/test/pic01.jpg",
    "/images/dailyWorks/test/pic02.jpg",
    "/images/dailyWorks/test/pic03.jpg",
    "/images/dailyWorks/test/pic04.jpg",
    "/images/dailyWorks/test/pic05.jpg",
  ];
  const dailyWorkImagesAfter = [
    "/images/dailyWorks/test/pic06.jpg",
    "/images/dailyWorks/test/pic07.jpg",
    "/images/dailyWorks/test/pic08.jpg",
    "/images/dailyWorks/test/pic09.jpg",
    "/images/dailyWorks/test/pic10.jpg",
  ];
  // Combined all images for lightbox
  const allDailyWorkImages = [...dailyWorkImages, ...dailyWorkImagesAfter];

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

  const mockWorkDetail = `วันนี้ทีมงานได้เริ่มดำเนินการเทพื้นปูนในพื้นที่โครงการตามแผนงานที่วางไว้ โดยได้เริ่มทำการเตรียมพื้นที่ตั้งแต่เวลา 08:00 น. \n\nขั้นตอนการทำงาน:\n1. ทำความสะอาดพื้นที่และปรับระดับพื้น\n2. วางเหล็กเส้นและติดตั้งตาข่ายเหล็ก\n3. ตรวจสอบระดับความสูงก่อนเทปูน\n4. ผสมปูนตามสูตรที่กำหนด (อัตราส่วน 1:2:4)\n5. เทปูนและปาดให้เรียบ\n\nพื้นที่ที่ดำเนินการเสร็จในวันนี้ประมาณ 150 ตารางเมตร ใช้ปูนซีเมนต์ไป 45 ถุง ทราย 3 คิว และหินเล็ก 3 คิว ทีมงานทำงานด้วยความเรียบร้อย ปลอดภัย และได้มาตรฐาน คาดว่าจะทำการบ่มปูนเป็นเวลา 7 วัน ก่อนดำเนินการในขั้นตอนถัดไป`;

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

  // Calculate work days when both dates are selected
  useEffect(() => {
    if (startDateObj && endDateObj) {
      console.log("Calculating work days...");
      console.log("Start date:", startDateObj.format("YYYY-MM-DD"));
      console.log("End date:", endDateObj.format("YYYY-MM-DD"));

      if (startDateObj.isValid() && endDateObj.isValid()) {
        const days = endDateObj.diff(startDateObj, "day") + 1; // +1 to include both start and end date
        setWorkDays(days.toString());
        console.log("Calculated work days:", days);
      }
    } else {
      console.log("Missing dates:", {
        startDateObj: !!startDateObj,
        endDateObj: !!endDateObj,
      });
    }
  }, [startDateObj, endDateObj]);

  // Position the calendar popup at center of viewport
  useEffect(() => {
    if (!calendarOpen || !activeCalendar) {
      console.log("Calendar positioning skipped:", {
        calendarOpen,
        activeCalendar,
      });
      return;
    }

    console.log("Positioning calendar at center...");
    const positionCalendar = () => {
      const calendarElement = calendarRef.current;

      console.log("Calendar element:", !!calendarElement);

      if (calendarElement) {
        // Center the calendar on screen
        const top = "50%";
        const left = "50%";

        console.log("Setting centered position");

        calendarElement.style.top = top;
        calendarElement.style.left = left;
        calendarElement.style.transform = "translate(-50%, -50%)";
        calendarElement.style.width = "320px";
      }
    };

    // Small delay to ensure element is rendered
    setTimeout(() => {
      positionCalendar();
    }, 10);

    window.addEventListener("resize", positionCalendar);

    return () => {
      window.removeEventListener("resize", positionCalendar);
    };
  }, [calendarOpen, activeCalendar]);

  // Handle problem type change
  const handleTypeChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: string
  ) => {
    setNewProblem((prev) => ({
      ...prev,
      type: type,
    }));
  };

  // Handle construction document checkbox change
  const handleDocCheckChange = (docType: keyof typeof constructionDocs) => {
    setConstructionDocs((prev) => ({
      ...prev,
      [docType]: {
        ...prev[docType],
        checked: !prev[docType].checked,
      },
    }));
  };

  // Handle file upload for single file documents
  const handleSingleFileUpload = (
    docType: "boq" | "workPlan" | "safetyPlan" | "certificate",
    file: File | null
  ) => {
    setConstructionDocs((prev) => ({
      ...prev,
      [docType]: {
        ...prev[docType],
        file: file,
      },
    }));
  };

  // Handle file upload for "other" documents (multiple files)
  const handleOtherFilesUpload = (files: FileList | null) => {
    if (files) {
      const fileArray = Array.from(files);
      setConstructionDocs((prev) => ({
        ...prev,
        other: {
          ...prev.other,
          files: [...prev.other.files, ...fileArray],
        },
      }));
    }
  };

  // Remove file from "other" documents
  const handleRemoveOtherFile = (index: number) => {
    setConstructionDocs((prev) => ({
      ...prev,
      other: {
        ...prev.other,
        files: prev.other.files.filter((_, i) => i !== index),
      },
    }));
  };

  // Handle multi-select change for undertakers
  const handleMultiAssignChange = (newValue: MultiValue<UnderTakerOption>) => {
    setSelectedOptions([...newValue]);
  };

  // Handle multi-select change for suppliers
  const handleSupplierChange = (newValue: MultiValue<SupplierOption>) => {
    setSelectedSuppliers([...newValue]);
  };

  // Fetch undertaker list from API
  const fetchUnderTakerList = async () => {
    try {
      const response = await callApi<User[]>(
        `${API_BASE_URL}/v1/users/user-in-company-and-parent?company_id=${user?.company_id}&group_position=1`,
        "GET"
      );
      const formattedOptions = response.map((user) => ({
        value: user.user_id,
        label: `${user.firstName_th} ${user.lastName_th}`,
        running_no: user.running_no,
      }));
      setOptions(formattedOptions);
    } catch (error) {
      console.error("โหลดผู้รับผิดชอบล้มเหลว:", error);
    }
  };

  // Load supplier options with async paginate
  const loadSupplierOptions: LoadOptions<
    SupplierOption,
    never,
    { page: number } | undefined
  > = async (
    inputValue: string,
    loadedOptions: readonly SupplierOption[],
    additional: { page: number } | undefined
  ) => {
    const page = additional?.page ?? 1;
    const res = await callApi<any>(
      `${API_BASE_URL}/v1/supplier/list?page=${page}&perPage=100&order=running_no&sort=asc&search=${encodeURIComponent(
        inputValue
      )}`,
      "GET"
    );
    const options: SupplierOption[] = (res?.data ?? []).map((item: any) => ({
      value: item?.supplier_id ?? "",
      label: `[${item?.supplier_code || "—"}] ${
        item?.supplier_name?.trim() || ""
      }`,
      running_no: item?.running_no,
    }));
    return {
      options,
      hasMore: (res?.data?.length ?? 0) === 100,
      additional: {
        page: page + 1,
      },
    };
  };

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
      router.push("/approve-repair-request");
    });
  };

  // Handle cancel
  const handleCancel = () => {
    router.push("/approve-repair-request");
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
        type: "boq",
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
      name: "ผู้อำนวยการทดสอบ",
      position: "(ฝ่ายอำนวยการ)",
      dateTime: "14 มี.ค. 2568 16:08 น.",
      isActive: true,
    },
    {
      stepNumber: 4,
      title: "วิศวกรที่ได้รับมอบหมาย",
      name: "นายวิศกร ทดสอบ",
      position: "(ฝ่ายอำนวยการ)",
      dateTime: "15 มี.ค. 2568 08:08 น.",
      isActive: true,
    },
    {
      stepNumber: 5,
      title: "ผู้จัดการฝ่ายอนุมัติ BOQ",
      isActive: true,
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
        pageTitle="บันทึกการปฎิบัติงานประจำวัน"
        pageName={[
          "งานซ่อมอาคารและก่อสร้าง",
          "บันทึกการปฎิบัติงานประจำวัน",
          "รายละเอียดบันทึกการปฎิบัติงานประจำวัน",
        ]}
        paths={["", "/daily-work-record/", ""]}
      />

      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="mt-4 mb-4 flex justify-between items-center">
              <div className="flex items-center gap-4 text-lg px-4 py-2 bg-blue-300 border-blue-500 border rounded-sm">
                <label className="font-medium">วันที่ : 30 มีนาคม 2568</label>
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
                <span className="border-2 bg-red-50 border-red-500 px-2 py-2 rounded-sm">
                  {" "}
                  สถานะ :{" "}
                </span>
              </h2>

              {/* Hidden inputs to store project data */}
              <input
                type="hidden"
                name="formattedCurrentDate"
                value={formattedCurrentDate}
              />
              <input type="hidden" name="equipmentType" value={equipmentType} />
              <input
                type="hidden"
                name="selectedProject"
                value={selectedProject}
              />
              <input
                type="hidden"
                name="projectDetails"
                value={newProblem.additionalDetails}
              />
            </div>

            {isViewMode && (
              <div className="rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                  <span>การปฏิบัติงานประจำวัน</span>
                </h2>

                {/* Tab Navigation */}
                <div className="mt-4 border-b border-gray-200">
                  <nav className="flex space-x-4" aria-label="Tabs">
                    <button
                      type="button"
                      onClick={() => setActiveDailyWorkTab("worker")}
                      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                        activeDailyWorkTab === "worker"
                          ? "border-blue-500 text-blue-600"
                          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                      }`}
                    >
                      การปฏิบัติงานของช่าง
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveDailyWorkTab("engineer")}
                      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                        activeDailyWorkTab === "engineer"
                          ? "border-blue-500 text-blue-600"
                          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                      }`}
                    >
                      วิศวกรตรวจงานผู้รับเหมา
                    </button>
                  </nav>
                </div>

                {/* Tab Content: Worker */}
                {activeDailyWorkTab === "worker" && (
                  <div className="mt-4 mb-4">
                    {/* Daily Work Table */}
                    {dailyWorkData.length > 0 && (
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
                            {dailyWorkData.map((row, index) => (
                              <tr
                                key={row.id}
                                className={
                                  index % 2 === 0 ? "bg-white" : "bg-gray-50"
                                }
                              >
                                <td className="border border-gray-400 px-2 py-2 text-center">
                                  {row.id}
                                </td>
                                <td className="border border-gray-400 px-2 py-2">
                                  {row.name}
                                </td>
                                <td className="border border-gray-400 px-2 py-2 text-center">
                                  {row.wageRate}
                                </td>
                                <td className="border border-gray-400 px-2 py-2 text-center">
                                  {!isViewMode ? (
                                    <input
                                      type="text"
                                      value={row.normalStart}
                                      onChange={(e) => {
                                        const newData = [...dailyWorkData];
                                        newData[index].normalStart =
                                          e.target.value;
                                        setDailyWorkData(newData);
                                      }}
                                      className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                      placeholder="8.00"
                                    />
                                  ) : (
                                    row.normalStart
                                  )}
                                </td>
                                <td className="border border-gray-400 px-2 py-2 text-center">
                                  {!isViewMode ? (
                                    <input
                                      type="text"
                                      value={row.normalEnd}
                                      onChange={(e) => {
                                        const newData = [...dailyWorkData];
                                        newData[index].normalEnd =
                                          e.target.value;
                                        setDailyWorkData(newData);
                                      }}
                                      className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                      placeholder="17.00"
                                    />
                                  ) : (
                                    row.normalEnd
                                  )}
                                </td>
                                <td className="border border-gray-400 px-2 py-2 text-center">
                                  {!isViewMode ? (
                                    <input
                                      type="text"
                                      value={row.otStart}
                                      onChange={(e) => {
                                        const newData = [...dailyWorkData];
                                        newData[index].otStart = e.target.value;
                                        setDailyWorkData(newData);
                                      }}
                                      className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                    />
                                  ) : (
                                    row.otStart
                                  )}
                                </td>
                                <td className="border border-gray-400 px-2 py-2 text-center">
                                  {!isViewMode ? (
                                    <input
                                      type="text"
                                      value={row.otEnd}
                                      onChange={(e) => {
                                        const newData = [...dailyWorkData];
                                        newData[index].otEnd = e.target.value;
                                        setDailyWorkData(newData);
                                      }}
                                      className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                    />
                                  ) : (
                                    row.otEnd
                                  )}
                                </td>
                                <td className="border border-gray-400 px-2 py-2 text-center">
                                  {row.totalWage.toFixed(2)}
                                </td>
                                <td className="border border-gray-400 px-2 py-2 text-right">
                                  {row.wagePerActivity.toLocaleString("th-TH")}
                                </td>
                              </tr>
                            ))}
                            <tr className="bg-gray-200 font-semibold">
                              <td
                                colSpan={8}
                                className="border border-gray-400 px-2 py-2 text-center"
                              >
                                รวม
                              </td>
                              <td className="border border-gray-400 px-2 py-2 text-right">
                                {dailyWorkData
                                  .reduce(
                                    (sum, row) => sum + row.wagePerActivity,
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
                          <span className="bg-yellow-300 rounded px-3 py-1">
                            แจ่มใส
                          </span>
                        </h5>
                        <h5 className="text-md font-semibold mb-3">
                          รูปภาพก่อนการปฏิบัติงาน
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                          {dailyWorkImages.map((image, index) => (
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
                          ))}
                        </div>
                      </div>

                      <div className="mt-6">
                        <h5 className="text-md font-semibold mb-3 bg-cyan-500 text-white relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-[10%] after:h-1.5 after:bg-amber-400">
                          <div className="w-full flex justify-between items-center px-3 py-2">
                            <span className="flex-1">
                              {" "}
                              หมวดงาน : งานคอนกรีตผสมเสร็จ
                            </span>
                            <span>
                              ปริมาณงาน{" "}
                              <span className="text-xl relative">50</span> ตร.ม.
                              |{" "}
                              <span className="!text-yellow-200">
                                ความคืบหน้า{" "}
                                <span className="text-4xl relative left-2">
                                  10<span className="text-base">%</span>
                                </span>
                              </span>
                            </span>
                          </div>
                        </h5>
                      </div>

                      <div className="bg-gray-50 p-4 rounded-lg">
                        <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                          {mockWorkDetail}
                        </p>
                      </div>

                      {/* Image Gallery */}
                      <div className="mt-6">
                        <h5 className="text-md font-semibold mb-3">
                          รูปภาพหลังการปฏิบัติงาน
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                          {dailyWorkImagesAfter.map((image, index) => (
                            <div
                              key={index}
                              className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                              onClick={() =>
                                openLightbox(dailyWorkImages.length + index)
                              }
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
                          ))}
                        </div>
                      </div>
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
                            บริษัท ผาทองทุ่งสง จำกัด
                          </span>
                        </div>
                      </div>

                      {/* Image Gallery */}
                      <div className="mt-6">
                        <h5 className="text-md font-semibold mb-3">
                          รูปภาพก่อนการปฏิบัติงาน
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                          {dailyWorkImages.map((image, index) => (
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
                          ))}
                        </div>
                      </div>
                      <div className="mt-6">
                        <h5 className="text-md font-semibold mb-3 bg-cyan-500 text-white relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-[10%] after:h-1.5 after:bg-amber-400">
                          <div className="w-full flex justify-between items-center px-3 py-2">
                            <span className="flex-1">
                              {" "}
                              หมวดงาน : งานคอนกรีตผสมเสร็จ
                            </span>
                            <span>
                              ความคืบหน้า{" "}
                              <span className="text-4xl relative left-2">
                                10<span className="text-base">%</span>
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
                          {mockWorkDetail}
                        </p>
                      </div>

                      {/* Image Gallery */}

                      <div className="mt-6">
                        <h5 className="text-md font-semibold mb-3">
                          รูปภาพหลังการปฏิบัติงาน
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                          {dailyWorkImagesAfter.map((image, index) => (
                            <div
                              key={index}
                              className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                              onClick={() =>
                                openLightbox(dailyWorkImages.length + index)
                              }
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
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Modal สำหรับเพิ่มโครงการใหม่ - แยกออกมาไว้นอก form เพื่อป้องกันปัญหา nested form */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleAddNewProject}
      />

      {/* Calendar Popup - Using Portal to render at body level */}
      {calendarOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/20 z-[9998]"
              onClick={() => setCalendarOpen(false)}
            />
            {/* Calendar */}
            <div
              ref={calendarRef}
              className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
              style={{ position: "fixed", minWidth: "280px" }}
            >
              <DatePickerCalendar
                onSelect={handleDateSelect}
                minDate={
                  activeCalendar === "end" && startDateObj
                    ? startDateObj
                    : undefined
                }
              />
            </div>
          </>,
          document.body
        )}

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

// Date Picker Calendar Component
function DatePickerCalendar({
  onSelect,
  minDate,
}: {
  onSelect: (date: dayjs.Dayjs) => void;
  minDate?: dayjs.Dayjs;
}) {
  const [currentMonth, setCurrentMonth] = React.useState<dayjs.Dayjs>(dayjs());
  const [selectedDate, setSelectedDate] = React.useState<dayjs.Dayjs | null>(
    null
  );

  // Ensure Thai locale is applied
  dayjs.locale("th");

  // Generate calendar days
  const generateCalendarDays = () => {
    const startOfMonth = currentMonth.startOf("month");
    const endOfMonth = currentMonth.endOf("month");
    const startDay = startOfMonth.day(); // Day of week (0-6)
    const daysInMonth = endOfMonth.date();

    const calendarDays = [];

    // Add empty cells for days before the first day of month
    for (let i = 0; i < startDay; i++) {
      calendarDays.push(<div key={`empty-${i}`} className="h-8 w-8"></div>);
    }

    // Add cells for each day in the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = currentMonth.date(day);
      const isToday =
        date.format("YYYY-MM-DD") === dayjs().format("YYYY-MM-DD");
      const isSelected =
        selectedDate &&
        date.format("YYYY-MM-DD") === selectedDate.format("YYYY-MM-DD");

      // Check if date is before minDate
      const isDisabled = minDate && date.isBefore(minDate, "day");

      calendarDays.push(
        <div
          key={`day-${day}`}
          className={`
                        flex items-center justify-center h-8 w-8 rounded-full
                        ${
                          isDisabled
                            ? "text-gray-300 cursor-not-allowed"
                            : "cursor-pointer"
                        }
                        ${
                          isToday && !isDisabled
                            ? "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300"
                            : ""
                        }
                        ${
                          isSelected && !isDisabled
                            ? "bg-blue-500 text-white"
                            : !isDisabled
                            ? "hover:bg-gray-100 dark:hover:bg-gray-700"
                            : ""
                        }
                    `}
          onClick={() => {
            if (!isDisabled) {
              setSelectedDate(date);
              onSelect(date);
            }
          }}
        >
          {day}
        </div>
      );
    }

    return calendarDays;
  };

  // Previous month
  const prevMonth = () => {
    setCurrentMonth(currentMonth.subtract(1, "month"));
  };

  // Next month
  const nextMonth = () => {
    setCurrentMonth(currentMonth.add(1, "month"));
  };

  // Thai month names manually defined
  const thMonths = [
    "มกราคม",
    "กุมภาพันธ์",
    "มีนาคม",
    "เมษายน",
    "พฤษภาคม",
    "มิถุนายน",
    "กรกฎาคม",
    "สิงหาคม",
    "กันยายน",
    "ตุลาคม",
    "พฤศจิกายน",
    "ธันวาคม",
  ];

  // Day names
  const dayNames = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

  return (
    <div className="select-none">
      <div className="flex justify-between items-center mb-4">
        <button
          data-calendar-nav="prev"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            prevMonth();
          }}
          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 16 16"
          >
            <path
              fillRule="evenodd"
              d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"
            />
          </svg>
        </button>

        <h3 className="text-lg font-medium">
          {/* Display month name and Buddhist year */}
          {thMonths[currentMonth.month()]}{" "}
          {parseInt(currentMonth.format("YYYY")) + 543}
        </h3>

        <button
          data-calendar-nav="next"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            nextMonth();
          }}
          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 16 16"
          >
            <path
              fillRule="evenodd"
              d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"
            />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {dayNames.map((day, index) => (
          <div
            key={`dayname-${index}`}
            className="text-center text-xs text-gray-500 dark:text-gray-400"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">{generateCalendarDays()}</div>

      <div className="mt-4 text-right">
        <button
          data-calendar-nav="today"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            const today = dayjs();
            setSelectedDate(today);
            onSelect(today);
          }}
          className="px-3 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
        >
          วันนี้
        </button>
      </div>
    </div>
  );
}
