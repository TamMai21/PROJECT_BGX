import React, { useContext, useEffect } from 'react';
import Footer from '../../components/Footer/Footer'
import { AdminContext } from '../../context/AdminContext';
import { useDispatch, useSelector } from 'react-redux';

const AdminHomepage = (props) => {

    const admin = useSelector(state => state.admin)
    const dispatch = useDispatch()

    useEffect(() => {

    }, [admin])

    return (
        <>
            {/* <Footer/> */}
        </>
    );
}

export default AdminHomepage;