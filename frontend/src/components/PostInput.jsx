import React, { useState } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import { Image, Globe, Lock, Users } from 'lucide-react';

const PostInput = ({ user, onPostCreated }) => {
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [visibility, setVisibility] = useState('public');
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + images.length > 4) {
      toast.error('Maximum 4 images allowed');
      return;
    }
    setImages(prev => [...prev, ...files]);
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() && images.length === 0) return;

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('text', text);
      formData.append('visibility', visibility);
      images.forEach(img => {
        formData.append('images', img);
      });

      const res = await api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setText('');
      setImages([]);
      if (onPostCreated) onPostCreated(res.data.data);
      toast.success('Posted successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create post');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="card-surface p-4 sm:p-5 mb-6">
      <form onSubmit={handleSubmit}>
        <div className="flex gap-4">
          <div className="flex-shrink-0 hidden sm:block">
            {user.avatar && user.avatar !== 'default_avatar.png' ? (
              <img src={user.avatar} alt="Avatar" className="w-10 h-10 rounded-full object-cover border border-[#E2E8F0]" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#E2E8F0] flex items-center justify-center border border-[#E2E8F0]">
                <span className="text-[#475569] font-medium">{user.name.charAt(0).toUpperCase()}</span>
              </div>
            )}
          </div>
          
          <div className="flex-grow">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="What's on your mind?"
              className="w-full bg-transparent border-none focus:ring-0 text-[#0F172A] placeholder-[#475569] resize-none min-h-[80px] text-lg"
              disabled={isLoading}
            />

            {/* Image Previews */}
            {images.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3 mt-2">
                {images.map((img, idx) => (
                  <div key={idx} className="relative w-20 h-20">
                    <img src={URL.createObjectURL(img)} alt="Preview" className="w-full h-full object-cover rounded-lg border border-[#E2E8F0]" />
                    <button 
                      type="button" 
                      onClick={() => removeImage(idx)} 
                      className="absolute -top-2 -right-2 bg-[#DC2626] text-white rounded-full w-5 h-5 flex items-center justify-center text-xs shadow-md"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between items-center border-t border-[#E2E8F0] pt-3 mt-2">
              <div className="flex items-center gap-4">
                <label className="cursor-pointer text-[#2563EB] hover:bg-blue-50 p-2 rounded-full transition-colors" title="Add Image">
                  <Image size={20} />
                  <input type="file" multiple accept="image/*" className="hidden" onChange={handleImageChange} disabled={isLoading} />
                </label>
                
                <div className="relative">
                  <button 
                    type="button" 
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="text-[#2563EB] hover:bg-blue-50 p-2 rounded-full transition-colors flex items-center gap-1"
                    title="Post Visibility"
                  >
                    {visibility === 'public' && <Globe size={18} />}
                    {visibility === 'followers' && <Users size={18} />}
                    {visibility === 'private' && <Lock size={18} />}
                  </button>
                  
                  {showDropdown && (
                    <div className="absolute top-full mt-1 left-0 bg-white border border-[#E2E8F0] rounded-lg shadow-lg z-50 w-32 py-1">
                      <button type="button" onClick={() => { setVisibility('public'); setShowDropdown(false); }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-[#F8FAFC]">Public</button>
                      <button type="button" onClick={() => { setVisibility('followers'); setShowDropdown(false); }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-[#F8FAFC]">Followers</button>
                      <button type="button" onClick={() => { setVisibility('private'); setShowDropdown(false); }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-[#F8FAFC]">Private</button>
                    </div>
                  )}
                </div>
              </div>

              <button 
                type="submit" 
                className={`btn-primary px-6 py-1.5 rounded-full font-bold ${isLoading || (!text.trim() && images.length === 0) ? 'opacity-50 cursor-not-allowed' : ''}`}
                disabled={isLoading || (!text.trim() && images.length === 0)}
              >
                {isLoading ? <span className="spinner w-4 h-4"></span> : 'Post'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default PostInput;
