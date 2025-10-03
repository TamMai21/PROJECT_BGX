import React, { useContext, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '../../components/Header/NavHeader';
import Footer from '../../components/Footer/Footer'
import parkingBackgroundCartoon from '../../resource/img/parkingBackground.jpg'
import { Form, Button, Row, Col, Image } from 'react-bootstrap';
import { FaEye, FaEyeSlash } from "react-icons/fa";
import faceAvatar from '../../resource/img/faceAvatar.png'
import { UserContext } from '../../context/UserContext';
import ModalEditUser from '../../components/ModalEdit/ModalEditUser';
import ModalChangePassword from '../../components/ModalEdit/ModalChangePassword';
import { useSelector } from 'react-redux';


const UserInfo = (props) => {

    // const { user } = useContext(UserContext)
    const user = useSelector(state => state.user)

    const [data, setData] = useState({})
    const [isShowUpdateModalUser, setIsShowUpdateModalUser] = useState(false)
    const [isShowUpdatePasswordModal, setIsShowUpdatePasswordModal] = useState(false)
    const [showPassword, setShowPassword] = useState(false);
    const [userName, setUserName] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [gender, setGender] = useState('');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [address, setAddress] = useState('');
    const [role, setRole] = useState('');

    const handleToChangePasswordPage = () => {
        setIsShowUpdatePasswordModal(true)
    }

    const handleToEditPage = () => {
        setIsShowUpdateModalUser(true)
    }

    const closeEditModal = () => {
        setIsShowUpdateModalUser(false)
    }

    const closeEditPasswordModal = () => {
        setIsShowUpdatePasswordModal(false)
    }

    const convertToDateInputFormat = (dateString) => {
        // Chuyển đổi chuỗi ISO 8601 sang đối tượng Date
        const date = new Date(dateString);

        // Lấy các thành phần của ngày
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0'); // Tháng bắt đầu từ 0
        const day = String(date.getDate()).padStart(2, '0');

        // Kết hợp thành định dạng YYYY-MM-DD
        return `${year}-${month}-${day}`;
    }



    useEffect(() => {
        // console.log('check user in userInfo run effect: ', user);
        setData(user.userData.userData ? user.userData.userData : user.userData)
    }, [user])


    return (
        <>
            <div>
                <Helmet>
                    <title>Thông tin cá nhân</title>
                </Helmet>
                <main style={{ backgroundImage: `url(${parkingBackgroundCartoon})` }} >
                    <div className="container my-5" >
                        <Form style={{
                            borderStyle: "solid",
                            backgroundColor: 'rgba(255, 255, 255, 0.7)', // Set a semi-transparent white background
                            backdropFilter: 'blur(10px)', // Apply a blur effect
                            margin: 'auto',
                            padding: '2.5%',
                        }}>
                            <h3 className="mb-4">Thông tin cá nhân</h3>
                            <div className="row">
                                <div className="col-6">
                                    <Form.Group as={Row} className="mb-3">
                                        <Form.Label column sm={3}>Mã người dùng:</Form.Label>
                                        <Col sm={9}>
                                            <Form.Control
                                                style={{
                                                    border: '2px solid ', // Tăng độ đậm của viền
                                                    borderRadius: '0.375rem',
                                                    padding: '0.375rem 0.75rem',
                                                    fontSize: '1rem',
                                                    backgroundColor: '#f8f9fa',
                                                    color: "black",
                                                }}
                                                type="text"
                                                plaintext
                                                readOnly
                                                value={data.userCode}
                                                onChange={(e) => setUserName(e.target.value)}
                                            />
                                        </Col>
                                    </Form.Group>
                                    {/* <Form.Group as={Row} className="mb-3" controlId="formPassword">
                                        <Col sm={3}>
                                            <Form.Label>Mật khẩu:</Form.Label>
                                        </Col>
                                        <Col sm={9}>
                                            <div className="password-input-group" style={{ display: 'flex', alignItems: 'center' }}>
                                                <Form.Control
                                                    style={{
                                                        border: '2px solid ',
                                                        borderRadius: '0.375rem',
                                                        padding: '0.375rem 0.75rem',
                                                        fontSize: '1rem',
                                                        backgroundColor: '#f8f9fa',
                                                        color: 'black',
                                                        flex: '1',
                                                    }}
                                                    type={showPassword ? 'text' : 'password'}
                                                    plaintext
                                                    readOnly
                                                    value={data.password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                />
                                                <Button
                                                    className="password-toggle-btn"
                                                    onClick={togglePasswordVisibility}
                                                    style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)' ,borderStyle: "solid"}}
                                                >
                                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                                </Button>
                                            </div>
                                        </Col>
                                    </Form.Group> */}
                                    <Form.Group as={Row} className="mb-3" controlId="formFullName">
                                        <Form.Label column sm={3}>Họ tên:</Form.Label>
                                        <Col sm={9}>
                                            <Form.Control
                                                style={{
                                                    border: '2px solid ', // Tăng độ đậm của viền
                                                    borderRadius: '0.375rem',
                                                    padding: '0.375rem 0.75rem',
                                                    fontSize: '1rem',
                                                    backgroundColor: '#f8f9fa',
                                                    color: "black",
                                                }}
                                                type="text"
                                                plaintext
                                                readOnly
                                                value={data.name}
                                                onChange={(e) => setName(e.target.value)}
                                            />
                                        </Col>
                                    </Form.Group>

                                    <Form.Group as={Row} className="mb-3" controlId="formPhone">
                                        <Form.Label column sm={3}>Số điện thoại:</Form.Label>
                                        <Col sm={9}>
                                            <Form.Control
                                                style={{
                                                    border: '2px solid ', // Tăng độ đậm của viền
                                                    borderRadius: '0.375rem',
                                                    padding: '0.375rem 0.75rem',
                                                    fontSize: '1rem',
                                                    backgroundColor: '#f8f9fa',
                                                    color: "black",
                                                }}
                                                type="tel"
                                                plaintext
                                                readOnly
                                                value={data.phoneNumber}
                                                onChange={(e) => setPhoneNumber(e.target.value)}
                                            />
                                        </Col>
                                    </Form.Group>
                                    <Form.Group as={Row} className="mb-3" controlId="formEmail">
                                        <Form.Label column sm={3}>Email:</Form.Label>
                                        <Col sm={9}>
                                            <Form.Control
                                                style={{
                                                    border: '2px solid ', // Tăng độ đậm của viền
                                                    borderRadius: '0.375rem',
                                                    padding: '0.375rem 0.75rem',
                                                    fontSize: '1rem',
                                                    backgroundColor: '#f8f9fa',
                                                    color: "black",
                                                }}
                                                type="text"
                                                plaintext
                                                readOnly
                                                value={data.email}
                                                onChange={(e) => setEmail(e.target.value)}
                                            />
                                        </Col>
                                    </Form.Group>
                                    <Form.Group as={Row} className="mb-3" style={{ marginTop: '20%' }}>
                                        <Form.Label column sm={3}></Form.Label>
                                        <Col sm={9}>
                                            <div className="d-flex align-items-center">
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => handleToEditPage()}
                                                    style={{
                                                        border: '2px solid ',
                                                        borderRadius: '0.375rem',
                                                        padding: '0.375rem 0.75rem',
                                                        fontSize: '1rem',
                                                        backgroundColor: 'bla',
                                                        borderColor: "black",
                                                        color: "black",
                                                        width: '50%',
                                                        margin: 'auto'
                                                    }}
                                                >
                                                    Chỉnh sửa
                                                </Button>
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => handleToChangePasswordPage()}
                                                    style={{
                                                        border: '2px solid ',
                                                        borderRadius: '0.375rem',
                                                        padding: '0.375rem 0.75rem',
                                                        fontSize: '1rem',
                                                        backgroundColor: 'bla',
                                                        borderColor: "black",
                                                        color: "black",
                                                        width: '50%',
                                                        margin: 'auto'
                                                    }}
                                                >
                                                    Đổi mật khẩu
                                                </Button>
                                            </div>
                                        </Col>
                                    </Form.Group>
                                </div>

                                <div className="col-6">
                                    <Form.Group as={Row} className="mb-3" controlId="formGender">
                                        <Form.Label column sm={3}>Giới tính:</Form.Label>
                                        <Col sm={9}>
                                            <Form.Control
                                                style={{
                                                    border: '2px solid',
                                                    borderRadius: '0.375rem',
                                                    padding: '0.375rem 0.75rem',
                                                    fontSize: '1rem',
                                                    backgroundColor: '#f8f9fa',
                                                    color: "black",
                                                }}
                                                type="text"
                                                plaintext
                                                readOnly
                                                value={data.gender ? 'Nam' : 'Nữ'}
                                                onChange={(e) => setGender(e.target.value)}
                                            >
                                            </Form.Control>
                                        </Col>
                                    </Form.Group>

                                    <Form.Group as={Row} className="mb-3" controlId="formBirthDate">
                                        <Form.Label column sm={3}>Ngày sinh:</Form.Label>
                                        <Col sm={9}>
                                            <Form.Control
                                                style={{
                                                    border: '2px solid ', // Tăng độ đậm của viền
                                                    borderRadius: '0.375rem',
                                                    padding: '0.375rem 0.75rem',
                                                    fontSize: '1rem',
                                                    backgroundColor: '#f8f9fa',
                                                    color: "black",
                                                }}
                                                type="date"
                                                plaintext
                                                readOnly
                                                value={convertToDateInputFormat(data.dateOfBirth)}
                                                onChange={(e) => setDateOfBirth(e.target.value)}
                                            />
                                            {console.log('check date ofb ieth: ', data.dateOfBirth)}
                                        </Col>
                                    </Form.Group>

                                    <Form.Group as={Row} className="mb-3" controlId="formAddress">
                                        <Form.Label column sm={3}>Địa chỉ:</Form.Label>
                                        <Col sm={9}>
                                            <Form.Control
                                                style={{
                                                    border: '2px solid ', // Tăng độ đậm của viền
                                                    borderRadius: '0.375rem',
                                                    padding: '0.375rem 0.75rem',
                                                    fontSize: '1rem',
                                                    backgroundColor: '#f8f9fa',
                                                    color: "black",
                                                }}
                                                type="text"
                                                plaintext
                                                readOnly
                                                value={data.address}
                                                onChange={(e) => setAddress(e.target.value)}
                                            />
                                        </Col>
                                    </Form.Group>

                                    <Form.Group as={Row} className="mb-3">
                                        <Form.Label column sm={3}>Chức vụ:</Form.Label>
                                        <Col sm={9}>
                                            <Form.Control
                                                style={{
                                                    border: '2px solid ', // Tăng độ đậm của viền
                                                    borderRadius: '0.375rem',
                                                    padding: '0.375rem 0.75rem',
                                                    fontSize: '1rem',
                                                    backgroundColor: '#f8f9fa',
                                                    color: "black",
                                                }}
                                                type="text"
                                                plaintext
                                                readOnly
                                                value={data.role}
                                                onChange={(e) => setRole(e.target.value)}
                                            />
                                        </Col>
                                    </Form.Group>
                                    <Form.Group as={Row} className="mb-3">
                                        <Form.Label column sm={3}>Phân loại:</Form.Label>
                                        <Col sm={9}>
                                            <Form.Control
                                                style={{
                                                    border: '2px solid ', // Tăng độ đậm của viền
                                                    borderRadius: '0.375rem',
                                                    padding: '0.375rem 0.75rem',
                                                    fontSize: '1rem',
                                                    backgroundColor: '#f8f9fa',
                                                    color: "black",
                                                }}
                                                type="text"
                                                plaintext
                                                readOnly
                                                value={user.account?.groupWithRoles?.name === 'Client' ? 'Người sử dụng dịch vụ' : 'Nhân viên quản lý'}
                                                onChange={(e) => setRole(e.target.value)}
                                            />
                                        </Col>
                                    </Form.Group>
                                    <Form.Group as={Row} className="mb-3" controlId="formImage">
                                        <Form.Label column sm={3}>Ảnh đại diện:</Form.Label>
                                        <Col sm={9}>
                                            <div style={{
                                                width: '50%',
                                                height: '240px',
                                                border: 'solid',
                                                overflow: 'hidden',
                                                position: 'relative',
                                                color: "black",
                                            }}>
                                                <Image src={faceAvatar} style={{ width: '100%', height: 'auto' }} alt="image" />
                                            </div>
                                        </Col>
                                    </Form.Group>
                                </div>
                            </div>
                        </Form>
                    </div>
                </main>
            </div>
            <ModalEditUser
                isShow={isShowUpdateModalUser}
                onClose={closeEditModal}
                dataModalUserUpdate={data}
            />

            <ModalChangePassword
                isShow={isShowUpdatePasswordModal}
                onClose={closeEditPasswordModal}
                dataModalUserUpdate={data}
            />

            {/* <Footer /> */}
        </>
    );
}

export default UserInfo;