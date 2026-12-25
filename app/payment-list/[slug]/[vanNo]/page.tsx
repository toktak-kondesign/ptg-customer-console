"use client";
import LoadingSpinner from "@/components/LoadingSpinner";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  notFound,
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button, Modal } from "antd";
import { PrinterOutlined } from "@ant-design/icons";
import { Clock, Copy, CreditCard, Landmark } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getCompanyBySlug, formatAmount } from "../../data";
import {
  getAuthUser,
  getCustomerInfo,
  isStaffViewMode,
  CUSTOMER_SESSION_CHANGED_EVENT,
} from "@/lib/auth";
import { getVanAccountDtlService } from "@/services/customer/van-account-dtl";
import { getLogPayCustService } from "@/services/customer/log-pay-cust";
import { createPayingBillService } from "@/services/customer/paying-bill";
import { getCustomerWithholdingTaxService } from "@/services/customer/withholding-tax";
import { getStaffViewedCustomerId } from "@/services/approve-link";
import { getEtaxInvoicePdfUrl } from "@/services/customer/e-tax";
import { BANKS } from "@/lib/banks";
import { maskCustomerId } from "@/lib/format";
import { img } from "@/lib/env";
import PayingBillModal from "./PayingBillModal";
import ThaiQrResult from "@/app/my-credit/qrcode/ThaiQrResult";
import { QR_COMPANIES } from "@/lib/qrcode-config";
import { saveGenCashQRCode } from "@/services/customer/qrcode";
import type { GenCashQRCodeResult } from "@/interfaces/qrcode";
import type { LogPayCustRow, VanAccountDtlRow } from "@/interfaces/van-account";
import type {
  PaymentMethodKey,
  PayingBillFormValues,
} from "@/interfaces/paying-bill";

const COMPANY_BY_SLUG: Record<string, string> = {
  ptg: "PTG",
  ptg24: "PTG24",
  ake: "AKET",
  mono: "MONO",
};

function getCustomerField(
  info: Record<string, unknown> | null,
  names: string[],
): string {
  if (!info) return "";
  const keys = Object.keys(info);
  for (const name of names) {
    const key = keys.find((item) => item.toLowerCase() === name.toLowerCase());
    if (key && info[key] !== null && info[key] !== undefined) {
      return String(info[key]).trim();
    }
  }
  return "";
}

