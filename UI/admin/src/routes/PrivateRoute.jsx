import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

const PrivateRoute = ({ children }) => {
    const admin = useSelector((state) => state.admin || state.user);
    const location = useLocation();

    // If redux is still loading the initial session from token
    if (admin && admin.isLoading) {
        return null;
    }

    if (!admin || !admin.isAuthenticated) {
        const fullPath = location.pathname + location.search;
        return <Navigate to={`/admin/login?redirect=${encodeURIComponent(fullPath)}`} replace />;
    }

    return children;
};

export default PrivateRoute;
