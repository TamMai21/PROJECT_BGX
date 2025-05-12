import React, { useEffect, useState } from 'react';
import CustomLineChart from '../LineChart/CustomLineChart';
import { Button } from 'react-bootstrap';
import { FaArrowCircleUp, FaEdit, FaExchangeAlt, FaEye, FaEyeSlash, FaMoneyBillWave, FaPlus } from 'react-icons/fa';
import { FaArrowUpRightFromSquare, FaSquareArrowUpRight } from 'react-icons/fa6';
import { useNavigate } from 'react-router-dom/dist';
import { useSelector } from 'react-redux';
import { formatDate, formatNumberBalance } from '../../utils/format';


const HelloWorld = (props) => {

    const [showCCV, setShowCCV] = useState(false)
    const navigate = useNavigate()
    const user = useSelector(state => state.user)
    // console.log('userX1: ', user);

    const handleShowCCV = () => {
        setShowCCV(!showCCV)
    }

    const handleDepositPage = () => {

    }

    const data = [
        {
            name: 'Page A',
            uv: 4000,
            pv: 2400,
            amt: 2400,
        },
        {
            name: 'Page B',
            uv: 3000,
            pv: 1398,
            amt: 2210,
        },
        {
            name: 'Page C',
            uv: 2000,
            pv: 9800,
            amt: 2290,
        },
        {
            name: 'Page D',
            uv: 2780,
            pv: 3908,
            amt: 2000,
        },
        {
            name: 'Page E',
            uv: 1890,
            pv: 4800,
            amt: 2181,
        },
        {
            name: 'Page F',
            uv: 2390,
            pv: 3800,
            amt: 2500,
        },
        {
            name: 'Page G',
            uv: 3490,
            pv: 4300,
            amt: 2100,
        },
    ];

    useEffect(() => {
        // console.log('user: ', user);

    }, [])

    return (
        <>
            <main>
                <div className="container my-3">
                    {/*//Màn hình quản lý cho phép xe ra vào*/}
                    <div className="container chucNangQL p-3">
                        <div className="row">
                            <div className="col-md-6">

                                {/*    Thông tin ví điện tử*/}
                                <div className="row">
                                    <div className="col-md-12">
                                        <div className="card" style={{ border: "none" }}>
                                            <div className='card-body'>
                                                <div className='row'>
                                                    <div className='col-md-12'>
                                                        <h4>Thông tin ví điện tử</h4>
                                                        <div className="row mt-3">
                                                            <div className="col-md-6">
                                                                <div className="flip-card">
                                                                    <div className="flip-card-inner">
                                                                        <div className="flip-card-front">
                                                                            <div className='pt-2' style={{ padding: '2.5%' }}>
                                                                                <p className='h6'>Trạng thái: <span style={{ fontStyle: "normal", fontWeight: "normal" }}>{user?.userData?.userData?.status === "active" ? "Đang hoạt động" : "Đã vô hiệu"}</span> </p>
                                                                            </div>
                                                                            <div className='pt-2' style={{ padding: '2.5%' }}>
                                                                                <p className='h6'>Ngày kích hoạt: <span style={{ fontStyle: "normal", fontWeight: "normal" }}>{formatDate(user?.userData?.userData?.createdAt)}</span></p>
                                                                            </div>
                                                                            <div className='pt-2 d-flex justify-content-between' style={{ padding: '2.5%' }}>
                                                                                <p className='h6 pt-3 w-40'>Mã CCV: </p>
                                                                                <div className='form-group d-flex w-50'>
                                                                                    <input className='form-control w-50' disabled type={showCCV === true ? 'text' : 'password'} value={user?.userData?.userData?.securityCode}></input>
                                                                                    <Button
                                                                                        className="password-toggle-btn w-20"
                                                                                        onClick={() => handleShowCCV()}
                                                                                        style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)', borderStyle: "solid" }}
                                                                                    >
                                                                                        {showCCV ? <FaEyeSlash /> : <FaEye />}
                                                                                    </Button>
                                                                                </div>
                                                                            </div>
                                                                            {/* <div className='pt-2' style={{ padding: '2.5%' }}>
                                                                                <p className='h6 pt-3'>Ngân hàng đã liên kết: </p>
                                                                                <img src="/vcb.jpg" style={{ width: 'auto', maxHeight: '25px' }}></img>
                                                                                <img src="/tcb.jpg" style={{ width: 'auto', maxHeight: '25px' }}></img>
                                                                            </div> */}
                                                                            <div>

                                                                            </div>
                                                                        </div>
                                                                        {/* <div className="flip-card-back">
                                                                            <div className="strip"></div>
                                                                            <div className="mstrip"></div>
                                                                            <div className="sstrip">
                                                                                <p className="code">***</p>
                                                                            </div>
                                                                        </div> */}
                                                                    </div>
                                                                </div>
                                                                {/*    Thông tin chung về số dư*/}
                                                            </div>
                                                            <div className="col-md-6">
                                                                <div className="card" style={{ border: "none" }}>
                                                                    <div className="card-body">
                                                                        <h5 className="card-title"
                                                                            style={{ color: '#d2d2dc' }}>Số dư</h5>
                                                                        <p className="card-text"
                                                                            style={{ fontWeight: '500' }}>{formatNumberBalance(user?.userData?.userData?.balance)} VNĐ</p>
                                                                        {/*Tổ hợp nút nạp, rút, chuyển, quản lý*/}
                                                                        <div style={{ display: 'flex' }}>
                                                                            <Button
                                                                                className='btn btn-dark'
                                                                                title='Nạp tiền'
                                                                                width={"20px"}
                                                                                height={"20px"}
                                                                                style={{ marginRight: '2%' }}
                                                                                onClick={() => { navigate("/user/withdraw") }}
                                                                            >
                                                                                <FaPlus />
                                                                            </Button>
                                                                            <Button
                                                                                className='btn btn-dark'
                                                                                title='Chuyển tiền'
                                                                                width={"20px"}
                                                                                height={"20px"}
                                                                                style={{ marginRight: '2%' }}
                                                                            >
                                                                                <FaExchangeAlt />
                                                                            </Button>
                                                                            <Button
                                                                                className='btn btn-dark'
                                                                                title='Chỉnh sửa thông tin'
                                                                                width={"20px"}
                                                                                height={"20px"}
                                                                                style={{ marginRight: '2%' }}
                                                                            >
                                                                                <FaEdit />
                                                                            </Button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                            </div>
                                        </div>
                                    </div>
                                </div>


                                {/*    Giao dịch gần đây*/}
                                <div className='row mt-2'>
                                    {/*    Danh sách giao dịch gần đây*/}
                                    <div className="col-md-12">
                                        <div className="card" style={{ border: "none" }}>
                                            <div className='card-body'>
                                                <div className="row">
                                                    <div className="col-md-12">
                                                        <h4>Danh sách giao dịch gần đây</h4>
                                                        {/*    Nút xem tất cả*/}
                                                        <a href="#" style={{
                                                            alignItems: 'end',
                                                            textDecoration: 'none',
                                                            fontWeight: '500'
                                                        }}>
                                                            Xem tất cả
                                                            <svg xmlns="http://www.w3.org/2000/svg" width="16"
                                                                height="16"
                                                                fill="currentColor" className="bi bi-chevron-right"
                                                                viewBox="0 0 16 16">
                                                                <path fill-rule="evenodd"
                                                                    d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708" />
                                                            </svg>
                                                        </a>
                                                    </div>
                                                </div>
                                                <table className="table table-hover">
                                                    <thead>
                                                        <tr>
                                                            <th scope="col">STT</th>
                                                            <th scope="col">Loại giao dịch</th>
                                                            <th scope="col">Số tiền</th>
                                                            <th scope="col">Thời gian</th>
                                                            <th scope="col">Mô tả</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        <tr>
                                                            <th scope="row">1</th>
                                                            <td>Nạp tiền</td>
                                                            <td>100.000 VNĐ</td>
                                                            <td>12:00 12/12/2021</td>
                                                            <td>Mô tả 1</td>
                                                        </tr>
                                                        <tr>
                                                            <th scope="row">2</th>
                                                            <td>Chuyển tiền</td>
                                                            <td>50.000 VNĐ</td>
                                                            <td>12:00 12/12/2021</td>
                                                            <td>Mô tả 2</td>
                                                        </tr>
                                                        <tr>
                                                            <th scope="row">3</th>
                                                            <td>Rút tiền</td>
                                                            <td>100.000 VNĐ</td>
                                                            <td>12:00 12/12/2021</td>
                                                            <td>Mô tả 3</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/*    Thống kê tiền ra tiền vô*/}
                            <div className="col-md-6">
                                <div className='row'>
                                    {/*    Card tiền ra*/}
                                    <div className="col-md-6">
                                        <div className="card" style={{ border: "none" }}>
                                            <div className='card-body'>
                                                <h5 className="card-title" style={{ color: '#d2d2dc' }}>Tổng thanh
                                                    toán</h5>
                                                <p className="card-text" style={{ fontWeight: '500' }}>100.000 VNĐ</p>
                                            </div>
                                        </div>
                                    </div>
                                    {/*    Card tiền vô*/}
                                    <div className="col-md-6">
                                        <div className="card" style={{ border: "none" }}>
                                            <div className='card-body'>
                                                <h5 className="card-title" style={{ color: '#d2d2dc' }}>Tổng nạp</h5>
                                                <p className="card-text" style={{ fontWeight: '500' }}>600.000 VNĐ</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/*Sơ đồ thống kê tiền đã nạp vào ví*/}
                                <div className="row mt-2">
                                    <div className='col-md-12'>
                                        <div className="card" style={{ border: "none" }}>
                                            <div className='card-body'>
                                                {/*Lọc theo ngày, tháng, năm*/}
                                                <div className="row">
                                                    <div className="col-md-6">
                                                        <h5 className="card-title" >Tiền đã
                                                            nạp</h5>
                                                    </div>
                                                    <div className="col-md-6">
                                                        {/*    Combox ngày, tháng, năm*/}
                                                        <div className="row">
                                                            <div className="col-md-7">

                                                            </div>
                                                            <div className="col-md-5">
                                                                <select className="form-select"
                                                                    aria-label="Default select example">
                                                                    <option>Ngày</option>
                                                                    <option selected>Tháng</option>
                                                                    <option>Năm</option>
                                                                </select>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="chart-container w-100" style={{ height: '300px' }}>
                                                    <CustomLineChart
                                                        data={data}
                                                        value1={"uv"}
                                                        value2={"pv"}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                {/*    Sơ đồ cột tổng tiền đã chi*/}
                                <div className="row mt-2">
                                    <div className='col-md-12'>
                                        <div className="card" style={{ border: "none" }}>
                                            <div className='card-body'>

                                                {/*Lọc theo ngày, tháng, năm*/}
                                                <div className="row">
                                                    <div className="col-md-6">
                                                        <h5 className="card-title" >Tiền đã thanh
                                                            toán</h5>
                                                    </div>
                                                    <div className="col-md-6">
                                                        {/*    Combox ngày, tháng, năm*/}
                                                        <div className="row">
                                                            <div className="col-md-7">

                                                            </div>
                                                            <div className="col-md-5">
                                                                <select className="form-select"
                                                                    aria-label="Default select example">
                                                                    <option>Ngày</option>
                                                                    <option selected>Tháng</option>
                                                                    <option>Năm</option>
                                                                </select>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="chart-container w-100" style={{ height: '300px' }}>
                                                    <CustomLineChart
                                                        data={data}
                                                        value1={"uv"}
                                                        value2={"pv"}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>


                </div>
            </main>
        </>
    );
}

export default HelloWorld;