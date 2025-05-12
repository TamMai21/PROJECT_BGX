import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Form, Button, Row, Col, Image } from 'react-bootstrap';
import { FaEdit, FaEye, FaEyeSlash, FaTrash, FaWrench } from 'react-icons/fa';
import Modal from 'react-bootstrap/Modal';
import './Manage.scss'
import parkingBackgroundCartoon from '../../resource/img/parkingBackground.jpg'
import _ from 'lodash';
import { addNewAUser, fetchAllUsers, fetchUser } from '../../services/adminService'
import ReactPaginate from 'react-paginate';
import { toast } from 'react-toastify';



const ModalEditInfoUser = (props) => {

    const [isSaveDisabled, setIsSaveDisabled] = useState(true)
    const [userData, setUserData] = useState()
    const [validInput, setValidInput] = useState()

    const handleOnchangeInput = (value, name) => {
        let _userData = _.cloneDeep(userData)
        _userData[name] = value
        setUserData(_userData)

        if (_userData.userCode === '' && _userData.name === '' && _userData.gender === '' && _userData.phoneNumber === '' && _userData.email === '')
            setIsSaveDisabled(true)
        else
            setIsSaveDisabled(false)
    }

    const handleAddUser = () => {

    }


    return (
        <>
            <Modal
                size="lg"
                show={props.showEditModal}
                onHide={props.setShowEditModal(false)}
                aria-labelledby="example-modal-sizes-title-lg"
            >
                <Modal.Header closeButton>
                    <Modal.Title id="example-modal-sizes-title-lg">
                        Chỉnh sửa thông tin
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className='row'>
                        <div className='col-6'>
                            <div className="form-group">
                                <Form.Label>Mã người dùng</Form.Label>
                                <input type="text" className={'form-control'} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Họ tên</Form.Label>
                                <input type="text" className={'form-control'} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Số điện thoại</Form.Label>
                                <input type="text" className={'form-control'} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Email</Form.Label>
                                <input type="text" className={'form-control'} />
                            </div>
                        </div>
                        <div className='col-6'>
                            <div className="form-group">
                                <Form.Label style={{ marginRight: '15%' }}>Giới tính</Form.Label>
                                <Form.Check // prettier-ignore
                                    inline
                                    type={'radio'}
                                    // id={`default-${type}`}
                                    name='gender'
                                    value={'Nam'}
                                    label={'Nam'}
                                    onClick={(event) => handleOnchangeInput(event.target.value, "gender")}
                                />
                                <Form.Check // prettier-ignore
                                    inline
                                    type={'radio'}
                                    // id={`default-${type}`}
                                    name='gender'
                                    value={'Nữ'}
                                    label={'Nữ'}
                                    onClick={(event) => handleOnchangeInput(event.target.value, "gender")}
                                />
                                <br />
                                {validInput.gender === true ? <></> : <span className='err' style={{ color: 'red', fontStyle: 'italic' }}>Hãy chọn giới tính.</span>}
                                <br />
                            </div>
                            <div className="form-group">
                                <Form.Label>Ngày sinh</Form.Label>
                                <input type="text" className={'form-control'} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Địa chỉ</Form.Label>
                                <input type="text" className={'form-control'} />
                            </div>
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={props.setShowEditModal(false)}>
                        Hủy
                    </Button>
                    <Button variant="primary" onClick={() => handleAddUser()} disabled={isSaveDisabled}>
                        Lưu
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
}

export default ModalEditInfoUser;