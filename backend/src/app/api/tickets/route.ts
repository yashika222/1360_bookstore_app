import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Ticket from '@/models/Ticket';
import Order from '@/models/Order';
import { getCurrentUserFromRequest } from '@/lib/auth';
import logger from '@/lib/logger';

export const dynamic = 'force-dynamic';

const ISSUE_CATEGORIES = [
  'Order Issue',
  'Payment Issue',
  'Delivery Issue',
  'Book Information',
  'Account Issue',
  'Other',
] as const;

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Please log in to view support tickets.' },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const query = user.role === 'admin' ? {} : { userId: user.userId };
    const tickets = await Ticket.find(query).sort({ createdAt: -1 });
    return NextResponse.json({ success: true, count: tickets.length, data: tickets });
  } catch (error) {
    logger.error(`Ticket list failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return NextResponse.json(
      { success: false, message: 'Unable to load support tickets right now.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Please log in to create a support ticket.' },
        { status: 401 }
      );
    }
    if (user.role !== 'customer') {
      return NextResponse.json(
        { success: false, message: 'Only customers can create support tickets.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const orderId = typeof body?.orderId === 'string' ? body.orderId.trim() : '';
    const issue = typeof body?.issue === 'string' ? body.issue.trim() : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!issue || !message) {
      return NextResponse.json(
        { success: false, message: 'Issue category and message are required.' },
        { status: 400 }
      );
    }
    if (!ISSUE_CATEGORIES.includes(issue as (typeof ISSUE_CATEGORIES)[number])) {
      return NextResponse.json(
        { success: false, message: 'Please select a valid issue category.' },
        { status: 400 }
      );
    }
    if (message.length < 10) {
      return NextResponse.json(
        { success: false, message: 'Please provide at least 10 characters describing the issue.' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    if (orderId) {
      const order = await Order.findOne({ orderId, userId: user.userId }).select('_id');
      if (!order) {
        return NextResponse.json(
          { success: false, message: 'The order ID is not associated with your account.' },
          { status: 404 }
        );
      }
    }

    const ticket = await Ticket.create({
      userId: user.userId,
      customerName: user.name,
      customerEmail: user.email,
      orderId,
      issue,
      message,
      status: 'open',
      replies: [],
    });

    return NextResponse.json(
      { success: true, message: 'Support ticket created.', data: ticket },
      { status: 201 }
    );
  } catch (error) {
    logger.error(`Ticket creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: 'Invalid request body.' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: 'Unable to create the support ticket.' },
      { status: 500 }
    );
  }
}
