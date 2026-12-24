const test = require("node:test");
const assert = require("node:assert/strict");
const {
  advanceDoomsdaySequence,
  allDemons,
  doomsdayTagSequence
} = require("../script");

test("the secret uses existing level tags and only opens in the intended order", () => {
  doomsdayTagSequence.forEach(({ level, tag }) => {
    const demon = allDemons.find(entry => entry.name === level);
    assert.ok(demon, `Missing level: ${level}`);
    assert.ok(demon.tags.includes(tag), `Missing tag ${tag} on ${level}`);
  });

  let step = 0;
  for (const clickedStep of [0, 1, 2]) {
    step = advanceDoomsdaySequence(step, clickedStep);
  }
  assert.equal(step, doomsdayTagSequence.length);
  assert.equal(advanceDoomsdaySequence(1, 2), 0);
});
