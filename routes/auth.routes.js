const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const {
  registerValidation,
  loginValidation,
} = require("../validators/auth.validator");
const apiAuth = require("../middlewares/apiAuth");

router.post(
  "/register",
  registerValidation,
  authController.register,
);

router.post(
  "/login",
  loginValidation,
  authController.login,
);

router.post("/logout", apiAuth, authController.logout);

module.exports = router;
