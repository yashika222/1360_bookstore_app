import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Ticket from '@/models/Ticket';
import { getCurrentUserFromRequest } from '@/lib/auth';
import logger from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Please log in to reply to support tickets.' },
        { status: 401 }
      );
    }
    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Only administrators can reply to support tickets.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message) {
      return NextResponse.json(
        { success: false, message: 'Reply message is required.' },
        { status: 400 }
      );
    }
    if (message.length > 5000) {
      return NextResponse.json(
        { success: false, message: 'Reply cannot exceed 5000 characters.' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const ticket = await Ticket.findById(params.id);
    if (!ticket) {
      return NextResponse.json(
        { success: false, message: 'Support ticket not found.' },
        { status: 404 }
      );
    }
    if (ticket.status === 'closed') {
      return NextResponse.json(
        { success: false, message: 'Closed tickets cannot receive replies.' },
        { status: 409 }
      );
    }

    ticket.replies.push({
      senderId: user.userId,
      senderRole: 'admin',
      message,
      createdAt: new Date(),
    });
    await ticket.save();

    return NextResponse.json(
      { success: true, message: 'Reply added.', data: ticket }
    );
  } catch (error) {
    logger.error(`Ticket reply failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: 'Invalid request body.' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: 'Unable to add the reply.' },
      { status: 500 }
    );
  }
}
