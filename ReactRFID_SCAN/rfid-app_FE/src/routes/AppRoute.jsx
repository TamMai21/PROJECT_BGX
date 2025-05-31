import React from 'react'
import { Route, Routes } from 'react-router-dom'
import RFIDReader from '../components/RFIDReader'
import Scan from '../components/Scan'

const AppRoute = () => {
    return (
        <Routes>
            <Route index element={<Scan />} />
            {/* <Route path='/scan' element={<RFIDReader />} /> */}
        </Routes>
    )
}

export default AppRoute
