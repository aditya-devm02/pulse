import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import './VideoPlayer.css';

const VideoPlayer = () => {
  const { id } = useParams();
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const videoRef = useRef(null);

  useEffect(() => {
    fetchVideo();
  }, [id]);

  const fetchVideo = async () => {
    try {
      const response = await axios.get(`/api/videos/${id}`);
      setVideo(response.data);
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to load video');
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  if (loading) {
    return <div className="loading">Loading video...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!video) {
    return <div className="error">Video not found</div>;
  }

  if (video.status !== 'completed' && video.status !== 'flagged') {
    return (
      <div className="video-player-container">
        <div className="error">
          Video is not ready for playback. Status: {video.status}
        </div>
      </div>
    );
  }

  const token = localStorage.getItem('token');
  const videoUrl = token
    ? `/api/videos/${video._id}/stream?token=${encodeURIComponent(token)}`
    : `/api/videos/${video._id}/stream`;

  return (
    <div className="video-player-container">
      <div className="video-header">
        <h1>{video.originalName}</h1>
        {video.sensitivityStatus && (
          <span className={`sensitivity-badge ${video.sensitivityStatus}`}>
            {video.sensitivityStatus === 'flagged' ? 'Flagged' : 'Safe'}
          </span>
        )}
      </div>

      <div className="video-player-wrapper">
        <video
          ref={videoRef}
          controls
          className="video-player"
          src={videoUrl}
          preload="metadata"
        >
          Your browser does not support the video tag.
        </video>
      </div>

      <div className="video-details">
        <div className="detail-section">
          <h2>Video Information</h2>
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Status:</span>
              <span className="detail-value">{video.status}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Size:</span>
              <span className="detail-value">{formatFileSize(video.size)}</span>
            </div>
            {video.duration && (
              <div className="detail-item">
                <span className="detail-label">Duration:</span>
                <span className="detail-value">{formatDuration(video.duration)}</span>
              </div>
            )}
            {video.metadata && video.metadata.width && (
              <>
                <div className="detail-item">
                  <span className="detail-label">Resolution:</span>
                  <span className="detail-value">
                    {video.metadata.width}x{video.metadata.height}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Codec:</span>
                  <span className="detail-value">{video.metadata.codec}</span>
                </div>
              </>
            )}
            {video.sensitivityScore !== null && (
              <div className="detail-item">
                <span className="detail-label">Sensitivity Score:</span>
                <span className="detail-value">{video.sensitivityScore}/100</span>
              </div>
            )}
            <div className="detail-item">
              <span className="detail-label">Uploaded:</span>
              <span className="detail-value">
                {new Date(video.createdAt).toLocaleString()}
              </span>
            </div>
            {video.uploadedBy && (
              <div className="detail-item">
                <span className="detail-label">Uploaded By:</span>
                <span className="detail-value">{video.uploadedBy.username}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;