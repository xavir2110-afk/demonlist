const test = require("node:test");
const assert = require("node:assert/strict");
const {
  addChainLink,
  createChainState,
  firstChainLetter,
  lastChainLetter,
  penultimateChainLetter,
  requiredChainLetter,
  spendChainJoker
} = require("../cadena");

test("chain letters ignore spaces, case, and accents", () => {
  assert.equal(firstChainLetter("  Ínvísible Deadlocked"), "I");
  assert.equal(lastChainLetter("Dear Nostalgists"), "S");
  assert.equal(penultimateChainLetter("Dear Nostalgists"), "T");
});

test("a valid completed demon advances the required letter and awards triple for a new hardest", () => {
  const result = addChainLink(createChainState(), "Invisible Deadlocked", {
    verified: true,
    newHardest: true
  });

  assert.equal(result.error, undefined);
  assert.equal(result.state.score, 3);
  assert.equal(result.state.hardestDemon, "Invisible Deadlocked");
  assert.equal(requiredChainLetter(result.state), "D");
});

test("the tracker rejects incorrect letters, unverified demons, and repeats", () => {
  const state = createChainState();
  assert.match(addChainLink(state, "Deadlocked", { verified: true }).error, /debe empezar con I/);
  assert.match(addChainLink(state, "Invisible Deadlocked", { verified: false }).error, /Confirma/);

  const first = addChainLink(state, "Invisible Deadlocked", { verified: true }).state;
  assert.match(addChainLink(first, "invisible deadlocked", { verified: true }).error, /no se puede repetir/);
});

test("one confirmed joker switches to the previous distinct letter only once", () => {
  const first = addChainLink(createChainState(), "Invisible Deadlocked", { verified: true }).state;
  const second = addChainLink(first, "Dear Nostalgists", { verified: true }).state;
  const joker = spendChainJoker(second, true);

  assert.equal(requiredChainLetter(joker.state), "T");
  assert.equal(joker.state.jokerUsed, true);
  assert.match(spendChainJoker(joker.state, true).error, /ya se gastó/);

  const starting = spendChainJoker(createChainState(), true);
  assert.match(starting.error, /también es I/);
});
