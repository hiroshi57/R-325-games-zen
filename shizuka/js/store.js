/* store.js — 静家 の記憶（localStorage）
   すべてこの端末の中だけに残ります。外へは出ません。 */
(function (global) {
  "use strict";
  const KEY = "shizuka.v1";

  const base = () => ({
    me: "母",
    sound: false,
    counters: { remember: 0, answer: 0, handoff: 0 },
    items: [],   // {id, title, cat, when, whenText, who, msg, done, createdAt, createdBy}
    memos: [],   // {id, key, title, who, createdAt}  期限のない「おぼえ書き」
  });

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return base();
      return Object.assign(base(), JSON.parse(raw));
    } catch (_) { return base(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  }

  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const Store = {
    get: () => state,
    me: () => state.me,
    setMe(w) { state.me = w; save(); },
    sound: () => state.sound,
    setSound(v) { state.sound = !!v; save(); },

    addItem(it) {
      const item = Object.assign(
        { id: id(), done: false, createdAt: Date.now(), createdBy: state.me },
        it
      );
      state.items.unshift(item);
      state.counters.remember++;
      if (item.who && item.who !== state.me) state.counters.handoff++;
      save();
      return item;
    },
    addMemo(m) {
      const memo = Object.assign({ id: id(), createdAt: Date.now() }, m);
      // 同じ鍵のおぼえ書きは置き換える（はさみの場所など）
      state.memos = state.memos.filter((x) => x.key !== memo.key);
      state.memos.unshift(memo);
      state.counters.remember++;
      save();
      return memo;
    },
    complete(itemId) {
      const it = state.items.find((x) => x.id === itemId);
      if (it && !it.done) { it.done = true; it.doneAt = Date.now(); save(); }
      return it;
    },
    remove(itemId) {
      state.items = state.items.filter((x) => x.id !== itemId);
      save();
    },
    removeMemo(memoId) {
      state.memos = state.memos.filter((x) => x.id !== memoId);
      save();
    },
    bumpAnswer() { state.counters.answer++; save(); },
    openItems: () => state.items.filter((x) => !x.done),
    memos: () => state.memos,
    reset() { state = base(); save(); },
  };

  global.Store = Store;
})(window);
