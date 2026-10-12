import React from 'react';
import { useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { NavDropdown } from 'react-bootstrap';

const NavUser = (props) => {
    const user = useSelector(state => state.user);
    const currentPath = useLocation().pathname;
    const userCode = props.userCode || user?.userData?.userCode || user?.userData?.userData?.userCode || user?.account?.userCode || '';
    const groupName = props.whoIsLogging || user?.account?.groupWithRoles?.name || user?.userData?.groupWithRoles?.name || user?.userData?.Group?.name || user?.userData?.userData?.Group?.name || '';
    const isEmployee = ['Employee', 'Admin', 'NhanVien'].includes(groupName) || userCode.toUpperCase().startsWith('NV');

    if (!user?.isAuthenticated && !groupName && !userCode) return null;

    const isHomeActive = currentPath === '/';
    const isParkingActive = currentPath.includes('/historyInOut') || currentPath.includes('/parking');
    const isWalletActive = currentPath.includes('/ewallet');
    const isVehiclesActive = currentPath.includes('/vehicles');
    const isPackagesActive = currentPath.includes('/parking-packages');
    const isEmployeeLotsActive = currentPath.includes('/employee/parking-lots');

    return <div className="sub-navbar-bar py-2">
        <div className="container d-flex align-items-center justify-content-center gap-4 gap-md-5 flex-wrap">
            <Link to="/" className={`nav-sub-item ${isHomeActive ? 'active' : ''}`}><i className="bi bi-house me-1"></i><span>Trang chủ</span></Link>
            {!isEmployee ? <>
                <NavDropdown title={<span className={`nav-sub-item-dropdown ${isParkingActive ? 'active' : ''}`}><i className="bi bi-car-front me-1"></i><span>Bãi giữ xe</span></span>} id="user-parking-dropdown">
                    <NavDropdown.Item as={Link} to="/user/historyInOut" className={currentPath.includes('/historyInOut') ? 'active' : ''}><i className="bi bi-clock-history me-2 text-info"></i>Xem lịch sử xe ra vào</NavDropdown.Item>
                </NavDropdown>
                <NavDropdown title={<span className={`nav-sub-item-dropdown ${isWalletActive ? 'active' : ''}`}><i className="bi bi-wallet2 me-1"></i><span>Ví điện tử</span></span>} id="user-ewallet-dropdown">
                    <NavDropdown.Item as={Link} to="/user/ewalletInfo" className={currentPath.includes('/ewalletInfo') ? 'active' : ''}><i className="bi bi-info-circle me-2 text-primary"></i>Thông tin & Nạp ví</NavDropdown.Item>
                </NavDropdown>
                <NavDropdown title={<span className={`nav-sub-item-dropdown ${isVehiclesActive ? 'active' : ''}`}><i className="bi bi-person-vcard me-1"></i><span>Phương tiện đăng ký</span></span>} id="user-vehicles-dropdown">
                    <NavDropdown.Item as={Link} to="/user/vehicles" className={currentPath.includes('/vehicles') ? 'active' : ''}><i className="bi bi-card-checklist me-2 text-primary"></i>Phương tiện của tôi</NavDropdown.Item>
                </NavDropdown>
                <Link to="/user/parking-packages" className={`nav-sub-item ${isPackagesActive ? 'active' : ''}`}><i className="bi bi-ticket-perforated me-1"></i><span>Gói giữ xe</span></Link>
                <Link to="/user/support-tickets" className={`nav-sub-item ${currentPath.includes('/support-tickets') ? 'active' : ''}`}><i className="bi bi-headset me-1"></i><span>Phiếu hỗ trợ</span></Link>
            </> :
                <Link to="/employee/parking-lots" className={`nav-sub-item ${isEmployeeLotsActive ? 'active' : ''}`}><i className="bi bi-p-square me-1"></i><span>Các bãi phụ trách</span></Link>
            }
        </div>
    </div>;
};

export default NavUser;
