import React from 'react';
import { Wifi, WifiOff, Monitor, Webcam } from 'lucide-react';

const StatusBar3 = ({
    isConnected,
    config,
    selectedCamera,
    isDetectingPlate,
    isServerStreaming,
    isLocalStreaming,
    totalDetections,
    catchEventHistory,
    lastPlateResult
}) => {
    return (
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6 border border-slate-200">
            <div className="flex flex-wrap gap-4 items-center justify-between">
                <div className="flex gap-4 items-center flex-wrap">
                    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${isConnected
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                        {isConnected ? <Wifi size={16} /> : <WifiOff size={16} />}
                        <span className="font-medium text-sm">
                            {isConnected ? 'Kết nối' : 'Mất kết nối'}
                        </span>
                    </div>

                    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${config.syncMode
                        ? 'bg-purple-50 text-purple-700 border border-purple-200'
                        : 'bg-gray-50 text-gray-600 border border-gray-200'
                        }`}>
                        <Monitor size={16} />
                        <span className="font-medium text-sm">
                            {config.syncMode ? 'Đồng bộ ON' : 'Đồng bộ OFF'}
                        </span>
                    </div>

                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                        <Webcam size={16} />
                        <span className="font-medium text-sm">Camera {parseInt(selectedCamera) + 1}</span>
                    </div>

                    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${config.autoDetectPlate
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : 'bg-gray-50 text-gray-600 border border-gray-200'
                        }`}>
                        <span className="font-medium text-sm">
                            {config.autoDetectPlate ? 'Auto Plate ON' : 'Auto Plate OFF'}
                        </span>
                    </div>

                    {isDetectingPlate && (
                        <div className="flex items-center gap-2 px-3 py-2 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg">
                            <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                            <span className="font-medium text-sm">Đang detect biển số...</span>
                        </div>
                    )}

                    {(isServerStreaming || isLocalStreaming) && (
                        <div className="flex items-center gap-2 px-3 py-2 bg-red-50 text-red-700 border border-red-200 rounded-lg">
                            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                            <span className="font-medium text-sm">LIVE</span>
                        </div>
                    )}
                </div>

                <div className="flex gap-6 text-sm text-slate-600">
                    <div className="flex items-center gap-1">
                        <span className="font-medium">{totalDetections}</span>
                        <span>phát hiện</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <span className="font-medium text-orange-600">{catchEventHistory.length}</span>
                        <span>xe vào</span>
                    </div>
                    {lastPlateResult?.plate && (
                        <div className="flex items-center gap-1">
                            <span className="font-medium text-indigo-600">{lastPlateResult.plate}</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default StatusBar3;
