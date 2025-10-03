import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Dropdown, Nav, Navbar } from 'react-bootstrap';
import { FaHome, FaUsers, FaUserTie, FaChartLine } from 'react-icons/fa';

const NavAdmin = (props) => {
    const navigate = useNavigate();

    const handleNavigation = (path) => {
        navigate(path);
    };

    return (
        <>
            <section className="option w-100 d-flex d-none d-lg-block">
                <div className="option w-100">
                    <Nav className="nav d-flex justify-content-evenly" style={{paddingTop: '2%', paddingBottom: '2%'}}>
                        <Nav.Item className="nav-item">
                            <Nav.Link 
                                onClick={() => handleNavigation('/')}
                                className="nav-link activated" 
                                style={{cursor: 'pointer'}}
                                title="Trang chủ"
                            >
                                <FaHome className="me-2" />
                                Trang chủ
                            </Nav.Link>
                        </Nav.Item>
                        
                        <Nav.Item className="nav-item">
                            <Dropdown>
                                <Dropdown.Toggle 
                                    variant="light" 
                                    className="hoverable"
                                    title="Quản lý người dùng"
                                >
                                    <FaUsers className="me-2" />
                                    Quản lý người dùng
                                </Dropdown.Toggle>
                                <Dropdown.Menu>
                                    <Dropdown.Item onClick={() => handleNavigation('/admin/listUser')}>
                                        Xem danh sách người dùng
                                    </Dropdown.Item>
                                </Dropdown.Menu>
                            </Dropdown>
                        </Nav.Item>
                        
                        <Nav.Item className="nav-item">
                            <Dropdown>
                                <Dropdown.Toggle 
                                    variant="light" 
                                    className="hoverable"
                                    title="Quản lý nhân viên"
                                >
                                    <FaUserTie className="me-2" />
                                    Quản lý nhân viên
                                </Dropdown.Toggle>
                                <Dropdown.Menu>
                                    <Dropdown.Item onClick={() => handleNavigation('/admin/listEmployee')}>
                                        Xem danh sách nhân viên
                                    </Dropdown.Item>
                                </Dropdown.Menu>
                            </Dropdown>
                        </Nav.Item>
                        
                        <Nav.Item className="nav-item">
                            <Dropdown>
                                <Dropdown.Toggle 
                                    variant="light" 
                                    className="hoverable"
                                    title="Quản lý giao dịch"
                                >
                                    <FaChartLine className="me-2" />
                                    Quản lý giao dịch
                                </Dropdown.Toggle>
                                <Dropdown.Menu>
                                    <Dropdown.Item onClick={() => handleNavigation('/admin/transactions')}>
                                        Xem lịch sử giao dịch
                                    </Dropdown.Item>
                                    <Dropdown.Item onClick={() => handleNavigation('/admin/statistics')}>
                                        Thống kê
                                    </Dropdown.Item>
                                </Dropdown.Menu>
                            </Dropdown>
                        </Nav.Item>
                    </Nav>
                </div>
            </section>   
        </>
    );
}

export default NavAdmin;