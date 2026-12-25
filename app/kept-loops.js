/* Loops kept from Tap a loop, ready to use in a score. */
let keptLoops = null, // their file names, once GitHub has answered
  keptLoopsAsked = 0;
/* Gives true if the list is different from last time. Asks GitHub once a minute at most. */
const loadKeptLoops = async () => {
  if (Date.now() - keptLoopsAsked < 60000) return false;
  keptLoopsAsked = Date.now();
  const was = keptLoops;
  try {
    keptLoops = (await github.loops()).sort();
  } catch (e) {
    console.warn(e);
    keptLoops ??= [];
  }
  return keptLoops.join() !== was?.join() || !was;
};
/* Gives a loop in the score a kept rhythm. It keeps its place, its length and its notes, and follows the score's pulse. */
const useKeptLoop = async (id, name) => {
  if (!name) return;
  try {
    const q = JSON.parse(await github.readLoop(name)),
      wrong = KeptLoop.problems(q);
    if (wrong.length) throw Error(wrong[0]);
    if (!eventById(id)) return;
    makeEdit(() => {
      const e = eventById(id);
      delete e.unit;
      delete e.next;
      Object.assign(e, KeptLoop.toEvent(q));
    });
    if (selected?.id === id) refreshPanel();
    showMessage(`This loop now plays ${q.name}`);
  } catch (e) {
    showMessage("That loop won't open. " + (e.message || ''));
  }
};
