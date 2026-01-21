import { useState, useEffect } from 'react';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import VideoUpload from '../components/VideoUpload';
import './Dashboard.css';

const Dashboard = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const socket = useSocket();
  const { user } = useAuth();

  useEffect(() => {
    fetchVideos();
  }, []);

  useEffect(() => {
    if (socket) {
      socket.on('video:processing', (data) => {
        setVideos((prevVideos) =>
          prevVideos.map((video) =>
            video._id === data.videoId
              ? {
                  ...video,
                  status: data.status,
                  processingProgress: data.progress,
                  sensitivityStatus: data.sensitivityStatus || video.sensitivityStatus,
                  sensitivityScore: data.sensitivityScore || video.sensitivityScore
                }
              : video
          )
        );
      });
    }

    return () => {
      if (socket) {
        socket.off('video:processing');
      }
    };
  }, [socket]);

  const fetchVideos = async () => {
    try {
      const response = await axios.get('/api/videos?limit=10');
      setVideos(response.data.videos);
    } catch (error) {
      console.error('Error fetching videos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSuccess = (video) => {
    setVideos((prev) => [video, ...prev]);
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      <p className="welcome-message">
        Welcome, {user?.username}! ({user?.role})
      </p>

      {(user?.role === 'editor' || user?.role === 'admin') && (
        <div className="upload-section">
          <h2>Upload Video</h2>
          <VideoUpload onUploadSuccess={handleUploadSuccess} />
        </div>
      )}

      <div className="recent-videos">
        <h2>Recent Videos</h2>
        {videos.length === 0 ? (
          <p className="no-videos">No videos uploaded yet.</p>
        ) : (
          <div className="video-grid">
            {videos.map((video) => (
              <VideoCard key={video._id} video={video} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const VideoCard = ({ video }) => {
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

  const getSensitivityBadge = () => {
    if (video.sensitivityStatus === 'flagged') {
      return <span className="sensitivity-badge flagged">Flagged</span>;
    } else if (video.sensitivityStatus === 'safe') {
      return <span className="sensitivity-badge safe">Safe</span>;
    }
    return null;
  };

  return (
    <div className="video-card">
      <div className="video-card-header">
        <h3>{video.originalName}</h3>
        {getSensitivityBadge()}
      </div>
      <div className="video-card-body">
        <p className="video-info">
          Status: <span style={{ color: getStatusColor(video.status) }}>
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
        {Array.isArray(video.assignedTo) && video.assignedTo.length > 0 && (
          <p className="video-meta">
            Assigned to: {video.assignedTo.map((u) => u.username).join(', ')}
          </p>
        )}
      </div>
      {video.status === 'completed' && (
        <a
          href={`/videos/${video._id}`}
          className="view-video-btn"
        >
          View Video
        </a>
      )}
    </div>
  );
};

export default Dashboard;