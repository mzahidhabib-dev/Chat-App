const express = require('express');
const bcrypt = require('bcrypt');  
const jwt = require('jsonwebtoken');  
const User = require('../models/User');  
const { blacklistToken } = require('../middlewares/middleware');
const crypto = require('crypto'); // For generating secure random token


const login = async (req, res) => {
  const { userId, password } = req.body;

  // Validate input
  if (!userId || !password) {
    return res.status(400).json({
      success: false,
      message: 'User ID and password are required.',
    });
  }

  try {
    // Find user by userId
    const user = await User.findOne({ where: { userId,userType: 'star'}  });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this userId.',
      });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please try again.',
      });
    }

    // Generate JWT
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured.');
    }
    
    const token = jwt.sign(
      { userId: user.userId, id: user.id, email: user.name }, 
      secret, 
      { expiresIn: '1d' }
    );

    // Success response with token
    return res.status(200).json({
      success: true,
      message: 'Login successful!',
      data: {
        id: user.id,
        userId: user.userId,
        name: user.name,
        token,
      },
    });
  } catch (error) {
    console.error('[ERROR] Login Failed:', {
      message: error.message,
      stack: error.stack,
    });

    if (error.message === 'JWT_SECRET is not configured.') {
      return res.status(500).json({
        success: false,
        message: 'Server configuration error. Please contact support.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'An error occurred during login.',
    });
  }
};


const isTokenBlacklisted = async (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const blacklistedToken = await redisClient.get(`blacklistedToken:${decoded.userId}`);
    return blacklistedToken === token;
  } catch (error) {
    console.error('Error verifying token:', error);
    return false;
  }
};

const logout = async (req, res) => {
  const token = req.headers['authorization']?.split(' ')[1];

  if (!token) {
    return res.status(400).json({ success: false, message: 'Token is required.' });
  }

  try {
    jwt.verify(token, process.env.JWT_SECRET); // Verify token before blacklisting

    blacklistToken(token); // Add token to the centralized blacklist

    return res.status(200).json({
      success: true,
      message: 'Logout successful, token blacklisted.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'An error occurred during logout.',
      error: error.message,
    });
  }
};


// Constants
const RESET_LINK_EXPIRY_TIME = 20 * 60 * 1000; // 20 minutes in milliseconds

// Forgot Password handler
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  
  console.log('STEP 1 - Request received:', { email });

  if (!email) {
    console.log('STEP 2 - Email validation failed');
    return res.status(400).json({
      success: false,
      message: 'Email is required.',
    });
  }

  try {
    console.log('STEP 3 - Searching for user with email:', email);
    const user = await User.findOne({ where: { email } });
    
    console.log('STEP 4 - User lookup result:', user ? 'User found' : 'User not found');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Email not registered.',
      });
    }

    console.log('STEP 5 - Generating reset token');
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + RESET_LINK_EXPIRY_TIME);
    console.log('STEP 6 - Token generated:', { resetToken, resetTokenExpiry });

    console.log('STEP 7 - Updating user with reset token');

    await user.update({
      token: resetToken,            // 👈 use same DB field name, case-sensitive
      token_expiry: resetTokenExpiry,
    });
    
    console.log('STEP 8 - User update completed');

    const protocol = req.protocol;
    const host = req.get('host');
    const resetLink = `${protocol}://${host}/reset-password/${resetToken}`;
    console.log('STEP 9 - Reset link generated:', resetLink);

    const emailData = {
      title: 'Password Reset Request',
      email: user.email,
      description: `You requested a password reset. Click the link below to reset your password. This link will expire in 20 minutes:\n\n${resetLink}`,
    };
    console.log('STEP 10 - Email data prepared:', emailData);

    try {
      console.log('STEP 11 - Sending email via API');
      const response = await axios.post('https://appistanapis.appistansoft.com/api/starafa/send-email', emailData);
      console.log('STEP 12 - Email API response:', response.data);

      return res.status(200).json({
        success: true,
        message: 'Password reset link sent to your email.',
      });
    } catch (emailError) {
      console.error('STEP 13 - Email sending failed:', emailError.message);
      console.error('Email error details:', emailError.response?.data);
      return res.status(500).json({
        success: false,
        message: 'Error sending reset link email.',
        error: emailError.message
      });
    }
  } catch (error) {
    console.error('STEP 14 - Main try-catch error:', error.message);
    console.error('Error stack:', error.stack);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while processing your request.',
      error: error.message
    });
  }
};



const resetPassword = async (req, res) => {
    const { token, newPassword } = req.body;

    // 1️⃣ Check required fields
    if (!token || !newPassword) {
        return res.status(400).json({
            success: false,
            message: 'Token and new password are required.',
        });
    }

    try {
        // 2️⃣ Find user with the matching token
        const user = await User.findOne({ where: { Token: token } });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired token.',
            });
        }

        // 3️⃣ Check if token is expired
        const now = new Date();
        if (!user.Token_expiry || user.Token_expiry < now) {
            return res.status(400).json({
                success: false,
                message: 'Reset token has expired. Please request a new one.',
            });
        }

        // 4️⃣ Hash the new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // 5️⃣ Update user: set new password & clear token fields
        await user.update({
            password: hashedPassword,
            Token: null,
            Token_expiry: null,
        });

        return res.status(200).json({
            success: true,
            message: 'Password has been reset successfully.',
        });
    } catch (error) {
        console.error('Reset Password Error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'An error occurred while resetting your password.',
            error: error.message,
        });
    }
};

module.exports = {login,isTokenBlacklisted,logout,forgotPassword,resetPassword};
