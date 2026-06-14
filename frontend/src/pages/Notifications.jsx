import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Heart, MessageCircle, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications');
        setNotifications(res.data.data);
        // Mark as read after fetching
        await api.put('/notifications/read');
      } catch (err) {
        console.error('Failed to load notifications');
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, []);

  if (loading) return <div className="text-center py-20"><span className="spinner border-[#0F172A] border-t-transparent w-8 h-8"></span></div>;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h2 className="text-2xl font-bold text-[#0F172A] mb-6">Notifications</h2>
      
      {notifications.length === 0 ? (
        <p className="text-[#475569] text-center py-12">No notifications yet.</p>
      ) : (
        <div className="space-y-2">
          {notifications.map(notif => {
            let Icon = Heart;
            let iconColor = 'text-[#DC2626]';
            let message = 'liked your post.';
            
            if (notif.type === 'comment') {
              Icon = MessageCircle;
              iconColor = 'text-[#2563EB]';
              message = 'commented on your post.';
            } else if (notif.type === 'follow') {
              Icon = UserPlus;
              iconColor = 'text-[#16A34A]';
              message = 'followed you.';
            }

            return (
              <div key={notif._id} className={`card-surface p-4 flex gap-4 items-start ${!notif.isRead ? 'bg-blue-50/30' : ''}`}>
                <div className={`${iconColor} p-2 bg-white rounded-full shadow-sm`}>
                  <Icon size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <Link to={`/profile/${notif.sender._id}`} className="font-bold text-[#0F172A] hover:underline">
                      {notif.sender.name}
                    </Link>
                    <span className="text-[#475569]">{message}</span>
                  </div>
                  {notif.post?.text && (
                    <p className="text-sm text-[#475569] mt-1 line-clamp-1 border-l-2 border-[#E2E8F0] pl-2">
                      {notif.post.text}
                    </p>
                  )}
                  <p className="text-xs text-[#475569] mt-2">
                    {new Date(notif.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;
