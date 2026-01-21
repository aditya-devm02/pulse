import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import './VideoLibrary.css';

const VideoLibrary = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    sensitivityStatus: ''
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    fetchVideos();
  }, [filters, page]);

  useEffect(() => {
    // Load users for assignment (admin only)
    const loadUsers = async () => {
      if (user?.role !== 'admin') return;
      try {
        const res = await axios.get('/api/users');
        setUsers(res.data);
      } catch (error) {
        console.error('Error fetching users for assignment', error);
      }
    };
    loadUsers();
  }, [user]);

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '12',
        ...filters
      });
      const response = await axios.get(`/api/videos?${params}`);
      setVideos(response.data.videos);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error fetching videos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleAssign = async (videoId, viewerIds) => {
    // Allow assigning to zero (to clear) or many viewers
    if (!Array.isArray(viewerIds)) return;
    setAssigning(true);
    try {
      await axios.patch(`/api/videos/${videoId}/assign`, {
        assignedUserIds: viewerIds
      });
      // Refresh to show updated assignments
      fetchVideos();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to assign video');
    } finally {
      setAssigning(false);
    }
  };

  const handleDeleteVideo = async (videoId) => {
    if (!window.confirm('Are you sure you want to delete this video? This action cannot be undone.')) {
      return;
    }

    try {
      await axios.delete(`/api/videos/${videoId}`);
      // Refresh the video list
      fetchVideos();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to delete video');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return '#27ae60';
      case 'processing':
        return '#f39c12';
      case 'flagged':
        return '#e74c3c';
      case 'failed':
        return '#c0392b';
      default:
        return '#95a5a6';
    }
  };

  if (loading && videos.length === 0) {
    return <div className="loading">Loading videos...</div>;
  }

  return (
    <div className="video-library">
      <h1>Video Library</h1>

      <div className="filters">
        <div className="filter-group">
          <label>Status</label>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            <option value="uploading">Uploading</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="flagged">Flagged</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Sensitivity</label>
          <select
            value={filters.sensitivityStatus}
            onChange={(e) =>
              handleFilterChange('sensitivityStatus', e.target.value)
            }
          >
            <option value="">All</option>
            <option value="safe">Safe</option>
            <option value="flagged">Flagged</option>
          </select>
        </div>
      </div>

      {videos.length === 0 ? (
        <div className="no-videos">No videos found.</div>
      ) : (
        <>
          <div className="video-grid">
            {videos.map((video) => {
              const canDelete = () => {
                // Admin can delete any video
                if (user?.role === 'admin') return true;
                // Editor can delete their own videos
                if (user?.role === 'editor' && video.uploadedBy?._id === user._id) return true;
                return false;
              };

              const viewerOptions = users.filter((u) => u.role === 'viewer');

              return (
              <div key={video._id} className="video-card">
                <div className="video-card-header">
                  <h3>{video.originalName}</h3>
                  <div className="video-card-actions">
                    {video.sensitivityStatus && (
                      <span
                        className={`sensitivity-badge ${video.sensitivityStatus}`}
                      >
                        {video.sensitivityStatus === 'flagged' ? 'Flagged' : 'Safe'}
                      </span>
                    )}
                    {canDelete() && (
                      <button
                        className="delete-video-btn"
                        onClick={() => handleDeleteVideo(video._id)}
                        title="Delete video"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
                <div className="video-card-body">
                  <p className="video-info">
                    Status:{' '}
                    <span style={{ color: getStatusColor(video.status) }}>
                      {video.status}
                    </span>
                  </p>
                  {video.status === 'processing' && (
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{ width: `${video.processingProgress || 0}%` }}
                      />
                      <span className="progress-text">
                        {video.processingProgress || 0}%
                      </span>
                    </div>
                  )}
                  <p className="video-meta">
                    Size: {(video.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                  {video.duration && (
                    <p className="video-meta">
                      Duration: {Math.floor(video.duration / 60)}:
                      {String(Math.floor(video.duration % 60)).padStart(2, '0')}
                    </p>
                  )}
                  <p className="video-meta">
                    Uploaded: {new Date(video.createdAt).toLocaleDateString()}
                  </p>
                  {video.uploadedBy && (
                    <p className="video-meta">By: {video.uploadedBy.username}</p>
                  )}
                  {Array.isArray(video.assignedTo) && video.assignedTo.length > 0 && (
                    <p className="video-meta">
                      Assigned to:{' '}
                      {video.assignedTo.map((u) => u.username).join(', ')}
                    </p>
                  )}
                  {user?.role === 'admin' && viewerOptions.length > 0 && (
                    <div className="assign-row">
                      <select
                        className="assign-select"
                        multiple
                        value={
                          Array.isArray(video.assignedTo)
                            ? video.assignedTo
                                .filter((u) => u.role === 'viewer')
                                .map((u) => u._id)
                            : []
                        }
                        onChange={(e) => {
                          const selectedIds = Array.from(
                            e.target.selectedOptions
                          ).map((opt) => opt.value);
                          handleAssign(video._id, selectedIds);
                        }}
                        disabled={assigning}
                      >
                        {viewerOptions.map((viewer) => (
                          <option key={viewer._id} value={viewer._id}>
                            {viewer.username}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
                {video.status === 'completed' && (
                  <Link
                    to={`/videos/${video._id}`}
                    className="view-video-btn"
                  >
                    View Video
                  </Link>
                )}
              </div>
            );
            })}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default VideoLibrary;