// src/components/ui/tooltip/Tooltip.tsx
'use client';

import * as React from 'react';
import { Tooltip as RadixTooltip, TooltipContent, TooltipTrigger } from '@radix-ui/react-tooltip';

interface CustomTooltipProps {
    content: React.ReactNode;
    children: React.ReactNode;
    side?: 'top' | 'right' | 'bottom' | 'left';
}

export function Tooltip({ content, children, side = 'top' }: CustomTooltipProps) {
    return (
        <RadixTooltip>
            <TooltipTrigger asChild>
                {children}
            </TooltipTrigger>
            <TooltipContent
                className="bg-gray-800 text-white text-xs px-2 py-1 rounded"
                side={side}
                sideOffset={5}
            >
                {content}
            </TooltipContent>
        </RadixTooltip>
    );
}