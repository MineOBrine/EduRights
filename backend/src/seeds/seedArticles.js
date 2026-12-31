require('dotenv').config();
const mongoose = require('mongoose');
const Article = require('../models/Article');
const { loadTranslations } = require('./loadTranslations');

const articles = [
  // FAQ
  {
    category: 'FAQ',
    title: 'Do all children have the right to go to school?',
    body: 'Yes. Under Article 21A of the Constitution and the Right to Education Act, 2009, every child aged 6 to 14 has the right to free and compulsory education. Nobody can stop you from going to school because of your family, gender, religion or background.',
    tags: ['education', 'rights', 'RTE'],
  },
  {
    category: 'FAQ',
    title: 'What should I do if someone makes me feel unsafe?',
    body: 'Tell a parent, teacher or another adult you trust, even if the person is someone you know. You can also call Childline on 1098, which is free and open 24 hours a day. Asking for help is the right thing to do, and it is never your fault.',
    tags: ['safety', 'childline', 'help'],
  },
  {
    category: 'FAQ',
    title: 'Can someone share my photos or personal details without asking?',
    body: 'Your photos, address, school and phone number are personal, and nobody should share them without your permission. If someone shares them or pressures you for them, do not reply, save a screenshot, and tell a trusted adult so it can be reported.',
    tags: ['privacy', 'online safety'],
  },

  // Case Study
  {
    category: 'Case Study',
    title: 'Unni Krishnan v. State of Andhra Pradesh (1993)',
    body: 'The Supreme Court held that the right to education up to age 14 flows from the right to life under Article 21. This ruling paved the way for Article 21A, added to the Constitution in 2002, which makes education a fundamental right for children aged 6 to 14.',
    tags: ['education', 'Supreme Court', 'Article 21A'],
  },
  {
    category: 'Case Study',
    title: 'K.S. Puttaswamy v. Union of India (2017)',
    body: 'A nine-judge bench of the Supreme Court ruled that the right to privacy is a fundamental right protected under Article 21. This matters for young people too: your personal information, messages and images deserve protection.',
    tags: ['privacy', 'Supreme Court', 'Article 21'],
  },
  {
    category: 'Case Study',
    title: 'Society for Unaided Private Schools of Rajasthan v. Union of India (2012)',
    body: 'The Supreme Court upheld the Right to Education Act rule that private unaided schools which are not minority institutions must reserve 25% of entry-level seats for children from disadvantaged groups. The aim is to give every child a fair chance at a good education.',
    tags: ['education', 'equality', 'Supreme Court'],
  },

  // Article
  {
    category: 'Article',
    title: 'Your Rights as a Child in India',
    body: 'The Constitution protects every child. Article 14 promises equality before the law. Article 21A gives the right to education. Article 24 forbids employing children under 14 in factories, mines and other hazardous work. These rights apply to you no matter who you are or where you live.',
    tags: ['rights', 'constitution', 'equality'],
  },
  {
    category: 'Article',
    title: 'Staying Safe Online',
    body: 'Keep your accounts private and never share passwords, your address or your school name with strangers. Think before you post, because anything online can be copied. If a message makes you uncomfortable, do not reply: save it, block the sender and tell a trusted adult.',
    tags: ['privacy', 'online safety'],
  },
  {
    category: 'Article',
    title: 'What Is the POCSO Act?',
    body: 'The Protection of Children from Sexual Offences (POCSO) Act, 2012 protects everyone under 18 from sexual abuse and sets out child-friendly ways of handling such cases. If something like this happens to you or a friend, tell a trusted adult or call Childline on 1098. A child is never to blame.',
    tags: ['safety', 'law', 'POCSO'],
  },
];

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const translations = await loadTranslations();
  for (const article of articles) {
    const update = { ...article };
    // Translations are matched to an article by its English title
    for (const { lang, articles: translated } of translations) {
      const t = translated[article.title];
      if (t) update[`translations.${lang}`] = { title: t.title, body: t.body };
    }
    await Article.updateOne(
      { title: article.title },
      { $set: update },
      { upsert: true, runValidators: true }
    );
  }
  console.log(`Seeded ${articles.length} articles.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seeding articles failed:', err.message);
  process.exit(1);
});