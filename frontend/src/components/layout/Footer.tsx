'use client';

import { usePathname } from 'next/navigation';

export default function Footer() {
  const pathname = usePathname();
  if (['/login', '/register', '/forgot-password', '/reset-password'].includes(pathname)) return null;

  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 h-[50px] bg-[var(--footer)] text-white">
      <div
        className="mx-auto box-border flex h-full w-full max-w-[1014px] items-center px-4 text-left text-[12px] leading-[18px] text-white/80 lg:px-0"
      >
        Copyright © {new Date().getFullYear()}, Bookstore Private Limited. All Rights Reserved
      </div>
    </footer>
  );
}
