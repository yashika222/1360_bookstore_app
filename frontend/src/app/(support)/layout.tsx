'use client';

import Link from 'next/link';
import { Button, Spin } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import { useAppSelector } from '@/store/hooks';

export default function SupportRouteLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, loading } = useAppSelector((state) => state.auth);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-24 text-center">
        <Spin size="large" tip="Checking authorization..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-gray-200/80 bg-white p-10 shadow-sm">
          <LockOutlined className="text-3xl text-[#a03037]" />
          <h1 className="mt-4 text-2xl font-bold">Authentication Required</h1>
          <Link href="/login?redirectTo=%2Fsupport%2Ftickets">
            <Button type="primary" className="mt-5 bg-[#a03037]">Go to Sign In</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center" role="alert">
        <div className="rounded-3xl border border-red-100 bg-white p-10 shadow-sm">
          <h1 className="text-3xl font-bold text-gray-900">403 — Not Authorized</h1>
          <p className="mt-3 text-sm text-gray-500">
            This support console is restricted to administrators.
          </p>
          <Link href="/tickets"><Button className="mt-5">Go to My Tickets</Button></Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
