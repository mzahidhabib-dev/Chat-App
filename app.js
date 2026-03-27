const express = require("express");
const path = require("path");
const { Op } = require("sequelize");
require("dotenv").config();
require("./config/database");
const http = require("http");
const { Server } = require("socket.io");
const helmet = require("helmet");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const onlineUsers = new Map();
const pageAuth = require("./middlewares/pageAuth");
const errorMiddleware = require("./middlewares/error.middleware");
const authRoutes = require("./routes/auth.routes");
const messageRoutes = require("./routes/message.routes");
const userRoutes = require("./routes/user.routes");

if (!process.env.JWT_SECRET || String(process.env.JWT_SECRET).length < 16) {
  console.error("JWT_SECRET is missing or too short. Set a strong secret.");
  process.exit(1);
}

app.use(
  helmet({
    contentSecurityPolicy: false, // disable for now (EJS + inline scripts)
  })
);

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));
app.set("views", path.join(__dirname, "views"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

require("./models/associations");

app.use("/api/messages", messageRoutes);
app.use("/api", authRoutes);
app.use("/api/user", userRoutes);
app.use(errorMiddleware);

// After setting up io
// require('./controllers/BasicChatController')(io);
// attach sockets centrally (this will load controllers/BasicChatController internally)
require("./sockets")(io);

// const users = new Map(); // userId => socket.id
// const connectedUsers = {};

app.get("/", (req, res) => res.render("login"));
app.get("/signup", (req, res) => res.render("signup"));


// 🔒 Protected chat route
app.get("/chat", pageAuth, (req, res) => {
  // req.user is now available from the middleware
  res.render("index",);
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
