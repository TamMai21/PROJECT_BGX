import React, { act, useContext } from 'react';
import Button from 'react-bootstrap/Button';
import Modal from 'react-bootstrap/Modal';
import { useState, useEffect } from 'react';
import './ModalCreateEditUser.scss'
import { toast } from 'react-toastify';
import { FaEye, FaEyeSlash } from "react-icons/fa";
import _, { set } from "lodash"
import { logoutUser, updateCurrentUser } from '../../services/userServices';
import { UserContext } from '../../context/UserContext';
import { useNavigate } from 'react-router-dom/dist';


const ModalEditUser = (props) => {

    const { action, dataModalUserUpdate } = props
    // const { logoutContext } = useContext(UserContext)
    let navigate = useNavigate()

    /**
     * userCode , password, name, phoneNumber, email, gender, dateOfBirth, address, role, groupWithRoles.name
     */

    const validInputDefault = {
        password: true,
        phoneNumber: true,
        email: true,
    }


    const defaultUserData = {
        userCode: '',
        password: '', //dataModalUserUpdate.password,
        phoneNumber: '', //dataModalUserUpdate.password,
        email: '',//dataModalUserUpdate.email,
    }

    const [showPassword, setShowPassword] = useState(false);
    const [showRePassword, setShowRePassword] = useState(false);
    const [validInput, setValidInput] = useState(validInputDefault)
    const [userData, setUserData] = useState(defaultUserData)
    const [isSaveDisabled, setIsSaveDisabled] = useState(true);
    const [isShowConfirm, setShowConfirm] = useState(false)

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const toggleRePasswordVisibility = () => {
        setShowRePassword(!showRePassword);
    };


    useEffect(() => {
        // console.log('modal rểnder. ');
        // if (props.isShow) {
        setUserData({ ...defaultUserData, repassword: '', userCode: dataModalUserUpdate?.userCode });
        setIsSaveDisabled(true);
        // console.log('userData from parent: ', dataModalUserUpdate.userCode);
        // console.log('userData here: ', userData);
        // }
    }, [props.isShow]);

    useEffect(() => {
        console.log('userData here 2: ', userData);
    }, [userData])

    const handleLogout = async () => {
        let data = await logoutUser()   //clear cookie
        localStorage.removeItem("jwt")  //clear localStorage
        // logoutContext()                 //clear user in context (clear navbar)
        if (data && +data.EC === 1) { //check tu server
            toast.success('Đã đăng xuất')
            navigate("/")
        } else {
            toast.error(data.EM)
        }
    }

    const handleOnchangeInput = (value, name) => {

        let _userData = _.cloneDeep(userData)   //giong copy nhung xin hon
        _userData[name] = value //gan gia tri value cho field co ten la name. vd name: "email" thi gan value cho field email
        setUserData(_userData)
        //console.log('is disabled: ', isSaveDisabled, '. userdata: ', userData, '. _userdata: ', _userData);
        if (_userData.password === '' && _userData.email === '' && _userData.phoneNumber === '')
            setIsSaveDisabled(true)
        else
            setIsSaveDisabled(false)
    }

    const isEmptyInput = () => {
        setValidInput(validInputDefault)
        let arr = ['email', 'phoneNumber', 'password']
        let check = true
        //console.log('check vl: ', userData)
        for (let i = 0; i < arr.length; i++) {
            //console.log('check input: ', userData[arr[i]]);
            if (!userData[arr[i]]) {  //check empty input
                let _validInput = _.cloneDeep(validInputDefault)
                _validInput[arr[i]] = false
                setValidInput(_validInput)

                toast.error(`${arr[i]} is empty.`)
                check = false;
                break;
            }
        }
        return check
    }

    const isValidValue = () => {
        const regexEmail = /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~.-]{5,16}@gmail\.com$/;
        const regexPhone = /^0\d{9}$/;
        const regexPwd = /^[\s\S]{7,16}$/;



        if (regexEmail.test(userData['email']) === false) {
            toast.error('Email không hợp lệ')
            setValidInput({ ...validInputDefault, email: false })
            return false
        }
        else {
            setValidInput({ ...validInputDefault, email: true })
        }

        if (regexPhone.test(userData['phoneNumber']) === false) {
            toast.error('Số điện thoại không hợp lệ')
            setValidInput({ ...validInputDefault, phoneNumber: false })
            return false
        } else {
            setValidInput({ ...validInputDefault, phoneNumber: true })
        }


        if (regexPwd.test(userData['password']) === false) {
            toast.error('Mật khẩu không hợp lệ')
            setValidInput({ ...validInputDefault, password: false })
            return false
        } else {
            setValidInput({ ...validInputDefault, password: true })
        }


        return true
    }

    const isValidInput = () => {
        return isEmptyInput() && isValidValue()
    }

    const authenticateViaEmail = async (input) => {
        return true;
    }

    const showConfirm = () => {
        setShowConfirm(true)
    }

    const closeConfirm = () => {
        setShowConfirm(false)
    }

    const handleConfirmUser = async () => {
        // let check = isValidInput()
        // if(check === true){
        //     let response = action === 'CREATE' ? 
        //         await createNewUser({...userData, groupId: userData['group']}) 
        //         :
        //         await updateCurrentUser({...userData, groupId: userData['group']});
        //     if(response && response.EC === 0){
        //         props.onClose()
        //         setUserData({...defaultUserData, group: userGroup && userGroup.length > 0 ? userGroup[0].id : '', sex: userGroup[0].sex})
        //         action === 'CREATE' ? toast.success('CREATE USER SUCCESSFULLY') : toast.success('EDIT USER SUCCESSFULLY')
        //     }
        //     if(response && response.EC !== 0){
        //         toast.error(response.EM)
        //         let _validInput = _.cloneDeep(validInputDefault)
        //         _validInput[response.DT] = false
        //         setValidInput({..._validInput})
        //     }
        // }
        let check = isValidInput()
        //console.log('valid input: ', validInput);
        if (check === true) {
            // console.log('data to update: ', userData);
            let isAuthenticatedViaEmail = await authenticateViaEmail({ userData })
            if (isAuthenticatedViaEmail) {
                let response = await updateCurrentUser(userData)
                // console.log('response: ', response);
                toast.success('Cập nhật thông tin thành công.')
                props.onClose()
                handleLogout()
            }
            else {
                toast.error('Xác minh thất bại.')
            }
        }
    }

    const handleCloseModalUser = () => {
        props.onClose()
        setUserData(defaultUserData)
        setValidInput(validInputDefault)
    }


    return (
        <>
            <Modal show={props.isShow} className='modal-edit' onHide={() => handleCloseModalUser()}>
                <Modal.Header closeButton>
                    <Modal.Title>Cập nhật thông tin</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className='modal-edit-content-body'>
                        <div className='col-12 form-group'>
                            <label>Email: </label>
                            <input value={userData.email} className={validInput.email === true ? 'form-control' : 'form-control is-invalid'} type='email' onChange={(event) => handleOnchangeInput(event.target.value, "email")}></input>
                            {!validInput.email && <span className='err'>Sử dụng email có định dạng @gmail.com</span>}
                        </div>
                        <div className='col-12 form-group'>
                            <label>Số điện thoại: </label>
                            <input value={userData.phoneNumber} className={validInput.phoneNumber === true ? 'form-control' : 'form-control is-invalid'} type='text' onChange={(event) => handleOnchangeInput(event.target.value, "phoneNumber")}></input>
                            {/* <span className='err'></span> */}
                        </div>
                    </div>
                    <hr />
                    <div className='modal-edit-content-body row'>
                        <div className='col-12 form-group'>
                            <label>Hãy nhập mật khẩu để xác minh: </label>
                            <div className='d-flex'>
                                <div>
                                    <input value={userData.password} className={validInput.password === true ? 'form-control' : 'form-control is-invalid'} type={showPassword ? 'text' : 'password'} onChange={(event) => handleOnchangeInput(event.target.value, "password")}></input>
                                    {!validInput.password && <span className='err'>Mật khẩu không hợp lệ</span>}
                                </div>
                                <Button
                                    className="password-toggle-btn"
                                    onClick={togglePasswordVisibility}
                                    style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)', borderStyle: "solid" }}
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </Button>
                            </div>
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => handleCloseModalUser()}>Hủy</Button>
                    <Button variant="primary" disabled={isSaveDisabled} onClick={() => showConfirm()} >Lưu</Button>
                </Modal.Footer>
            </Modal>
            <Modal show={isShowConfirm} onHide={() => closeConfirm()}>
                <Modal.Header closeButton>
                    <Modal.Title>Thông báo</Modal.Title>
                </Modal.Header>

                <Modal.Body>
                    <p>Sau khi cập nhật thông tin sẽ tự động đăng xuất.</p>
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={() => closeConfirm()}>Hủy</Button>
                    <Button variant="primary" onClick={() => handleConfirmUser()}>Đồng ý</Button>
                </Modal.Footer>
            </Modal>
        </>
    );
}

export default ModalEditUser;