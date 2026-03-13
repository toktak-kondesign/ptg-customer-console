"use client";
import { TabNavigationProps } from "../types/workSuspend";
function TabNavigation({ activeTab, setActiveTab }: TabNavigationProps) {
    const handleTabChange = (tab: string) => {
        setActiveTab(tab);
    };
    const tabNavigation = [
        { id: 'day', label: 'รายวัน', disabled: false },
        { id: 'month', label: 'รายเดือน', disabled: false },
        { id: 'year', label: 'รายปี', disabled: false },
    ];
    return (
        <div className="mb-6">
            <div className="flex bg-blue-50 dark:bg-blue-900/20 rounded-lg p-1">
                {
                    tabNavigation.map((tab) => (
                        <button
                            key={tab.id}
                            className={`px-6 py-3 text-sm font-medium rounded-md transition-all duration-200 ${activeTab === tab.id
                                ? "bg-blue-600 text-white shadow-md"
                                : "text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-800/30"
                                }`}
                            onClick={() => handleTabChange(tab.id)}
                            disabled={tab.disabled}
                        >
                            {tab.label}
                        </button>
                    ))
                }
            </div>
        </div>
    )
}

export default TabNavigation

