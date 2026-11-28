"use client";

import * as React from "react";
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Select, Tag } from "antd";
import {
  FiShoppingCart,
  FiX,
  FiInfo,
  FiTool,
  FiTruck,
  FiHome,
  FiSave,
  FiChevronDown,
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
import {
  fetchEquipmentByServiceReq,
  EquipmentOptionItem,
} from "@/services/equipmentService";
import {
  isValidDecimalInput,
  normalizeDecimalOnBlur,
} from "@/utils/numberUtils";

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
  equipmentId?: string;
  equipmentObj?: EquipmentOptionItem | null;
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
  unitCode?: string;
  unitDesc?: string;
  pricePerUnit: number;
  excludeVat: boolean;
  partEstimate?: any;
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
  defaultSupplier?: {
    supplier: string;
    supplierId?: string;
    supplierObj?: SupplierOptionItem | null;
  } | null;
  disableSupplier?: boolean;
}

const SELECT_POPUP_STYLE: React.CSSProperties = { zIndex: 100005 };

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
  repairData,
  company,
  agency,
  department,
  defaultSupplier = null,
  disableSupplier = false,
}: CreateProductItemModalProps) {
  const { user } = useAuthApproval();

  // Animation state
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  // Searchable Product states (searchPart, selectedPartValue, selectedPartObj)
  const [searchPart, setSearchPart] = useState<string>("");
  const [selectedPartValue, setSelectedPartValue] = useState<string>("");
  const [selectedPartObj, setSelectedPartObj] = useState<PartProductItem | null>(null);
  const [partOptions, setPartOptions] = useState<PartProductItem[]>([]);
  const [isLoadingParts, setIsLoadingParts] = useState<boolean>(false);
  const defaultPartOptionsRef = useRef<PartProductItem[]>([]);
  const partSearchTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Searchable Supplier states (searchSupplier, selectedSupplierValue, selectedSupplierObj)
  const [searchSupplier, setSearchSupplier] = useState<string>("");
  const [selectedSupplierValue, setSelectedSupplierValue] = useState<string>("");
  const [selectedSupplierObj, setSelectedSupplierObj] = useState<SupplierOptionItem | null>(null);
  const [supplierOptions, setSupplierOptions] = useState<SupplierOptionItem[]>([]);
  const [isLoadingSuppliers, setIsLoadingSuppliers] = useState<boolean>(false);
  const defaultSupplierOptionsRef = useRef<SupplierOptionItem[]>([]);
  const supplierSearchTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Searchable Warehouse states (searchWarehouse, selectedWarehouseValue, selectedWarehouseObj)
  const [searchWarehouse, setSearchWarehouse] = useState<string>("");
  const [selectedWarehouseValue, setSelectedWarehouseValue] = useState<string>("");
  const [selectedWarehouseObj, setSelectedWarehouseObj] = useState<WarehouseOptionItem | null>(null);
  const [warehouseOptions, setWarehouseOptions] = useState<WarehouseOptionItem[]>([]);
  const [isLoadingWarehouses, setIsLoadingWarehouses] = useState<boolean>(false);
  const defaultWarehouseOptionsRef = useRef<WarehouseOptionItem[]>([]);
  const warehouseSearchTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sub Warehouse states
  const [subWarehouseOptions, setSubWarehouseOptions] = useState<SubWarehouseOptionItem[]>([]);
  const [isLoadingSubWarehouses, setIsLoadingSubWarehouses] = useState<boolean>(false);

  // Searchable Part Class states (searchClass, selectedClassValue, selectedClassObj)
  const [searchClass, setSearchClass] = useState<string>("");
  const [selectedClassValue, setSelectedClassValue] = useState<string>("");
  const [selectedClassObj, setSelectedClassObj] = useState<PartClassOptionItem | null>(null);
  const [classOptions, setClassOptions] = useState<PartClassOptionItem[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState<boolean>(false);
  const defaultClassOptionsRef = useRef<PartClassOptionItem[]>([]);
  const lastClassPartNumRef = useRef<string>("");
  const classSearchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const wasOpenRef = useRef<boolean>(false);

  // Equipment states
  const [equipmentOptions, setEquipmentOptions] = useState<EquipmentOptionItem[]>([]);
  const [isLoadingEquipment, setIsLoadingEquipment] = useState<boolean>(false);
  const [selectedEquipmentValue, setSelectedEquipmentValue] = useState<string>("");
  const [selectedEquipmentObj, setSelectedEquipmentObj] = useState<EquipmentOptionItem | null>(null);

  // Part Estimate state (สำหรับเก็บผลลัพธ์จาก API partEstimate และดึง lastPrice)
  const [partEstimate, setPartEstimate] = useState<any | null>(null);
  const originalPriceRef = useRef<number>(0);
  const [quantityInput, setQuantityInput] = useState<string>("");
  const [priceInput, setPriceInput] = useState<string>("");

  const [formData, setFormData] = useState<CreateProductItemFormData>({
    purchaseReason: "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)",
    isStock: false,
    isProjectBoq: false,
    productName: "",
    repairTicketNo: "",
    equipment: "",
    equipmentId: "",
    equipmentObj: null,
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

  const loadEquipment = useCallback(
    async (serviceReqId: string, currentSelectedEquip = "") => {
      setIsLoadingEquipment(true);
      try {
        const results = await fetchEquipmentByServiceReq(serviceReqId);
        setEquipmentOptions(results);

        // หากมีเพียง 1 รายการ และยังไม่ได้เลือก ให้ Auto-select ให้อัตโนมัติ
        if (results.length === 1 && !currentSelectedEquip) {
          const single = results[0];
          setSelectedEquipmentValue(single.EquipID);
          setSelectedEquipmentObj(single);
          setFormData((prev) => ({
            ...prev,
            equipmentId: single.EquipID,
            equipmentObj: single,
          }));
        } else if (currentSelectedEquip) {
          const matched = results.find(
            (r) =>
              r.EquipID === currentSelectedEquip ||
              currentSelectedEquip.startsWith(r.EquipID) ||
              r.EquipDescription === currentSelectedEquip
          );
          if (matched) {
            setSelectedEquipmentObj(matched);
          }
        }
      } catch (err) {
        console.error("loadEquipment error:", err);
        setEquipmentOptions([]);
      } finally {
        setIsLoadingEquipment(false);
      }
    },
    []
  );

  // ---------------------------------------------------------------------------
  // Debounced Search Handlers (400ms + ใช้ Cache ทันทีเมื่อคำค้นว่าง)
  // ---------------------------------------------------------------------------
  const handleSearchPartChange = (val: string) => {
    setSearchPart(val);
    if (partSearchTimerRef.current) clearTimeout(partSearchTimerRef.current);

    const trimmed = val.trim();
    if (!trimmed) {
      if (defaultPartOptionsRef.current.length > 0) {
        setPartOptions(defaultPartOptionsRef.current);
      }
      setIsLoadingParts(false);
      return;
    }

    setIsLoadingParts(true);
    partSearchTimerRef.current = setTimeout(() => {
      loadParts(trimmed);
    }, 400);
  };

  const handleSearchSupplierChange = (val: string) => {
    setSearchSupplier(val);
    if (supplierSearchTimerRef.current) clearTimeout(supplierSearchTimerRef.current);

    const trimmed = val.trim();
    if (!trimmed) {
      if (defaultSupplierOptionsRef.current.length > 0) {
        setSupplierOptions(defaultSupplierOptionsRef.current);
      }
      setIsLoadingSuppliers(false);
      return;
    }

    setIsLoadingSuppliers(true);
    supplierSearchTimerRef.current = setTimeout(() => {
      loadSuppliers(trimmed);
    }, 400);
  };

  const handleSearchWarehouseChange = (val: string) => {
    setSearchWarehouse(val);
    if (warehouseSearchTimerRef.current) clearTimeout(warehouseSearchTimerRef.current);

    const trimmed = val.trim();
    if (!trimmed) {
      if (defaultWarehouseOptionsRef.current.length > 0) {
        setWarehouseOptions(defaultWarehouseOptionsRef.current);
      }
      setIsLoadingWarehouses(false);
      return;
    }

    setIsLoadingWarehouses(true);
    warehouseSearchTimerRef.current = setTimeout(() => {
      loadWarehouses(trimmed);
    }, 400);
  };

  const handleSearchClassChange = (val: string) => {
    setSearchClass(val);
    if (classSearchTimerRef.current) clearTimeout(classSearchTimerRef.current);

    const trimmed = val.trim();
    const targetPart = selectedPartValue || "ALL";
    if (!trimmed) {
      if (
        defaultClassOptionsRef.current.length > 0 &&
        lastClassPartNumRef.current === targetPart
      ) {
        setClassOptions(defaultClassOptionsRef.current);
      }
      setIsLoadingClasses(false);
      return;
    }

    setIsLoadingClasses(true);
    classSearchTimerRef.current = setTimeout(() => {
      loadPartClasses(targetPart, trimmed);
    }, 400);
  };

  // ---------------------------------------------------------------------------
  // Displayed Options & Ant Design Select Options (พร้อม data-raw)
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

  const antdPartOptions = useMemo(
    () =>
      displayedPartOptions.map((part) => ({
        value: part.partNum,
        label: `${part.partNum} | ${part.partDescription}`,
        raw: part,
        "data-raw": JSON.stringify(part),
      })),
    [displayedPartOptions]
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

  const antdSupplierOptions = useMemo(
    () =>
      displayedSupplierOptions.map((item) => {
        const vendorId = item.vendorID || item.value || "";
        const name = item.name || item.label || vendorId;
        const formatted =
          vendorId && name && vendorId !== name
            ? `${vendorId} | ${name}`
            : name || vendorId;
        return {
          value: vendorId || name,
          label: formatted,
          raw: item,
          "data-raw": JSON.stringify(item),
        };
      }),
    [displayedSupplierOptions]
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

  const antdWarehouseOptions = useMemo(
    () =>
      displayedWarehouseOptions.map((item) => {
        const code = item.wareHouseCode || item.value || "";
        const name = item.wareHouseName || item.label || code;
        const formatted =
          code && name && code !== name ? `${code} | ${name}` : name || code;
        return {
          value: code,
          label: formatted,
          raw: item,
          "data-raw": JSON.stringify(item),
        };
      }),
    [displayedWarehouseOptions]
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

  const antdSubWarehouseOptions = useMemo(
    () =>
      displayedSubWarehouseOptions.map((sub) => {
        const code =
          sub.subWareHouseCode || sub.binNum || sub.code || sub.value || "";
        const name =
          sub.subWareHouseName || sub.binName || sub.name || sub.label || code;
        const formatted =
          code && name && code !== name ? `${code} | ${name}` : sub.label || name || code;
        return {
          value: sub.value || code,
          label: formatted,
          raw: sub,
          "data-raw": JSON.stringify(sub),
        };
      }),
    [displayedSubWarehouseOptions]
  );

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

  const antdClassOptions = useMemo(
    () =>
      displayedClassOptions.map((cls) => {
        const code = cls.classID || cls.code || cls.value || "";
        const desc = cls.description || cls.name || cls.label || code;
        const formatted =
          code && desc && code !== desc ? `${code} | ${desc}` : desc || code;
        return {
          value: cls.value || code,
          label: formatted,
          raw: cls,
          "data-raw": JSON.stringify(cls),
        };
      }),
    [displayedClassOptions]
  );

  const antdEquipmentOptions = useMemo(
    () =>
      equipmentOptions.map((item) => {
        const formatted = `${item.xVehicleID_c} | ${item.EquipDescription}`;
        return {
          value: item.EquipID,
          key: item.EquipID,
          label: formatted,
          raw: item,
          "data-raw": JSON.stringify(item),
        };
      }),
    [equipmentOptions]
  );

  const handleSelectEquipment = (item: EquipmentOptionItem) => {
    setSelectedEquipmentValue(item.EquipID);
    setSelectedEquipmentObj(item);
    setFormData((prev) => ({
      ...prev,
      equipmentId: item.EquipID,
      equipmentObj: item,
    }));
  };

  const handleClearEquipment = () => {
    setSelectedEquipmentValue("");
    setSelectedEquipmentObj(null);
    setFormData((prev) => ({
      ...prev,
      equipment: "",
      equipmentId: "",
      equipmentObj: null,
    }));
  };

  // ---------------------------------------------------------------------------
  // Selection & Clear Handlers
  // ---------------------------------------------------------------------------
  const handleSelectPart = async (part: PartProductItem) => {
    if (partSearchTimerRef.current) clearTimeout(partSearchTimerRef.current);
    setIsLoadingParts(false);
    if (defaultPartOptionsRef.current.length > 0) {
      setPartOptions(defaultPartOptionsRef.current);
    }

    const formattedName = `${part.partNum} | ${part.partDescription}`;
    const unitCode = part.ium || "";
    const unitDesc = part.uomDesc || part.ium || formData.unit || "";
    const displayUnit =
      unitCode && unitDesc && unitCode !== unitDesc
        ? `${unitCode} | ${unitDesc}`
        : unitDesc || unitCode;

    setSelectedPartValue(part.partNum);
    setSelectedPartObj(part);
    setSearchPart("");

    // เคลียร์ค่า CLASS ของสินค้าเมื่อเลือกสินค้าใหม่
    setSelectedClassValue("");
    setSelectedClassObj(null);
    setSearchClass("");

    setFormData((prev) => ({
      ...prev,
      productName: formattedName,
      unit: displayUnit,
      unitCode: unitCode,
      unitDesc: unitDesc,
      itemClass: "",
      itemClassCode: "",
      itemClassObj: null,
    }));

    // โหลด CLASS ของสินค้าตาม partNum ที่เลือก (เฉพาะเมื่อเปลี่ยน partNum)
    if (part.partNum && lastClassPartNumRef.current !== part.partNum) {
      loadPartClasses(part.partNum, "");
    } else if (part.partNum && defaultClassOptionsRef.current.length > 0) {
      setClassOptions(defaultClassOptionsRef.current);
    } else {
      loadPartClasses(part.partNum || "ALL", "");
    }

    // ดึงข้อมูลราคาซื้อล่าสุด, Supplier และคลังสินค้าจาก partEstimate
    try {
      const estimate = await fetchPartEstimate(
        part.partNum,
        user,
        department,
        agency
      );
      setPartEstimate(estimate || null);
      if (estimate) {
        const estSupplier = estimate.supplierName || estimate.supplierId || "";
        const estSupplierId = estimate.supplierId || "";
        if (!disableSupplier && estSupplier) {
          setSearchSupplier("");
          setSelectedSupplierValue(estSupplierId || estSupplier);
          setSelectedSupplierObj({
            value: estSupplierId || estSupplier,
            label: estSupplierId
              ? `${estSupplierId} | ${estSupplier}`
              : estSupplier,
            name: estSupplier,
            vendorID: estSupplierId || estSupplier,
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
          setSearchWarehouse("");
          setSelectedWarehouseValue(estWh);
          setSelectedWarehouseObj(whObj);
          loadSubWarehouses(estWh);
        }

        const estLastP =
          estimate.lastPrice !== undefined &&
            estimate.lastPrice !== null &&
            Number(estimate.lastPrice) > 0
            ? Number(estimate.lastPrice)
            : 0;
        if (estLastP > 0) {
          originalPriceRef.current = estLastP;
          const estCalculatedPrice = formData.excludeVat
            ? Number((estLastP / 1.07).toFixed(2))
            : Number(estLastP.toFixed(2));
          setPriceInput(estCalculatedPrice > 0 ? String(estCalculatedPrice) : "");
        }

        setFormData((prev) => {
          const lastP = estLastP > 0 ? estLastP : prev.pricePerUnit;

          if (lastP > 0) {
            originalPriceRef.current = lastP;
          }

          const calculatedPrice =
            prev.excludeVat && lastP > 0
              ? Number((lastP / 1.07).toFixed(2))
              : Number(lastP.toFixed(2));

          return {
            ...prev,
            pricePerUnit: calculatedPrice,
            supplier: !disableSupplier && estSupplier ? estSupplier : prev.supplier,
            supplierId: !disableSupplier && estSupplierId ? estSupplierId : prev.supplierId,
            mainWarehouse: estWh || prev.mainWarehouse,
            mainWarehouseObj: whObj || prev.mainWarehouseObj,
            subWarehouse: estimate.binNum || prev.subWarehouse,
            partEstimate: estimate,
          };
        });
      } else {
        setFormData((prev) => ({ ...prev, partEstimate: null }));
      }
    } catch (err) {
      console.warn("fetchPartEstimate fallback:", err);
      setPartEstimate(null);
    }
  };

  const handleClearPart = () => {
    if (partSearchTimerRef.current) clearTimeout(partSearchTimerRef.current);
    setIsLoadingParts(false);
    setSearchPart("");
    setSelectedPartValue("");
    setSelectedPartObj(null);
    setPartEstimate(null);
    originalPriceRef.current = 0;

    // เคลียร์ค่า CLASS ของสินค้าเมื่อเคลียร์สินค้า
    setSelectedClassValue("");
    setSelectedClassObj(null);
    setSearchClass("");

    setFormData((prev) => ({
      ...prev,
      productName: "",
      partEstimate: null,
      itemClass: "",
      itemClassCode: "",
      itemClassObj: null,
    }));
    if (defaultPartOptionsRef.current.length > 0) {
      setPartOptions(defaultPartOptionsRef.current);
    } else {
      loadParts("");
    }
    if (lastClassPartNumRef.current !== "ALL") {
      loadPartClasses("ALL", "");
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
    const vendorId = supplierItem.vendorID || supplierItem.value || chosenName;

    setSelectedSupplierValue(vendorId);
    setSelectedSupplierObj(supplierItem);
    setSearchSupplier("");
    setFormData((prev) => ({
      ...prev,
      supplier: chosenName,
      supplierId: vendorId,
      supplierObj: supplierItem,
    }));
  };

  const handleClearSupplier = () => {
    if (supplierSearchTimerRef.current) clearTimeout(supplierSearchTimerRef.current);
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
  };

  const handleSelectWarehouse = (whItem: WarehouseOptionItem) => {
    if (warehouseSearchTimerRef.current) clearTimeout(warehouseSearchTimerRef.current);
    setIsLoadingWarehouses(false);
    if (defaultWarehouseOptionsRef.current.length > 0) {
      setWarehouseOptions(defaultWarehouseOptionsRef.current);
    }

    const code = whItem.wareHouseCode || whItem.value || "";

    setSelectedWarehouseValue(code);
    setSelectedWarehouseObj(whItem);
    setSearchWarehouse("");
    setFormData((prev) => ({
      ...prev,
      mainWarehouse: code,
      mainWarehouseObj: whItem,
      subWarehouse: prev.mainWarehouse === code ? prev.subWarehouse : "",
      subWarehouseObj: prev.mainWarehouse === code ? prev.subWarehouseObj : null,
    }));

    if (code) {
      loadSubWarehouses(code);
    }
  };

  const handleClearWarehouse = () => {
    if (warehouseSearchTimerRef.current) clearTimeout(warehouseSearchTimerRef.current);
    setIsLoadingWarehouses(false);
    setSearchWarehouse("");
    setSelectedWarehouseValue("");
    setSelectedWarehouseObj(null);
    setSubWarehouseOptions([]);
    setFormData((prev) => ({
      ...prev,
      mainWarehouse: "",
      mainWarehouseObj: null,
      subWarehouse: "",
      subWarehouseObj: null,
    }));
    if (defaultWarehouseOptionsRef.current.length > 0) {
      setWarehouseOptions(defaultWarehouseOptionsRef.current);
    } else {
      loadWarehouses("");
    }
  };

  const handleSelectClass = (clsItem: PartClassOptionItem) => {
    if (classSearchTimerRef.current) clearTimeout(classSearchTimerRef.current);
    setIsLoadingClasses(false);
    if (defaultClassOptionsRef.current.length > 0) {
      setClassOptions(defaultClassOptionsRef.current);
    }

    const code = clsItem.classID || clsItem.code || clsItem.value || "";
    const val = clsItem.value || code;

    setSelectedClassValue(val);
    setSelectedClassObj(clsItem);
    setSearchClass("");
    setFormData((prev) => ({
      ...prev,
      itemClass: val,
      itemClassCode: code,
      itemClassObj: clsItem,
    }));
  };

  const handleClearClass = () => {
    if (classSearchTimerRef.current) clearTimeout(classSearchTimerRef.current);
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
  };

  // ---------------------------------------------------------------------------
  // Lifecycle & Event Listeners
  // ---------------------------------------------------------------------------
  useEffect(() => {
    return () => {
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
    const initialPartNum =
      initialData?.partNum ||
      (initialData?.productName?.includes(" | ")
        ? initialData.productName.split(" | ")[0].trim()
        : initialData?.productName || "");
    const initialPartDesc =
      initialData?.productName?.includes(" | ")
        ? initialData.productName.split(" | ").slice(1).join(" | ").trim()
        : initialData?.productName || "";

    setSearchPart("");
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

    const effectiveSupplierSource =
      disableSupplier && defaultSupplier ? defaultSupplier : initialData;
    const initialSupplier = effectiveSupplierSource?.supplier || "";
    const initialSupplierId =
      effectiveSupplierSource?.supplierId ||
      effectiveSupplierSource?.supplierObj?.vendorID ||
      initialSupplier;
    const resolvedSupplierObj: SupplierOptionItem | null =
      effectiveSupplierSource?.supplierObj ||
      (initialSupplier
        ? {
          value: initialSupplierId,
          label:
            initialSupplierId && initialSupplierId !== initialSupplier
              ? `${initialSupplierId} | ${initialSupplier}`
              : initialSupplier,
          name: initialSupplier,
          vendorID: initialSupplierId,
        }
        : null);
    setSearchSupplier("");
    setSelectedSupplierValue(initialSupplierId);
    setSelectedSupplierObj(resolvedSupplierObj);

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
    setSearchWarehouse("");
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
    setSearchClass("");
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

    const targetServiceReqId = repairData?.serviceReq_id;
    const initialEquip = initialData?.equipment || "";
    setSelectedEquipmentValue(initialEquip);
    setSelectedEquipmentObj(initialData?.equipmentObj || null);
    loadEquipment(targetServiceReqId, initialEquip);

    if (initialPartNum) {
      fetchPartEstimate(initialPartNum, user, department, agency)
        .then((est) => {
          setPartEstimate(est || null);
        })
        .catch(() => setPartEstimate(null));
    } else {
      setPartEstimate(initialData?.partEstimate || null);
    }

    const initialPrice = initialData?.pricePerUnit
      ? Number(initialData.pricePerUnit)
      : 0;
    const isInitialExcludeVat = initialData?.excludeVat ?? false;
    if (initialPrice > 0) {
      originalPriceRef.current = isInitialExcludeVat
        ? Number((initialPrice * 1.07).toFixed(2))
        : initialPrice;
    } else {
      originalPriceRef.current = 0;
    }

    const initialUnit = initialData?.unit || "";
    const initialUnitCode =
      initialData?.unitCode ||
      initialData?.partObj?.ium ||
      (initialUnit.includes(" | ") ? initialUnit.split(" | ")[0].trim() : "");
    const initialUnitDesc =
      initialData?.unitDesc ||
      initialData?.partObj?.uomDesc ||
      (initialUnit.includes(" | ")
        ? initialUnit.split(" | ").slice(1).join(" | ").trim()
        : initialUnit);
    const initialDisplayUnit =
      initialUnitCode && initialUnitDesc && initialUnitCode !== initialUnitDesc
        ? `${initialUnitCode} | ${initialUnitDesc}`
        : initialUnit || initialUnitCode || "";

    const initialQuantity = initialData?.quantity
      ? Number(initialData.quantity)
      : 0;
    setQuantityInput(initialQuantity > 0 ? String(initialQuantity) : "");
    setPriceInput(initialPrice > 0 ? String(Number(initialPrice.toFixed(2))) : "");

    setFormData({
      purchaseReason:
        initialData?.purchaseReason || "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)",
      isStock: initialData?.isStock ?? false,
      isProjectBoq: initialData?.isProjectBoq ?? false,
      productName: initialName,
      repairTicketNo: initialData?.repairTicketNo || "",
      equipment: initialEquip,
      equipmentId:
        initialData?.equipmentId || initialData?.equipmentObj?.EquipID || "",
      equipmentObj: initialData?.equipmentObj || null,
      mainWarehouse: initialWh,
      mainWarehouseObj: initialWhObj,
      subWarehouse: initialData?.subWarehouse || "",
      subWarehouseObj: initialData?.subWarehouseObj || null,
      partRev: initialData?.partRev || "",
      additionalDesc: initialData?.additionalDesc || "",
      supplier: initialSupplier,
      supplierId: initialSupplierId,
      supplierObj: resolvedSupplierObj,
      remark: initialData?.remark || "",
      itemClass: initialClass,
      itemClassCode: initialClassCode,
      itemClassObj: initialClassObj,
      quantity: initialData?.quantity ? Number(initialData.quantity) : 0,
      unit: initialDisplayUnit,
      unitCode: initialUnitCode,
      unitDesc: initialUnitDesc,
      pricePerUnit: initialPrice,
      excludeVat: isInitialExcludeVat,
      partEstimate: initialData?.partEstimate || null,
      company: initialData?.company ?? company ?? null,
      agency: initialData?.agency ?? agency ?? "",
      department: initialData?.department ?? department ?? "",
    });
  }, [
    isOpen,
    initialData,
    defaultSupplier,
    disableSupplier,
    company,
    agency,
    department,
    targetCompanyCode,
    loadWarehouses,
    loadSubWarehouses,
    loadSuppliers,
    loadParts,
    loadPartClasses,
    loadEquipment,
    repairData,
  ]);

  if (!isVisible) return null;

  const handleVatToggle = (checked: boolean) => {
    let newPrice = formData.pricePerUnit;
    if (checked) {
      if (formData.pricePerUnit > 0) {
        originalPriceRef.current = formData.pricePerUnit;
        newPrice = Number((formData.pricePerUnit / 1.07).toFixed(2));
      }
    } else {
      if (originalPriceRef.current > 0) {
        newPrice = Number(originalPriceRef.current.toFixed(2));
      } else if (formData.pricePerUnit > 0) {
        newPrice = Number((formData.pricePerUnit * 1.07).toFixed(2));
      }
    }
    setPriceInput(newPrice > 0 ? String(newPrice) : "");
    setFormData((prev) => ({
      ...prev,
      excludeVat: checked,
      pricePerUnit: newPrice,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.productName.trim() && !selectedPartValue) {
      showValidationWarning("กรุณาเลือกหรือระบุสินค้าที่ต้องการจัดซื้อ");
      return;
    }
    if (!formData.equipment.trim() && !selectedEquipmentValue) {
      showValidationWarning("กรุณาเลือกอุปกรณ์");
      return;
    }
    if (!formData.supplier.trim() && !selectedSupplierValue) {
      showValidationWarning("กรุณากรอกหรือเลือกข้อมูล Supplier");
      return;
    }
    if (!formData.unit.trim()) {
      showValidationWarning("กรุณากรอกหน่วยนับของสินค้า");
      return;
    }
    if (!formData.quantity || formData.quantity <= 0) {
      showValidationWarning("กรุณาระบุจำนวนที่สั่งซื้อมากกว่า 0");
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
        equipment: selectedEquipmentValue || formData.equipment,
        equipmentId:
          selectedEquipmentObj?.EquipID || formData.equipmentId || "",
        equipmentObj: selectedEquipmentObj || formData.equipmentObj,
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
        partEstimate: partEstimate || formData.partEstimate || null,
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
          <div className="space-y-2 flex">
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200">
              <span>เหตุผลการจัดซื้อ</span>
              <span className="inline-flex mr-20 items-center gap-2 ml-2 rounded-lg bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800 shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-sky-500"></span>
                <span>ซื้อมาเพื่อซ่อม (ไม่สต๊อก)</span>
              </span>

              <FiTool className="h-3.5 w-3.5 text-gray-600 dark:text-gray-400" />
              <span>รายการแจ้งซ่อม</span>
              <span className="inline-flex items-center gap-2 ml-2 rounded-lg bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                <span>{formData.repairTicketNo || "JR6911060004"}</span>
              </span>
            </div>
          </div>

          {/* Section 2: เลือกสินค้าที่ต้องการจัดซื้อ & เลือกอุปกรณ์ */}
          <div className="rounded-xl border border-orange-200/90 bg-orange-50/15 p-4 sm:p-5 dark:border-orange-900/40 dark:bg-gray-800/50 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  เลือกสินค้าที่ต้องการจัดซื้อ <span className="text-red-500">*</span>
                </label>
                <Select
                  showSearch
                  allowClear
                  size="large"
                  className="w-full"
                  placeholder="ค้นหาด้วยชื่อสินค้า หรือ รหัสสินค้า..."
                  value={selectedPartValue || undefined}
                  filterOption={false}
                  loading={isLoadingParts}
                  onSearch={handleSearchPartChange}
                  onChange={(val, option) => {
                    if (!val) {
                      handleClearPart();
                      return;
                    }
                    const opt = Array.isArray(option) ? option[0] : option;
                    const rawPart = (opt as any)?.raw as PartProductItem | undefined;
                    if (rawPart) {
                      handleSelectPart(rawPart);
                    }
                  }}
                  onClear={handleClearPart}
                  options={antdPartOptions}
                  optionRender={(option) => {
                    const part = (option.data as any)?.raw as PartProductItem | undefined;
                    if (!part) return option.label;
                    return (
                      <div
                        className="flex items-center justify-between py-0.5 text-xs"
                        data-raw={(option.data as any)?.["data-raw"]}
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-3">
                          <span className="font-mono font-bold text-blue-600 shrink-0">
                            {part.partNum}
                          </span>
                          <span className="truncate text-gray-800">
                            {part.partDescription}
                          </span>
                        </div>
                        {part.uomDesc || part.ium ? (
                          <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 shrink-0">
                            {part.uomDesc || part.ium}
                          </span>
                        ) : null}
                      </div>
                    );
                  }}
                  notFoundContent={
                    isLoadingParts
                      ? "กำลังโหลดรายการสินค้า..."
                      : "ไม่พบรายการสินค้าที่ค้นหา"
                  }
                  styles={{ popup: { root: SELECT_POPUP_STYLE } }}
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  <FiTruck className="h-3.5 w-3.5 text-gray-600 dark:text-gray-400" />
                  <span>เลือกอุปกรณ์</span>
                  <span className="text-red-500">*</span>
                </label>
                <Select
                  showSearch
                  allowClear
                  size="large"
                  className="w-full"
                  placeholder="ค้นหาหรือเลือกอุปกรณ์..."
                  value={selectedEquipmentValue}
                  optionFilterProp="label"
                  loading={isLoadingEquipment}
                  onChange={(val, option) => {
                    if (!val) {
                      handleClearEquipment();
                      return;
                    }
                    const opt = Array.isArray(option) ? option[0] : option;
                    const rawEquip = (opt as any)?.raw as
                      | EquipmentOptionItem
                      | undefined;
                    if (rawEquip) {
                      handleSelectEquipment(rawEquip);
                    } else {
                      setSelectedEquipmentValue(val);
                      setFormData((prev) => ({ ...prev, equipment: val }));
                    }
                  }}
                  onClear={handleClearEquipment}
                  options={antdEquipmentOptions}
                  optionRender={(option) => {
                    const item = (option.data as any)?.raw as
                      | EquipmentOptionItem
                      | undefined;
                    if (!item) return option.label;
                    return (
                      <div
                        className="flex items-center justify-between py-0.5 text-xs"
                        data-raw={(option.data as any)?.["data-raw"]}
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-3">
                          {item.xVehicleID_c ? (
                            <span className="rounded bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 border border-sky-200 shrink-0">
                              {item.xVehicleID_c}
                            </span>
                          ) : null}
                          <span className="truncate text-gray-800">
                            {item.EquipDescription}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                  notFoundContent={
                    isLoadingEquipment
                      ? "กำลังโหลดรายการอุปกรณ์..."
                      : "ไม่พบข้อมูลอุปกรณ์"
                  }
                  styles={{ popup: { root: SELECT_POPUP_STYLE } }}
                />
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
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  <FiHome className="h-3.5 w-3.5 text-gray-600 dark:text-gray-400" />
                  <span>คลังสินค้าหลัก</span>
                  <span className="text-red-500">*</span>
                </label>
                <Select
                  showSearch
                  allowClear
                  size="large"
                  className="w-full"
                  placeholder="ค้นหาชื่อคลัง หรือ รหัสคลังสินค้าหลัก..."
                  value={selectedWarehouseValue || formData.mainWarehouse || undefined}
                  filterOption={false}
                  loading={isLoadingWarehouses}
                  onSearch={handleSearchWarehouseChange}
                  onChange={(val, option) => {
                    if (!val) {
                      handleClearWarehouse();
                      return;
                    }
                    const opt = Array.isArray(option) ? option[0] : option;
                    const rawWh = (opt as any)?.raw as WarehouseOptionItem | undefined;
                    if (rawWh) {
                      handleSelectWarehouse(rawWh);
                    }
                  }}
                  onClear={handleClearWarehouse}
                  options={antdWarehouseOptions}
                  optionRender={(option) => {
                    const wh = (option.data as any)?.raw as WarehouseOptionItem | undefined;
                    if (!wh) return option.label;
                    return (
                      <div
                        className="flex items-center gap-2 py-0.5 text-xs"
                        data-raw={(option.data as any)?.["data-raw"]}
                      >
                        <span className="font-mono font-bold text-blue-600 shrink-0">
                          {wh.wareHouseCode}
                        </span>
                        <span className="truncate text-gray-800">
                          {wh.wareHouseName}
                        </span>
                      </div>
                    );
                  }}
                  notFoundContent={
                    isLoadingWarehouses
                      ? "กำลังโหลดรายชื่อคลังสินค้า..."
                      : "ไม่พบรายการคลังสินค้าที่ค้นหา"
                  }
                  styles={{ popup: { root: SELECT_POPUP_STYLE } }}
                />
              </div>

              {/* คลังสินค้าย่อย * */}
              <div>
                <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  คลังสินค้าย่อย <span className="text-red-500">*</span>
                </label>
                <Select
                  showSearch
                  allowClear
                  size="large"
                  className="w-full"
                  disabled={!formData.mainWarehouse && !selectedWarehouseValue}
                  loading={isLoadingSubWarehouses}
                  placeholder={
                    !formData.mainWarehouse && !selectedWarehouseValue
                      ? "-- กรุณาเลือกคลังสินค้าหลักก่อน --"
                      : isLoadingSubWarehouses
                        ? "กำลังโหลดคลังสินค้าย่อย..."
                        : "-- กรุณาเลือกคลังสินค้าย่อย --"
                  }
                  value={formData.subWarehouse || undefined}
                  optionFilterProp="label"
                  onChange={(val, option) => {
                    if (!val) {
                      setFormData((prev) => ({
                        ...prev,
                        subWarehouse: "",
                        subWarehouseObj: null,
                      }));
                      return;
                    }
                    const opt = Array.isArray(option) ? option[0] : option;
                    const rawSub = (opt as any)?.raw as SubWarehouseOptionItem | undefined;
                    setFormData((prev) => ({
                      ...prev,
                      subWarehouse: val,
                      subWarehouseObj: rawSub || null,
                    }));
                  }}
                  options={antdSubWarehouseOptions}
                  optionRender={(option) => {
                    const sub = (option.data as any)?.raw as SubWarehouseOptionItem | undefined;
                    if (!sub) return option.label;
                    const code =
                      sub.subWareHouseCode || sub.binNum || sub.code || sub.value || "";
                    const name =
                      sub.subWareHouseName || sub.binName || sub.name || sub.label || code;
                    return (
                      <div
                        className="flex items-center gap-2 py-0.5 text-xs"
                        data-raw={(option.data as any)?.["data-raw"]}
                      >
                        {code && code !== name && (
                          <span className="font-mono font-bold text-blue-600 shrink-0">
                            {code}
                          </span>
                        )}
                        <span className="truncate text-gray-800">{name}</span>
                      </div>
                    );
                  }}
                  notFoundContent={
                    isLoadingSubWarehouses
                      ? "กำลังโหลดคลังสินค้าย่อย..."
                      : "ไม่พบรายการคลังสินค้าย่อย"
                  }
                  styles={{ popup: { root: SELECT_POPUP_STYLE } }}
                />
              </div>
            </div>
          </div>

          {/* Section 5: ระบุคำอธิบายเพิ่มเติม & ข้อมูล Supplier */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                ระบุคำอธิบายเพิ่มเติม
              </label>
              <input
                type="text"
                value={formData.additionalDesc}
                onChange={(e) =>
                  setFormData({ ...formData, additionalDesc: e.target.value })
                }
                placeholder="เช่น รายละเอียดสเปก หรือ ขนาดสินค้า..."
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                ข้อมูล Supplier <span className="text-red-500">*</span>
              </label>
              <Select
                showSearch
                allowClear={!disableSupplier}
                disabled={Boolean(disableSupplier)}
                size="large"
                className="w-full"
                placeholder="ค้นหาชื่อผู้ขาย หรือ รหัสผู้ขาย..."
                value={selectedSupplierValue || formData.supplier || undefined}
                filterOption={false}
                loading={isLoadingSuppliers}
                onSearch={handleSearchSupplierChange}
                onChange={(val, option) => {
                  if (!val) {
                    handleClearSupplier();
                    return;
                  }
                  const opt = Array.isArray(option) ? option[0] : option;
                  const rawSupplier = (opt as any)?.raw as
                    | SupplierOptionItem
                    | undefined;
                  if (rawSupplier) {
                    handleSelectSupplier(rawSupplier);
                  }
                }}
                onClear={handleClearSupplier}
                options={antdSupplierOptions}
                optionRender={(option) => {
                  const item = (option.data as any)?.raw as
                    | SupplierOptionItem
                    | undefined;
                  if (!item) return option.label;
                  return (
                    <div
                      className="flex items-center gap-2 py-0.5 text-xs"
                      data-raw={(option.data as any)?.["data-raw"]}
                    >
                      {item.vendorID && item.vendorID !== item.name && (
                        <span className="font-mono font-bold text-blue-600 shrink-0">
                          {item.vendorID}
                        </span>
                      )}
                      <span className="truncate text-gray-800">{item.name}</span>
                    </div>
                  );
                }}
                notFoundContent={
                  isLoadingSuppliers
                    ? "กำลังโหลดรายชื่อผู้ขาย..."
                    : "ไม่พบข้อมูลผู้ขายที่ค้นหา"
                }
                styles={{ popup: { root: SELECT_POPUP_STYLE } }}
              />
            </div>
          </div>

          {/* ราคาซื้อล่าสุด Highlight Banner (แสดงเฉพาะเมื่อมีข้อมูล Estimate และ lastPrice) */}
          {Boolean(
            partEstimate &&
            partEstimate.lastPrice !== undefined &&
            partEstimate.lastPrice !== null
          ) && (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-[#ecfdf5] px-4 py-3 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300 shadow-2xs">
                <span className="text-xs font-semibold">ราคาซื้อล่าสุด:</span>
                <span className="text-sm font-bold font-mono">
                  {Number(partEstimate.lastPrice).toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  บาท / {formData.unit || "-"}
                </span>
              </div>
            )}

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
            <div>
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                เลือก CLASS ของสินค้า <span className="text-red-500">*</span>
              </label>
              <Select
                showSearch
                allowClear
                size="large"
                className="w-full"
                placeholder="ค้นหา CLASS ของสินค้า..."
                value={selectedClassValue || formData.itemClass || undefined}
                filterOption={false}
                loading={isLoadingClasses}
                onSearch={handleSearchClassChange}
                onChange={(val, option) => {
                  if (!val) {
                    handleClearClass();
                    return;
                  }
                  const opt = Array.isArray(option) ? option[0] : option;
                  const rawCls = (opt as any)?.raw as PartClassOptionItem | undefined;
                  if (rawCls) {
                    handleSelectClass(rawCls);
                  }
                }}
                onClear={handleClearClass}
                options={antdClassOptions}
                optionRender={(option) => {
                  const cls = (option.data as any)?.raw as PartClassOptionItem | undefined;
                  if (!cls) return option.label;
                  const code = cls.classID || cls.code || cls.value || "";
                  const desc =
                    cls.description || cls.name || cls.label || code;
                  return (
                    <div
                      className="flex items-center gap-2 py-0.5 text-xs"
                      data-raw={(option.data as any)?.["data-raw"]}
                    >
                      {code && code !== desc && (
                        <span className="font-mono font-bold text-blue-600 shrink-0">
                          {code}
                        </span>
                      )}
                      <span className="truncate text-gray-800">{desc}</span>
                    </div>
                  );
                }}
                notFoundContent={
                  isLoadingClasses
                    ? "กำลังโหลดรายการ CLASS..."
                    : "ไม่พบ CLASS ของสินค้าที่ค้นหา"
                }
                styles={{ popup: { root: SELECT_POPUP_STYLE } }}
              />
            </div>

            {/* จำนวนที่สั่งซื้อ, หน่วยนับ, ราคาต่อหน่วย */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                  จำนวนที่สั่งซื้อ <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={quantityInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!isValidDecimalInput(val, 4)) return;
                      setQuantityInput(val);
                      const numVal = val === "" || val === "." ? 0 : Number(val);
                      setFormData({
                        ...formData,
                        quantity: numVal,
                      });
                    }}
                    onBlur={() => {
                      const normalized = normalizeDecimalOnBlur(quantityInput);
                      setQuantityInput(normalized);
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
                    type="text"
                    inputMode="decimal"
                    required
                    value={priceInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!isValidDecimalInput(val, 2)) return;
                      setPriceInput(val);
                      const numVal = val === "" || val === "." ? 0 : Number(val);
                      if (!formData.excludeVat) {
                        originalPriceRef.current = numVal;
                      } else if (numVal > 0) {
                        originalPriceRef.current = Number(
                          (numVal * 1.07).toFixed(2)
                        );
                      }
                      setFormData({
                        ...formData,
                        pricePerUnit: numVal,
                      });
                    }}
                    onBlur={() => {
                      const normalized = normalizeDecimalOnBlur(priceInput);
                      setPriceInput(normalized);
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
