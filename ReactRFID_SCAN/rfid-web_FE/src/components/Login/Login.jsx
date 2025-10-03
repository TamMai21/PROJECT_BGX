import React, { useEffect, useState } from 'react';
import './Login.scss'
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { loginEmployee } from '../../services/userServices';
import parkingBackgroundCartoon from '../../resource/img/parkingBackground.jpg'
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { useDispatch, useSelector } from 'react-redux';
import { login } from '../../redux/slice/userSlice';
import { Container, Row, Col, Button } from 'react-bootstrap';

const Login = () => {
    const user = useSelector(state => state.user)
    const dispatch = useDispatch()
    const navigate = useNavigate()

    const [userCode, setUserCode] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isValidUserCode, setIsValidUserCode] = useState(true)
    const [isValidPassword, setIsValidPassword] = useState(true)

    const handleLogin = async () => {
        setIsValidUserCode(true)
        setIsValidPassword(true)

        if (!userCode || !password) {
            toast.error('Vui lòng điền đầy đủ thông tin')
            setError('Vui lòng điền đầy đủ thông tin')
            if (!userCode) setIsValidUserCode(false)
            if (!password) setIsValidPassword(false)
            return;
        }

        let response = await loginEmployee(userCode, password, 'Employee')

        if (response && +response.EC === 1) {
            let groupWithRoles = response.DT.groupWithRoles
            let userData = response.DT.userData
            let token = response.DT.access_token
            let data = {
                isAuthenticated: true,
                token: token,
                account: { groupWithRoles },
                userData: userData,
            }
            toast.success(response.EM)
            localStorage.setItem('jwt', token)
            dispatch(login(data));
            navigate("/")
        } else {
            toast.error(response?.EM || 'Đăng nhập thất bại')
        }
    }

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    useEffect(() => {
        if (user.isAuthenticated) {
            navigate("/")
        }
    }, [user, navigate]);

    return (
        <Container className="my-5" style={{ border: '1px solid black', padding: '2.5%', borderRadius: '16px', backgroundColor: 'white', backgroundImage: `url(${parkingBackgroundCartoon})`, }}>
            <Row className="justify-content-center">
                <Col xs={12} sm={8} md={6} lg={4} style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.7)',
                    backdropFilter: 'blur(10px)',
                    margin: 'auto',
                    padding: '2.5%',
                }}>
                    <h3 className="text-center mb-4">ĐĂNG NHẬP</h3>
                    <h6 className="text-center mb-4">MÁY TRẠM 01 - MÃ MÁY TRẠM M001</h6>

                    <div className="form-group">
                        <input
                            type="text"
                            placeholder="Nhập mã nhân viên:"
                            onChange={(e) => setUserCode(e.target.value)}
                            className={`form-control ${isValidUserCode ? '' : 'is-invalid'}`}
                            style={{
                                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                borderRadius: '8px',
                                padding: '10px 12px',
                                fontSize: '16px',
                            }}
                        />
                        {!isValidUserCode && (
                            <div className="invalid-feedback">
                                Vui lòng nhập mã nhân viên hợp lệ.
                            </div>
                        )}
                    </div>

                    <div className="form-group" style={{ marginTop: '5%' }}>
                        <div className="password-input-group" style={{ display: 'flex' }}>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                className={`form-control ${isValidPassword ? '' : 'is-invalid'}`}
                                placeholder="Nhập mật khẩu:"
                                onChange={(e) => setPassword(e.target.value)}
                                style={{
                                    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                    borderRadius: '8px',
                                    padding: '10px 12px',
                                    fontSize: '16px',
                                    flex: '1',
                                }}
                            />
                            <button
                                type="button"
                                className="btn password-toggle-btn"
                                onClick={togglePasswordVisibility}
                                style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)' }}
                            >
                                {showPassword ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        </div>
                        {!isValidPassword && (
                            <div className="invalid-feedback">
                                Vui lòng nhập mật khẩu hợp lệ.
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
                    }}>
                        <Button
                            className="btn btn-primary"
                            style={{
                                borderRadius: '2px',
                                fontSize: '18px',
                                width: '100%',
                                height: '10%',
                                backgroundColor: "blue",
                                marginTop: "0px",
                            }}
                            onClick={() => handleLogin()}
                        >
                            ĐĂNG NHẬP
                        </Button>
                    </div>
                    <div style={{ display: 'flex' }}>
                        <div style={{ textAlign: "left" }}>
                            {/* <Button
                                variant="link"
                                onClick={() => navigate('/user/forgotPassword')}
                                block
                                style={{ fontSize: '14px' }}
                            >
                                Quên mật khẩu ?
                            </Button> */}
                        </div>
                    </div>

                </Col>
            </Row>
        </Container>
    )
};

export default Login;
