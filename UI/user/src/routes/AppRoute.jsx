import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Login from '../components/Login/Login';
import PrivateRoute, { ClientRoute } from './PrivateRoute';
import UserHomepage from '../pages/UserHomepage/UserHompage';
import UserInfo from '../pages/UserInfomation/UserInfo';
import UserEwalletDetail from '../components/UserEwalletDetail/UserEwalletDetail';
import UserEwalletFund2 from '../components/UserDepositEwallet/UserEwalletFund2';
import UserInOutHistory from '../components/UserInOutHistory/UserInOutHistory';
import UserForgotPwd from '../components/UserForgotPassword/UserForgetPwd';
import TransferPage from '../pages/UserTransfer/TransferPage';
import UserRegisterFace from '../pages/UserRegisterFace/UserRegisterFace';
import FaceRecognitionApp from '../pages/UserRegisterFace/FaceRecognitionApp';
import UserRegisterVehicle from '../pages/RegisterVehicle/UserRegisterVehicle';
import UserVehicleInfo from '../pages/vehicleInfo/UserVehicleInfo';
import AboutPage from '../pages/About/AboutPage';
import NotFound from '../pages/NotFound/NotFound';
import ParkingPackagePage from '../pages/ParkingPackage/ParkingPackagePage';
import UserSupportTickets from '../components/UserSupportTickets/UserSupportTickets';

const AppRoute = () => (
  <Routes>
    <Route path="/" element={<UserHomepage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/login" element={<Login />} />
    <Route path="/user/forgotPassword" element={<UserForgotPwd />} />
    <Route path="/user/ewalletInfo" element={<PrivateRoute><UserEwalletDetail /></PrivateRoute>} />
    <Route path="/user/withdraw" element={<PrivateRoute><UserEwalletFund2 /></PrivateRoute>} />
    <Route path="/user/ewalletFund" element={<PrivateRoute><UserEwalletFund2 /></PrivateRoute>} />
    <Route path="/user/transfer" element={<PrivateRoute><TransferPage /></PrivateRoute>} />
    <Route path="/user/historyInOut" element={<ClientRoute><UserInOutHistory /></ClientRoute>} />
    <Route path="/user/homepage" element={<PrivateRoute><UserHomepage /></PrivateRoute>} />
    <Route path="/user/info" element={<PrivateRoute><UserInfo /></PrivateRoute>} />
    <Route path="/user/register-face" element={<PrivateRoute><UserRegisterFace /></PrivateRoute>} />
    <Route path="/user/register-face2" element={<PrivateRoute><FaceRecognitionApp /></PrivateRoute>} />
    <Route path="/user/register-vehicle" element={<PrivateRoute><UserRegisterVehicle /></PrivateRoute>} />
    <Route path="/user/vehicles" element={<PrivateRoute><UserVehicleInfo /></PrivateRoute>} />
    <Route path="/user/parking-packages" element={<PrivateRoute><ParkingPackagePage /></PrivateRoute>} />
    <Route path="/user/support-tickets" element={<PrivateRoute><UserSupportTickets /></PrivateRoute>} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default AppRoute;
