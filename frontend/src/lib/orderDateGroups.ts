import type { IOrder } from '@/types';

export interface OrderDateGroup {
  dateKey: string;
  heading: string;
  orders: IOrder[];
}

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function groupOrdersByDate(
  orders: IOrder[],
  now: Date = new Date()
): OrderDateGroup[] {
  const todayKey = getLocalDateKey(now);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  const groups = orders.reduce<Record<string, OrderDateGroup>>((result, order) => {
    const parsedDate = order.createdAt ? new Date(order.createdAt) : null;
    const validDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null;
    const dateKey = validDate ? getLocalDateKey(validDate) : 'recently';
    const heading = dateKey === todayKey
      ? 'Today'
      : dateKey === yesterdayKey
        ? 'Yesterday'
        : validDate
          ? validDate.toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })
          : 'Recently';

    if (!result[dateKey]) {
      result[dateKey] = { dateKey, heading, orders: [] };
    }

    result[dateKey].orders.push(order);
    return result;
  }, {});

  return Object.values(groups)
    .map((group) => ({
      ...group,
      orders: group.orders.sort((first, second) => {
        const firstTime = first.createdAt ? new Date(first.createdAt).getTime() : Number.NaN;
        const secondTime = second.createdAt ? new Date(second.createdAt).getTime() : Number.NaN;
        return (Number.isNaN(secondTime) ? -Infinity : secondTime) -
          (Number.isNaN(firstTime) ? -Infinity : firstTime);
      }),
    }))
    .sort((first, second) => {
      const firstDate = first.dateKey === 'recently'
        ? Number.NEGATIVE_INFINITY
        : new Date(`${first.dateKey}T00:00:00`).getTime();
      const secondDate = second.dateKey === 'recently'
        ? Number.NEGATIVE_INFINITY
        : new Date(`${second.dateKey}T00:00:00`).getTime();
      return secondDate - firstDate;
    });
}
