import { useState } from 'react';
import axios from 'axios';
import './VideoUpload.css';

const VideoUpload = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (!selectedFile.type.startsWith('video/')) {
        setError('Please select a video file');
        return;
      }
      if (selectedFile.size > 500 * 1024 * 1024) {
        setError('File size must be less than 500MB');
        return;
      }
      setFile(selectedFile);
      setError('');
      setSuccess(false);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess(false);
    setProgress(0);

    const formData = new FormData();
    formData.append('video', file);

    try {
      const response = await axios.post('/api/videos/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setProgress(percentCompleted);
        }
      });

      setSuccess(true);
      setFile(null);
      document.getElementById('file-input').value = '';
      if (onUploadSuccess) {
        onUploadSuccess(response.data.video);
      }
      setTimeout(() => {
        setSuccess(false);
        setProgress(0);
      }, 3000);
    } catch (error) {
      setError(
        error.response?.data?.message || 'Upload failed. Please try again.'
      );
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="video-upload">
      <div className="upload-area">
        <input
          id="file-input"
          type="file"
          accept="video/*"
          onChange={handleFileChange}
          disabled={uploading}
          className="file-input"
        />
        <div className="file-info">
          {file ? (
            <div>
              <p className="file-name">{file.name}</p>
              <p className="file-size">
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          ) : (
            <p className="file-placeholder">Select a video file</p>
          )}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && (
        <div className="success-message">
          Video uploaded successfully! Processing will begin shortly.
        </div>
      )}

      {uploading && (
        <div className="upload-progress">
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
            <span className="progress-text">{progress}%</span>
          </div>
        </div>
      )}

      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="upload-btn"
      >
        {uploading ? 'Uploading...' : 'Upload Video'}
      </button>
    </div>
  );
};

export default VideoUpload;