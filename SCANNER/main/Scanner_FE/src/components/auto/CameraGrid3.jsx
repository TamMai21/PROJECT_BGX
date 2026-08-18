import React from 'react';
import { Camera, Zap } from 'lucide-react';

const CameraGrid3 = ({
    localVideoRef,
    isLocalStreaming,
    selectedCamera,
    config,
    receivedFrame,
    isServerStreaming,
    isConnected,
    detectionCount
}) => {
    return (
        <div className="grid lg:grid-cols-2 gap-6 mb-6">
            {/* Local Camera View */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100">
                    <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <Camera size={20} />
                        Video gốc (Camera {parseInt(selectedCamera) + 1})
                    </h3>
                    <div className="text-xs text-slate-500 mt-1">
                        {isLocalStreaming && localVideoRef.current
                            ? `${localVideoRef.current.videoWidth || '?'}x${localVideoRef.current.videoHeight || '?'}px`
                            : 'Không hoạt động'
                        }
                        {config.syncMode && <span className="ml-2 text-purple-600">Đồng bộ</span>}
                    </div>
                </div>
                <div className="relative bg-slate-900 aspect-video">
                    <video
                        ref={localVideoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                    />
                    {isLocalStreaming && (
                        <div className="absolute top-3 left-3 bg-green-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                            LOCAL LIVE
                        </div>
                    )}
                    <div className="absolute top-3 right-3 bg-slate-800/90 text-white text-xs font-medium px-2 py-1 rounded-full">
                        Camera {parseInt(selectedCamera) + 1}
                    </div>
                    {!isLocalStreaming && (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                            <div className="text-center">
                                <Camera size={48} className="mx-auto mb-3 opacity-50" />
                                <p className="text-lg font-medium">Camera chưa được bật</p>
                                <p className="text-sm">Chọn camera và nhấn Bật Camera</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* YOLO Processed View */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100">
                    <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <Zap size={20} />
                        Video YOLO (AI Processing Camera {parseInt(selectedCamera) + 1})
                    </h3>
                    <div className="text-xs text-slate-500 mt-1">
                        {receivedFrame ? 'Nhận dữ liệu từ server' : 'Chờ dữ liệu'}
                        {config.syncMode && <span className="ml-2 text-purple-600">Đồng bộ</span>}
                    </div>
                </div>
                <div className="relative bg-slate-900 aspect-video">
                    {receivedFrame ? (
                        <img
                            src={receivedFrame}
                            alt="YOLO Processed Stream"
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                            <div className="text-center">
                                <Zap size={48} className="mx-auto mb-3 opacity-50" />
                                <p className="text-lg font-medium">
                                    {isConnected
                                        ? (isServerStreaming
                                            ? 'Chờ khung hình từ server'
                                            : config.syncMode
                                                ? 'Bật camera để tự động stream'
                                                : 'Stream chưa được bắt đầu')
                                        : 'Chưa kết nối server'}
                                </p>
                            </div>
                        </div>
                    )}
                    {isServerStreaming && receivedFrame && (
                        <div className="absolute top-3 left-3 bg-red-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                            YOLO LIVE
                        </div>
                    )}
                    <div className="absolute top-3 right-3 bg-slate-800/90 text-white text-xs font-medium px-2 py-1 rounded-full">
                        Camera {parseInt(selectedCamera) + 1}
                    </div>
                    {detectionCount > 0 && (
                        <div className="absolute bottom-3 right-3 bg-slate-800/90 text-white text-xs font-medium px-2 py-1 rounded-full">
                            {detectionCount} đối tượng
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CameraGrid3;
