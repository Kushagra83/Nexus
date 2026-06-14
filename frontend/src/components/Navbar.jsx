import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import { Search, Bell, MessageCircle, Shield } from 'lucide-react';
import api from '../services/api';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadMsgCount, setUnreadMsgCount] = useState(0);

  // Fetch initial unread count
  useEffect(() => {
    if (!user) return;
    const fetchCount = async () => {
      try {
        const [notifRes, msgRes] = await Promise.all([
          api.get('/notifications/unread-count'),
          api.get('/messages/unread-count')
        ]);
        setUnreadCount(notifRes.data.count);
        setUnreadMsgCount(msgRes.data.count);
      } catch (err) { /* silent */ }
    };
    fetchCount();
  }, [user]);

  // Listen for real-time notifications and messages
  useEffect(() => {
    if (!socket) return;
    const handleNewNotif = () => setUnreadCount(prev => prev + 1);
    const handleNewMsg = (msg) => {
      // Don't increment if it's our own message
      if (msg.sender !== user._id && msg.sender._id !== user._id) {
        setUnreadMsgCount(prev => prev + 1);
      }
    };
    
    socket.on('notification:new', handleNewNotif);
    socket.on('message:received', handleNewMsg);
    
    return () => {
      socket.off('notification:new', handleNewNotif);
      socket.off('message:received', handleNewMsg);
    };
  }, [socket, user]);

  // Reset count when user navigates to notifications
  const handleNotifClick = () => {
    setUnreadCount(0);
  };

  return (
    <nav className="bg-white border-b border-[#E2E8F0] sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
        <Link to="/" className="text-xl font-bold text-[#0F172A] tracking-tight">
          Nexus
        </Link>
        <div className="space-x-4 sm:space-x-6 flex items-center text-sm font-medium">
          {user ? (
            <>
              <Link to="/search" className="text-[#475569] hover:text-[#0F172A] transition-colors" title="Search">
                <Search size={20} />
              </Link>
              <Link 
                to="/messages" 
                className="text-[#475569] hover:text-[#0F172A] transition-colors relative" 
                title="Messages"
                onClick={() => setUnreadMsgCount(0)}
              >
                <MessageCircle size={20} />
                {unreadMsgCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-[#DC2626] text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                    {unreadMsgCount > 9 ? '9+' : unreadMsgCount}
                  </span>
                )}
              </Link>
              <Link 
                to="/notifications" 
                className="text-[#475569] hover:text-[#0F172A] transition-colors relative" 
                title="Notifications"
                onClick={handleNotifClick}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-[#DC2626] text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin" className="text-[#DC2626] hover:text-[#B91C1C] transition-colors" title="Admin Dashboard">
                  <Shield size={20} />
                </Link>
              )}
              <Link to="/profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity" title="Profile">
                {user.avatar && user.avatar !== 'default_avatar.png' ? (
                  <img src={user.avatar} alt="Profile" className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0]" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#E2E8F0] flex items-center justify-center border border-[#E2E8F0]">
                    <span className="text-[#475569] font-medium text-xs">{user.name.charAt(0).toUpperCase()}</span>
                  </div>
                )}
              </Link>
              <button onClick={logout} className="text-[#475569] hover:text-[#0F172A] transition-colors">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-[#475569] hover:text-[#0F172A] transition-colors">Log in</Link>
              <Link to="/register" className="btn-primary py-1.5 px-3 text-xs">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
