import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';

const EditProfile = () => {
  const { user } = useContext(AuthContext); 
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setBio(user.bio || '');
      setPreview(user.avatar && user.avatar !== 'default_avatar.png' ? user.avatar : null);
    }
  }, [user]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatar(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('bio', bio);
      if (avatar) {
        formData.append('avatar', avatar);
      }

      await api.put('/users/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      toast.success('Profile updated');
      window.location.href = `/profile/${user._id}`;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <h2 className="text-2xl font-bold text-[#0F172A] mb-8">Edit Profile</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Avatar Upload */}
        <div className="flex items-center gap-6">
          <div className="relative group">
            {preview ? (
              <img src={preview} alt="Preview" className="w-20 h-20 rounded-full object-cover border border-[#E2E8F0]" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-[#E2E8F0] flex items-center justify-center border border-[#E2E8F0]">
                 <span className="text-[#475569] text-lg">{name.charAt(0).toUpperCase()}</span>
              </div>
            )}
          </div>
          <div>
            <label htmlFor="avatar-upload" className="btn-secondary cursor-pointer text-sm">
              Change avatar
            </label>
            <input 
              id="avatar-upload" 
              type="file" 
              accept="image/*" 
              onChange={handleImageChange} 
              className="hidden" 
            />
            <p className="text-xs text-[#475569] mt-2">JPG, GIF or PNG. 1MB max.</p>
          </div>
        </div>

        {/* Inputs */}
        <div>
          <label className="block text-sm font-medium text-[#0F172A] mb-1">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#0F172A] mb-1">Bio</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            maxLength={160}
            className="input-field resize-none"
            placeholder="Write a short bio..."
          />
          <p className="text-xs text-[#475569] text-right mt-1">{bio.length}/160</p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
          <button 
            type="button" 
            onClick={() => navigate(-1)} 
            className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A]"
            disabled={isLoading}
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className={`btn-primary ${isLoading ? 'btn-disabled' : ''}`}
            disabled={isLoading}
          >
            {isLoading ? <span className="spinner"></span> : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditProfile;
