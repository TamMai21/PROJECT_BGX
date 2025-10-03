
import React, { act } from 'react';
import Button from 'react-bootstrap/Button';
import Modal from 'react-bootstrap/Modal';
import { useState, useEffect } from 'react';
import './ModalCreateEditUser.scss'
import { toast } from 'react-toastify';
import { FaEye, FaEyeSlash } from "react-icons/fa";
import _, { set } from "lodash"
import { updateCurrentUser, updatePasswordUser } from '../../services/userServices';
const ModalChangePassword = (props) => {

    const { action, dataModalUserUpdate } = props


    /**
     * userCode , password, name, phoneNumber, email, gender, dateOfBirth, address, role, groupWithRoles.name
     */

    const validInputDefault = {
        oldPassword: true,
        password: true,
        repassword: true,
    }


    const defaultUserData = {
        userCode: '',
        oldPassword: '',
        password: '', //dataModalUserUpdate.password,
        repassword: ''
    }

    const [showOldPassword, setShowOldPassword] = useState(false)
    const [showPassword, setShowPassword] = useState(false);
    const [showRePassword, setShowRePassword] = useState(false);
    const [validInput, setValidInput] = useState(validInputDefault)
    const [userData, setUserData] = useState(defaultUserData)
    const [isSaveDisabled, setIsSaveDisabled] = useState(true);

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const toggleRePasswordVisibility = () => {
        setShowRePassword(!showRePassword);
    };

    const toggleOldPasswordVisibility = () => {
        setShowOldPassword(!showOldPassword)
    }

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
        // console.log('userData here 2: ', userData);
    }, [userData])


    const handleOnchangeInput = (value, name) => {

        let _userData = _.cloneDeep(userData)   //giong copy nhung xin hon
        _userData[name] = value //gan gia tri value cho field co ten la name. vd name: "email" thi gan value cho field email
        setUserData(_userData)
        //console.log('is disabled: ', isSaveDisabled, '. userdata: ', userData, '. _userdata: ', _userData);
        if (_userData.oldPassword === '' && _userData.password === '' && _userData.repassword === '')
            setIsSaveDisabled(true)
        else
            setIsSaveDisabled(false)
    }

    const isEmptyInput = () => {
        setValidInput(validInputDefault)
        let arr = ['oldPassword', 'password', 'repassword']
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
        const regexPwd = /^[\s\S]{7,16}$/;

        if (regexPwd.test(userData['oldPassword']) === false) {
            toast.error('Mật khẩu cũ không hợp lệ')
            setValidInput({ ...validInputDefault, oldPassword: false })
            return false
        } else {
            setValidInput({ ...validInputDefault, oldPassword: true })
        }

        if (regexPwd.test(userData['password']) === false) {
            toast.error('Mật khẩu mới không hợp lệ')
            setValidInput({ ...validInputDefault, password: false })
            return false
        } else {
            setValidInput({ ...validInputDefault, password: true })
        }

        if (userData['password'] !== userData['repassword']) {
            toast.error('Mật khẩu mới không khớp')
            setValidInput({ ...validInputDefault, password: false, repassword: false })
            return false
        } else {
            setValidInput({ ...validInputDefault, password: true, repassword: true })
        }

        if (userData['oldPassword'] === userData['password']) {
            toast.error('Mật khẩu mới trùng mật khẩu cũ')
            setValidInput({ ...validInputDefault, oldPassword: false, password: false })
            return false;
        } else {
            setValidInput({ ...validInputDefault, oldPassword: true, password: true })
        }

        return true
    }

    const isValidInput = () => {
        return isEmptyInput() && isValidValue()
    }

    const authenticateViaEmail = async (input) => {
        return true;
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
                // console.log('userdatapassword: ', userData);
                let response = await updatePasswordUser(userData)
                if (response && +response.EC === 1) {
                    toast.success(response.EM)
                    props.onClose()
                } else {
                    toast.error(response.EM)
                }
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
                    <Modal.Title>Đổi mật khẩu</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className='modal-edit-content-body'>
                        <div className='col-12 form-group'>
                            <label>Mật khẩu cũ: </label>
                            <div className='d-flex'>
                                <input className={validInput.oldPassword === true ? 'form-control' : 'form-control is-invalid'} type={showOldPassword ? 'text' : 'password'} onChange={(event) => handleOnchangeInput(event.target.value, "oldPassword")}></input>
                                <Button
                                    className="password-toggle-btn"
                                    onClick={toggleOldPasswordVisibility}
                                    style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)', borderStyle: "solid" }}
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </Button>
                            </div>
                            {!validInput.oldPassword && <span className='err'>Bạn phải nhập đúng mật khẩu cũ</span>}
                        </div>
                        <div className='col-12 form-group'>
                            <label>Mật khẩu mới: </label>
                            <div className='d-flex'>
                                <input className={validInput.password === true ? 'form-control' : 'form-control is-invalid'} type={showPassword ? 'text' : 'password'} onChange={(event) => handleOnchangeInput(event.target.value, "password")}></input>
                                <Button
                                    className="password-toggle-btn"
                                    onClick={togglePasswordVisibility}
                                    style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)', borderStyle: "solid" }}
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </Button>
                            </div>
                            {!validInput.password && <span className='err'>Mật khẩu từ 7 - 16 ký tự bất kỳ và phải khác mật khẩu cũ.</span>}
                        </div>

                        <div className='col-12 form-group'>
                            <label>Nhập lại mật khẩu mới: </label>
                            <div className='d-flex'>
                                <input className={validInput.repassword === true ? 'form-control' : 'form-control is-invalid'} type={showRePassword ? 'text' : 'password'} onChange={(event) => handleOnchangeInput(event.target.value, "repassword")}></input>
                                {/* <span className='err'></span> */}
                                <Button
                                    className="password-toggle-btn"
                                    onClick={toggleRePasswordVisibility}
                                    style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)', borderStyle: "solid" }}
                                >
                                    {showRePassword ? <FaEyeSlash /> : <FaEye />}
                                </Button>
                            </div>
                        </div>
                    </div>
                    <hr />
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => handleCloseModalUser()}>Hủy</Button>
                    <Button variant="primary" disabled={isSaveDisabled} onClick={() => handleConfirmUser()} >Lưu</Button>
                </Modal.Footer>
            </Modal>
        </>
    );
}

export default ModalChangePassword;