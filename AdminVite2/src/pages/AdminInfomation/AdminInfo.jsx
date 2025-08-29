import React, { useContext, useEffect, useState } from 'react';
import { Form, Button, Row, Col, Image } from 'react-bootstrap';
import faceAvatar from '../../resource/img/faceAvatar.png'
import parkingBackgroundCartoon from '../../resource/img/parkingBackground.jpg'
import { FaEye, FaEyeSlash } from "react-icons/fa";
import Footer from '../../components/Footer/Footer';
import { AdminContext } from '../../context/AdminContext';
import ModalEditInfo from '../../components/ModalEditInfo/ModalEditInfo';
import { useDispatch, useSelector } from 'react-redux';

const AdminInfo = (props) => {

    const admin = useSelector(state => state.admin)
    const dispatch = useDispatch()

    const [data, setData] = useState([])
    const [showPassword, setShowPassword] = useState(false);
    //Khai bao thuoc tinh
    const [adminName, setAdminName] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [gender, setGender] = useState('');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [address, setAddress] = useState('');
    const [role, setRole] = useState('')

    const [isShowUpdateModal, setIsShowUpdateModal] = useState(false)

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const handleToEditPage = () => {
        setIsShowUpdateModal(true)
    }

    const closeEditModal = () => {
        setIsShowUpdateModal(false)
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
        console.log('check admin in adminInfo from adminContext: ', admin);
        // setData(admin.userData.userData ? admin.userData.userData : admin.adminData)
        setData(admin.adminData)
    }, [admin])

    return (
        <>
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
                        <div className="row" style={{}}>
                            <div className="col-6">
                                <Form.Group as={Row} className="mb-3" controlId="formEmployeeId">
                                    <Form.Label column sm={3}>Mã quản trị viên:</Form.Label>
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
                                            value={data.adminCode}
                                            onChange={(e) => setAdminName(e.target.value)}
                                        />
                                    </Col>
                                </Form.Group>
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
                                <Form.Group as={Row} className="mb-3" controlId="formPosition" style={{ marginTop: '20%' }}>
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
                                            value={data.gender === true ? 'Nam' : 'Nữ'}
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

                                <Form.Group as={Row} className="mb-3" controlId="formPosition">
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
                                            value={data.role}
                                            readOnly
                                            onChange={(e) => setRole(e.target.value)}
                                        />
                                    </Col>
                                </Form.Group>
                                <Form.Group as={Row} className="mb-3" controlId="formImage">
                                    <Form.Label column sm={3}>Ảnh đại diện:</Form.Label>
                                    <Col sm={9}>
                                        <div style={{
                                            width: '50%',
                                            height: '240px', // Tăng chiều cao của div
                                            border: 'solid', // Thêm đường viền
                                            overflow: 'hidden', // Ẩn phần nội dung vượt quá kích thước div
                                            position: 'relative', // Để có thể định vị nội dung bên trong
                                            color: "black",
                                        }}>
                                            {/* Nội dung ảnh hoặc các thành phần khác */}
                                            <Image src={faceAvatar} style={{ width: '100%', height: 'auto' }} alt="image" />
                                        </div>
                                    </Col>
                                </Form.Group>
                            </div>
                        </div>
                    </Form>
                </div>
            </main>
            <ModalEditInfo
                isShow={isShowUpdateModal}
                onClose={closeEditModal}
                dataModalFromParent={data}
            />
            {/* <Footer/> */}
        </>
    );
}

export default AdminInfo;