const express = require("express");
const router = express.Router();
const apiAuth = require("../middlewares/apiAuth");
const userController = require("../controllers/user.controller");

router.get("/me",apiAuth,  userController.getMe);
// router.get("/me/:id",  userController.getMe);

module.exports = router;
