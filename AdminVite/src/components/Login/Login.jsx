import React, { useContext, useEffect, useState } from 'react';
import { AdminContext } from '../../context/AdminContext';
import { Container, Row, Col, Form, Button } from 'react-bootstrap';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import parkingBackgroundCartoon from '../../resource/img/parkingBackground.jpg';
import { toast } from 'react-toastify';
import { loginAdmin } from '../../services/adminService';
import Footer from '../Footer/Footer';
import { useNavigate } from 'react-router-dom/dist';
import { useDispatch, useSelector } from 'react-redux';
import { login } from '../../redux/slice/userSlice';

const Login = (props) => {

    const admin = useSelector(state => state.admin)
    const dispatch = useDispatch()
    let navigate = useNavigate()

    const [adminCode, setAdminCode] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isValidAdminCode, setIsValidAdminCode] = useState(true)
    const [isValidPassword, setIsValidPassword] = useState(true)

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };


    const handleLogin = async () => {
        try {
            setIsValidAdminCode(true)
            setIsValidPassword(true)
            if (!adminCode) {
                toast.error('Vui lòng điền đầy đủ thông tin')
                setError('Vui lòng điền đầy đủ thông tin')
                setIsValidAdminCode(false)
                return;
            }
            if (!password) {
                toast.error('Vui lòng điền đầy đủ thông tin')
                setError('Vui lòng điền đầy đủ thông tin')
                setIsValidPassword(false)
                return;
            }

            let response = await loginAdmin(adminCode, password)

            if (response && +response.EC === 1) {
                let groupWithRoles = response.DT.groupWithRoles
                let adminData = response.DT.adminData
                let token = response.DT.access_token
                let data = {
                    isAuthenticated: true,
                    token: token,
                    account: { groupWithRoles },
                    adminData: adminData,
                }
                console.log('Data from server login: ', response.DT, '\ndata to set context: ', data);
                toast.success(response.EM)
                localStorage.setItem('jwt', token)
                //await loginContext(data)  //set data cho ben UserContext
                dispatch(login(data))
                navigate('/')
            }

            if (response && +response.EC !== 1) {
                toast.error(response.EM)
            }
        } catch (error) {
            console.log('Error in admin at Login at client: ', error);
        }
    }

    const handlePressEnter = (event) => {
        if (event.code === "Enter" && event.charCode === 13) {
            handleLogin()
        }
    }

    useEffect(() => {
        if (admin.isAuthenticated) {
            navigate('/')
        }
    }, [admin, history])

    return (
        <>
            <Container className="my-5" style={{ border: '1px solid black', padding: '2.5%', borderRadius: '16px', backgroundColor: 'white', backgroundImage: `url(${parkingBackgroundCartoon})`, }}>
                <Row className="justify-content-center">
                    <Col xs={12} sm={8} md={6} lg={4} style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.7)', // Set a semi-transparent white background
                        backdropFilter: 'blur(10px)', // Apply a blur effect
                        margin: 'auto',
                        padding: '2.5%',
                    }}>
                        <h3 className="text-center mb-4">Đăng nhập với tư cách quản trị viên:</h3>

                        {/* <Form.Group controlId="formBasicUsername">
                                <Form.Control
                                    type="text"
                                    placeholder="Nhập mã quản trị viên:"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    style={{
                                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                        borderRadius: '8px',
                                        padding: '10px 12px',
                                        fontSize: '16px',
                                    }}
                                />
                            </Form.Group> */}
                        {/* <Form.Group controlId="formBasicPassword" style={{marginTop: '5%'}}>
                                <div className="password-input-group" style={{display: 'flex'}}>
                                    <Form.Control
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Nhập mật khẩu:"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        style={{
                                            boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                            borderRadius: '8px',
                                            padding: '10px 12px',
                                            fontSize: '16px',
                                            flex: '1',
                                        }}
                                    />
                                    <Button
                                        className="password-toggle-btn"
                                        onClick={togglePasswordVisibility}
                                        style={{marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)'}}
                                    >
                                        {showPassword ? <FaEyeSlash/> : <FaEye/>}
                                    </Button>
                                </div>
                            </Form.Group> */}
                        <div style={{ marginTop: '5%' }}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <input
                                    type="text"
                                    placeholder="Nhập mã quản trị viên:"
                                    onChange={(e) => setAdminCode(e.target.value)}
                                    style={{
                                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                        borderRadius: '8px',
                                        padding: '10px 12px',
                                        fontSize: '16px',
                                        border: '1px solid #ced4da',
                                        width: '100%',
                                        boxSizing: 'border-box'
                                    }}
                                />
                                {!isValidAdminCode && (
                                    <div className="invalid-feedback">
                                        Please enter a valid admin code.
                                    </div>
                                )}
                            </div>
                        </div>
                        <div style={{ marginTop: '5%' }}>
                            <div className="password-input-group" style={{ display: 'flex' }}>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Nhập mật khẩu:"
                                    onChange={(e) => setPassword(e.target.value)}
                                    style={{
                                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                        borderRadius: '8px',
                                        padding: '10px 12px',
                                        fontSize: '16px',
                                        flex: '1',
                                        border: '1px solid #ced4da'
                                    }}
                                />
                                <button
                                    className="password-toggle-btn"
                                    onClick={togglePasswordVisibility}
                                    style={{
                                        marginLeft: '8px',
                                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                        background: 'transparent',
                                        border: 'none',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                            {!isValidPassword && (
                                <div className="invalid-feedback">
                                    Please enter a valid password.
                                </div>
                            )}
                        </div>
                        {error && (
                            <div className="text-danger">
                                <span>{error}</span>
                            </div>
                        )}
                        <div style={{
                            textAlign: "left",
                            display: 'flex',
                            marginTop: '5%',
                            // Increase the height a bit more
                        }}>
                            <Button
                                className="btn btn-primary disabled-btn"
                                style={{
                                    borderRadius: '2px', // Increase the border radius for a more rounded look

                                    fontSize: '18px', // Increase the font size for better visibility
                                    //Cho phep click
                                    //cursor: 'not-allowed', // Disable cursor when button is disabled
                                    opacity: 0.6, // Reduce opacity when button is disabled
                                    width: '100%', // Make the button fill the container width
                                    height: '10%',
                                    borderStyle: "solid 2px black",
                                    backgroundColor: "blue",
                                    marginTop: "0px",


                                }}
                                onClick={handleLogin}
                            >
                                ĐĂNG NHẬP
                            </Button>
                        </div>
                        <div style={{ display: 'flex' }}>
                            <div style={{ textAlign: "left" }}>
                                <Button
                                    variant="link"
                                    onClick={() => alert('Forgot Password?')}
                                    block
                                    style={{ fontSize: '14px' }}
                                >
                                    Quên mật khẩu ?
                                </Button>
                            </div>
                        </div>

                    </Col>
                </Row>
            </Container>
            {/* <Footer /> */}
        </>
    );
}

export default Login;