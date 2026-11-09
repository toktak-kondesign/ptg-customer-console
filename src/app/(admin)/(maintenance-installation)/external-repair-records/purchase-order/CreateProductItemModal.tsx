"use client";

import * as React from "react";
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  FiShoppingCart,
  FiX,
  FiInfo,
  FiTool,
  FiTruck,
  FiHome,
  FiSave,
  FiChevronDown,
  FiLoader,
  FiCheck,
} from "react-icons/fi";
import Swal from "sweetalert2";
import { CompanyItem } from "@/constants/companies";
import { API_APPROVE_APIX_URL } from "@/services/api";
import { GetApprovalToken } from "@/services/approvalAuth";
import { useAuthApproval } from "@/hooks/useAuthApproval";
import {
  fetchPartsList,
  fetchWarehouseListAll,
  WarehouseOptionItem,
  fetchSubWarehouseListAll,
  SubWarehouseOptionItem,
  fetchPartClassList,
  PartClassOptionItem,
} from "@/services/erpService";
import {
  fetchSupplierActiveList,
  SupplierOptionItem,
} from "@/services/supplierService";

export interface PartProductItem {
  partNum: string;
  partDescription: string;
  ium?: string;
  uomDesc?: string;
  company?: string;
}

export interface CreateProductItemFormData {
  purchaseReason: string;
  isStock: boolean;
  isProjectBoq: boolean;
  productName: string;
  partNum?: string;
  partObj?: PartProductItem | null;
  repairTicketNo: string;
  equipment: string;
  mainWarehouse: string;
  mainWarehouseObj?: WarehouseOptionItem | null;
  subWarehouse: string;
  subWarehouseObj?: SubWarehouseOptionItem | null;
  partRev: string;
  additionalDesc: string;
  supplier: string;
  supplierId?: string;
  supplierObj?: SupplierOptionItem | null;
  remark: string;
  itemClass: string;
  itemClassCode?: string;
  itemClassObj?: PartClassOptionItem | null;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  excludeVat: boolean;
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

async function fetchPartEstimate(
  partNum: string,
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

/**
 * Helper สำหรับกรองรายการใน Searchable Select และรับประกันว่ารายการที่เลือกอยู่จะแสดงใน list เสมอ
 */
function filterSearchableOptions<T>(
  options: T[],
  selectedObj: T | null,
  searchText: string,
  selectedLabels: (string | undefined)[],
  getSearchFields: (item: T) => (string | undefined)[],
  getKey: (item: T) => string
): T[] {
  const trimmedSearch = searchText.trim();
  const isSelectedLabel =
    trimmedSearch !== "" &&
    selectedLabels.some((lbl) => Boolean(lbl && lbl.trim() === trimmedSearch));
  const isSearching = trimmedSearch !== "" && !isSelectedLabel;
  const q = trimmedSearch.toLowerCase();

  let list = isSearching
    ? options.filter((item) =>
      getSearchFields(item).some((f) => f && f.toLowerCase().includes(q))
    )
    : [...options];

  if (selectedObj) {
    const selectedKey = getKey(selectedObj);
    if (selectedKey) {
      const exists = list.some((item) => getKey(item) === selectedKey);
      if (!exists) {
        const matchesSearch =
          !isSearching ||
          getSearchFields(selectedObj).some(
            (f) => f && f.toLowerCase().includes(q)
          );
        if (matchesSearch) {
          list = [selectedObj, ...list];
        }
      }
    }
  }

  return list;
}

function showValidationWarning(text: string) {
  return Swal.fire({
    icon: "warning",
    title: "กรุณาระบุข้อมูล",
    text,
    confirmButtonColor: "#3641f5",
  });
}

export default function CreateProductItemModal({
  isOpen,
  onClose,
  onConfirm,
  initialData,
  company,
  agency,
  department,
}: CreateProductItemModalProps) {
  const { user } = useAuthApproval();

  // Animation state
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  // Searchable Product states (searchPart, selectedPartValue, selectedPartObj)
  const [searchPart, setSearchPart] = useState<string>("");
  const [selectedPartValue, setSelectedPartValue] = useState<string>("");
  const [selectedPartObj, setSelectedPartObj] = useState<PartProductItem | null>(null);
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState<boolean>(false);
  const [partOptions, setPartOptions] = useState<PartProductItem[]>([]);
  const [isLoadingParts, setIsLoadingParts] = useState<boolean>(false);
  const productDropdownRef = useRef<HTMLDivElement>(null);
  const defaultPartOptionsRef = useRef<PartProductItem[]>([]);
  const partSearchTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Searchable Supplier states (searchSupplier, selectedSupplierValue, selectedSupplierObj)
  const [searchSupplier, setSearchSupplier] = useState<string>("");
  const [selectedSupplierValue, setSelectedSupplierValue] = useState<string>("");
  const [selectedSupplierObj, setSelectedSupplierObj] = useState<SupplierOptionItem | null>(null);
  const [isSupplierDropdownOpen, setIsSupplierDropdownOpen] = useState<boolean>(false);
  const [supplierOptions, setSupplierOptions] = useState<SupplierOptionItem[]>([]);
  const [isLoadingSuppliers, setIsLoadingSuppliers] = useState<boolean>(false);
  const supplierDropdownRef = useRef<HTMLDivElement>(null);
  const defaultSupplierOptionsRef = useRef<SupplierOptionItem[]>([]);
  const supplierSearchTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Searchable Warehouse states (searchWarehouse, selectedWarehouseValue, selectedWarehouseObj)
  const [searchWarehouse, setSearchWarehouse] = useState<string>("");
  const [selectedWarehouseValue, setSelectedWarehouseValue] = useState<string>("");
  const [selectedWarehouseObj, setSelectedWarehouseObj] = useState<WarehouseOptionItem | null>(null);
  const [isWarehouseDropdownOpen, setIsWarehouseDropdownOpen] = useState<boolean>(false);
  const [warehouseOptions, setWarehouseOptions] = useState<WarehouseOptionItem[]>([]);
  const [isLoadingWarehouses, setIsLoadingWarehouses] = useState<boolean>(false);
  const warehouseDropdownRef = useRef<HTMLDivElement>(null);
  const defaultWarehouseOptionsRef = useRef<WarehouseOptionItem[]>([]);
  const warehouseSearchTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sub Warehouse states
  const [subWarehouseOptions, setSubWarehouseOptions] = useState<SubWarehouseOptionItem[]>([]);
  const [isLoadingSubWarehouses, setIsLoadingSubWarehouses] = useState<boolean>(false);

  // Searchable Part Class states (searchClass, selectedClassValue, selectedClassObj)
  const [searchClass, setSearchClass] = useState<string>("");
  const [selectedClassValue, setSelectedClassValue] = useState<string>("");
  const [selectedClassObj, setSelectedClassObj] = useState<PartClassOptionItem | null>(null);
  const [isClassDropdownOpen, setIsClassDropdownOpen] = useState<boolean>(false);
  const [classOptions, setClassOptions] = useState<PartClassOptionItem[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState<boolean>(false);
  const classDropdownRef = useRef<HTMLDivElement>(null);
  const defaultClassOptionsRef = useRef<PartClassOptionItem[]>([]);
  const lastClassPartNumRef = useRef<string>("");
  const classSearchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const wasOpenRef = useRef<boolean>(false);

  const [formData, setFormData] = useState<CreateProductItemFormData>({
    purchaseReason: "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)",
    isStock: false,
    isProjectBoq: false,
    productName: "",
    repairTicketNo: "",
    equipment: "",
    mainWarehouse: "",
    mainWarehouseObj: null,
    subWarehouse: "",
    subWarehouseObj: null,
    partRev: "",
    additionalDesc: "",
    supplier: "",
    remark: "",
    itemClass: "",
    itemClassCode: "",
    itemClassObj: null,
    quantity: 0,
    unit: "",
    pricePerUnit: 0,
    excludeVat: false,
    company: company || null,
    agency: agency || "",
    department: department || "",
  });

  const targetCompanyCode = company?.code || "PTG";

  // ---------------------------------------------------------------------------
  // API Loaders (พร้อมเก็บ Cache รายการเริ่มต้นเมื่อ searchTerm ว่าง)
  // ---------------------------------------------------------------------------
  const loadParts = useCallback(
    async (term: string) => {
      setIsLoadingParts(true);
      try {
        const token = await GetApprovalToken(user);
        const results = await fetchPartsList(
          targetCompanyCode,
          term,
          token || undefined
        );
        setPartOptions(results);
        if (!term.trim()) {
          defaultPartOptionsRef.current = results;
        }
      } catch (err) {
        console.error("loadParts error:", err);
        setPartOptions([]);
      } finally {
        setIsLoadingParts(false);
      }
    },
    [targetCompanyCode, user]
  );

  const loadSuppliers = useCallback(
    async (term: string) => {
      setIsLoadingSuppliers(true);
      try {
        const token = await GetApprovalToken(user);
        const results = await fetchSupplierActiveList(
          targetCompanyCode,
          term,
          token || undefined
        );
        setSupplierOptions(results);
        if (!term.trim()) {
          defaultSupplierOptionsRef.current = results;
        }
      } catch (err) {
        console.error("loadSuppliers error:", err);
        setSupplierOptions([]);
      } finally {
        setIsLoadingSuppliers(false);
      }
    },
    [targetCompanyCode, user]
  );

  const loadWarehouses = useCallback(
    async (term = "") => {
      setIsLoadingWarehouses(true);
      try {
        const token = await GetApprovalToken(user);
        const results = await fetchWarehouseListAll(
          targetCompanyCode,
          term,
          token || undefined
        );
        setWarehouseOptions(results);
        if (!term.trim()) {
          defaultWarehouseOptionsRef.current = results;
        }
      } catch (err) {
        console.error("loadWarehouses error:", err);
        setWarehouseOptions([]);
      } finally {
        setIsLoadingWarehouses(false);
      }
    },
    [targetCompanyCode, user]
  );

  const loadSubWarehouses = useCallback(
    async (whCode: string) => {
      if (!whCode) {
        setSubWarehouseOptions([]);
        return;
      }
      setIsLoadingSubWarehouses(true);
      try {
        const token = await GetApprovalToken(user);
        const results = await fetchSubWarehouseListAll(
          targetCompanyCode,
          whCode,
          token || undefined
        );
        setSubWarehouseOptions(results);
      } catch (err) {
        console.error("loadSubWarehouses error:", err);
        setSubWarehouseOptions([]);
      } finally {
        setIsLoadingSubWarehouses(false);
      }
    },
    [targetCompanyCode, user]
  );

  const loadPartClasses = useCallback(
    async (partNum = "ALL", term = "") => {
      setIsLoadingClasses(true);
      try {
        const targetPart = partNum || "ALL";
        const token = await GetApprovalToken(user);
        const results = await fetchPartClassList(
          targetCompanyCode,
          targetPart,
          term,
          token || undefined
        );
        setClassOptions(results);
        if (!term.trim()) {
          defaultClassOptionsRef.current = results;
          lastClassPartNumRef.current = targetPart;
        }
      } catch (err) {
        console.error("loadPartClasses error:", err);
        setClassOptions([]);
      } finally {
        setIsLoadingClasses(false);
      }
    },
    [targetCompanyCode, user]
  );

  // ---------------------------------------------------------------------------
  // Debounced Input Search Handlers (ทำงานเฉพาะเมื่อผู้ใช้พิมพ์ค้นหา 500ms)
  // ---------------------------------------------------------------------------
  const handleSearchPartChange = (val: string) => {
    setSearchPart(val);
    setFormData((prev) => ({ ...prev, productName: val }));
    if (!isProductDropdownOpen) setIsProductDropdownOpen(true);

    if (partSearchTimerRef.current) clearTimeout(partSearchTimerRef.current);

    const trimmed = val.trim();
    if (!trimmed && defaultPartOptionsRef.current.length > 0) {
      setPartOptions(defaultPartOptionsRef.current);
      setIsLoadingParts(false);
      return;
    }

    setIsLoadingParts(true);
    partSearchTimerRef.current = setTimeout(() => {
      loadParts(trimmed);
    }, 500);
  };

  const handleSearchSupplierChange = (val: string) => {
    setSearchSupplier(val);
    setFormData((prev) => ({ ...prev, supplier: val }));
    if (!isSupplierDropdownOpen) setIsSupplierDropdownOpen(true);

    if (supplierSearchTimerRef.current) clearTimeout(supplierSearchTimerRef.current);

    const trimmed = val.trim();
    if (!trimmed && defaultSupplierOptionsRef.current.length > 0) {
      setSupplierOptions(defaultSupplierOptionsRef.current);
      setIsLoadingSuppliers(false);
      return;
    }

    setIsLoadingSuppliers(true);
    supplierSearchTimerRef.current = setTimeout(() => {
      loadSuppliers(trimmed);
    }, 500);
  };

  const handleSearchWarehouseChange = (val: string) => {
    setSearchWarehouse(val);
    setFormData((prev) => ({ ...prev, mainWarehouse: val }));
    if (!isWarehouseDropdownOpen) setIsWarehouseDropdownOpen(true);

    if (warehouseSearchTimerRef.current) clearTimeout(warehouseSearchTimerRef.current);

    const trimmed = val.trim();
    if (!trimmed && defaultWarehouseOptionsRef.current.length > 0) {
      setWarehouseOptions(defaultWarehouseOptionsRef.current);
      setIsLoadingWarehouses(false);
      return;
    }

    setIsLoadingWarehouses(true);
    warehouseSearchTimerRef.current = setTimeout(() => {
      loadWarehouses(trimmed);
    }, 500);
  };

  const handleSearchClassChange = (val: string) => {
    setSearchClass(val);
    setFormData((prev) => ({ ...prev, itemClass: val }));
    if (!isClassDropdownOpen) setIsClassDropdownOpen(true);

    if (classSearchTimerRef.current) clearTimeout(classSearchTimerRef.current);

    const trimmed = val.trim();
    const targetPart = selectedPartValue || "ALL";
    if (
      !trimmed &&
      defaultClassOptionsRef.current.length > 0 &&
      lastClassPartNumRef.current === targetPart
    ) {
      setClassOptions(defaultClassOptionsRef.current);
      setIsLoadingClasses(false);
      return;
    }

    setIsLoadingClasses(true);
    classSearchTimerRef.current = setTimeout(() => {
      loadPartClasses(targetPart, trimmed);
    }, 500);
  };

  // ---------------------------------------------------------------------------
  // Displayed Options (Filtered + Keep Selected Item Visible)
  // ---------------------------------------------------------------------------
  const displayedPartOptions = useMemo(
    () =>
      filterSearchableOptions(
        partOptions,
        selectedPartObj,
        searchPart,
        [
          selectedPartValue,
          selectedPartObj?.partDescription,
          selectedPartObj
            ? `${selectedPartObj.partNum} | ${selectedPartObj.partDescription}`
            : undefined,
          formData.productName,
        ],
        (p) => [p.partNum, p.partDescription],
        (p) => p.partNum?.trim() || ""
      ),
    [partOptions, selectedPartObj, selectedPartValue, searchPart, formData.productName]
  );

  const displayedSupplierOptions = useMemo(
    () =>
      filterSearchableOptions(
        supplierOptions,
        selectedSupplierObj,
        searchSupplier,
        [
          selectedSupplierValue,
          selectedSupplierObj?.name,
          selectedSupplierObj?.label,
          selectedSupplierObj?.vendorID,
          selectedSupplierObj
            ? `${selectedSupplierObj.vendorID} | ${selectedSupplierObj.name}`
            : undefined,
          formData.supplier,
        ],
        (s) => [s.name, s.vendorID, s.label],
        (s) => s.vendorID?.trim() || s.value?.trim() || ""
      ),
    [supplierOptions, selectedSupplierObj, selectedSupplierValue, searchSupplier, formData.supplier]
  );

  const displayedWarehouseOptions = useMemo(
    () =>
      filterSearchableOptions(
        warehouseOptions,
        selectedWarehouseObj,
        searchWarehouse,
        [
          selectedWarehouseValue,
          selectedWarehouseObj?.wareHouseName,
          selectedWarehouseObj?.wareHouseCode,
          selectedWarehouseObj?.label,
          selectedWarehouseObj
            ? `${selectedWarehouseObj.wareHouseCode} | ${selectedWarehouseObj.wareHouseName}`
            : undefined,
          formData.mainWarehouse,
        ],
        (w) => [w.wareHouseCode, w.wareHouseName, w.label, w.company],
        (w) => (w.wareHouseCode || w.value)?.trim() || ""
      ),
    [warehouseOptions, selectedWarehouseObj, selectedWarehouseValue, searchWarehouse, formData.mainWarehouse]
  );

  const displayedSubWarehouseOptions = useMemo(() => {
    if (!formData.subWarehouse) return subWarehouseOptions;
    const exists = subWarehouseOptions.some(
      (s) =>
        s.value === formData.subWarehouse ||
        s.code === formData.subWarehouse ||
        s.subWareHouseCode === formData.subWarehouse ||
        s.binNum === formData.subWarehouse
    );
    if (exists) return subWarehouseOptions;
    return [
      {
        value: formData.subWarehouse,
        label: formData.subWarehouse,
        code: formData.subWarehouse,
        name: formData.subWarehouse,
        subWareHouseCode: formData.subWarehouse,
        subWareHouseName: formData.subWarehouse,
        binNum: formData.subWarehouse,
        binName: formData.subWarehouse,
      },
      ...subWarehouseOptions,
    ];
  }, [subWarehouseOptions, formData.subWarehouse]);

  const displayedClassOptions = useMemo(
    () =>
      filterSearchableOptions(
        classOptions,
        selectedClassObj,
        searchClass,
        [
          selectedClassValue,
          selectedClassObj?.description,
          selectedClassObj?.classID,
          selectedClassObj?.label,
          selectedClassObj
            ? `${selectedClassObj.classID} | ${selectedClassObj.description}`
            : undefined,
          formData.itemClass,
        ],
        (c) => [c.classID, c.description, c.label, c.value],
        (c) => (c.classID || c.value)?.trim() || ""
      ),
    [classOptions, selectedClassObj, selectedClassValue, searchClass, formData.itemClass]
  );

  // ---------------------------------------------------------------------------
  // Selection Handlers
  // ---------------------------------------------------------------------------
  const handleSelectPart = async (part: PartProductItem) => {
    if (partSearchTimerRef.current) clearTimeout(partSearchTimerRef.current);
    setIsLoadingParts(false);
    if (defaultPartOptionsRef.current.length > 0) {
      setPartOptions(defaultPartOptionsRef.current);
    }

    const formattedName = `${part.partNum} | ${part.partDescription}`;
    const newUnit = part.uomDesc || part.ium || formData.unit || "";

    setSelectedPartValue(part.partNum);
    setSelectedPartObj(part);
    setSearchPart(formattedName);
    setFormData((prev) => ({
      ...prev,
      productName: formattedName,
      unit: newUnit,
    }));
    setIsProductDropdownOpen(false);

    // โหลด CLASS ของสินค้าตาม partNum ที่เลือก (เฉพาะเมื่อเปลี่ยน partNum)
    if (part.partNum && lastClassPartNumRef.current !== part.partNum) {
      loadPartClasses(part.partNum, "");
    }

    // ดึงข้อมูลราคาซื้อล่าสุด, Supplier และคลังสินค้าจาก partEstimate
    try {
      const estimate = await fetchPartEstimate(
        part.partNum,
        user,
        department,
        agency
      );
      if (estimate) {
        const estSupplier = estimate.supplierName || estimate.supplierId || "";
        const estSupplierId = estimate.supplierId || "";
        if (estSupplier) {
          setSearchSupplier(estSupplier);
          setSelectedSupplierValue(estSupplierId);
          setSelectedSupplierObj({
            value: estSupplierId || estSupplier,
            label: estSupplierId ? `${estSupplierId} | ${estSupplier}` : estSupplier,
            name: estSupplier,
            vendorID: estSupplierId,
          });
        }

        const estWh = estimate.whCode || "";
        const whObj: WarehouseOptionItem | null = estWh
          ? {
            company: targetCompanyCode,
            wareHouseCode: estWh,
            wareHouseName: estWh,
            value: estWh,
            label: estWh,
          }
          : null;

        if (estWh && whObj) {
          setSearchWarehouse(estWh);
          setSelectedWarehouseValue(estWh);
          setSelectedWarehouseObj(whObj);
          loadSubWarehouses(estWh);
        }

        setFormData((prev) => ({
          ...prev,
          pricePerUnit:
            estimate.lastPrice !== undefined &&
              estimate.lastPrice !== null &&
              Number(estimate.lastPrice) > 0
              ? Number(estimate.lastPrice)
              : prev.pricePerUnit,
          supplier: estSupplier || prev.supplier,
          supplierId: estSupplierId || prev.supplierId,
          mainWarehouse: estWh || prev.mainWarehouse,
          mainWarehouseObj: whObj || prev.mainWarehouseObj,
          subWarehouse: estimate.binNum || prev.subWarehouse,
        }));
      }
    } catch (err) {
      console.warn("fetchPartEstimate fallback:", err);
    }
  };

  const handleSelectSupplier = (supplierItem: SupplierOptionItem) => {
    if (supplierSearchTimerRef.current) clearTimeout(supplierSearchTimerRef.current);
    setIsLoadingSuppliers(false);
    if (defaultSupplierOptionsRef.current.length > 0) {
      setSupplierOptions(defaultSupplierOptionsRef.current);
    }

    const chosenName =
      supplierItem.name || supplierItem.label || supplierItem.vendorID;
    const vendorId = supplierItem.vendorID || supplierItem.value || "";

    setSelectedSupplierValue(vendorId);
    setSelectedSupplierObj(supplierItem);
    setSearchSupplier(chosenName);
    setFormData((prev) => ({
      ...prev,
      supplier: chosenName,
      supplierId: vendorId,
      supplierObj: supplierItem,
    }));
    setIsSupplierDropdownOpen(false);
  };

  const handleSelectWarehouse = (whItem: WarehouseOptionItem) => {
    if (warehouseSearchTimerRef.current) clearTimeout(warehouseSearchTimerRef.current);
    setIsLoadingWarehouses(false);
    if (defaultWarehouseOptionsRef.current.length > 0) {
      setWarehouseOptions(defaultWarehouseOptionsRef.current);
    }

    const code = whItem.wareHouseCode || whItem.value || "";
    const name = whItem.wareHouseName || whItem.label || code;
    const formattedLabel =
      code && name && code !== name ? `${code} | ${name}` : name || code;

    setSelectedWarehouseValue(code);
    setSelectedWarehouseObj(whItem);
    setSearchWarehouse(formattedLabel);
    setFormData((prev) => ({
      ...prev,
      mainWarehouse: code,
      mainWarehouseObj: whItem,
    }));
    setIsWarehouseDropdownOpen(false);

    if (code) {
      loadSubWarehouses(code);
    }
  };

  const handleSelectClass = (clsItem: PartClassOptionItem) => {
    if (classSearchTimerRef.current) clearTimeout(classSearchTimerRef.current);
    setIsLoadingClasses(false);
    if (defaultClassOptionsRef.current.length > 0) {
      setClassOptions(defaultClassOptionsRef.current);
    }

    const code = clsItem.classID || clsItem.code || clsItem.value || "";
    const desc = clsItem.description || clsItem.name || clsItem.label || code;
    const formattedLabel =
      code && desc && code !== desc ? `${code} | ${desc}` : desc || code;

    setSelectedClassValue(clsItem.value || code);
    setSelectedClassObj(clsItem);
    setSearchClass(formattedLabel);
    setFormData((prev) => ({
      ...prev,
      itemClass: clsItem.value || code,
      itemClassCode: code,
      itemClassObj: clsItem,
    }));
    setIsClassDropdownOpen(false);
  };

  // ---------------------------------------------------------------------------
  // Lifecycle & Event Listeners
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (productDropdownRef.current && !productDropdownRef.current.contains(target)) {
        setIsProductDropdownOpen(false);
      }
      if (supplierDropdownRef.current && !supplierDropdownRef.current.contains(target)) {
        setIsSupplierDropdownOpen(false);
      }
      if (warehouseDropdownRef.current && !warehouseDropdownRef.current.contains(target)) {
        setIsWarehouseDropdownOpen(false);
      }
      if (classDropdownRef.current && !classDropdownRef.current.contains(target)) {
        setIsClassDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (partSearchTimerRef.current) clearTimeout(partSearchTimerRef.current);
      if (supplierSearchTimerRef.current) clearTimeout(supplierSearchTimerRef.current);
      if (warehouseSearchTimerRef.current) clearTimeout(warehouseSearchTimerRef.current);
      if (classSearchTimerRef.current) clearTimeout(classSearchTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let animTimer: NodeJS.Timeout;
    if (isOpen) {
      setIsVisible(true);
      animTimer = setTimeout(() => setIsAnimating(true), 20);
      document.body.style.overflow = "hidden";
    } else {
      setIsAnimating(false);
      animTimer = setTimeout(() => setIsVisible(false), 260);
      document.body.style.overflow = "unset";
    }
    return () => {
      clearTimeout(animTimer);
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const handleClose = useCallback(() => {
    setIsAnimating(false);
    setTimeout(() => onClose(), 250);
  }, [onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) handleClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  // Populate data when modal opens (ทำงานครั้งเดียวตอนเปิด Modal และใช้ Cache หากมีข้อมูลแล้ว)
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    if (defaultWarehouseOptionsRef.current.length === 0) {
      loadWarehouses("");
    } else {
      setWarehouseOptions(defaultWarehouseOptionsRef.current);
    }

    if (defaultSupplierOptionsRef.current.length === 0) {
      loadSuppliers("");
    } else {
      setSupplierOptions(defaultSupplierOptionsRef.current);
    }

    if (defaultPartOptionsRef.current.length === 0) {
      loadParts("");
    } else {
      setPartOptions(defaultPartOptionsRef.current);
    }

    const initialName = initialData?.productName || "";
    setSearchPart(initialName);
    const initialPartNum =
      initialData?.partNum ||
      (initialData?.productName?.includes(" | ")
        ? initialData.productName.split(" | ")[0].trim()
        : initialData?.productName || "");
    const initialPartDesc =
      initialData?.productName?.includes(" | ")
        ? initialData.productName.split(" | ").slice(1).join(" | ").trim()
        : initialData?.productName || "";

    setSelectedPartValue(initialPartNum);
    setSelectedPartObj(
      initialData?.partObj ||
      (initialPartNum
        ? {
          partNum: initialPartNum,
          partDescription: initialPartDesc,
          ium: initialData?.unit || "",
          uomDesc: initialData?.unit || "",
        }
        : null)
    );

    const initialSupplier = initialData?.supplier || "";
    const initialSupplierId =
      initialData?.supplierId || initialData?.supplierObj?.vendorID || "";
    setSearchSupplier(initialSupplier);
    setSelectedSupplierValue(initialSupplierId);
    setSelectedSupplierObj(
      initialData?.supplierObj ||
      (initialSupplier
        ? {
          value: initialSupplierId || initialSupplier,
          label: initialSupplierId
            ? `${initialSupplierId} | ${initialSupplier}`
            : initialSupplier,
          name: initialSupplier,
          vendorID: initialSupplierId,
        }
        : null)
    );

    const initialWh = initialData?.mainWarehouse || "";
    const initialWhObj: WarehouseOptionItem | null =
      initialData?.mainWarehouseObj ||
      (initialWh
        ? {
          company: targetCompanyCode,
          wareHouseCode: initialWh,
          wareHouseName: initialWh,
          value: initialWh,
          label: initialWh,
        }
        : null);
    setSearchWarehouse(
      initialWhObj?.label ||
      (initialWhObj?.wareHouseCode &&
        initialWhObj?.wareHouseName &&
        initialWhObj.wareHouseCode !== initialWhObj.wareHouseName
        ? `${initialWhObj.wareHouseCode} | ${initialWhObj.wareHouseName}`
        : initialWh)
    );
    setSelectedWarehouseValue(initialWh);
    setSelectedWarehouseObj(initialWhObj);

    if (initialWh) {
      loadSubWarehouses(initialWh);
    } else {
      setSubWarehouseOptions([]);
    }

    const initialClass = initialData?.itemClass || "";
    const initialClassCode = initialData?.itemClassCode || initialClass;
    const initialClassObj: PartClassOptionItem | null =
      initialData?.itemClassObj ||
      (initialClass
        ? {
          value: initialClass,
          label: initialClass,
          classID: initialClassCode,
          description: initialClass,
        }
        : null);
    const formattedClassLabel =
      initialClassObj?.label ||
      (initialClassObj?.classID &&
        initialClassObj?.description &&
        initialClassObj.classID !== initialClassObj.description
        ? `${initialClassObj.classID} | ${initialClassObj.description}`
        : initialClass);
    setSearchClass(formattedClassLabel);
    setSelectedClassValue(initialClass);
    setSelectedClassObj(initialClassObj);

    const targetPartForClass = initialPartNum || "ALL";
    if (
      defaultClassOptionsRef.current.length === 0 ||
      lastClassPartNumRef.current !== targetPartForClass
    ) {
      loadPartClasses(targetPartForClass, "");
    } else {
      setClassOptions(defaultClassOptionsRef.current);
    }

    setFormData({
      purchaseReason:
        initialData?.purchaseReason || "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)",
      isStock: initialData?.isStock ?? false,
      isProjectBoq: initialData?.isProjectBoq ?? false,
      productName: initialName,
      repairTicketNo: initialData?.repairTicketNo || "",
      equipment: initialData?.equipment || "",
      mainWarehouse: initialWh,
      mainWarehouseObj: initialWhObj,
      subWarehouse: initialData?.subWarehouse || "",
      subWarehouseObj: initialData?.subWarehouseObj || null,
      partRev: initialData?.partRev || "",
      additionalDesc: initialData?.additionalDesc || "",
      supplier: initialSupplier,
      supplierId: initialSupplierId,
      supplierObj: initialData?.supplierObj || null,
      remark: initialData?.remark || "",
      itemClass: initialClass,
      itemClassCode: initialClassCode,
      itemClassObj: initialClassObj,
      quantity: initialData?.quantity ? Number(initialData.quantity) : 0,
      unit: initialData?.unit || "",
      pricePerUnit: initialData?.pricePerUnit
        ? Number(initialData.pricePerUnit)
        : 0,
      excludeVat: initialData?.excludeVat ?? false,
      company: initialData?.company ?? company ?? null,
      agency: initialData?.agency ?? agency ?? "",
      department: initialData?.department ?? department ?? "",
    });
  }, [
    isOpen,
    initialData,
    company,
    agency,
    department,
    targetCompanyCode,
    loadWarehouses,
    loadSubWarehouses,
    loadSuppliers,
    loadParts,
    loadPartClasses,
  ]);

  if (!isVisible) return null;

  const handleVatToggle = (checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      excludeVat: checked,
      pricePerUnit:
        checked && prev.pricePerUnit > 0
          ? Number((prev.pricePerUnit / 1.07).toFixed(2))
          : prev.pricePerUnit,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.productName.trim()) {
      showValidationWarning("กรุณาเลือกหรือระบุสินค้าที่ต้องการจัดซื้อ");
      return;
    }
    if (!formData.supplier.trim()) {
      showValidationWarning("กรุณากรอกหรือเลือกข้อมูล Supplier");
      return;
    }
    if (!formData.unit.trim()) {
      showValidationWarning("กรุณากรอกหน่วยนับของสินค้า");
      return;
    }
    if (!formData.quantity || formData.quantity <= 0) {
      showValidationWarning("กรุณาระบุจำนวนที่สั่งซื้ออย่างน้อย 1");
      return;
    }
    if (!formData.remark.trim()) {
      showValidationWarning("กรุณากรอกหมายเหตุ (Remark)");
      return;
    }
    if (!formData.itemClass && !selectedClassValue) {
      showValidationWarning("กรุณาเลือก CLASS ของสินค้า");
      return;
    }

    setIsAnimating(false);
    setTimeout(() => {
      onConfirm({
        ...formData,
        partNum: selectedPartValue,
        partObj: selectedPartObj,
        supplierId: selectedSupplierValue,
        supplierObj: selectedSupplierObj,
        mainWarehouse: selectedWarehouseValue || formData.mainWarehouse,
        mainWarehouseObj: selectedWarehouseObj,
        itemClass: selectedClassValue || formData.itemClass,
        itemClassCode:
          selectedClassObj?.classID ||
          formData.itemClassCode ||
          selectedClassValue,
        itemClassObj: selectedClassObj || formData.itemClassObj,
        company: company || formData.company || null,
        agency: agency || formData.agency || "",
        department: department || formData.department || "",
      });
      onClose();
    }, 200);
  };

  return (
    <div
      className={`fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 overflow-y-auto transition-all duration-250 ease-out ${isAnimating
        ? "bg-black/60 backdrop-blur-xs opacity-100"
        : "bg-black/0 backdrop-blur-none opacity-0"
        }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className={`relative w-full max-w-4xl my-auto rounded-2xl bg-white shadow-2xl dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden transform transition-all duration-260 cubic-bezier(0.16, 1, 0.3, 1) ${isAnimating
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

          {/* Section 2: เลือกสินค้าที่ต้องการจัดซื้อ * */}
          <div ref={productDropdownRef} className="relative">
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              เลือกสินค้าที่ต้องการจัดซื้อ <span className="text-red-500">*</span>
            </label>

            <select
              aria-hidden="true"
              tabIndex={-1}
              className="sr-only"
              value={selectedPartValue}
              onChange={(e) => {
                const val = e.target.value;
                const found = displayedPartOptions.find((p) => p.partNum === val);
                if (found) handleSelectPart(found);
              }}
            >
              <option value="" data-raw="">
                -- กรุณาเลือกสินค้า --
              </option>
              {displayedPartOptions.map((part) => (
                <option
                  key={part.partNum}
                  value={part.partNum}
                  label={part.partDescription}
                  data-raw={JSON.stringify(part)}
                >
                  {part.partDescription}
                </option>
              ))}
            </select>

            <div className="relative">
              <input
                type="text"
                required
                value={searchPart || formData.productName}
                onFocus={(e) => {
                  setIsProductDropdownOpen(true);
                  e.target.select();
                  if (
                    partOptions.length === 0 &&
                    defaultPartOptionsRef.current.length === 0 &&
                    !isLoadingParts
                  ) {
                    loadParts("");
                  }
                }}
                onClick={() => {
                  if (!isProductDropdownOpen) {
                    setIsProductDropdownOpen(true);
                    if (
                      partOptions.length === 0 &&
                      defaultPartOptionsRef.current.length === 0 &&
                      !isLoadingParts
                    ) {
                      loadParts("");
                    }
                  }
                }}
                onChange={(e) => handleSearchPartChange(e.target.value)}
                placeholder="ค้นหาด้วยชื่อสินค้า หรือ รหัสสินค้า..."
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 pr-16"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {(searchPart || selectedPartValue || formData.productName) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (partSearchTimerRef.current) {
                        clearTimeout(partSearchTimerRef.current);
                      }
                      setIsLoadingParts(false);
                      setSearchPart("");
                      setSelectedPartValue("");
                      setSelectedPartObj(null);
                      setFormData((prev) => ({ ...prev, productName: "" }));
                      if (defaultPartOptionsRef.current.length > 0) {
                        setPartOptions(defaultPartOptionsRef.current);
                      } else {
                        loadParts("");
                      }
                      if (lastClassPartNumRef.current !== "ALL") {
                        loadPartClasses("ALL", "");
                      }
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
                      if (
                        next &&
                        partOptions.length === 0 &&
                        defaultPartOptionsRef.current.length === 0 &&
                        !isLoadingParts
                      ) {
                        loadParts("");
                      }
                    }}
                    className={`h-4 w-4 text-gray-400 cursor-pointer transition-transform duration-200 ${isProductDropdownOpen ? "rotate-180 text-blue-500" : ""
                      }`}
                  />
                )}
              </div>
            </div>

            {isProductDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-64 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl dark:border-gray-700 dark:bg-gray-800 animate-in fade-in slide-in-from-top-1 duration-150">
                {isLoadingParts && displayedPartOptions.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-gray-500 dark:text-gray-400">
                    <FiLoader className="h-4 w-4 animate-spin text-blue-500" />
                    <span>กำลังโหลดรายการสินค้า...</span>
                  </div>
                ) : displayedPartOptions.length > 0 ? (
                  <div className="divide-y divide-gray-100 dark:divide-gray-750">
                    {displayedPartOptions.map((part) => {
                      const isSelected =
                        selectedPartValue === part.partNum ||
                        formData.productName ===
                        `${part.partNum} | ${part.partDescription}` ||
                        formData.productName === part.partDescription;
                      return (
                        <div
                          key={part.partNum}
                          data-value={part.partNum}
                          data-label={part.partDescription}
                          data-raw={JSON.stringify(part)}
                          onClick={() => handleSelectPart(part)}
                          className={`flex items-center justify-between px-3.5 py-2.5 text-xs cursor-pointer transition ${isSelected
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
                              <FiCheck className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-gray-400 dark:text-gray-500">
                    ไม่พบรายการสินค้าที่ค้นหา
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 3: กล่องงานแจ้งซ่อม & เลือกอุปกรณ์ */}
          <div className="rounded-xl border border-orange-200/90 bg-orange-50/15 p-4 sm:p-5 dark:border-orange-900/40 dark:bg-gray-800/50 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              {/* คลังสินค้าหลัก * */}
              <div ref={warehouseDropdownRef} className="relative">
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  <FiHome className="h-3.5 w-3.5 text-gray-600 dark:text-gray-400" />
                  <span>คลังสินค้าหลัก</span>
                  <span className="text-red-500">*</span>
                </label>

                <select
                  aria-hidden="true"
                  tabIndex={-1}
                  className="sr-only"
                  value={selectedWarehouseValue}
                  onChange={(e) => {
                    const val = e.target.value;
                    const found = displayedWarehouseOptions.find(
                      (w) => w.wareHouseCode === val || w.value === val
                    );
                    if (found) handleSelectWarehouse(found);
                  }}
                >
                  <option value="" data-raw="">
                    -- กรุณาเลือกคลังสินค้าหลัก --
                  </option>
                  {displayedWarehouseOptions.map((wh, idx) => (
                    <option
                      key={wh.wareHouseCode ? `${wh.wareHouseCode}-${idx}` : idx}
                      value={wh.wareHouseCode}
                      label={wh.wareHouseName}
                      data-raw={JSON.stringify(wh)}
                    >
                      {wh.wareHouseCode} | {wh.wareHouseName}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <input
                    type="text"
                    required
                    value={searchWarehouse || formData.mainWarehouse}
                    onFocus={(e) => {
                      setIsWarehouseDropdownOpen(true);
                      e.target.select();
                      if (
                        warehouseOptions.length === 0 &&
                        defaultWarehouseOptionsRef.current.length === 0 &&
                        !isLoadingWarehouses
                      ) {
                        loadWarehouses("");
                      }
                    }}
                    onClick={() => {
                      if (!isWarehouseDropdownOpen) {
                        setIsWarehouseDropdownOpen(true);
                        if (
                          warehouseOptions.length === 0 &&
                          defaultWarehouseOptionsRef.current.length === 0 &&
                          !isLoadingWarehouses
                        ) {
                          loadWarehouses("");
                        }
                      }
                    }}
                    onChange={(e) => handleSearchWarehouseChange(e.target.value)}
                    placeholder="ค้นหาชื่อคลัง หรือ รหัสคลังสินค้าหลัก..."
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 pr-16"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                    {(searchWarehouse ||
                      selectedWarehouseValue ||
                      formData.mainWarehouse) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (warehouseSearchTimerRef.current) {
                              clearTimeout(warehouseSearchTimerRef.current);
                            }
                            setIsLoadingWarehouses(false);
                            setSearchWarehouse("");
                            setSelectedWarehouseValue("");
                            setSelectedWarehouseObj(null);
                            setFormData((prev) => ({
                              ...prev,
                              mainWarehouse: "",
                              mainWarehouseObj: null,
                            }));
                            if (defaultWarehouseOptionsRef.current.length > 0) {
                              setWarehouseOptions(defaultWarehouseOptionsRef.current);
                            } else {
                              loadWarehouses("");
                            }
                          }}
                          className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition cursor-pointer"
                        >
                          <FiX className="h-4 w-4" />
                        </button>
                      )}
                    {isLoadingWarehouses ? (
                      <FiLoader className="h-4 w-4 animate-spin text-blue-500" />
                    ) : (
                      <FiChevronDown
                        onClick={() => {
                          const next = !isWarehouseDropdownOpen;
                          setIsWarehouseDropdownOpen(next);
                          if (
                            next &&
                            warehouseOptions.length === 0 &&
                            defaultWarehouseOptionsRef.current.length === 0 &&
                            !isLoadingWarehouses
                          ) {
                            loadWarehouses("");
                          }
                        }}
                        className={`h-4 w-4 text-gray-400 cursor-pointer transition-transform duration-200 ${isWarehouseDropdownOpen ? "rotate-180 text-blue-500" : ""
                          }`}
                      />
                    )}
                  </div>
                </div>

                {isWarehouseDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-64 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl dark:border-gray-700 dark:bg-gray-800 animate-in fade-in slide-in-from-top-1 duration-150">
                    {isLoadingWarehouses &&
                      displayedWarehouseOptions.length === 0 ? (
                      <div className="flex items-center justify-center gap-2 py-6 text-xs text-gray-500 dark:text-gray-400">
                        <FiLoader className="h-4 w-4 animate-spin text-blue-500" />
                        <span>กำลังโหลดรายชื่อคลังสินค้า...</span>
                      </div>
                    ) : displayedWarehouseOptions.length > 0 ? (
                      <div className="divide-y divide-gray-100 dark:divide-gray-700/60">
                        {displayedWarehouseOptions.map((item, idx) => {
                          const isSelected =
                            selectedWarehouseValue === item.wareHouseCode ||
                            selectedWarehouseValue === item.value ||
                            formData.mainWarehouse === item.wareHouseCode ||
                            formData.mainWarehouse === item.value ||
                            formData.mainWarehouse ===
                            `${item.wareHouseCode} | ${item.wareHouseName}`;
                          return (
                            <div
                              key={
                                item.wareHouseCode
                                  ? `${item.wareHouseCode}-${idx}`
                                  : idx
                              }
                              data-value={item.wareHouseCode}
                              data-label={item.wareHouseName}
                              data-raw={JSON.stringify(item)}
                              onClick={() => handleSelectWarehouse(item)}
                              className={`flex items-start justify-between px-3.5 py-2.5 transition cursor-pointer hover:bg-blue-50/70 dark:hover:bg-blue-900/30 ${isSelected
                                ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                                : "text-gray-800 dark:text-gray-200"
                                }`}
                            >
                              <div className="flex-1 pr-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0 text-xs">
                                    {item.wareHouseCode}
                                  </span>
                                  <span className="text-xs text-gray-800 dark:text-gray-200 truncate">
                                    {item.wareHouseName}
                                  </span>
                                </div>
                              </div>
                              {isSelected && (
                                <FiCheck className="h-4 w-4 text-blue-600 shrink-0" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-6 text-center text-xs text-gray-400 dark:text-gray-500">
                        ไม่พบรายการคลังสินค้าที่ค้นหา
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* คลังสินค้าย่อย * */}
              <div>
                <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  คลังสินค้าย่อย <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    required
                    disabled={!formData.mainWarehouse && !selectedWarehouseValue}
                    value={formData.subWarehouse}
                    onChange={(e) => {
                      const val = e.target.value;
                      const found = displayedSubWarehouseOptions.find(
                        (s) =>
                          s.value === val ||
                          s.code === val ||
                          s.subWareHouseCode === val
                      );
                      setFormData((prev) => ({
                        ...prev,
                        subWarehouse: val,
                        subWarehouseObj: found || null,
                      }));
                    }}
                    className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white pr-10 cursor-pointer disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed dark:disabled:bg-gray-800 dark:disabled:text-gray-500"
                  >
                    {!formData.mainWarehouse && !selectedWarehouseValue ? (
                      <option value="">-- กรุณาเลือกคลังสินค้าหลักก่อน --</option>
                    ) : isLoadingSubWarehouses ? (
                      <option value="">กำลังโหลดคลังสินค้าย่อย...</option>
                    ) : (
                      <option value="" data-raw="">
                        -- กรุณาเลือกคลังสินค้าย่อย --
                      </option>
                    )}
                    {displayedSubWarehouseOptions.map((sub, idx) => (
                      <option
                        key={sub.value ? `${sub.value}-${idx}` : idx}
                        value={sub.value}
                        label={sub.name || sub.label}
                        data-raw={JSON.stringify(sub)}
                      >
                        {sub.label}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    {isLoadingSubWarehouses ? (
                      <FiLoader className="h-4 w-4 animate-spin text-blue-500" />
                    ) : (
                      <FiChevronDown className="h-4 w-4" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 5: PART/REV & ระบุคำอธิบายเพิ่มเติม */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
          <div ref={supplierDropdownRef} className="relative">
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              ข้อมูล Supplier <span className="text-red-500">*</span>
            </label>

            <select
              aria-hidden="true"
              tabIndex={-1}
              className="sr-only"
              value={selectedSupplierValue}
              onChange={(e) => {
                const val = e.target.value;
                const found = displayedSupplierOptions.find(
                  (s) => s.vendorID === val
                );
                if (found) handleSelectSupplier(found);
              }}
            >
              <option value="" data-raw="">
                -- กรุณาเลือก Supplier --
              </option>
              {displayedSupplierOptions.map((item, idx) => (
                <option
                  key={item.vendorID ? `${item.vendorID}-${idx}` : idx}
                  value={item.vendorID}
                  label={item.name}
                  data-raw={JSON.stringify(item)}
                >
                  {item.name}
                </option>
              ))}
            </select>

            <div className="relative">
              <input
                type="text"
                required
                value={searchSupplier || formData.supplier}
                onFocus={(e) => {
                  setIsSupplierDropdownOpen(true);
                  e.target.select();
                  if (
                    supplierOptions.length === 0 &&
                    defaultSupplierOptionsRef.current.length === 0 &&
                    !isLoadingSuppliers
                  ) {
                    loadSuppliers("");
                  }
                }}
                onClick={() => {
                  if (!isSupplierDropdownOpen) {
                    setIsSupplierDropdownOpen(true);
                    if (
                      supplierOptions.length === 0 &&
                      defaultSupplierOptionsRef.current.length === 0 &&
                      !isLoadingSuppliers
                    ) {
                      loadSuppliers("");
                    }
                  }
                }}
                onChange={(e) => handleSearchSupplierChange(e.target.value)}
                placeholder="ค้นหาชื่อผู้ขาย หรือ รหัสผู้ขาย..."
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 pr-16"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {(searchSupplier ||
                  selectedSupplierValue ||
                  formData.supplier) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (supplierSearchTimerRef.current) {
                          clearTimeout(supplierSearchTimerRef.current);
                        }
                        setIsLoadingSuppliers(false);
                        setSearchSupplier("");
                        setSelectedSupplierValue("");
                        setSelectedSupplierObj(null);
                        setFormData((prev) => ({
                          ...prev,
                          supplier: "",
                          supplierId: "",
                          supplierObj: null,
                        }));
                        if (defaultSupplierOptionsRef.current.length > 0) {
                          setSupplierOptions(defaultSupplierOptionsRef.current);
                        } else {
                          loadSuppliers("");
                        }
                      }}
                      className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition cursor-pointer"
                    >
                      <FiX className="h-4 w-4" />
                    </button>
                  )}
                {isLoadingSuppliers ? (
                  <FiLoader className="h-4 w-4 animate-spin text-blue-500" />
                ) : (
                  <FiChevronDown
                    onClick={() => {
                      const next = !isSupplierDropdownOpen;
                      setIsSupplierDropdownOpen(next);
                      if (
                        next &&
                        supplierOptions.length === 0 &&
                        defaultSupplierOptionsRef.current.length === 0 &&
                        !isLoadingSuppliers
                      ) {
                        loadSuppliers("");
                      }
                    }}
                    className={`h-4 w-4 text-gray-400 cursor-pointer transition-transform duration-200 ${isSupplierDropdownOpen ? "rotate-180 text-blue-500" : ""
                      }`}
                  />
                )}
              </div>
            </div>

            {isSupplierDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-64 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl dark:border-gray-700 dark:bg-gray-800 animate-in fade-in slide-in-from-top-1 duration-150">
                {isLoadingSuppliers && displayedSupplierOptions.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-gray-500 dark:text-gray-400">
                    <FiLoader className="h-4 w-4 animate-spin text-blue-500" />
                    <span>กำลังโหลดรายชื่อผู้ขาย...</span>
                  </div>
                ) : displayedSupplierOptions.length > 0 ? (
                  <div className="divide-y divide-gray-100 dark:divide-gray-700/60">
                    {displayedSupplierOptions.map((item, idx) => {
                      const isSelected =
                        selectedSupplierValue === item.vendorID ||
                        formData.supplier === item.name ||
                        formData.supplier === item.label ||
                        formData.supplier === item.vendorID;
                      return (
                        <div
                          key={item.vendorID ? `${item.vendorID}-${idx}` : idx}
                          data-value={item.vendorID}
                          data-label={item.name}
                          data-raw={JSON.stringify(item)}
                          onClick={() => handleSelectSupplier(item)}
                          className={`flex items-start justify-between px-3.5 py-2.5 transition cursor-pointer hover:bg-blue-50/70 dark:hover:bg-blue-900/30 ${isSelected
                            ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                            : "text-gray-800 dark:text-gray-200"
                            }`}
                        >
                          <div className="flex-1 pr-2">
                            <div className="text-sm font-medium leading-snug">
                              {item.vendorID} | {item.name}
                            </div>
                          </div>
                          {isSelected && (
                            <FiCheck className="h-4 w-4 text-blue-600 mt-1 shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-gray-400 dark:text-gray-500">
                    ไม่พบข้อมูลผู้ขายที่ค้นหา
                  </div>
                )}
              </div>
            )}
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
              บาท / {formData.unit || "-"}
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
            {/* เลือก CLASS ของสินค้า * */}
            <div ref={classDropdownRef} className="relative">
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                เลือก CLASS ของสินค้า <span className="text-red-500">*</span>
              </label>

              <select
                aria-hidden="true"
                tabIndex={-1}
                className="sr-only"
                value={selectedClassValue || formData.itemClass}
                onChange={(e) => {
                  const val = e.target.value;
                  const found = displayedClassOptions.find(
                    (c) => c.value === val || c.classID === val
                  );
                  if (found) handleSelectClass(found);
                }}
              >
                <option value="" data-raw="">
                  -- กรุณาเลือก Class --
                </option>
                {displayedClassOptions.map((cls, idx) => (
                  <option
                    key={cls.classID ? `${cls.classID}-${idx}` : idx}
                    value={cls.value || cls.classID}
                    label={cls.label || cls.description}
                    data-raw={JSON.stringify(cls)}
                  >
                    {cls.label || cls.description || cls.classID}
                  </option>
                ))}
              </select>

              <div className="relative">
                <input
                  type="text"
                  required
                  value={searchClass || formData.itemClass}
                  onFocus={(e) => {
                    setIsClassDropdownOpen(true);
                    e.target.select();
                    if (
                      classOptions.length === 0 &&
                      defaultClassOptionsRef.current.length === 0 &&
                      !isLoadingClasses
                    ) {
                      loadPartClasses(selectedPartValue || "ALL", "");
                    }
                  }}
                  onClick={() => {
                    if (!isClassDropdownOpen) {
                      setIsClassDropdownOpen(true);
                      if (
                        classOptions.length === 0 &&
                        defaultClassOptionsRef.current.length === 0 &&
                        !isLoadingClasses
                      ) {
                        loadPartClasses(selectedPartValue || "ALL", "");
                      }
                    }
                  }}
                  onChange={(e) => handleSearchClassChange(e.target.value)}
                  placeholder="ค้นหา CLASS ของสินค้า..."
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 pr-16"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                  {(searchClass || selectedClassValue || formData.itemClass) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (classSearchTimerRef.current) {
                          clearTimeout(classSearchTimerRef.current);
                        }
                        setIsLoadingClasses(false);
                        setSearchClass("");
                        setSelectedClassValue("");
                        setSelectedClassObj(null);
                        setFormData((prev) => ({
                          ...prev,
                          itemClass: "",
                          itemClassCode: "",
                          itemClassObj: null,
                        }));
                        const targetPart = selectedPartValue || "ALL";
                        if (
                          defaultClassOptionsRef.current.length > 0 &&
                          lastClassPartNumRef.current === targetPart
                        ) {
                          setClassOptions(defaultClassOptionsRef.current);
                        } else {
                          loadPartClasses(targetPart, "");
                        }
                      }}
                      className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition cursor-pointer"
                    >
                      <FiX className="h-4 w-4" />
                    </button>
                  )}
                  {isLoadingClasses ? (
                    <FiLoader className="h-4 w-4 animate-spin text-blue-500" />
                  ) : (
                    <FiChevronDown
                      onClick={() => {
                        const next = !isClassDropdownOpen;
                        setIsClassDropdownOpen(next);
                        if (
                          next &&
                          classOptions.length === 0 &&
                          defaultClassOptionsRef.current.length === 0 &&
                          !isLoadingClasses
                        ) {
                          loadPartClasses(selectedPartValue || "ALL", "");
                        }
                      }}
                      className={`h-4 w-4 text-gray-400 cursor-pointer transition-transform duration-200 ${isClassDropdownOpen ? "rotate-180 text-blue-500" : ""
                        }`}
                    />
                  )}
                </div>
              </div>

              {isClassDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-60 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl dark:border-gray-700 dark:bg-gray-800 animate-in fade-in slide-in-from-top-1 duration-150">
                  {isLoadingClasses && displayedClassOptions.length === 0 ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-xs text-gray-500 dark:text-gray-400">
                      <FiLoader className="h-4 w-4 animate-spin text-blue-500" />
                      <span>กำลังโหลดรายการ CLASS...</span>
                    </div>
                  ) : displayedClassOptions.length > 0 ? (
                    <div className="divide-y divide-gray-100 dark:divide-gray-750">
                      {displayedClassOptions.map((cls, idx) => {
                        const code = cls.classID || cls.code || cls.value || "";
                        const desc =
                          cls.description || cls.name || cls.label || code;
                        const isSelected =
                          selectedClassValue === cls.value ||
                          selectedClassValue === code ||
                          formData.itemClass === cls.value ||
                          formData.itemClass === desc ||
                          formData.itemClass === `${code} | ${desc}`;

                        return (
                          <div
                            key={cls.classID ? `${cls.classID}-${idx}` : idx}
                            data-value={cls.value || code}
                            data-label={cls.label || desc}
                            data-raw={JSON.stringify(cls)}
                            onClick={() => handleSelectClass(cls)}
                            className={`flex items-center justify-between px-3.5 py-2.5 text-xs cursor-pointer transition ${isSelected
                              ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 font-semibold"
                              : "hover:bg-gray-50 text-gray-800 dark:hover:bg-gray-700/50 dark:text-gray-200"
                              }`}
                          >
                            <div className="flex flex-col min-w-0 pr-3">
                              <div className="flex items-center gap-2">
                                {code && code !== desc && (
                                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0">
                                    {code}
                                  </span>
                                )}
                                <span className="truncate">{desc}</span>
                              </div>
                            </div>
                            {isSelected && (
                              <FiCheck className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-4 text-center text-xs text-gray-500 dark:text-gray-400">
                      ไม่พบ CLASS ของสินค้าที่ค้นหา
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* จำนวนที่สั่งซื้อ, หน่วยนับ, ราคาต่อหน่วย */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                    value={formData.quantity > 0 ? formData.quantity : ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({
                        ...formData,
                        quantity: val === "" ? 0 : Number(val),
                      });
                    }}
                    placeholder="ระบุจำนวน"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 pr-9"
                  />
                  <FiInfo className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  หน่วยนับ <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  disabled={true}
                  value={formData.unit}
                  onChange={(e) =>
                    setFormData({ ...formData, unit: e.target.value })
                  }
                  placeholder="เช่น งาน, ชิ้น, ชุด, ลิตร"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                />
              </div>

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
                    value={formData.pricePerUnit > 0 ? formData.pricePerUnit : ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({
                        ...formData,
                        pricePerUnit: val === "" ? 0 : Number(val),
                      });
                    }}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-gray-300 bg-white pl-8 pr-3.5 py-2 text-sm text-gray-900 font-mono placeholder-gray-400 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                  />
                </div>
              </div>
            </div>

            {/* ปุ่มยืนยันข้อมูลสินค้า */}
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
