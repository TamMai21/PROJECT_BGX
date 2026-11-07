import React from 'react';
import { X } from 'lucide-react';

const EventHistoryModal = ({
    latestCatchEvent,
    selectedCamera,
    config,
    onClose
}) => {
    if (!latestCatchEvent) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-bold text-slate-800">
                            Xe Vào Phát Hiện!
                        </h3>
                        <button
                            onClick={onClose}
                            className="text-slate-400 hover:text-slate-600 p-1"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        {/* Image Section */}
                        <div className="space-y-4">
                            <div className="bg-slate-100 rounded-lg h-64 flex items-center justify-center border-2 border-slate-300">
                                <div className="text-center text-slate-500">
                                    <div className="text-4xl mb-2">📷</div>
                                    <div className="text-sm">Ảnh xe bắt được</div>
                                </div>
                            </div>

                            {latestCatchEvent.plate && (
                                <div className="bg-indigo-50 border-2 border-indigo-300 rounded-lg p-4">
                                    <h4 className="font-bold text-indigo-800 mb-2 text-sm">
                                        Biển số xe:
                                    </h4>
                                    <div className="text-xl font-bold text-indigo-900 text-center py-2 bg-white rounded border-2 border-indigo-400">
                                        {latestCatchEvent.plate}
                                    </div>
                                    {latestCatchEvent.plateImage && (
                                        <div className="mt-3">
                                            <img
                                                src={`data:image/jpeg;base64,${latestCatchEvent.plateImage}`}
                                                alt="Processed plate"
                                                className="w-full rounded border border-indigo-200"
                                            />
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Info Section */}
                        <div className="space-y-4">
                            <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4">
                                <div className="space-y-3">
                                    <div>
                                        <span className="font-semibold text-green-800 text-sm">
                                            Thời gian:
                                        </span>
                                        <div className="text-green-900 font-medium text-lg">
                                            {latestCatchEvent.timestamp}
                                        </div>
                                    </div>
                                    <div>
                                        <span className="font-semibold text-green-800 text-sm">
                                            Số xe:
                                        </span>
                                        <div className="text-green-900 font-bold text-lg">
                                            {latestCatchEvent.vehicleCount} chiếc
                                        </div>
                                    </div>
                                    <div>
                                        <span className="font-semibold text-green-800 text-sm">
                                            Camera:
                                        </span>
                                        <div className="text-green-900 font-medium">
                                            Cam {parseInt(selectedCamera) + 1}
                                        </div>
                                    </div>
                                    <div>
                                        <span className="font-semibold text-green-800 text-sm">
                                            Xử lý:
                                        </span>
                                        <div className="text-green-900 font-medium">
                                            {latestCatchEvent.inferenceTime.toFixed(1)}ms
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {!latestCatchEvent.plate && config.autoDetectPlate && (
                                <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-3 text-sm text-yellow-800">
                                    Không phát hiện biển số
                                </div>
                            )}

                            {latestCatchEvent.detections.length > 0 && (
                                <div>
                                    <h4 className="font-semibold text-slate-800 mb-3">
                                        Chi tiết các xe:
                                    </h4>
                                    <div className="space-y-2">
                                        {latestCatchEvent.detections.map((det, idx) => (
                                            <div
                                                key={idx}
                                                className="bg-slate-50 rounded-lg p-3 border border-slate-300"
                                            >
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="font-semibold text-slate-800 capitalize">
                                                        {det.class_name}
                                                    </span>
                                                    <span className="text-sm text-green-700 font-bold bg-green-100 px-3 py-1 rounded-full">
                                                        {(det.confidence * 100).toFixed(1)}%
                                                    </span>
                                                </div>
                                                <div className="text-sm text-slate-600">
                                                    <span>
                                                        Diện tích: {det.area?.toLocaleString()}px²
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={onClose}
                                className="w-full px-4 py-3 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors font-semibold"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EventHistoryModal;
