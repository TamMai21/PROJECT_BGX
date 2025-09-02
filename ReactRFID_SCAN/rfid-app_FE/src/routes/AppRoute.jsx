import React from 'react'
import { Route, Routes } from 'react-router-dom'
import RFIDReader from '../components/RFIDReader'
import Scan from '../components/Scan'
import Login from '../components/Login/Login'
import PrivateRoute from './PrivateRoute'
import ViewHistory from '../pages/EmployeeViewHistory/ViewHistoryVehicle'

const AppRoute = () => {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route index element={<PrivateRoute><Scan /></PrivateRoute>} />
            <Route path='/history' element={<PrivateRoute><ViewHistory /></PrivateRoute>} />
            {/* <Route path='/scan' element={<RFIDReader />} /> */}
        </Routes>
    )
}

export default AppRoute
