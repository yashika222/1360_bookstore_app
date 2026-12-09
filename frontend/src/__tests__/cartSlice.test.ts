import { describe, expect, it } from 'vitest';
import { setCredentials } from '@/store/authSlice';
import cartReducer, { addToCart } from '@/store/cartSlice';
import type { CartItem } from '@/types';

describe('cartSlice', () => {
  it('preserves the guest cart while credentials are set', () => {
    const item: CartItem = {
      bookId: 'book-1',
      title: 'Pride and Prejudice',
      author: 'Jane Austen',
      price: 389,
      qty: 1,
      isCommercial: false,
    };
    const guestCart = cartReducer(undefined, addToCart(item));

    const authenticatedCart = cartReducer(
      guestCart,
      setCredentials({
        user: { id: 'user-1', name: 'Reader', email: 'reader@example.com', role: 'customer' },
      })
    );

    expect(authenticatedCart.items).toEqual([item]);
  });
});
