'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Drawer,
  Form,
  Input,
  Modal,
  Segmented,
  Spin,
  Tag,
  message,
} from 'antd';
import { CloseCircleOutlined, CustomerServiceOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { closeTicket, fetchTickets, replyToTicket, selectAllTickets } from '@/store/ticketsSlice';
import type { ITicket } from '@/types';

function formatDate(value?: string): string {
  if (!value) return 'Recently';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleString();
}

export default function AdminSupportTicketsPage() {
  const dispatch = useAppDispatch();
  const [replyForm] = Form.useForm();
  const [filter, setFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { loading, error } = useAppSelector((state) => state.tickets);
  const tickets = useAppSelector(selectAllTickets);

  useEffect(() => {
    void dispatch(fetchTickets());
  }, [dispatch]);

  const filteredTickets = useMemo(
    () => filter === 'all' ? tickets : tickets.filter((ticket) => ticket.status === filter),
    [tickets, filter]
  );
  const selected = tickets.find((ticket) => ticket._id === selectedId) || null;

  const submitReply = async (values: { message: string }) => {
    if (!selected) return;
    const result = await dispatch(replyToTicket({
      ticketId: selected._id,
      message: values.message.trim(),
    }));
    if (replyToTicket.fulfilled.match(result)) {
      message.success('Reply sent to the customer.');
      replyForm.resetFields();
    } else if (replyToTicket.rejected.match(result)) {
      message.error(String(result.payload || 'Unable to send the reply.'));
    }
  };

  const confirmClose = (ticket: ITicket) => {
    Modal.confirm({
      title: 'Close this support ticket?',
      content: 'The customer will see the ticket as closed. It cannot receive further replies.',
      okText: 'Close Ticket',
      okButtonProps: { danger: true },
      onOk: async () => {
        const result = await dispatch(closeTicket(ticket._id));
        if (closeTicket.fulfilled.match(result)) {
          message.success('Ticket closed.');
          setSelectedId(ticket._id);
        } else if (closeTicket.rejected.match(result)) {
          message.error(String(result.payload || 'Unable to close the ticket.'));
        }
      },
    });
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#a03037]">Administration</p>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">Support Tickets</h1>
        </div>
        <Segmented
          value={filter}
          onChange={(value) => setFilter(value as 'all' | 'open' | 'closed')}
          options={[
            { label: `All (${tickets.length})`, value: 'all' },
            { label: `Open (${tickets.filter((ticket) => ticket.status === 'open').length})`, value: 'open' },
            { label: `Closed (${tickets.filter((ticket) => ticket.status === 'closed').length})`, value: 'closed' },
          ]}
        />
      </div>

      {error && (
        <Alert
          className="mb-5"
          type="error"
          showIcon
          message={error}
          action={<Button size="small" onClick={() => void dispatch(fetchTickets())}>Retry</Button>}
        />
      )}

      {loading && tickets.length === 0 ? (
        <div className="py-20 text-center"><Spin size="large" /></div>
      ) : filteredTickets.length === 0 ? (
        <Card className="rounded-2xl text-center">
          <CustomerServiceOutlined className="mb-3 text-4xl text-gray-300" />
          <p className="text-gray-500">No tickets match this filter.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTickets.map((ticket) => (
            <Card
              key={ticket._id}
              hoverable
              className="rounded-2xl border border-gray-200/80"
              onClick={() => setSelectedId(ticket._id)}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <Tag color={ticket.status === 'open' ? 'green' : 'default'}>
                  {ticket.status === 'open' ? 'Open' : 'Closed'}
                </Tag>
                <span className="text-xs text-gray-400">{formatDate(ticket.createdAt)}</span>
              </div>
              <h2 className="text-base font-bold text-gray-900">{ticket.issue}</h2>
              <p className="mt-1 text-sm font-medium text-gray-700">{ticket.customerName}</p>
              <p className="text-xs text-gray-500">{ticket.customerEmail}</p>
              {ticket.orderId && <p className="mt-2 text-xs text-gray-500">Order: {ticket.orderId}</p>}
              <p className="mt-3 line-clamp-3 text-sm text-gray-600">{ticket.message}</p>
              <Button type="link" className="mt-2 px-0">Open conversation</Button>
            </Card>
          ))}
        </div>
      )}

      <Drawer
        title={selected ? `${selected.issue} — ${selected.status === 'open' ? 'Open' : 'Closed'}` : 'Ticket'}
        open={!!selected}
        onClose={() => setSelectedId(null)}
        width={520}
      >
        {selected && (
          <div className="space-y-5">
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="font-semibold">{selected.customerName}</p>
              <p className="text-sm text-gray-500">{selected.customerEmail}</p>
              <p className="mt-2 text-xs text-gray-500">Created {formatDate(selected.createdAt)}</p>
              {selected.orderId && <p className="mt-1 text-xs text-gray-500">Order ID: {selected.orderId}</p>}
              <div className="mt-4 border-t pt-4">
                <p className="mb-1 text-xs font-semibold text-gray-500">Original message</p>
                <p className="whitespace-pre-wrap text-sm">{selected.message}</p>
              </div>
            </div>

            <div className="space-y-3">
              {selected.replies.map((reply) => (
                <div key={reply._id || `${reply.senderId}-${reply.createdAt}`} className="rounded-lg border border-violet-100 bg-violet-50 p-4">
                  <p className="mb-1 text-xs font-semibold text-violet-700">
                    {reply.senderRole === 'admin' ? 'BookStore Support' : 'Customer'} · {formatDate(reply.createdAt)}
                  </p>
                  <p className="whitespace-pre-wrap text-sm">{reply.message}</p>
                </div>
              ))}
              {selected.replies.length === 0 && (
                <p className="text-sm text-gray-400">No admin replies yet.</p>
              )}
            </div>

            {selected.status === 'open' ? (
              <>
                <Form form={replyForm} layout="vertical" onFinish={submitReply}>
                  <Form.Item
                    name="message"
                    label="Reply to customer"
                    rules={[
                      { required: true, message: 'Reply message is required.' },
                      { max: 5000, message: 'Reply cannot exceed 5000 characters.' },
                    ]}
                  >
                    <Input.TextArea rows={5} maxLength={5000} showCount placeholder="Write a solution or response..." />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" loading={loading} className="bg-violet-600">
                    Send Reply
                  </Button>
                </Form>
                <Button danger icon={<CloseCircleOutlined />} onClick={() => confirmClose(selected)}>
                  Close Ticket
                </Button>
              </>
            ) : (
              <Alert
                type="info"
                showIcon
                message="This ticket is closed"
                description={selected.closedAt ? `Closed ${formatDate(selected.closedAt)}` : 'No further replies are accepted.'}
              />
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
