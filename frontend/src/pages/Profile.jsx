import React, { useEffect, useState, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';
import PostCard from '../components/PostCard';

const Profile = () => {
  const { id } = useParams();
  const { user: currentUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const profileId = id || currentUser?._id;
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get(`/users/${profileId}`);
        setProfile(res.data.data);
        setIsFollowing(res.data.data.isFollowing);
      } catch (err) {
        toast.error('Error fetching profile');
      } finally {
        setLoading(false);
      }
    };

    if (profileId) {
      fetchProfile();
      fetchPosts();
    }
  }, [profileId]);

  const fetchPosts = async () => {
    try {
      const res = await api.get(`/posts/user/${profileId}`);
      setPosts(res.data.data);
    } catch (err) {
      toast.error('Failed to load posts');
    } finally {
      setPostsLoading(false);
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

  if (loading) return (
    <div className="flex justify-center mt-20">
      <span className="spinner border-[#0F172A] border-t-transparent w-8 h-8"></span>
    </div>
  );
  
  if (!profile) return <div className="text-center mt-20 text-[#475569]">Profile not found.</div>;

  const isOwnProfile = currentUser?._id === profile._id;

  const handleFollowToggle = async () => {
    if (!currentUser) return toast.info('Please log in to follow');
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await api.delete(`/users/${profile._id}/follow`);
        setProfile(prev => ({ ...prev, followersCount: prev.followersCount - 1 }));
      } else {
        await api.post(`/users/${profile._id}/follow`);
        setProfile(prev => ({ ...prev, followersCount: prev.followersCount + 1 }));
      }
      setIsFollowing(!isFollowing);
    } catch (err) {
      toast.error('Action failed');
    } finally {
      setFollowLoading(false);
    }
  };

  const handleMessage = async () => {
    try {
      const res = await api.post('/messages/conversations', { recipientId: profile._id });
      navigate(`/messages/${res.data.data._id}`);
    } catch (err) {
      toast.error('Could not start conversation');
    }
  };

  const handleBlock = async () => {
    if (window.confirm(`Are you sure you want to block ${profile.name}?`)) {
      try {
        await api.post(`/moderation/block/${profile._id}`);
        toast.success('User blocked');
        setShowDropdown(false);
      } catch (err) { toast.error('Action failed'); }
    }
  };

  const handleReport = async () => {
    const reason = window.prompt('Why are you reporting this user?');
    if (reason) {
      try {
        await api.post('/moderation/report', {
          reportedItemType: 'User',
          reportedItemId: profile._id,
          reason
        });
        toast.success('Report submitted');
        setShowDropdown(false);
      } catch (err) { toast.error(err.response?.data?.message || 'Report failed'); }
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Profile Header */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-8">
        <div className="flex-shrink-0">
          {profile.avatar && profile.avatar !== 'default_avatar.png' ? (
            <img src={profile.avatar} alt="Avatar" className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover border border-[#E2E8F0]" />
          ) : (
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-[#E2E8F0] flex items-center justify-center border border-[#E2E8F0]">
              <span className="text-[#475569] text-2xl">{profile.name.charAt(0).toUpperCase()}</span>
            </div>
          )}
        </div>
        
        <div className="flex-grow text-center sm:text-left">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0F172A]">{profile.name}</h1>
              <p className="text-[#475569]">@{profile.email.split('@')[0]}</p>
            </div>
            {isOwnProfile ? (
              <Link to="/profile/edit" className="btn-secondary text-sm py-1.5 px-4 w-full sm:w-auto">
                Edit Profile
              </Link>
            ) : (
              <div className="flex gap-2 w-full sm:w-auto">
                <button 
                  onClick={handleFollowToggle}
                  disabled={followLoading}
                  className={`${isFollowing ? 'btn-secondary' : 'btn-primary'} text-sm py-1.5 px-4 flex-1 sm:flex-none ${followLoading ? 'btn-disabled' : ''}`}
                >
                  {followLoading ? <span className="spinner w-4 h-4"></span> : (isFollowing ? 'Following' : 'Follow')}
                </button>
                {currentUser && (
                  <>
                    <button onClick={handleMessage} className="btn-secondary text-sm py-1.5 px-4 flex-1 sm:flex-none">
                      Message
                    </button>
                    <div className="relative">
                      <button onClick={() => setShowDropdown(!showDropdown)} className="btn-secondary p-1.5 h-full">
                        <MoreHorizontal size={20} />
                      </button>
                      {showDropdown && (
                        <div className="absolute right-0 mt-2 w-48 bg-white border border-[#E2E8F0] rounded-lg shadow-lg overflow-hidden z-10">
                          <button onClick={handleBlock} className="w-full text-left px-4 py-2 text-sm text-[#475569] hover:bg-[#F8FAFC]">Block User</button>
                          <button onClick={handleReport} className="w-full text-left px-4 py-2 text-sm text-[#DC2626] hover:bg-[#FEF2F2]">Report User</button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
          
          <div className="mt-4">
            <p className="text-[#0F172A] whitespace-pre-wrap">{profile.bio || "No bio added yet."}</p>
          </div>
          
          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <div className="flex gap-1">
              <span className="font-bold text-[#0F172A]">{profile.followingCount || 0}</span>
              <span className="text-[#475569]">Following</span>
            </div>
            <div className="flex gap-1">
              <span className="font-bold text-[#0F172A]">{profile.followersCount || 0}</span>
              <span className="text-[#475569]">Followers</span>
            </div>
          </div>

          <div className="mt-4 text-[#475569] text-sm flex items-center justify-center sm:justify-start gap-4">
            <span>Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
          </div>
        </div>
      </div>
      
      {/* Tabs */}
      <div className="border-b border-[#E2E8F0] mb-6">
        <div className="flex gap-8">
          <button className="pb-3 text-[#0F172A] font-medium border-b-2 border-[#2563EB]">Posts</button>
          <button className="pb-3 text-[#475569] font-medium hover:text-[#0F172A]">Replies</button>
        </div>
      </div>

      {/* Feed */}
      <div className="mt-6">
        {postsLoading ? (
          <div className="flex justify-center py-12">
            <span className="spinner border-[#0F172A] border-t-transparent w-8 h-8"></span>
          </div>
        ) : posts.length > 0 ? (
          <div className="space-y-4">
            {posts.map(post => (
              <PostCard 
                key={post._id} 
                post={post} 
                isOwner={currentUser?._id === post.user._id}
                onDelete={handleDeletePost}
                currentUser={currentUser}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-[#475569]">No posts yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
