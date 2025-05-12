import React from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import 'font-awesome/css/font-awesome.min.css';

const Footer = (props)=>{
    return (
        <>
        <footer className="footer bg-light" style={{ boxShadow: '5px -10px 8px lightgray', marginBottom: '8px' }}>
            <div className="container-fluid">
                <div className="row flex-wrap-wrap justify-content-evenly">
                    <div className="col-xxl-6 col-xl-6 col-md-6 col-sm-12" style={{ paddingLeft: '10%', paddingTop: '2.5%' }}>
                        <div className="footer-info lienhe">
                            <p className="h4 display-5" style={{textAlign:'start'}}>Liên kết</p>
                            <div className="text" >
                                <p style={{ marginTop: '16px', marginBottom: '0' ,textAlign:'start'}}>
                                    <a
                                        className="non-activated"
                                        style={{ textDecoration: 'none' }}
                                        href="https://iuh.edu.vn/"
                                        data-bs-placement="bottom"

                                        title="Website Nhà Trường"
                                    >
                                        Website Nhà Trường
                                    </a>
                                </p>
                                <br />
                                <p style={{ marginBottom: '0' ,textAlign:'start'}}>
                                    <a
                                        className="non-activated"
                                        style={{ textDecoration: 'none' }}
                                        href="https://csm.iuh.edu.vn/"
                                        data-bs-placement="bottom"

                                        title="Website Trung Tâm QTHT"
                                    >
                                        Website Trung Tâm QTHT
                                    </a>
                                </p>
                                <br />
                                <p style={{ marginBottom: '0' ,textAlign:'start'}}>
                                    <a
                                        className="non-activated"
                                        style={{ textDecoration: 'none' }}
                                        href="https://sv.iuh.edu.vn/dashboard.html"
                                        data-bs-placement="bottom"

                                        title="Cổng thông tin sinh viên"
                                    >
                                        Cổng thông tin sinh viên
                                    </a>
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="col-xxl-6 col-xl-6 col-md-6 col-sm-12" style={{ paddingLeft: '10%', paddingTop: '2.5%' }}>
                        <p className="h4 display-5" style={{textAlign:'start'}}>Liên hệ</p>
                        <div className="text">
                            <p style={{ margin: '0', marginTop: '16px' ,textAlign:'start'}}>
                                Trung tâm Quản trị Hệ thống - Trường Đại học Công nghiệp TP.HCM
                            </p>
                            <br />
                            <p style={{ margin: '0' ,textAlign:'start'}}>
                                <i className="fa fa-phone" />
                                Phone: 0283.8940 390 - ext 838
                            </p>
                            <br />
                            <p style={{ margin: '0' ,textAlign:'start'}}>
                                <i className="fa fa-envelope" />
                                E-mail:{' '}
                                <a
                                    href="mailto:csm@iuh.edu.vn"
                                    className="non-activated"
                                    style={{ textDecoration: 'none' }}
                                    data-bs-placement="bottom"
                                    title="Gửi phản hồi cho chúng tôi."
                                >
                                    csm@iuh.edu.vn
                                </a>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
            <div className="container-fluid" style={{ marginTop: '5%' }}>
                <div className="d-flex bank"></div>
                <p className="text-center" style={{ margin: '0', paddingBottom: '2.5%' }}>
                    Copyright © 2024 - Phát triển bởi Trung tâm Quản trị Hệ thống - ĐHCN TP.HCM
                </p>
            </div>
        </footer>   
        </>
    );
}

export default Footer;