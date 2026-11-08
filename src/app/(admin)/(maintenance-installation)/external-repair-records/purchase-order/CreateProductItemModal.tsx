"use client";

import * as React from "react";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  FiShoppingCart,
  FiX,
  FiInfo,
  FiTool,
  FiTruck,
  FiHome,
  FiSave,
  FiChevronDown,
  FiSearch,
  FiLoader,
  FiCheck,
} from "react-icons/fi";
import Swal from "sweetalert2";
import { CompanyItem } from "@/constants/companies";
import { API_APPROVE_APIX_URL } from "@/services/api";
import { GetApprovalToken } from "@/services/approvalAuth";
import { useAuthApproval } from "@/hooks/useAuthApproval";
import { fetchPartsList } from "@/services/erpService";

export interface PartProductItem {
  partNum: string;
  partDescription: string;
  ium?: string;
  uomDesc?: string;
  company?: string;
}

async function fetchParts(
  searchTerm: string,
  companyCode: string,
  user?: any
): Promise<PartProductItem[]> {
  try {
    const token = await GetApprovalToken(user);
    return await fetchPartsList(companyCode, searchTerm, token || undefined);
  } catch (err) {
    console.error("fetchParts error:", err);
    return [];
  }
}

async function fetchPartEstimate(
  partNum: string,
  companyCode: string,
  user?: any,
  departmentId?: string,
  agencyId?: string
) {
  try {
    const token = await GetApprovalToken(user);
    if (!token) return null;

    const baseUrl =
      API_APPROVE_APIX_URL ||
      process.env.NEXT_PUBLIC_API_APPROVALAPIEX ||
      "https://depwn2021.ptg.co.th/approvalapiex";

    const response = await fetch(`${baseUrl}/v1/estimate/partEstimate`, {
      method: "POST",
      headers: {
        accept: "*/*",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        partNum,
        departmentId: departmentId || "",
        agencyId: agencyId || "",
        demandType: 2,
      }),
    });

    if (!response.ok) return null;
    const data = await response.json();
    const estimates = data?.results || (Array.isArray(data) ? data : []);
    return estimates[0] || null;
  } catch (err) {
    console.error("fetchPartEstimate error:", err);
    return null;
  }
}

export interface CreateProductItemFormData {
  purchaseReason: string; // ซื้อมาเพื่อขาย, ซื้อมาเพื่อผลิต, ซื้อมาเพื่อซ่อม, ซื้อตามนโยบาย, สินค้าสิ้นเปลือง
  isStock: boolean; // สต็อก / ไม่สต็อก
  isProjectBoq: boolean; // สั่งซื้อสินค้างานโครงการ (Project BOQ)
  productName: string; // ชื่อสินค้า / รหัสสินค้า
  repairTicketNo: string; // เลขที่ใบแจ้งซ่อม
  equipment: string; // อุปกรณ์
  mainWarehouse: string; // คลังสินค้าหลัก
  subWarehouse: string; // คลังสินค้าย่อย
  partRev: string; // PART/REV
  additionalDesc: string; // คำอธิบายเพิ่มเติม
  supplier: string; // ข้อมูล Supplier
  remark: string; // หมายเหตุ
  itemClass: string; // CLASS ของสินค้า
  quantity: number; // จำนวนที่สั่งซื้อ
  unit: string; // หน่วยนับ
  pricePerUnit: number; // ราคาต่อหน่วย
  excludeVat: boolean; // ถอด VAT 7%
  // 3 context states from Purchase Order
  company?: CompanyItem | null;
  agency?: string;
  department?: string;
}

export interface CreateProductItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: CreateProductItemFormData) => void;
  initialData?: Partial<CreateProductItemFormData> | null;
  repairData?: any;
  company?: CompanyItem | null;
  agency?: string;
  department?: string;
}

const PURCHASE_REASONS = [
  "ซื้อมาเพื่อขาย",
  "ซื้อมาเพื่อผลิต",
  "ซื้อมาเพื่อซ่อม",
  "ซื้อตามนโยบาย",
  "สินค้าสิ้นเปลือง",
];

