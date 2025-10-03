import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import axios from '../../customize/axios'
import { getUserAccount } from '../../services/userServices'

const initialState = {
    isLoading: false,
    isAuthenticated: false,
    token: "",
    account: {}, //data cua user,
    userData: {}
}

export const fetchUserAccount = createAsyncThunk(
    'admin/fetchUserAccount',
    async (_, { rejectWithValue }) => { //Đây là tham số đầu tiên của asyncThunk, thường là arg (đối số truyền vào khi dispatch). Ở đây ta không cần truyền gì, nên đặt _ để bỏ qua nó.
        try {
            let response = await getUserAccount()
            // console.log('response: ', response.EC);
            if (response && response.EC === 1) {
                let groupWithRoles = response.DT.groupWithRoles
                let userData = response.DT
                let token = response.DT.access_token
                let data = {
                    isAuthenticated: true,
                    token: token,
                    account: { groupWithRoles },
                    userData: userData,
                    isLoading: false
                }
                // console.log('userData in server: ', userData);
                // console.log('data in context: ', data);
                return data
            }
            else {   //ko co nguoi dung
                return rejectWithValue({ isAuthenticated: false, isLoading: false });
            }
        } catch (error) {
            return rejectWithValue({ isAuthenticated: false, isLoading: false });
        }
    }
)

export const userSlice = createSlice({
    name: 'admin',
    initialState,
    reducers: {
        login: (state, action) => {
            state.isAuthenticated = true
            state.token = action.payload.token
            state.account = action.payload.account
            state.userData = action.payload.userData
            state.isLoading = false
        },
        logout: (state) => {
            return initialState; // Reset state về mặc định khi logout
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchUserAccount.pending, (state, action) => {
                state.isLoading = true
                state.isAuthenticated = false
            })
            .addCase(fetchUserAccount.fulfilled, (state, action) => {
                state.isAuthenticated = action.payload.isAuthenticated
                state.token = action.payload.token
                state.account = action.payload.account
                state.userData = action.payload.userData
                state.isLoading = false
            })
            .addCase(fetchUserAccount.rejected, (state, action) => {
                state.isLoading = false
                state.isAuthenticated = false
            })
    }
})
export const { login, logout } = userSlice.actions
export default userSlice.reducer