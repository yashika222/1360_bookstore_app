import { describe, expect, it } from 'vitest';
import type { IOrder } from '@/types';
import { groupOrdersByDate } from '@/lib/orderDateGroups';

function makeOrder(orderId: string, createdAt?: string): IOrder {
  return {
    orderId,
    userEmail: 'customer@example.com',
    items: [],
    subtotal: 0,
    shippingFee: 0,
    total: 0,
    shippingAddress: {
      fullName: 'Customer',
      email: 'customer@example.com',
      phone: '',
      addressLine: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
    },
    status: 'pending',
    paymentMethod: 'card',
    createdAt,
  };
}

describe('groupOrdersByDate', () => {
  it('groups by local date and sorts groups and orders newest-first', () => {
    const now = new Date(2026, 11, 18, 12);
    const orders = [
      makeOrder('older', '2026-12-16T15:00:00'),
      makeOrder('today-early', '2026-12-18T08:00:00'),
      makeOrder('yesterday', '2026-12-17T17:00:00'),
      makeOrder('today-late', '2026-12-18T10:00:00'),
    ];

    expect(groupOrdersByDate(orders, now)).toEqual([
      {
        dateKey: '2026-12-18',
        heading: 'Today',
        orders: [orders[3], orders[1]],
      },
      {
        dateKey: '2026-12-17',
        heading: 'Yesterday',
        orders: [orders[2]],
      },
      {
        dateKey: '2026-12-16',
        heading: 'December 16, 2026',
        orders: [orders[0]],
      },
    ]);
  });

  it('returns no groups for no orders and retains undated orders in Recently', () => {
    expect(groupOrdersByDate([], new Date(2026, 11, 18))).toEqual([]);
    expect(
      groupOrdersByDate(
        [makeOrder('missing'), makeOrder('invalid', 'not-a-date')],
        new Date(2026, 11, 18)
      )
    ).toEqual([
      {
        dateKey: 'recently',
        heading: 'Recently',
        orders: [expect.objectContaining({ orderId: 'missing' }), expect.objectContaining({ orderId: 'invalid' })],
      },
    ]);
  });
});
