import React from 'react';
import { Car } from 'lucide-react';

const EventHistory = ({
    catchEventHistory,
    selectedCamera,
    onClearHistory,
    onExportExcel
}) => {
    if (catchEventHistory.length === 0) return null;

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Car size={20} className="text-orange-600" />
                Lịch sử sự kiện xe vào ({catchEventHistory.length})
            </h3>

            <div className="space-y-3 max-h-64 overflow-y-auto">
                {catchEventHistory.map((event) => (
                    <div
                        key={event.id}
                        className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-200"
                    >
                        <div className="flex-1">
                            <div className="font-medium text-slate-800">
                                {event.vehicleCount} xe -{" "}
                                {event.detections.map((d) => d.class_name).join(", ")}
                                {event.plate && (
                                    <span className="ml-2 text-indigo-700 font-bold">
                                        | Biển số: {event.plate}
                                    </span>
                                )}
                            </div>
                            <div className="text-sm text-slate-500 mt-1">
                                {event.fullTimestamp} | {event.inferenceTime.toFixed(2)}ms
                                | Camera {parseInt(selectedCamera) + 1}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex gap-2 mt-4">
                <button
                    onClick={onClearHistory}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                >
                    Xóa lịch sử
                </button>
                <button
                    onClick={onExportExcel}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                    Xuất Excel
                </button>
            </div>
        </div>
    );
};

export default EventHistory;
