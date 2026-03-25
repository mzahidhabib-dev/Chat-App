const { body } = require("express-validator");

const registerValidation = [
  body("name").trim().notEmpty().withMessage("Name is required."),
  body("email").trim().isEmail().withMessage("Please enter a valid email."),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters.")

//FOR DEVELOPMENT, COMMENTING OUT COMPLEX PASSWORD REQUIREMENTS

    // .matches(/[A-Z]/)
    // .withMessage("Password must include at least one uppercase letter.")
    // .matches(/[a-z]/)
    // .withMessage("Password must include at least one lowercase letter.")
    // .matches(/[0-9]/)
    // .withMessage("Password must include at least one number.")
    // .matches(/[^A-Za-z0-9]/)
    // .withMessage("Password must include at least one special character."),
];

const loginValidation = [
  body("email").trim().isEmail().withMessage("Please enter a valid email."),
  body("password").notEmpty().withMessage("Password is required."),
];

module.exports = { registerValidation, loginValidation };
