import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { createReadStream, statSync } from 'fs';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import Video from '../models/Video.js';
import User from '../models/User.js';
import { protect, authorize, ensureOrganizationAccess } from '../middleware/auth.js';
import { processVideo } from '../utils/videoProcessor.js';
import { getSocketIO } from '../utils/socketManager.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, '../uploads/videos');
fs.mkdir(uploadDir, { recursive: true }).catch(console.error);

// Multer configuration
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const fileFilter = (req, file, cb) => {
  // Accept video files
  if (file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('Only video files are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 500 * 1024 * 1024 // 500MB limit
  }
});

// Upload video
router.post('/upload', protect, authorize('editor', 'admin'), upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No video file uploaded' });
    }

    const video = await Video.create({
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: req.file.path,
      size: req.file.size,
      mimetype: req.file.mimetype,
      status: 'uploading',
      uploadedBy: req.user._id,
      organization: req.user.organization
    });

    // Process video asynchronously
    const io = getSocketIO();
    processVideo(video.path, video._id.toString(), io, req.user._id.toString())
      .then(async (result) => {
        await Video.findByIdAndUpdate(video._id, {
          status: result.status,
          processingProgress: 100,
          sensitivityStatus: result.sensitivityStatus,
          sensitivityScore: result.sensitivityScore,
          duration: result.duration,
          metadata: {
            width: result.width,
            height: result.height,
            codec: result.codec,
            bitrate: result.bitrate
          },
          updatedAt: new Date()
        });
      })
      .catch(async (error) => {
        console.error('Video processing error:', error);
        await Video.findByIdAndUpdate(video._id, {
          status: 'failed',
          updatedAt: new Date()
        });
      });

    res.status(201).json({
      message: 'Video uploaded successfully',
      video: {
        _id: video._id,
        filename: video.filename,
        originalName: video.originalName,
        size: video.size,
        status: video.status,
        createdAt: video.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all videos (filtered by user's organization and role)
router.get('/', protect, async (req, res) => {
  try {
    const { status, sensitivityStatus, page = 1, limit = 10 } = req.query;
    const baseQuery = { organization: req.user.organization };
    let query = { ...baseQuery };

    // Viewers: only videos explicitly assigned to them or uploaded by them
    if (req.user.role === 'viewer') {
      query = {
        ...baseQuery,
        $or: [
          { uploadedBy: req.user._id },
          { assignedTo: req.user._id }
        ]
      };
    }

    if (status) {
      query.status = status;
    }

    if (sensitivityStatus) {
      query.sensitivityStatus = sensitivityStatus;
    }

    const videos = await Video.find(query)
      .populate('uploadedBy', 'username email')
      .populate('assignedTo', 'username email role')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Video.countDocuments(query);

    res.json({
      videos,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single video
router.get('/:id', protect, async (req, res) => {
  try {
    const video = await Video.findOne({
      _id: req.params.id,
      organization: req.user.organization
    })
      .populate('uploadedBy', 'username email')
      .populate('assignedTo', 'username email role');

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if viewer has access: must be uploader or explicitly assigned
    if (req.user.role === 'viewer') {
      const isUploader = video.uploadedBy._id.toString() === req.user._id.toString();
      const isAssigned =
        Array.isArray(video.assignedTo) &&
        video.assignedTo.some((u) => u._id.toString() === req.user._id.toString());
      if (!isUploader && !isAssigned) {
        return res.status(403).json({ message: 'Not authorized to view this video' });
      }
    }

    res.json(video);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Auth helper for streaming: HTML5 <video> can't send Authorization headers reliably,
// so we also accept a JWT token via ?token= for the stream endpoint only.
const protectStream = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.query.token) {
      token = req.query.token;
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

// Stream video with range request support
router.get('/:id/stream', protectStream, async (req, res) => {
  try {
    const video = await Video.findOne({
      _id: req.params.id,
      organization: req.user.organization
    });

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    if (video.status !== 'completed' && video.status !== 'flagged') {
      return res.status(400).json({ message: 'Video is not ready for streaming' });
    }

    const videoPath = video.path;
    const stat = statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': video.mimetype,
      };

      res.writeHead(206, head);
      const stream = createReadStream(videoPath, { start, end });
      stream.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': video.mimetype,
        'Accept-Ranges': 'bytes',
      };
      res.writeHead(200, head);
      const stream = createReadStream(videoPath);
      stream.pipe(res);
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete video
router.delete('/:id', protect, authorize('editor', 'admin'), async (req, res) => {
  try {
    const video = await Video.findOne({
      _id: req.params.id,
      organization: req.user.organization
    });

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if user owns the video or is admin
    if (req.user.role !== 'admin' && video.uploadedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this video' });
    }

    // Delete file from filesystem
    try {
      await fs.unlink(video.path);
    } catch (error) {
      console.error('Error deleting video file:', error);
    }

    await Video.findByIdAndDelete(video._id);

    res.json({ message: 'Video deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Assign video to viewers (Editor/Admin)
router.patch('/:id/assign', protect, authorize('editor', 'admin'), async (req, res) => {
  try {
    const { assignedUserIds } = req.body;

    if (!Array.isArray(assignedUserIds)) {
      return res.status(400).json({ message: 'assignedUserIds must be an array of user IDs' });
    }

    // Ensure all users exist and belong to same organization
    const users = await User.find({
      _id: { $in: assignedUserIds },
      organization: req.user.organization
    }).select('_id');

    if (users.length !== assignedUserIds.length) {
      return res.status(400).json({ message: 'One or more users not found in this organization' });
    }

    const video = await Video.findOneAndUpdate(
      {
        _id: req.params.id,
        organization: req.user.organization
      },
      { assignedTo: assignedUserIds },
      { new: true }
    )
      .populate('uploadedBy', 'username email')
      .populate('assignedTo', 'username email role');

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    res.json({ message: 'Assignments updated', video });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;