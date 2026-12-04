import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ticketsService } from '@/lib/api';
import type { ITicket } from '@/types';
import type { RootState } from './index';

interface TicketsState {
  items: ITicket[];
  loading: boolean;
  error: string | null;
}

const initialState: TicketsState = {
  items: [],
  loading: false,
  error: null,
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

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
  'tickets/createTicket',
  async (
    payload: { orderId: string; issue: string; message: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await ticketsService.create(payload);
      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to create the support ticket.');
      }
      return response.data;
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

const ticketsSlice = createSlice({
  name: 'tickets',
  initialState,
  reducers: {
    clearTicketsError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTickets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTickets.fulfilled, (state, action: PayloadAction<ITicket[]>) => {
        state.loading = false;
        state.items = action.payload;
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
