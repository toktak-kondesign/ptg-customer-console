// import React, { useState, useEffect, useRef } from 'react';

// interface Option {
//   value: string;
//   label: string;
// }

// interface Select2Props {
//   options: Option[];
//   value: string;
//   onChange: (value: string) => void;
//   placeholder?: string;
//   className?: string;
//   disabled?: boolean;
//   isSearchable?: boolean;
// }

// const Select2: React.FC<Select2Props> = ({
//   options,
//   value,
//   onChange,
//   placeholder = 'เลือกตัวเลือก',
//   className = '',
//   disabled = false,
//   isSearchable = true,
// }) => {
//   const [isOpen, setIsOpen] = useState(false);
//   const [searchValue, setSearchValue] = useState('');
//   const selectRef = useRef<HTMLDivElement>(null);
//   const inputRef = useRef<HTMLInputElement>(null);

//   // Find the selected option's label
//   const selectedOption = options.find(option => option.value === value);
//   const displayValue = selectedOption ? selectedOption.label : '';

//   // Filter options based on search term
//   const filteredOptions = isSearchable
//     ? options.filter(option =>
//         option.label.toLowerCase().includes(searchValue.toLowerCase()))
//     : options;

//   // Handle click outside to close dropdown
//   useEffect(() => {
//     const handleClickOutside = (event: MouseEvent) => {
//       if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
//         setIsOpen(false);
//       }
//     };

//     document.addEventListener('mousedown', handleClickOutside);
//     return () => {
//       document.removeEventListener('mousedown', handleClickOutside);
//     };
//   }, []);

//   // Focus the search input when dropdown opens
//   useEffect(() => {
//     if (isOpen && isSearchable && inputRef.current) {
//       inputRef.current.focus();
//     }
//   }, [isOpen, isSearchable]);

//   const handleOptionClick = (optionValue: string) => {
//     onChange(optionValue);
//     setIsOpen(false);
//     setSearchValue('');
//   };

//   const toggleDropdown = () => {
//     if (!disabled) {
//       setIsOpen(!isOpen);
//       setSearchValue('');
//     }
//   };

//   return (
//     <div
//       className={`relative ${className}`}
//       ref={selectRef}
//     >
//       <div
//         className={`flex items-center w-full rounded-md border border-gray-300 px-3 py-2 text-sm cursor-pointer ${
//           disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
//         }`}
//         onClick={toggleDropdown}
//       >
//         <div className="flex-grow truncate">
//           {value ? displayValue : <span className="text-gray-400">{placeholder}</span>}
//         </div>
//         <div className="ml-2">
//           <svg
//             className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
//             fill="none"
//             stroke="currentColor"
//             viewBox="0 0 24 24"
//             xmlns="http://www.w3.org/2000/svg"
//           >
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
//           </svg>
//         </div>
//       </div>

//       {isOpen && (
//         <div className="absolute z-10 mt-1 w-full rounded-md border border-gray-300 bg-white shadow-lg">
//           {isSearchable && (
//             <div className="p-2 border-b">
//               <input
//                 ref={inputRef}
//                 type="text"
//                 value={searchValue}
//                 onChange={(e) => setSearchValue(e.target.value)}
//                 className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
//                 placeholder="ค้นหา..."
//                 onClick={(e) => e.stopPropagation()}
//               />
//             </div>
//           )}
//           <ul className="max-h-60 overflow-y-auto py-1">
//             {filteredOptions.length > 0 ? (
//               filteredOptions.map((option) => (
//                 <li
//                   key={option.value}
//                   className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 ${
//                     option.value === value ? 'bg-blue-50 text-blue-700' : ''
//                   }`}
//                   onClick={() => handleOptionClick(option.value)}
//                 >
//                   {option.label}
//                 </li>
//               ))
//             ) : (
//               <li className="px-3 py-2 text-sm text-gray-500">ไม่พบข้อมูล</li>
//             )}
//           </ul>
//         </div>
//       )}
//     </div>
//   );
// };

// export default Select2;

import React, { useState, useEffect, useRef } from 'react';

interface Option {
  value: string;
  label: string;
}

