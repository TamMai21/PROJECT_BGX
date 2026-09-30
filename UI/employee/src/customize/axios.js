import axios from "axios";
import { toast } from "react-toastify";

const instance = axios.create({
    baseURL: import.meta.env.VITE_API_URL || ''
})

instance.defaults.withCredentials = true    //cho phép trao đổi cookie giữa client và server

instance.interceptors.request.use((config) => {
    const token = localStorage.getItem("jwt");
    if (token && token !== 'null' && token !== 'undefined') {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config
}, (error) => {
    return Promise.reject(error)
})

instance.interceptors.response.use((response)=>{
    //status 2xx
    return response.data
}, function (err){
    //status outside 2xx
    const status = err && err.response ? err.response.status : 500
    console.log('Status is: ', status)
    switch (status) {
        // authentication (token related issues)

        case 401: {
          if(window.location.pathname !== '/' && window.location.pathname !== '/admin/login'){
            toast.error('Vui lòng đăng nhập trước.')
          }
          //window.location.href = '/login'
          return err.response.data
        }
  
        // forbidden (permission related issues)
        case 403: {
          toast.error('Bạn không có quyền truy cập')
          console.log('unexpected eror 403')
          return Promise.reject(err);
        }
  
        // bad request
        case 400: {
          console.log('unexpected eror 400')
          return Promise.reject(err);
        }
  
        // not found
        case 404: {
            console.log('unexpected eror 404')
          return Promise.reject(err);
        }
  
        // conflict
        case 409: {
            console.log('unexpected eror 409')
          return Promise.reject(err);
        }
  
        // unprocessable
        case 422: {
            console.log('unexpected eror')
          return Promise.reject(err);
        }
  
        // generic api error (server related) unexpected
        default: {
          console.log('task failed successfully');
          console.log('unexpected eror', err.response)
          return Promise.reject(err);
        }
    }
})

export default instance
