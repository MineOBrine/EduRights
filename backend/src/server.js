const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

dotenv.config();
connectDB();

const app = express();
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "EduRights API is running" });
});

// Routes will be mounted here as they're built, e.g.:
// app.use("/api/auth", require("./routes/authRoutes"));
// app.use("/api/modules", require("./routes/moduleRoutes"));
// app.use("/api/quizzes", require("./routes/quizRoutes"));
// app.use("/api/users", require("./routes/userRoutes"));
// app.use("/api/articles", require("./routes/articleRoutes"));
// app.use("/api/feedback", require("./routes/feedbackRoutes"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
