const express = require('express');
const multer = require('multer');  
const { login,logout,forgotPassword,resetPassword } = require('../controllers/authenController');  
const { authenticate } = require('../middlewares/middleware');

const router = express.Router();


const upload = multer(); 

router.post('/login', upload.none(), login); 
router.post('/logout', authenticate, upload.none(), logout);
router.post('/reset-password', upload.none(), forgotPassword);
// router.post('/reset', upload.none(), resetPassword);


module.exports = router;
