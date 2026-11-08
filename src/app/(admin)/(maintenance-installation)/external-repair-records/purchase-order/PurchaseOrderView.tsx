"use client";

import * as React from "react";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import callApi, { API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/auth/AuthContext";
import { useAuthApproval } from "@/hooks/useAuthApproval";
import dayjs from "dayjs";
import "dayjs/locale/th";
import buddhistEra from "dayjs/plugin/buddhistEra";
import {
  FiShoppingCart,
  FiCalendar,
  FiPlus,
  FiTrash2,
  FiEdit2,
  FiChevronDown,
  FiInbox,
  FiArrowLeft,
  FiCheckCircle,
  FiCheck,
} from "react-icons/fi";
import { COMPANIES, CompanyItem } from "@/constants/companies";
import CreateProductItemModal, {
  CreateProductItemFormData,
} from "./CreateProductItemModal";

dayjs.extend(buddhistEra);
dayjs.locale("th");

export interface PurchaseOrderItem {
  id: string;
  name: string;
  supplier: string;
  purchaseType: string;
  itemClass: string;
  warehouse: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
  purchaseReason?: string;
  isStock?: boolean;
  isProjectBoq?: boolean;
  repairTicketNo?: string;
  equipment?: string;
  partRev?: string;
  additionalDesc?: string;
  remark?: string;
  excludeVat?: boolean;
  company?: CompanyItem | null;
  agency?: string;
  department?: string;
}

interface PurchaseOrderViewProps {
  initialId?: string;
}

export default function PurchaseOrderView({ initialId }: PurchaseOrderViewProps) {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  // ดึงและเตรียม Token สำหรับระบบ Approval ทันทีเมื่อเข้าหน้านี้ (บันทึกลง localStorage 'data_authen_approval')
  const {
    token: approvalToken,
    employee: approvalEmployee,
  } = useAuthApproval(true);

  const id = initialId || (params?.id as string) || "";
  const assignNoFromQuery = searchParams?.get("no") || "";

  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [repairData, setRepairData] = useState<any>(null);

  // Form states
  const [selectedCompanyCode, setSelectedCompanyCode] = useState<string>("PTG");
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState<boolean>(false);
  const companyDropdownRef = useRef<HTMLDivElement>(null);

  // Debug ค่า Approval Token และ Employee เมื่อได้รับข้อมูล
  useEffect(() => {
    if (approvalToken || approvalEmployee) {
      console.log("approvalToken ----> ", approvalToken);
      console.log("approvalEmployee ----> ", approvalEmployee);
    }
  }, [approvalToken, approvalEmployee]);

  // Click outside to close company dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        companyDropdownRef.current &&
        !companyDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCompanyDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Initialize company from user
  useEffect(() => {
    if (user?.company_code) {
      const match = COMPANIES.find(
        (c) =>
          c.code.toLowerCase() === user.company_code.toLowerCase() ||
          c.orgCode.toLowerCase() === user.company_code.toLowerCase()
      );
      if (match) setSelectedCompanyCode(match.code);
    } else if (user?.company_name) {
      const match = COMPANIES.find((c) =>
        user.company_name.includes(c.nameTh.replace("บจก.", "").trim())
      );
      if (match) setSelectedCompanyCode(match.code);
    }
  }, [user]);

  const selectedCompany = useMemo(() => {
    return (
      COMPANIES.find((c) => c.code === selectedCompanyCode) || COMPANIES[0]
    );
  }, [selectedCompanyCode]);

  const [targetDate, setTargetDate] = useState<string>(
    dayjs().format("YYYY-MM-DD")
  );
  const [showDatePickerModal, setShowDatePickerModal] = useState<boolean>(false);
  const [agency, setAgency] = useState<string>("");
  const [department, setDepartment] = useState<string>("OU-225");

  // Items list
  const [items, setItems] = useState<PurchaseOrderItem[]>([]);

  // Item Modal state
  const [isItemModalOpen, setIsItemModalOpen] = useState<boolean>(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // Fetch initial repair data if id is present
  const fetchData = useCallback(async () => {
    if (!id && !assignNoFromQuery) return;
    setLoading(true);
    try {
      let queryParam = "";
      if (assignNoFromQuery) {
        queryParam = `ticket_no_assign=${encodeURIComponent(assignNoFromQuery)}`;
      } else if (id) {
        queryParam = `serviceReq_id=${encodeURIComponent(id)}`;
      }

      const res = await callApi<{ data: any[]; total: number }>(
        `${API_BASE_URL}/v1/repair-service-assign-records-external_repair/list?${queryParam}`,
        "GET"
      );

      if (res?.data && res.data.length > 0) {
        const item = res.data[0];
        setRepairData(item);

        const supplierName = (() => {
          if (Array.isArray(item.supplier_list) && item.supplier_list.length > 0) {
            return item.supplier_list
              .map((s: any) => s.supplier_name)
              .filter(Boolean)
              .join(", ");
          }
          return item.action_name || "อู่บริการภายนอก";
        })();

        // If there's repair expense, populate default item
        if (item.expenses && Number(item.expenses) > 0) {
          const expenseAmount = Number(item.expenses);
          setItems([
            {
              id: "item-default-1",
              name: `งานซ่อมภายนอก (${item.ticket_no || item.ticket_no_assign || "ตามใบสั่งจ้าง"})`,
              supplier: supplierName,
              purchaseType: "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)",
              purchaseReason: "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)",
              itemClass: "ค่าใช้จ่ายซ่อมบำรุง",
              warehouse: "คลังอะไหล่ยานยนต์ (ผาทองทุ่งสง)",
              quantity: 1,
              unit: "งาน",
              pricePerUnit: expenseAmount,
              total: expenseAmount,
              repairTicketNo: item.ticket_no || item.ticket_no_assign || "",
              remark: "งานสั่งซ่อมภายนอก",
            },
          ]);
        }
      }
    } catch (error) {
      console.error("Error fetching external repair record:", error);
    } finally {
      setLoading(false);
    }
  }, [id, assignNoFromQuery]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Formatted date in Thai Buddhist Era
  const formattedDate = useMemo(() => {
    return dayjs(targetDate).format("DD MMMM BBBB");
  }, [targetDate]);

  // Total summary calculation
  const subtotal = useMemo(() => {
    return items.reduce((acc, curr) => acc + (curr.total || 0), 0);
  }, [items]);

  // Open item modal for add/edit
  const handleOpenItemModal = (itemToEdit?: PurchaseOrderItem) => {
    if (itemToEdit) {
      setEditingItemId(itemToEdit.id);
    } else {
      setEditingItemId(null);
    }
    setIsItemModalOpen(true);
  };

  // Confirm item data from CreateProductItemModal
  const handleConfirmItemModal = (formData: CreateProductItemFormData) => {
    const qty = Number(formData.quantity) || 1;
    const price = Number(formData.pricePerUnit) || 0;
    const total = qty * price;

    if (editingItemId) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingItemId
            ? {
              ...item,
              name: formData.productName,
              supplier: formData.supplier,
              purchaseType: formData.purchaseReason,
              purchaseReason: formData.purchaseReason,
              itemClass: formData.itemClass,
              warehouse: formData.mainWarehouse,
              quantity: qty,
              unit: formData.unit,
              pricePerUnit: price,
              total,
              isStock: formData.isStock,
              isProjectBoq: formData.isProjectBoq,
              repairTicketNo: formData.repairTicketNo,
              equipment: formData.equipment,
              partRev: formData.partRev,
              additionalDesc: formData.additionalDesc,
              remark: formData.remark,
              excludeVat: formData.excludeVat,
              company: formData.company || selectedCompany,
              agency: formData.agency || agency,
              department: formData.department || department,
            }
            : item
        )
      );
    } else {
      const newItem: PurchaseOrderItem = {
        id: `item-${Date.now()}`,
        name: formData.productName,
        supplier: formData.supplier,
        purchaseType: formData.purchaseReason,
        purchaseReason: formData.purchaseReason,
        itemClass: formData.itemClass,
        warehouse: formData.mainWarehouse,
        quantity: qty,
        unit: formData.unit,
        pricePerUnit: price,
        total,
        isStock: formData.isStock,
        isProjectBoq: formData.isProjectBoq,
        repairTicketNo: formData.repairTicketNo,
        equipment: formData.equipment,
        partRev: formData.partRev,
        additionalDesc: formData.additionalDesc,
        remark: formData.remark,
        excludeVat: formData.excludeVat,
        company: formData.company || selectedCompany,
        agency: formData.agency || agency,
        department: formData.department || department,
      };
      setItems((prev) => [...prev, newItem]);
    }
  };

  // Delete item handler
  const handleDeleteItem = (itemId: string) => {
    Swal.fire({
      title: "ยืนยันการลบรายการ?",
      text: "ต้องการลบรายการสินค้านี้ออกจากตารางใช่หรือไม่",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#f04438",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "ลบรายการ",
      cancelButtonText: "ยกเลิก",
    }).then((res) => {
      if (res.isConfirmed) {
        setItems((prev) => prev.filter((item) => item.id !== itemId));
      }
    });
  };

  // Modal initial edit data
  const editingItem = useMemo(() => {
    if (!editingItemId) return null;
    const found = items.find((i) => i.id === editingItemId);
    if (!found) return null;
    return {
      purchaseReason:
        found.purchaseReason ||
        found.purchaseType ||
        "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)",
      isStock: found.isStock ?? false,
      isProjectBoq: found.isProjectBoq ?? false,
      productName: found.name,
      repairTicketNo: found.repairTicketNo || repairData?.ticket_no || "",
      equipment: found.equipment || "",
      mainWarehouse: found.warehouse || "WH02",
      subWarehouse: "SUB04",
      partRev: found.partRev || "-",
      additionalDesc: found.additionalDesc || "",
      supplier: found.supplier,
      remark: found.remark || "",
      itemClass: found.itemClass || "ค่าใช้จ่ายซ่อมบำรุง",
      quantity: found.quantity || 1,
      unit: found.unit || "งาน",
      pricePerUnit: found.pricePerUnit || 0,
      excludeVat: found.excludeVat ?? false,
      company: found.company || selectedCompany,
      agency: found.agency || agency,
      department: found.department || department,
    };
  }, [editingItemId, items, repairData, selectedCompany, agency, department]);

  // Final Submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (items.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "ยังไม่มีรายการสินค้า",
        text: "กรุณาเพิ่มรายการสินค้าที่จัดซื้ออย่างน้อย 1 รายการ",
        confirmButtonColor: "#3641f5",
      });
      return;
    }

    setSubmitting(true);
    Swal.fire({
      title: "กำลังบันทึกใบจัดซื้อ (PO)...",
      text: "กรุณารอสักครู่",
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    setTimeout(() => {
      setSubmitting(false);
      Swal.fire({
        icon: "success",
        title: "สร้างใบจัดซื้อ (PO) สำเร็จ!",
        text: `สร้างใบจัดซื้อจำนวน ${items.length} รายการ ยอดรวม ${subtotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })} บาท เรียบร้อยแล้ว`,
        confirmButtonColor: "#3641f5",
        confirmButtonText: "ตกลง",
      }).then(() => {
        router.push("/external-repair-records");
      });
    }, 900);
  };

  return (
    <div className="w-full p-4 sm:p-6 font-sans">
      <div className="w-full space-y-6">
        {/* 1. Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            รายการใบจัดซื้อใหม่
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            รายการสร้างใบจัดซื้อ (PO) และยอมรับรายการ
          </p>
        </div>

        {/* 2. Card 1: ข้อมูลบริษัท, วันที่ต้องการสินค้า, ฝ่าย/หน่วยงาน */}
        <div className="rounded-xl border border-gray-200/90 bg-white p-5 sm:p-6 shadow-xs dark:border-gray-800 dark:bg-gray-800 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Column 1: บริษัทที่ต้องการออกใบจัดซื้อ (PO) (Select Dropdown 6 บริษัท พร้อมโลโก้) */}
            <div className="md:col-span-4 space-y-2" ref={companyDropdownRef}>
              <label className="block text-sm font-bold text-gray-900 dark:text-gray-100">
                บริษัทที่ต้องการออกใบจัดซื้อ (PO)
              </label>

              <div className="relative">
                {/* Trigger Button */}
                <button
                  type="button"
                  onClick={() => setIsCompanyDropdownOpen(!isCompanyDropdownOpen)}
                  className="w-full flex items-center justify-between gap-3 rounded-xl border border-gray-300 bg-white p-2.5 text-left shadow-2xs hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition dark:border-gray-700 dark:bg-gray-800 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-white p-1 shadow-2xs dark:border-gray-700 dark:bg-gray-900">
                      <img
                        src={selectedCompany.logoActive || selectedCompany.logo}
                        alt={selectedCompany.nameTh}
                        className="h-full w-full object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            selectedCompany.logo;
                        }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-gray-900 dark:text-white truncate">
                        {selectedCompany.nameTh}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {selectedCompany.nameEn}
                      </div>
                    </div>
                  </div>
                  <FiChevronDown
                    className={`h-4 w-4 shrink-0 text-gray-400 transition-transform duration-200 ${isCompanyDropdownOpen ? "rotate-180 text-blue-600" : ""
                      }`}
                  />
                </button>

                {/* Dropdown Options List */}
                {isCompanyDropdownOpen && (
                  <div className="absolute top-full left-0 mt-1.5 w-full z-40 rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800 overflow-hidden divide-y divide-gray-100 dark:divide-gray-700/60 animate-in fade-in slide-in-from-top-1 duration-150">
                    {COMPANIES.map((company) => {
                      const isSelected = company.code === selectedCompanyCode;
                      return (
                        <div
                          key={company.id}
                          onClick={() => {
                            setSelectedCompanyCode(company.code);
                            setIsCompanyDropdownOpen(false);
                          }}
                          className={`flex items-center justify-between gap-3 p-2.5 cursor-pointer transition ${isSelected
                            ? "bg-blue-50/70 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100"
                            : "hover:bg-gray-50 dark:hover:bg-gray-700/50 text-gray-900 dark:text-gray-200"
                            }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-white p-1 dark:border-gray-700 dark:bg-gray-900 shadow-2xs">
                              <img
                                src={company.logoActive || company.logo}
                                alt={company.nameTh}
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold truncate">
                                {company.nameTh}
                              </div>
                              <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                                {company.nameEn}
                              </div>
                            </div>
                          </div>

                          {isSelected && (
                            <span className="shrink-0 text-blue-600 dark:text-blue-400 mr-1">
                              <FiCheck className="h-4 w-4 stroke-[2.5]" />
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Column 2: วันที่ต้องการสินค้า & หน่วยงาน */}
            <div className="md:col-span-4 space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-900 dark:text-gray-100 mb-1.5">
                  วันที่ต้องการสินค้า :
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    onClick={() => setShowDatePickerModal(true)}
                    value={formattedDate}
                    className="w-full cursor-pointer rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-800 font-medium focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white pr-10"
                  />
                  <FiCalendar
                    onClick={() => setShowDatePickerModal(true)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer h-4 w-4"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  หน่วยงาน: -
                </label>
                <div className="relative">
                  <select
                    value={agency}
                    onChange={(e) => setAgency(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 pr-10"
                  >
                    <option value="">กรุณาเลือกหน่วยงาน / Agency (ถ้ามี)</option>
                    <option value="AG-01">หน่วยงานส่วนกลาง (สำนักงานใหญ่)</option>
                    <option value="AG-02">หน่วยงานซ่อมบำรุงและเครื่องจักร</option>
                    <option value="AG-03">หน่วยงานโรงโม่หินและผลิตภัณฑ์คอนกรีต</option>
                    <option value="AG-04">หน่วยงานขนส่งและโลจิสติกส์</option>
                  </select>
                  <FiChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none h-4 w-4" />
                </div>
              </div>
            </div>

            {/* Column 3: ฝ่าย/แผนก */}
            <div className="md:col-span-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  ฝ่าย: OU-001 | ฝ่ายกิจการ
                </label>
                <div className="relative">
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-800 font-medium focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 pr-10"
                  >
                    <option value="OU-225">OU-225 | แผนก System Development</option>
                    <option value="OU-110">OU-110 | แผนกซ่อมบำรุงยานพาหนะ</option>
                    <option value="OU-120">OU-120 | แผนกจัดซื้อและพัสดุ</option>
                    <option value="OU-130">OU-130 | แผนกงานอาคารและโยธา</option>
                    <option value="OU-140">OU-140 | แผนกเครื่องจักรกลหนัก</option>
                  </select>
                  <FiChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none h-4 w-4" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Card 2: รายการสินค้าที่จัดซื้อ + ตาราง */}
        <div className="rounded-xl border border-gray-200/90 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-800 overflow-hidden mb-6">
          {/* Card 2 Header */}
          <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center justify-between gap-4">
              {/* Left: Title & Count */}
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100">
                  <FiShoppingCart className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white leading-tight">
                    รายการสินค้าที่จัดซื้อ
                  </h2>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    จำนวนทั้งสิ้น {items.length} รายการ
                  </span>
                </div>
              </div>

              {/* Right: ปุ่มเพิ่มรายการสินค้า (สีส้ม/เหลืองเด่นชัดตามภาพต้นแบบ) */}
              <button
                type="button"
                onClick={() => handleOpenItemModal()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#f59e0b] hover:bg-[#d97706] text-white px-5 py-2.5 text-sm font-semibold shadow-xs transition active:scale-98 cursor-pointer"
              >
                <FiPlus className="h-4 w-4 stroke-[3]" />
                <span>เพิ่มรายการสินค้า</span>
              </button>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              {/* Dark Navy Table Header with Vertical Column Dividers */}
              <thead>
                <tr className="bg-[#172337] text-white text-xs font-semibold tracking-wide">
                  <th className="py-3 px-3 text-center border-r border-slate-700 w-14">
                    ลำดับ
                  </th>
                  <th className="py-3 px-4 border-r border-slate-700 min-w-[200px]">
                    รายการสินค้า
                  </th>
                  <th className="py-3 px-4 border-r border-slate-700 min-w-[160px]">
                    จัดซื้อกับผู้ขาย
                  </th>
                  <th className="py-3 px-3 border-r border-slate-700 min-w-[130px]">
                    ประเภทการซื้อ
                  </th>
                  <th className="py-3 px-3 border-r border-slate-700 min-w-[130px]">
                    Class
                  </th>
                  <th className="py-3 px-3 border-r border-slate-700 min-w-[160px]">
                    คลังสินค้า
                  </th>
                  <th className="py-3 px-3 text-center border-r border-slate-700 w-20">
                    จำนวน
                  </th>
                  <th className="py-3 px-3 text-center border-r border-slate-700 w-20">
                    หน่วย
                  </th>
                  <th className="py-3 px-3 text-right border-r border-slate-700 min-w-[110px]">
                    ราคา/หน่วย
                  </th>
                  <th className="py-3 px-3 text-right border-r border-slate-700 min-w-[120px]">
                    ราคารวม
                  </th>
                  <th className="py-3 px-3 text-center w-24">จัดการ</th>
                </tr>
              </thead>

              {/* Table Body */}
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {items.length === 0 ? (
                  // Empty State เหมือนในภาพ
                  <tr>
                    <td colSpan={11} className="py-16 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        {/* Open Inbox SVG Illustration */}
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-50 text-gray-300 dark:bg-gray-800/60 dark:text-gray-600">
                          <FiInbox className="h-10 w-10 stroke-1" />
                        </div>
                        <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          ยังไม่มีรายการสินค้า
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenItemModal()}
                          className="text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                        >
                          คลิกเพื่อเพิ่มสินค้า
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  // Populated rows
                  items.map((item, index) => (
                    <tr
                      key={item.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                    >
                      <td className="py-3 px-3 text-center font-medium text-gray-500 border-r border-gray-100 dark:border-gray-700">
                        {index + 1}
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white border-r border-gray-100 dark:border-gray-700">
                        <div>{item.name}</div>
                        {item.repairTicketNo && (
                          <div className="text-[11px] text-gray-400 font-normal">
                            ใบแจ้งซ่อม: {item.repairTicketNo}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-700 dark:text-gray-300 border-r border-gray-100 dark:border-gray-700">
                        {item.supplier || "-"}
                      </td>
                      <td className="py-3 px-3 text-gray-700 dark:text-gray-300 border-r border-gray-100 dark:border-gray-700">
                        <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                          {item.purchaseType}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-gray-600 dark:text-gray-300 border-r border-gray-100 dark:border-gray-700 text-xs">
                        {item.itemClass}
                      </td>
                      <td className="py-3 px-3 text-gray-600 dark:text-gray-300 border-r border-gray-100 dark:border-gray-700 text-xs">
                        {item.warehouse}
                      </td>
                      <td className="py-3 px-3 text-center font-medium text-gray-900 dark:text-white border-r border-gray-100 dark:border-gray-700">
                        {item.quantity}
                      </td>
                      <td className="py-3 px-3 text-center text-gray-600 dark:text-gray-400 border-r border-gray-100 dark:border-gray-700">
                        {item.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-gray-900 dark:text-white border-r border-gray-100 dark:border-gray-700">
                        {item.pricePerUnit.toLocaleString("th-TH", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white border-r border-gray-100 dark:border-gray-700">
                        {item.total.toLocaleString("th-TH", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenItemModal(item)}
                            title="แก้ไข"
                            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:text-gray-400 dark:hover:bg-gray-700"
                          >
                            <FiEdit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            title="ลบ"
                            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-red-600 dark:text-gray-400 dark:hover:bg-gray-700"
                          >
                            <FiTrash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Subtotal & Footer Bar when items exist */}
          {items.length > 0 && (
            <div className="bg-gray-50/80 dark:bg-gray-800/80 p-4 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-gray-500 dark:text-gray-400">
                รวมทั้งหมด {items.length} รายการ
              </div>
              <div className="flex items-center gap-6">
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  ยอดรวมทั้งสิ้น:
                </div>
                <div className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400">
                  {subtotal.toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="text-sm font-normal text-gray-600 dark:text-gray-400">
                    บาท
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Bottom Action Bar */}
        <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-xs dark:border-gray-800 dark:bg-gray-800">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => router.push("/external-repair-records")}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              <FiArrowLeft className="h-4 w-4" />
              <span>ย้อนกลับ</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 text-sm font-semibold shadow-xs transition disabled:opacity-50 cursor-pointer"
            >
              <FiCheckCircle className="h-4 w-4" />
              <span>{submitting ? "กำลังบันทึก..." : "บันทึกใบจัดซื้อ (PO)"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODAL: สร้างรายการสินค้า (ตามภาพแนบครบถ้วน) */}
      <CreateProductItemModal
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        onConfirm={handleConfirmItemModal}
        initialData={editingItem}
        repairData={repairData}
        company={selectedCompany}
        agency={agency}
        department={department}
      />

      {/* MODAL: Date Picker Selection */}
      {showDatePickerModal && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs transition-opacity duration-200"
          onClick={() => setShowDatePickerModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-800 transform transition-all duration-200 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3">
              เลือกวันที่ต้องการสินค้า
            </h3>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 p-2.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setShowDatePickerModal(false)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer"
              >
                ยืนยัน
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
