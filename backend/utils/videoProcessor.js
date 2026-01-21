import ffmpeg from 'fluent-ffmpeg';
import { promisify } from 'util';
import { stat } from 'fs/promises';
import path from 'path';

/**
 * Simulates sensitivity analysis of video content
 * In a real implementation, this would use ML models or external APIs
 */
export const analyzeSensitivity = async (videoPath) => {
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Simulate sensitivity analysis
  // This is a placeholder - real implementation would analyze video frames
  const sensitivityScore = Math.random() * 100;
  const sensitivityStatus = sensitivityScore > 70 ? 'flagged' : 'safe';
  
  return {
    status: sensitivityStatus,
    score: Math.round(sensitivityScore)
  };
};

/**
 * Get video metadata using ffmpeg
 * Falls back to default values if FFmpeg is not available
 */
export const getVideoMetadata = async (videoPath) => {
  return new Promise((resolve) => {
    // Check if ffprobe is available
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err) {
        // FFmpeg not available - return default metadata
        console.warn('FFmpeg not available, using default metadata:', err.message);
        resolve({
          duration: 0,
          width: 0,
          height: 0,
          codec: 'unknown',
          bitrate: 0,
          size: 0
        });
        return;
      }
      
      const videoStream = metadata.streams.find(stream => stream.codec_type === 'video');
      const audioStream = metadata.streams.find(stream => stream.codec_type === 'audio');
      
      resolve({
        duration: metadata.format.duration || 0,
        width: videoStream?.width || 0,
        height: videoStream?.height || 0,
        codec: videoStream?.codec_name || 'unknown',
        bitrate: metadata.format.bit_rate ? parseInt(metadata.format.bit_rate) : 0,
        size: metadata.format.size ? parseInt(metadata.format.size) : 0
      });
    });
  });
};

/**
 * Process video - analyze sensitivity and extract metadata
 */
export const processVideo = async (videoPath, videoId, io, userId) => {
  try {
    // Emit processing started
    io.to(`user_${userId}`).emit('video:processing', {
      videoId,
      status: 'processing',
      progress: 0
    });

    // Get video metadata (10-30% progress)
    io.to(`user_${userId}`).emit('video:processing', {
      videoId,
      status: 'processing',
      progress: 10,
      message: 'Extracting video metadata...'
    });

    let metadata;
    try {
      metadata = await getVideoMetadata(videoPath);
    } catch (error) {
      // If metadata extraction fails, use defaults
      console.warn('Metadata extraction failed, using defaults:', error.message);
      metadata = {
        duration: 0,
        width: 0,
        height: 0,
        codec: 'unknown',
        bitrate: 0,
        size: 0
      };
    }

    io.to(`user_${userId}`).emit('video:processing', {
      videoId,
      status: 'processing',
      progress: 30,
      message: 'Analyzing content...'
    });

    // Analyze sensitivity (30-90% progress)
    const sensitivity = await analyzeSensitivity(videoPath);

    io.to(`user_${userId}`).emit('video:processing', {
      videoId,
      status: 'processing',
      progress: 90,
      message: 'Finalizing...'
    });

    // Simulate final processing
    await new Promise(resolve => setTimeout(resolve, 500));

    io.to(`user_${userId}`).emit('video:processing', {
      videoId,
      status: 'completed',
      progress: 100,
      message: 'Processing complete',
      sensitivityStatus: sensitivity.status,
      sensitivityScore: sensitivity.score
    });

    return {
      ...metadata,
      sensitivityStatus: sensitivity.status,
      sensitivityScore: sensitivity.score,
      status: sensitivity.status === 'flagged' ? 'flagged' : 'completed'
    };
  } catch (error) {
    io.to(`user_${userId}`).emit('video:processing', {
      videoId,
      status: 'failed',
      progress: 0,
      message: error.message
    });
    throw error;
  }
};