"use client";

import * as React from "react";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import callApi, { API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/auth/AuthContext";
import {
  GetTokenApproval,
  type ApprovalAuthResponse,
} from "@/services/approvalAuth";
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
  FiChevronLeft,
  FiChevronRight,
  FiInbox,
  FiArrowLeft,
  FiCheckCircle,
  FiCheck,
  FiTool,
  FiCreditCard,
  FiDollarSign,
  FiFileText,
  FiUploadCloud,
  FiFile,
  FiEye,
  FiExternalLink,
  FiX,
  FiSave,
} from "react-icons/fi";
import {
  Table,
  ConfigProvider,
  Input,
  InputNumber,
  Checkbox,
  Radio,
  Upload,
  Divider,
  Select,
} from "antd";
import type { TableColumnsType } from "antd";
import { COMPANIES, CompanyItem } from "@/constants/companies";
import {
  fetchMasterDepartments,
} from "@/services/departmentService";
import {
  getAllDivisions,
  DivisionItem,
} from "@/services/divisionService";
import {
  fetchAgencyOptions,
  AgencyOption,
} from "@/services/agencyService";
import {
  createOwnDepartmentPermission,
  createPoRequest,
  fetchGmData,
  fetchPoPermission,
  getPoQuotationFileUrl,
  getPoRequestByTempNumber,
  updatePoRequest,
  type NormalizedPoPermission,
} from "@/services/poService";
import { PoRequestInterface, PoRequestListInterface } from "@/types/po";
import CreateProductItemModal, {
  CreateProductItemFormData,
} from "./CreateProductItemModal";

dayjs.extend(buddhistEra);
dayjs.locale("th");

export interface PurchaseOrderItem {
  id: string;
  name: string;
  productName?: string;
  supplier: string;
  purchaseType: string;
  itemClass: string;
  warehouse: string;
  quantity: number;
  unit: string;
  unitCode?: string;
  unitDesc?: string;
  pricePerUnit: number;
  total: number;
  purchaseReason?: string;
  isStock?: boolean;
  isProjectBoq?: boolean;
  repairTicketNo?: string;
  equipment?: string;
  equipmentId?: string;
  equipmentObj?: any;
  partRev?: string;
  additionalDesc?: string;
  remark?: string;
  excludeVat?: boolean;
  company?: CompanyItem | null;
  agency?: string;
  department?: string;
  partNum?: string;
  partObj?: any;
  supplierId?: string;
  supplierObj?: any;
  mainWarehouse?: string;
  mainWarehouseObj?: any;
  subWarehouse?: string;
  subWarehouseObj?: any;
  itemClassCode?: string;
  itemClassObj?: any;
  partEstimate?: any;
}

interface PurchaseOrderViewProps {
  initialId?: string;
}

