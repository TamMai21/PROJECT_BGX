
import Footer from '../../components/Footer/Footer'
import React, { useContext, useEffect } from 'react';
import { toast } from 'react-toastify';
import { UserContext } from '../../context/UserContext';


const HomepageNotLogged = (props) => {


    /* REDUX */
    // const dispatch = useDispatch()
    // const whoIsLogging = useSelector(state=>state.user.whoIsLogging)
    // const message = useSelector(state=>state.user.message)
    // const isError = useSelector(state=>state.user.isError)
    // const access_token = useSelector(state=>state.user.token)


    // const {user, loginContext} = useContext(UserContext)
    // const history = useHistory()
    // const access_token = user.token

    // useEffect(()=>{
    //     /* REDUX */
    //     // if(access_token){
    //     //     console.log('data from redux. Access_token: ', access_token, '\nwhoIsLogging: ', whoIsLogging, '\nmeesage: ', message, '\nisError: ', isError);
    //     //     console.log('got token');
    //     //     localStorage.setItem('jwt', access_token)
    //     //     toast.success(message)
    //     //     console.log('now url is: ', window.location.pathname);
    //     // }
    //     // else{
    //     //     console.log('no token');
    //     //     // toast.error(message);
    //     //     dispatch(notLoggedIn())   
    //     // }
    //     console.log('component HomepageNotLogged run useEffect. check isAuthenticated: ', user.isAuthenticated, 'check who is Logging: ', user.whoIsLogging);
    //     if(user && user.isAuthenticated && user.token){
    //         if(user.whoIsLogging === 'user' || user.whoIsLogging === 'employee')
    //             history.push('/user/homepage')
    //         if(user.whoIsLogging === 'admin')
    //             history.push('/admin/homepage')
    //     }
    // }, [access_token])

    return (
        <>
            {/* <Header
                isLoggedin = {false}
                isAuthenticated = {false}
                whoIsLogging = {'user'}
            /> */}
            {/* {access_token ? 
                <NavUser/>
                :
                <></>
            } */}
            USER HOMEPAGE not logged
            {/* <Footer /> */}
        </>
    );
}

export default HomepageNotLogged;