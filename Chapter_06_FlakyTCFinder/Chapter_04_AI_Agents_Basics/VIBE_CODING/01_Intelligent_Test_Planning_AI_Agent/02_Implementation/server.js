import express from "express";
import app from "./src/backend/app.js";

const server = express();
server.use(app);

export default server;