const WAREHOUSE_OPTIONS = [
  { value: "WH01", label: "WH-01 | คลังหลักสำนักงานใหญ่ (ผาทอง)" },
  { value: "WH02", label: "WH-02 | คลังอะไหล่ยานยนต์ (ผาทองทุ่งสง)" },
  { value: "WH03", label: "WH-03 | คลังพัสดุโรงโม่หิน" },
  { value: "WH04", label: "WH-04 | คลังเครื่องจักรกลหนัก" },
];

const SUB_WAREHOUSE_OPTIONS = [
  { value: "SUB01", label: "BIN-A01 | ชั้นวางอะไหล่เครื่องยนต์" },
  { value: "SUB02", label: "BIN-B02 | ชั้นวางระบบเบรกและช่วงล่าง" },
  { value: "SUB03", label: "BIN-C03 | คลังเก็บของเหลว/น้ำมันหล่อลื่น" },
  { value: "SUB04", label: "BIN-D04 | พื้นที่พักอะไหล่ซ่อมภายนอก" },
];

const CLASS_OPTIONS = [
  "ค่าใช้จ่ายซ่อมบำรุง",
  "ค่าอะไหล่ยานพาหนะ",
  "ค่าเครื่องมืออุปกรณ์",
  "ค่าจ้างเหมาบริการ",
  "วัสดุสิ้นเปลืองโรงงาน",
];

