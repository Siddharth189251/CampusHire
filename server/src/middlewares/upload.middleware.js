import multer from 'multer';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const storage = multer.memoryStorage();

function pdfFileFilter(req, file, cb) {
  const isPdfMime = file?.mimetype === 'application/pdf';
  const isPdfExt = file?.originalname?.toLowerCase().endsWith('.pdf');

  if (!isPdfMime || !isPdfExt) {
    const err = new Error('Invalid file type. Only PDF files (application/pdf) are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }

  return cb(null, true);
}

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: pdfFileFilter,
});

/**
 * Wraps multer.single(fieldName) so Multer errors (e.g. LIMIT_FILE_SIZE)
 * return HTTP 400 with clean error messages.
 */
export function uploadSinglePdf(fieldName = 'resume') {
  const handler = upload.single(fieldName);

  return (req, res, next) => {
    handler(req, res, (err) => {
      if (!err) {
        return next();
      }

      if (err instanceof multer.MulterError) {
        const message =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'Resume PDF exceeds the maximum allowed size of 5MB.'
            : `File upload error: ${err.message}`;
        return res.status(400).json({
          success: false,
          message,
        });
      }

      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message || 'Invalid file upload.',
      });
    });
  };
}

export default upload;
