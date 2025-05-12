import React from 'react';

const NavAdmin = (props)=>{
    return (
        <>
        <section className="option w-100 d-flex d-none d-lg-block">
            <div className="option w-100">
                <ul className="nav d-flex justify-content-evenly" style={{paddingTop: '2%', paddingBottom: '2%'}}>
                    <li className="nav-item" id="navigator">
                        <a href="/" className="nav-link activated" id="lined" data-bs-placement="bottom"
                           data-bs-toggle="tooltip" title="Trang chủ.">Trang chủ</a>
                    </li>
                    <li className="nav-item" id="navigator">
                        <div className="dropdown">
                            <button type="button" className="btn btn-light hoverable dropdown-toggle"
                                    data-bs-toggle="dropdown" title="Tùy chọn">Quản lý người dùng
                            </button>
                            <ul className="dropdown-menu">
                                <li><a className="dropdown-item" href="/admin/listUser">Xem danh sách người dùng</a></li>
                            </ul>
                        </div>
                    </li>
                    <li className="nav-item" id="navigator">
                        <div className="dropdown">
                            <button type="button" className="btn btn-light hoverable dropdown-toggle"
                                    data-bs-toggle="dropdown" title="Tùy chọn">Quản lý nhân viên
                            </button>
                            <ul className="dropdown-menu">
                                <li><a className="dropdown-item" href="/admin/listEmployee">Xem danh sách nhân viên</a></li>
                            </ul>
                        </div>
                    </li>
                    <li className="nav-item" id="navigator">
                        <div className="dropdown">
                            <button type="button" className="btn btn-light hoverable dropdown-toggle"
                                    data-bs-toggle="dropdown" title="Tùy chọn">Quản lý giao dịch
                            </button>
                            <ul className="dropdown-menu">
                                <li><a className="dropdown-item" href="#">Xem lịch sử giao dịch</a></li>
                                <li><a className="dropdown-item" href="#">Thống kê</a></li>
                            </ul>
                        </div>
                    </li>
                </ul>
            </div>
        </section>   
        </>
    );
}

export default NavAdmin;