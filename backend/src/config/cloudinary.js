const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload a file buffer to Cloudinary as a raw asset (xlsx/xls/csv are not images).
 * @param {Buffer} buffer  - file contents from multer memory storage
 * @param {string} filename - original file name, used to build the public id
 * @returns {Promise<{ url: string, publicId: string, bytes: number }>}
 */
function uploadBuffer(buffer, filename) {
  return new Promise((resolve, reject) => {
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw',
        folder: 'excel-analytics',
        public_id: `${Date.now()}-${safeName}`,
        use_filename: false,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id, bytes: result.bytes });
      }
    );
    stream.end(buffer);
  });
}

/**
 * Delete a raw asset from Cloudinary. Errors are swallowed by callers that
 * still want to remove the DB record even if the remote delete fails.
 */
function deleteAsset(publicId) {
  return cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
}

module.exports = { cloudinary, uploadBuffer, deleteAsset };
