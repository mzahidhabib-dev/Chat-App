const express = require("express");
const path = require("path");
const { Op } = require("sequelize");
require("dotenv").config();
require("./config/database");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const onlineUsers = new Map();

const authenRoutes = require("./routes/authenRoutes");
const userRoutes = require("./routes/userRoutes");


app.set("view engine", "ejs");
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(express.static(path.join(__dirname, "public")));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

require("./models/associations");

app.use("/api/stars", authenRoutes);
app.use("/api/chat", userRoutes);
// After setting up io
require('./controllers/BasicChatController')(io);

// const users = new Map(); // userId => socket.id
// const connectedUsers = {};


app.get("/", (req, res) => {
  res.render("form");
});

app.get("/chat", (req, res) => {
  res.render("index");
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
