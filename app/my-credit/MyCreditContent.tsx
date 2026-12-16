"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MyCreditCard, {
  type CreditDetail,
} from "@/components/credit/MyCreditCard";
import {
  CUSTOMER_SESSION_CHANGED_EVENT,
  getAuthUser,
  getSessionCustomerId,
} from "@/lib/auth";
import { BASE_PATH, img } from "@/lib/env";

type CreditProject = { Cusname: string; CustID: string; CreditType: string };
type CreditResponse = {
  status: string;
  results?: CreditProject[];
  error?: string;
};
const creditTypes = ["ทั้งหมด", "เครดิต", "เงินสด"] as const;
type CreditFilter = (typeof creditTypes)[number];

const referenceAvailableBalance = 233929.94;

const referenceCreditDetails: CreditDetail[] = [
  { label: "ยอดจองสินค้า", amount: 2618060.56 },
  { label: "ยอดระหว่างขนส่ง", amount: 0 },
  { label: "ยอดวงเงินใช้ไป", amount: 5148009.5 },
  { label: "วงเงินรวมทั้งหมด", amount: 8000000 },
];

const referenceCashDetails: CreditDetail[] = [
  { label: "ยอดวงเงินใช้ไป", amount: 0 },
  { label: "ยอดเงินจองสินค้า", amount: 0 },
  { label: "วงเงินรวมทั้งหมด", amount: 0 },
];

export default function MyCreditContent() {
  const router = useRouter();
  const [projects, setProjects] = useState<CreditProject[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [creditType, setCreditType] = useState<CreditFilter>("ทั้งหมด");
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
  const isCashProject = activeProject?.CreditType === "เงินสด";

  return (
    <section
      aria-labelledby="credit-project-title"
      aria-busy={loading}
      className="pb-2"
    >
      <div className="mb-4 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <h2 id="credit-project-title" className="text-xl text-gray-700">
          เลือกโครงการ
        </h2>
        <fieldset className="grid w-full grid-cols-3 overflow-hidden rounded-2xl border border-blue-200 bg-slate-50 shadow-sm md:w-auto md:min-w-[320px]">
          <legend className="sr-only">ประเภท</legend>
          {creditTypes.map((type) => (
            <label
              key={type}
              className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 border-r border-blue-200 px-3 py-1 text-sm font-medium transition-colors last:border-r-0 focus-within:relative focus-within:z-10 focus-within:ring-2 focus-within:ring-inset focus-within:ring-blue-400 sm:justify-start sm:px-5 ${creditType === type ? "bg-[#666666] text-white" : "text-[#12366b] hover:bg-blue-50"}`}
            >
              <input
                type="radio"
                name="credit-type"
                value={type}
                checked={creditType === type}
                onChange={() => setCreditType(type)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${creditType === type ? "border-white bg-white/20 ring-2 ring-white/20" : "border-slate-300 bg-white"}`}
              >
                <span
                  className={`h-2 w-2 rounded-full bg-white ${creditType === type ? "opacity-100" : "opacity-0"}`}
                />
              </span>
              {type}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {visibleProjects.map((project) => {
          const selected = project.CustID === activeId;
          return (
            <button
              key={project.CustID}
              type="button"
              aria-pressed={selected}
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
                  <>
                    <img
                      src="/images/credit_icon.svg"
                      alt="credit"
                      className="h-5 sm:h-8 w-5 sm:w-8"
                    />
                  </>
                )}
              </span>
              <span className="min-w-0 break-words leading-5">
                {project.Cusname}
                <span
                  className={`whitespace-nowrap font-sm font-medium ${selected ? "text-white" : "text-[#0754b8]"}`}
                >
                  {" "}
                  ({project.CustID})
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {loading && (
        <p role="status" className="py-6 text-sm text-gray-500">
          กำลังโหลดข้อมูลโครงการ…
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
        <div className="-mx-3 mt-8 flex w-[calc(100%_+_1.5rem)] border-t border-blue-100/70 pt-7 sm:mx-0 sm:w-full">
          <MyCreditCard
            customerCode={activeProject.CustID}
            customerName={activeProject.Cusname}
            variant={isCashProject ? "cash" : "credit"}
            creditType={
              activeProject.CreditType === "เครดิต"
                ? "ทุกบริษัทในเครือ"
                : activeProject.CreditType
            }
            creditLevel={
              activeProject.CreditType === "เครดิต"
                ? "L1 : วงเงินเครดิตแบบรวมทุกบริษัท"
                : "เงินสด : ใช้ชำระค่าสินค้าและบริการ"
            }
            availableBalance={isCashProject ? 0 : referenceAvailableBalance}
            creditDetails={
              isCashProject ? referenceCashDetails : referenceCreditDetails
            }
            heroImageUrl={img(
              isCashProject
                ? "/images/my-credit/cash_banner.jpg"
                : "/images/my-credit/credit_banner.jpg",
            )}
            logoUrl={img("/logo/logo.svg")}
            updatedAt={updatedAt}
            currency="THB"
            onTransactionClick={() => router.push("/payment-list/")}
          />
        </div>
      )}
    </section>
  );
}