interface Select2Props {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  isSearchable?: boolean;
  required?: boolean;
  hint?: string; // Optional feedback/hint
  isClearable?: boolean; // Optional clear button
  instanceId?: string; // Optional for hydration
  'aria-activedescendant'?: string; // Optional for hydration
  onMenuScrollToBottom?: () => void; // Added for infinite scroll
  onInputChange?: (value: string) => void; // Added for server-side search
}

const Select2: React.FC<Select2Props> = ({
  options,
  value,
  onChange,
  placeholder = 'เลือกตัวเลือก',
  className = '',
  disabled = false,
  isSearchable = true,
  required = false,
  hint,
  isClearable = false,
  instanceId,
  'aria-activedescendant': ariaActiveDescendant,
  onMenuScrollToBottom,
  onInputChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [touched, setTouched] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);

  const selectRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = options.find((option) => option.value === value);
  const displayValue = selectedOption ? selectedOption.label : '';
  const filteredOptions = isSearchable
    ? options.filter((option) => option.label.toLowerCase().includes(searchValue.toLowerCase()))
    : options;
  const displayedOptions = filteredOptions.slice(0, visibleCount);

  const showRequiredError = required && touched && !value;

  // Reset visible count when search value changes
  useEffect(() => {
    setVisibleCount(20);
  }, [searchValue, isOpen]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchValue(val);
    if (onInputChange) {
      onInputChange(val);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setTouched(true);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (isOpen && isSearchable && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen, isSearchable]);

  const handleOptionClick = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
    setTouched(true);
    setSearchValue('');
  };

  const toggleDropdown = () => {
    if (!disabled) {
      setIsOpen(!isOpen);
      if (!isOpen) setTouched(true);
      setSearchValue('');
    }
  };

  const clearSelection = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent dropdown toggle
    onChange('');
    setSearchValue('');
    setTouched(true);
  };

  const handleScroll = (e: React.UIEvent<HTMLUListElement>) => {
    const target = e.currentTarget;
    if (target.scrollHeight - target.scrollTop - target.clientHeight < 1) {
      setVisibleCount(prev => prev + 20); // Load 20 more on scroll
      if (onMenuScrollToBottom) {
        onMenuScrollToBottom();
      }
    }
  };

  return (
    <div className={`relative ${className}`} ref={selectRef} id={instanceId}>
      <div
        className={`flex items-center w-full rounded-lg border px-4 py-3 text-sm cursor-pointer transition-all
          ${disabled
            ? 'bg-gray-100 cursor-not-allowed text-gray-400 border-gray-300'
            : showRequiredError
              ? 'border-error-500 text-error-700 bg-white'
              : 'border-gray-300 text-gray-800 bg-white hover:border-brand-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white'
          }
        `}
        onClick={toggleDropdown}
      >
        <div className="flex-grow truncate">
          {value ? displayValue : <span className="text-gray-400">{placeholder}</span>}
        </div>

        {/* Clear button */}
        {!disabled && value && isClearable && (
          <button
            type="button"
            onClick={clearSelection}
            className="text-gray-400 hover:text-gray-700 focus:outline-none mr-2"
            aria-label="Clear selection"
          >
            &#x2715;
          </button>
        )}

        <div className="ml-2">
          <svg
            className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-gray-300 bg-white shadow-lg">
          {isSearchable && (
            <div className="p-2 border-b">
              <input
                ref={inputRef}
                type="text"
                value={searchValue}
                onChange={handleSearchChange}
                className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="ค้นหา..."
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}
          <ul className="max-h-60 overflow-y-auto py-1" onScroll={handleScroll}>
            {displayedOptions.length > 0 ? (
              displayedOptions.map((option) => (
                <li
                  key={option.value}
                  className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 ${option.value === value ? 'bg-blue-50 text-blue-700' : ''
                    }`}
                  onClick={() => handleOptionClick(option.value)}
                >
                  {option.label}
                </li>
              ))
            ) : (
              <li className="px-3 py-2 text-sm text-gray-500">ไม่พบข้อมูล</li>
            )}
          </ul>
        </div>
      )}

      {/* Feedback Text */}
      <div className="mt-1.5 text-xs">
        {showRequiredError ? (
          <p className="text-error-500">โปรดระบุข้อมูล</p>
        ) : hint ? (
          <p className="text-gray-500">{hint}</p>
        ) : null}
      </div>
    </div>
  );
};

export default Select2;
