"use client";
import LoadingSpinner from "@/components/LoadingSpinner";

import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  Building2,
  ChevronRight,
  CircleCheck,
  History,
  QrCode,
  Wallet,
} from "lucide-react";
import { getAuthUser, isStaffViewMode } from "@/lib/auth";
import { img } from "@/lib/env";
import {
  QR_COMPANIES,
  QR_PURPOSES,
  QR_TYPES,
  type QrCompany,
} from "@/lib/qrcode-config";
import {
  decryptUrl,
  findSaleType,
  saveGenCashQRCode,
} from "@/services/customer/qrcode";
import { getCustomerProfileService } from "@/services/customer/profile";
import type { CustomerImage } from "@/interfaces/customer";
import type { GenCashQRCodeResult, SaleTypeInfo } from "@/interfaces/qrcode";
import ThaiQrResult from "./ThaiQrResult";
import QrHistoryModal from "./QrHistoryModal";

const AMOUNT_PATTERN = /^\d*(\.\d{0,2})?$/;

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

function OptionCard({
  selected,
  onClick,
  children,
  className = "",
  disabled = false,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`relative flex items-center gap-3 rounded-xl border px-4 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
        disabled
          ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400"
          : selected
            ? "border-[#1E7BE5] bg-[#EEF5FF] text-[#102957] shadow-[0_4px_14px_rgba(30,123,229,0.18)]"
            : "border-gray-200 bg-white text-gray-600 hover:border-sky-300"
      } ${className}`}
    >
      {children}
      {selected && (
        <CircleCheck
          aria-hidden="true"
          size={22}
          className="absolute right-3 top-1/2 -translate-y-1/2 fill-[#1E7BE5] text-white"
        />
      )}
    </button>
  );
}

function SectionTitle({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <h2 className="mb-2 mt-6 flex items-center gap-2 text-sm font-semibold text-[#102957]">
      {icon}
      {children}
    </h2>
  );
}

