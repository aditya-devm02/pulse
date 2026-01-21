import mongoose from 'mongoose';

const videoSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  mimetype: {
    type: String,
    required: true
  },
  duration: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['uploading', 'processing', 'completed', 'failed', 'flagged'],
    default: 'uploading'
  },
  processingProgress: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  sensitivityStatus: {
    type: String,
    enum: ['safe', 'flagged'],
    default: null
  },
  sensitivityScore: {
    type: Number,
    default: null,
    min: 0,
    max: 100
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Users (typically viewers) this video is explicitly assigned to
  assignedTo: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  ],
  organization: {
    type: String,
    required: true
  },
  metadata: {
    width: Number,
    height: Number,
    codec: String,
    bitrate: Number
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

videoSchema.index({ uploadedBy: 1, createdAt: -1 });
videoSchema.index({ assignedTo: 1 });
videoSchema.index({ organization: 1, status: 1 });
videoSchema.index({ sensitivityStatus: 1 });

const Video = mongoose.model('Video', videoSchema);

export default Video;