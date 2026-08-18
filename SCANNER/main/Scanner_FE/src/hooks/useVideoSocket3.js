import { useState, useRef, useEffect } from 'react';

function useVideoSocket3(serverUrl, roomId, maxFps = 25) {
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
        let active = true;
        let currentSocket = null;

        const loadSocketIO = () => {
            return new Promise((resolve, reject) => {
                if (window.io) {
                    resolve(window.io);
                    return;
                }

                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.7.2/socket.io.js';
                script.onload = () => resolve(window.io);
                script.onerror = reject;
                document.head.appendChild(script);
            });
        };

        loadSocketIO().then((io) => {
            if (!active) return;
            const s = io(serverUrl, {
                transports: ['websocket', 'polling'],
                timeout: 10000,
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 2000,
            });
            currentSocket = s;
            setSocket(s);

            s.on('connect', () => {
                setIsConnected(true);
                console.log('🔌 Connected to YOLO server, joining room:', roomId);
                s.emit('join', roomId);
            });

            s.on('disconnect', () => {
                setIsConnected(false);
                setReceivedFrame(null);
                console.log('❌ Disconnected from YOLO server');
            });

            s.on('connect_error', (err) => {
                setIsConnected(false);
                setLastError({ msg: String(err?.message || err) });
                console.error('🚨 Connection error:', err);
            });

            const onStatus = (payload) => {
                if (payload?.room_id && payload.room_id !== roomId) return;
                setStatus(payload);
                console.log('📊 Server status:', payload);
            };

            const onError = (payload) => {
                if (payload?.room_id && payload.room_id !== roomId) return;
                setLastError(payload);
                console.error('🚨 Server error:', payload);
            };

            const onFrame = (payload) => {
                const now = performance.now();
                const minInterval = 1000 / Math.max(1, maxFps);
                if (now - fpsGateRef.current < minInterval) return;
                fpsGateRef.current = now;

                if (payload?.image) {
                    setReceivedFrame(`data:image/jpeg;base64,${payload.image}`);
                }
            };

            const onDetections = (payload) => {
                if (payload?.room_id && payload.room_id !== roomId) return;
                setDetections(payload?.detections || []);
                setDetectionCount(payload?.detection_count ?? 0);
                setInferenceMs(payload?.inference_ms ?? null);
            };

            const onArrival = (payload) => {
                if (payload?.room_id && payload.room_id !== roomId) return;
                setArrival(payload);
                setTimeout(() => setArrival(null), 5000);
                if (payload?.inference_ms != null) setInferenceMs(payload.inference_ms);
            };

            s.on('status', onStatus);
            s.on('error', onError);
            s.on('frame', onFrame);
            s.on('detections', onDetections);
            s.on('vehicle_arrival', onArrival);
            s.on('pong', (d) => console.log('pong:', d));

        }).catch((error) => {
            if (!active) return;
            console.error('Failed to load Socket.IO:', error);
            setLastError({ msg: 'Failed to load Socket.IO library' });
        });

        return () => {
            active = false;
            if (currentSocket) {
                currentSocket.removeAllListeners();
                currentSocket.disconnect();
                currentSocket = null;
            }
        };
    }, [serverUrl, roomId, maxFps]);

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

export default useVideoSocket3;
