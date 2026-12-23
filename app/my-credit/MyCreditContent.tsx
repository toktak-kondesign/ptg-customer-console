"use client";
import Image from "next/image";
import LoadingSpinner from "@/components/LoadingSpinner";
import CashStatementModal from "@/components/credit/CashStatementModal";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MyCreditCard, {
  type CreditDetail,
  type MyCreditCardVariant,
} from "@/components/credit/MyCreditCard";
import {
  CUSTOMER_SESSION_CHANGED_EVENT,
  getAuthUser,
  getSessionCustomerId,
} from "@/lib/auth";
import { BASE_PATH, img } from "@/lib/env";
import { formatSlashDate } from "@/lib/format";
import { getCompanyBySlug } from "@/app/payment-list/data";
import { encryptUrl } from "@/services/customer/qrcode";

type CreditProject = { Cusname: string; CustID: string; CreditType: string };
type CreditResponse = {
  status: string;
  results?: CreditProject[];
  error?: string;
};
const creditTypes = ["ทั้งหมด", "เครดิต", "เงินสด"] as const;
type CreditFilter = (typeof creditTypes)[number];

type CreditDetailResponse = {
  status: string;
  results?: Record<string, unknown>[];
  error?: string;
};

type CreditCardView = {
  key: string;
  variant: MyCreditCardVariant;
  company: string;
  companyName?: string;
  creditType: string;
  creditLevel: string;
  availableBalance: number;
  creditDetails: CreditDetail[];
};

const num = (value: unknown) => Number(value) || 0;
const text = (value: unknown) => String(value ?? "").trim();

const COMPANY_CODE_TO_SLUG: Record<string, string> = {
  AKET: "ake",
  MONO: "mono",
  PTG: "ptg",
  PTG24: "ptg24",
};

const companyDisplayName = (code: string) =>
  code === "All"
    ? "ทุกบริษัทในเครือ"
    : (getCompanyBySlug(COMPANY_CODE_TO_SLUG[code] ?? code.toLowerCase())
        ?.name ?? code);

function toCreditCards(rows: Record<string, unknown>[]): CreditCardView[] {
  return rows.map((row, index) => {
    const company = text(row.Company);
    return {
      key: `credit-${company}-${index}`,
      variant: "credit",
      company,
      creditType:
        company === "All"
          ? "ทุกบริษัทในเครือ"
          : text(row.ComName) || companyDisplayName(company),
      creditLevel:
        text(row.iL) && text(row.txtLev)
          ? `${text(row.iL)} : ${text(row.txtLev)}`
          : "วงเงินเครดิต",
      availableBalance: num(row.CreditNet),
      creditDetails: [
        { label: "ยอดจองสินค้า", amount: num(row.OrderAmt) },
        { label: "ยอดระหว่างขนส่ง", amount: num(row.ShipAmt) },
        { label: "ยอดวงเงินใช้ไป", amount: num(row.InvcAmt) },
        { label: "วงเงินรวมทั้งหมด", amount: num(row.CreditLemit) },
      ],
    };
  });
}

function toCashCards(rows: Record<string, unknown>[]): CreditCardView[] {
  return rows.map((row, index) => {
    const company = text(row.Company);
    return {
      key: `cash-${company}-${index}`,
      variant: "cash",
      company,
      companyName: companyDisplayName(company),
      creditType: "เงินสด",
      creditLevel: "เงินสด : ใช้ชำระค่าสินค้าและบริการ",
      availableBalance: num(row.CreditNet),
      creditDetails: [
        { label: "ยอดวงเงินใช้ไป", amount: num(row.PayIV) },
        { label: "ยอดเงินจองสินค้า", amount: num(row.CashReserve) },
        { label: "วงเงินรวมทั้งหมด", amount: num(row.CreditLemit) },
      ],
    };
  });
}

