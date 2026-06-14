import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { toast } from 'react-toastify';
import PostInput from '../components/PostInput';
import PostCard from '../components/PostCard';

const Home = () => {
  const { user } = useContext(AuthContext);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [feedType, setFeedType] = useState('for-you'); // 'for-you' | 'following'
  const [hasMore, setHasMore] = useState(true);

  const fetchPosts = async (pageNum, type, overwrite = false) => {
    try {
      const endpoint = type === 'following' ? '/posts/following' : '/posts';
      const res = await api.get(`${endpoint}?page=${pageNum}&limit=10`);
      if (res.data.data.length < 10) setHasMore(false);
      
      setPosts(prev => overwrite ? res.data.data : [...prev, ...res.data.data]);
    } catch (err) {
      toast.error('Failed to load feed');
    } finally {
      setLoading(false);
    }
  };

  // Reset and fetch when feedType changes
  useEffect(() => {
    setLoading(true);
    setPosts([]);
    setPage(1);
    setHasMore(true);
    fetchPosts(1, feedType, true);
  }, [feedType]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchPosts(nextPage, feedType, false);
  };

  const handlePostCreated = (newPost) => {
    if (feedType === 'for-you' || feedType === 'following') {
      setPosts([newPost, ...posts]);
    }
  };

  const handleDeletePost = async (postId) => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        await api.delete(`/posts/${postId}`);
        setPosts(posts.filter(p => p._id !== postId));
        toast.success('Post deleted');
      } catch (err) {
        toast.error('Failed to delete post');
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {user ? (
        <>
          <PostInput user={user} onPostCreated={handlePostCreated} />
          
          <div className="mb-6 flex border-b border-[#E2E8F0]">
            <button 
              onClick={() => setFeedType('for-you')}
              className={`pb-3 px-4 font-medium transition-colors ${feedType === 'for-you' ? 'border-b-2 border-[#2563EB] text-[#0F172A]' : 'text-[#475569] hover:text-[#0F172A]'}`}
            >
              For you
            </button>
            <button 
              onClick={() => setFeedType('following')}
              className={`pb-3 px-4 font-medium transition-colors ${feedType === 'following' ? 'border-b-2 border-[#2563EB] text-[#0F172A]' : 'text-[#475569] hover:text-[#0F172A]'}`}
            >
              Following
            </button>
          </div>

          <div className="space-y-4">
            {posts.map(post => (
              <PostCard 
                key={post._id} 
                post={post} 
                isOwner={user._id === post.user._id}
                onDelete={handleDeletePost}
                currentUser={user}
              />
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <span className="spinner border-[#0F172A] border-t-transparent w-8 h-8"></span>
            </div>
          ) : hasMore ? (
            <button onClick={handleLoadMore} className="w-full py-4 text-[#2563EB] font-medium hover:underline text-center">
              Load More
            </button>
          ) : (
            <p className="text-center text-[#475569] py-8">You're all caught up!</p>
          )}
        </>
      ) : (
        <div className="text-center space-y-6 py-16">
          <h1 className="text-4xl md:text-5xl font-extrabold text-[#0F172A] tracking-tight leading-tight">
            Join the conversation.
          </h1>
          <p className="text-[#475569] text-lg max-w-xl mx-auto">
            A clean, professional space to connect, read, and write.
          </p>
          <div className="pt-8 flex justify-center gap-4">
            <Link to="/register" className="btn-primary px-6 py-3">Get Started</Link>
            <Link to="/login" className="btn-secondary px-6 py-3">Log In</Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
