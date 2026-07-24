import React from 'react'
import { Route, Routes } from 'react-router-dom'
import RFIDReader from '../components/RFIDReader'
import Scan from '../components/Scan'
import Login from '../components/Login/Login'
import PrivateRoute from './PrivateRoute'
import ViewHistory from '../pages/EmployeeViewHistory/ViewHistoryVehicle'
import SmartGateSystem from '../components/auto/SmartGateSystem'
import SmartGateSystem2 from '../components/auto/SmartGateSystem2'
import SmartGateSystem3 from '../components/auto/SmartGateSystem3'
import SmartGateSystem4 from '../components/auto/SmartGateSystem4'
import SmartGateSystem2_New from '../components/auto/SmartGateSystem2_New'
import SmartGateSystem3_New from '../components/auto/SmartGateSystem3_New'

const AppRoute = () => {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            {/* <Route index element={<PrivateRoute><Scan /></PrivateRoute>} /> */}
            <Route index element={<PrivateRoute>
                <div className="card">
                    {/* <SmartGateSystem serverUrl="http://localhost:8000" /> */}
                    <SmartGateSystem3 serverUrl="http://localhost:8000" />
                </div>
            </PrivateRoute>} />
            <Route path='/history' element={<PrivateRoute><ViewHistory /></PrivateRoute>} />
        </Routes>
    )
}

export default AppRoute
