import React from "react";

/** ---------- Types ---------- */
interface VehicleData {
    id: number;
    registration: string;
    number: string;
    repairMinutes: number;
    pmMinutes: number;
    remarks?: string;
    remarksG?: string;
    remarksY?: string;
    /** minutes for day 1..31 (G row) */
    dailyHours: number[];
    /** minutes for day 1..31 (Y row) - optional */
    dailyHoursY?: number[];
}

interface SectionData {
    title: string;
    vehicles: VehicleData[];
}

/** ---------- Demo data (same structure as before) ---------- */
// ฟังก์ชันสร้าง mock data ที่ปรับตามจำนวนวัน
const createMockData = (dayCount: number): SectionData[] => {
    return [
        {
            title: "ประเภทรถ/เครื่องจักร : ซ่อม/บริการ รถคอนกรีตผสม (A5)",
            vehicles: [
                {
                    id: 1,
                    registration: "70-5286",
                    number: "C1-21",
                    repairMinutes: 270,
                    pmMinutes: 0,
                    remarks: "รหัสใหม่ B1-30",
                    dailyHours: [240, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                    // ตัวอย่าง Y มีค่าเล็กน้อย
                    dailyHoursY: [0, 0, 0, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                },
                {
                    id: 2,
                    registration: "70-5287",
                    number: "C1-22",
                    repairMinutes: 30,
                    pmMinutes: 0,
                    remarks: "รหัสใหม่ B1-32",
                    dailyHours: [0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                    // ตัวอย่าง Y มีค่า 45 นาทีวันที่ 6 และ 15 นาทีวันที่ 23
                    dailyHoursY: [0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 15, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                },
                {
                    id: 3,
                    registration: "70-5288",
                    number: "C1-23",
                    repairMinutes: 30,
                    pmMinutes: 0,
                    remarks: "รหัสใหม่ B1-40",
                    dailyHours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                },
                {
                    id: 4,
                    registration: "70-5289",
                    number: "C1-24",
                    repairMinutes: 270,
                    pmMinutes: 0,
                    remarks: "",
                    dailyHours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 240, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, dayCount),
                },
                {
                    id: 5,
                    registration: "70-5290",
                    number: "C1-25",
                    repairMinutes: 0,
                    pmMinutes: 0,
                    remarks: "",
                    dailyHours: Array(dayCount).fill(0),
                },
                {
                    id: 6,
                    registration: "70-5291",
                    number: "C1-26",
                    repairMinutes: 30,
                    pmMinutes: 0,
                    remarks: "",
                    dailyHours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0].slice(0, dayCount),
                },
                {
                    id: 7,
                    registration: "70-5292",
                    number: "C1-27",
                    repairMinutes: 30,
                    pmMinutes: 0,
                    remarks: "",
                    dailyHours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0].slice(0, dayCount),
                    // ตัวอย่าง Y มีค่า 60 นาทีวันที่ 29 (ถ้ามี)
                    dailyHoursY: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 60, 0, 0].slice(0, dayCount),
                },
            ],
        },
    ];
};

/** ---------- Helpers ---------- */
// คำนวณจำนวนวันในเดือนที่เลือก
const getDaysInMonth = (monthYear: string): number => {
    if (!monthYear) return 30; // default fallback

    try {
        const [year, month] = monthYear.split('-').map(Number);
        if (isNaN(year) || isNaN(month)) return 30;

        // สร้าง Date object สำหรับวันที่ 1 ของเดือนถัดไป แล้วลบ 1 วัน
        const nextMonth = new Date(year, month, 0);
        return nextMonth.getDate();
    } catch (error) {
        return 30; // fallback
    }
};

// รับ props สำหรับเดือนและปี
interface DataTableMaintenanceHoursProps {
    data?: SectionData[];
    monthYear?: string; // format: "2025-02"
    loading?: boolean;
}

const getSectionTotals = (vehicles: VehicleData[], dayCount: number) => {
    const dailyTotalsG = Array.from({ length: dayCount }, (_, i) =>
        vehicles.reduce((sum, v) => sum + (v.dailyHours[i] || 0), 0)
    );
    const dailyTotalsY = Array.from({ length: dayCount }, (_, i) =>
        vehicles.reduce((sum, v) => sum + (v.dailyHoursY?.[i] || 0), 0)
    );
    return {
        dailyTotalsG,
        dailyTotalsY,
        totalRepair: vehicles.reduce((s, v) => s + v.repairMinutes, 0),
        totalPM: vehicles.reduce((s, v) => s + v.pmMinutes, 0),
    };
};