export default function QrCodeContent() {
  const x = useSearchParams().get("X") ?? "";
  const [custID, setCustID] = useState("");
  const [logo, setLogo] = useState<CustomerImage | null>(null);
  const [info, setInfo] = useState<SaleTypeInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [typeQRCode, setTypeQRCode] = useState<string>(QR_TYPES[0].code);
  const [purpose, setPurpose] = useState<string>(QR_PURPOSES[0].code);
  const [company, setCompany] = useState<QrCompany | null>(null);
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [result, setResult] = useState<GenCashQRCodeResult | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    if (!x) {
      setLoadError("ไม่สามารถดึงข้อมูลได้");
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [companyCode = "", id = ""] = await decryptUrl(x);
        if (!companyCode.trim()) throw new Error("รหัสบริษัท มีค่าว่าง");
        if (!id.trim()) throw new Error("รหัสลูกค้า มีค่าว่าง");
        const custId = id.trim();
        const [saleInfo, profileRes] = await Promise.all([
          findSaleType(custId),
          getCustomerProfileService(custId),
        ]);
        if (cancelled) return;
        setCustID(custId);
        setInfo(saleInfo);
        if (profileRes.status === "success") {
          setLogo(profileRes.images?.logo ?? null);
        }
        setCompany(
          QR_COMPANIES.find((item) => item.code === companyCode.trim()) ?? null,
        );
      } catch (error) {
        if (!cancelled)
          setLoadError(errorMessage(error, "ไม่สามารถดึงข้อมูลได้"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [x]);

  // ระบบเดิม: แสดงปุ่ม BOT เมื่อ SaleType = 4 หรือ CreditType < 0
  const showBot = info?.saleType === "4" || Number(info?.creditType) < 0;
  const amountValid = Number(amount) > 0;

  const selectType = (code: string) => {
    setTypeQRCode(code);
    setCompany(null);
    setAmount("");
  };

  const selectCompany = (item: QrCompany) => {
    setCompany(item);
    setAmount("");
  };

  const handleSubmit = async () => {
    const authUser = getAuthUser();
    const empCode =
      authUser?.UserType === "EMP" || isStaffViewMode()
        ? custID.trim()
        : (authUser?.custID?.trim() ?? "");
    const saleType =
      QR_PURPOSES.find((item) => item.code === purpose)?.saleType ?? "";
    if (saving || !company || !amountValid || !saleType) return;
    if (!empCode) {
      setSaveError("รหัสผู้ทำรายการ มีค่าว่าง ไม่สามารถสร้าง QRCode ได้");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      setResult(
        await saveGenCashQRCode({
          Company: company.code,
          StateTaxID: company.taxId,
          CustID: custID,
          Amount: Number(amount).toFixed(2),
          TypeQRCode: typeQRCode,
          SaleType: saleType,
          EmpCode: empCode,
        }),
      );
    } catch (error) {
      setSaveError(errorMessage(error, "ไม่สามารถสร้าง QR Code ได้"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <p role="status" className="py-10 text-center text-sm text-gray-500">
        <LoadingSpinner />
      </p>
    );
  }

  if (loadError || !info) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
      >
        {loadError || "ไม่สามารถดึงข้อมูลได้"}
      </p>
    );
  }

  if (result && company) {
    return (
      <ThaiQrResult
        result={result}
        companyName={company.name}
        custID={custID}
        custName={info.custName}
        amount={Number(amount)}
        onBack={() => setResult(null)}
      />
    );
  }

  return (
    <section className="pb-6 bg-white">
      <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-r from-[#16224E] to-[#2A3F7A] px-5 py-4 shadow-[0_6px_18px_rgba(22,34,78,0.25)]">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/40 bg-white">
          <Image
            src={logo?.src ?? img("/images/avatar-customer.svg")}
            alt={logo?.name ?? "รูปโปรไฟล์ลูกค้า"}
            width={64}
            height={64}
            className="h-full w-full object-cover"
          />
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold text-white">
            {info.custName || "-"}
          </p>
          <p className="text-sm text-blue-200">
            รหัสลูกค้า : {custID}
            {info.creditTypeName && (
              <span> &nbsp;|&nbsp; {info.creditTypeName}</span>
            )}
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2 max-w-5xl items-center mx-auto">
        <div>
          <SectionTitle icon={<QrCode aria-hidden="true" size={18} />}>
            ประเภท QRCode
          </SectionTitle>
          <div className="grid grid-cols-1 gap-3">
            {QR_TYPES.filter((item) => item.code !== "904" || showBot).map(
              (item) => (
                <OptionCard
                  key={item.code}
                  selected={typeQRCode === item.code}
                  onClick={() => selectType(item.code)}
                  disabled
                  className="h-12 font-medium"
                >
                  {item.logo ? (
                    <Image
                      src={item.logo}
                      alt=""
                      width={44}
                      height={24}
                      className="h-6 w-auto object-contain"
                    />
                  ) : (
                    <QrCode aria-hidden="true" size={22} />
                  )}
                  {item.label}
                </OptionCard>
              ),
            )}
          </div>
        </div>

        <div>
          <SectionTitle icon={<Wallet aria-hidden="true" size={18} />}>
            รูปแบบการเติมเงิน
          </SectionTitle>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {QR_PURPOSES.map((item) => (
              <OptionCard
                key={item.code}
                selected={purpose === item.code}
                onClick={() => setPurpose(item.code)}
                className="h-12 text-sm font-medium"
              >
                <Wallet aria-hidden="true" size={20} />
                {item.label}
              </OptionCard>
            ))}
          </div>
        </div>
      </div>
      <div className="max-w-5xl mx-auto">
        <SectionTitle icon={<Building2 aria-hidden="true" size={18} />}>
          เลือกบริษัท
        </SectionTitle>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 max-w-5xl items-center mx-auto">
        {QR_COMPANIES.map((item) => (
          <OptionCard
            key={item.code}
            selected={company?.code === item.code}
            onClick={() => selectCompany(item)}
            className="h-[88px] flex-col justify-center gap-1.5 text-sm font-semibold"
          >
            <Image
              src={item.logo}
              alt=""
              width={96}
              height={28}
              className="h-7 w-auto object-contain"
            />
            {item.label}
          </OptionCard>
        ))}
      </div>

      {company && (
        <div className="max-w-5xl mx-auto">
          <SectionTitle icon={<Wallet aria-hidden="true" size={18} />}>
            ระบุจำนวนเงิน
          </SectionTitle>
          <label className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100">
            <span className="sr-only">จำนวนเงิน</span>
            <span
              aria-hidden="true"
              className="text-lg font-semibold text-gray-400"
            >
              ฿
            </span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={amount}
              onChange={(event) => {
                const value = event.target.value.replace(/,/g, "");
                if (AMOUNT_PATTERN.test(value)) setAmount(value);
              }}
              className="h-12 min-w-0 flex-1 bg-transparent text-right text-lg font-semibold text-[#102957] outline-none"
            />
            <span className="text-sm text-gray-500">บาท</span>
          </label>
        </div>
      )}

      {saveError && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
        >
          {saveError}
        </p>
      )}

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          disabled={!company || !amountValid || saving}
          onClick={handleSubmit}
          className="mt-3 flex h-12 min-w-[220px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#1E7BE5] to-[#0755B5] px-6 font-semibold text-white shadow-[0_10px_22px_rgba(7,85,181,0.3)] transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:from-gray-300 disabled:to-gray-300 disabled:shadow-none"
        >
          <QrCode aria-hidden="true" size={20} />
          {saving ? "กำลังสร้าง QR Code…" : "สร้าง QR Code"}
          {!saving && <ChevronRight aria-hidden="true" size={18} />}
        </button>
        <button
          type="button"
          onClick={() => setHistoryOpen(true)}
          className="mt-3 flex h-12 min-w-[220px] items-center justify-center gap-2 rounded-full border border-[#1E7BE5] bg-white px-6 font-semibold text-[#1E7BE5] transition hover:bg-[#EEF5FF]"
        >
          <History aria-hidden="true" size={19} />
          ประวัติการสร้าง QR Code
        </button>
        <QrHistoryModal
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          custID={custID}
          custName={info.custName}
        />
      </div>
    </section>
  );
}
