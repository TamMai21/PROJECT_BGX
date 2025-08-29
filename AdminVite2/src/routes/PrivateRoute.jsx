import React, { useContext, useEffect } from 'react';
import { Route } from 'react-router-dom';
import { AdminContext } from '../context/AdminContext';
import { Navigate } from 'react-router-dom/dist';



const PrivateRoute = ({ children }) => {

    // const { user } = useContext(UserContext)
    const admin = useSelector(state => state.admin)
    console.log('admin from useSelector at PrivateROute: ', admin);

    return admin && admin.isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default PrivateRoute;