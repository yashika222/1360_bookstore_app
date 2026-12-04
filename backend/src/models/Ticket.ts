import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ITicketReply {
  senderId: string;
  senderRole: 'customer' | 'admin';
  message: string;
  createdAt: Date;
}

export interface ITicketDocument extends Document {
  userId: string;
  customerName: string;
  customerEmail: string;
  orderId: string;
  issue: string;
  message: string;
  status: 'open' | 'closed';
  replies: ITicketReply[];
  closedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TicketReplySchema = new Schema<ITicketReply>(
  {
    senderId: { type: String, required: true, index: true },
    senderRole: { type: String, enum: ['customer', 'admin'], required: true },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const TicketSchema = new Schema<ITicketDocument>(
  {
    userId: { type: String, required: true, index: true },
    customerName: { type: String, required: true, trim: true, maxlength: 60 },
    customerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    orderId: { type: String, trim: true, default: '' },
    issue: {
      type: String,
      required: true,
      trim: true,
      enum: ['Order Issue', 'Payment Issue', 'Delivery Issue', 'Book Information', 'Account Issue', 'Other'],
    },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    status: { type: String, enum: ['open', 'closed'], default: 'open', index: true },
    replies: { type: [TicketReplySchema], default: [] },
    closedAt: { type: Date },
  },
  { timestamps: true }
);

TicketSchema.index({ userId: 1, createdAt: -1 });
TicketSchema.index({ status: 1, createdAt: -1 });

const Ticket: Model<ITicketDocument> =
  mongoose.models.Ticket || mongoose.model<ITicketDocument>('Ticket', TicketSchema);

export default Ticket;
