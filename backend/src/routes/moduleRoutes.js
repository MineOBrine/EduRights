const express = require("express");
const { getModules, getModuleById } = require("../controllers/moduleController");

const router = express.Router();

// GET /api/modules
router.get("/", getModules);

// GET /api/modules/:id
router.get("/:id", getModuleById);

module.exports = router;
