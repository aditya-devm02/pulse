import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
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

  useEffect(() => {
    fetchVideos();
  }, [filters, page]);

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
            {videos.map((video) => (
              <div key={video._id} className="video-card">
                <div className="video-card-header">
                  <h3>{video.originalName}</h3>
                  {video.sensitivityStatus && (
                    <span
                      className={`sensitivity-badge ${video.sensitivityStatus}`}
                    >
                      {video.sensitivityStatus === 'flagged' ? 'Flagged' : 'Safe'}
                    </span>
                  )}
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
            ))}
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