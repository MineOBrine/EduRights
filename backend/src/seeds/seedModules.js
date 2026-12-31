// Seeds topics (modules), stories and quizzes from the frontend's scenario
// data, so the API always matches what the UI shows.
//
// 1. Copy frontend/src/data/modules.js to
//    backend/src/seeds/data/frontendModules.mjs   (no edits needed)
// 2. From the backend/ folder run:
//      node src/seeds/seedModules.js            add or update
//      node src/seeds/seedModules.js --reset    delete all modules and quizzes first
//
// Safe to re-run: topics are matched by topicKey, quizzes by moduleId + storySlug.
// When Chirayu adds more modules, re-copy the file and run it again.

require("dotenv").config();
const mongoose = require("mongoose");
const Module = require("../models/Module");
const Quiz = require("../models/Quiz");
const { loadTranslations } = require("./loadTranslations");

// Frontend shape -> backend shape.
//   module:   id, title, emoji, intro, unlockLevel, stories
//   story:    id, title, emoji, art, heading, text, questions
//   question: scene, q, options, answer, why, outcomes
const toTopics = (modules) =>
  modules.map((m, moduleIndex) => ({
    topicKey: m.id,
    title: m.title,
    description: m.intro,
    icon: m.emoji,
    order: moduleIndex,
    unlockLevel: m.unlockLevel,
    stories: m.stories.map((s, storyIndex) => ({
      slug: s.id,
      title: s.title,
      sceneTitle: s.heading,
      narrative: s.text,
      imageUrl: s.art || "",
      icon: s.emoji,
      order: storyIndex,
      questions: s.questions.map((q) => ({
        scene: q.scene || "",
        questionText: q.q,
        options: q.options,
        correctIndex: q.answer,
        explanation: q.why,
        outcomes: q.outcomes, // undefined when the question has none
      })),
    })),
  }));

// Adds translations (from seeds/data/translations) to the topics in place:
//   module title/description/story text -> topic.languageVariants[lang]
//   question text, options, feedback    -> story.quizTranslations[lang]
// A translation that names a module or story that does not exist is an error,
// which catches typos in the translation files.
const applyTranslations = (topics, translations) => {
  for (const { lang, modules } of translations) {
    for (const key of Object.keys(modules)) {
      if (!topics.some((t) => t.topicKey === key)) {
        throw new Error(`Translation "${lang}": module "${key}" does not exist`);
      }
    }
    for (const topic of topics) {
      const t = modules[topic.topicKey];
      if (!t) continue;
      const translatedStories = t.stories || {};
      for (const slug of Object.keys(translatedStories)) {
        if (!topic.stories.some((s) => s.slug === slug)) {
          throw new Error(`Translation "${lang}": story "${slug}" does not exist in module "${topic.topicKey}"`);
        }
      }
      topic.languageVariants = topic.languageVariants || {};
      topic.languageVariants[lang] = {
        title: t.title,
        description: t.description,
        stories: Object.entries(translatedStories).map(([slug, s]) => ({
          slug,
          title: s.title,
          sceneTitle: s.sceneTitle,
          narrative: s.narrative,
        })),
      };
      for (const story of topic.stories) {
        const ts = translatedStories[story.slug];
        if (!ts || !ts.questions) continue;
        story.quizTranslations = story.quizTranslations || {};
        story.quizTranslations[lang] = {
          questions: ts.questions.map((q) => ({
            scene: q.scene || "",
            questionText: q.q,
            options: q.options,
            outcomes: q.outcomes,
            explanation: q.why,
          })),
        };
      }
    }
  }
};

// Create the document if it doesn't exist, otherwise update it. Uses
// save() so the full schema validation runs on every seed.
const upsertDoc = async (Model, filter, data) => {
  let doc = await Model.findOne(filter);
  if (doc) {
    doc.set(data);
  } else {
    doc = new Model({ ...filter, ...data });
  }
  await doc.save();
  return doc;
};

const seed = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set. Copy .env.example to .env and fill it in.");
  }

  let source;
  try {
    source = await import("./data/frontendModules.mjs");
  } catch (err) {
    throw new Error(
      "Could not load src/seeds/data/frontendModules.mjs. Copy frontend/src/data/modules.js there first. (" +
        err.message +
        ")"
    );
  }

  const topics = toTopics(source.modules);
  const translations = await loadTranslations();
  applyTranslations(topics, translations);

  await mongoose.connect(process.env.MONGO_URI);

  if (process.argv.includes("--reset")) {
    await Quiz.deleteMany({});
    await Module.deleteMany({});
    console.log("Cleared existing modules and quizzes");
  }

  let storyTotal = 0;
  for (const topic of topics) {
    const { stories, ...moduleFields } = topic;

    const moduleDoc = await upsertDoc(
      Module,
      { topicKey: topic.topicKey },
      {
        ...moduleFields,
        stories: stories.map(({ questions, quizTranslations, ...story }) => story),
      }
    );
    console.log(`Module: ${moduleDoc.title} (unlocks at level ${moduleDoc.unlockLevel}, ${stories.length} stories)`);

    for (const story of stories) {
      await upsertDoc(
        Quiz,
        { moduleId: moduleDoc._id, storySlug: story.slug },
        { questions: story.questions, translations: story.quizTranslations }
      );
      storyTotal += 1;
      console.log(`  Quiz: ${story.title} (${story.questions.length} questions)`);
    }
  }

  console.log(`Seeding complete: ${topics.length} modules, ${storyTotal} stories`);
};

module.exports = { toTopics, applyTranslations };

// Only run when executed directly, not when required (e.g. by a test)
if (require.main === module) {
  seed()
    .catch((err) => {
      console.error("Seeding failed:", err.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}