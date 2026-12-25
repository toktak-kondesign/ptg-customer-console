"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  BankOutlined,
  CheckOutlined,
  CloseOutlined,
  FileProtectOutlined,
  UserOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import { ConfigProvider, DatePicker, Modal, Select } from "antd";
import thTH from "antd/es/date-picker/locale/th_TH";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import { BANKS, getBankLogo, getBankName } from "@/lib/banks";
import { img } from "@/lib/env";
import { toDateInputValue, toTimeInputValue } from "@/lib/format";
import type {
  PaymentMethodKey,
  PayingBillFormValues,
} from "@/interfaces/paying-bill";

interface PayingBillModalProps {
  open: boolean;
  method: PaymentMethodKey | null;
  /** ยอดรวมของรายการที่เลือกไว้ ใช้เป็นค่าตั้งต้นของช่องจำนวนเงิน */
  defaultAmount: number;
  customerName: string;
  customerCustId?: string;
  vanNo?: string;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onErrorChange: (message: string | null) => void;
  onSubmit: (values: PayingBillFormValues) => void;
}

dayjs.extend(buddhistEra);

const thaiPickerLocale = {
  ...thTH,
  lang: { ...thTH.lang, yearFormat: "BBBB", cellYearFormat: "BBBB" },
};

const antdFontTheme = {
  token: { fontFamily: "inherit" },
};

const bankSelectOptions = BANKS.map((bank) => ({
  value: bank.code,
  label: bank.name,
}));

const QUICK_AMOUNTS = [10000, 20000, 30000, 40000, 50000];

const PAYMENT_METHOD_TITLES: Record<
  PaymentMethodKey,
  { lines: string[]; logo?: string; logoAlt?: string }
> = {
  van: {
    lines: ["จ่ายโดยวิธีการโอน ผ่านระบบ VAN"],
    logo: "/images/UOB-logo.png",
    logoAlt: "UOB",
  },
  bank: { lines: ["โอนผ่านธนาคาร"] },
  "cheque-uob": {
    lines: ["จ่ายโดยเช็ค (UOB)"],
    logo: "/images/UOB-logo.png",
    logoAlt: "UOB",
  },
  "cheque-ktb": {
    lines: ["จ่ายโดยเช็ค (กรุงไทย)"],
    logo: "/images/bank_acc_img/KTB.png",
    logoAlt: "ธนาคารกรุงไทย",
  },
};

