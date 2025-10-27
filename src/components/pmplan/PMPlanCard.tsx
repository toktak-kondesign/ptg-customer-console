import * as React from "react";
import Image from "next/image";

export interface PMPlanCardProps {
    title: string;
    subtitle?: string;
    imageSrc: string;
    imageAlt: string;
    onClick: (e: React.MouseEvent) => void;
    className?: string;
}

export default function PMPlanCard({
    title,
    subtitle = "ตั้งค่าการบำรุงรักษา",
    imageSrc,
    imageAlt,
    onClick,
    className = ""
}: PMPlanCardProps) {
    return (
        <div
            className={`flex justify-between rounded-2xl border border-gray-100 bg-white p-5 shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03] md:p-6 transition-all PMPlan_Banner cursor-pointer ${className}`}
            onClick={onClick}
        >
            <div className="flex items-center justify-center w-3/12 rounded-xl">
                <Image
                    src={imageSrc}
                    alt={imageAlt}
                    width={16}
                    height={16}
                    style={{ width: 'auto', height: '120px' }}
                    className="ml-4"
                />
            </div>

            <div className="flex justify-between mt-5">
                <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                        {subtitle}
                    </span>
                    <h4 className="mt-2 font-bold text-gray-800 text-title-sm dark:text-white/90">
                        {title}
                    </h4>
                </div>
            </div>
        </div>
    );
}
