'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Badge, Button, Dropdown, Input, MenuProps, Drawer, message } from 'antd';
import {
  ShoppingCartOutlined,
  UserOutlined,
  ReadOutlined,
  MenuOutlined,
  SearchOutlined,
  DashboardOutlined,
  LogoutOutlined,
  FileTextOutlined,
  HeartOutlined,
  MoonOutlined,
  SunOutlined,
  DesktopOutlined,
  CustomerServiceOutlined,
} from '@ant-design/icons';
import { useThemeMode } from '@/lib/theme';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout } from '@/store/authSlice';
import { authService, clearSessionHint } from '@/lib/api';
import { setCartItems } from '@/store/cartSlice';
import { setWishlistItems } from '@/store/wishlistSlice';
import { broadcastAuthTabEvent } from '@/lib/api/authEvents';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const searchDebounceRef = useRef<number | null>(null);
  const { mode, preference, setPreference, toggleTheme } = useThemeMode();

  const cartItems = useAppSelector((state) => state.cart.items);
  const { user, isAuthenticated, loading: authLoading } = useAppSelector((state) => state.auth);
  const totalCartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);
  const profileLabel = isAuthenticated && user?.name ? user.name.split(' ')[0] : 'Profile';
  const isAuthRoute = ['/login', '/register', '/forgot-password', '/reset-password'].includes(pathname);

  useEffect(() => {
    setNavSearch(new URLSearchParams(window.location.search).get('search') || '');
  }, [pathname]);

  useEffect(() => {
    if (searchDebounceRef.current !== null) {
      window.clearTimeout(searchDebounceRef.current);
    }

    searchDebounceRef.current = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const query = navSearch.trim();

      if (query) {
        params.set('search', query);
        params.delete('page');
        const searchParams = params.toString();
        router.replace(`/books?${searchParams}`, { scroll: false });
      } else if (pathname === '/books' && params.has('search')) {
        params.delete('search');
        params.delete('page');
        const searchParams = params.toString();
        router.replace(searchParams ? `/books?${searchParams}` : '/books', { scroll: false });
      }
      searchDebounceRef.current = null;
    }, 500);

    return () => {
      if (searchDebounceRef.current !== null) {
        window.clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = null;
      }
    };
  }, [navSearch, pathname, router]);

  useEffect(() => {
    return () => {
      if (searchDebounceRef.current !== null) {
        window.clearTimeout(searchDebounceRef.current);
      }
    };
  }, []);

  if (isAuthRoute) return null;

  const handleSearchSubmit = (value: string) => {
    if (searchDebounceRef.current !== null) {
      window.clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }

    if (value.trim()) {
      router.replace(`/books?search=${encodeURIComponent(value.trim())}`);
      setMobileMenuOpen(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      dispatch(setCartItems([]));
      dispatch(setWishlistItems([]));
      dispatch(logout());
      clearSessionHint();
      sessionStorage.removeItem('bookstore_guest_mode');
      try {
        if (user?.id) {
          localStorage.removeItem(`bookstore_cart_v2_${user.id}`);
          localStorage.removeItem(`bookstore_wishlist_v2_${user.id}`);
        }
      } catch {
        // Redux state is cleared even when browser storage is unavailable.
      }
      broadcastAuthTabEvent({ type: 'logout' });
      message.success('Logged out successfully');
      router.replace('/login?reason=logout');
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Unable to log out. Please try again.');
    }
  };

  const userMenuItems: MenuProps['items'] = isAuthenticated
    ? [
        {
          key: 'account',
          icon: <UserOutlined />,
          label: <Link href="/account">My Profile</Link>,
        },
        {
          key: 'orders',
          icon: <FileTextOutlined />,
          label: <Link href="/orders">My Orders</Link>,
        },
        ...(user?.role === 'customer'
          ? [
              {
                key: 'customer-support',
                icon: <CustomerServiceOutlined />,
                label: <Link href="/tickets">Customer Support</Link>,
              },
            ]
          : []),
        {
          key: 'wishlist',
          icon: <HeartOutlined />,
          label: <Link href="/wishlist">My Wishlist</Link>,
        },
        ...(user?.role === 'admin'
          ? [
              {
                key: 'admin',
                icon: <DashboardOutlined />,
                label: <Link href="/admin">Admin Dashboard</Link>,
              },
              {
                key: 'support-tickets',
                icon: <CustomerServiceOutlined />,
                label: <Link href="/support/tickets">Support Tickets (Admin)</Link>,
              },
            ]
          : []),
        { type: 'divider' as const },
        {
          key: 'logout',
          icon: <LogoutOutlined />,
          danger: true,
          label: 'Log Out',
          onClick: handleLogout,
        },
      ]
    : [
        { key: 'login', label: <Link href="/login">Login</Link> },
        { key: 'register', label: <Link href="/register">Sign up</Link> },
      ];

  const themeMenu: MenuProps['items'] = [
    {
      key: 'system',
      icon: <DesktopOutlined />,
      label: 'System',
      onClick: () => setPreference('system'),
    },
    {
      key: 'light',
      icon: <SunOutlined />,
      label: 'Light',
      onClick: () => setPreference('light'),
    },
    {
      key: 'dark',
      icon: <MoonOutlined />,
      label: 'Dark',
      onClick: () => setPreference('dark'),
    },
  ];

  const profileMenuItems: MenuProps['items'] = [
    ...(userMenuItems || []),
    { type: 'divider' },
    {
      key: 'appearance',
      label: 'Appearance',
      children: themeMenu,
    },
  ];

  const guestProfileMenu = (
    <div className="w-[190px] bg-white py-2 text-[#333] shadow-[0_2px_8px_rgba(0,0,0,0.15)]">
      <div className="px-4 pb-3 pt-1">
        <div className="text-[13px] font-semibold">Welcome</div>
        <div className="mt-1 text-[11px] leading-4 text-[#878787]">
          To access account and manage orders
        </div>
        <Button
          block
          onClick={() => router.push(`/login?next=${encodeURIComponent(pathname || '/')}`)}
          className="!mt-3 !h-[25px] !border !border-solid !border-[#a03037] !bg-white !text-[11px] !font-medium !text-[#a03037] hover:!bg-[#a03037] hover:!text-white"
        >
          LOGIN/SIGNUP
        </Button>
      </div>
      <div className="border-t border-[#ebebeb]" />
      <button
        type="button"
        onClick={() => router.push(`/login?next=${encodeURIComponent('/orders')}`)}
        className="flex w-full items-center gap-2 px-4 py-2 text-left text-[12px] text-[#333] hover:bg-[#f5f5f5]"
      >
        <FileTextOutlined /> My Orders
      </button>
      <button
        type="button"
        onClick={() => router.push(`/login?next=${encodeURIComponent('/wishlist')}`)}
        className="flex w-full items-center gap-2 px-4 py-2 text-left text-[12px] text-[#333] hover:bg-[#f5f5f5]"
      >
        <HeartOutlined /> Wishlist
      </button>
    </div>
  );

  const profileTriggerClass =
    'box-border flex w-11 flex-col items-center justify-center border-y-0 border-l border-r-0 border-solid border-[#8f2b2f] bg-transparent text-white hover:bg-white/10 md:w-[116px]';

  const profileTrigger = isAuthenticated ? (
    <button
      type="button"
      className={profileTriggerClass}
      aria-label="Open profile menu"
    >
      <UserOutlined className="text-lg md:text-2xl" />
      <span className="mt-0.5 hidden max-w-[100px] truncate text-[14px] md:block">
        {profileLabel}
      </span>
    </button>
  ) : (
    <button type="button" className={profileTriggerClass} aria-label="Open profile menu">
      <UserOutlined className="text-lg md:text-2xl" />
      <span className="mt-0.5 hidden max-w-[100px] truncate text-[14px] md:block">
        {profileLabel}
      </span>
    </button>
  );

  return (
    <header className="sticky top-0 z-50 bg-[var(--header)] text-white shadow-sm">
      <div className="mx-auto box-border flex h-[60px] w-full max-w-[1310px] items-stretch px-4 md:h-[82px] md:px-0">
        <Link
          href="/"
          className="box-border flex shrink-0 items-center gap-2 pr-3 text-white md:w-[214px] md:pr-0"
          aria-label="Bookstore home"
        >
          <ReadOutlined className="text-[22px] md:text-[34px]" />
          <span className="text-[18px] font-normal tracking-tight md:text-[28px]">
            Bookstore
          </span>
        </Link>

        {!isAuthRoute && (
          <div className="hidden min-w-0 flex-1 items-center px-0 md:flex">
            <Input
              allowClear
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              onPressEnter={() => handleSearchSubmit(navSearch)}
              placeholder="Search ..."
              prefix={<SearchOutlined className="cursor-pointer text-base text-[#9d9d9d]" onClick={() => handleSearchSubmit(navSearch)} />}
              className="reference-navbar-search h-[42px] w-full max-w-[615px] rounded-sm border-0 bg-[#fcfcfc]"
              style={{ height: 42, maxWidth: 615 }}
            />
          </div>
        )}

        <div className="ml-auto flex items-stretch">
          {!isAuthRoute && (
            <>
              {isAuthenticated ? (
                <Dropdown menu={{ items: profileMenuItems, selectedKeys: [preference] }} placement="bottomRight" trigger={['click']}>
                  {profileTrigger}
                </Dropdown>
              ) : (
                <Dropdown popupRender={() => guestProfileMenu} placement="bottomRight" trigger={['click']}>
                  {profileTrigger}
                </Dropdown>
              )}
              <Link
                href="/cart"
                className="box-border flex w-11 flex-col items-center justify-center border-y-0 border-l border-r border-solid border-[#8f2b2f] text-white hover:bg-white/10 md:w-[116px]"
              >
                <Badge
                  count={totalCartCount}
                  size="small"
                  color="#fff"
                  overflowCount={99}
                  style={{ color: 'var(--header)' }}
                >
                  <ShoppingCartOutlined className="text-lg text-white md:text-2xl" />
                </Badge>
                <span className="mt-0.5 hidden text-[14px] md:block">Cart</span>
              </Link>
            </>
          )}

          <Button
            type="text"
            icon={<MenuOutlined className="text-lg text-white" />}
            onClick={() => setMobileMenuOpen(true)}
            className="flex items-center justify-center md:hidden"
          />
        </div>
      </div>

      <Drawer title="Bookstore" placement="right" onClose={() => setMobileMenuOpen(false)} open={mobileMenuOpen} width={300}>
        <div className="flex flex-col gap-3">
          <Button
            icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
            onClick={() => {
              toggleTheme();
              setMobileMenuOpen(false);
            }}
          >
            Switch to {mode === 'dark' ? 'light' : 'dark'} mode
          </Button>
          <Input.Search
            placeholder="Search ..."
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            onSearch={handleSearchSubmit}
          />
          <Link href="/" onClick={() => setMobileMenuOpen(false)}>Home</Link>
          <Link href="/books" onClick={() => setMobileMenuOpen(false)}>Books</Link>
          <Link href="/wishlist" onClick={() => setMobileMenuOpen(false)}>Wishlist</Link>
          <Link href="/cart" onClick={() => setMobileMenuOpen(false)}>Cart</Link>
          {isAuthenticated ? (
            <>
              <Link href="/account" onClick={() => setMobileMenuOpen(false)}>Profile</Link>
              <Link href="/orders" onClick={() => setMobileMenuOpen(false)}>My Orders</Link>
              <Button danger onClick={handleLogout}>Log Out</Button>
            </>
          ) : !authLoading ? (
            <>
              <Link href="/login" onClick={() => setMobileMenuOpen(false)}>Login</Link>
              <Link href="/register" onClick={() => setMobileMenuOpen(false)}>Sign up</Link>
            </>
          ) : null}
        </div>
      </Drawer>
      <style jsx global>{`
        .reference-navbar-search.ant-input-affix-wrapper {
          padding-left: 14px !important;
        }

        .reference-navbar-search .ant-input-prefix {
          margin-right: 6px !important;
        }

        .reference-navbar-search .ant-input,
        .reference-navbar-search .ant-input::placeholder {
          font-size: 12px !important;
        }
      `}</style>
    </header>
  );
}
