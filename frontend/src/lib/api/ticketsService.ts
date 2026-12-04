import api from './client';
import { API_ENDPOINTS } from './endpoints';
import type {
  CreateTicketPayload,
  TicketListResponse,
  TicketResponse,
} from './types';

export const ticketsService = {
  async list(): Promise<TicketListResponse> {
    const { data } = await api.get<TicketListResponse>(API_ENDPOINTS.tickets.root);
    return data;
  },

  async create(payload: CreateTicketPayload): Promise<TicketResponse> {
    const { data } = await api.post<TicketResponse>(API_ENDPOINTS.tickets.root, payload);
    return data;
  },

  async reply(ticketId: string, message: string): Promise<TicketResponse> {
    const { data } = await api.post<TicketResponse>(
      API_ENDPOINTS.tickets.reply(ticketId),
      { message }
    );
    return data;
  },

  async close(ticketId: string): Promise<TicketResponse> {
    const { data } = await api.patch<TicketResponse>(
      API_ENDPOINTS.tickets.close(ticketId)
    );
    return data;
  },
};
