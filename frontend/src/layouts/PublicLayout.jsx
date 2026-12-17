import React from 'react';
import Navbar from '../components/Navbar';

const PublicLayout = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-medium text-slate-600">
            EventSync – Real-Time College Workshop &amp; Event Check-in Platform
          </p>
          <p>Powered by React, Express, MongoDB &amp; Socket.IO</p>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
