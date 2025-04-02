// src/components/ui/tooltip/Tooltip.tsx
'use client';

import * as React from 'react';
import { Tooltip as RadixTooltip, TooltipContent, TooltipTrigger, TooltipProvider, TooltipArrow } from '@radix-ui/react-tooltip';
import './tooltip.css';

interface CustomTooltipProps {
    content: React.ReactNode;
    children: React.ReactNode;
    side?: 'top' | 'right' | 'bottom' | 'left';
}

export function Tooltip({ content, children, side = 'top' }: CustomTooltipProps) {
    return (
        <TooltipProvider>
            <RadixTooltip>
                <TooltipTrigger asChild>
                    {children}
                </TooltipTrigger>
                <TooltipContent
                    className="tooltip-content"
                    side={side}
                    sideOffset={5}
                    align="center"
                >
                    <TooltipArrow className="tooltip-arrow" />
                    {content}
                </TooltipContent>
            </RadixTooltip>
        </TooltipProvider>
    );
}