import React from 'react';
import { Outlet } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <div className="flex">
      {/* Admin Sidebar would go here */}
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