function safeParseJson(val: unknown): any {
  if (!val) return null;
  if (typeof val === "object") return val;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return null;
    try {
      return JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  return null;
}

export default function PurchaseOrderView({ initialId }: PurchaseOrderViewProps) {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const id = initialId || (params?.id as string) || "";
  const assignNoFromQuery = searchParams?.get("no") || "";

  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [repairData, setRepairData] = useState<any>(null);
  const [existingPoNumber, setExistingPoNumber] = useState<string>("");
  const [existingPoId, setExistingPoId] = useState<string>("");
  const [existingReportTo, setExistingReportTo] = useState<string>("");
  const [existingReportToPositionName, setExistingReportToPositionName] =
    useState<string>("");
  const [initialDataLoaded, setInitialDataLoaded] = useState<boolean>(
    !(id || assignNoFromQuery)
  );
  const [approvalAuth, setApprovalAuth] = useState<ApprovalAuthResponse | null>(
    null
  );
  const [approvalAuthLoaded, setApprovalAuthLoaded] = useState<boolean>(false);
  const [poPermission, setPoPermission] =
    useState<NormalizedPoPermission | null>(null);
  const [loadingPoPermission, setLoadingPoPermission] =
    useState<boolean>(false);
  const [poPermissionLoaded, setPoPermissionLoaded] = useState<boolean>(false);
  const hasAppliedDefaultDeptRef = useRef<boolean>(false);
  const pendingAgencyRef = useRef<{ id: string; name?: string } | null>(null);

  // Form states
  const [selectedCompanyCode, setSelectedCompanyCode] = useState<string>("AKET");
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState<boolean>(false);
  const companyDropdownRef = useRef<HTMLDivElement>(null);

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
  // useEffect(() => {
  //   if (user?.company_code) {
  //     const match = COMPANIES.find(
  //       (c) =>
  //         c.code.toLowerCase() === user.company_code.toLowerCase() ||
  //         c.orgCode.toLowerCase() === user.company_code.toLowerCase()
  //     );
  //     if (match) setSelectedCompanyCode(match.code);
  //   } else if (user?.company_name) {
  //     const match = COMPANIES.find((c) =>
  //       user.company_name.includes(c.nameTh.replace("บจก.", "").trim())
  //     );
  //     if (match) setSelectedCompanyCode(match.code);
  //   }
  // }, [user]);

  const selectedCompany = useMemo(() => {
    return (
      COMPANIES.find((c) => c.code === selectedCompanyCode) || COMPANIES[0]
    );
  }, [selectedCompanyCode]);

  const [targetDate, setTargetDate] = useState<string>(
    dayjs().format("YYYY-MM-DD")
  );
  // Thai Calendar states
  const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);
  const [calendarViewDate, setCalendarViewDate] = useState<dayjs.Dayjs>(
    dayjs()
  );
  const calendarDropdownRef = useRef<HTMLDivElement>(null);

  // Click outside to close calendar dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        calendarDropdownRef.current &&
        !calendarDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCalendarOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const [agency, setAgency] = useState<string>("");
  const [agencyOptions, setAgencyOptions] = useState<AgencyOption[]>([]);
  const [loadingAgencies, setLoadingAgencies] = useState<boolean>(false);
  const [department, setDepartment] = useState<string>("");
  const [selectedDepartmentRaw, setSelectedDepartmentRaw] = useState<any>([]);
  const [departmentOptions, setDepartmentOptions] = useState<any[]>([]);
  const [loadingDepartments, setLoadingDepartments] = useState<boolean>(false);
  const [selectedDivisionRaw, setSelectedDivisionRaw] = useState<any>([]);
  const [selectedAgencyRaw, setSelectedAgencyRaw] = useState<any>([]);

  // Divisions state
  const [divisionAllData, setDivisionAllData] = useState<DivisionItem[]>([]);
  const [loadingDivisions, setLoadingDivisions] = useState<boolean>(false);

  // Fetch department list once on mount
  useEffect(() => {
    let isMounted = true;
    const loadDepartments = async () => {
      setLoadingDepartments(true);
      try {
        const data = await fetchMasterDepartments();
        if (isMounted && data.length > 0) {
          const options = data.map((item: any) => {
            const code = item.orgUnitCode || item.departmentCode || "";
            const name = item.orgUnitName || item.departmentName || "";
            return {
              value: code,
              label: code && name ? `${code} | ${name}` : code || name,
              raw: item,
            };
          });
          setDepartmentOptions(options);
        }
      } catch (err) {
        console.error("Failed to load master departments:", err);
      } finally {
        if (isMounted) setLoadingDepartments(false);
      }
    };
    loadDepartments();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch divisions list once on mount and store in divisionAllData
  useEffect(() => {
    let isMounted = true;
    const loadDivisions = async () => {
      setLoadingDivisions(true);
      try {
        const { divisions } = await getAllDivisions();
        if (isMounted && divisions.length > 0) {
          setDivisionAllData(divisions);
        }
      } catch (err) {
        console.error("Failed to load master divisions:", err);
      } finally {
        if (isMounted) setLoadingDivisions(false);
      }
    };
    loadDivisions();
    return () => {
      isMounted = false;
    };
  }, []);

  // Dynamic division display matching selected department's parentOrgUnit1 with divisionAllData
  const divisionDisplay = useMemo(() => {
    const selectedDept = departmentOptions.find((d) => d.value === department);
    if (!selectedDept && department === "OU-225") {
      const match = divisionAllData.find((div) => div.orgUnitCode === "OU-001");
      return match ? `${match.orgUnitCode} | ${match.orgUnitName}` : "OU-001 | ฝ่ายกิจการ";
    }

    const parentCode = selectedDept?.raw?.parentOrgUnit1;
    const parentId = selectedDept?.raw?.parentOrgUnit;

    const matchedDiv = divisionAllData.find(
      (div) =>
        (parentCode && div.orgUnitCode === parentCode) ||
        (parentId && div.orgUnitID === parentId)
    );
    console.log("matchedDiv ===> ", matchedDiv)
    setSelectedDivisionRaw(matchedDiv)
    if (matchedDiv && matchedDiv.orgUnitCode && matchedDiv.orgUnitName) {
      return `${matchedDiv.orgUnitCode} | ${matchedDiv.orgUnitName}`;
    }

    if (parentCode) return parentCode;
    return "OU-001 | ฝ่ายกิจการ";
  }, [department, departmentOptions, divisionAllData]);

  // Sync selectedDepartmentRaw when department & departmentOptions are available
  useEffect(() => {
    if (!department || departmentOptions.length === 0) return;
    const matched = departmentOptions.find((d) => d.value === department);
    if (matched?.raw) {
      setSelectedDepartmentRaw(matched.raw);
    }
  }, [department, departmentOptions]);

  // Fetch approval auth token & employee info (results.emp) on mount
  useEffect(() => {
    let isMounted = true;
    const loadApprovalAuth = async () => {
      try {
        const auth = await GetTokenApproval(user);
        if (isMounted) {
          setApprovalAuth(auth);
        }
      } catch (err) {
        console.warn("Failed to get approval token on mount:", err);
      } finally {
        if (isMounted) {
          setApprovalAuthLoaded(true);
        }
      }
    };
    loadApprovalAuth();
    return () => {
      isMounted = false;
    };
  }, [user?.username, user?.user_name]);

  // Fetch PO permissions after approvalAuthLoaded
  useEffect(() => {
    if (!approvalAuthLoaded) return;

    const emp = approvalAuth?.results?.emp;
    const personCode = emp?.personCode?.trim() || "";
    const fallbackPermission = createOwnDepartmentPermission(
      emp?.orgUnitCode,
      emp?.departName
    );

    if (!personCode) {
      setPoPermission(fallbackPermission);
      setPoPermissionLoaded(true);
      return;
    }

    let isMounted = true;
    const loadPoPermission = async () => {
      setLoadingPoPermission(true);
      try {
        const perm = await fetchPoPermission(personCode, "po");
        const hasExplicitRules = Boolean(
          perm &&
          perm.hasPermissionData &&
          (perm.canAccessAll || Object.keys(perm.departmentRules).length > 0)
        );
        if (isMounted) {
          setPoPermission(hasExplicitRules ? perm : fallbackPermission);
        }
      } catch (err) {
        console.warn("Failed to load PO permission:", err);
        if (isMounted) {
          setPoPermission(fallbackPermission);
        }
      } finally {
        if (isMounted) {
          setLoadingPoPermission(false);
          setPoPermissionLoaded(true);
        }
      }
    };
    loadPoPermission();
    return () => {
      isMounted = false;
    };
  }, [
    approvalAuthLoaded,
    approvalAuth?.results?.emp?.personCode,
    approvalAuth?.results?.emp?.orgUnitCode,
    approvalAuth?.results?.emp?.departName,
  ]);

  const filteredDepartmentOptions = useMemo(() => {
    if (
      !poPermission ||
      !poPermission.hasPermissionData ||
      poPermission.canAccessAll
    ) {
      return departmentOptions;
    }
    return departmentOptions.filter((opt) => {
      const code = String(opt?.value ?? "").trim().toUpperCase();
      return Boolean(code && poPermission.departmentRules[code]);
    });
  }, [departmentOptions, poPermission]);

  const filteredAgencyOptions = useMemo(() => {
    if (!department) return [];
    if (
      !poPermission ||
      !poPermission.hasPermissionData ||
      poPermission.canAccessAll
    ) {
      return agencyOptions;
    }
    const deptRule =
      poPermission.departmentRules[department.trim().toUpperCase()];
    if (!deptRule) return [];
    if (deptRule.allAgencies) return agencyOptions;
    return agencyOptions.filter((opt) => {
      const code = String(
        opt?.value ?? opt?.code ?? opt?.raw?.orgUnitCode ?? ""
      )
        .trim()
        .toUpperCase();
      return Boolean(code && deptRule.agencyCodes.has(code));
    });
  }, [agencyOptions, department, poPermission]);

  // Default department from GetTokenApproval results.emp.orgUnitCode
  useEffect(() => {
    if (hasAppliedDefaultDeptRef.current) return;
    if (
      !initialDataLoaded ||
      !approvalAuthLoaded ||
      !poPermissionLoaded ||
      departmentOptions.length === 0
    ) {
      return;
    }

    hasAppliedDefaultDeptRef.current = true;

    // Do not overwrite department already restored from an existing PO
    if (department) return;

    const empOrgUnitCode = approvalAuth?.results?.emp?.orgUnitCode?.trim();
    if (!empOrgUnitCode) return;

    const matched = filteredDepartmentOptions.find(
      (opt) =>
        String(opt?.value ?? "").trim().toLowerCase() ===
        empOrgUnitCode.toLowerCase()
    );

    if (matched?.value) {
      setDepartment(matched.value);
      if (matched.raw) {
        setSelectedDepartmentRaw(matched.raw);
      }
    }
  }, [
    initialDataLoaded,
    approvalAuthLoaded,
    poPermissionLoaded,
    approvalAuth,
    departmentOptions,
    filteredDepartmentOptions,
    department,
  ]);

  // Fetch agencies when department changes (reset selected agency unless restoring from PO)
  useEffect(() => {
    let isMounted = true;
    setAgency("");
    const loadAgencies = async () => {
      setLoadingAgencies(true);
      try {
        const options = await fetchAgencyOptions(department);
        if (isMounted) {
          setAgencyOptions(options);
          const pending = pendingAgencyRef.current;
          if (pending && pending.id) {
            const matched = options.find(
              (opt) =>
                opt.value === pending.id || opt.raw?.orgUnitCode === pending.id
            );
            if (matched) {
              setAgency(matched.value);
              setSelectedAgencyRaw(matched.raw || null);
            } else {
              setAgency(pending.id);
              setSelectedAgencyRaw({
                orgUnitCode: pending.id,
                orgUnitName: pending.name || pending.id,
              });
            }
            pendingAgencyRef.current = null;
          }
        }
      } catch (err) {
        console.error("Failed to load agencies:", err);
      } finally {
        if (isMounted) setLoadingAgencies(false);
      }
    };
    loadAgencies();
    return () => {
      isMounted = false;
    };
  }, [department]);

  // Dynamic agency display for header label
  const agencyDisplay = useMemo(() => {
    if (!agency) return "-";
    const selected = agencyOptions.find((a) => a.value === agency);
    if (selected) {
      return selected.name || selected.label;
    }
    return agency;
  }, [agency, agencyOptions]);

  // Items list
  const [items, setItems] = useState<PurchaseOrderItem[]>([]);

  // Item Modal state
  const [isItemModalOpen, setIsItemModalOpen] = useState<boolean>(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // Fetch initial repair data if id is present
  const fetchData = useCallback(async () => {
    if (!id && !assignNoFromQuery) {
      setInitialDataLoaded(true);
      return;
    }
    setLoading(true);
    try {
      let res: { data: any[]; total: number };
      if (assignNoFromQuery) {
        const queryParam = `ticket_no_assign=${encodeURIComponent(assignNoFromQuery)}`;
        res = await callApi<{ data: any[]; total: number }>(
          `${API_BASE_URL}/v1/repair-service-assign-records-external_repair/list?${queryParam}`,
          "GET"
        );
      } else {
        const assignQuery = `serviceReqAssign_id=${encodeURIComponent(id)}`;
        res = await callApi<{ data: any[]; total: number }>(
          `${API_BASE_URL}/v1/repair-service-assign-records-external_repair/list?${assignQuery}`,
          "GET"
        );
        if (!res?.data?.length && id) {
          const fallbackQuery = `serviceReq_id=${encodeURIComponent(id)}`;
          res = await callApi<{ data: any[]; total: number }>(
            `${API_BASE_URL}/v1/repair-service-assign-records-external_repair/list?${fallbackQuery}`,
            "GET"
          );
        }
      }

      if (res?.data && res.data.length > 0) {
        const item =
          res.data.find(
            (row: any) =>
              (id && String(row.serviceReqAssign_id || "") === String(id)) ||
              (assignNoFromQuery && row.ticket_no_assign === assignNoFromQuery)
          ) || res.data[0];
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

        const poTempNo =
          searchParams?.get("po_temp") ||
          item.poNumber_temp ||
          item.po_number_temp ||
          item.poNumberTemp ||
          item.po_temp ||
          item.poNumber ||
          "";

        let loadedExistingPoItems = false;

        if (poTempNo) {
          try {
            const poRes = await getPoRequestByTempNumber(poTempNo);
            const poData =
              poRes?.data && typeof poRes.data === "object"
                ? Array.isArray(poRes.data)
                  ? poRes.data[0]
                  : poRes.data
                : poRes;

            if (poRes?.status && poData && typeof poData === "object") {
              setExistingPoNumber(String(poData.poNumber || poTempNo));
              setExistingPoId(String(poData.poRequest_id || ""));
              setExistingReportTo(String(poData.reportTo || ""));
              setExistingReportToPositionName(
                String(poData.reportTo_positionName || "")
              );

              if (poData.company_code) {
                const matchedCompany = COMPANIES.find(
                  (c) =>
                    c.code.toLowerCase() ===
                    String(poData.company_code).toLowerCase() ||
                    c.orgCode.toLowerCase() ===
                    String(poData.company_code).toLowerCase()
                );
                if (matchedCompany) {
                  setSelectedCompanyCode(matchedCompany.code);
                } else {
                  setSelectedCompanyCode(String(poData.company_code));
                }
              }

              if (poData.requestDate) {
                const iso = String(poData.requestDate).split(" ")[0];
                if (dayjs(iso).isValid()) {
                  setTargetDate(iso);
                  setCalendarViewDate(dayjs(iso));
                }
              }

              if (poData.agencyId) {
                pendingAgencyRef.current = {
                  id: String(poData.agencyId),
                  name: String(poData.agencyName || ""),
                };
              }

              if (poData.orgUnitCode) {
                setDepartment(String(poData.orgUnitCode));
              } else if (poData.agencyId) {
                setAgency(String(poData.agencyId));
                setSelectedAgencyRaw({
                  orgUnitCode: String(poData.agencyId),
                  orgUnitName: String(poData.agencyName || poData.agencyId),
                });
                pendingAgencyRef.current = null;
              }

              const cashDetailObj = safeParseJson(
                poData.cash_detail ?? poData.cashDetail
              );
              const billPaymentObj = safeParseJson(
                poData.BillPayment_detail ?? poData.billPaymentDetail
              );

              const pType = Number(poData.paymentType);
              if (pType === 2) {
                setPaymentMethod("bill-payment");
              } else {
                setPaymentMethod("transfer");
              }

              if (billPaymentObj && typeof billPaymentObj === "object") {
                setBillPayment({
                  comCode: String(billPaymentObj.comCode || ""),
                  ref1: String(billPaymentObj.ref1 || ""),
                  ref2: String(billPaymentObj.ref2 || ""),
                  ref3: String(billPaymentObj.ref3 || ""),
                });
              }

              const hasAdvance = Number(poData.is_PayInAdvance) === 1;
              setIsAdvance(hasAdvance);
              if (hasAdvance) {
                setAdvancePercent(
                  poData.PayInAdvance_percent !== undefined &&
                    poData.PayInAdvance_percent !== null
                    ? String(poData.PayInAdvance_percent)
                    : ""
                );
                setAdvanceAmount(
                  poData.PayInAdvance_baht !== undefined &&
                    poData.PayInAdvance_baht !== null
                    ? String(poData.PayInAdvance_baht)
                    : ""
                );
              } else {
                setAdvancePercent("");
                setAdvanceAmount("");
              }

              const hasPeriod = Number(poData.is_period) === 1;
              setIsInstallment(hasPeriod);
              if (hasPeriod) {
                const parsedPeriods = safeParseJson(poData.periodDetail);
                if (Array.isArray(parsedPeriods) && parsedPeriods.length > 0) {
                  const mappedInstallments = parsedPeriods.map((p: any) => ({
                    percent: String(
                      p?.percent ?? p?.period_percent ?? p?.pct ?? ""
                    ),
                    amount: String(
                      p?.amount ?? p?.period_baht ?? p?.baht ?? ""
                    ),
                  }));
                  setInstallmentCount(
                    Number(poData.periodQty) || mappedInstallments.length
                  );
                  setInstallments(mappedInstallments);
                } else {
                  const qty = Number(poData.periodQty) || 0;
                  setInstallmentCount(qty);
                  setInstallments(
                    Array.from({ length: qty }, () => ({
                      percent: "",
                      amount: "",
                    }))
                  );
                }
              } else {
                setInstallmentCount(0);
                setInstallments([]);
              }

              const existingVat = Number(poData.vat_totals ?? 0);
              setVatMode(existingVat > 0 ? "vat7" : "none");

              setRemarkPo(String(poData.remark_po || poData.remark || ""));
              setQuotationFileName(String(poData.file_pdf || ""));
              setDiscount(
                poData.po_discount && Number(poData.po_discount) > 0
                  ? String(poData.po_discount)
                  : ""
              );

              const rawPoItems: any[] = Array.isArray(poData.items)
                ? poData.items
                : Array.isArray(poData.poList)
                  ? poData.poList
                  : [];

              if (rawPoItems.length > 0) {
                loadedExistingPoItems = true;
                const mappedItems: PurchaseOrderItem[] = rawPoItems.map(
                  (poItem: any, idx: number) => {
                    const pNum = String(poItem.partNum || "");
                    const pDesc = String(poItem.partDescription || "");
                    const displayName =
                      pNum && pDesc
                        ? `${pNum} | ${pDesc}`
                        : pDesc || pNum || "";

                    const unitCode = String(
                      poItem.UOMCode || poItem.ium || ""
                    );
                    const unitDesc = String(
                      poItem.poUnit || poItem.uomDesc || ""
                    );
                    const unitDisplay =
                      unitCode && unitDesc && unitCode !== unitDesc
                        ? `${unitCode} | ${unitDesc}`
                        : unitDesc || unitCode || "";

                    const clsCode = String(poItem.classID || "");
                    const clsName = String(poItem.className || "");
                    const clsDisplay =
                      clsCode && clsName
                        ? `${clsCode} | ${clsName}`
                        : clsCode || clsName || "";

                    const whCode = String(poItem.wareHouseCode || "");
                    const whName = String(poItem.wareHouseName || "");
                    const whDisplay =
                      whCode && whName
                        ? `${whCode} | ${whName}`
                        : whCode || whName || "";

                    const subCode = String(poItem.subWarehouse || "");
                    const subName = String(poItem.subWarehouseName || "");
                    const subDisplay =
                      subCode && subName
                        ? `${subCode} | ${subName}`
                        : subCode || subName || "";

                    const equipId = String(poItem.EquipID || "");
                    const equipVehicle = String(poItem.xVehicleID_c || "");
                    const equipDesc = String(poItem.EquipDescription || "");
                    const equipDisplay =
                      equipVehicle && equipDesc
                        ? `${equipVehicle} | ${equipDesc}`
                        : equipDesc || equipId || "";

                    const suppId = String(poItem.supplierId || "");
                    const suppName = String(poItem.supplierName || "");

                    const poQty = Number(poItem.poQty) || 1;
                    const poPrice = Number(poItem.poPrice) || 0;
                    const poTotal = Number(poItem.poTotal) || poQty * poPrice;

                    return {
                      id: String(poItem.poRequestList_id || `item-${idx}`),
                      name: displayName,
                      productName: displayName,
                      partNum: pNum,
                      partObj: {
                        partNum: pNum,
                        partDescription: pDesc,
                        ium: unitCode,
                        uomDesc: unitDesc,
                      },
                      supplier: suppName,
                      supplierId: suppId,
                      supplierObj: {
                        vendorID: suppId,
                        name: suppName,
                        value: suppId || suppName,
                        label:
                          suppId && suppName
                            ? `${suppId} | ${suppName}`
                            : suppName || suppId,
                        address1: String(poItem.supplierAddress || ""),
                        phoneNum: String(poItem.supplierPhoneNum || ""),
                        taxPayerID: String(poItem.supplierTax || ""),
                        taxRegionCode: String(
                          poItem.TaxRegionCode ||
                          poData.TaxRegionCode ||
                          "TAX01"
                        ),
                        bankAcctNumber: String(
                          cashDetailObj?.bankAcctNumber || ""
                        ),
                        bankAddress1: String(
                          cashDetailObj?.bankAddress1 || ""
                        ),
                        bankAddress2: String(
                          cashDetailObj?.bankAddress2 || ""
                        ),
                        bankAddress3: String(
                          cashDetailObj?.bankAddress3 || ""
                        ),
                        bankBranch: String(cashDetailObj?.bankBranch || ""),
                        bankBranchCode: String(
                          cashDetailObj?.bankBranchCode || ""
                        ),
                        bankCity: String(cashDetailObj?.bankCity || ""),
                        bankCountryNum:
                          Number(cashDetailObj?.bankCountryNum) || 1,
                        bankID: String(cashDetailObj?.bankID || ""),
                        bankName: String(cashDetailObj?.bankName || ""),
                        bankPostalCode: String(
                          cashDetailObj?.bankPostalCode || ""
                        ),
                        bankState: String(cashDetailObj?.bankState || ""),
                      },
                      purchaseType: String(
                        poItem.reason_note || "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)"
                      ),
                      purchaseReason: String(
                        poItem.reason_note || "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)"
                      ),
                      itemClass: clsDisplay,
                      itemClassCode: clsCode,
                      itemClassObj: {
                        classID: clsCode,
                        description: clsName,
                        xFName: clsName,
                        value: clsCode,
                        label: clsDisplay,
                      },
                      warehouse: whCode,
                      mainWarehouse: whCode,
                      mainWarehouseObj: {
                        company: String(
                          poItem.company_code || poData.company_code || "PTG"
                        ),
                        wareHouseCode: whCode,
                        wareHouseName: whName,
                        value: whCode,
                        label: whDisplay,
                      },
                      subWarehouse: subCode,
                      subWarehouseObj: {
                        binNum: subCode,
                        binName: subName,
                        subWareHouseCode: subCode,
                        subWareHouseName: subName,
                        value: subCode,
                        label: subDisplay,
                      },
                      quantity: poQty,
                      unit: unitDisplay,
                      unitCode,
                      unitDesc,
                      pricePerUnit: poPrice,
                      total: poTotal,
                      repairTicketNo: String(
                        poItem.ticket_no_jr ||
                        poItem.ticket_no ||
                        item.ticket_no ||
                        ""
                      ),
                      equipmentId: equipId,
                      equipment: equipDisplay,
                      equipmentObj: {
                        EquipID: equipId,
                        xVehicleID_c: equipVehicle,
                        EquipDescription: equipDesc,
                      },
                      additionalDesc: String(poItem.poDescription || ""),
                      remark: String(poItem.remark || ""),
                    };
                  }
                );
                setItems(mappedItems);
              }
            }
          } catch (poErr) {
            console.error("Error fetching existing PO request:", poErr);
          }
        }

        // If there's repair expense and no existing PO items were loaded, populate default item
        if (
          !loadedExistingPoItems &&
          item.expenses &&
          Number(item.expenses) > 0
        ) {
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
      setInitialDataLoaded(true);
    }
  }, [id, assignNoFromQuery, searchParams]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Formatted date in Thai Buddhist Era
  const formattedDate = useMemo(() => {
    return dayjs(targetDate).format("DD MMMM BBBB");
  }, [targetDate]);

  // Total summary calculation
  const subtotal = useMemo(() => {
    console.log("items ====> ", items)
    return items.reduce((acc, curr) => acc + (curr.total || 0), 0);
  }, [items]);

  // 1. Payment Terms (กำหนดงวดชำระเงิน)
  const [isAdvance, setIsAdvance] = useState<boolean>(false);
  const [advancePercent, setAdvancePercent] = useState<string>("");
  const [advanceAmount, setAdvanceAmount] = useState<string>("");
  const [isInstallment, setIsInstallment] = useState<boolean>(false);
  const [installmentCount, setInstallmentCount] = useState<number>(0);
  const [installments, setInstallments] = useState<
    Array<{ percent: string; amount: string }>
  >([]);

  // 2. Payment Method (วิธีการชำระ)
  const [paymentMethod, setPaymentMethod] = useState<"transfer" | "bill-payment">(
    "transfer"
  );
  const [billPayment, setBillPayment] = useState({
    comCode: "",
    ref1: "",
    ref2: "",
    ref3: "",
  });

  // 3. Remark PO & Attached Quotation
  const [remarkPo, setRemarkPo] = useState<string>("");
  const [quotationFile, setQuotationFile] = useState<File | null>(null);
  const [quotationFileName, setQuotationFileName] = useState<string>("");
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState<boolean>(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string>("");

  // 4. Bill Discount (ส่วนลดท้ายบิล) & VAT Mode
  const [discount, setDiscount] = useState<string>("");
  const [vatMode, setVatMode] = useState<"none" | "vat7">("none");

  // Discount & VAT Calculations
  const discountNum = useMemo(() => {
    return parseFloat(discount) || 0;
  }, [discount]);

  const subtotalAfterDiscount = useMemo(() => {
    return Math.max(0, subtotal - discountNum);
  }, [subtotal, discountNum]);

  const vatAmount = useMemo(() => {
    if (vatMode !== "vat7") return 0;
    return Number((subtotalAfterDiscount * 0.07).toFixed(2));
  }, [subtotalAfterDiscount, vatMode]);

  const grandTotal = useMemo(() => {
    return Number((subtotalAfterDiscount + vatAmount).toFixed(2));
  }, [subtotalAfterDiscount, vatAmount]);

  // Sync Advance & Installment amounts when grandTotal changes
  useEffect(() => {
    if (isAdvance && advancePercent) {
      const pct = parseFloat(advancePercent) || 0;
      const newAdvAmt = ((grandTotal * pct) / 100).toFixed(2);
      setAdvanceAmount(newAdvAmt);

      if (isInstallment && installments.length > 0) {
        const adv = parseFloat(newAdvAmt) || 0;
        const base = Math.max(0, grandTotal - adv);
        setInstallments((prev) =>
          prev.map((inst) => {
            const instPct = parseFloat(inst.percent || "0") || 0;
            return {
              percent: inst.percent,
              amount:
                inst.percent === ""
                  ? ""
                  : ((base * instPct) / 100).toFixed(2),
            };
          })
        );
      }
    } else if (isInstallment && installments.length > 0) {
      const adv = isAdvance ? parseFloat(advanceAmount || "0") || 0 : 0;
      const base = Math.max(0, grandTotal - adv);
      setInstallments((prev) =>
        prev.map((inst) => {
          const instPct = parseFloat(inst.percent || "0") || 0;
          return {
            percent: inst.percent,
            amount:
              inst.percent === ""
                ? ""
                : ((base * instPct) / 100).toFixed(2),
          };
        })
      );
    }
  }, [grandTotal]);

  const getInstallmentBase = (totalAmount: number) => {
    const adv = isAdvance ? parseFloat(advanceAmount || "0") || 0 : 0;
    return Math.max(0, totalAmount - adv);
  };

  const handleAdvanceToggle = (checked: boolean) => {
    setIsAdvance(checked);
    if (!checked) {
      setAdvancePercent("");
      setAdvanceAmount("");
      if (isInstallment && installments.length > 0) {
        setInstallments((prev) =>
          prev.map((inst) => {
            const instPct = parseFloat(inst.percent || "0") || 0;
            return {
              percent: inst.percent,
              amount:
                inst.percent === ""
                  ? ""
                  : ((grandTotal * instPct) / 100).toFixed(2),
            };
          })
        );
      }
    }
  };

  const handleAdvancePercentChange = (val: string) => {
    if (val !== "" && !/^\d*\.?\d{0,2}$/.test(val)) return;
    let pct = val === "" ? 0 : parseFloat(val);
    if (pct > 100) {
      pct = 100;
      val = "100";
    }
    const amt = val === "" ? "" : ((grandTotal * pct) / 100).toFixed(2);
    setAdvancePercent(val);
    setAdvanceAmount(amt);

    if (isInstallment && installments.length > 0) {
      const adv = parseFloat(amt || "0") || 0;
      const base = Math.max(0, grandTotal - adv);
      setInstallments((prev) =>
        prev.map((inst) => {
          const instPct = parseFloat(inst.percent || "0") || 0;
          return {
            percent: inst.percent,
            amount:
              inst.percent === ""
                ? ""
                : ((base * instPct) / 100).toFixed(2),
          };
        })
      );
    }
  };

  const handleAdvanceAmountChange = (val: string) => {
    if (val !== "" && !/^\d*\.?\d{0,2}$/.test(val)) return;
    let amt = val === "" ? 0 : parseFloat(val);
    if (amt > grandTotal) {
      amt = grandTotal;
      val = grandTotal.toFixed(2);
    }
    const pct =
      val === "" || grandTotal === 0
        ? ""
        : ((amt / grandTotal) * 100).toFixed(2);
    setAdvancePercent(pct);
    setAdvanceAmount(val);

    if (isInstallment && installments.length > 0) {
      const adv = parseFloat(val || "0") || 0;
      const base = Math.max(0, grandTotal - adv);
      setInstallments((prev) =>
        prev.map((inst) => {
          const instPct = parseFloat(inst.percent || "0") || 0;
          return {
            percent: inst.percent,
            amount:
              inst.percent === ""
                ? ""
                : ((base * instPct) / 100).toFixed(2),
          };
        })
      );
    }
  };

  const handleInstallmentToggle = (checked: boolean) => {
    setIsInstallment(checked);
    if (!checked) {
      setInstallmentCount(0);
      setInstallments([]);
    }
  };

  const handleInstallmentCountChange = (count: number | null) => {
    const intCount = count ? Math.trunc(count) : 0;
    const validCount = Math.max(0, Math.min(intCount, 99));
    setInstallmentCount(validCount);
    const base = getInstallmentBase(grandTotal);
    setInstallments((prev) =>
      Array.from({ length: validCount }, (_, i) => {
        if (prev[i]) return prev[i];
        return { percent: "", amount: "" };
      })
    );
  };

  const handleInstallmentPercentChange = (idx: number, val: string) => {
    if (val !== "" && !/^\d*\.?\d{0,2}$/.test(val)) return;
    const base = getInstallmentBase(grandTotal);
    let pct = val === "" ? 0 : parseFloat(val);

    let totalOther = 0;
    installments.forEach((inst, i) => {
      if (i !== idx) {
        totalOther += parseFloat(inst.percent || "0") || 0;
      }
    });

    if (totalOther + pct > 100) {
      pct = Number(Math.max(0, 100 - totalOther).toFixed(2));
      val = pct > 0 ? pct.toString() : "0";
    }

    const amt = val === "" ? "" : ((base * pct) / 100).toFixed(2);
    setInstallments((prev) => {
      const next = [...prev];
      next[idx] = { percent: val, amount: amt };
      return next;
    });
  };

  const handleInstallmentAmountChange = (idx: number, val: string) => {
    if (val !== "" && !/^\d*\.?\d{0,2}$/.test(val)) return;
    const base = getInstallmentBase(grandTotal);
    let amt = val === "" ? 0 : parseFloat(val);

    let totalOther = 0;
    installments.forEach((inst, i) => {
      if (i !== idx) {
        totalOther += parseFloat(inst.amount || "0") || 0;
      }
    });

    if (totalOther + amt > base) {
      amt = Math.max(0, base - totalOther);
      val = amt > 0 ? amt.toFixed(2) : "0";
    }

    const pct =
      val === "" || base === 0 ? "" : ((amt / base) * 100).toFixed(2);
    setInstallments((prev) => {
      const next = [...prev];
      next[idx] = { percent: pct, amount: val };
      return next;
    });
  };

  const handleDiscountChange = (val: string) => {
    if (val !== "" && !/^\d*\.?\d{0,2}$/.test(val)) return;
    let valNum = val === "" ? 0 : parseFloat(val);
    if (valNum > subtotal) {
      valNum = subtotal;
      val = subtotal.toFixed(2);
    }
    setDiscount(val);
  };

  const handleBillPaymentChange = (field: string, val: string) => {
    setBillPayment((prev) => ({ ...prev, [field]: val }));
  };

  const handleBeforeUploadQuotation = (file: File) => {
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      Swal.fire({
        icon: "error",
        title: "ไฟล์ไม่ถูกต้อง",
        text: "กรุณาแนบไฟล์เอกสารในรูปแบบ PDF เท่านั้น",
      });
      return Upload.LIST_IGNORE;
    }
    setQuotationFile(file);
    setQuotationFileName(file.name);
    return false; // Prevent automatic upload
  };

  const handleClosePdfPreview = () => {
    setIsPdfPreviewOpen(false);
    setPdfPreviewUrl((prev) => {
      if (prev.startsWith("blob:")) {
        URL.revokeObjectURL(prev);
      }
      return "";
    });
  };

  const handlePreviewQuotation = () => {
    if (quotationFile) {
      const objectUrl = URL.createObjectURL(quotationFile);
      setPdfPreviewUrl((prev) => {
        if (prev.startsWith("blob:")) {
          URL.revokeObjectURL(prev);
        }
        return objectUrl;
      });
      setIsPdfPreviewOpen(true);
    } else if (quotationFileName) {
      setPdfPreviewUrl(getPoQuotationFileUrl(quotationFileName));
      setIsPdfPreviewOpen(true);
    }
  };

  const handleRemoveQuotation = () => {
    setQuotationFile(null);
    setQuotationFileName("");
    handleClosePdfPreview();
  };

  // Display helper for ticket no and purchase reason at the top
  const repairTicketDisplay =
    repairData?.ticket_no_assign ||
    assignNoFromQuery ||
    repairData?.ticket_no ||
    items.find((i) => i.repairTicketNo)?.repairTicketNo ||
    "";

  const purchaseReasonDisplay =
    items.find((i) => i.purchaseReason)?.purchaseReason ||
    items.find((i) => i.purchaseType)?.purchaseType ||
    "ซื้อมาเพื่อซ่อม (ไม่สต๊อก)";

  const validateDepartmentAndAgency = (): boolean => {
    if (!department) {
      Swal.fire({
        icon: "warning",
        title: "ข้อมูลไม่ครบถ้วน",
        text: "กรุณาเลือกแผนกก่อนดำเนินการ",
        confirmButtonColor: "#3641f5",
      });
      return false;
    }

    if (
      !loadingAgencies &&
      !loadingPoPermission &&
      filteredAgencyOptions.length > 0 &&
      !agency
    ) {
      Swal.fire({
        icon: "warning",
        title: "ข้อมูลไม่ครบถ้วน",
        text: "กรุณาเลือกหน่วยงาน (Agency) ก่อนดำเนินการ",
        confirmButtonColor: "#3641f5",
      });
      return false;
    }

    return true;
  };

  // Open item modal for add/edit
  const handleOpenItemModal = (itemToEdit?: PurchaseOrderItem) => {
    if (itemToEdit) {
      setEditingItemId(itemToEdit.id);
    } else {
      if (!validateDepartmentAndAgency()) return;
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
      setItems((prev) => {
        const isEditingFirst = prev[0]?.id === editingItemId;
        return prev.map((item, idx) => {
          if (item.id === editingItemId) {
            return {
              ...item,
              ...formData,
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
          }
          if (isEditingFirst && idx > 0) {
            return {
              ...item,
              supplier: formData.supplier,
              supplierId: formData.supplierId,
              supplierObj: formData.supplierObj,
            };
          }
          return item;
        });
      });
    } else {
      const newItem: any = {
        id: `item-${Date.now()}`,
        ...formData,
        name: formData.productName,
        supplier: formData.supplier,
        purchaseType: formData.purchaseReason,
        quantity: qty,
        unit: formData.unit,
        pricePerUnit: price,
        total,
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

  // Ant Design Table Columns
  const columns: TableColumnsType<PurchaseOrderItem> = useMemo(
    () => [
      {
        title: "#",
        key: "index",
        width: 60,
        align: "center",
        render: (_, __, index) => (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 font-mono text-[11px] font-semibold">
            {index + 1}
          </span>
        ),
      },
      {
        title: "รายการสินค้า",
        key: "name",
        width: 280,
        render: (_, item) => {
          const partNo =
            item.partObj?.partNum ||
            (item.name?.includes(" | ") ? item.name.split(" | ")[0].trim() : "");
          const partDesc =
            item.partObj?.partDescription ||
            (item.name?.includes(" | ") ? item.name.split(" | ").slice(1).join(" | ").trim() : item.name);
          const poDesc = item.additionalDesc || (item as any).poDescription || "";

          return (
            <div className="space-y-1 py-1">
              {partNo && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 px-1.5 py-0.5 font-mono text-[11px] font-bold text-blue-700 dark:text-blue-300">
                    {partNo}
                  </span>
                  {item.excludeVat && (
                    <span className="inline-flex items-center rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                      ถอด VAT 7%
                    </span>
                  )}
                </div>
              )}
              <div className="font-semibold text-gray-900 dark:text-white text-sm leading-snug">
                {partDesc || item.name}
              </div>
              <div className="flex flex-col gap-0.5 pt-0.5">
                {item.repairTicketNo && (
                  <div className="inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                    <span className="text-slate-400 font-medium">ใบแจ้งซ่อม:</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300 font-medium">
                      {item.repairTicketNo}
                    </span>
                  </div>
                )}
                {item.equipment && (
                  <div className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                    <span className="text-slate-400">อุปกรณ์:</span>
                    <span>{item.equipment}</span>
                  </div>
                )}
                <div className="inline-flex items-start gap-1 text-[11px] text-gray-600 dark:text-gray-300">
                  <span className="text-slate-400 font-medium shrink-0">รายละเอียดเพิ่มเติม:</span>
                  <span>{poDesc || "-"}</span>
                </div>
                <div className="inline-flex items-start gap-1 text-[11px] text-gray-600 dark:text-gray-300">
                  <span className="text-amber-600 dark:text-amber-400 font-medium shrink-0">หมายเหตุ:</span>
                  <span>{item.remark || "-"}</span>
                </div>
              </div>
            </div>
          );
        },
      },
      {
        title: "จัดซื้อกับผู้ขาย",
        key: "supplier",
        width: 190,
        render: (_, item) => {
          const supplierId = item.supplierId || item.supplierObj?.vendorID || "";
          const supplierName = item.supplier || item.supplierObj?.name || "-";
          return (
            <div className="space-y-0.5 py-1">
              {supplierId && supplierId !== supplierName && (
                <span className="inline-block font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400">
                  {supplierId}
                </span>
              )}
              <div className="text-xs font-medium text-gray-800 dark:text-gray-200 leading-tight">
                {supplierName}
              </div>
            </div>
          );
        },
      },
      {
        title: "Class",
        key: "itemClass",
        width: 150,
        render: (_, item) => {
          const clsCode =
            item.itemClassObj?.classID ||
            item.itemClassCode ||
            (item.itemClass?.includes(" | ") ? item.itemClass.split(" | ")[0].trim() : "");
          const clsDesc =
            item.itemClassObj?.description ||
            item.itemClassObj?.xFName ||
            (item.itemClass?.includes(" | ") ? item.itemClass.split(" | ").slice(1).join(" | ").trim() : item.itemClass);

          return (
            <div className="space-y-1 py-1">
              {clsCode && (
                <span className="inline-block font-mono text-[10px] font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 rounded px-1.5 py-0.5">
                  {clsCode}
                </span>
              )}
              <div className="text-xs text-gray-700 dark:text-gray-300 leading-snug">
                {clsDesc || "-"}
              </div>
            </div>
          );
        },
      },
      {
        title: "คลังสินค้า",
        key: "warehouse",
        width: 280,
        render: (_, item) => {
          const whCode = item.mainWarehouseObj?.wareHouseCode || item.mainWarehouse || "";
          const whName = item.mainWarehouseObj?.wareHouseName || "";
          const subCode = item.subWarehouseObj?.binNum || item.subWarehouseObj?.subWareHouseCode || item.subWarehouse || "";
          const subName = item.subWarehouseObj?.binName || item.subWarehouseObj?.subWareHouseName || "";

          return (
            <div className="space-y-1 text-xs py-1">
              <div className="flex items-center gap-1 text-gray-700 dark:text-gray-300">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">หลัก:</span>
                <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{whCode || "-"}</span>
                {whName && whName !== whCode && (
                  <span className="truncate text-slate-600 dark:text-slate-400">({whName})</span>
                )}
              </div>
              {(subCode || subName) && (
                <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400 text-[11px]">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">ย่อย:</span>
                  <span className="font-mono font-medium text-slate-700 dark:text-slate-300">{subCode}</span>
                  {subName && subName !== subCode && (
                    <span className="truncate">({subName})</span>
                  )}
                </div>
              )}
            </div>
          );
        },
      },
      {
        title: "จำนวน",
        dataIndex: "quantity",
        key: "quantity",
        width: 80,
        align: "center",
        render: (qty: number) => (
          <span className="font-mono text-sm font-bold text-gray-900 dark:text-white">
            {qty?.toLocaleString() || 1}
          </span>
        ),
      },
      {
        title: "หน่วย",
        key: "unit",
        width: 100,
        align: "center",
        render: (_, item) => {
          const unitCode =
            item.unitCode ||
            item.partObj?.ium ||
            item.partObj?.uom ||
            (item.unit?.includes(" | ") ? item.unit.split(" | ")[0].trim() : "");
          const unitDesc =
            item.unitDesc ||
            item.partObj?.uomDesc ||
            (item.unit?.includes(" | ")
              ? item.unit.split(" | ").slice(1).join(" | ").trim()
              : item.unit);

          const hasCode = Boolean(unitCode && unitCode.trim() !== "");
          const hasDesc = Boolean(
            unitDesc && unitDesc.trim() !== "" && unitDesc !== unitCode
          );

          return (
            <div className="flex flex-col items-center justify-center gap-1 py-1">
              {hasDesc && (
                <span className="text-xs text-gray-700 dark:text-gray-300 font-medium leading-tight">
                  {unitCode} | {unitDesc}
                </span>
              )}
              {!hasCode && !hasDesc && (
                <span className="text-xs text-gray-400">-</span>
              )}
            </div>
          );
        },
      },
      {
        title: "ราคา/หน่วย",
        dataIndex: "pricePerUnit",
        key: "pricePerUnit",
        width: 120,
        align: "right",
        render: (price: number) => (
          <span className="font-mono text-xs font-semibold text-gray-800 dark:text-gray-200">
            {Number(price || 0).toLocaleString("th-TH", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        ),
      },
      {
        title: "ราคารวม",
        dataIndex: "total",
        key: "total",
        width: 130,
        align: "right",
        render: (total: number) => (
          <span className="font-mono font-bold text-sm text-gray-900 dark:text-white">
            {Number(total || 0).toLocaleString("th-TH", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        ),
      },
      {
        title: "จัดการ",
        key: "actions",
        width: 95,
        align: "center",
        fixed: "right",
        onHeaderCell: () => ({ className: "blueBackThBg " }),
        render: (_, item) => (
          <div className="flex items-center justify-center gap-1.5 py-1">
            <button
              type="button"
              onClick={() => handleOpenItemModal(item)}
              title="แก้ไขรายการสินค้านี้"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50/60 text-blue-600 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all duration-150 shadow-2xs dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-400 dark:hover:bg-blue-600 dark:hover:text-white cursor-pointer"
            >
              <FiEdit2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleDeleteItem(item.id)}
              title="ลบรายการสินค้านี้"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200/80 bg-red-50/60 text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all duration-150 shadow-2xs dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white cursor-pointer"
            >
              <FiTrash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ),
      },
    ],
    []
  );

  // Modal initial edit data
  const editingItem = useMemo(() => {
    if (!editingItemId) return null;
    const found = items.find((i) => i.id === editingItemId);
    if (!found) return null;
    return found;
  }, [editingItemId, items, repairData, selectedCompany, agency, department]);

  const firstItem = items[0] || null;
  const isEditingFirstItem = Boolean(
    editingItemId && firstItem && editingItemId === firstItem.id
  );
  const isSecondItemOrLater = items.length > 0 && !isEditingFirstItem;
  const firstItemSupplier = useMemo(() => {
    if (!firstItem) return null;
    return {
      supplier: firstItem.supplier || "",
      supplierId: firstItem.supplierId || firstItem.supplierObj?.vendorID || "",
      supplierObj: firstItem.supplierObj || null,
    };
  }, [firstItem]);

  // Final Submit / Save
  const handleSubmit = async (e: React.FormEvent, isSaveOnly: boolean = false) => {
    e.preventDefault();

    if (!validateDepartmentAndAgency()) return;

    if (items.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "ยังไม่มีรายการสินค้า",
        text: "กรุณาเพิ่มรายการสินค้าที่จัดซื้ออย่างน้อย 1 รายการ",
        confirmButtonColor: "#3641f5",
      });
      return;
    }

    if (paymentMethod === "bill-payment") {
      if (!billPayment.comCode.trim() || !billPayment.ref1.trim()) {
        Swal.fire({
          icon: "warning",
          title: "ข้อมูลไม่ครบถ้วน",
          text: "กรุณาระบุ Com Code และ Ref 1 สำหรับการชำระแบบ Bill Payment",
          confirmButtonColor: "#3641f5",
        });
        return;
      }
    }

    setSubmitting(true);
    Swal.fire({
      title: isSaveOnly ? "กำลังบันทึกข้อมูล..." : "กำลังบันทึกและขออนุมัติ...",
      text: "กรุณารอสักครู่",
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    // 4. Resolve installment/period details
    let periodDetail: string | null = null;
    if (isInstallment && installments.length > 0) {
      const formattedInstallments = installments.map((inst) => ({
        percent: inst.percent ? String(inst.percent) : "0",
        amount: inst.amount ? String(inst.amount) : "0.00",
      }));
      periodDetail = JSON.stringify(formattedInstallments);
    }

    // 5. Payment details
    let cashDetail: string | null = null;
    let billPaymentDetail: string | null = null;

    if (paymentMethod === "transfer") {
      const supp = items[0]?.supplierObj;
      const cashDetailObj = {
        bankAcctNumber: String(supp?.bankAcctNumber || ""),
        bankAddress1: String(supp?.bankAddress1 || ""),
        bankAddress2: String(supp?.bankAddress2 || ""),
        bankAddress3: String(supp?.bankAddress3 || ""),
        bankBranch: String(supp?.bankBranch || ""),
        bankBranchCode: String(supp?.bankBranchCode || ""),
        bankCity: String(supp?.bankCity || ""),
        bankCountryNum: Number(supp?.bankCountryNum) || 1,
        bankID: String(supp?.bankID || ""),
        bankName: String(supp?.bankName || ""),
        bankPostalCode: String(supp?.bankPostalCode || ""),
        bankState: String(supp?.bankState || ""),
      };
      cashDetail = JSON.stringify(cashDetailObj);
    } else if (paymentMethod === "bill-payment") {
      const billPaymentObj = {
        comCode: String(billPayment.comCode || ""),
        ref1: String(billPayment.ref1 || ""),
        ref2: String(billPayment.ref2 || ""),
        ref3: String(billPayment.ref3 || ""),
      };
      billPaymentDetail = JSON.stringify(billPaymentObj);
    }

    // 6. Map items to PoRequestListInterface
    const poItems: PoRequestListInterface[] = items.map((item, idx) => {
      const equipObj = item.equipmentObj;
      const partObj = item.partObj;
      const suppObj = item.supplierObj;
      const whObj = item.mainWarehouseObj;
      const subWhObj = item.subWarehouseObj;
      const classObj = item.itemClassObj;
      const estimate = item.partEstimate;
      console.log("item ====> ", item)
      console.log("repairData ====> ", repairData)
      const poQty = Number(item.quantity) || 1;
      const poPrice = Number(item.pricePerUnit) || 0;
      const poTotal = Number(item.total) || poQty * poPrice;
      const lastPrice = Number(estimate?.lastPrice ?? item.pricePerUnit) || poPrice;

      return {
        partNum: partObj?.partNum || item.partNum || "",
        partDescription: partObj?.partDescription || item.name || "",
        poDescription: item.additionalDesc || "",
        supplierId: suppObj?.vendorID || item.supplierId || "",
        supplierName: suppObj?.name || item.supplier || "",
        poUnit: partObj?.puomDesc || item.unit || "",
        poQty,
        poPrice: item.pricePerUnit,
        poTotal,
        remark: item.remark || "สำหรับเปลี่ยนแทนหัวจ่ายช่อง 1-2 ที่ชำรุด",
        reason: 1,
        orderQty: poQty,
        lastPrice,
        tier: 1,
        status_approve: 2,
        // create_personCode: "000037",
        // create_personName: "สมชาย สุขสบาย",
        wareHouseCode: whObj?.wareHouseCode || item.warehouse || "",
        wareHouseName: whObj?.wareHouseName || item.warehouse || "",
        purchased: 0,
        subWarehouse: subWhObj?.binNum || item.subWarehouse || "",
        subWarehouseName: subWhObj?.binName || "",
        classID: classObj?.classID || item.itemClassCode || "",
        className: classObj?.xFName || classObj?.description || item.itemClass || "",
        UOMCode: partObj?.ium || item.unit || "",
        supplierDueDate: targetDate || dayjs().format("YYYY-MM-DD"),
        POType: "PUR-UKN",
        Amount: Number((item.pricePerUnit * 1.07).toFixed(2)),
        VatPrice: Number((poTotal * 0.07).toFixed(2)),
        TaxRegionCode: suppObj?.taxRegionCode || "TAX01",
        reason_note: item.purchaseReason || "",
        reasons_for_approve: "",
        is_other: 0,
        EquipID: equipObj?.EquipID || item.equipmentId || "",
        xVehicleID_c: equipObj?.xVehicleID_c || "",
        EquipDescription: equipObj?.EquipDescription || item.equipment || "",
        equipType_code: "",
        equipType_name: "",
        CreateLine: idx + 1,
        supplierAddress: [suppObj?.address1, suppObj?.address2, suppObj?.address3].filter(Boolean).join(" "),
        supplierPhoneNum: suppObj?.phoneNum || "",
        supplierTax: suppObj?.taxPayerID || "",
        is_projectSpecial: 0,
        company_code: selectedCompany?.code || "",
        majorCode: selectedDivisionRaw?.orgUnitCode || "",
        orgUnitCode: selectedDepartmentRaw?.orgUnitCode || "",
        agencyId: selectedAgencyRaw?.orgUnitCode || "",
        agencyName: selectedAgencyRaw?.orgUnitName || "",
        isPartType: 1,
        ium: partObj?.ium || "",
        uomDesc: partObj?.uomDesc || "",
        qtyIum: poQty,
        serviceReq_id: repairData?.serviceReq_id || "",
        ticket_no_jr: repairData?.ticket_no || "",
      };
    });
    console.log("selectedDivisionRaw ====> ", selectedDivisionRaw)
    const isEditingExistingPo = Boolean(
      existingPoNumber && existingPoNumber.trim()
    );

    let reportTo = existingReportTo;
    let reportToPositionName = existingReportToPositionName;

    if (!isEditingExistingPo || !reportTo) {
      const resolvedApprovalAuth =
        approvalAuth ||
        (await GetTokenApproval(user).catch((err) => {
          console.warn("GetTokenApproval failed before GetGMData:", err);
          return null;
        }));
      const personCode =
        resolvedApprovalAuth?.results?.emp?.personCode?.trim() ||
        String(repairData?.empCode || "").trim();
      if (personCode) {
        const gmData = await fetchGmData(
          personCode,
          resolvedApprovalAuth?.results?.token
        );
        if (gmData) {
          reportTo = gmData.positionCode || "";
          reportToPositionName = gmData.positionName || "";
        }
      } else {
        console.warn("No employee personCode found for GetGMData");
      }
    }

    // 7. Complete PoRequestInterface payload
    const poPayload: PoRequestInterface = {
      serviceReqAssign_id:
        repairData?.serviceReqAssign_id || (params?.id as string) || id || "",
      company_code: selectedCompany?.code || "PTG",
      requestDate: targetDate || dayjs().format("YYYY-MM-DD"),
      sub_totals: Number(subtotal.toFixed(2)),
      vat_totals: Number(vatAmount.toFixed(2)),
      po_discount: Number(discountNum.toFixed(2)),
      totals: Number(grandTotal.toFixed(2)),
      status_id: 1,
      status_approve: 2,
      step_done: 1,
      reportTo: reportTo || "",
      reportTo_positionName: reportToPositionName || "",
      orgCode: selectedDivisionRaw?.orgID || "",
      majorCode: selectedDivisionRaw?.orgUnitCode || "",
      orgUnitName: selectedDivisionRaw?.orgUnitName || "",
      orgUnitCode: selectedDepartmentRaw?.orgUnitCode || "",
      departName: selectedDepartmentRaw?.orgUnitName || "",
      remark_po: remarkPo || "",
      TaxRegionCode: items[0]?.supplierObj?.taxRegionCode || "TAX01",
      file_pdf: quotationFileName || "",
      is_PayInAdvance: isAdvance ? 1 : 0,
      PayInAdvance_percent: isAdvance ? Number(advancePercent) || 0 : 0,
      PayInAdvance_baht: isAdvance ? Number(advanceAmount) || 0 : 0,
      is_period: isInstallment ? 1 : 0,
      periodQty: isInstallment ? Number(installmentCount) || installments.length : 0,
      periodDetail: isInstallment ? periodDetail : null,
      paymentType: paymentMethod === "transfer" ? 1 : 2,
      cash_detail: cashDetail,
      BillPayment_detail: billPaymentDetail,
      agencyId: selectedAgencyRaw?.orgUnitCode || "",
      agencyName: selectedAgencyRaw?.orgUnitName || "",
      is_eOrderingOrders: 0,
      is_BotOpenPOAuto: 0,
      items: poItems,
    };

    try {
      console.log(
        isEditingExistingPo
          ? `🚀 Updating PO Request (${existingPoNumber}):`
          : "🚀 Submitting PO Request Payload:",
        poPayload
      );
      const res = isEditingExistingPo
        ? await updatePoRequest(
          existingPoNumber.trim(),
          poPayload,
          quotationFile
        )
        : await createPoRequest(poPayload, quotationFile);

      if (res?.status) {
        // อัปเดตสถานะ record-save เมื่อสร้าง PO สำเร็จ
        const targetAssignId =
          repairData?.serviceReqAssign_id ||
          repairData?.id ||
          (params?.id as string) ||
          id;

        if (targetAssignId) {
          try {
            const firstItemSupplierId = items[0]?.supplierId || items[0]?.supplierObj?.vendorID || undefined;
            const firstItemSupplierName = items[0]?.supplierObj?.name || undefined;

            const recordSavePayload = {
              action: isSaveOnly ? "save" : "save_and_approve",
              status_id: isSaveOnly ? 13 : 16,
              diagnosis: (repairData?.diagnosis || "").trim(),
              carry_out_repairs: (repairData?.carry_out_repairs || "").trim(),
              remark: (remarkPo || repairData?.remark || "").trim(),
              supplier_id: firstItemSupplierId,
              supplier_name: firstItemSupplierName,
            };

            // TODO (ชั่วคราวสำหรับทดสอบ local): เดิมคือ `${API_BASE_URL}/v1/repair-service-assign-records-external_repair/record-save/${targetAssignId}`
            const recordSaveUrl = `${API_BASE_URL}/v1/repair-service-assign-records-external_repair/record-save/${targetAssignId}`;
            console.log("🚀 [record-save] Updating external repair record:", recordSaveUrl, recordSavePayload);
            const recordSaveRes = await callApi<any>(recordSaveUrl, "POST", recordSavePayload);

            if (!recordSaveRes?.status) {
              setSubmitting(false);
              Swal.fire({
                icon: "warning",
                title: "สร้างใบจัดซื้อ (PO) สำเร็จ แต่ไม่สามารถอัปเดตสถานะส่งซ่อมภายนอกได้",
                text: recordSaveRes?.message || "เกิดข้อผิดพลาดในการอัปเดตสถานะบันทึกส่งซ่อมภายนอก",
                confirmButtonColor: "#3641f5",
                confirmButtonText: "รับทราบ",
              }).then(() => {
                router.push("/external-repair-records");
              });
              return;
            }
          } catch (recordSaveErr: any) {
            console.error("Error updating external repair record-save:", recordSaveErr);
            setSubmitting(false);
            Swal.fire({
              icon: "warning",
              title: "สร้างใบจัดซื้อ (PO) สำเร็จ แต่ไม่สามารถอัปเดตสถานะส่งซ่อมภายนอกได้",
              text: recordSaveErr?.message || "ไม่สามารถเชื่อมต่อเพื่ออัปเดตสถานะส่งซ่อมภายนอกได้",
              confirmButtonColor: "#3641f5",
              confirmButtonText: "รับทราบ",
            }).then(() => {
              router.push("/external-repair-records");
            });
            return;
          }
        }

        setSubmitting(false);
        Swal.fire({
          icon: "success",
          title: isSaveOnly ? "บันทึกสำเร็จ!" : "บันทึกและขออนุมัติสำเร็จ!",
          text: `${isSaveOnly ? "บันทึกข้อมูล" : "บันทึกและขออนุมัติ"}จำนวน ${items.length} รายการ ยอดรวมสุทธิ ${grandTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })} บาท เรียบร้อยแล้ว`,
          confirmButtonColor: "#3641f5",
          confirmButtonText: "ตกลง",
        }).then(() => {
          router.push("/external-repair-records");
        });
      } else {
        Swal.fire({
          icon: "error",
          title: isSaveOnly ? "บันทึกไม่สำเร็จ" : "บันทึกและขออนุมัติไม่สำเร็จ",
          text:
            res?.message ||
            `เกิดข้อผิดพลาดในการ${isSaveOnly ? "บันทึกข้อมูล" : "บันทึกและขออนุมัติ"} กรุณาลองใหม่อีกครั้ง`,
          confirmButtonColor: "#d33",
        });
      }
    } catch (err: any) {
      setSubmitting(false);
      console.error("handleSubmit error:", err);
      Swal.fire({
        icon: "error",
        title: "เกิดข้อผิดพลาด",
        text:
          err?.message ||
          "ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองใหม่อีกครั้ง",
        confirmButtonColor: "#d33",
      });
    }
  };

  // Save handler (ปุ่ม บันทึก)
  const handleSave = (e: React.FormEvent) => {
    handleSubmit(e, true);
  };

  return (
    <div className="w-full p-4 sm:p-6 font-sans">
      <div className="w-full space-y-6">
        {/* 1. Page Header */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              {existingPoNumber ? "แก้ไขรายการใบจัดซื้อ (PO)" : "รายการใบจัดซื้อใหม่"}
            </h1>
            {existingPoNumber && (
              <span className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 font-mono text-xs sm:text-sm font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300">
                {existingPoNumber}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            {existingPoNumber
              ? "แก้ไขข้อมูลใบจัดซื้อ (PO) ที่บันทึกไว้"
              : "รายการสร้างใบจัดซื้อ (PO) และยอมรับรายการ"}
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
              <div className="relative" ref={calendarDropdownRef}>
                <label className="block text-sm font-bold text-gray-900 dark:text-gray-100 mb-1.5">
                  วันที่ต้องการสินค้า :
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    onClick={() => {
                      if (!isCalendarOpen) {
                        setCalendarViewDate(
                          dayjs(targetDate).isValid() ? dayjs(targetDate) : dayjs()
                        );
                      }
                      setIsCalendarOpen(!isCalendarOpen);
                    }}
                    value={formattedDate}
                    placeholder="เลือกวันที่ต้องการสินค้า"
                    className="w-full cursor-pointer rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-800 font-medium focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white pr-10 hover:border-blue-400 transition"
                  />
                  <FiCalendar
                    onClick={() => {
                      if (!isCalendarOpen) {
                        setCalendarViewDate(
                          dayjs(targetDate).isValid() ? dayjs(targetDate) : dayjs()
                        );
                      }
                      setIsCalendarOpen(!isCalendarOpen);
                    }}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600 cursor-pointer h-4 w-4 transition"
                  />
                </div>

                {/* Thai Calendar Dropdown */}
                {isCalendarOpen && (
                  <div className="absolute top-full left-0 mt-2 z-50 w-full sm:w-[310px] rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl dark:border-gray-700 dark:bg-gray-800 animate-in fade-in zoom-in-95 duration-150 select-none">
                    {/* Calendar Header */}
                    <div className="flex items-center justify-between mb-3">
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarViewDate((prev) => prev.subtract(1, "month"))
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 cursor-pointer transition"
                        title="เดือนก่อนหน้า"
                      >
                        <FiChevronLeft className="h-4 w-4" />
                      </button>

                      <div className="flex items-center gap-1.5">
                        {/* Month selector */}
                        <select
                          value={calendarViewDate.month()}
                          onChange={(e) =>
                            setCalendarViewDate(
                              calendarViewDate.month(Number(e.target.value))
                            )
                          }
                          className="rounded-lg border border-transparent bg-transparent py-1 px-1.5 text-sm font-bold text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer focus:outline-none"
                        >
                          {[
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
                          ].map((m, idx) => (
                            <option key={m} value={idx} className="dark:bg-gray-800">
                              {m}
                            </option>
                          ))}
                        </select>

                        {/* Year selector (Buddhist Era) */}
                        <select
                          value={calendarViewDate.year()}
                          onChange={(e) =>
                            setCalendarViewDate(
                              calendarViewDate.year(Number(e.target.value))
                            )
                          }
                          className="rounded-lg border border-transparent bg-transparent py-1 px-1.5 text-sm font-bold text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer focus:outline-none font-mono"
                        >
                          {Array.from(
                            { length: 12 },
                            (_, i) => dayjs().year() - 3 + i
                          ).map((y) => (
                            <option key={y} value={y} className="dark:bg-gray-800">
                              {y + 543}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setCalendarViewDate((prev) => prev.add(1, "month"))
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 cursor-pointer transition"
                        title="เดือนถัดไป"
                      >
                        <FiChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Weekday Names */}
                    <div className="grid grid-cols-7 gap-1 mb-2">
                      {["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"].map((d, i) => (
                        <div
                          key={d}
                          className={`text-center text-xs font-semibold py-1 ${i === 0
                            ? "text-red-500"
                            : i === 6
                              ? "text-blue-500"
                              : "text-gray-500 dark:text-gray-400"
                            }`}
                        >
                          {d}
                        </div>
                      ))}
                    </div>

                    {/* Days Grid */}
                    <div className="grid grid-cols-7 gap-1">
                      {(() => {
                        const startOfMonth = calendarViewDate.startOf("month");
                        const endOfMonth = calendarViewDate.endOf("month");
                        const startDay = startOfMonth.day();
                        const daysInMonth = endOfMonth.date();

                        const prevMonth = calendarViewDate.subtract(1, "month");
                        const prevMonthEnd = prevMonth.endOf("month").date();
                        const days = [];

                        for (let i = startDay - 1; i >= 0; i--) {
                          const d = prevMonthEnd - i;
                          const iso = prevMonth.date(d).format("YYYY-MM-DD");
                          days.push(
                            <button
                              key={`prev-${d}`}
                              type="button"
                              onClick={() => {
                                setTargetDate(iso);
                                setIsCalendarOpen(false);
                              }}
                              className="flex h-8 w-8 mx-auto items-center justify-center rounded-lg text-xs font-mono text-gray-300 dark:text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/40 cursor-pointer transition"
                            >
                              {d}
                            </button>
                          );
                        }

                        for (let d = 1; d <= daysInMonth; d++) {
                          const iso = calendarViewDate.date(d).format("YYYY-MM-DD");
                          const isSelected = iso === targetDate;
                          const isToday = iso === dayjs().format("YYYY-MM-DD");

                          days.push(
                            <button
                              key={`cur-${d}`}
                              type="button"
                              onClick={() => {
                                setTargetDate(iso);
                                setIsCalendarOpen(false);
                              }}
                              className={`flex h-8 w-8 mx-auto items-center justify-center rounded-lg text-xs font-mono transition cursor-pointer ${isSelected
                                ? "bg-blue-600 text-white font-bold shadow-xs hover:bg-blue-700"
                                : isToday
                                  ? "border border-blue-400 font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                                  : "text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                                }`}
                            >
                              {d}
                            </button>
                          );
                        }

                        const totalCells = startDay + daysInMonth <= 35 ? 35 : 42;
                        const nextMonth = calendarViewDate.add(1, "month");
                        const nextCount = totalCells - (startDay + daysInMonth);

                        for (let d = 1; d <= nextCount; d++) {
                          const iso = nextMonth.date(d).format("YYYY-MM-DD");
                          days.push(
                            <button
                              key={`next-${d}`}
                              type="button"
                              onClick={() => {
                                setTargetDate(iso);
                                setIsCalendarOpen(false);
                              }}
                              className="flex h-8 w-8 mx-auto items-center justify-center rounded-lg text-xs font-mono text-gray-300 dark:text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/40 cursor-pointer transition"
                            >
                              {d}
                            </button>
                          );
                        }

                        return days;
                      })()}
                    </div>

                    {/* Calendar Footer: Today Shortcut */}
                    <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
                      <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                        ปี พ.ศ. {calendarViewDate.year() + 543}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const todayIso = dayjs().format("YYYY-MM-DD");
                          setTargetDate(todayIso);
                          setCalendarViewDate(dayjs());
                          setIsCalendarOpen(false);
                        }}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline px-2 py-1 rounded cursor-pointer"
                      >
                        วันนี้
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  หน่วยงาน: {agencyDisplay}
                </label>
                <div className="w-full">
                  <ConfigProvider
                    theme={{
                      components: {
                        Select: {
                          controlHeight: 38,
                          borderRadius: 8,
                          fontSize: 14,
                        },
                      },
                    }}
                  >
                    <Select
                      showSearch
                      allowClear
                      loading={loadingAgencies || loadingPoPermission}
                      placeholder="กรุณาเลือกหน่วยงาน / Agency (ถ้ามี)"
                      value={agency || undefined}
                      onChange={(val, opt: any) => {
                        setAgency(val || "");
                        setSelectedAgencyRaw(opt?.raw || null);
                      }}
                      filterOption={(input, option) =>
                        String(option?.label ?? "")
                          .toLowerCase()
                          .includes(input.toLowerCase())
                      }
                      options={filteredAgencyOptions}
                      className="w-full"
                    />
                  </ConfigProvider>
                </div>
              </div>
            </div>

            {/* Column 3: ฝ่าย/แผนก */}
            <div className="md:col-span-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  ฝ่าย: {divisionDisplay}
                </label>
                <div className="w-full">
                  <ConfigProvider
                    theme={{
                      components: {
                        Select: {
                          controlHeight: 38,
                          borderRadius: 8,
                          fontSize: 14,
                          colorBorder: "#d1d5db",
                          colorPrimaryHover: "#3b82f6",
                          colorPrimary: "#2563eb",
                        },
                      },
                    }}
                  >
                    <Select
                      showSearch
                      allowClear
                      loading={loadingDepartments || loadingPoPermission}
                      value={department || undefined}
                      onChange={(val, opt: any) => {
                        console.log("selectedCompany ===> ", selectedCompany)
                        setDepartment(val || "");
                        setSelectedDepartmentRaw(opt?.raw || null);
                      }}
                      placeholder="-- ค้นหาหรือเลือกแผนก --"
                      optionFilterProp="label"
                      filterOption={(input, option) =>
                        (option?.label ?? "")
                          .toString()
                          .toLowerCase()
                          .includes(input.toLowerCase().trim())
                      }
                      options={filteredDepartmentOptions}
                      className="w-full text-sm"
                    />
                  </ConfigProvider>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Card 2: รายการสินค้าที่จัดซื้อ + ตาราง */}
        <div className="rounded-xl border border-gray-200/90 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-800 overflow-hidden mb-6">
          {/* Card 2 Header */}
          <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-gray-700">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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

              {/* Center: ประเภทการซื้อ & รายการแจ้งซ่อม (ย้ายมาไว้ด้านบน) */}
              <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                    ประเภทการซื้อ:
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800 shadow-2xs">
                    <span className="h-2 w-2 rounded-full bg-sky-500" />
                    <span>{purchaseReasonDisplay}</span>
                  </span>
                </div>

                {repairTicketDisplay && (
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-gray-700 dark:text-gray-300">
                      <FiTool className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
                      <span>รายการแจ้งซ่อม:</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 shadow-2xs">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span className="font-mono">{repairTicketDisplay}</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Right: ปุ่มเพิ่มรายการสินค้า (สีส้ม/เหลืองเด่นชัดตามภาพต้นแบบ) */}
              <button
                type="button"
                onClick={() => handleOpenItemModal()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#f59e0b] hover:bg-[#d97706] text-white px-5 py-2.5 text-sm font-semibold shadow-xs transition active:scale-98 cursor-pointer shrink-0"
              >
                <FiPlus className="h-4 w-4 stroke-[3]" />
                <span>เพิ่มรายการสินค้า</span>
              </button>
            </div>
          </div>

          {/* Ant Design Table Container */}
          <div className="overflow-x-auto">
            <ConfigProvider
              theme={{
                components: {
                  Table: {
                    headerBg: "#1e293b",
                    headerColor: "#f1f5f9",
                    headerSplitColor: "rgba(255, 255, 255, 0.12)",
                    rowHoverBg: "rgba(239, 246, 255, 0.6)",
                    borderColor: "#f1f5f9",
                    cellPaddingBlock: 12,
                    cellPaddingInline: 14,
                    fontSize: 13,
                  },
                },
              }}
            >
              <Table<PurchaseOrderItem>
                columns={columns}
                dataSource={items}
                rowKey="id"
                pagination={false}
                scroll={{ x: 1200 }}
                locale={{
                  emptyText: (
                    <div className="flex flex-col items-center justify-center py-16 space-y-2">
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
                  ),
                }}
              />
            </ConfigProvider>
          </div>

          {/* Subtotal & Footer Bar when items exist */}
          {items.length > 0 && (
            <div className="bg-slate-50/90 dark:bg-slate-800/90 px-6 py-4 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>
                  รวมรายการสินค้าทั้งสิ้น{" "}
                  <strong className="text-slate-700 dark:text-slate-200 font-mono text-sm font-bold">
                    {items.length}
                  </strong>{" "}
                  รายการ
                </span>
              </div>
              <div className="flex items-center gap-4 bg-white dark:bg-slate-900 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  ยอดรวมทั้งสิ้น:
                </span>
                <div className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400 tracking-tight">
                  {subtotal.toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="text-xs font-semibold font-sans text-slate-500 dark:text-slate-400">
                    บาท
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Payment Terms, Payment Method, Remark & Price Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mb-6">
          {/* Left Column (col-span-8): Terms, Method, Remark & Quotation */}
          <div className="lg:col-span-8 space-y-4">
            {/* Card A: กำหนดงวดชำระเงิน */}
            <div className="rounded-xl border border-gray-200/90 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-800 transition">
              <div className="font-bold text-[#1e293b] dark:text-slate-100 mb-4 flex items-center gap-2 text-sm sm:text-base border-b border-gray-100 dark:border-gray-700/60 pb-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <FiCreditCard className="h-4 w-4" />
                </div>
                <span>กำหนดงวดชำระเงิน</span>
              </div>

              <div className="space-y-4">
                {/* จ่ายล่วงหน้า */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <Checkbox
                    checked={isAdvance}
                    onChange={(e) => handleAdvanceToggle(e.target.checked)}
                    className="text-sm font-semibold text-gray-800 dark:text-gray-200"
                  >
                    จ่ายล่วงหน้า
                  </Checkbox>

                  {isAdvance && (
                    <div className="flex items-center gap-2 flex-wrap pl-6 sm:pl-0">
                      <Input
                        suffix="%"
                        style={{ width: 100 }}
                        value={advancePercent}
                        placeholder="0.00"
                        onChange={(e) => handleAdvancePercentChange(e.target.value)}
                        className="rounded-lg text-sm"
                      />
                      <Input
                        suffix="บาท"
                        style={{ width: 160 }}
                        value={advanceAmount}
                        placeholder="0.00"
                        onChange={(e) => handleAdvanceAmountChange(e.target.value)}
                        className="rounded-lg text-sm font-mono font-medium"
                      />
                    </div>
                  )}
                </div>

                {/* แบ่งชำระเป็นงวด */}
                <div className="space-y-3 pt-1 border-t border-gray-100 dark:border-gray-700/50">
                  <div className="flex items-center gap-3 flex-wrap">
                    <Checkbox
                      checked={isInstallment}
                      onChange={(e) => handleInstallmentToggle(e.target.checked)}
                      className="text-sm font-semibold text-gray-800 dark:text-gray-200"
                    >
                      แบ่งชำระเป็นงวด
                    </Checkbox>

                    {isInstallment && (
                      <div className="flex items-center gap-2 pl-6 sm:pl-0">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          จำนวนงวด:
                        </span>
                        <Input
                          inputMode="numeric"
                          maxLength={2}
                          style={{ width: 75 }}
                          value={installmentCount > 0 ? String(installmentCount) : ""}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw !== "" && !/^\d+$/.test(raw)) return;
                            handleInstallmentCountChange(
                              raw === "" ? null : Number(raw)
                            );
                          }}
                          placeholder="0"
                          className="rounded-lg"
                        />
                      </div>
                    )}
                  </div>

                  {/* Installment Rows */}
                  {isInstallment && installments.length > 0 && (
                    <div className="mt-3 pl-6 sm:pl-7 space-y-2.5 max-h-64 overflow-y-auto pr-1">
                      {installments.map((inst, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-3 bg-slate-50/70 dark:bg-slate-700/30 p-2 rounded-lg border border-slate-100 dark:border-slate-700/60 text-xs"
                        >
                          <span className="w-16 font-semibold text-gray-700 dark:text-gray-300 shrink-0">
                            งวดที่ {idx + 1}
                          </span>
                          <Input
                            suffix="%"
                            style={{ width: 85 }}
                            value={inst.percent}
                            placeholder="0"
                            onChange={(e) =>
                              handleInstallmentPercentChange(idx, e.target.value)
                            }
                            className="rounded-lg text-xs"
                          />
                          <Input
                            suffix="บาท"
                            className="flex-1 rounded-lg text-xs font-mono"
                            value={inst.amount}
                            placeholder="0.00"
                            onChange={(e) =>
                              handleInstallmentAmountChange(idx, e.target.value)
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Card B: วิธีการชำระ */}
            <div className="rounded-xl border border-gray-200/90 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-800 transition">
              <div className="font-bold text-[#1e293b] dark:text-slate-100 mb-3.5 flex items-center gap-2 text-sm sm:text-base border-b border-gray-100 dark:border-gray-700/60 pb-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <FiDollarSign className="h-4 w-4" />
                </div>
                <span>วิธีการชำระ</span>
              </div>

              <Radio.Group
                onChange={(e) => setPaymentMethod(e.target.value)}
                value={paymentMethod}
                className="mb-3.5"
              >
                <Radio value="transfer" className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  เงินโอน
                </Radio>
                <Radio value="bill-payment" className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Bill Payment
                </Radio>
              </Radio.Group>

              {paymentMethod === "transfer" && (
                <div className="mt-2 bg-slate-50 dark:bg-slate-700/40 p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 dark:text-slate-400 block mb-0.5">
                      เลขบัญชี:
                    </span>
                    <strong className="font-mono text-sm text-gray-900 dark:text-white font-bold">
                      {items[0]?.supplierObj?.bankAcctNumber || "="}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-400 block mb-0.5">
                      ธนาคาร:
                    </span>
                    <strong className="text-gray-800 dark:text-gray-200 font-semibold leading-tight block">
                      {items[0]?.supplierObj?.bankName || "-"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-400 block mb-0.5">
                      สาขา:
                    </span>
                    <strong className="text-gray-800 dark:text-gray-200 font-semibold leading-tight block">
                      {items[0]?.supplierObj?.bankBranch || "-"}
                    </strong>
                  </div>
                </div>
              )}

              {paymentMethod === "bill-payment" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Com Code
                    </label>
                    <Input
                      placeholder="Com Code"
                      value={billPayment.comCode}
                      onChange={(e) => handleBillPaymentChange("comCode", e.target.value)}
                      className="rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Ref 1
                    </label>
                    <Input
                      placeholder="Ref 1"
                      value={billPayment.ref1}
                      onChange={(e) => handleBillPaymentChange("ref1", e.target.value)}
                      className="rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Ref 2
                    </label>
                    <Input
                      placeholder="Ref 2"
                      value={billPayment.ref2}
                      onChange={(e) => handleBillPaymentChange("ref2", e.target.value)}
                      className="rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Ref 3
                    </label>
                    <Input
                      placeholder="Ref 3"
                      value={billPayment.ref3}
                      onChange={(e) => handleBillPaymentChange("ref3", e.target.value)}
                      className="rounded-lg text-sm"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Card C: หมายเหตุใบจัดซื้อ (PO) & แนบใบเสนอราคา */}
            <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-xs dark:border-gray-800 dark:bg-gray-800 flex flex-col sm:flex-row gap-3 items-stretch sm:items-start">
              <div className="flex-1">
                <Input.TextArea
                  placeholder="ระบุหมายเหตุใบจัดซื้อ (PO)"
                  rows={2}
                  value={remarkPo}
                  onChange={(e) => setRemarkPo(e.target.value)}
                  className="rounded-lg text-sm"
                />
              </div>

              <div className="shrink-0 flex items-center">
                {quotationFileName ? (
                  <div className="flex items-center gap-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 px-3 py-2 text-xs">
                    <button
                      type="button"
                      onClick={handlePreviewQuotation}
                      className="flex items-center gap-2 text-left hover:opacity-80 transition cursor-pointer"
                      title="คลิกเพื่อดูตัวอย่างไฟล์ PDF"
                    >
                      <FiFile className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="font-medium text-blue-900 dark:text-blue-200 max-w-[150px] truncate underline decoration-blue-400/60 underline-offset-2">
                        {quotationFileName}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-blue-100 dark:bg-blue-900/70 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-200">
                        <FiEye className="h-3 w-3" />
                        <span>ดูไฟล์</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveQuotation}
                      className="text-red-500 hover:text-red-700 p-0.5 cursor-pointer"
                      title="ลบไฟล์"
                    >
                      <FiX className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <Upload
                    beforeUpload={handleBeforeUploadQuotation}
                    showUploadList={false}
                    accept=".pdf"
                  >
                    <button
                      type="button"
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 shadow-2xs transition cursor-pointer"
                    >
                      <FiUploadCloud className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                      <span>แนบใบเสนอราคา (.pdf)</span>
                    </button>
                  </Upload>
                )}
              </div>
            </div>
          </div>

          {/* Right Column (col-span-4): Price Summary Card */}
          <div className="lg:col-span-4">
            <div className="rounded-xl border border-gray-200/90 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-800 space-y-3.5">
              <div className="flex justify-between items-center text-xs sm:text-sm">
                <span className="text-gray-500 dark:text-gray-400 font-medium">
                  ราคาสินค้ารวม:
                </span>
                <span className="font-mono font-bold text-gray-800 dark:text-gray-200">
                  {subtotal.toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="font-sans text-xs font-normal text-gray-500">บาท</span>
                </span>
              </div>

              {/* ส่วนลด (ท้ายบิล) */}
              <div className="flex justify-between items-center text-xs sm:text-sm gap-2">
                <span className="text-gray-700 dark:text-gray-300 font-semibold shrink-0">
                  ส่วนลด (ท้ายบิล):
                </span>
                <Input
                  value={discount}
                  onChange={(e) => handleDiscountChange(e.target.value)}
                  placeholder="0.00"
                  suffix="บาท"
                  style={{ width: 140 }}
                  className="rounded-lg text-right font-mono text-sm"
                />
              </div>

              {discountNum > 0 && (
                <div className="flex justify-between items-center text-xs sm:text-sm text-red-500">
                  <span className="font-medium">ส่วนลดรวม:</span>
                  <span className="font-mono font-bold">
                    -
                    {discountNum.toLocaleString("th-TH", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    <span className="font-sans text-xs font-normal">บาท</span>
                  </span>
                </div>
              )}

              {discountNum > 0 && (
                <div className="flex justify-between items-center text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-medium">ราคาหลังหักส่วนลด:</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">
                    {subtotalAfterDiscount.toLocaleString("th-TH", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    <span className="font-sans text-xs font-normal text-gray-500">บาท</span>
                  </span>
                </div>
              )}

              <div className="pt-1 border-t border-gray-100 dark:border-gray-700">
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  การคิด VAT:
                </div>
                <Radio.Group
                  value={vatMode}
                  onChange={(e) => setVatMode(e.target.value)}
                  className="flex flex-col gap-1.5"
                >
                  <Radio value="none" className="text-xs sm:text-sm text-gray-700 dark:text-gray-200">
                    ไม่คิดภาษีมูลค่าเพิ่ม
                  </Radio>
                  <Radio value="vat7" className="text-xs sm:text-sm text-gray-700 dark:text-gray-200">
                    คิดภาษีมูลค่าเพิ่ม (7%)
                  </Radio>
                </Radio.Group>
              </div>

              <div className="flex justify-between items-center text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                <span className="font-medium">
                  ภาษีมูลค่าเพิ่ม ({vatMode === "vat7" ? "7%" : "0%"}):
                </span>
                <span className="font-mono font-bold text-gray-900 dark:text-white">
                  {vatAmount.toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="font-sans text-xs font-normal text-gray-500">บาท</span>
                </span>
              </div>

              <Divider className="my-2" />

              <div className="flex flex-col items-end pt-1">
                <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                  รวมสุทธิ (ผู้ขายนี้)
                </span>
                <div className="text-2xl font-black font-mono text-[#1e3a5f] dark:text-blue-400 tracking-tight mt-0.5">
                  {grandTotal.toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="text-sm font-sans font-semibold text-gray-500 dark:text-gray-400">
                    บาท
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Bottom Action Bar */}
        <div className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-xs dark:border-gray-800 dark:bg-gray-800">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => router.push("/external-repair-records")}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 cursor-pointer"
            >
              <FiArrowLeft className="h-4 w-4" />
              <span>ย้อนกลับ</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSave}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 px-6 py-2.5 text-sm font-semibold shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                <FiSave className="h-4 w-4" />
                <span>{submitting ? "กำลังบันทึก..." : "บันทึกร่าง"}</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={(e) => handleSubmit(e, false)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 text-sm font-semibold shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                <FiCheckCircle className="h-4 w-4" />
                <span>{submitting ? "กำลังบันทึก..." : "บันทึกและขออนุมัติ"}</span>
              </button>
            </div>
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
        defaultSupplier={isSecondItemOrLater ? firstItemSupplier : null}
        disableSupplier={isSecondItemOrLater}
      />

      {/* MODAL: ตัวอย่างไฟล์ใบเสนอราคา (.pdf) */}
      {isPdfPreviewOpen && pdfPreviewUrl && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={handleClosePdfPreview}
          role="dialog"
          aria-modal="true"
          aria-label="ตัวอย่างไฟล์ใบเสนอราคา PDF"
        >
          <div
            className="flex w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white dark:bg-gray-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700 px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <FiFile className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
                <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                  ใบเสนอราคา: {quotationFileName}
                </h3>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={pdfPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 transition hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <FiExternalLink className="h-3.5 w-3.5" />
                  <span>เปิดในแท็บใหม่</span>
                </a>
                <button
                  type="button"
                  onClick={handleClosePdfPreview}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200 cursor-pointer"
                  aria-label="ปิดหน้าต่าง"
                >
                  <FiX className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="bg-gray-100 dark:bg-gray-950 p-3">
              <iframe
                src={pdfPreviewUrl}
                className="h-[75vh] w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white"
                title="Quotation PDF Preview"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
