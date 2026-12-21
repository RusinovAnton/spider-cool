// Achievements: definitions, unlock state (localStorage) and the unlock toast.
const Achievements = (() => {
  'use strict';
  const KEY = 'spiderAero.achievements.v1';

  const GROUPS = ['Luck', 'Speed', 'Skill', 'Persistence', 'Fun'];
  const LIST = [
    { id: 'deadDeal', group: 'Luck', icon: '🪦', name: 'Dead Deal', desc: 'Deal from the stock and get no valid move.' },
    { id: 'giftDeal', group: 'Luck', icon: '🎁', name: 'Gift Deal', desc: 'A deal from the stock finishes a suit by itself.' },
    { id: 'luckyHand', group: 'Luck', icon: '🍀', name: 'Lucky Hand', desc: 'A deal lands 3 or more cards on same-suit cards one rank up.' },
    { id: 'cleanSweep', group: 'Luck', icon: '🧹', name: 'Clean Sweep', desc: 'Deal when every card on the table is already face-up.' },
    { id: 'quickHands', group: 'Speed', icon: '⚡', name: 'Quick Hands', desc: 'Make 10 moves in 10 seconds.' },
    { id: 'flashSuit', group: 'Speed', icon: '💨', name: 'Flash Suit', desc: 'Finish a suit within 60 seconds of the previous one.' },
    { id: 'sprint', group: 'Speed', icon: '🏃', name: 'Sprint', desc: 'Win a 1-suit game in under 3 minutes.' },
    { id: 'blitz', group: 'Speed', icon: '🚀', name: 'Blitz', desc: 'Win a 2-suit game in under 8 minutes.' },
    { id: 'purist', group: 'Skill', icon: '💎', name: 'Purist', desc: 'Win a Pro game: no hints, no undo.' },
    { id: 'leanWin', group: 'Skill', icon: '🎯', name: 'Lean Win', desc: 'Win in under 120 moves.' },
    { id: 'openBook', group: 'Skill', icon: '📖', name: 'Open Book', desc: 'Turn up every card on the table while the stock still has deals.' },
    { id: 'openFloor', group: 'Skill', icon: '🏟️', name: 'Open Floor', desc: 'Have 3 empty columns at once.' },
    { id: 'doubleStrike', group: 'Skill', icon: '✌️', name: 'Double Strike', desc: 'Finish 2 suits in back-to-back moves.' },
    { id: 'comeback', group: 'Persistence', icon: '🔄', name: 'Comeback', desc: 'Win a game where you ran out of table moves.' },
    { id: 'streak3', group: 'Persistence', icon: '🔥', name: 'Hat Trick', desc: 'Win 3 games in a row.' },
    { id: 'streak5', group: 'Persistence', icon: '🔥', name: 'On Fire', desc: 'Win 5 games in a row.' },
    { id: 'streak10', group: 'Persistence', icon: '☄️', name: 'Unstoppable', desc: 'Win 10 games in a row.' },
    { id: 'centurion', group: 'Persistence', icon: '💯', name: 'Centurion', desc: 'Play 100 games.' },
    { id: 'fourSuits', group: 'Persistence', icon: '👑', name: 'Four Suits', desc: 'Win a 4-suit game.' },
    { id: 'kingmaker', group: 'Fun', icon: '🤴', name: 'Kingmaker', desc: 'Finish a suit built on a King at the bottom of a column.' },
    { id: 'nightOwl', group: 'Fun', icon: '🦉', name: 'Night Owl', desc: 'Win a game between midnight and 4 am.' },
    { id: 'patience', group: 'Fun', icon: '🐢', name: 'Patience', desc: 'Win a game that took over an hour.' },
  ];
  const BY_ID = Object.fromEntries(LIST.map(a => [a.id, a]));

  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      return v && typeof v === 'object' ? v : {};
    } catch (e) {
      return {};
    }
  }
  let got = load();

  // ---- toast: queued, one at a time, CSS transitions only ----
  const queue = [];
  let showing = false;
  let root = null;
  function nextToast() {
    if (showing || !queue.length) return;
    showing = true;
    const a = queue.shift();
    if (!root) {
      root = document.createElement('div');
      root.className = 'ach-toast-root';
      root.setAttribute('aria-live', 'polite');
      document.body.appendChild(root);
    }
    const el = document.createElement('div');
    el.className = 'ach-toast';
    el.innerHTML = `<span class="ach-ico">${a.icon}</span><span><span class="ach-kicker">Achievement unlocked</span><b>${a.name}</b><span class="ach-desc">${a.desc}</span></span>`;
    root.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
    if (window.Sound) Sound.play('achieve');
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => { el.remove(); showing = false; nextToast(); }, 320);
    }, 3400);
  }

  // Unlock once; returns true when it was new. quiet: no toast (used for back-filling from history).
  function unlock(id, quiet = false) {
    if (!BY_ID[id] || got[id]) return false;
    got[id] = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(got)); } catch (e) {}
    if (!quiet) { queue.push(BY_ID[id]); nextToast(); }
    return true;
  }

  return {
    GROUPS,
    LIST,
    unlock,
    has: id => !!got[id],
    when: id => got[id] || null,
    count: () => LIST.filter(a => got[a.id]).length,
  };
})();
