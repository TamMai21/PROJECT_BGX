import React from "react";
import { Router, Routes, Route } from "react-router-dom";
import Login from "../components/Login/Login";
import PrivateRoute from "./PrivateRoute";
import AdminHomepage from "../pages/AdminHomepage/AdminHomepage";
import AdminInfo from "../pages/AdminInfomation/AdminInfo";
import ListClients from "../components/ListUsers/ListClients";
import ListEmployees from "../components/ListUsers/ListEmployees";
import BaiTap from "../baitapthuchanh/BaiTap";

const AppRoute = () => {
    return (
        // <Router>
        <Routes>
            <Route path="/" element={<AdminHomepage />} />
            <Route path="/admin/login" element={<Login />} />
            <Route path="*" element={<h1>404 NOT FOUND</h1>} />
            {/* BAI TAP THUC HANH */}
            <Route path="/baitap" element={<BaiTap />} />

            {/* Các route yêu cầu xác thực */}

            <Route path="/admin/infomation" element={<AdminInfo />} />
            <Route path="/admin/listUser" element={<ListClients />} />
            <Route path="/admin/listEmployee" element={<ListEmployees />} />
            <Route path="/admin/user-infomation" element={<AdminInfo />} />


        </Routes>
        // </Router>
    );
};

export default AppRoute;
