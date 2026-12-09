import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit'; //createAsyncThunk API request handle karta hai
//createSlice Redux state manage karta hai. aur reducers banane ke liye 
import { ticketsService } from '@/lib/api'; //backend API call karne ke liye.
import type { ITicket } from '@/types';//ticket interface ko import kiya hai
import type { RootState } from './index';//redux store ke root state ko import kiya hai

interface TicketsState { //redux state ke liye interface define kiya hai
  //kya kya store hoga redux mai
  items: ITicket[]; //all tickets ko store karega
  loading: boolean;
  error: string | null;
}
//initial state define kiya hai
const initialState: TicketsState = {
  items: [],
  loading: false,
  error: null,
};

//if any error occurs during async operations, we can use this function to extract a meaningful error message
function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

//actual async thunks for fetching, creating, replying to, and closing tickets
//actual api calls handling

export const fetchTickets = createAsyncThunk(
  'tickets/fetchTickets',
  async (_, { rejectWithValue }) => {
    try {
      const response = await ticketsService.list();
      if (!response.success || !Array.isArray(response.data)) {
        throw new Error(response.message || 'Failed to load support tickets.');
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to load support tickets.'));
    }
  }
);

export const createTicket = createAsyncThunk(
  'tickets/createTicket', //action type prefix for the thunk managing  the lifecycle of the async operation
  async (
    payload: { orderId: string; issue: string; message: string }, //data jo dispatch ke time pass hoga
    { rejectWithValue } //rejectWithValue Redux Toolkit ka function hai.
//Iska kaam hai apna custom error message rejected action ko dena.
  ) => {
    try {
      const response = await ticketsService.create(payload); // ab thunk service ke through api call karega aur ticket create karega
      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to create the support ticket.');
      }
      return response.data;//Success hua toh ticket data fulfilled action ke payload mein chala jaata hai
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to create the support ticket.'));
    }
  }
);

export const replyToTicket = createAsyncThunk(
  'tickets/replyToTicket',
  async (
    payload: { ticketId: string; message: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await ticketsService.reply(payload.ticketId, payload.message);
      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to add the reply.');
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to add the reply.'));
    }
  }
);

export const closeTicket = createAsyncThunk(
  'tickets/closeTicket',
  async (ticketId: string, { rejectWithValue }) => {
    try {
      const response = await ticketsService.close(ticketId);
      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to close the support ticket.');
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to close the support ticket.'));
    }
  }
);

//createSlice ticket feature ki Redux state manage karta hai.
const ticketsSlice = createSlice({
  name: 'tickets',
  initialState,
  reducers: { //Normal synchronous actions
    clearTicketsError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {//Thunk ke pending, fulfilled, rejected actions handle karna
    builder
      .addCase(fetchTickets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTickets.fulfilled, (state, action: PayloadAction<ITicket[]>) => {
        state.loading = false;
        state.items = action.payload; //backend se aayi hui tickets ko state mai store karenge
      })
      .addCase(fetchTickets.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || action.error.message || 'Failed to load tickets.');
      })
      .addCase(createTicket.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createTicket.fulfilled, (state, action: PayloadAction<ITicket>) => {
        state.loading = false;
        state.items = [action.payload, ...state.items.filter((ticket) => ticket._id !== action.payload._id)];
      })
      .addCase(createTicket.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || action.error.message || 'Failed to create ticket.');
      })
      .addCase(replyToTicket.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(replyToTicket.fulfilled, (state, action: PayloadAction<ITicket>) => {
        state.loading = false;
        state.items = state.items.map((ticket) =>
          ticket._id === action.payload._id ? action.payload : ticket
        );
      })
      .addCase(replyToTicket.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || action.error.message || 'Failed to add reply.');
      })
      .addCase(closeTicket.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(closeTicket.fulfilled, (state, action: PayloadAction<ITicket>) => {
        state.loading = false;
        state.items = state.items.map((ticket) =>
          ticket._id === action.payload._id ? action.payload : ticket
        );
      })
      .addCase(closeTicket.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || action.error.message || 'Failed to close ticket.');
      });
  },
});

export const { clearTicketsError } = ticketsSlice.actions;

export const selectAllTickets = (state: RootState) => state.tickets.items;
export const selectMyTickets = (state: RootState) => {
  const userId = state.auth.user?.id;
  return userId ? state.tickets.items.filter((ticket) => ticket.userId === userId) : [];
};

export default ticketsSlice.reducer;
