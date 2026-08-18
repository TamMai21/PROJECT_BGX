import React, { useContext, useEffect } from 'react';
import { Outlet, Route } from 'react-router-dom';
import { UserContext } from '../context/UserContext';
import { Navigate } from 'react-router-dom/dist';
import { useSelector } from 'react-redux';


const PrivateRoute = ({ children }) => {

    // const { user } = useContext(UserContext)
    const user = useSelector(state => state.user)
    // console.log('user from useSelector at PrivateROute: ', user);

    return user && user.isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default PrivateRoute;