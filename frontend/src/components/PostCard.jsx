import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Share, MoreHorizontal } from 'lucide-react';
import api from '../services/api';
import { toast } from 'react-toastify';

const PostCard = ({ post, onDelete, isOwner, currentUser }) => {
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount);
  const [newComment, setNewComment] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLike = async () => {
    if (!currentUser) return toast.info('Log in to like posts');
    // Optimistic UI
    setIsLiked(!isLiked);
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
    try {
      const res = await api.post(`/posts/${post._id}/like`);
      // Sync with server if needed
      setIsLiked(res.data.isLiked);
      setLikesCount(res.data.likesCount);
    } catch (err) {
      // Revert on error
      setIsLiked(!isLiked);
      setLikesCount(prev => isLiked ? prev + 1 : prev - 1);
    }
  };

  const toggleComments = async () => {
    if (!showComments) {
      setShowComments(true);
      setCommentsLoading(true);
      try {
        const res = await api.get(`/posts/${post._id}/comments`);
        setComments(res.data.data);
      } catch (err) {
        toast.error('Failed to load comments');
      } finally {
        setCommentsLoading(false);
      }
    } else {
      setShowComments(false);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !currentUser) return;
    try {
      const res = await api.post(`/posts/${post._id}/comments`, { text: newComment });
      setComments([...comments, res.data.data]);
      setCommentsCount(res.data.commentsCount);
      setNewComment('');
    } catch (err) {
      toast.error('Failed to post comment');
    }
  };

  const handleReport = async () => {
    const reason = window.prompt('Why are you reporting this post?');
    if (reason) {
      try {
        await api.post('/moderation/report', {
          reportedItemType: 'Post',
          reportedItemId: post._id,
          reason
        });
        toast.success('Report submitted');
        setShowDropdown(false);
      } catch (err) { toast.error(err.response?.data?.message || 'Report failed'); }
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/profile/${post.user._id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Post by ${post.user.name} on Nexus`,
          text: post.text,
          url: shareUrl
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Link copied to clipboard!');
      }
    } catch (err) {
      // User cancelled share or clipboard failed
    }
  };

  return (
    <div id={post._id} className="card-surface p-4 sm:p-5 mb-4">
      <div className="flex justify-between items-start mb-3">
        <Link to={`/profile/${post.user._id}`} className="flex items-center gap-3">
          {post.user.avatar && post.user.avatar !== 'default_avatar.png' ? (
            <img src={post.user.avatar} alt="Avatar" className="w-10 h-10 rounded-full object-cover border border-[#E2E8F0]" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#E2E8F0] flex items-center justify-center border border-[#E2E8F0]">
              <span className="text-[#475569] font-medium">{post.user.name.charAt(0).toUpperCase()}</span>
            </div>
          )}
          <div>
            <h4 className="font-bold text-[#0F172A] leading-tight hover:underline">{post.user.name}</h4>
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <span>@{post.user.email.split('@')[0]}</span>
              <span>·</span>
              <span>{new Date(post.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            </div>
          </div>
        </Link>
        
        <div className="relative">
          <button onClick={() => setShowDropdown(!showDropdown)} className="text-[#475569] hover:bg-[#F8FAFC] rounded-full p-1 transition-colors">
            <MoreHorizontal size={20} />
          </button>
          
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-32 bg-white border border-[#E2E8F0] rounded-lg shadow-lg overflow-hidden z-10">
              {isOwner ? (
                <button 
                  onClick={() => { setShowDropdown(false); onDelete(post._id); }} 
                  className="w-full text-left px-4 py-2 text-sm text-[#DC2626] hover:bg-[#FEF2F2]"
                >
                  Delete
                </button>
              ) : (
                <button 
                  onClick={handleReport} 
                  className="w-full text-left px-4 py-2 text-sm text-[#DC2626] hover:bg-[#FEF2F2]"
                >
                  Report
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mb-3">
        <p className="text-[#0F172A] whitespace-pre-wrap">{post.text}</p>
      </div>

      {post.images && post.images.length > 0 && (
        <div className={`grid gap-2 mb-4 ${post.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {post.images.map((img, idx) => (
            <img key={idx} src={img} alt="Post attachment" className="w-full h-auto max-h-96 object-cover rounded-xl border border-[#E2E8F0]" />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-[#475569] border-t border-[#E2E8F0] pt-3 mt-2">
        <button onClick={handleLike} className={`flex items-center gap-2 hover:text-[#DC2626] transition-colors group ${isLiked ? 'text-[#DC2626]' : ''}`}>
          <div className={`p-1.5 rounded-full group-hover:bg-red-50 ${isLiked ? 'bg-red-50' : ''}`}>
            <Heart size={18} fill={isLiked ? '#DC2626' : 'none'} />
          </div>
          <span className="text-sm font-medium">{likesCount || 0}</span>
        </button>
        
        <button onClick={toggleComments} className="flex items-center gap-2 hover:text-[#2563EB] transition-colors group">
          <div className="p-1.5 rounded-full group-hover:bg-blue-50">
            <MessageCircle size={18} />
          </div>
          <span className="text-sm font-medium">{commentsCount || 0}</span>
        </button>
        
        <button onClick={handleShare} className="flex items-center gap-2 hover:text-[#16A34A] transition-colors group">
          <div className="p-1.5 rounded-full group-hover:bg-green-50">
            <Share size={18} />
          </div>
        </button>
      </div>

      {showComments && (
        <div className="mt-4 pt-4 border-t border-[#E2E8F0]">
          {commentsLoading ? (
            <div className="flex justify-center"><span className="spinner border-[#0F172A] border-t-transparent w-4 h-4"></span></div>
          ) : (
            <div className="space-y-3 mb-4">
              {comments.map(c => (
                <div key={c._id} className="flex gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#E2E8F0] flex items-center justify-center overflow-hidden flex-shrink-0">
                    {c.user.avatar && c.user.avatar !== 'default_avatar.png' ? <img src={c.user.avatar} className="w-full h-full object-cover"/> : <span className="text-[10px]">{c.user.name.charAt(0)}</span>}
                  </div>
                  <div className="bg-[#F8FAFC] rounded-lg px-3 py-2 text-sm w-full">
                    <span className="font-semibold text-[#0F172A] block">{c.user.name}</span>
                    <span className="text-[#475569]">{c.text}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {currentUser && (
            <form onSubmit={submitComment} className="flex gap-2 mt-2">
              <input 
                type="text" 
                value={newComment} 
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..." 
                className="input-field py-1.5 px-3 text-sm"
              />
              <button type="submit" disabled={!newComment.trim()} className="btn-primary py-1.5 px-3 text-sm">Post</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

export default PostCard;
