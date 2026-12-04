import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Ticket from '@/models/Ticket';
import { getCurrentUserFromRequest } from '@/lib/auth';
import logger from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Please log in to close support tickets.' },
        { status: 401 }
      );
    }
    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Only administrators can close support tickets.' },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const ticket = await Ticket.findByIdAndUpdate(
      params.id,
      { $set: { status: 'closed', closedAt: new Date() } },
      { new: true, runValidators: true }
    );
    if (!ticket) {
      return NextResponse.json(
        { success: false, message: 'Support ticket not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Support ticket closed.', data: ticket }
    );
  } catch (error) {
    logger.error(`Ticket close failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return NextResponse.json(
      { success: false, message: 'Unable to close the support ticket.' },
      { status: 500 }
    );
  }
}
