const express = require("express");
const multer = require("multer");
// const { getUserById } = require("../controllers/UserController");
const { sendMessage } = require("../controllers/UserController");
const { authenticate } = require("../middlewares/middleware");

const router = express.Router();


// router.get('/:id', getUserById);

// router.get("/users/:id", getUser);
// router.post('/send', sendMessage);
// router.post('/block', blockUser);
// router.post('/unblock',unblockUser);
// router.get('/status',getblocked);

// router.get('/messages/:user1/:user2',fetchMessages);
// router.delete("/messages/:id", deleteMessage);
// router.post('/clear-chat', clearChat);
// router.get('/user/last-seen/:targetUserId', getLastSeen);




//ONLY FOR TESTING UPLOADS

// routes/upload.route.js
const path = require('path');
const fs = require('fs');


// Ensure uploads folder exists
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// Configure multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

// POST /upload (single image)
router.post('/', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }

  const filePath = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    filePath,
    fullPath: `${req.protocol}://${req.get('host')}${filePath}`,
  });
});




module.exports = router;


