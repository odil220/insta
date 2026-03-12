const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const ExifParser = require('exif-parser');

const UPLOAD_DIR = process.env.UPLOAD_PATH || './uploads';

// Image processing configurations
const IMAGE_SIZES = {
  thumbnail: { width: 200, height: 200 },
  small: { width: 640, height: 640 },
  medium: { width: 1080, height: 1080 },
  large: { width: 1920, height: 1920 },
};

/**
 * Process uploaded image - resize, optimize, extract EXIF
 */
const processImage = async (filePath, type = 'post') => {
  try {
    const fileName = path.basename(filePath, path.extname(filePath));
    const outputDir = path.dirname(filePath);
    
    // Read original image
    const image = sharp(filePath);
    const metadata = await image.metadata();
    
    // Extract EXIF data if available
    const exifData = await extractExifData(filePath);
    
    // Process based on type
    let result = {
      original: `/uploads/${type === 'post' ? 'posts' : 'profiles'}/${path.basename(filePath)}`,
      thumbnail: null,
      small: null,
      medium: null,
      large: null,
      exifData,
    };
    
    if (type === 'post') {
      // Generate thumbnail
      const thumbnailPath = path.join(outputDir, `${fileName}_thumb.webp`);
      await image
        .resize(IMAGE_SIZES.thumbnail.width, IMAGE_SIZES.thumbnail.height, {
          fit: 'cover',
          position: 'center',
        })
        .webp({ quality: 80 })
        .toFile(thumbnailPath);
      result.thumbnail = `/uploads/posts/${path.basename(thumbnailPath)}`;
      
      // Generate small
      const smallPath = path.join(outputDir, `${fileName}_small.webp`);
      await image
        .resize(IMAGE_SIZES.small.width, IMAGE_SIZES.small.height, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toFile(smallPath);
      result.small = `/uploads/posts/${path.basename(smallPath)}`;
      
      // Generate medium
      const mediumPath = path.join(outputDir, `${fileName}_medium.webp`);
      await sharp(filePath)
        .resize(IMAGE_SIZES.medium.width, IMAGE_SIZES.medium.height, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 90 })
        .toFile(mediumPath);
      result.medium = `/uploads/posts/${path.basename(mediumPath)}`;
    }
    
    // Convert main image to WebP
    const webpPath = path.join(outputDir, `${fileName}.webp`);
    await sharp(filePath)
      .webp({ quality: 92 })
      .toFile(webpPath);
    
    result.original = `/uploads/${type === 'post' ? 'posts' : 'profiles'}/${path.basename(webpPath)}`;
    
    // If original wasn't WebP, delete the original
    if (!filePath.endsWith('.webp')) {
      fs.unlinkSync(filePath);
    }
    
    return result;
  } catch (error) {
    console.error('Image processing error:', error);
    throw error;
  }
};

/**
 * Extract EXIF data from image
 */
const extractExifData = async (filePath) => {
  try {
    const buffer = fs.readFileSync(filePath);
    const parser = ExifParser.create(buffer);
    const result = parser.parse();
    
    if (!result.tags) return null;
    
    const { tags } = result;
    
    return {
      camera: tags.Make && tags.Model ? `${tags.Make} ${tags.Model}` : null,
      lens: tags.LensModel || null,
      aperture: tags.FNumber ? `f/${tags.FNumber}` : null,
      shutterSpeed: tags.ExposureTime ? formatShutterSpeed(tags.ExposureTime) : null,
      iso: tags.ISO || null,
      focalLength: tags.FocalLength ? `${tags.FocalLength}mm` : null,
      location: tags.GPSLatitude && tags.GPSLongitude ? {
        type: 'Point',
        coordinates: [tags.GPSLongitude, tags.GPSLatitude],
      } : null,
      takenAt: tags.DateTimeOriginal ? new Date(tags.DateTimeOriginal * 1000) : null,
    };
  } catch (error) {
    // EXIF extraction failed, not critical
    return null;
  }
};

/**
 * Format shutter speed value
 */
const formatShutterSpeed = (value) => {
  if (value >= 1) {
    return `${value}s`;
  }
  const denominator = Math.round(1 / value);
  return `1/${denominator}s`;
};

/**
 * Generate profile picture thumbnail
 */
const processProfilePicture = async (filePath) => {
  try {
    const fileName = path.basename(filePath, path.extname(filePath));
    const outputDir = path.dirname(filePath);
    
    // Generate square thumbnail
    const thumbnailPath = path.join(outputDir, `${fileName}_profile.webp`);
    await sharp(filePath)
      .resize(200, 200, {
        fit: 'cover',
        position: 'center',
      })
      .webp({ quality: 90 })
      .toFile(thumbnailPath);
    
    // Convert main to WebP
    const webpPath = path.join(outputDir, `${fileName}.webp`);
    await sharp(filePath)
      .resize(500, 500, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 92 })
      .toFile(webpPath);
    
    // Delete original if not WebP
    if (!filePath.endsWith('.webp')) {
      fs.unlinkSync(filePath);
    }
    
    return {
      url: `/uploads/profiles/${path.basename(webpPath)}`,
      thumbnail: `/uploads/profiles/${path.basename(thumbnailPath)}`,
    };
  } catch (error) {
    console.error('Profile picture processing error:', error);
    throw error;
  }
};

/**
 * Delete image files
 */
const deleteImage = async (imagePath) => {
  try {
    if (!imagePath) return;
    
    const basePath = path.join(__dirname, '../../', 'uploads');
    const fullPath = path.join(basePath, imagePath.replace('/uploads/', ''));
    
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
    
    // Also delete variants
    const variants = ['_thumb', '_small', '_medium'];
    for (const variant of variants) {
      const variantPath = fullPath.replace('.webp', `${variant}.webp`);
      if (fs.existsSync(variantPath)) {
        fs.unlinkSync(variantPath);
      }
    }
  } catch (error) {
    console.error('Delete image error:', error);
  }
};

module.exports = {
  processImage,
  processProfilePicture,
  extractExifData,
  deleteImage,
  IMAGE_SIZES,
};
