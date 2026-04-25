import React, { useLayoutEffect, useRef, useState } from "react";

type Props = {
    children: React.ReactNode;
    /** ยอมให้เล็กสุดเท่าไหร่ เพื่อไม่ให้เล็กเกินอ่านไม่ออก */
    minScale?: number;     // ex. 0.30 = 30%
    /** ไม่ขยายเกิน 100% (กันภาพแตก) */
    maxScale?: number;     // 1 คือเท่าจริง
    className?: string;
    forceContain?: boolean;
};

export default function FitToWidth({
    children,
    minScale = 0.30,
    maxScale = 1,
    className,
    forceContain = false,
}: Props) {
    const outerRef = useRef<HTMLDivElement>(null);
    const innerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    const [h, setH] = useState<number | undefined>(undefined);

    useLayoutEffect(() => {
        if (!outerRef.current || !innerRef.current) return;

        const update = () => {
            const outerW = outerRef.current!.clientWidth;
            const contentW = innerRef.current!.scrollWidth;
            const contentH = innerRef.current!.offsetHeight;

            const ratio = outerW / contentW || 1;
            const fit = Math.min(maxScale, ratio);
            const s = forceContain ? fit : Math.max(minScale, fit);
            setScale(s);
            setH(contentH * s);
        };

        const ro = new ResizeObserver(update);
        ro.observe(outerRef.current);
        ro.observe(innerRef.current);
        update();

        return () => ro.disconnect();
    }, [minScale, maxScale, forceContain]);

    return (
        <div ref={outerRef} className={className} style={{ position: "relative", overflow: "hidden", height: h }}>
            <div
                style={{
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                    width: "max-content",
                }}
            >
                <div ref={innerRef}>{children}</div>
            </div>
        </div>
    );
}
