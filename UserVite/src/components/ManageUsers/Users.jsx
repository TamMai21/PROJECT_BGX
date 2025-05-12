import React, { useEffect, useState } from 'react';
// import { fetchAllUsers, deleteUser } from '../../services/userServices';
import ReactPaginate from 'react-paginate';
import { toast } from 'react-toastify';



const Users = (props) => {

    const [listUsers, setListUsers] = useState([])
    const [currentPage, setCurrentPage] = useState(1)
    const [currentLimit, setCurrentLimit] = useState(3)
    const [totalPages, setTotalPages] = useState(0)

    //modal delete
    const [isShowModalConfirmDelete, setIsShowModalConfirmDelete] = useState(false)
    const [dataModal, setDataModal] = useState({})

    //modal create/update
    const [isShowCreateUpdateModalUser, setIsShowCreateUpdateModalUser] = useState(false)
    const [actionModalUser, setActionModalUser] = useState("CREATE")    //cho biet action cua modal la lam gi: CREATE/EDIT. Mac dinh la CREATE

    const [dataModalUserUpdate, setDataModalUserUpdate] = useState({})

    useEffect(()=>{
        fetchUsers()
        
    }, [currentPage])



    const fetchUsers = async ()=>{

        // let response = await fetchAllUsers(currentPage, currentLimit)
        // if(response && response.EC === 0){
        //     setTotalPages(response.DT.totalPages)
        //     setListUsers(response.DT.dataUsers)
        // }
    }

    const handlePageClick = async (event) => {
        setCurrentPage(+event.selected + 1)
        //await fetchUsers(+event.selected + 1)
    };

    const handleDeleteUser = async (user)=>{
        setDataModal(user)
        setIsShowModalConfirmDelete(true)
    }

    const handleClose = ()=>{
        setDataModal({})
        setIsShowModalConfirmDelete(false)
    }

    const confirmDeleteUser = async ()=>{
        //let response = await deleteUser(dataModal)
        // if(response && response.EC === 0){ //status 0: thanh cong
        //     toast.success('DELETED SUCCESSFULLY.', response.EM)
        //     await fetchUsers()
        //     setIsShowModalConfirmDelete(false)
        // }
        // else{
        //     toast.error(response.EM)
        // }
    }

    const handleCloseCreateModalUser = async ()=>{
        setIsShowCreateUpdateModalUser(false)
        setDataModalUserUpdate({})
        await fetchUsers()  //fetch de cap nhat lai UI
    }

    const handleEditUser = (user)=>{
        setActionModalUser("UPDATE")
        setDataModalUserUpdate(user)
        setIsShowCreateUpdateModalUser(true)
    }

    const handleRefresh = async ()=>{
        await fetchUsers()
    }
   
    return (
        <>
        <div className='manage-user container'>
            <div className='user-header d-flex justify-content-evenly w-100'>
                <p className='h1 text-center pt-3'>Table Users</p>
                <div className='action pt-3'>
                    <button className='btn btn-primary' title='Refresh page without reload'
                        onClick={()=> handleRefresh()}
                        ><i className="fa fa-refresh" aria-hidden="true"></i></button>
                    <button className='btn btn-success' title='Add new user' onClick={()=>{
                        setIsShowCreateUpdateModalUser(true); 
                        setActionModalUser("CREATE"); alert('CLICKED')}
                        }><i className="fa fa-user-plus" aria-hidden="true"></i></button>
                </div>
            </div>
            <div className='user-body'>
            <table className="table table-hover table-bordered">
                <thead>
                    <tr>
                        <th scope='col'>No</th>
                        <th scope="col">Id</th>
                        <th scope="col">Email</th>
                        <th scope="col">Username</th>
                        <th scope="col">Group</th>
                        <th scope='col'>Action</th>
                    </tr>
                </thead>
                <tbody>
                    {listUsers && listUsers.length > 0 ?
                        <>
                            {listUsers.map((item, index)=>{
                                return (
                                    <tr key={`row-${index}`}>
                                        <td>{(currentPage - 1 ) * currentLimit + index+1 }</td>
                                        <td>{item.id}</td>
                                        <td>{item.email}</td>
                                        <td>{item.username}</td>
                                        <td>{item.Group ? item.Group.name : ''}</td>
                                        <td>
                                            <button className='btn btn-warning mx-3'
                                                onClick={()=> handleEditUser(item)}
                                                title='Edit this user'
                                            ><i className="fa fa-pencil" aria-hidden="true"></i></button>
                                            <button className='btn btn-danger'
                                                onClick={()=> handleDeleteUser(item)}
                                                title='Delete this user'
                                            ><i className="fa fa-trash" aria-hidden="true"></i></button>
                                        </td>
                                    </tr>
                                )
                            })}
                            {/* co the dung phan trang voi react-table */}
                        </>
                        :
                        <>
                            <tr>
                                <td colSpan={5}>
                                    <p className='h4 text-center'>There is no user here!</p>
                                </td>
                            </tr>
                        </>
                    }
                </tbody>
            </table>
            </div>
            {totalPages > 0 &&
            <div className='user-footer'>
                <ReactPaginate
                    nextLabel="next >"
                    onPageChange={handlePageClick}
                    pageRangeDisplayed={3}
                    marginPagesDisplayed={2}
                    pageCount={totalPages}
                    previousLabel="< previous"
                    pageClassName="page-item"
                    pageLinkClassName="page-link"
                    previousClassName="page-item"
                    previousLinkClassName="page-link"
                    nextClassName="page-item"
                    nextLinkClassName="page-link"
                    breakLabel="..."
                    breakClassName="page-item"
                    breakLinkClassName="page-link"
                    containerClassName="pagination"
                    activeClassName="active"
                    renderOnZeroPageCount={null}
                />
            </div>
            }   
        </div>
        
        {/* <ModalDeleteConfirm
            show={isShowModalConfirmDelete}
            handleClose={handleClose}
            confirmDeleteUser={confirmDeleteUser}
            dataModal= {dataModal}
        />
        <ModalCreateEditUser
            isShowCreateUpdateModalUser={isShowCreateUpdateModalUser}
            onClose={handleCloseCreateModalUser}
            handleClose={handleClose}
            action={actionModalUser}
            dataModalUserUpdate={dataModalUserUpdate}
        /> */}
        </>
    );
}

export default Users;