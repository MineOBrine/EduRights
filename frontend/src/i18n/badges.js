// Badge name / description in the chosen language. The five known badges use their
// text keys (badge.<id>.name / .desc); any other badge keeps the text it came with.
export const badgeText = (t, badge, field) => {
  const key = `badge.${badge.id}.${field}`;
  const text = t(key, { target: badge.target });
  return text !== key ? text : field === "name" ? badge.name : badge.description;
};