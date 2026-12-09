'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import {
  Alert,
  Button,
  Card,
  Collapse,
  Form,
  Input,
  Select,
  Spin,
  Tag,
  message,
} from 'antd';

import { CustomerServiceOutlined, LockOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { createTicket, fetchTickets, selectMyTickets } from '@/store/ticketsSlice';

const ISSUE_OPTIONS = [
  'Order Issue',
  'Payment Issue',
  'Delivery Issue',
  'Book Information',
  'Account Issue',
  'Other',
];

function formatDate(value?: string): string {
  if (!value) return 'Recently';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleString();
}

export default function CustomerTicketsPage() {
  const dispatch = useAppDispatch();
  const [form] = Form.useForm();
  const { isAuthenticated, loading: authLoading } = useAppSelector((state) => state.auth);
  const { loading, error } = useAppSelector((state) => state.tickets);
  const tickets = useAppSelector(selectMyTickets);

//page ke load hote hi execute hoga 
  useEffect(() => {
    if (!authLoading && isAuthenticated) { 
      void dispatch(fetchTickets());  
    }
  }, [authLoading, isAuthenticated, dispatch]);


  const submitTicket = async (values: { orderId?: string; issue: string; message: string }) => {//values = customer ke form se aayenge
    const result = await dispatch(createTicket({ //createTicket action ko dispatch karenge jo ki ticket create karega // thunk hai ye 
      orderId: values.orderId?.trim() || '',
      issue: values.issue,
      message: values.message.trim(),
    }));
    if (createTicket.fulfilled.match(result)) {//status checks if ticket creation was successful
      message.success('Your support ticket was submitted.');
      form.resetFields();
    } else if (createTicket.rejected.match(result)) {
      message.error(String(result.payload || 'Unable to create the support ticket.'));
    }
  };

  if (authLoading) { 
     return ( 
      <div className="mx-auto max-w-6xl px-4 py-24 text-center">
        <Spin size="large" tip="Checking your session..." />
      </div>
    );
  }


  if (!isAuthenticated) { // agr user authenticated nahi hai to ye sign in page show karega //link ke through user ko login page pe redirect karega
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-gray-200/80 bg-white p-10 shadow-sm">
          <LockOutlined className="text-3xl text-[#a03037]" />
          <h1 className="mt-4 text-2xl font-bold">Sign in to view support tickets</h1>
          <Link href="/login?redirectTo=%2Ftickets">
            <Button type="primary" className="mt-5 bg-[#a03037]">Go to Sign In</Button> 
          </Link>
        </div>
      </div>
    );
  }

  //ab iske andr hamara main form aur tickets list show hoga
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#a03037]">Help Center</p>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">Support Tickets</h1>
        <p className="mt-2 text-sm text-gray-500">Create a ticket and follow the conversation with our support team.</p>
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

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit rounded-2xl border border-gray-200/80" title="Create a Ticket">
          <Form form={form} layout="vertical" onFinish={submitTicket}>
            <Form.Item name="orderId" label="Order ID (optional)">
              <Input placeholder="ORD-..." maxLength={100} />
            </Form.Item>
            <Form.Item
              name="issue"
              label="Issue category"
              rules={[{ required: true, message: 'Please select an issue category.' }]}
            >
              <Select placeholder="Select a category" options={ISSUE_OPTIONS.map((value) => ({ value, label: value }))} />
            </Form.Item>
            <Form.Item
              name="message"
              label="Detailed message"
              rules={[
                { required: true, message: 'Please describe the issue.' },
                { min: 10, message: 'Please enter at least 10 characters.' },
                { max: 5000, message: 'Message cannot exceed 5000 characters.' },
              ]}
            >
              <Input.TextArea rows={6} maxLength={5000} showCount placeholder="Explain what happened..." />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block className="bg-[#a03037]">
              Submit Ticket
            </Button>
          </Form>
        </Card>

        <Card className="rounded-2xl border border-gray-200/80" title={`My Tickets (${tickets.length})`}>
          {loading && tickets.length === 0 ? (
            <div className="py-16 text-center"><Spin /></div>
          ) : tickets.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <CustomerServiceOutlined className="mb-3 text-4xl" />
              <p>You have not created any support tickets yet.</p>
            </div>
          ) : (
            <Collapse
              accordion //accordion mode ensures only one ticket is expanded at a time
              items={tickets.map((ticket) => ({
                key: ticket._id,
                label: (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{ticket.issue}</span>
                    <Tag color={ticket.status === 'open' ? 'green' : 'default'}>
                      {ticket.status === 'open' ? 'Open' : 'Closed'}
                    </Tag>
                  </div>
                ),
                children: ( // children property contains the content that will be displayed when the ticket is expanded
                  <div className="space-y-4">
                    <div className="text-xs text-gray-500">
                      <span>Created {formatDate(ticket.createdAt)}</span>
                      {ticket.orderId && <span className="ml-3">Order: {ticket.orderId}</span>}
                    </div>
                    <div className="rounded-lg bg-gray-50 p-4">
                      <p className="mb-1 text-xs font-semibold text-gray-500">Your message</p>
                      <p className="whitespace-pre-wrap text-sm">{ticket.message}</p>
                    </div>
                    {ticket.replies.length === 0 ? (
                      <p className="text-sm text-gray-400">No replies yet.</p>
                    ) : (
                      ticket.replies.map((reply) => (
                        <div key={reply._id || `${reply.senderId}-${reply.createdAt}`} className="rounded-lg border border-violet-100 bg-violet-50 p-4">
                          <p className="mb-1 text-xs font-semibold text-violet-700">
                            {reply.senderRole === 'admin' ? 'BookStore Support' : 'You'} · {formatDate(reply.createdAt)}
                          </p>
                          <p className="whitespace-pre-wrap text-sm">{reply.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                ),
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
