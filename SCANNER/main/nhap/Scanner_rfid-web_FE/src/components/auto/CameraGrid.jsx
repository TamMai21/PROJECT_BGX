import React from 'react';
import { Camera, Zap } from 'lucide-react';

const CameraGrid = ({
    localVideoRef1,
    localVideoRef3,
    isLocalStreaming1,
    isLocalStreaming3,
    isServerStreaming,
    yoloReceivedFrame,
    yoloConnected,
    config
}) => {
    return (
        <div className="grid lg:grid-cols-3 gap-6 mb-6">
            {/* Camera 1 - Droidcam */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100">
                    <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <Camera size={20} />
                        Cam 1 (Droidcam)
                    </h3>
                    <div className="text-xs text-slate-500 mt-1">
                        {isLocalStreaming1 && localVideoRef1.current
                            ? `${localVideoRef1.current.videoWidth || "?"}x${localVideoRef1.current.videoHeight || "?"}px`
                            : "Không hoạt động"}
                    </div>
                </div>
                <div className="relative bg-slate-900 aspect-video">
                    <video
                        ref={localVideoRef1}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                    />
                    {isLocalStreaming1 && (
                        <div className="absolute top-3 left-3 bg-green-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                            CAM 1 LIVE
                        </div>
                    )}
                    {!isLocalStreaming1 && (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                            <div className="text-center">
                                <Camera size={48} className="mx-auto mb-3 opacity-50" />
                                <p className="text-lg font-medium">Cam 1 chưa được bật</p>
                                <p className="text-sm">Nhấn Bật Cam 1 (Droidcam)</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Camera 2 - YOLO */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100">
                    <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <Zap size={20} />
                        Cam 2 (YOLO)
                    </h3>
                    <div className="text-xs text-slate-500 mt-1">
                        {yoloReceivedFrame ? "Nhận dữ liệu từ server " : "Chờ dữ liệu "}
                        {config.syncMode && (
                            <span className="ml-2 text-purple-600">Đồng bộ</span>
                        )}
                    </div>
                </div>
                <div className="relative bg-slate-900 aspect-video">
                    {yoloReceivedFrame ? (
                        <img
                            src={yoloReceivedFrame}
                            alt="YOLO Processed Stream"
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                            <div className="text-center">
                                <Zap size={48} className="mx-auto mb-3 opacity-50" />
                                <p className="text-lg font-medium">
                                    {yoloConnected
                                        ? isServerStreaming
                                            ? "Chờ khung hình từ server"
                                            : config.syncMode
                                                ? "Bật camera để tự động stream"
                                                : "Stream chưa được bắt đầu"
                                        : "Chưa kết nối server"}
                                </p>
                            </div>
                        </div>
                    )}
                    {isServerStreaming && yoloReceivedFrame && (
                        <div className="absolute top-3 left-3 bg-red-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                            YOLO LIVE
                        </div>
                    )}
                </div>
            </div>

            {/* Camera 3 - Webcam */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100">
                    <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <Camera size={20} />
                        Cam 3 (Webcam rời)
                    </h3>
                    <div className="text-xs text-slate-500 mt-1">
                        {isLocalStreaming3 && localVideoRef3.current
                            ? `${localVideoRef3.current.videoWidth || "?"}x${localVideoRef3.current.videoHeight || "?"}px`
                            : "Không hoạt động"}
                    </div>
                </div>
                <div className="relative bg-slate-900 aspect-video">
                    <video
                        ref={localVideoRef3}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                    />
                    {isLocalStreaming3 && (
                        <div className="absolute top-3 left-3 bg-blue-600 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                            CAM 3 LIVE
                        </div>
                    )}
                    {!isLocalStreaming3 && (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                            <div className="text-center">
                                <Camera size={48} className="mx-auto mb-3 opacity-50" />
                                <p className="text-lg font-medium">Cam 3 chưa được bật</p>
                                <p className="text-sm">Nhấn Bật Cam 3 (Webcam)</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CameraGrid;
