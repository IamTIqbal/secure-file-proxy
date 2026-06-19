const express = require('express');
const multer = require('multer');
const { upload, download, listFiles, remove } = require('../controllers/fileController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const memoryUpload = multer({ storage: multer.memoryStorage() });

router.use(authMiddleware);

router.post('/upload', memoryUpload.single('file'), upload);
router.get('/', listFiles);
router.get('/:id', download);
router.delete('/:id', remove);

// Multer and other route-level errors
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  next(err);
});

module.exports = router;
