import React from 'react';
import { useGlobalSocket } from '../hooks/useGlobalSocket';

/**
 * GlobalSocketProvider
 * Component đặt bên trong Redux Provider để hook useGlobalSocket
 * có thể truy cập store và kết nối socket toàn cục khi user đăng nhập.
 */
const GlobalSocketProvider = ({ children }) => {
    useGlobalSocket();
    return children;
};

export default GlobalSocketProvider;
