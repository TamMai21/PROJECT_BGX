
import Footer from '../../components/Footer/Footer'
import './UserHomepage.scss'
import React, { useContext, useEffect } from 'react';
import { UserContext } from '../../context/UserContext';
import { useSelector } from 'react-redux';



const UserHompage = (props) => {


    /* REDUX */
    // const dispatch = useDispatch()
    // const whoIsLogging = useSelector(state=>state.user.whoIsLogging)
    // const message = useSelector(state=>state.user.message)
    // const isError = useSelector(state=>state.user.isError)
    // const access_token = useSelector(state=>state.user.token)



    // const { user } = useContext(UserContext)
    const user = useSelector(state => state.user)

    useEffect(() => {
        // console.log('component userhompage run useEffect. check usercontext: ', user);
    }, [user])

    return (
        <>

            {/* {access_token ? 
                <NavUser/>
                :
                <></>
            } */}
            {/* {user.isAuthenticated === true ?
                (
                    <>
                        {console.log('check user in userHomepage: ', user.userData.groupWithRoles.name)}
                        <NavUser whoIsLogging = { user.userData.groupWithRoles.name} />
                    </>
                )
                :
                <>

                </>
            } */}
            {/* <Footer /> */}
        </>
    );
}

export default UserHompage;