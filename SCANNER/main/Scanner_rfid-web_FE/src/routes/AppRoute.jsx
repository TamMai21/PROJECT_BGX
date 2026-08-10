import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Login from '../components/Login/Login'
import PrivateRoute from './PrivateRoute'
import ViewHistory from '../pages/EmployeeViewHistory/ViewHistoryVehicle'
import OperationsHub from '../components/OperationsHub'
import Scan from '../components/Scan'
import SmartGateSystem3 from '../components/auto/SmartGateSystem3'
import SmartGateSystem2 from '../components/auto/SmartGateSystem2'
import SmartGateSystem from '../components/auto/SmartGateSystem'
const AppRoute = () => {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route index element={<PrivateRoute><OperationsHub /></PrivateRoute>} />
            <Route path="/scan" element={<PrivateRoute><Scan /></PrivateRoute>} />
            <Route path="/detect" element={<PrivateRoute><SmartGateSystem serverUrl="http://localhost:8000" /></PrivateRoute>} />
            <Route path='/history' element={<PrivateRoute><ViewHistory /></PrivateRoute>} />
        </Routes>
    )
}

export default AppRoute
