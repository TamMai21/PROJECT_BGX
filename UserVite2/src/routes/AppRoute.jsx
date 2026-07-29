import React from 'react';
import { Routes, Route, Router } from 'react-router-dom';
import Login from '../components/Login/Login';
import Users from '../components/ManageUsers/Users';
import PrivateRoute from './PrivateRoute';
import Project from '../components/ManageProjects/Project';
import HomePageNotLogged from '../pages/HomepageNotLogged/HomepageNotLogged';
import UserHomepage from '../pages/UserHomepage/UserHompage';
import UserInfo from '../pages/UserInfomation/UserInfo';
import ManageVehicle from '../pages/EmployeeManageVehicle/ManageVehicle';
import ViewHistoryVehicle from '../pages/EmployeeViewHistory/ViewHistoryVehicle';
import HelloWorld from '../components/HelloWorld/HelloWorld';
import UserEwalletDetail from '../components/UserEwalletDetail/UserEwalletDetail';
import UserEwalletFund from '../components/UserDepositEwallet/UserEwalletFund';
import UserEwalletDetail2 from '../components/UserEwalletDetail/UserEwalletDetail2';
import UserEwalletFund2 from '../components/UserDepositEwallet/UserEwalletFund2';
import UserInOutHistory from '../components/UserInOutHistory/UserInOutHistory';
import UserForgotPwd from '../components/UserForgotPassword/UserForgetPwd';
import TransferPage from '../pages/UserTransfer/TransferPage';
import Scan from '../components/RFID/Scan';
import UserRegisterFace from '../pages/UserRegisterFace/UserRegisterFace';
import FaceRecognitionApp from '../pages/UserRegisterFace/FaceRecognitionApp';
import UserRegisterVehicle from '../pages/RegisterVehicle/UserRegisterVehicle';
import UserVehicleInfo from '../pages/vehicleInfo/UserVehicleInfo';
import AboutPage from '../pages/About/AboutPage';
import NotFound from '../pages/NotFound/NotFound';
import ParkingPackagePage from '../pages/ParkingPackage/ParkingPackagePage';

const AppRoute = () => {
    return (
        <Routes>
            <Route path="/" element={<UserHomepage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/user/forgotPassword" element={<UserForgotPwd />} />

            {/* Các route yêu cầu đăng nhập */}
            <Route path="/user/ewalletInfo" element={<PrivateRoute><UserEwalletDetail /></PrivateRoute>} />
            <Route path="/user/withdraw" element={<PrivateRoute><UserEwalletFund2 /></PrivateRoute>} />
            <Route path="/user/ewalletFund" element={<PrivateRoute><UserEwalletFund2 /></PrivateRoute>} />
            <Route path="/user/transfer" element={<PrivateRoute><TransferPage /></PrivateRoute>} />
            <Route path="/user/historyInOut" element={<PrivateRoute><UserInOutHistory /></PrivateRoute>} />
            <Route path="/helloworld" element={<PrivateRoute><HelloWorld /></PrivateRoute>} />
            <Route path="/user/homepage" element={<PrivateRoute><UserHomepage /></PrivateRoute>} />
            <Route path="/user/info" element={<PrivateRoute><UserInfo /></PrivateRoute>} />
            <Route path="/projects" element={<PrivateRoute><Project /></PrivateRoute>} />
            <Route path="/employee/manage-vehicle" element={<PrivateRoute><Scan /></PrivateRoute>} />
            <Route path="/employee/view-history-vehicle" element={<PrivateRoute><ViewHistoryVehicle /></PrivateRoute>} />
            <Route path='/employee/scan' element={<PrivateRoute><Scan /></PrivateRoute>} />
            <Route path="/user/register-face" element={<PrivateRoute><UserRegisterFace /></PrivateRoute>} />
            <Route path="/user/register-face2" element={<PrivateRoute><FaceRecognitionApp /></PrivateRoute>} />
            <Route path="/user/register-vehicle" element={<PrivateRoute><UserRegisterVehicle /></PrivateRoute>} />
            <Route path="/user/vehicles" element={<PrivateRoute><UserVehicleInfo /></PrivateRoute>} />
            <Route path="/user/parking-packages" element={<PrivateRoute><ParkingPackagePage /></PrivateRoute>} />

            {/* Route 404 */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
};

export default AppRoute;
