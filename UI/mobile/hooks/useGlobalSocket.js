/**
 * useGlobalSocket.js
 * Hook toàn cục kết nối socket thông báo & tự động cập nhật:
 *  1. Số huy hiệu (badge) thông báo chưa đọc trên tab bar
 *  2. Số dư ví điện tử khi nhận thông báo nạp tiền / chuyển khoản
 */
import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import io from 'socket.io-client';
import { Platform } from 'react-native';
import { NOTIFICATION_URL, API_URL } from '@env';
import api from '../customize/axios';
import { setUnreadNotificationCount, fetchUserAccount } from '../redux/slice/userSlice';
import { store } from '../redux/store/store';

const getNotifyServer = () => {
    if (NOTIFICATION_URL && NOTIFICATION_URL !== 'undefined') {
        return NOTIFICATION_URL;
    }
    if (API_URL && API_URL !== 'undefined') {
        return API_URL.includes(':1014') ? API_URL.replace(':1014', ':3001') : API_URL;
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const host = window.location.hostname;
        if (host === 'localhost' || host === '127.0.0.1') {
            return 'http://localhost:3001';
        }
    }
    return 'https://smartpark.cellvany.id.vn';
};

const NOTIFY_SERVER = getNotifyServer();

// Các type thông báo cần reload số dư ví
const BALANCE_RELATED_TYPES = ['deposit', 'PARKING_IN', 'PARKING_OUT', 'transfer', 'payment', 'withdraw'];

export const useGlobalSocket = () => {
    const dispatch = useDispatch();
    const socketRef = useRef(null);

    const user = useSelector(state => state.user);
    const isAuthenticated = user?.isAuthenticated;
    const userInfo = user?.userData?.userData || user?.userData || {};
    const userCode = userInfo?.userCode || '';

    useEffect(() => {
        if (!isAuthenticated || !userCode) return;

        // Fetch số thông báo chưa đọc ban đầu
        const fetchInitialUnreadCount = async () => {
            try {
                const response = await api.get(`/api/notifications/${userCode}`, { timeout: 5000 });
                const notifications = response.data || [];
                const unread = notifications.filter(n => !n.isRead).length;
                dispatch(setUnreadNotificationCount(unread));
            } catch (err) {
                // Bỏ qua nếu server thông báo chưa sẵn sàng
            }
        };

        fetchInitialUnreadCount();

        // Tránh tạo socket trùng
        if (socketRef.current) return;

        let socket = null;
        try {
            socket = io(NOTIFY_SERVER, {
                withCredentials: true,
                transports: ['websocket', 'polling'],
                timeout: 8000,
                reconnection: true,
                reconnectionDelay: 3000,
                reconnectionAttempts: 5,
            });
            socketRef.current = socket;

            socket.on('connect', () => {
                console.log('🌐 [GlobalSocket] Đã kết nối server thông báo:', NOTIFY_SERVER);
                socket.emit('register', userCode);
            });

            socket.on('new_notification', (data) => {
                console.log('🔔 [GlobalSocket] Nhận thông báo mới:', data?.type, data?.title);

                // Lấy lại count thực tế từ server
                api.get(`/api/notifications/${userCode}`, { timeout: 5000 })
                    .then(res => {
                        const unread = (res.data || []).filter(n => !n.isRead).length;
                        dispatch(setUnreadNotificationCount(unread));
                    })
                    .catch(() => {
                        // Nếu không fetch được thì increment +1 từ store hiện tại
                        const currentCount = store.getState().user.unreadNotificationCount || 0;
                        dispatch(setUnreadNotificationCount(currentCount + 1));
                    });

                // Tự động cập nhật số dư ví nếu liên quan đến tiền
                const notiType = (data?.type || '').toUpperCase();
                const isBalanceRelated = BALANCE_RELATED_TYPES.some(t =>
                    notiType === t.toUpperCase() || notiType.includes(t.toUpperCase())
                );

                if (isBalanceRelated) {
                    console.log('💰 [GlobalSocket] Cập nhật số dư ví tự động...');
                    dispatch(fetchUserAccount());
                }
            });

            socket.on('disconnect', () => {
                console.log('🔌 [GlobalSocket] Mất kết nối server thông báo');
            });

            socket.on('connect_error', (err) => {
                console.log('❌ [GlobalSocket] Lỗi kết nối socket:', err?.message);
            });

        } catch (err) {
            console.log('❌ [GlobalSocket] Không thể khởi tạo socket:', err?.message);
        }

        return () => {
            try {
                if (socket) {
                    socket.off('new_notification');
                    socket.disconnect();
                }
            } catch (e) {
                // ignore
            }
            socketRef.current = null;
        };
    }, [isAuthenticated, userCode, dispatch]);
};
