import React, { useState, useEffect, useContext } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import PostCard from '../components/PostCard';

const Search = () => {
  const { user } = useContext(AuthContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [type, setType] = useState('users'); // 'users' or 'posts'
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchResults = async () => {
      if (!query) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const res = await api.get(`/search?q=${encodeURIComponent(query)}&type=${type}`);
        setResults(res.data.data);
      } catch (err) {
        console.error('Search failed');
      } finally {
        setLoading(false);
      }
    };
    
    // Simple debounce
    const timer = setTimeout(() => {
      fetchResults();
    }, 300);
    return () => clearTimeout(timer);
  }, [query, type]);

  const handleSearch = (e) => {
    setSearchParams({ q: e.target.value });
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <input
        type="text"
        placeholder="Search Nexus..."
        value={query}
        onChange={handleSearch}
        className="w-full bg-white border-2 border-[#E2E8F0] rounded-xl py-3 px-4 text-lg text-[#0F172A] focus:outline-none focus:border-[#2563EB] transition-colors mb-6 shadow-sm"
        autoFocus
      />

      <div className="flex border-b border-[#E2E8F0] mb-6">
        <button 
          onClick={() => setType('users')}
          className={`pb-3 px-4 font-medium transition-colors ${type === 'users' ? 'border-b-2 border-[#2563EB] text-[#0F172A]' : 'text-[#475569] hover:text-[#0F172A]'}`}
        >
          Users
        </button>
        <button 
          onClick={() => setType('posts')}
          className={`pb-3 px-4 font-medium transition-colors ${type === 'posts' ? 'border-b-2 border-[#2563EB] text-[#0F172A]' : 'text-[#475569] hover:text-[#0F172A]'}`}
        >
          Posts
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <span className="spinner border-[#0F172A] border-t-transparent w-8 h-8"></span>
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-4">
          {type === 'users' ? (
            results.map(user => (
              <Link key={user._id} to={`/profile/${user._id}`} className="card-surface p-4 flex items-center gap-4 hover:bg-[#F8FAFC] transition-colors">
                <div className="w-12 h-12 rounded-full bg-[#E2E8F0] flex-shrink-0 overflow-hidden">
                  {user.avatar && user.avatar !== 'default_avatar.png' ? <img src={user.avatar} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center text-[#475569] font-medium">{user.name.charAt(0)}</div>}
                </div>
                <div>
                  <h4 className="font-bold text-[#0F172A]">{user.name}</h4>
                  <p className="text-sm text-[#475569]">@{user.email.split('@')[0]}</p>
                </div>
              </Link>
            ))
          ) : (
            results.map(post => <PostCard key={post._id} post={post} currentUser={user} isOwner={user?._id === post.user._id} />)
          )}
        </div>
      ) : query ? (
        <p className="text-center text-[#475569] py-12">No results found for "{query}".</p>
      ) : (
        <p className="text-center text-[#475569] py-12">Start typing to search.</p>
      )}
    </div>
  );
};

export default Search;
