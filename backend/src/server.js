const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const errorHandler = require("./middleware/errorHandler");

dotenv.config();
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "EduRights API is running" });
});

// Routes will be mounted here as they're built, e.g.:
// app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/modules", require("./routes/moduleRoutes"));
app.use("/api/quizzes", require("./routes/quizRoutes"));
// app.use("/api/users", require("./routes/userRoutes"));
// app.use("/api/articles", require("./routes/articleRoutes"));
// app.use("/api/feedback", require("./routes/feedbackRoutes"));

// Must stay AFTER all routes so errors thrown in controllers reach it
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));