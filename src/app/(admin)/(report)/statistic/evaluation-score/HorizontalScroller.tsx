import React, { useEffect, useRef, useState } from "react";

type WheelMode = "smart" | "zone" | "shift" | "off";

type Props = {
    children: React.ReactNode;
    className?: string;
    maxHeight?: string | number;
    wheelMode?: WheelMode;        // 👈 ใหม่
    wheelZoneHeight?: number;     // ใช้กับ mode="zone"
    grabToPan?: boolean;          // 👈 ใหม่
};

export default function HorizontalScroller({
    children,
    className = "",
    maxHeight,
    wheelMode = "smart",
    wheelZoneHeight = 72,
    grabToPan = true,
}: Props) {
    const ref = useRef<HTMLDivElement>(null);
    const [atStart, setAtStart] = useState(true);
    const [atEnd, setAtEnd] = useState(false);

    useEffect(() => {
        const el = ref.current!;
        if (!el) return;

        const onScroll = () => {
            setAtStart(el.scrollLeft <= 0);
            setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
        };
        onScroll();
        el.addEventListener("scroll", onScroll, { passive: true });

        const onWheel = (e: WheelEvent) => {
            if (wheelMode === "off") return;

            const canX = el.scrollWidth > el.clientWidth + 1;
            const canY = el.scrollHeight > el.clientHeight + 1;
            const verticalIntent = Math.abs(e.deltaY) > Math.abs(e.deltaX);

            // เงื่อนไขเลือกจับแนวนอน
            let shouldCaptureH = false;

            if (wheelMode === "shift") {
                shouldCaptureH = e.shiftKey;
            } else if (wheelMode === "zone") {
                const y = e.clientY - el.getBoundingClientRect().top;
                shouldCaptureH = y <= wheelZoneHeight;
            } else if (wheelMode === "smart") {
                // ถ้าเลื่อนลงได้จริง (ยังไม่ชนบน/ล่าง) -> ปล่อย Y
                const notAtTop = el.scrollTop > 0;
                const notAtBottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
                if (canY && verticalIntent && (notAtTop && notAtBottom)) {
                    shouldCaptureH = false;
                } else {
                    shouldCaptureH = verticalIntent; // ที่เหลือให้ช่วยหมุนเป็นแนวนอน
                }
            }

            if (shouldCaptureH && canX && verticalIntent && !e.ctrlKey) {
                const before = el.scrollLeft;
                el.scrollLeft += e.deltaY; // หมุนล้อขึ้น/ลง = เลื่อนไปซ้าย/ขวา
                if (el.scrollLeft !== before) {
                    e.preventDefault(); // บล็อกเฉพาะตอนขยับแนวนอนได้จริง
                }
            }
        };

        el.addEventListener("wheel", onWheel, { passive: false });

        return () => {
            el.removeEventListener("scroll", onScroll);
            el.removeEventListener("wheel", onWheel);
        };
    }, [wheelMode, wheelZoneHeight]);

    // Drag-to-pan (แพนสองแกน)
    useEffect(() => {
        if (!grabToPan) return;
        const el = ref.current!;
        if (!el) return;

        let down = false, sx = 0, sy = 0, sl = 0, st = 0;

        const onDown = (e: PointerEvent) => {
            if (e.button !== 0) return;

            // ตรวจสอบว่าเป็น clickable element หรือไม่
            const target = e.target as HTMLElement;
            if (target.closest('[data-clickable]') || target.closest('button') || target.closest('[role="button"]')) {
                return; // ไม่จับ drag สำหรับ clickable elements
            }

            down = true;
            sx = e.clientX; sy = e.clientY;
            sl = el.scrollLeft; st = el.scrollTop;
            el.setPointerCapture(e.pointerId);
            el.style.cursor = "grabbing";
        };
        const onMove = (e: PointerEvent) => {
            if (!down) return;
            el.scrollLeft = sl - (e.clientX - sx);
            el.scrollTop = st - (e.clientY - sy);
        };
        const onUp = () => {
            down = false;
            el.style.cursor = "auto";
        };

        el.addEventListener("pointerdown", onDown);
        el.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        return () => {
            el.removeEventListener("pointerdown", onDown);
            el.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
        };
    }, [grabToPan]);

    const style: React.CSSProperties = {
        WebkitOverflowScrolling: "touch",
        touchAction: "pan-x pan-y",
        ...(maxHeight !== undefined
            ? { maxHeight: typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight }
            : {}),
    };

    return (
        <div className={`relative ${className}`}>
            {/* เงาขอบ แจ้งว่ามีคอลัมน์นอกจอ */}
            {!atStart && <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white to-transparent" />}
            {!atEnd && <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent" />}

            <div
                ref={ref}
                className="overflow-x-auto overflow-y-auto scroll-smooth"
                style={{
                    ...style,
                    // บังคับให้แสดง scrollbar ตลอดเวลา
                    scrollbarWidth: 'auto', // Firefox
                    msOverflowStyle: 'scrollbar', // IE/Edge
                }}
                tabIndex={0} // ให้โฟกัสแล้วใช้ปุ่มลูกศรได้
                onKeyDown={(e) => {
                    if (e.key === "ArrowRight") ref.current?.scrollBy({ left: 80, behavior: "smooth" });
                    if (e.key === "ArrowLeft") ref.current?.scrollBy({ left: -80, behavior: "smooth" });
                    if (e.key === "Home") ref.current?.scrollTo({ left: 0, behavior: "smooth" });
                    if (e.key === "End") ref.current?.scrollTo({ left: ref.current.scrollWidth, behavior: "smooth" });
                }}
            >
                <div style={{ minWidth: "fit-content" }}>{children}</div>
            </div>

            {/* เพิ่ม CSS สำหรับบังคับแสดง scrollbar */}
            <style jsx>{`
                div::-webkit-scrollbar {
                    width: 12px;
                    height: 12px;
                }
                div::-webkit-scrollbar-track {
                    background: #f1f1f1;
                    border-radius: 6px;
                }
                div::-webkit-scrollbar-thumb {
                    background: #c1c1c1;
                    border-radius: 6px;
                }
                div::-webkit-scrollbar-thumb:hover {
                    background: #a8a8a8;
                }
            `}</style>
        </div>
    );
}