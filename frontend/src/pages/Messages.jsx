import React, { useContext, useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import { toast } from 'react-toastify';
import { ArrowLeft, Send } from 'lucide-react';

const Messages = () => {
  const { conversationId } = useParams();
  const { user } = useContext(AuthContext);
  const { socket, onlineUsers } = useContext(SocketContext);

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeConv, setActiveConv] = useState(null);
  const [loading, setLoading] = useState(true);
  const [typing, setTyping] = useState(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Fetch conversations list
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await api.get('/messages/conversations');
        setConversations(res.data.data);
      } catch (err) {
        toast.error('Failed to load conversations');
      } finally {
        setLoading(false);
      }
    };
    fetchConversations();
  }, []);

  // Fetch messages when a conversation is selected
  useEffect(() => {
    if (conversationId) {
      const fetchMessages = async () => {
        try {
          const res = await api.get(`/messages/${conversationId}`);
          setMessages(res.data.data);
          
          const conv = conversations.find(c => c._id === conversationId);
          setActiveConv(conv);
        } catch (err) {
          toast.error('Failed to load messages');
        }
      };
      fetchMessages();
    }
  }, [conversationId, conversations]);

  // Listen for real-time messages
  useEffect(() => {
    if (!socket) return;

    const handleMessage = (message) => {
      if (message.conversationId === conversationId) {
        setMessages(prev => [...prev, message]);
      }
      // Update conversation list
      setConversations(prev => {
        return prev.map(c => {
          if (c._id === message.conversationId) {
            return { ...c, lastMessage: message, updatedAt: message.createdAt };
          }
          return c;
        }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      });
    };

    const handleTypingStart = (data) => {
      if (data.conversationId === conversationId) {
        setTyping(data.userName);
      }
    };

    const handleTypingStop = (data) => {
      if (data.conversationId === conversationId) {
        setTyping(null);
      }
    };

    socket.on('message:received', handleMessage);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);

    return () => {
      socket.off('message:received', handleMessage);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
    };
  }, [socket, conversationId]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getOtherParticipant = (conv) => {
    if (!conv) return null;
    return conv.participants.find(p => p._id !== user._id);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    socket.emit('message:send', {
      conversationId,
      text: newMessage
    });
    setNewMessage('');

    // Stop typing indicator
    const other = getOtherParticipant(activeConv);
    if (other) {
      socket.emit('typing:stop', { conversationId, recipientId: other._id });
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    if (!socket || !activeConv) return;

    const other = getOtherParticipant(activeConv);
    if (!other) return;

    socket.emit('typing:start', { conversationId, recipientId: other._id });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', { conversationId, recipientId: other._id });
    }, 2000);
  };

  // --- Conversation List View ---
  if (!conversationId) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-[#0F172A] mb-6">Messages</h2>
        
        {loading ? (
          <div className="flex justify-center py-12"><span className="spinner border-[#0F172A] border-t-transparent w-8 h-8"></span></div>
        ) : conversations.length === 0 ? (
          <p className="text-[#475569] text-center py-12">No conversations yet. Visit someone's profile and send them a message!</p>
        ) : (
          <div className="space-y-1">
            {conversations.map(conv => {
              const other = getOtherParticipant(conv);
              if (!other) return null;
              const isOnline = onlineUsers.includes(other._id);

              return (
                <Link
                  key={conv._id}
                  to={`/messages/${conv._id}`}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="relative flex-shrink-0">
                    {other.avatar && other.avatar !== 'default_avatar.png' ? (
                      <img src={other.avatar} className="w-12 h-12 rounded-full object-cover border border-[#E2E8F0]" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-[#E2E8F0] flex items-center justify-center border border-[#E2E8F0]">
                        <span className="text-[#475569] font-medium">{other.name.charAt(0)}</span>
                      </div>
                    )}
                    {isOnline && <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#16A34A] rounded-full border-2 border-white"></div>}
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex justify-between items-center">
                      <h4 className="font-semibold text-[#0F172A]">{other.name}</h4>
                      {conv.lastMessage && (
                        <span className="text-xs text-[#475569]">{new Date(conv.lastMessage.createdAt).toLocaleDateString()}</span>
                      )}
                    </div>
                    <p className="text-sm text-[#475569] truncate">
                      {conv.lastMessage?.text || 'No messages yet'}
                    </p>
                  </div>
                  {conv.unreadCount > 0 && (
                    <div className="w-5 h-5 bg-[#2563EB] rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-[10px] font-bold">{conv.unreadCount}</span>
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // --- Chat View ---
  const otherUser = getOtherParticipant(activeConv);

  return (
    <div className="max-w-2xl mx-auto flex flex-col" style={{ height: 'calc(100vh - 57px)' }}>
      {/* Chat Header */}
      <div className="flex items-center gap-3 p-4 border-b border-[#E2E8F0] bg-white">
        <Link to="/messages" className="text-[#475569] hover:text-[#0F172A]">
          <ArrowLeft size={20} />
        </Link>
        {otherUser && (
          <div className="flex items-center gap-3">
            <div className="relative">
              {otherUser.avatar && otherUser.avatar !== 'default_avatar.png' ? (
                <img src={otherUser.avatar} className="w-9 h-9 rounded-full object-cover border border-[#E2E8F0]" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#E2E8F0] flex items-center justify-center">
                  <span className="text-[#475569] text-sm">{otherUser.name.charAt(0)}</span>
                </div>
              )}
              {onlineUsers.includes(otherUser._id) && (
                <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#16A34A] rounded-full border-2 border-white"></div>
              )}
            </div>
            <div>
              <h4 className="font-semibold text-[#0F172A] text-sm">{otherUser.name}</h4>
              <p className="text-xs text-[#475569]">
                {onlineUsers.includes(otherUser._id) ? 'Active now' : 'Offline'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-grow overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]">
        {messages.map((msg, index) => {
          const isMine = msg.sender._id === user._id || msg.sender === user._id;
          const showAvatar = !isMine && (index === 0 || messages[index - 1].sender._id !== msg.sender._id);

          return (
            <div key={msg._id} className={`flex gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}>
              {!isMine && (
                <div className="w-8 flex-shrink-0 flex items-end pb-1">
                  {showAvatar && otherUser && (
                    otherUser.avatar && otherUser.avatar !== 'default_avatar.png' ? (
                      <img src={otherUser.avatar} className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0]" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#E2E8F0] flex items-center justify-center">
                        <span className="text-[#475569] text-xs">{otherUser.name.charAt(0)}</span>
                      </div>
                    )
                  )}
                </div>
              )}
              <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                isMine 
                  ? 'bg-[#2563EB] text-white rounded-br-md' 
                  : 'bg-white text-[#0F172A] border border-[#E2E8F0] rounded-bl-md'
              }`}>
                <p>{msg.text}</p>
                <p className={`text-[10px] mt-1 ${isMine ? 'text-blue-200' : 'text-[#475569]'}`}>
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        
        {typing && (
          <div className="flex justify-start">
            <div className="bg-white border border-[#E2E8F0] px-4 py-2 rounded-2xl rounded-bl-md text-sm text-[#475569]">
              {typing} is typing...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={handleSend} className="p-4 border-t border-[#E2E8F0] bg-white flex gap-3">
        <input
          type="text"
          value={newMessage}
          onChange={handleTyping}
          placeholder="Write a message..."
          className="input-field py-2.5"
        />
        <button 
          type="submit" 
          disabled={!newMessage.trim()} 
          className="btn-primary px-4 rounded-xl disabled:opacity-50"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};

export default Messages;
