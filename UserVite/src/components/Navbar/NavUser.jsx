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
                                    <Link to="/" className="nav-link activated" id="lined" data-bs-placement="bottom" data-bs-toggle="tooltip" title="Trang chủ.">Trang chủ</Link>
                                </li>
                                <li className="nav-item" id="navigator">
                                    <div className="dropdown">
                                        <button type="button" className="btn btn-light hoverable dropdown-toggle" data-bs-toggle="dropdown" title="Tùy chọn">Bãi giữ xe</button>
                                        <ul className="dropdown-menu">
                                            <li><Link className="dropdown-item" to="#">Xem chỗ còn trống</Link></li>
                                            <li><Link className="dropdown-item" to="#">Xem vị trí phương tiện</Link></li>
                                            <li><Link className="dropdown-item" to="/user/historyInOut">Xem lịch sử ra vào</Link></li>
                                        </ul>
                                    </div>
                                </li>
                                <li className="nav-item" id="navigator">
                                    <div className="dropdown">
                                        <button type="button" className="btn btn-light hoverable dropdown-toggle" data-bs-toggle="dropdown" title="Tùy chọn">Ví điện tử</button>
                                        <ul className="dropdown-menu">
                                            <li><Link className="dropdown-item" to="/user/ewalletInfo">Thông tin ví điện tử</Link></li>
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
                                    <Link to="/" className="nav-link activated" id="lined" data-bs-placement="bottom" data-bs-toggle="tooltip" title="Trang chủ.">Trang chủ</Link>
                                </li>
                                <li className="nav-item" id="navigator">
                                    <div className="dropdown">
                                        <button type="button" className="btn btn-light hoverable dropdown-toggle" data-bs-toggle="dropdown" title="Tùy chọn">Bãi giữ xe</button>
                                        <ul className="dropdown-menu">
                                            <li><Link className="dropdown-item" to="/employee/manage-vehicle/">Quản lý xe ra vào</Link></li>
                                            <li><Link className="dropdown-item" to="/employee/view-history-vehicle">Xem lịch sử xe ra vào</Link></li>
                                            <li><Link className="dropdown-item" to="#">Cập nhật khu giữ xe</Link></li>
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
