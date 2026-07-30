import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import axios from '../../customize/axios'
import { getUserAccount, updateUserBalance, getAllParkingLots, getAllTicketUser } from '../../services/userServices'

const initialState = {
    isLoading: false,
    isAuthenticated: false,
    token: "",
    account: {},
    userData: {},
    parkingLots: [],
    tickets: [],
    parkingLoading: false,
    parkingError: null,
    lastParkingFetch: null,
    cacheTimeout: 5 * 60 * 1000,
    unreadNotificationCount: 0,
}

export const fetchUserAccount = createAsyncThunk(
    'user/fetchUserAccount',
    async (_, { rejectWithValue }) => {
        try {
            let response = await getUserAccount()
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
                return data
            }
            else {
                return rejectWithValue({ isAuthenticated: false, isLoading: false });
            }
        } catch (error) {
            return rejectWithValue({ isAuthenticated: false, isLoading: false });
        }
    }
)

export const updateBalance = createAsyncThunk(
    'user/updateBalance',
    async ({ ewalletId, amount }, { rejectWithValue }) => {
        try {
            const response = await updateUserBalance(ewalletId, amount);
            if (response && response.EC === 1) {
                return response.DT;
            } else {
                return rejectWithValue('Không thể cập nhật số dư');
            }
        } catch (error) {
            return rejectWithValue('Lỗi khi cập nhật số dư');
        }
    }
)

// Thêm async thunk cho parking lots
export const fetchParkingLots = createAsyncThunk(
    'user/fetchParkingLots',
    async (_, { rejectWithValue }) => {
        try {
            const response = await getAllParkingLots();
            if (response && +response.EC === 1) {
                return response.DT || [];
            }
            return rejectWithValue('Failed to fetch parking lots');
        } catch (error) {
            return rejectWithValue(error.message);
        }
    }
)

// Thêm async thunk cho user tickets
export const fetchUserTickets = createAsyncThunk(
    'user/fetchUserTickets',
    async (user, { rejectWithValue }) => {
        try {
            const response = await getAllTicketUser(user);
            if (response && Array.isArray(response.DT)) {
                return response.DT;
            }
            return rejectWithValue('Failed to fetch tickets');
        } catch (error) {
            return rejectWithValue(error.message);
        }
    }
)

// Thêm thunk để fetch cả 2 cùng lúc
export const fetchParkingData = createAsyncThunk(
    'user/fetchParkingData',
    async (user, { dispatch, getState, rejectWithValue }) => {
        try {
            // KIỂM TRA isAuthenticated từ state
            const state = getState();
            if (!state.user.isAuthenticated) {
                return rejectWithValue('User not authenticated');
            }

            const [lotsResult, ticketsResult] = await Promise.allSettled([
                dispatch(fetchParkingLots()).unwrap(),
                dispatch(fetchUserTickets(user)).unwrap(),
            ]);

            return {
                parkingLots: lotsResult.status === 'fulfilled' ? lotsResult.value : [],
                tickets: ticketsResult.status === 'fulfilled' ? ticketsResult.value : [],
            };
        } catch (error) {
            return rejectWithValue(error.message);
        }
    }
)

export const userSlice = createSlice({
    name: 'user',
    initialState,
    reducers: {
        login: (state, action) => {
            state.isAuthenticated = true
            state.token = action.payload.token
            state.account = action.payload.account
            state.userData = action.payload
            state.isLoading = false
        },
        logout: (state) => {
            return initialState; // Reset state về mặc định khi logout
        },
        clearParkingCache: (state) => {
            state.parkingLots = [];
            state.tickets = [];
            state.lastParkingFetch = null;
        },
        setUnreadNotificationCount: (state, action) => {
            state.unreadNotificationCount = action.payload;
        },
        decrementUnreadNotificationCount: (state) => {
            if (state.unreadNotificationCount > 0) {
                state.unreadNotificationCount -= 1;
            }
        },
        // Force reset parkingLoading khi bị kẹt
        resetParkingLoading: (state) => {
            state.parkingLoading = false;
        }
    },
    extraReducers: (builder) => {
        builder
            // User Account
            .addCase(fetchUserAccount.pending, (state, action) => {
                state.isLoading = true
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
            // Update Balance
            .addCase(updateBalance.fulfilled, (state, action) => {
                const amount = action.meta.arg.amount;
                if (typeof state.userData.userData.balance === 'number') {
                    state.userData.userData.balance += parseInt(amount);
                } else {
                    state.userData.userData.balance = parseInt(amount);
                }
            })
            .addCase(updateBalance.rejected, (state, action) => {
                console.error(action.payload);
            })
            // Parking Lots
            .addCase(fetchParkingLots.pending, (state) => {
                state.parkingLoading = true;
                state.parkingError = null;
            })
            .addCase(fetchParkingLots.fulfilled, (state, action) => {
                state.parkingLoading = false;
                state.parkingLots = action.payload;
                state.lastParkingFetch = Date.now();
            })
            .addCase(fetchParkingLots.rejected, (state, action) => {
                state.parkingLoading = false;
                state.parkingError = action.payload;
            })
            // User Tickets
            .addCase(fetchUserTickets.pending, (state) => {
                state.parkingLoading = true;
                state.parkingError = null;
            })
            .addCase(fetchUserTickets.fulfilled, (state, action) => {
                state.parkingLoading = false;
                state.tickets = action.payload;
                state.lastParkingFetch = Date.now();
            })
            .addCase(fetchUserTickets.rejected, (state, action) => {
                state.parkingLoading = false;
                state.parkingError = action.payload;
            })
            // Fetch Parking Data (combined)
            .addCase(fetchParkingData.pending, (state) => {
                state.parkingLoading = true;
                state.parkingError = null;
            })
            .addCase(fetchParkingData.fulfilled, (state, action) => {
                state.parkingLoading = false;
                state.parkingLots = action.payload.parkingLots;
                state.tickets = action.payload.tickets;
                state.lastParkingFetch = Date.now();
            })
            .addCase(fetchParkingData.rejected, (state, action) => {
                state.parkingLoading = false;
                state.parkingError = action.payload;
            })
    }
})

export const { login, logout, clearParkingCache, setUnreadNotificationCount, decrementUnreadNotificationCount, resetParkingLoading } = userSlice.actions
export default userSlice.reducer