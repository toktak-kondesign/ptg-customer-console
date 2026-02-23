import React from 'react'

export default function Load() {
    return (
        <div>
            <div className="flex justify-center items-start p-4"> <div className="bg-white shadow-2xl w-[794px] h-[1123px] p-6 relative overflow-hidden"> {
                /* Shimmer overlay */
            }

                <div className="absolute inset-0 z-10 pointer-events-none"> <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/60 to-transparent" /> </div> {
                    /* Header skeleton */
                }

                <div className="flex items-start justify-between mb-4"> <div className="w-[120px] h-[50px] bg-gray-200 rounded animate-pulse" /> <div className="flex flex-col items-center gap-2"> <div className="w-[280px] h-8 bg-gray-200 rounded animate-pulse" /> <div className="w-[180px] h-4 bg-gray-100 rounded animate-pulse" /> </div> <div className="flex flex-col items-end gap-1"> <div className="w-[140px] h-5 bg-gray-200 rounded animate-pulse" /> <div className="w-[100px] h-4 bg-gray-100 rounded animate-pulse" /> </div> </div> {
                    /* Car info skeleton */
                }

                <div className="flex gap-3 mb-3"> <div className="w-[80px] h-7 bg-green-200 rounded animate-pulse" /> <div className="w-[120px] h-7 bg-gray-200 rounded animate-pulse" /> <div className="flex-1 h-7 bg-gray-100 rounded animate-pulse" /> </div> <div className="flex gap-4 mb-3"> <div className="w-[200px] h-5 bg-gray-100 rounded animate-pulse" /> <div className="w-[200px] h-5 bg-gray-100 rounded animate-pulse" /> </div> {
                    /* Customer info skeleton */
                }

                <div className="border border-gray-200 rounded p-3 mb-3"> <div className="flex gap-3 mb-2"> <div className="w-[70px] h-6 bg-green-200 rounded animate-pulse" /> <div className="flex-1 h-5 bg-gray-100 rounded animate-pulse" /> </div> <div className="grid grid-cols-4 gap-2"> {
                    [...Array(8)].map((_, i) => (<div key={
                        i
                    }

                        className="h-4 bg-gray-100 rounded animate-pulse" />))
                }

                </div> </div> {
                    /* Main content skeleton - 2 columns */
                }

                <div className="grid grid-cols-12 gap-2"> <div className="col-span-7 space-y-2"> {
                    /* Car inspection */
                }

                    <div className="border border-gray-200 rounded p-2"> <div className="w-full h-6 bg-green-200 rounded mb-2 animate-pulse" /> <div className="grid grid-cols-3 gap-2"> <div className="h-[75px] bg-gray-100 rounded animate-pulse" /> <div className="h-[75px] bg-gray-100 rounded animate-pulse" /> <div className="h-[75px] bg-gray-100 rounded animate-pulse" /> </div> </div> {
                        /* Checklist rows */
                    }

                    <div className="border border-gray-200 rounded p-2"> <div className="flex gap-2 mb-2"> <div className="w-[200px] h-5 bg-green-200 rounded animate-pulse" /> <div className="flex-1 h-5 bg-yellow-100 rounded animate-pulse" /> </div> {
                        [...Array(18)].map((_, i) => (<div key={
                            i
                        }

                            className="flex gap-1 mb-1"> <div className="w-5 h-3.5 bg-green-50 rounded animate-pulse" /> <div className="w-[150px] h-3.5 bg-gray-100 rounded animate-pulse" /> <div className="w-5 h-3.5 bg-gray-100 rounded animate-pulse" /> <div className="flex-1 h-3.5 bg-gray-50 rounded animate-pulse" /> </div>))
                    }

                    </div> </div> {
                        /* Right column - service sections */
                    }

                    <div className="col-span-5"> <div className="border border-gray-200 rounded p-2"> <div className="w-full h-6 bg-green-200 rounded mb-2 animate-pulse" /> {
                        [...Array(25)].map((_, i) => (<div key={
                            i
                        }

                            className="flex gap-1 mb-1"> <div className="flex-1 h-3 bg-gray-100 rounded animate-pulse" /> <div className="w-8 h-3 bg-gray-50 rounded animate-pulse" /> <div className="w-10 h-3 bg-gray-50 rounded animate-pulse" /> </div>))
                    }

                    </div> </div> </div> {
                    /* Loading text */
                }

                <div className="absolute inset-0 flex items-center justify-center bg-white/30 z-20"> <div className="flex flex-col items-center gap-3"> <div className="relative w-12 h-12"> <div className="absolute inset-0 border-4 border-gray-200 rounded-full" /> <div className="absolute inset-0 border-4 border-green-500 rounded-full border-t-transparent animate-spin" /> </div> <p className="text-sm font-medium text-gray-500 animate-pulse"> กำลังโหลดข้อมูล... </p> </div> </div> </div> </div>
        </div>
    )
}