export default function MyCreditContent() {
  const router = useRouter();
  const [projects, setProjects] = useState<CreditProject[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [creditType, setCreditType] = useState<CreditFilter>("ทั้งหมด");
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [updatedAt, setUpdatedAt] = useState("");

  useEffect(() => {
    let controller: AbortController | undefined;
    const load = async () => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      const currentId = getSessionCustomerId();
      const custID = getAuthUser()?.custID?.trim() || currentId;
      setProjects([]);
      setSelectedId("");
      setShowAllProjects(false);
      setError("");
      setLoading(Boolean(custID));
      if (!custID) return;
      try {
        const params = new URLSearchParams({ custID });
        const response = await fetch(
          `${BASE_PATH}/api/customer-info/my-credit/?${params}`,
          { cache: "no-store", signal },
        );
        const data: CreditResponse = await response.json();
        if (signal.aborted) return;
        if (
          !response.ok ||
          data.status !== "success" ||
          !Array.isArray(data.results)
        ) {
          throw new Error(data.error || "ไม่สามารถโหลดข้อมูลโครงการได้");
        }
        const rows = data.results.map((row) => ({
          Cusname: row.Cusname.trim(),
          CustID: row.CustID.trim(),
          CreditType: row.CreditType.trim(),
        }));
        setProjects(rows);
        setSelectedId(
          rows.find((row) => row.CustID === currentId)?.CustID ||
            rows[0]?.CustID ||
            "",
        );
        setUpdatedAt(new Date().toISOString());
      } catch {
        if (!signal.aborted)
          setError("ไม่สามารถโหลดข้อมูลโครงการได้ กรุณาลองใหม่");
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    };
    void load();
    const syncCustomer = () => {
      void load();
    };
    window.addEventListener(CUSTOMER_SESSION_CHANGED_EVENT, syncCustomer);
    return () => {
      controller?.abort();
      window.removeEventListener(CUSTOMER_SESSION_CHANGED_EVENT, syncCustomer);
    };
  }, [retry]);

  const visibleProjects = projects.filter(
    (project) => creditType === "ทั้งหมด" || project.CreditType === creditType,
  );
  const activeId = visibleProjects.some(
    (project) => project.CustID === selectedId,
  )
    ? selectedId
    : visibleProjects[0]?.CustID;
  const activeProject = visibleProjects.find(
    (project) => project.CustID === activeId,
  );
  const displayedProjects = showAllProjects
    ? visibleProjects
    : visibleProjects.slice(0, 8);
  const [creditCards, setCreditCards] = useState<CreditCardView[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (!activeProject) return;
    const controller = new AbortController();
    const custID = activeProject.CustID;
    const type = activeProject.CreditType === "เงินสด" ? "cash" : "credit";
    setCreditCards([]);
    setDetailLoading(true);
    (async () => {
      try {
        const params = new URLSearchParams({ custID, type });
        const response = await fetch(
          `${BASE_PATH}/api/customer-info/my-credit-detail/?${params}`,
          { cache: "no-store", signal: controller.signal },
        );
        const data: CreditDetailResponse = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok || data.status !== "success") {
          throw new Error(data.error || "load failed");
        }
        setCreditCards(
          type === "cash"
            ? toCashCards(data.results ?? [])
            : toCreditCards(data.results ?? []),
        );
      } catch {
        if (!controller.signal.aborted) setCreditCards([]);
      } finally {
        if (!controller.signal.aborted) setDetailLoading(false);
      }
    })();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProject?.CustID, activeProject?.CreditType]);

  const [cashStatement, setCashStatement] = useState<{
    customerCode: string;
    company: string;
    companyName: string;
  } | null>(null);
  const [orderModal, setOrderModal] = useState<{
    company: string;
    rows: Record<string, unknown>[];
    loading: boolean;
    error: string;
  } | null>(null);

  const openOrderDetails = (card: CreditCardView) => {
    if (!activeProject) return;
    const custID = activeProject.CustID;
    const company = card.company === "All" ? "All" : card.company;
    setOrderModal({ company, rows: [], loading: true, error: "" });
    (async () => {
      try {
        const params = new URLSearchParams({ custID, company });
        const response = await fetch(
          `${BASE_PATH}/api/customer-info/my-credit-orders/?${params}`,
          { cache: "no-store" },
        );
        const data: CreditDetailResponse = await response.json();
        if (!response.ok || data.status !== "success") {
          throw new Error(data.error || "load failed");
        }
        setOrderModal((current) =>
          current
            ? { ...current, rows: data.results ?? [], loading: false }
            : current,
        );
      } catch {
        setOrderModal((current) =>
          current
            ? {
                ...current,
                loading: false,
                error: "ไม่สามารถโหลดรายละเอียดยอดจองสินค้าได้ กรุณาลองใหม่",
              }
            : current,
        );
      }
    })();
  };

  const openQrCode = async (card: CreditCardView) => {
    if (!activeProject) return;
    const company = card.company.toUpperCase() === "ALL" ? "All" : card.company;
    try {
      const x = await encryptUrl(`${company}_${activeProject.CustID}`);
      router.push(`/my-credit/qrcode/?X=${encodeURIComponent(x)}`);
    } catch {
      window.alert("ไม่สามารถเปิดหน้าสร้าง QR Code ได้ กรุณาลองใหม่");
    }
  };

  return (
    <section
      aria-labelledby="credit-project-title"
      aria-busy={loading}
      className="pb-2"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <Image
          src={img("/images/banner/My_credit.png")}
          alt="My Credit"
          width={200}
          height={80}
          priority
          className="h-auto w-40 object-contain sm:w-60"
        />
        <fieldset className="grid w-full grid-cols-3 overflow-hidden rounded-2xl border border-blue-200 bg-slate-50 shadow-sm md:w-auto md:min-w-[320px]">
          <legend className="sr-only">ประเภท</legend>
          {creditTypes.map((type) => (
            <label
              key={type}
              className={`flex min-h-8 cursor-pointer items-center justify-center gap-2 border-r border-blue-200 px-3 py-1 text-sm font-medium transition-colors last:border-r-0 focus-within:relative focus-within:z-10 focus-within:ring-2 focus-within:ring-inset focus-within:ring-blue-400 sm:justify-start sm:px-5 ${creditType === type ? "bg-[#efefef]" : "text-[#12366b] hover:bg-blue-50"}`}
            >
              <input
                type="radio"
                name="credit-type"
                value={type}
                checked={creditType === type}
                onChange={() => {
                  setCreditType(type);
                  setShowAllProjects(false);
                }}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${creditType === type ? "border-blue bg-blue-400 ring-2 ring-blue-400" : "border-slate-300 bg-white"}`}
              >
                <span
                  className={`h-3 w-3 rounded-full bg-white ${creditType === type ? "opacity-100" : "opacity-0"}`}
                />
              </span>
              {type}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="mb-4 flex flex-col justify-end gap-4 md:flex-row md:items-center -mt-8">
        <h2
          id="credit-project-title"
          className="text-sm text-gray-700 mr-1 -mb-2"
        >
          เลือกบัญชีลูกค้า
        </h2>
      </div>
      <div className="sm:hidden">
        <label htmlFor="credit-project-select" className="sr-only">
          เลือกบัญชีลูกค้า
        </label>
        <select
          id="credit-project-select"
          value={activeId ?? ""}
          onChange={(event) => setSelectedId(event.target.value)}
          className="min-h-11 w-full truncate rounded-2xl border border-blue-200 bg-white px-4 py-2 text-sm font-medium text-[#12366b] shadow-[0_4px_14px_rgba(18,54,107,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
        >
          {visibleProjects.map((project) => (
            <option key={project.CustID} value={project.CustID}>
              {project.CustID} — {project.Cusname} ({project.CreditType})
            </option>
          ))}
        </select>
      </div>
      <div className="hidden grid-cols-2 gap-4 sm:grid lg:grid-cols-4">
        {displayedProjects.map((project) => {
          const selected = project.CustID === activeId;
          return (
            <button
              key={project.CustID}
              type="button"
              aria-pressed={selected}
              title={project.Cusname}
              onClick={() => setSelectedId(project.CustID)}
              className={`group flex min-h-10 min-w-0 items-center gap-3.5 rounded-2xl border px-4 py-2 text-left shadow-[0_4px_14px_rgba(18,54,107,0.08)] transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 ${selected ? "border-sky-400 bg-gradient-to-br from-[#008bbd] to-[#0b75bc] text-white shadow-[0_10px_24px_rgba(8,91,150,0.28)]" : "border-blue-100 bg-gradient-to-b from-white to-blue-50/60 text-gray-500 hover:border-sky-300 hover:text-[#12366b] hover:shadow-[0_10px_24px_rgba(18,54,107,0.12)]"}`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-inner transition ${selected ? "bg-white text-white" : "bg-gradient-to-b from-blue-50 to-sky-100 text-sky-600 group-hover:text-[#0754b8]"}`}
              >
                {project.CreditType === "เงินสด" ? (
                  <img
                    src="/images/cash_icon.svg"
                    alt="cash"
                    className="h-5 sm:h-8 w-5 sm:w-8"
                  />
                ) : (
                  <img
                    src="/images/credit_icon.svg"
                    alt="credit"
                    className="h-5 sm:h-8 w-5 sm:w-8"
                  />
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span
                  className={`block whitespace-nowrap text-sm font-bold leading-5 ${selected ? "text-white" : "text-[#0754b8]"}`}
                >
                  {project.CustID}
                </span>
                <span className="block min-w-0 truncate leading-5">
                  {project.Cusname}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {visibleProjects.length > 8 && (
        <div className="mt-4 hidden justify-center sm:flex">
          <button
            type="button"
            onClick={() => setShowAllProjects((value) => !value)}
            className="rounded-full border border-sky-200 bg-white px-5 py-2 text-sm font-semibold text-[#0754b8] shadow-sm transition hover:border-sky-300 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
          >
            {showAllProjects
              ? "แสดงน้อยลง"
              : `ดูเพิ่มเติม (${visibleProjects.length - 8})`}
          </button>
        </div>
      )}
      {loading && (
        <p role="status" className="py-6 text-sm text-gray-500">
          <LoadingSpinner label="กำลังโหลดข้อมูลโครงการ" />
        </p>
      )}
      {error && (
        <div role="alert" className="py-6 text-sm text-red-600">
          {error}
          <button
            type="button"
            onClick={() => setRetry((value) => value + 1)}
            className="ml-3 rounded border border-gray-300 px-3 py-1 text-gray-700 hover:bg-gray-50"
          >
            ลองใหม่
          </button>
        </div>
      )}
      {!loading && !error && !visibleProjects.length && (
        <p role="status" className="py-6 text-sm text-gray-500">
          {projects.length
            ? "ไม่พบโครงการสำหรับประเภทที่เลือก"
            : "ไม่พบข้อมูลโครงการ กรุณาตรวจสอบบัญชีที่เข้าสู่ระบบ"}
        </p>
      )}
      {!loading && !error && activeProject && (
        <div className="-mx-3 mt-8 w-[calc(100%_+_1.5rem)] border-t border-blue-100/70 pt-7 sm:mx-0 sm:w-full">
          {detailLoading ? (
            <div className="py-8">
              <LoadingSpinner label="กำลังโหลดข้อมูลวงเงิน" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {creditCards.map((card) => (
                <MyCreditCard
                  key={card.key}
                  customerCode={activeProject.CustID}
                  customerName={
                    card.variant === "cash"
                      ? card.companyName
                      : activeProject.Cusname
                  }
                  variant={card.variant}
                  creditType={card.creditType}
                  creditLevel={card.creditLevel}
                  availableBalance={card.availableBalance}
                  creditDetails={card.creditDetails}
                  heroImageUrl={img(
                    card.variant === "cash"
                      ? "/images/my-credit/cash_banner.jpg"
                      : "/images/my-credit/credit_banner.jpg",
                  )}
                  logoUrl={img("/logo/logo.svg")}
                  updatedAt={updatedAt}
                  currency="THB"
                  onTransactionClick={() => {
                    if (card.variant === "cash") {
                      setCashStatement({
                        customerCode: activeProject.CustID,
                        company: card.company,
                        companyName:
                          card.companyName || companyDisplayName(card.company),
                      });
                    } else {
                      router.push("/payment-list/");
                    }
                  }}
                  onOrderDetailClick={
                    card.variant === "credit"
                      ? () => openOrderDetails(card)
                      : undefined
                  }
                  onQrClick={() => void openQrCode(card)}
                />
              ))}
            </div>
          )}
        </div>
      )}
      {cashStatement && (
        <CashStatementModal
          customerCode={cashStatement.customerCode}
          companyName={cashStatement.companyName}
          company={cashStatement.company}
          onClose={() => setCashStatement(null)}
        />
      )}
      {orderModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="รายละเอียดยอดจองสินค้า"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setOrderModal(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-blue-100 px-5 py-3.5">
              <h3 className="text-lg font-semibold text-[#12366b]">
                รายละเอียดยอดจองสินค้า
                {orderModal.rows[0] && (
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    {text(orderModal.rows[0].CompanyName)}
                  </span>
                )}
              </h3>
              <button
                type="button"
                aria-label="ปิดหน้าต่าง"
                onClick={() => setOrderModal(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none text-gray-400 transition-colors hover:bg-slate-100 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto px-5 py-4">
              {orderModal.loading && (
                <p
                  role="status"
                  className="py-8 text-center text-sm text-gray-500"
                >
                  <LoadingSpinner label="กำลังโหลดรายละเอียด" />
                </p>
              )}
              {orderModal.error && (
                <p
                  role="alert"
                  className="py-8 text-center text-sm text-red-600"
                >
                  {orderModal.error}
                </p>
              )}
              {!orderModal.loading &&
                !orderModal.error &&
                !orderModal.rows.length && (
                  <p
                    role="status"
                    className="py-8 text-center text-sm text-gray-500"
                  >
                    ไม่พบรายการจองสินค้า
                  </p>
                )}
              {!orderModal.loading &&
                !orderModal.error &&
                orderModal.rows.length > 0 && (
                  <table className="w-full min-w-[760px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-gradient-to-r from-[#16224E] to-[#2A3F7A] text-left text-sm text-white">
                        <th className="px-2 py-2.5 text-center font-medium">
                          ลำดับที่
                        </th>
                        <th className="px-2 py-2.5 font-medium">วันที่</th>
                        <th className="px-2 py-2.5 font-medium">
                          เลขสั่งซื้อ (SO)
                        </th>
                        <th className="px-2 py-2.5 font-medium">
                          รายละเอียดสินค้า
                        </th>
                        <th className="px-2 py-2.5 text-right font-medium">
                          จำนวน
                        </th>
                        <th className="px-2 py-2.5 text-center font-medium">
                          หน่วย
                        </th>
                        <th className="px-2 py-2.5 text-right font-medium">
                          มูลค่ารวม(บาท)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderModal.rows.map((row, index) => (
                        <tr
                          key={`${text(row.OrderNum)}-${text(row.PartNum)}-${index}`}
                          className="border-b border-slate-100 align-top text-gray-700 odd:bg-white even:bg-[#F4F9FF] last:border-0"
                        >
                          <td className="px-2 py-2.5 text-center tabular-nums">
                            {index + 1}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2.5 tabular-nums">
                            {formatSlashDate(text(row.OrderDate))}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2.5 tabular-nums">
                            {text(row.OrderNum)}
                          </td>
                          <td className="min-w-48 px-2 py-2.5">
                            {text(row.PartNum)}
                            {text(row.LineDesc)
                              ? ` : ${text(row.LineDesc)}`
                              : ""}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2.5 text-right tabular-nums">
                            {num(row.OrderQty).toLocaleString("th-TH", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2.5 text-center">
                            {text(row.UOMDesc) || text(row.SalesUM)}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2.5 text-right font-medium tabular-nums">
                            {num(row.TotalAmt).toLocaleString("th-TH", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-blue-100 bg-slate-50 font-semibold text-[#12366b]">
                        <td colSpan={6} className="px-2 py-3 text-right">
                          ยอดรวมทั้งสิ้น
                        </td>
                        <td className="whitespace-nowrap px-2 py-3 text-right tabular-nums">
                          {orderModal.rows
                            .reduce((sum, row) => sum + num(row.TotalAmt), 0)
                            .toLocaleString("th-TH", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
