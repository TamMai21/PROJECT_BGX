import { useState, useEffect, useRef } from 'react';

function useVideoSocket(serverUrl, roomId, maxFps = 25, cameraId) {
    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [receivedFrame, setReceivedFrame] = useState(null);
    const [detections, setDetections] = useState([]);
    const [arrival, setArrival] = useState(null);
    const [inferenceMs, setInferenceMs] = useState(null);
    const [detectionCount, setDetectionCount] = useState(0);
    const [status, setStatus] = useState(null);
    const [lastError, setLastError] = useState(null);
    const fpsGateRef = useRef(0);

    useEffect(() => {
        const loadSocketIO = () => {
            return new Promise((resolve, reject) => {
                if (window.io) {
                    resolve(window.io);
                    return;
                }
                const script = document.createElement("script");
                script.src = "https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.7.2/socket.io.js";
                script.onload = () => resolve(window.io);
                script.onerror = reject;
                document.head.appendChild(script);
            });
        };

        loadSocketIO()
            .then((io) => {
                const s = io(serverUrl, {
                    transports: ["polling", "websocket"],
                    timeout: 10000,
                    reconnection: true,
                    reconnectionAttempts: 5,
                    reconnectionDelay: 2000,
                    query: { cameraId },
                });
                setSocket(s);

                s.on("connect", () => {
                    setIsConnected(true);
                    console.log("Connected to server, joining room:", roomId);
                    s.emit("join", roomId);
                });

                s.on("disconnect", () => {
                    setIsConnected(false);
                    setReceivedFrame(null);
                    console.log("Disconnected from server");
                });

                s.on("connect_error", (err) => {
                    setIsConnected(false);
                    setLastError({ msg: String(err?.message || err) });
                    console.error("Connection error:", err);
                });

                const onStatus = (payload) => {
                    if (payload?.room_id && payload.room_id !== roomId) return;
                    setStatus(payload);
                    console.log("Server status:", payload);
                };

                const onError = (payload) => {
                    if (payload?.room_id && payload.room_id !== roomId) return;

                    console.error(`🚨 [${roomId}] Server error:`, payload);
                    console.log(`🔍 [${roomId}] Error timestamp:`, new Date().toLocaleTimeString());

                    setLastError(payload);

                    // Handle specific error cases
                    if (payload?.msg?.includes("No active stream")) {
                        console.warn(`🎥 [${roomId}] No active stream detected - clearing frame data`);
                        // Reset received frame to show proper status
                        setReceivedFrame(null);
                        setIsConnected(false);
                    }
                };

                const onFrame = (payload) => {
                    const now = performance.now();
                    const minInterval = 1000 / Math.max(1, maxFps);
                    if (now - fpsGateRef.current < minInterval) return;
                    fpsGateRef.current = now;

                    console.log("Received frame payload:", payload);
                    if (payload?.image) {
                        setReceivedFrame(`data:image/jpeg;base64,${payload.image}`);
                    }
                };

                const onDetections = (payload) => {
                    if (payload?.room_id && payload.room_id !== roomId) return;
                    setDetections(payload?.detections || []);
                    setDetectionCount(payload?.detection_count ?? 0);
                    setInferenceMs(payload?.inference_ms ?? null);
                    console.log("Detections received:", payload);
                };

                const onArrival = (payload) => {
                    if (payload?.room_id && payload.room_id !== roomId) return;
                    setArrival(payload);
                    setTimeout(() => setArrival(null), 5000);
                    if (payload?.inference_ms != null) {
                        setInferenceMs(payload.inference_ms);
                    }
                    console.log("Vehicle arrival detected:", payload);
                };

                s.on("status", onStatus);
                s.on("error", onError);
                s.on("frame", onFrame);
                s.on("detections", onDetections);
                s.on("vehicle_arrival", onArrival);
                s.on("pong", (d) => console.log("pong:", d));

                return () => {
                    s.off("status", onStatus);
                    s.off("error", onError);
                    s.off("frame", onFrame);
                    s.off("detections", onDetections);
                    s.off("vehicle_arrival", onArrival);
                    s.disconnect();
                };
            })
            .catch((error) => {
                console.error("Failed to load Socket.IO:", error);
                setLastError({ msg: "Failed to load Socket.IO library" });
            });
    }, [serverUrl, roomId, maxFps, cameraId]);

    return {
        socket,
        isConnected,
        receivedFrame,
        setReceivedFrame,
        detections,
        arrival,
        status,
        lastError,
        inferenceMs,
        detectionCount,
    };
}

export default useVideoSocket;
