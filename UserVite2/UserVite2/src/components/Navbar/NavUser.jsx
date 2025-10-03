import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

const NavUser = (props) => {
    const user = useSelector(state => state.user);

    let [isUserOrEmp, setIsUserOrEmp] = useState('');

    isUserOrEmp = props.whoIsLogging ? props.whoIsLogging : user?.userData?.groupWithRoles?.name;

    if (isUserOrEmp)
        return (
            <>
                {/* {console.log('check isUser: ', isUserOrEmp)} */}
                {isUserOrEmp === "Client" ?
                    <section className="option w-100 d-flex d-none d-lg-block">
                        <div className="option w-100">
                            <ul className="nav d-flex justify-content-evenly" style={{ paddingTop: '2%', paddingBottom: '2%' }}>
                                <li className="nav-item" id="navigator">
                                    <Link to="/" className="nav-link activated fw-semibold fs-5" id="lined" data-bs-placement="bottom" data-bs-toggle="tooltip" title="Trang chủ.">
                                        <i className="bi bi-house me-2"></i>
                                        Trang chủ
                                    </Link>
                                </li>
                                <li className="nav-item" id="navigator">
                                    <div className="dropdown">
                                        <button type="button" className="btn btn-light hoverable dropdown-toggle fw-semibold fs-5" data-bs-toggle="dropdown" title="Tùy chọn">
                                            <i className="bi bi-car-front me-2"></i>
                                            Bãi giữ xe
                                        </button>
                                        <ul className="dropdown-menu">
                                            <li>
                                                <Link className="dropdown-item fw-medium" to="#">
                                                    <i className="bi bi-search me-2 text-success"></i>
                                                    Xem chỗ còn trống
                                                </Link>
                                            </li>
                                            <li>
                                                <Link className="dropdown-item fw-medium" to="#">
                                                    <i className="bi bi-geo-alt me-2 text-warning"></i>
                                                    Xem vị trí phương tiện
                                                </Link>
                                            </li>
                                            <li>
                                                <Link className="dropdown-item fw-medium" to="/user/historyInOut">
                                                    <i className="bi bi-clock-history me-2 text-info"></i>
                                                    Xem lịch sử ra vào
                                                </Link>
                                            </li>
                                        </ul>
                                    </div>
                                </li>
                                <li className="nav-item" id="navigator">
                                    <div className="dropdown">
                                        <button type="button" className="btn btn-light hoverable dropdown-toggle fw-semibold fs-5" data-bs-toggle="dropdown" title="Tùy chọn">
                                            <i className="bi bi-wallet2 me-2"></i>
                                            Ví điện tử
                                        </button>
                                        <ul className="dropdown-menu">
                                            <li>
                                                <Link className="dropdown-item fw-medium" to="/user/ewalletInfo">
                                                    <i className="bi bi-info-circle me-2 text-primary"></i>
                                                    Thông tin ví điện tử
                                                </Link>
                                            </li>
                                        </ul>
                                    </div>
                                </li>
                                <li className="nav-item" id="navigator">
                                    <div className="dropdown">
                                        <button type="button" className="btn btn-light hoverable dropdown-toggle fw-semibold fs-5" data-bs-toggle="dropdown" title="Tùy chọn">
                                            <i className="bi bi-wallet2 me-2"></i>
                                            Phương tiện đăng ký
                                        </button>
                                        <ul className="dropdown-menu">
                                            <li>
                                                <Link className="dropdown-item fw-medium" to="/user/vehicles">
                                                    <i className="bi bi-info-circle me-2 text-primary"></i>
                                                    Phương tiện của tôi
                                                </Link>
                                            </li>
                                        </ul>
                                    </div>
                                </li>
                            </ul>
                        </div>
                    </section>
                    :
                    <section className="option w-100 d-flex d-none d-lg-block">
                        <div className="option w-100">
                            <ul className="nav d-flex justify-content-evenly" style={{ paddingTop: '2%', paddingBottom: '2%' }}>
                                <li className="nav-item" id="navigator">
                                    <Link to="/" className="nav-link activated fw-semibold fs-5" id="lined" data-bs-placement="bottom" data-bs-toggle="tooltip" title="Trang chủ.">
                                        <i className="bi bi-house me-2"></i>
                                        Trang chủ
                                    </Link>
                                </li>
                                <li className="nav-item" id="navigator">
                                    <div className="dropdown">
                                        <button type="button" className="btn btn-light hoverable dropdown-toggle fw-semibold fs-5" data-bs-toggle="dropdown" title="Tùy chọn">
                                            <i className="bi bi-gear me-2"></i>
                                            Quản lý bãi xe
                                        </button>
                                        <ul className="dropdown-menu">
                                            <li>
                                                <Link className="dropdown-item fw-medium" to="/employee/manage-vehicle/">
                                                    <i className="bi bi-car-front me-2 text-danger"></i>
                                                    Quản lý xe ra vào
                                                </Link>
                                            </li>
                                            <li>
                                                <Link className="dropdown-item fw-medium" to="/employee/view-history-vehicle">
                                                    <i className="bi bi-clock-history me-2 text-warning"></i>
                                                    Xem lịch sử xe ra vào
                                                </Link>
                                            </li>
                                            <li>
                                                <Link className="dropdown-item fw-medium" to="#">
                                                    <i className="bi bi-pencil-square me-2 text-success"></i>
                                                    Cập nhật khu giữ xe
                                                </Link>
                                            </li>
                                        </ul>
                                    </div>
                                </li>
                            </ul>
                        </div>
                    </section>
                }
            </>
        );
    else
        return <></>;
};

export default NavUser;