function formatVanNumber(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length === 10
    ? `${digits.slice(0, 4)}-${digits.slice(4, 5)}-${digits.slice(5, 9)}-${digits.slice(9)}`
    : value;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  try {
    return new Intl.DateTimeFormat("th-TH", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return String(value);
  }
}

function formatThaiLongDate(value: Date | string | null | undefined): string {
  if (!value) return "-";
  try {
    return new Intl.DateTimeFormat("th-TH", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return "-";
  }
}

function extractLastPayDate(rows: LogPayCustRow[]): string {
  return rows[0]?.Date01 || rows[0]?.Date1 || "";
}

function amountClass(color1: number | null | undefined): string {
  if (color1 === 0) return "text-gray-900";
  if (color1 === 1) return "text-[#619916]";
  if (color1 === 2) return "text-[#dcb802]";
  if (color1 === 3) return "text-red-600";
  if (color1 === 4) return "text-green-600";
  return "text-gray-900";
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isInterestRow(row: VanAccountDtlRow): boolean {
  return (
    row.Description?.trim() === "ดอกเบี้ย" ||
    String(row.HeadNum ?? "").trim() === "0"
  );
}

export default function VanAccountDetailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams<{ slug: string; vanNo: string }>();
  const company = getCompanyBySlug(params.slug);
  const companyCode = COMPANY_BY_SLUG[params.slug];
  const vanNoRaw = decodeURIComponent(params.vanNo || "");
  const vanNoDigits = vanNoRaw.replace(/\D/g, "");
  const isVanAccountNumber =
    /^\d+$/.test(vanNoRaw.trim()) && vanNoDigits.length === 10;
  const vanNoDisplay = isVanAccountNumber
    ? formatVanNumber(vanNoDigits)
    : vanNoRaw;

  const [sessionInfo, setSessionInfo] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [rows, setRows] = useState<VanAccountDtlRow[]>([]);
  const [lastPayDate, setLastPayDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCount, setSelectedCount] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  // เลือกวิธีชำระเงินได้ครั้งละหนึ่งวิธีเท่านั้น
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodKey | null>(
    null,
  );
  const [modalMethod, setModalMethod] = useState<PaymentMethodKey | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [withholdingTax, setWithholdingTax] = useState(0);
  const [withholdingTaxStatus, setWithholdingTaxStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [pdfModal, setPdfModal] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const pdfFrameRef = useRef<HTMLIFrameElement>(null);
  const qrRequestRef = useRef(false);
  const [qrSaving, setQrSaving] = useState(false);
  const [qrPayment, setQrPayment] = useState<{
    result: GenCashQRCodeResult;
    companyName: string;
    custID: string;
    custName: string;
    amount: number;
  } | null>(null);

  // CustID ของบัญชีที่กำลังดู (รองรับการสลับบัญชี) — แยกจาก ResaleID ที่เป็นเลข 13 หลัก
  const accountCustId =
    searchParams.get("custId")?.trim() ||
    (!isVanAccountNumber ? vanNoRaw.trim() : "");

  useEffect(() => {
    if (companyCode !== "AKET") {
      setWithholdingTax(0);
      setWithholdingTaxStatus("idle");
      return;
    }
    if (!accountCustId) {
      setWithholdingTax(0);
      setWithholdingTaxStatus("error");
      return;
    }

    let cancelled = false;
    setWithholdingTaxStatus("loading");
    getCustomerWithholdingTaxService(accountCustId, companyCode).then(
      (result) => {
        if (cancelled) return;
        const row = result.results[0];
        if (result.status === "success" && row) {
          setWithholdingTax(Number(row.WithholdingTax) === 1 ? 1 : 0);
          setWithholdingTaxStatus("success");
        } else {
          setWithholdingTax(0);
          setWithholdingTaxStatus("error");
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [companyCode, accountCustId]);

  useEffect(() => {
    const handleChanged = () => {
      setSessionInfo(getCustomerInfo());
    };
    handleChanged();
    window.addEventListener(CUSTOMER_SESSION_CHANGED_EVENT, handleChanged);
    return () =>
      window.removeEventListener(CUSTOMER_SESSION_CHANGED_EVENT, handleChanged);
  }, []);

  // ลูกค้าที่มีหลายนิติบุคคล — หน้า list ส่ง resaleID ของบัญชีที่คลิกมาด้วยเสมอ
  const resaleParam = searchParams.get("resaleID")?.trim() || "";
  const resaleID =
    resaleParam ||
    getCustomerField(sessionInfo, [
      "ResaleID",
      "resaleID",
      "CUSTID",
      "CustID",
      "custID",
    ]);

  const branchID =
    getCustomerField(sessionInfo, ["THBranchID", "BranchID"]) ||
    rows[0]?.THBranchID ||
    "00000";

  const customerName =
    getCustomerField(sessionInfo, ["CusName", "customerName", "Name"]) ||
    rows[0]?.Name ||
    "-";
  const customerResaleID = resaleID || rows[0]?.ResaleID || "-";
  const customerPhone =
    getCustomerField(sessionInfo, [
      "PhoneNum",
      "phoneNum",
      "Phone",
      "phone",
      "Tel",
      "tel",
    ]) || "-";

  const addressParts = useMemo(() => {
    const parts = [
      getCustomerField(sessionInfo, ["Address1", "address1"]),
      getCustomerField(sessionInfo, ["Address2", "address2"]),
      getCustomerField(sessionInfo, ["Address3", "address3"]),
      getCustomerField(sessionInfo, ["City", "city"]),
      getCustomerField(sessionInfo, ["State", "state"]),
      getCustomerField(sessionInfo, ["Zip", "zip", "ZipCode", "zipCode"]),
    ].filter(Boolean);
    return parts.length ? parts.join(" ") : rows[0]?.Address1 || "-";
  }, [sessionInfo, rows]);

  useEffect(() => {
    if (!companyCode || !resaleID || !vanNoRaw) {
      setRows([]);
      setLastPayDate("");
      setError(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      setError(null);
      const [result, logPayResult] = await Promise.all([
        getVanAccountDtlService(companyCode, resaleID, vanNoRaw),
        getLogPayCustService(companyCode, resaleID, vanNoRaw),
      ]);
      if (cancelled) return;
      setLastPayDate(
        logPayResult.status === "success"
          ? extractLastPayDate(logPayResult.results || [])
          : "",
      );
      if (result.status === "success") {
        //แยกรายการที่เป็นหนี้ค้างชำระ กับเงินสดออกจากกัน 4 = เงินสด
        setRows(
          (result.results || []).filter(
            (row) => Number(row.xSalesType_c) !== 4,
          ),
        );
      } else {
        setRows([]);
        setError(result.error || "ไม่สามารถโหลดรายละเอียดบัญชีได้");
      }
      setIsLoading(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [companyCode, resaleID, vanNoRaw]);

  // รีเซ็ตกลับไปหน้าแรกเมื่อข้อมูลหรือจำนวนรายการต่อหน้าเปลี่ยน
  useEffect(() => {
    setCurrentPage(1);
  }, [rows, pageSize]);

  if (!company) return notFound();

  const totalAmount = rows.reduce(
    (sum, row) => sum + (Number(row.DocInvoiceAmt) || 0),
    0,
  );

  const selectedRows = rows.slice(0, selectedCount);
  const selectedTotal = selectedRows.reduce(
    (sum, row) => sum + (Number(row.DocInvoiceAmt) || 0),
    0,
  );
  const withholdingBaseTotal = selectedRows.reduce(
    (sum, row) =>
      sum + (isInterestRow(row) ? 0 : Number(row.DocInvoiceAmt) || 0),
    0,
  );
  const shouldApplyWithholdingTax =
    companyCode === "AKET" &&
    withholdingTax === 1 &&
    withholdingBaseTotal > 1000;
  const withholdingAmount = shouldApplyWithholdingTax
    ? roundMoney(withholdingBaseTotal * 0.01)
    : 0;
  const payableTotal = shouldApplyWithholdingTax
    ? roundMoney(selectedTotal - withholdingAmount)
    : selectedTotal;
  const paymentSelectionLocked =
    companyCode === "AKET" && withholdingTaxStatus !== "success";

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(currentPage, totalPages);
  const pageStart = (page - 1) * pageSize;
  const pagedRows = rows.slice(pageStart, pageStart + pageSize);
  const firstPageInWindow = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, i) => firstPageInWindow + i,
  );

  const logParams = new URLSearchParams();
  if (lastPayDate) logParams.set("date", lastPayDate);
  if (resaleParam) logParams.set("resaleID", resaleParam);
  const logQuery = logParams.toString();

  // การเลือกจ่ายต้องเรียงจากลำดับที่ 1 ถึงลำดับที่คลิกเสมอ
  const toggleRow = (index: number) => {
    setSelectedCount((prev) => (prev === index + 1 ? index : index + 1));
  };

  const selectAll = () => {
    setSelectedCount(rows.length);
  };

  const clearSelection = () => {
    setSelectedCount(0);
  };

  // เลือกได้ครั้งละตัว — คลิกซ้ำที่ตัวเดิมคือยกเลิก
  const togglePaymentMethod = (key: PaymentMethodKey) => {
    if (selectedMethod === key) {
      setSelectedMethod(null);
      return;
    }
    if (selectedCount === 0) {
      setSaveError("กรุณาเลือกรายการที่ต้องการชำระก่อน");
      return;
    }
    setSelectedMethod(key);
    setSaveError(null);
    setModalMethod(key);
  };

  const handleGenerateThaiQr = async () => {
    if (qrRequestRef.current || isSaving || isLoading || paymentSelectionLocked)
      return;
    if (
      selectedCount === 0 ||
      !Number.isFinite(payableTotal) ||
      payableTotal <= 0
    ) {
      setSaveError("กรุณาเลือกรายการที่ต้องการชำระที่มียอดมากกว่า 0 บาท");
      return;
    }
    if (!accountCustId) {
      setSaveError("ไม่พบรหัสลูกค้าของบัญชีที่เลือก กรุณาโหลดข้อมูลใหม่");
      return;
    }
    const qrCompany = QR_COMPANIES.find((item) => item.code === companyCode);
    const user = getAuthUser();
    const empCode =
      user?.UserType === "EMP" || isStaffViewMode()
        ? accountCustId
        : (user?.custID?.trim() ?? "");
    if (!qrCompany || !empCode) {
      setSaveError(
        "ไม่พบข้อมูลบริษัทหรือผู้ทำรายการ ไม่สามารถสร้าง QR Code ได้",
      );
      return;
    }
    const payment = {
      companyName: qrCompany.name,
      custID: accountCustId,
      custName: customerName,
      amount: payableTotal,
    };
    qrRequestRef.current = true;
    setQrSaving(true);
    setSaveError(null);
    setSelectedMethod(null);
    try {
      const result = await saveGenCashQRCode({
        Company: qrCompany.code,
        StateTaxID: qrCompany.taxId,
        CustID: payment.custID,
        Amount: payment.amount.toFixed(2),
        TypeQRCode: "905",
        SaleType: "2",
        EmpCode: empCode,
      });
      setQrPayment({ ...payment, result });
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "ไม่สามารถสร้าง QR Code ได้",
      );
    } finally {
      qrRequestRef.current = false;
      setQrSaving(false);
    }
  };

  const copyVanNumber = async () => {
    if (!vanNoDigits) return;
    try {
      await navigator.clipboard.writeText(vanNoDigits);
    } catch {}
  };

  const handlePrintPdf = () => {
    const frame = pdfFrameRef.current;
    try {
      frame?.contentWindow?.focus();
      frame?.contentWindow?.print();
    } catch {
      if (pdfModal) window.open(pdfModal.url, "_blank");
    }
  };

  const closeModal = () => {
    if (isSaving) return;
    setModalMethod(null);
    setSelectedMethod(null);
    setSaveError(null);
  };

  const handleSubmitPayingBill = async (values: PayingBillFormValues) => {
    if (!modalMethod || !companyCode) return;
    const user = getAuthUser();
    const username = user?.username ?? "";
    const staffViewedCustomerId = getStaffViewedCustomerId();
    const recordChequeReceipt =
      modalMethod.startsWith("cheque") && Boolean(staffViewedCustomerId);
    if (!accountCustId) {
      setSaveError("ไม่พบรหัสลูกค้าของบัญชีที่เลือก กรุณาโหลดข้อมูลใหม่");
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    const result = await createPayingBillService({
      method: modalMethod,
      company: companyCode,
      custId13: resaleID,
      custId: accountCustId,
      branchId: branchID,
      vanNo: isVanAccountNumber ? vanNoDigits : "0000000",
      userCreate: username,
      userType: user?.UserType,
      receiptPerson: recordChequeReceipt
        ? user?.personName?.trim() || ""
        : undefined,
      staffViewedCustomerId: recordChequeReceipt
        ? staffViewedCustomerId
        : undefined,
      ...values,
    });
    setIsSaving(false);

    if (!result.success || !result.data?.runno) {
      setSaveError(result.error ?? "บันทึกข้อมูลไม่สำเร็จ");
      return;
    }

    setModalMethod(null);
    router.push(
      `/payment-list/${params.slug}/${encodeURIComponent(params.vanNo)}/paying-bill/${modalMethod}/${encodeURIComponent(result.data.runno)}/`,
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Header />
      <main className="flex-1 py-4 sm:py-8">
        <div className="max-w-[90%] mx-auto px-2 sm:px-6">
          <p className="text-xs sm:text-sm mb-4 sm:mb-6">
            <Link href="/" className="text-gray-500 hover:text-gray-700">
              หน้าหลัก
            </Link>
            <span className="text-gray-400 mx-2">|</span>
            <Link
              href="/payment-list"
              className="text-gray-500 hover:text-gray-700"
            >
              รายการชำระเงิน
            </Link>
            <span className="text-gray-400 mx-2">|</span>
            <Link
              href={`/payment-list/${params.slug}`}
              className="text-gray-500 hover:text-gray-700"
            >
              {company.shortName}
            </Link>
            <span className="text-gray-400 mx-2">|</span>
            <span className="text-blue-600 font-medium">{vanNoDisplay}</span>
          </p>

          <section className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-sm mb-6">
            <p className="text-base text-gray-500 mb-1">ข้อมูลลูกค้า</p>
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
              <div className="flex-1">
                <h2 className="text-2xl sm:text-3xl text-gray-900 tracking-wide">
                  CUSTOMER INFORMATION
                </h2>
                <dl className="mt-3 space-y-1 text-sm">
                  <div className="flex gap-2">
                    <dt className="text-gray-500 shrink-0">รหัสลูกค้า :</dt>
                    <dd className="border-b text-gray-800">
                      {maskCustomerId(customerResaleID)} : {customerName}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-gray-500 shrink-0">ที่อยู่ :</dt>
                    <dd className="border-b text-gray-800">{addressParts}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-gray-500 shrink-0">โทรศัพท์ :</dt>
                    <dd className="border-b text-gray-800">{customerPhone}</dd>
                  </div>
                </dl>
              </div>

              <div className="flex flex-col items-start lg:items-end gap-5 shrink-0">
                <div className="relative w-28 h-16">
                  <Image
                    src={company.logo}
                    alt={company.name}
                    fill
                    sizes="112px"
                    className="object-contain"
                  />
                </div>
                <div className="text-left lg:text-right">
                  <p className="text-xs text-gray-500">
                    ยอดค้างชำระทั้งสิ้น{" "}
                    <span className="text-gray-400">(Total Amount)</span>
                  </p>
                  <p className="text-2xl sm:text-3xl font-bold text-blue-700 mt-1">
                    {formatAmount(totalAmount)}{" "}
                    <span className="text-sm font-normal">บาท</span>
                  </p>
                  <p className="text-xs text-blue-500 mt-1">
                    ข้อมูล ณ วันที่ {formatThaiLongDate(new Date())} น.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {!resaleID && (
            <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700">
              ไม่พบ ResaleID ในข้อมูลลูกค้า กรุณาเข้าสู่ระบบใหม่
            </p>
          )}
          {isLoading && (
            <p className="mb-4 text-sm text-gray-500">
              <LoadingSpinner label="กำลังโหลดรายละเอียดบัญชี" />
            </p>
          )}
          {error && (
            <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <section className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-6">
            <h3 className="font-bold text-gray-900 py-2 px-5 bg-[#19368f] text-white">
              รายละเอียดบัญชีเลขที่ {vanNoDisplay}
            </h3>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 sm:px-6 py-4 border-b border-gray-200">
              <label className="flex items-center gap-2">
                แสดง
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="border border-gray-300 rounded-lg px-2 py-1 bg-white"
                >
                  {[10, 20, 50, 100].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                รายการต่อหน้า
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/payment-list/${params.slug}/${encodeURIComponent(params.vanNo)}/payment-log${logQuery ? `?${logQuery}` : ""}`}
                  className="flex items-center gap-2 text-gray-600 bg-emerald-100 px-3 py-1 rounded-lg hover:bg-emerald-200 transition"
                >
                  <img
                    src={img("/images/payment-method.png")}
                    alt="payment method"
                    className="w-5 h-5"
                  />
                  วันที่ชำระครั้งล่าสุด{" "}
                  {lastPayDate ? formatThaiLongDate(lastPayDate) : "-"}
                </Link>
                <button
                  type="button"
                  onClick={selectAll}
                  className="px-4 py-1.5 text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition"
                >
                  เลือกทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="px-4 py-1.5 text-sm font-medium text-gray-700 bg-orange-100 hover:bg-orange-200 rounded-lg transition"
                >
                  ยกเลิก
                </button>
              </div>
            </div>

            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm whitespace-nowrap">
                <thead className="bg-gray-200 text-gray-700">
                  <tr>
                    <th className="text-center font-semibold px-4 py-3 w-14">
                      เลือก
                    </th>
                    <th className="text-left font-semibold px-4 py-3 w-14">
                      ลำดับ
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      เลขที่บิล/เลขที่เอกสาร
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      วันที่ซื้อ
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      ครบกำหนดชำระ
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      ประเภทสินค้า
                    </th>
                    <th className="text-left font-semibold px-4 py-3">
                      หน้างาน
                    </th>
                    <th className="text-right font-semibold px-4 py-3 sticky right-32 z-10 bg-gray-200 w-32">
                      จำนวนเงิน
                    </th>
                    <th className="text-left font-semibold px-4 py-3 sticky right-0 z-10 bg-gray-200 w-32">
                      หมายเหตุ
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pagedRows.map((row, localIndex) => {
                    const index = pageStart + localIndex;
                    const color = amountClass(row.Color1);
                    const checked = index < selectedCount;
                    const legal = row.Legalnumber?.trim() || "";
                    const etaxUrl = row.xIsPDFFile_c
                      ? getEtaxInvoicePdfUrl(
                          row.Company || companyCode || "",
                          row.InvoiceDate,
                          legal,
                        )
                      : "";
                    return (
                      <tr
                        key={`${index}-${row.Legalnumber ?? row.HeadNum ?? ""}`}
                        className="group hover:bg-gray-50"
                      >
                        <td className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRow(index)}
                            className="w-5 h-5 accent-green-600 cursor-pointer"
                          />
                        </td>
                        <td className={`px-4 py-3 ${color} font-medium`}>
                          {index + 1}.
                        </td>
                        <td className={`px-4 py-3 ${color} font-medium`}>
                          {etaxUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPdfModal({ url: etaxUrl, title: legal })
                              }
                              title="เปิดใบกำกับภาษี"
                              className="underline decoration-dotted underline-offset-2 hover:text-blue-700"
                            >
                              {legal}
                            </button>
                          ) : (
                            legal || "-"
                          )}
                        </td>
                        <td className={`px-4 py-3 ${color}`}>
                          {formatDate(row.InvoiceDate)}
                        </td>
                        <td className={`px-4 py-3 ${color}`}>
                          {formatDate(row.DueDate)}
                        </td>
                        <td className={`px-4 py-3 ${color}`}>
                          {row.Description?.trim() || "-"}
                        </td>
                        <td className={`px-4 py-3 ${color}`}>
                          {row.Address1?.trim() || "-"}
                        </td>
                        <td
                          className={`px-4 py-3 text-right ${color} font-medium sticky right-32 z-10 bg-white group-hover:bg-gray-50`}
                        >
                          {formatAmount(Number(row.DocInvoiceAmt) || 0)}
                        </td>
                        <td
                          className={`px-4 py-3 ${color} sticky right-0 z-10 bg-white group-hover:bg-gray-50`}
                        >
                          {row.CustID?.trim() || "-"}
                        </td>
                      </tr>
                    );
                  })}
                  {!isLoading && rows.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-6 py-8 text-center text-gray-400"
                      >
                        ไม่พบรายการบัญชี
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* หน้าจอเล็ก: แสดงรายการเป็นการ์ดแทนตาราง */}
            <div className="lg:hidden divide-y divide-gray-100">
              {pagedRows.map((row, localIndex) => {
                const index = pageStart + localIndex;
                const color = amountClass(row.Color1);
                const checked = index < selectedCount;
                const legal = row.Legalnumber?.trim() || "";
                const etaxUrl = row.xIsPDFFile_c
                  ? getEtaxInvoicePdfUrl(
                      row.Company || companyCode || "",
                      row.InvoiceDate,
                      legal,
                    )
                  : "";
                return (
                  <div
                    key={`${index}-${row.Legalnumber ?? row.HeadNum ?? ""}`}
                    onClick={() => toggleRow(index)}
                    className={`flex items-start gap-3 px-4 py-3 cursor-pointer ${
                      checked ? "bg-green-50" : "active:bg-gray-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleRow(index)}
                      className="mt-1 w-5 h-5 shrink-0 accent-green-600 cursor-pointer"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className={`${color} font-medium text-sm`}>
                          {index + 1}.{" "}
                          {etaxUrl ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPdfModal({ url: etaxUrl, title: legal });
                              }}
                              title="เปิดใบกำกับภาษี"
                              className="underline decoration-dotted underline-offset-2 hover:text-blue-700"
                            >
                              {legal}
                            </button>
                          ) : (
                            legal || "-"
                          )}
                        </p>
                        <p
                          className={`${color} font-semibold whitespace-nowrap`}
                        >
                          {formatAmount(Number(row.DocInvoiceAmt) || 0)}
                        </p>
                      </div>
                      <dl className={`mt-1 space-y-0.5 text-xs ${color}`}>
                        <div className="flex gap-1.5">
                          <dt className="text-gray-400 shrink-0">
                            วันที่ซื้อ :
                          </dt>
                          <dd>{formatDate(row.InvoiceDate)}</dd>
                        </div>
                        <div className="flex gap-1.5">
                          <dt className="text-gray-400 shrink-0">
                            ครบกำหนดชำระ :
                          </dt>
                          <dd>{formatDate(row.DueDate)}</dd>
                        </div>
                        <div className="flex gap-1.5">
                          <dt className="text-gray-400 shrink-0">
                            ประเภทสินค้า :
                          </dt>
                          <dd className="break-words">
                            {row.Description?.trim() || "-"}
                          </dd>
                        </div>
                        <div className="flex gap-1.5">
                          <dt className="text-gray-400 shrink-0">หน้างาน :</dt>
                          <dd className="break-words">
                            {row.Address1?.trim() || "-"}
                          </dd>
                        </div>
                        <div className="flex gap-1.5">
                          <dt className="text-gray-400 shrink-0">หมายเหตุ :</dt>
                          <dd className="break-words">
                            {row.CustID?.trim() || "-"}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                );
              })}
              {!isLoading && rows.length === 0 && (
                <p className="px-6 py-8 text-center text-sm text-gray-400">
                  ไม่พบรายการบัญชี
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 sm:px-6 py-3 border-t border-gray-200 text-sm text-gray-600">
              <label className="flex items-center gap-2">
                แสดง
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="border border-gray-300 rounded-lg px-2 py-1 bg-white"
                >
                  {[10, 20, 50, 100].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                รายการต่อหน้า
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  {rows.length === 0 ? 0 : pageStart + 1}-
                  {Math.min(pageStart + pageSize, rows.length)} จาก{" "}
                  {rows.length} รายการ
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage(page - 1)}
                  disabled={page <= 1}
                  className="px-3 py-1 rounded-lg border border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100"
                >
                  ก่อนหน้า
                </button>
                {pageNumbers.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCurrentPage(num)}
                    className={`w-8 h-8 rounded-lg border ${
                      num === page
                        ? "bg-blue-600 text-white border-blue-600"
                        : "border-gray-300 hover:bg-gray-100"
                    }`}
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCurrentPage(page + 1)}
                  disabled={page >= totalPages}
                  className="px-3 py-1 rounded-lg border border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100"
                >
                  ถัดไป
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-4 px-4 sm:px-6 py-4 border-t border-gray-200 bg-white">
              <div className="text-right text-sm text-gray-600">
                <p className="text-xs text-gray-400">
                  *** รายการที่ระบุปลายทางถูกต้องเรียบร้อย ***
                </p>
                <p>
                  จำนวนรายการที่ต้องการจ่าย :{" "}
                  <span className="text-red-600 font-bold text-lg">
                    {selectedCount}
                  </span>{" "}
                  รายการ
                </p>
                <p>
                  จำนวนเงิน :{" "}
                  <span className="text-red-600 font-bold text-lg">
                    {formatAmount(selectedTotal)}
                  </span>{" "}
                  บาท
                </p>
                {shouldApplyWithholdingTax && (
                  <>
                    <p>
                      หัก ณ ที่จ่าย 1% :{" "}
                      <span className="text-red-600 font-bold text-lg">
                        {formatAmount(withholdingAmount)}
                      </span>{" "}
                      บาท
                    </p>
                    <p>
                      ยอดชำระสุทธิ :{" "}
                      <span className="text-red-600 font-bold text-lg">
                        {formatAmount(payableTotal)}
                      </span>{" "}
                      บาท
                    </p>
                  </>
                )}
              </div>
            </div>
          </section>

          {companyCode === "AKET" && withholdingTaxStatus === "loading" && (
            <div className="mb-4 flex justify-end">
              <LoadingSpinner
                size={32}
                label="กำลังตรวจสอบเงื่อนไขหัก ณ ที่จ่าย"
              />
            </div>
          )}
          {companyCode === "AKET" && withholdingTaxStatus === "error" && (
            <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              ไม่สามารถตรวจสอบเงื่อนไขหัก ณ ที่จ่ายได้ กรุณาโหลดหน้าใหม่
            </p>
          )}

          {saveError && (
            <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
              {saveError}
            </p>
          )}
          <section className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-2 text-gray-800">
                <Landmark className="h-5 w-5 text-[#2F6FED]" />
                <h4 className="font-semibold">
                  เลือกวิธีชำระเงินวงเงิน โอน ผ่าน VAN
                </h4>
              </div>

              <label
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 transition ${
                  selectedMethod === "van"
                    ? "border-[#2F6FED] bg-blue-50"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                } ${paymentSelectionLocked ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}
              >
                <input
                  type="checkbox"
                  checked={selectedMethod === "van"}
                  onChange={() => togglePaymentMethod("van")}
                  disabled={paymentSelectionLocked}
                  className="w-5 h-5 accent-[#2F6FED]"
                />
                <div className="flex flex-1 items-center justify-between gap-3">
                  <span className="text-sm leading-6 text-gray-700">
                    จ่ายโดยวิธีการโอน ผ่านระบบ VAN
                  </span>
                  <img
                    src={img("/images/UOB-logo.png")}
                    alt="UOB"
                    className="h-8 w-auto object-contain"
                  />
                </div>
              </label>

              <div className="mt-4 flex items-center justify-between rounded-lg bg-gray-100 px-4 py-3 text-sm text-gray-700">
                <span>
                  เลขที่บัญชี :{" "}
                  <span className="font-semibold text-lg">
                    {vanNoDigits || "-"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={copyVanNumber}
                  disabled={!vanNoDigits}
                  className="text-gray-500 transition hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="คัดลอกเลขที่บัญชี"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-2 text-gray-800">
                <CreditCard className="h-5 w-5 text-[#2F6FED]" />
                <h4 className="font-semibold">การชำระเงินโอน/เดบิต</h4>
              </div>

              <div className="mb-6 grid grid-cols-6 gap-x-2 gap-y-3">
                {BANKS.map((bank) => (
                  <div
                    key={bank.code}
                    className="relative h-9 w-9"
                    title={bank.name}
                  >
                    {bank.logo ? (
                      <Image
                        src={img(`/images/bank_acc_img/${bank.logo}`)}
                        alt={bank.name}
                        fill
                        sizes="36px"
                        className="object-contain"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-md border border-gray-200 bg-gray-100 text-[10px] font-medium text-gray-600">
                        {bank.code}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedMethod === "bank"}
                    onChange={() => togglePaymentMethod("bank")}
                    disabled={paymentSelectionLocked}
                    className="w-5 h-5 accent-[#2F6FED]"
                  />
                  <span className="text-sm text-gray-700">โอนผ่านธนาคาร</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedMethod === "cheque-uob"}
                    onChange={() => togglePaymentMethod("cheque-uob")}
                    disabled={paymentSelectionLocked}
                    className="w-5 h-5 accent-[#2F6FED]"
                  />
                  <span className="text-sm text-gray-700">
                    จ่ายโดยเช็ค (UOB)
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedMethod === "cheque-ktb"}
                    onChange={() => togglePaymentMethod("cheque-ktb")}
                    disabled={paymentSelectionLocked}
                    className="w-5 h-5 accent-[#2F6FED]"
                  />
                  <span className="text-sm text-gray-700">
                    จ่ายโดยเช็ค (กรุงไทย)
                  </span>
                </label>
              </div>
            </div>

            <div className="flex flex-col gap-5">
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-1">
                <h4 className="font-semibold text-gray-900">
                  ชำระโดย Thai QR Payment
                </h4>
                <div className="mt-5 flex justify-center">
                  <div className="flex w-full items-center justify-center gap-4 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-3">
                    <div className="relative h-16 w-48 shrink-0">
                      <Image
                        src={img("/images/Thai_QR_Logo.svg")}
                        alt="Thai QR Payment"
                        fill
                        sizes="128px"
                        className="object-contain"
                      />
                    </div>
                    <p className="text-xs leading-5 text-gray-500">
                      ระบบชำระเงิน
                      <br />
                      ผ่าน QR Code
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateThaiQr}
                  disabled={
                    qrSaving ||
                    isSaving ||
                    isLoading ||
                    selectedCount === 0 ||
                    payableTotal <= 0 ||
                    paymentSelectionLocked
                  }
                  className="mt-4 w-full rounded-lg bg-[#2F6FED] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  สร้าง QR Code เพื่อชำระเงิน
                </button>
              </div>

              <div
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-1"
                aria-disabled="true"
              >
                <div className="flex items-start justify-between gap-3">
                  <h4 className="font-semibold text-gray-900">
                    ชำระโดยบัตรเครดิต
                  </h4>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] text-gray-500">
                    <Clock className="h-3 w-3" />
                    เร็วๆ นี้
                  </span>
                </div>
                <div className="mt-5 flex justify-center">
                  <div className="flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-3">
                    <img
                      src={img("/images/credit_payment.png")}
                      alt="บัตรเครดิต"
                      className="h-16 w-auto shrink-0 object-contain"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-700">
                        Credit Card
                      </p>
                      <p className="text-xs text-gray-500">
                        รองรับการชำระผ่านบัตรเครดิต
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {saveError && (
            <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              {saveError}
            </p>
          )}

          <div className="flex justify-end mb-8">
            <button
              type="button"
              disabled={
                selectedCount === 0 || !selectedMethod || paymentSelectionLocked
              }
              onClick={() => selectedMethod && setModalMethod(selectedMethod)}
              className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium text-white bg-[#0B132B] hover:bg-[#1a2744] disabled:bg-gray-300 disabled:cursor-not-allowed rounded-lg transition"
            >
              ยืนยันการชำระเงิน
            </button>
          </div>
        </div>
      </main>
      <Footer />

      <Modal
        open={qrSaving || qrPayment !== null}
        title="ชำระโดย Thai QR Payment"
        footer={null}
        width={600}
        closable={!qrSaving}
        mask={{ closable: !qrSaving }}
        keyboard={!qrSaving}
        onCancel={() => !qrSaving && setQrPayment(null)}
      >
        {qrSaving ? (
          <div className="py-10">
            <LoadingSpinner label="กำลังสร้าง QR Code สำหรับชำระเงิน" />
          </div>
        ) : qrPayment ? (
          <ThaiQrResult {...qrPayment} onBack={() => setQrPayment(null)} />
        ) : null}
      </Modal>

      <PayingBillModal
        open={modalMethod !== null}
        method={modalMethod}
        defaultAmount={payableTotal}
        customerName={customerName}
        customerCustId={accountCustId}
        vanNo={isVanAccountNumber ? vanNoDisplay : "-"}
        saving={isSaving}
        error={saveError}
        onClose={closeModal}
        onErrorChange={setSaveError}
        onSubmit={handleSubmitPayingBill}
      />

      <Modal
        open={pdfModal !== null}
        onCancel={() => setPdfModal(null)}
        footer={null}
        width="100%"
        style={{ top: 0, margin: 0, maxWidth: "100vw", paddingBottom: 0 }}
        styles={{
          header: { marginBottom: 0 },
          body: { height: "calc(100dvh - 120px)", padding: 0 },
        }}
        title={
          <div className="flex items-center justify-between gap-3 pr-8">
            <span className="truncate text-base font-semibold">
              ใบกำกับภาษี {pdfModal?.title}
            </span>
            <Button
              type="primary"
              icon={<PrinterOutlined />}
              onClick={handlePrintPdf}
            >
              พิมพ์
            </Button>
          </div>
        }
      >
        {pdfModal && (
          <iframe
            key={pdfModal.url}
            ref={pdfFrameRef}
            src={pdfModal.url}
            title={`ใบกำกับภาษี ${pdfModal.title}`}
            className="block h-full w-full border-0"
          />
        )}
      </Modal>
    </div>
  );
}