export default function CreateProductItemModal({
  isOpen,
  onClose,
  onConfirm,
  initialData,
  repairData,
  company,
  agency,
  department,
}: CreateProductItemModalProps) {
  const { user, getTokenString } = useAuthApproval();

  // Animation state
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  // Searchable Product Dropdown states
  const [productSearch, setProductSearch] = useState<string>("");
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState<boolean>(false);
  const [partOptions, setPartOptions] = useState<PartProductItem[]>([]);
  const [isLoadingParts, setIsLoadingParts] = useState<boolean>(false);
  const productDropdownRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState<CreateProductItemFormData>({
    purchaseReason: "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)",
    isStock: false,
    isProjectBoq: false,
    productName: "",
    repairTicketNo: "",
    equipment: "",
    mainWarehouse: "WH02",
    subWarehouse: "SUB04",
    partRev: "-",
    additionalDesc: "",
    supplier: "",
    remark: "",
    itemClass: "ค่าใช้จ่ายซ่อมบำรุง",
    quantity: 1,
    unit: "งาน",
    pricePerUnit: 0,
    excludeVat: false,
    company: company || null,
    agency: agency || "",
    department: department || "",
  });

  const targetCompanyCode = company?.code || "PTG";

  // Function to load parts from API
  const loadParts = useCallback(
    async (term: string) => {
      setIsLoadingParts(true);
      try {
        const results = await fetchParts(term, targetCompanyCode, user);
        setPartOptions(results);
      } catch (err) {
        console.error("loadParts error:", err);
        setPartOptions([]);
      } finally {
        setIsLoadingParts(false);
      }
    },
    [targetCompanyCode, user]
  );

  // Debounced search when input changes (500ms)
  useEffect(() => {
    if (!isProductDropdownOpen) {
      setIsLoadingParts(false);
      return;
    }
    setIsLoadingParts(true);
    const timer = setTimeout(() => {
      loadParts(productSearch);
    }, 500);
    return () => clearTimeout(timer);
  }, [productSearch, isProductDropdownOpen, loadParts]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        productDropdownRef.current &&
        !productDropdownRef.current.contains(e.target as Node)
      ) {
        setIsProductDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle selecting a part item
  const handleSelectPart = async (part: PartProductItem) => {
    const formattedName = `${part.partNum} | ${part.partDescription}`;
    const newUnit = part.uomDesc || part.ium || formData.unit || "งาน";

    setFormData((prev) => ({
      ...prev,
      productName: formattedName,
      unit: newUnit,
    }));
    setProductSearch(formattedName);
    setIsProductDropdownOpen(false);

    // Call partEstimate to get lastPrice, supplier, warehouse
    try {
      const estimate = await fetchPartEstimate(
        part.partNum,
        targetCompanyCode,
        user,
        department,
        agency
      );
      if (estimate) {
        setFormData((prev) => ({
          ...prev,
          pricePerUnit:
            estimate.lastPrice !== undefined && estimate.lastPrice !== null && Number(estimate.lastPrice) > 0
              ? Number(estimate.lastPrice)
              : prev.pricePerUnit,
          supplier: estimate.supplierName || estimate.supplierId || prev.supplier,
          mainWarehouse: estimate.whCode || prev.mainWarehouse,
          subWarehouse: estimate.binNum || prev.subWarehouse,
        }));
      }
    } catch (err) {
      console.warn("fetchPartEstimate fallback:", err);
    }
  };

  // Handle open/close animation lifecycle
  useEffect(() => {
    let animTimer: NodeJS.Timeout;
    if (isOpen) {
      setIsVisible(true);
      animTimer = setTimeout(() => {
        setIsAnimating(true);
      }, 20);
      document.body.style.overflow = "hidden";
    } else {
      setIsAnimating(false);
      animTimer = setTimeout(() => {
        setIsVisible(false);
      }, 260);
      document.body.style.overflow = "unset";
    }
    return () => {
      clearTimeout(animTimer);
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Graceful close with exit animation
  const handleClose = useCallback(() => {
    setIsAnimating(false);
    setTimeout(() => {
      onClose();
    }, 250);
  }, [onClose]);

  // ESC key listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  // Populate data when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const defaultTicket =
      repairData?.ticket_no || repairData?.ticket_no_assign || "";

    const defaultSupplier = (() => {
      if (
        Array.isArray(repairData?.supplier_list) &&
        repairData.supplier_list.length > 0
      ) {
        return repairData.supplier_list
          .map((s: any) => s.supplier_name)
          .filter(Boolean)
          .join(", ");
      }
      return repairData?.action_name || "";
    })();

    const defaultEquipment = (() => {
      if (
        Array.isArray(repairData?.serviceReq_assignList) &&
        repairData.serviceReq_assignList.length > 0
      ) {
        const item = repairData.serviceReq_assignList[0];
        return `${item.xVehicleID_c || ""} ${item.EquipDescription ? `| ${item.EquipDescription}` : ""}`.trim();
      }
      return "";
    })();

    const defaultPrice = repairData?.expenses ? Number(repairData.expenses) : 0;

    const initialName = initialData?.productName || "";

    setProductSearch(initialName);

    setFormData({
      purchaseReason:
        initialData?.purchaseReason || "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)",
      isStock: false,
      isProjectBoq: false,
      productName: initialName,
      repairTicketNo: initialData?.repairTicketNo || defaultTicket,
      equipment: initialData?.equipment || defaultEquipment,
      mainWarehouse: initialData?.mainWarehouse || "WH02",
      subWarehouse: initialData?.subWarehouse || "SUB04",
      partRev: initialData?.partRev || "-",
      additionalDesc: initialData?.additionalDesc || "",
      supplier: initialData?.supplier || defaultSupplier,
      remark: initialData?.remark || "",
      itemClass: initialData?.itemClass || "ค่าใช้จ่ายซ่อมบำรุง",
      quantity: initialData?.quantity || 1,
      unit: initialData?.unit || "งาน",
      pricePerUnit: initialData?.pricePerUnit ?? defaultPrice,
      excludeVat: initialData?.excludeVat ?? false,
      company: initialData?.company ?? company ?? null,
      agency: initialData?.agency ?? agency ?? "",
      department: initialData?.department ?? department ?? "",
    });
  }, [isOpen, initialData, repairData, company, agency, department]);

  if (!isVisible) return null;

  // Handle VAT checkbox toggle
  const handleVatToggle = (checked: boolean) => {
    setFormData((prev) => {
      let newPrice = prev.pricePerUnit;
      if (checked && newPrice > 0) {
        // ถอด VAT 7%
        newPrice = Number((newPrice / 1.07).toFixed(2));
      }
      return {
        ...prev,
        excludeVat: checked,
        pricePerUnit: newPrice,
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.productName.trim()) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาระบุข้อมูล",
        text: "กรุณาเลือกหรือระบุสินค้าที่ต้องการจัดซื้อ",
        confirmButtonColor: "#3641f5",
      });
      return;
    }

    if (!formData.supplier.trim()) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาระบุข้อมูล",
        text: "กรุณากรอกหรือเลือกข้อมูล Supplier",
        confirmButtonColor: "#3641f5",
      });
      return;
    }

    if (!formData.unit.trim()) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาระบุข้อมูล",
        text: "กรุณากรอกหน่วยนับของสินค้า",
        confirmButtonColor: "#3641f5",
      });
      return;
    }

    if (!formData.remark.trim()) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาระบุข้อมูล",
        text: "กรุณากรอกหมายเหตุ (Remark)",
        confirmButtonColor: "#3641f5",
      });
      return;
    }

    setIsAnimating(false);
    setTimeout(() => {
      onConfirm({
        ...formData,
        company: company || formData.company || null,
        agency: agency || formData.agency || "",
        department: department || formData.department || "",
      });
      onClose();
    }, 200);
  };

  return (
    <div
      className={`fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 overflow-y-auto transition-all duration-250 ease-out ${
        isAnimating
          ? "bg-black/60 backdrop-blur-xs opacity-100"
          : "bg-black/0 backdrop-blur-none opacity-0"
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className={`relative w-full max-w-4xl my-auto rounded-2xl bg-white shadow-2xl dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden transform transition-all duration-260 cubic-bezier(0.16, 1, 0.3, 1) ${
          isAnimating
            ? "scale-100 opacity-100 translate-y-0"
            : "scale-95 opacity-0 translate-y-5"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-gray-100 bg-white px-6 py-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-2.5">
            <FiShoppingCart className="h-5 w-5 text-gray-800 dark:text-gray-100" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              สร้างรายการสินค้า
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-700 dark:hover:text-white transition"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="max-h-[82vh] overflow-y-auto p-5 sm:p-6 space-y-5"
        >
          {/* Section 1: เหตุผลการจัดซื้อ * */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200">
              <FiInfo className="h-4 w-4 text-gray-500" />
              <span>เหตุผลการจัดซื้อ</span>
              <span className="text-red-500">*</span>
            </div>

            <div>
              <span className="inline-flex items-center gap-2 rounded-lg bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800 shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-sky-500"></span>
                <span>ซื้อมาเพื่อซ่อม (ไม่สต๊อก)</span>
              </span>
            </div>
          </div>

          {/* Section 2: เลือกสินค้าที่ต้องการจัดซื้อ * (เชื่อมต่อกับ API getParts) */}
          <div ref={productDropdownRef} className="relative">
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              เลือกสินค้าที่ต้องการจัดซื้อ <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={productSearch || formData.productName}
                onFocus={() => {
                  setIsProductDropdownOpen(true);
                  if (partOptions.length === 0) {
                    loadParts(productSearch || "");
                  }
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setProductSearch(val);
                  setFormData((prev) => ({ ...prev, productName: val }));
                  if (!isProductDropdownOpen) setIsProductDropdownOpen(true);
                }}
                placeholder="ค้นหาด้วยชื่อสินค้า หรือ รหัสสินค้า..."
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 pr-16"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {(productSearch || formData.productName) && (
                  <button
                    type="button"
                    onClick={() => {
                      setProductSearch("");
                      setFormData((prev) => ({ ...prev, productName: "" }));
                      loadParts("");
                    }}
                    className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition cursor-pointer"
                  >
                    <FiX className="h-4 w-4" />
                  </button>
                )}
                {isLoadingParts ? (
                  <FiLoader className="h-4 w-4 animate-spin text-blue-500" />
                ) : (
                  <FiChevronDown
                    onClick={() => {
                      const next = !isProductDropdownOpen;
                      setIsProductDropdownOpen(next);
                      if (next && partOptions.length === 0) {
                        loadParts(productSearch || "");
                      }
                    }}
                    className={`h-4 w-4 text-gray-400 cursor-pointer transition-transform duration-200 ${
                      isProductDropdownOpen ? "rotate-180 text-blue-500" : ""
                    }`}
                  />
                )}
              </div>
            </div>

            {/* Dropdown Menu Results */}
            {isProductDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-64 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl dark:border-gray-700 dark:bg-gray-800 animate-in fade-in slide-in-from-top-1 duration-150">
                {isLoadingParts && partOptions.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-gray-500 dark:text-gray-400">
                    <FiLoader className="h-4 w-4 animate-spin text-blue-500" />
                    <span>กำลังโหลดรายการสินค้า...</span>
                  </div>
                ) : partOptions.length > 0 ? (
                  <div className="divide-y divide-gray-100 dark:divide-gray-750">
                    {partOptions.map((part) => {
                      const isSelected =
                        formData.productName === `${part.partNum} | ${part.partDescription}` ||
                        formData.productName === part.partDescription ||
                        formData.productName === part.partNum;
                      return (
                        <div
                          key={part.partNum}
                          onClick={() => handleSelectPart(part)}
                          className={`flex items-center justify-between px-3.5 py-2.5 text-xs cursor-pointer transition ${
                            isSelected
                              ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 font-semibold"
                              : "hover:bg-gray-50 text-gray-800 dark:hover:bg-gray-700/50 dark:text-gray-200"
                          }`}
                        >
                          <div className="flex flex-col min-w-0 pr-3">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0">
                                {part.partNum}
                              </span>
                              <span className="truncate">
                                {part.partDescription}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {part.uomDesc || part.ium ? (
                              <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                                {part.uomDesc || part.ium}
                              </span>
                            ) : null}
                            {isSelected && (
                              <FiCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-gray-500 dark:text-gray-400">
                    {isLoadingParts ? "กำลังค้นหา..." : "ไม่พบข้อมูลสินค้าที่ค้นหา"}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 3: กล่องงานแจ้งซ่อม & เลือกอุปกรณ์ (กรอบสีส้มอ่อน) */}
          <div className="rounded-xl border border-orange-200/90 bg-orange-50/15 p-4 sm:p-5 dark:border-orange-900/40 dark:bg-gray-800/50 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* เลือกรายการแจ้งซ่อม */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  <FiTool className="h-3.5 w-3.5 text-gray-600 dark:text-gray-400" />
                  <span>เลือกรายการแจ้งซ่อม</span>
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.repairTicketNo}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        repairTicketNo: e.target.value,
                      })
                    }
                    placeholder="ค้นหาเลขที่ใบแจ้งซ่อม..."
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white pr-10"
                  />
                  <FiChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none h-4 w-4" />
                </div>
              </div>

              {/* เลือกอุปกรณ์ */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  <FiTruck className="h-3.5 w-3.5 text-gray-600 dark:text-gray-400" />
                  <span>เลือกอุปกรณ์</span>
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.equipment}
                    onChange={(e) =>
                      setFormData({ ...formData, equipment: e.target.value })
                    }
                    placeholder="กรุณาเลือกรายการแจ้งซ่อมก่อน"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white pr-10"
                  />
                  <FiChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none h-4 w-4" />
                </div>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  อุปกรณ์กรองตามรายการแจ้งซ่อมที่เลือก
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: กล่องคลังสินค้า (คลังสินค้าหลัก & คลังสินค้าย่อย) */}
          <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-700 dark:bg-gray-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  <FiHome className="h-3.5 w-3.5 text-gray-600 dark:text-gray-400" />
                  <span>คลังสินค้าหลัก</span>
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={formData.mainWarehouse}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        mainWarehouse: e.target.value,
                      })
                    }
                    className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white pr-10 cursor-pointer"
                  >
                    <option value="">เลือกคลังสินค้าหลัก</option>
                    {WAREHOUSE_OPTIONS.map((wh) => (
                      <option key={wh.value} value={wh.value}>
                        {wh.label}
                      </option>
                    ))}
                  </select>
                  <FiChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none h-4 w-4" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  คลังสินค้าย่อย <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={formData.subWarehouse}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        subWarehouse: e.target.value,
                      })
                    }
                    className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white pr-10 cursor-pointer"
                  >
                    <option value="">เลือกคลังสินค้าย่อย</option>
                    {SUB_WAREHOUSE_OPTIONS.map((sub) => (
                      <option key={sub.value} value={sub.value}>
                        {sub.label}
                      </option>
                    ))}
                  </select>
                  <FiChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none h-4 w-4" />
                </div>
              </div>
            </div>
          </div>

          {/* Section 5: PART/REV & ระบุคำอธิบายเพิ่มเติม */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                PART/REV
              </label>
              <input
                type="text"
                value={formData.partRev}
                onChange={(e) =>
                  setFormData({ ...formData, partRev: e.target.value })
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                ระบุคำอธิบายเพิ่มเติม
              </label>
              <input
                type="text"
                value={formData.additionalDesc}
                onChange={(e) =>
                  setFormData({ ...formData, additionalDesc: e.target.value })
                }
                placeholder="เช่น รายละเอียดสเปก หรือ ขนาดสินค้า..."
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
              />
            </div>
          </div>

          {/* Section 6: ข้อมูล Supplier * */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              ข้อมูล Supplier <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={formData.supplier}
                onChange={(e) =>
                  setFormData({ ...formData, supplier: e.target.value })
                }
                placeholder="ค้นหาชื่อผู้ขาย หรือ รหัสผู้ขาย..."
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white pr-10"
              />
              <FiChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none h-4 w-4" />
            </div>
          </div>

          {/* ราคาซื้อล่าสุด Highlight Banner */}
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-[#ecfdf5] px-4 py-3 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300 shadow-2xs">
            <span className="text-xs font-semibold">ราคาซื้อล่าสุด:</span>
            <span className="text-sm font-bold font-mono">
              {formData.pricePerUnit > 0
                ? formData.pricePerUnit.toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                : "0.00"}{" "}
              บาท / {formData.unit || "งาน"}
            </span>
          </div>

          {/* Section 8: หมายเหตุ (Remark) * */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              หมายเหตุ (Remark) <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={formData.remark}
              onChange={(e) =>
                setFormData({ ...formData, remark: e.target.value })
              }
              placeholder="ระบุเหตุผลหรือรายละเอียดเพิ่มเติม..."
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
            />
          </div>

          {/* Section 9: กล่อง Class, จำนวน, หน่วย, ราคา และปุ่มยืนยัน */}
          <div className="rounded-2xl border border-blue-100 bg-[#f0f7ff] p-5 dark:border-blue-900/40 dark:bg-gray-800/90 space-y-4">
            {/* เลือก CLASS ของสินค้า */}
            <div>
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                เลือก CLASS ของสินค้า <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={formData.itemClass}
                  onChange={(e) =>
                    setFormData({ ...formData, itemClass: e.target.value })
                  }
                  className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white pr-10 cursor-pointer"
                >
                  <option value="">เลือก Class</option>
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none h-4 w-4" />
              </div>
            </div>

            {/* จำนวนที่สั่งซื้อ, หน่วยนับ, ราคาต่อหน่วย */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* จำนวนที่สั่งซื้อ */}
              <div>
                <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  จำนวนที่สั่งซื้อ <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={formData.quantity}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        quantity: Math.max(1, Number(e.target.value)),
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white pr-9"
                  />
                  <FiInfo className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                </div>
              </div>

              {/* หน่วยนับ */}
              <div>
                <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  หน่วยนับ <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.unit}
                  onChange={(e) =>
                    setFormData({ ...formData, unit: e.target.value })
                  }
                  placeholder="เช่น งาน, ชิ้น, ชุด, ลิตร"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>

              {/* ราคาต่อหน่วย พร้อม ถอด VAT 7% */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                    ราคาต่อหน่วย <span className="text-red-500">*</span>
                  </span>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs text-gray-600 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={formData.excludeVat}
                      onChange={(e) => handleVatToggle(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <span>ถอด VAT 7%</span>
                  </label>
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-medium">
                    ฿
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.pricePerUnit}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        pricePerUnit: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white pl-8 pr-3.5 py-2 text-sm text-gray-900 font-mono focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* ยอดรวมคำนวณและปุ่มยืนยันข้อมูลสินค้า */}
            <div className="pt-2">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] active:scale-99 text-white py-3 px-6 text-sm sm:text-base font-bold shadow-md transition-all cursor-pointer"
              >
                <FiSave className="h-4 w-4" />
                <span>ยืนยันข้อมูลสินค้า</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