/** ---------- Component ---------- */
const DataTableMaintenanceHours: React.FC<DataTableMaintenanceHoursProps> = ({ data, monthYear, loading }) => {
    // คำนวณจำนวนวันในเดือนที่เลือก
    const dayCount = getDaysInMonth(monthYear || '');

    return (
        <div className="w-full overflow-x-auto">
            <div className="min-w-[1600px] relative">
                <div className="border border-gray-300 bg-white">
                    {/* ===== Header ===== */}
                    <div
                        className="
                            grid
                            [grid-template-rows:44px_34px]
                            grid-cols-[48px_192px_120px_48px_1fr_140px_140px_160px]
                            bg-gray-100 sticky top-0 z-30
                        "
                        style={{ position: 'sticky', top: 0 }}
                    >
                        {/* left, row-span */}
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 sticky left-0 bg-gray-100 z-10">ที่</div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 sticky left-[48px] bg-gray-100 z-10">ทะเบียนรถ/ทะเบียนเครื่องจักร</div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 sticky left-[240px] bg-gray-100 z-10">No.</div>
                        <div className="border border-gray-300 text-center font-bold text-sm p-2 flex items-center justify-center row-span-2 sticky left-[360px] bg-gray-100 z-10">สี</div>

                        <div className="border border-gray-300 border-r-0 text-center font-bold text-sm p-2 flex items-center justify-center">
                            ระบุชั่วโมงการซ่อม/บำรุงรักษา
                        </div>
                        <div className="border border-gray-300 border-l-0 col-span-2"></div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-4 flex items-center justify-center row-span-2 whitespace-nowrap">
                            หมายเหตุ
                        </div>

                        {/* days */}
                        <div className={`border border-gray-300 grid`} style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}>
                            {Array.from({ length: dayCount }, (_, i) => (
                                <div key={i} className="border border-gray-300 text-center font-bold text-xs p-1.5 flex items-center justify-center">
                                    {i + 1}
                                </div>
                            ))}
                        </div>

                        <div className="border border-gray-300 border-l-0 border-r-0 text-center font-bold text-xs md:text-sm px-6 py-1.5 flex items-center justify-center whitespace-nowrap">
                            รวมงานซ่อม (นาที)
                        </div>
                        <div className="border border-gray-300 text-center font-bold text-xs md:text-sm px-6 py-1.5 flex items-center justify-center whitespace-nowrap">
                            รวมงาน PM (นาที)
                        </div>
                    </div>

                    {/* ===== Sections ===== */}
                    {loading ? (
                        <div className="text-center py-8 text-gray-500 font-semibold">
                            กำลังโหลด...
                        </div>
                    ) : data && data.length === 1 && (data[0] as any).noData ? (
                        <div className="text-center py-8 text-gray-500 font-semibold">
                            {(data[0] as any).message || 'ไม่พบข้อมูล'}
                        </div>
                    ) : (
                        (data || createMockData(dayCount)).map((section: SectionData, sectionIdx: number) => {
                            const totals = getSectionTotals(section.vehicles, dayCount);
                            return (
                                <React.Fragment key={sectionIdx}>
                                    {/* section title */}
                                    <div
                                        className="grid grid-cols-[48px_192px_120px_48px_1fr_140px_140px_160px] sticky top-0 z-20"
                                        style={{ position: 'sticky', top: 0 }}
                                    >
                                        <div
                                            className="
                                                col-span-5
                                                sticky left-0 z-20
                                                border border-gray-300
                                                text-left font-bold text-sm p-2
                                                bg-[#fde9d9]
                                                whitespace-nowrap
                                                "
                                        >
                                            {section.title}
                                        </div>
                                        <div className="col-span-3 border-b border-gray-300 bg-gray-50" />
                                    </div>

                                    {/* vehicles */}
                                    {section.vehicles.map((v: VehicleData, rowIndex: number) => {
                                        const remarkG = v.remarksG ?? v.remarks ?? "";
                                        const remarkY = v.remarksY ?? "";
                                        const yHours = v.dailyHoursY || Array(dayCount).fill(0);


                                        return (
                                            <div
                                                key={v.id}
                                                className="
                                                grid
                                                grid-cols-[48px_192px_120px_48px_1fr_140px_140px_160px]
                                                [grid-template-rows:auto_auto]
                                            "
                                            >
                                                {/* ซ้ายรวมสองแถว */}
                                                <div className="border border-gray-300 text-center text-sm p-2 flex items-center justify-center row-span-2 sticky left-0 bg-white z-10">
                                                    {rowIndex + 1}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 flex items-center justify-center row-span-2 sticky left-[48px] bg-white z-10">
                                                    {v.registration}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 flex items-center justify-center row-span-2 sticky left-[240px] bg-white z-10">
                                                    {v.number}
                                                </div>

                                                {/* ----- แถวที่ 1 : G ----- */}
                                                <div
                                                    className={
                                                        "border border-gray-300 text-center text-sm p-0 flex items-center justify-center bg-green-600 text-white sticky left-[360px] z-10"
                                                    }
                                                >
                                                    G
                                                </div>

                                                <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}>
                                                    {v.dailyHours.map((m: number, i: number) => (
                                                        <div
                                                            key={i}
                                                            className={
                                                                "border border-gray-300 text-center text-xs p-1.5 flex items-center justify-center " +
                                                                (m > 0 ? "bg-green-600 text-white font-semibold" : "")
                                                            }
                                                        >
                                                            {m}
                                                        </div>
                                                    ))}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 font-semibold flex items-center justify-center">
                                                    {v.repairMinutes}
                                                </div>
                                                <div className="border border-gray-300 text-center text-sm p-2 flex items-center justify-center">
                                                    {v.pmMinutes}
                                                </div>
                                                <div className="border border-gray-300 text-sm p-2">{remarkG}</div>

                                                {/* ----- แถวที่ 2 : Y ----- */}
                                                <div
                                                    className={
                                                        "border border-gray-300 text-center text-sm p-0 flex items-center justify-center bg-[#fdff00] sticky left-[360px] z-10"
                                                    }
                                                >
                                                    Y
                                                </div>

                                                <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}>
                                                    {yHours.map((m: number, i: number) => (
                                                        <div
                                                            key={i}
                                                            className={
                                                                "border border-gray-300 text-center text-xs p-1.5 flex items-center justify-center " +
                                                                (m > 0 ? "bg-[#fdff00] font-semibold" : "")
                                                            }
                                                        >
                                                            {m}
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="border border-gray-300 text-center text-sm p-2 flex items-center justify-center">0</div>
                                                <div className="border border-gray-300 text-center text-sm p-2 flex items-center justify-center">0</div>
                                                <div className="border border-gray-300 text-sm p-2">{remarkY}</div>
                                            </div>
                                        );
                                    })}

                                    {/* ===== SUMMARY (รวมช่องซ้าย + G/Y) ===== */}
                                    <div
                                        className="
                                        grid
                                        grid-cols-[48px_192px_120px_48px_1fr_140px_140px_160px]
                                        [grid-template-rows:auto_auto]
                                        bg-gray-50
                                    "
                                    >
                                        {/* left merged */}
                                        <div className="border border-gray-300 text-sm p-2 font-bold flex items-center justify-center col-span-3 row-span-2 sticky left-0 bg-gray-50 z-10">
                                            สรุปเวลารวม (นาที)
                                        </div>

                                        {/* G totals */}
                                        <div className="border border-gray-300 text-center text-sm py-1 flex items-center justify-center bg-green-600 text-white font-bold sticky left-[360px] z-10">
                                            G
                                        </div>
                                        <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}>
                                            {totals.dailyTotalsG.map((m: number, i: number) => (
                                                <div key={i} className="border border-gray-300 text-center text-xs p-1.5 font-bold flex items-center justify-center">
                                                    {m === 0 ? 0 : m}
                                                </div>
                                            ))}
                                        </div>
                                        <div className="border border-gray-300 text-center text-sm p-2 bg-[#008001] text-white font-bold flex items-center justify-center">
                                            {totals.totalRepair}
                                        </div>
                                        <div className="border border-gray-300 text-center text-sm p-2 bg-[#808080] text-white font-bold flex items-center justify-center">
                                            {totals.totalPM}
                                        </div>
                                        <div className="border border-gray-300 text-sm p-2 font-bold" />

                                        {/* Y totals (จาก dailyHoursY) */}
                                        <div className="border border-gray-300 text-center text-sm py-1 flex items-center justify-center bg-[#fdff00] text-black font-bold sticky left-[360px] z-10">
                                            Y
                                        </div>
                                        <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}>
                                            {totals.dailyTotalsY.map((m: number, i: number) => (
                                                <div
                                                    key={i}
                                                    className={
                                                        "border border-gray-300 text-center text-xs p-1.5 font-bold flex items-center justify-center"
                                                    }
                                                >
                                                    {m === 0 ? 0 : m}
                                                </div>
                                            ))}
                                        </div>
                                        {/* รวมงานซ่อม/PM ของ Y ยังแสดง 0 ตามฟอร์แมต */}
                                        <div className="border border-gray-300 text-center text-sm p-2 bg-[#fdff00] font-bold flex items-center justify-center">0</div>
                                        <div className="border border-gray-300 text-center text-sm p-2 bg-[#fdff00] font-bold flex items-center justify-center">0</div>
                                        <div className="border border-gray-300 text-sm p-2 font-bold" />
                                    </div>
                                </React.Fragment>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
};

export default DataTableMaintenanceHours;