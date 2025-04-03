// components/ProgressBar.tsx
// import React from 'react';
// interface ProgressBarProps {
//   value: number; // Value of the progress bar (0-100)
// }

// const ProgressBar: React.FC<ProgressBarProps> = ({ value }) => {
//   const clampedValue = Math.min(100, Math.max(0, value)); // Ensure value is within 0-100

//   return (
//     <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
//       <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${clampedValue}%` }}>{clampedValue}</div>
//     </div>
//   );
// };

// export default ProgressBar;



// components/ProgressBar.tsx

import React from 'react';

interface ProgressBarProps {
  value: number;
  height?: string; // Optional height prop
  displayText?: boolean; // Optional prop to display the value as text
}

const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  height = '2.5', // Default height
  displayText = false,
}) => {
  const clampedValue = Math.min(100, Math.max(0, value));
  const heightClass = `h-${height}`; // Dynamically generate height class

  return (
    <div className={`w-full bg-gray-200 rounded-full ${heightClass} dark:bg-gray-700 relative`}>
      <div
        className={`bg-green-100 dark:bg-green-900  rounded-full ${heightClass}`}
        style={{ width: `${clampedValue}%` }}
      ></div>
      {displayText && (
        <div className="absolute inset-0 flex items-center justify-center text-sm font-medium text-green-800 dark:text-green-300">
          {clampedValue}%
        </div>
      )}
    </div>
  );
};

export default ProgressBar;