function PaymentMethodTitle({ method }: { method: PaymentMethodKey }) {
  const config = PAYMENT_METHOD_TITLES[method];
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-blue-50 px-4 py-2.5 shadow-sm">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#2F6FED] bg-[#2F6FED] text-white">
        <CheckOutlined className="text-[10px]" />
      </span>
      <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
        <span className="min-w-0 text-lg font-medium leading-6 text-gray-700">
          {config.lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </span>
        {config.logo ? (
          <img
            src={img(config.logo)}
            alt={config.logoAlt ?? ""}
            className="h-9 w-auto shrink-0 object-contain"
          />
        ) : (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-[#2F6FED]">
            <BankOutlined />
          </span>
        )}
      </span>
    </div>
  );
}

function BankPicker({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const logo = getBankLogo(value);

  return (
    <div
      className={`flex items-center gap-4 rounded-lg border border-dashed border-gray-300 p-4 ${
        disabled ? "bg-gray-100" : "bg-white"
      }`}
    >
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-200">
        {logo ? (
          <div className="relative h-11 w-11">
            <Image
              src={logo}
              alt={getBankName(value)}
              fill
              sizes="44px"
              className="object-contain"
            />
          </div>
        ) : (
          <BankOutlined className="text-2xl text-gray-400" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-sm text-gray-500">{label}</p>
        <Select
          value={value || undefined}
          onChange={onChange}
          options={bankSelectOptions}
          placeholder="เลือกธนาคาร"
          variant="borderless"
          className="w-full [&_.ant-select-selector]:!px-0"
          popupMatchSelectWidth={320}
        />
      </div>
    </div>
  );
}

function formatAmountInputDisplay(value: string) {
  const [integerPart, decimalPart] = value.split(".");
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimalPart === undefined
    ? formattedInteger
    : `${formattedInteger}.${decimalPart}`;
}

function AmountInput({
  value,
  onChange,
  placeholder = "0.00",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      {/* <div className="mb-2 flex flex-wrap justify-end gap-1.5">
        {QUICK_AMOUNTS.map((quickAmount) => {
          const quickValue = quickAmount.toFixed(2);
          const isActive = Number(value) === quickAmount;
          return (
            <button
              key={quickAmount}
              type="button"
              onClick={() => onChange(quickValue)}
              className={`rounded-full border px-2 py-1 text-[11px] font-medium transition ${
                isActive
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-gray-300 bg-white text-gray-600 hover:border-blue-400 hover:text-blue-600"
              }`}
            >
              {quickAmount.toLocaleString("th-TH")}
            </button>
          );
        })}
      </div> */}
      <input
        type="text"
        inputMode="decimal"
        value={formatAmountInputDisplay(value)}
        placeholder={placeholder}
        onChange={(event) => {
          const next = event.target.value.replace(/,/g, "");
          // กรอกได้เฉพาะตัวเลขและทศนิยมไม่เกิน 2 ตำแหน่ง
          if (next === "" || /^\d*\.?\d{0,2}$/.test(next)) onChange(next);
        }}
        className="w-full rounded-md border border-gray-300 px-3 py-3 text-right text-[2.5rem] leading-none font-semibold text-gray-900 focus:border-blue-500 focus:outline-none sm:text-[3rem]"
      />
    </div>
  );
}

export default function PayingBillModal({
  open,
  method,
  defaultAmount,
  customerName,
  customerCustId,
  vanNo,
  saving,
  error,
  onClose,
  onErrorChange,
  onSubmit,
}: PayingBillModalProps) {
  const isCheque = method === "cheque-ktb" || method === "cheque-uob";
  const receiveBank = method === "cheque-uob" ? "UOB" : "KTB";

  const [amount, setAmount] = useState("");
  const [bankFrom, setBankFrom] = useState("");
  const [bankTo, setBankTo] = useState("");
  const [checkNo, setCheckNo] = useState("");
  const [bankBranch, setBankBranch] = useState("");
  const [billDate, setBillDate] = useState(toDateInputValue());
  const [tranferTime, setTranferTime] = useState(toTimeInputValue());
  const [pendingCheque, setPendingCheque] =
    useState<PayingBillFormValues | null>(null);

  // รีเซ็ตฟอร์มทุกครั้งที่เปิด modal ใหม่ / เปลี่ยนวิธีชำระ
  useEffect(() => {
    if (!open) return;
    setAmount(defaultAmount > 0 ? defaultAmount.toFixed(2) : "");
    setBankFrom("");
    setBankTo(method === "bank" ? "KTB" : "");
    setCheckNo("");
    setBankBranch("");
    setBillDate(toDateInputValue());
    setTranferTime(toTimeInputValue());
    onErrorChange(null);
    setPendingCheque(null);
  }, [open, method, defaultAmount, onErrorChange]);

  if (!method) return null;

  const handleSubmit = () => {
    const parsed = Number(amount.replace(/,/g, ""));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      onErrorChange("กรุณากรอกจำนวนเงินที่ต้องการชำระ");
      return;
    }
    if (method === "bank" && (!bankFrom || !bankTo)) {
      onErrorChange("กรุณาเลือกธนาคารต้นทางและปลายทาง");
      return;
    }
    if (isCheque && (!checkNo.trim() || !bankFrom || !bankBranch.trim())) {
      onErrorChange("กรุณากรอกเลขที่เช็ค ธนาคาร และสาขาให้ครบ");
      return;
    }

    onErrorChange(null);
    const values: PayingBillFormValues = {
      amount: parsed,
      bankType: method === "van" ? "UOB" : bankFrom,
      bankReceipt:
        method === "bank" ? bankTo : method === "van" ? "KTB" : receiveBank,
      checkNo: isCheque ? checkNo.trim() : "",
      billDate,
      tranferTime,
      bankBranch: isCheque ? bankBranch.trim() : undefined,
    };
    if (isCheque) setPendingCheque(values);
    else onSubmit(values);
  };

  return (
    <ConfigProvider theme={antdFontTheme}>
      <>
        <Modal
          title={<PaymentMethodTitle method={method} />}
          open={open}
          onCancel={onClose}
          footer={null}
          centered
          width="100%"
          style={{ maxWidth: method === "van" ? 640 : 760 }}
          closeIcon={<CloseOutlined className="!text-white bg-red-500" />}
          mask={{ closable: !saving }}
        >
          <div className="pt-4">
            {method === "van" && (
              <div className="flex flex-col items-stretch justify-center gap-3  sm:items-start sm:gap-3">
                <label className="text-base font-semibold text-blue-700">
                  กรอกจำนวนเงินที่ต้องการชำระ :
                  <span className="text-gray-500 font-normal ml-2">
                    เลขที่บัญชี : 4570101912
                  </span>
                </label>
                <div className="w-full flex justify-end">
                  <AmountInput value={amount} onChange={setAmount} />
                </div>
              </div>
            )}

            {method === "bank" && (
              <>
                <p className="mb-3 text-lg text-gray-800">
                  โอนเงินผ่านธนาคาร :
                  {customerName && method === "bank" && (
                    <span className="ml-3 text-sm text-gray-700">
                      ผู้โอน : {customerName}
                    </span>
                  )}
                </p>
                <div className="mb-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <BankPicker
                      label="โอนจาก :"
                      value={bankFrom}
                      onChange={setBankFrom}
                    />
                  </div>
                  <span className="self-center text-2xl text-gray-400 rotate-90 sm:rotate-0">
                    &rarr;
                  </span>
                  <div className="flex-1">
                    <BankPicker
                      label="ไปยัง :"
                      value={bankTo}
                      onChange={setBankTo}
                    />
                  </div>
                </div>
                <div className="mb-3 flex flex gap-2 justify-end rounded-lg border border-gray-200 p-4 sm:items-end sm:gap-4">
                  <span className="text-base font-bold text-blue-600 self-center min-w-[95px]">
                    จำนวนเงิน :
                  </span>
                  <div className="w-full sm:ml-2">
                    <AmountInput value={amount} onChange={setAmount} />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <div className="rounded-lg border border-gray-200 p-4 flex flex-col">
                    <p className="text-base text-gray-600">
                      วันที่ทำรายการโอนชำระ :
                    </p>
                    <div className="flex items-center gap-2">
                      <DatePicker
                        value={dayjs(billDate)}
                        onChange={(date) => {
                          if (date) setBillDate(date.format("YYYY-MM-DD"));
                        }}
                        format="D MMMM BBBB"
                        locale={thaiPickerLocale}
                        allowClear={false}
                        size="large"
                        className="mt-1"
                      />
                      <input
                        type="time"
                        value={tranferTime}
                        onChange={(event) => setTranferTime(event.target.value)}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-lg text-gray-700 focus:border-blue-500 focus:outline-none"
                      />

                      <span className="mt-6 text-base text-gray-600">น.</span>
                    </div>
                  </div>
                  {/* <div className="flex items-center gap-2 rounded-lg border border-gray-200 p-4">
                    <div>
                      <p className="text-base text-gray-600">
                        เวลาที่โอนชำระ :
                      </p>
                      <input
                        type="time"
                        value={tranferTime}
                        onChange={(event) => setTranferTime(event.target.value)}
                        className="mt-1 rounded-md border border-gray-300 px-3 py-1.5 text-lg text-gray-700 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <span className="mt-6 text-base text-gray-600">น.</span>
                  </div> */}
                </div>
              </>
            )}

            {isCheque && (
              <>
                <p className="mb-3 text-lg text-gray-800">
                  รายละเอียดเช็ค (นำฝาก
                  {receiveBank === "UOB" ? "ธนาคารยูโอบี" : "ธนาคารกรุงไทย"}) :
                </p>
                <div className="mb-3 flex flex gap-2 justify-end rounded-lg border border-gray-200 p-4 sm:items-end sm:gap-4">
                  <span className="text-base font-bold text-blue-600 self-center min-w-[95px]">
                    จำนวนเงิน :
                  </span>
                  <div className="w-full sm:ml-2">
                    <AmountInput value={amount} onChange={setAmount} />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-gray-200 p-4">
                    <p className="mb-1 text-base text-gray-600">
                      ธนาคารเจ้าของเช็ค :
                    </p>
                    <Select
                      value={bankFrom || undefined}
                      onChange={setBankFrom}
                      options={bankSelectOptions}
                      placeholder="เลือกธนาคาร"
                      className="w-full ![--ant-select-height:46px]"
                    />
                  </div>
                  <div className="rounded-lg border border-gray-200 p-4">
                    <p className="mb-1 text-base text-gray-600">สาขา :</p>
                    <input
                      type="text"
                      value={bankBranch}
                      onChange={(event) =>
                        setBankBranch(event.target.value.slice(0, 100))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-lg text-gray-700 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="rounded-lg border border-gray-200 p-4">
                    <p className="mb-1 text-base text-gray-600">เลขที่เช็ค :</p>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={checkNo}
                      onChange={(event) =>
                        setCheckNo(
                          event.target.value.replace(/\D/g, "").slice(0, 30),
                        )
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-lg text-gray-700 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="rounded-lg border border-gray-200 p-4">
                    <p className="mb-1 text-base text-gray-600">
                      วันที่ครบกำหนด :
                    </p>
                    <DatePicker
                      value={dayjs(billDate)}
                      onChange={(date) => {
                        if (date) setBillDate(date.format("YYYY-MM-DD"));
                      }}
                      format="D MMMM BBBB"
                      locale={thaiPickerLocale}
                      allowClear={false}
                      size="large"
                      className="w-full"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving}
                className="w-full rounded-md bg-[#1155BB] px-16 py-3 text-lg font-medium text-white transition hover:bg-[#0d47a1] disabled:cursor-not-allowed disabled:bg-gray-300 sm:w-auto"
              >
                {saving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
              </button>
            </div>
          </div>
        </Modal>
        <Modal
          title={null}
          styles={{
            container: { borderRadius: 24, padding: 28 },
            footer: { marginTop: 24 },
          }}
          open={open && pendingCheque !== null}
          onCancel={() => {
            if (!saving) setPendingCheque(null);
          }}
          onOk={() => {
            if (pendingCheque && !saving) onSubmit(pendingCheque);
          }}
          okText="ยืนยันและส่งข้อมูล"
          cancelText="ย้อนกลับแก้ไข"
          confirmLoading={saving}
          okButtonProps={{
            size: "large",
            className: "!rounded-xl !bg-blue-900 !border-blue-600 !px-6",
          }}
          cancelButtonProps={{
            disabled: saving,
            size: "large",
            className: "!rounded-xl",
          }}
          closable={!saving}
          mask={{ closable: !saving }}
          keyboard={!saving}
          centered
          width="94%"
          style={{ maxWidth: 600 }}
        >
          {pendingCheque && (
            <div className="space-y-5 pt-3">
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-blue-900 text-4xl text-white shadow-lg shadow-blue-100 ring-8 ring-blue-50">
                  <FileProtectOutlined />
                </div>
                <h2 className="mt-6 text-2xl font-semibold text-slate-900">
                  กรุณาตรวจสอบข้อมูล
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  ตรวจสอบรายละเอียดใบนำฝากเช็คก่อนยืนยันส่งข้อมูล
                </p>
              </div>
              <dl className="grid grid-cols-1 gap-x-4 gap-y-2 rounded-2xl border border-slate-100 bg-slate-50 p-5 text-sm text-slate-700 sm:grid-cols-[auto_minmax(0,1fr)] [&_dd]:min-w-0 [&_dd]:break-words [&_dd]:font-medium [&_dt]:text-slate-500">
                <dt className="col-span-full mb-2 flex items-center gap-2 !text-blue-700 font-semibold">
                  <UserOutlined /> ข้อมูลลูกค้า
                </dt>
                <dt>CustID และชื่อลูกค้า :</dt>
                <dd>
                  {customerCustId || "-"} : {customerName}
                </dd>
                {vanNo && (
                  <>
                    <dt>เลข VANNO :</dt>
                    <dd>{vanNo}</dd>
                  </>
                )}
              </dl>
              <dl className="grid grid-cols-1 gap-x-4 gap-y-3 rounded-2xl border border-slate-200 p-5 text-sm text-slate-700 sm:grid-cols-[auto_minmax(0,1fr)] [&_dd]:min-w-0 [&_dd]:break-words [&_dd]:font-medium [&_dt]:text-slate-500">
                <dt className="col-span-full mb-1 flex items-center gap-2 !text-blue-700 font-semibold">
                  <BankOutlined /> รายละเอียดเช็ค
                </dt>
                <dt>ธนาคารที่นำฝาก :</dt>
                <dd>{getBankName(pendingCheque.bankReceipt)}</dd>
                <dt className="self-center">จำนวนเงิน :</dt>
                <dd className="text-2xl font-semibold tabular-nums text-blue-700">
                  {pendingCheque.amount.toLocaleString("th-TH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  บาท
                </dd>
                <dt>เลขที่เช็ค :</dt>
                <dd className="break-all">{pendingCheque.checkNo}</dd>
                <dt>ธนาคารเจ้าของเช็ค :</dt>
                <dd>{getBankName(pendingCheque.bankType)}</dd>
                <dt>สาขา :</dt>
                <dd className="break-all">{pendingCheque.bankBranch}</dd>
                <dt>วันที่ครบกำหนด :</dt>
                <dd>
                  {dayjs(pendingCheque.billDate)
                    .locale("th")
                    .format("D MMMM BBBB")}
                </dd>
              </dl>
              {error && (
                <p className="text-sm text-red-600" role="alert">
                  {error}
                </p>
              )}
              <div className="flex items-start gap-3 rounded-xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm font-medium text-orange-600">
                <ExclamationCircleOutlined className="mt-0.5 text-lg" />
                <p>ถ้าหากข้อมูลถูกต้องแล้วระบบจะส่งข้อมูลไปยังแผนกการเงิน</p>
              </div>
            </div>
          )}
        </Modal>
      </>
    </ConfigProvider>
  );
}
