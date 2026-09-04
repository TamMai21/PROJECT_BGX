import { useContext, useEffect, useState } from 'react';
import './App.scss';
import NavHeader from './components/Header/NavHeader';
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer, Bounce } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css'
import _ from "lodash"  //import toàn bộ thư viện lodash, có thể truy xuất bằng vd: _.array, ...
import AppRoute from './routes/AppRoute';
import { Watch } from 'react-loader-spinner';
import { UserContext } from './context/UserContext';
import { useDispatch, useSelector } from 'react-redux';
import Footer from './components/Footer/Footer';
import { fetchUserAccount } from './redux/slice/userSlice';
import AIChatBox from './components/AIChat/AIChatBox';


function App() {
  const [account, setAccount] = useState({})
  useEffect(() => {
    let session = sessionStorage.getItem('account')
    if (session) {
      setAccount(JSON.parse(session))
    }
  }, [])

  // const { user } = useContext(UserContext)

  const dispatch = useDispatch()


  useEffect(() => {
    dispatch(fetchUserAccount())
  }, [])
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
          <div>Đang tải...</div>
        </div>
        :
        <>
          <div className='app-header'>
            <NavHeader />
          </div>
          <div className='app-container'>
            <AppRoute />
          </div>
          <Footer />
          <AIChatBox />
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
