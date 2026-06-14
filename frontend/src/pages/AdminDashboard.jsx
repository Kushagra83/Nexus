import React, { useState, useEffect, useContext } from 'react';
import { Navigate } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { Shield, Trash2, Ban, CheckCircle } from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchReports();
    } else {
      setLoading(false);
    }
  }, [user, filter]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/moderation/admin/reports?status=${filter}`);
      setReports(res.data.data);
    } catch (err) {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await api.put(`/moderation/admin/reports/${id}`, { status });
      setReports(reports.filter(r => r._id !== id));
      toast.success(`Report marked as ${status}`);
    } catch (err) {
      toast.error('Update failed');
    }
  };

  const handleDeletePost = async (reportId, postId) => {
    if (window.confirm('Delete this post permanently?')) {
      try {
        await api.delete(`/moderation/admin/posts/${postId}`);
        setReports(reports.filter(r => r._id !== reportId));
        toast.success('Post deleted');
      } catch (err) {
        toast.error('Delete failed');
      }
    }
  };

  const handleBanUser = async (reportId, userId) => {
    if (window.confirm('Ban this user permanently? This cannot be undone.')) {
      try {
        await api.delete(`/moderation/admin/users/${userId}`);
        setReports(reports.filter(r => r.reportedItemId?._id !== userId));
        toast.success('User banned');
      } catch (err) {
        toast.error('Ban failed');
      }
    }
  };

  if (loading) return <div className="text-center py-20"><span className="spinner border-[#0F172A] border-t-transparent w-8 h-8"></span></div>;

  if (!user || user.role !== 'admin') {
    return <Navigate to="/" />;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Shield className="text-[#DC2626]" size={32} />
        <h1 className="text-3xl font-bold text-[#0F172A]">Moderation Dashboard</h1>
      </div>

      <div className="flex border-b border-[#E2E8F0] mb-6">
        <button onClick={() => setFilter('pending')} className={`pb-3 px-4 font-medium transition-colors ${filter === 'pending' ? 'border-b-2 border-[#2563EB] text-[#0F172A]' : 'text-[#475569]'}`}>Pending</button>
        <button onClick={() => setFilter('reviewed')} className={`pb-3 px-4 font-medium transition-colors ${filter === 'reviewed' ? 'border-b-2 border-[#2563EB] text-[#0F172A]' : 'text-[#475569]'}`}>Reviewed</button>
        <button onClick={() => setFilter('resolved')} className={`pb-3 px-4 font-medium transition-colors ${filter === 'resolved' ? 'border-b-2 border-[#2563EB] text-[#0F172A]' : 'text-[#475569]'}`}>Resolved</button>
      </div>

      <div className="space-y-4">
        {reports.length === 0 ? (
          <p className="text-center text-[#475569] py-12">No reports found.</p>
        ) : (
          reports.map(report => (
            <div key={report._id} className="card-surface p-5 flex flex-col md:flex-row gap-6">
              <div className="flex-grow">
                <div className="flex items-center gap-2 mb-2 text-sm">
                  <span className="font-bold text-[#DC2626] uppercase text-xs tracking-wide">{report.reportedItemType} REPORT</span>
                  <span className="text-[#475569]">•</span>
                  <span className="text-[#475569]">Reported by {report.reporter?.email || 'Unknown'}</span>
                  <span className="text-[#475569]">•</span>
                  <span className="text-[#475569]">{new Date(report.createdAt).toLocaleDateString()}</span>
                </div>
                
                <p className="text-[#0F172A] font-medium mb-4">Reason: {report.reason}</p>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4">
                  <h4 className="text-xs font-bold text-[#475569] uppercase mb-2">Reported Content Preview</h4>
                  {report.reportedItemId ? (
                    report.reportedItemType === 'Post' ? (
                      <p className="text-sm text-[#0F172A] italic">"{report.reportedItemId.text}"</p>
                    ) : (
                      <p className="text-sm text-[#0F172A]">User: {report.reportedItemId.name} ({report.reportedItemId.email})</p>
                    )
                  ) : (
                    <p className="text-sm text-[#DC2626] italic">Content has already been deleted.</p>
                  )}
                </div>
              </div>

              <div className="flex flex-row md:flex-col gap-2 min-w-[140px]">
                {filter === 'pending' && (
                  <button onClick={() => handleStatusUpdate(report._id, 'reviewed')} className="btn-secondary w-full py-2 text-sm">Mark Reviewed</button>
                )}
                {filter !== 'resolved' && (
                  <button onClick={() => handleStatusUpdate(report._id, 'resolved')} className="btn-secondary w-full py-2 text-sm">Dismiss Report</button>
                )}
                
                <hr className="my-2 border-[#E2E8F0] hidden md:block" />

                {report.reportedItemId && report.reportedItemType === 'Post' && (
                  <button onClick={() => handleDeletePost(report._id, report.reportedItemId._id)} className="btn-primary bg-[#DC2626] hover:bg-[#B91C1C] w-full py-2 text-sm flex items-center justify-center gap-2">
                    <Trash2 size={16} /> Delete Post
                  </button>
                )}
                
                {report.reportedItemId && (
                  <button onClick={() => handleBanUser(report._id, report.reportedItemType === 'User' ? report.reportedItemId._id : report.reportedItemId.user)} className="bg-black text-white hover:bg-gray-800 rounded-xl font-medium w-full py-2 text-sm transition-colors flex items-center justify-center gap-2">
                    <Ban size={16} /> Ban User
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
