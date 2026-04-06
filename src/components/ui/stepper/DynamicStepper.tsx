import React from 'react';

export interface StepData {
  stepNumber: number;
  title: string;
  name?: string;
  position?: string;
  dateTime?: string;
  remark?: string;
  isActive?: boolean;
}

interface DynamicStepperProps {
  steps: StepData[];
}

const DynamicStepper: React.FC<DynamicStepperProps> = ({ steps }) => {
  return (
    <div className="flex flex-col sm:flex-row items-start justify-between w-full gap-0">
      {steps.map((step, index) => {
        const isFirst = index === 0;
        const isLast = index === steps.length - 1;
        const lineColor = step.isActive ? 'bg-green-500' : 'bg-gray-200';
        return (
          <div key={step.stepNumber} className="flex flex-col items-center mt-4 sm:mt-0 w-full relative">
            <div className="flex items-center">
              {/* Left line (hide for first step) */}
              {!isFirst && (
                <div
                  className={`hidden ${lineColor} sm:block ${isLast ? 'w-full h-1  absolute right-1/2' : 'w-full z-1 absolute h-1 '}`}
                  style={{ height: '4px' }}
                ></div>
              )}

              {/* Circle with number */}
              <div
                className={`flex items-center justify-center w-8 h-8 border ${step.isActive ? 'border-green-500 text-white bg-green-600' : 'border-gray-300 text-gray-500 bg-white'} rounded-full z-10`}
              >
                {step.stepNumber}
              </div>

              {/* Right line (hide for last step) */}
              {!isLast && (
                <div
                  className={`hidden ${lineColor} sm:block ${index === 3 ? 'w-10 h-1 ' : index === 4 ? 'w-10 h-1 ' : 'w-full z-1 absolute h-1 '}`}
                  style={{ height: '4px' }}
                ></div>
              )}
            </div>

            {/* Step details */}
            <div className="text-center mt-2">
              <div className="text-xs font-medium text-orange-500">{step.title}</div>
              {step.name && (
                <div className="text-[11px] text-gray-500 text-overflow-ellipsis whitespace-nowrap pr-2">{step.name}</div>
              )}
              {step.position && (
                <div className="text-[10px] text-gray-500 text-overflow-ellipsis whitespace-nowrap pr-2 max-w-full">{step.position}</div>
              )}
              {step.dateTime && (
                <div className="text-[10px] text-blue-500 text-overflow-ellipsis whitespace-nowrap pr-2 max-w-full">{step.dateTime}</div>
              )}
              {step.remark && (
                <div className="text-[10px] text-red-500 text-overflow-ellipsis whitespace-nowrap pr-2 max-w-full font-semibold">{step.remark}</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default DynamicStepper;
