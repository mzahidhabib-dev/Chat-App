const userService = require("../services/user.service");

exports.getMe = async (req, res) => {
  const userId = req.user?.id;
  // const id = req.body?.id || req.query?.id || req.params?.id;
// const userId =  id;

  if (!userId) {
    return res.status(401).json({ success: false, message: "Unauthorized." });
  }

  const result = await userService.getUserById(userId);
  if (!result.success) {
    return res.status(500).json({
      success: false,
      message: result.error || "Failed to fetch user.",
    });
  }

  if (!result.user) {
    return res.status(404).json({ success: false, message: "User not found." });
  }

  return res.json({ success: true, user: result.user });
};
