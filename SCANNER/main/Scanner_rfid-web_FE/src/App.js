import { useContext, useEffect, useState } from 'react';
import './App.css';
import NavHeader from './components/Header/NavHeader';
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer, Bounce } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css'
import _ from "lodash"
import AppRoute from './routes/AppRoute';
import { Watch } from 'react-loader-spinner';
import { UserContext } from './context/UserContext';
import { useDispatch, useSelector } from 'react-redux';
import Footer from './components/Footer/Footer';
import { fetchUserAccount } from './redux/slice/userSlice';


function App() {
  const [account, setAccount] = useState({})
  const dispatch = useDispatch()

  useEffect(() => {
    // Single Sign-On: Check if JWT token was passed in URL from localhost:3000
    const urlParams = new URLSearchParams(window.location.search);
    const tokenFromUrl = urlParams.get('token');
    if (tokenFromUrl) {
      localStorage.setItem('jwt', tokenFromUrl);
    }

    let session = sessionStorage.getItem('account')
    if (session) {
      setAccount(JSON.parse(session))
    }

    dispatch(fetchUserAccount())
  }, [dispatch])

  const user = useSelector(state => state.user)

  return (

    <BrowserRouter>
      {user && user.isLoading ?
        <div className='loading-container d-flex justify-content-center'>
          <Watch
            visible={true}
            height="80"
            width="80"
            radius="48"
            color="#000"
            ariaLabel="watch-loading"
            wrapperStyle={{}}
            wrapperClass=""
          />
          <div>Loading data...</div>
        </div>
        :
        <>
          <div className='app-header'>
            <NavHeader />
          </div>
          <div className='app-container'>
            <AppRoute />
          </div>
          {/* <Footer /> */}
        </>
      }

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        transition={Bounce}
      />
    </BrowserRouter>
  );
}

export default App;
