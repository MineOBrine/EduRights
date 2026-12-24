const express = require("express");
const { getModules, getModule, getStory } = require("../controllers/moduleController");

const router = express.Router();

// GET /api/modules                    all topics with story cards
router.get("/", getModules);

// GET /api/modules/:topicKey/:slug    one story (intro page)
router.get("/:topicKey/:slug", getStory);

// GET /api/modules/:idOrKey           one topic, by topicKey or _id
router.get("/:idOrKey", getModule);

module.exports = router;