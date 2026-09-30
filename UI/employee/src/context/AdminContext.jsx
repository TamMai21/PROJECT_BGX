import React, { useState, useEffect } from "react"
import { getUserAccount } from "../services/userServices"
//import { useLocation } from "react-router-dom/cjs/react-router-dom"

const AdminContext = React.createContext(null)

const AdminProvider = ({ children }) => {

    // const location = useLocation()
    const adminDefault = {
        isLoading: true,
        isAuthenticated: false,
        token: "",
        account: {}, //data cua user,
        adminData: {}
    }
    const [admin, setAdmin] = useState(adminDefault)

    const loginContext = (adminData) => {
        setAdmin({ ...adminData, isLoading: false })
    }

    const logoutContext = () => {
        setAdmin({ ...adminDefault, isLoading: false })
    }

    const fetchAdmin = async () => {
        try {
            let response = await getUserAccount()
            console.log('run into admin context, response: ', response?.EC, '.\nresponse.data: ', response);
            if (response && response.EC === 1) {
                let adminCode = response.DT.userCode
                let groupWithRoles = response.DT.groupWithRoles
                let adminData = { ...response.DT.userData, adminCode }
                let token = response.DT.access_token
                let data = {
                    isAuthenticated: true,
                    token: token,
                    account: { groupWithRoles },
                    adminData: adminData,
                    isLoading: false
                }
                setAdmin(data)
            } else {
                setAdmin({ ...adminDefault, isLoading: false })
            }
        } catch (err) {
            console.log('Error fetching admin account on refresh:', err)
            setAdmin({ ...adminDefault, isLoading: false })
        }
    }

    useEffect(() => {
        // if(window.location.pathname !== '/' && window.location.pathname !== '/login'){
        //     fetchUser()
        // }
        // else{
        //     setUser({...user, isLoading: false})
        // }
        fetchAdmin()
    }, [])

    return (
        <AdminContext.Provider value={{ admin, loginContext, logoutContext }}>
            {children}
        </AdminContext.Provider>
    )
}

export { AdminContext, AdminProvider }