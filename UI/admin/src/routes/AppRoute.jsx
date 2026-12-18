import React from "react";
import { Routes, Route } from "react-router-dom";
import Login from "../components/Login/Login";
import AdminHomepage from "../pages/AdminHomepage/AdminHomepage";
import AdminInfo from "../pages/AdminInfomation/AdminInfo";
import ListClients from "../components/ListUsers/ListClients";
import ListEmployees from "../components/ListUsers/ListEmployees";
import AdminParkingLot from "../pages/AdminParkingLot/AdminParkingLot";
import AdminRevenue from "../pages/AdminRevenue/AdminRevenue";
import AdminEWallet from "../pages/AdminEWallet/AdminEWallet";
import AdminVehicles from "../pages/AdminVehicles/AdminVehicles";
import AdminInOutHistory from "../pages/AdminInOutHistory/AdminInOutHistory";
import AdminMembershipManage from "../pages/AdminMembershipManage/AdminMembershipManage";
import AdminAccessPolicies from "../pages/AdminAccessPolicies/AdminAccessPolicies";
import AdminSupportTickets from "../pages/AdminSupportTickets/AdminSupportTickets";
import NotFound from "../pages/NotFound/NotFound";
import PrivateRoute from "./PrivateRoute";

const AppRoute = () => {
    return (
        <Routes>
            <Route path="/" element={<AdminHomepage />} />
            <Route path="/admin/login" element={<Login />} />
            <Route path="/login" element={<Login />} />

            {/* Protected Admin Routes */}
            <Route path="/admin/parkinglot" element={<PrivateRoute><AdminParkingLot /></PrivateRoute>} />
            <Route path="/admin/parking-lot" element={<PrivateRoute><AdminParkingLot /></PrivateRoute>} />
            <Route path="/admin/revenue" element={<PrivateRoute><AdminRevenue /></PrivateRoute>} />
            <Route path="/admin/ewallet" element={<PrivateRoute><AdminEWallet /></PrivateRoute>} />
            <Route path="/admin/vehicles" element={<PrivateRoute><AdminVehicles /></PrivateRoute>} />
            <Route path="/admin/in-out-history" element={<PrivateRoute><AdminInOutHistory /></PrivateRoute>} />
            <Route path="/admin/membership-manage" element={<PrivateRoute><AdminMembershipManage /></PrivateRoute>} />
            <Route path="/admin/access-policies" element={<PrivateRoute><AdminAccessPolicies /></PrivateRoute>} />
            <Route path="/admin/support-tickets" element={<PrivateRoute><AdminSupportTickets /></PrivateRoute>} />
            <Route path="/admin/infomation" element={<PrivateRoute><AdminInfo /></PrivateRoute>} />
            <Route path="/admin/listUser" element={<PrivateRoute><ListClients /></PrivateRoute>} />
            <Route path="/admin/listEmployee" element={<PrivateRoute><ListEmployees /></PrivateRoute>} />
            <Route path="/admin/user-infomation" element={<PrivateRoute><AdminInfo /></PrivateRoute>} />
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
};

export default AppRoute;
