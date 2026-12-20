const assert = require('assert');
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

// Minimal DOM mock for executing browser IIFEs in Node
function createMockElement(tagName) {
  let _innerHTML = '';
  const el = {
    tagName: String(tagName || 'div').toUpperCase(),
    id: '',
    className: '',
    hidden: false,
    disabled: false,
    type: '',
    value: '',
    title: '',
    textContent: '',
    style: {},
    dataset: {},
    attributes: {},
    children: [],
    listeners: {},
    get innerHTML() {
      return _innerHTML;
    },
    set innerHTML(val) {
      _innerHTML = String(val);
      if (_innerHTML === '') this.children = [];
    },
    classList: {
      _set: new Set(),
      add(...cls) {
        cls.forEach(c => this._set.add(c));
        el.className = Array.from(this._set).join(' ');
      },
      remove(...cls) {
        cls.forEach(c => this._set.delete(c));
        el.className = Array.from(this._set).join(' ');
      },
      toggle(c, force) {
        if (force === undefined) {
          if (this._set.has(c)) this._set.delete(c);
          else this._set.add(c);
        } else if (force) {
          this._set.add(c);
        } else {
          this._set.delete(c);
        }
        el.className = Array.from(this._set).join(' ');
      },
      contains(c) {
        return this._set.has(c);
      }
    },
    setAttribute(k, v) {
      this.attributes[k] = String(v);
      if (k === 'id') this.id = String(v);
    },
    getAttribute(k) {
      return this.attributes[k] ?? null;
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    addEventListener(evt, fn) {
      this.listeners[evt] = this.listeners[evt] || [];
      this.listeners[evt].push(fn);
    },
    click() {
      (this.listeners.click || []).forEach(fn => fn({ target: this, preventDefault() {} }));
    },
    focus() {},
    scrollIntoView() {},
    querySelector() {
      return createMockElement('span');
    },
    querySelectorAll() {
      return [];
    }
  };
  return el;
}

function findByPredicate(node, pred, out = []) {
  if (!node) return out;
  if (pred(node)) out.push(node);
  (node.children || []).forEach(ch => findByPredicate(ch, pred, out));
  return out;
}

global.window = {
  localStorage: {
    _store: {},
    getItem(k) {
      return Object.prototype.hasOwnProperty.call(this._store, k) ? this._store[k] : null;
    },
    setItem(k, v) {
      this._store[k] = String(v);
    }
  },
  DTU_COMPONENTS: {},
  DTU_SERVICES: {},
  DTU_VIEWS: {}
};

global.requestAnimationFrame = fn => fn();
global.document = {
  body: createMockElement('body'),
  createElement: tag => createMockElement(tag),
  createElementNS: (_ns, tag) => createMockElement(tag),
  createTextNode: text => ({ nodeType: 3, textContent: String(text), children: [] }),
  addEventListener() {},
  getElementById() {
    return null;
  }
};

// Load data & services
[
  'js/data/dictionary.js',
  'js/data/ticket1.js',
  'js/data/unit1.js',
  'js/data/unit2.js',
  'js/data/unit3.js',
  'js/data/unit4.js',
  'js/services/storage.js',
  'js/services/speech.js',
  'js/services/glosser.js',
  'js/components/charts.js',
  'js/components/sentenceBlock.js',
  'js/components/quickNavDrawer.js',
  'js/views/studyView.js'
].forEach(rel => require(path.join(rootDir, rel)));

// Collect all anchor IDs produced by studyView across Ticket 1 + Units 1-4
const renderedIds = new Set();
const appRoot = createMockElement('main');
const appState = { activeUnitId: 'ticket1', studyFilter: 'all', studySearch: '', ttsRate: 0.95 };

['ticket1', 'unit1', 'unit2', 'unit3', 'unit4'].forEach(uid => {
  appState.activeUnitId = uid;
  window.DTU_VIEWS.studyView.render(appRoot, appState, () => {});
  findByPredicate(appRoot, n => typeof n.id === 'string' && n.id.startsWith('nav-')).forEach(n => {
    renderedIds.add(n.id);
  });
});

// Exercise quickNavDrawer and verify every navigable target maps to a rendered anchor ID
const jumpedTargets = [];
const toggleBtn = createMockElement('button');
const drawerApi = window.DTU_COMPONENTS.quickNavDrawer.create({
  toggleBtn,
  getAppState: () => ({ mode: 'study', activeUnitId: 'ticket1' }),
  onNavigate: target => jumpedTargets.push(target)
});

drawerApi.open();
assert.strictEqual(toggleBtn.getAttribute('aria-expanded'), 'true');

const drawerRoot = findByPredicate(document.body, n => n.id === 'quick-nav-drawer')[0];
assert(drawerRoot, 'Quick nav drawer should mount in document.body');

// Click "Mở tất cả" so every unit's parts and items are rendered
const expandAllBtn = findByPredicate(drawerRoot, n => n.textContent === 'Mở tất cả')[0];
assert(expandAllBtn, 'Expand all button should exist');
expandAllBtn.click();

// Click every Unit go button, Part button, and Question/Topic item button
function hasClass(el, cls) {
  return String(el.className || '')
    .split(/\s+/)
    .includes(cls);
}

const navButtons = findByPredicate(
  drawerRoot,
  n => hasClass(n, 'qnav-unit-go') || hasClass(n, 'qnav-part-btn') || hasClass(n, 'qnav-item')
);

navButtons.forEach(btn => btn.click());
assert.strictEqual(jumpedTargets.length, navButtons.length);

for (const target of jumpedTargets) {
  assert(
    renderedIds.has(target.anchorId),
    `Anchor ID "${target.anchorId}" from quickNavDrawer must exist in studyView`
  );
}

// Verify search filtering narrows down results ("Câu 16" across Unit 2, 3, and 4; "Câu 25" only Unit 3)
drawerApi.open();
const searchInput = findByPredicate(drawerRoot, n => n.id === 'qnav-search-input')[0];
searchInput.value = 'Câu 16';
(searchInput.listeners.input || []).forEach(fn => fn({ target: searchInput }));
const filtered16 = findByPredicate(drawerRoot, n => hasClass(n, 'qnav-item'));
assert.strictEqual(filtered16.length, 3, 'Search for "Câu 16" should match 3 questions across Units 2, 3, 4');

searchInput.value = 'Câu 25';
(searchInput.listeners.input || []).forEach(fn => fn({ target: searchInput }));
const filtered25 = findByPredicate(drawerRoot, n => hasClass(n, 'qnav-item'));
assert.strictEqual(filtered25.length, 1, 'Search for "Câu 25" should match 1 question in Unit 3');

// Verify Topic Part III filter shows all 9 topics across Ticket 1 and Units 1-4
searchInput.value = '';
(searchInput.listeners.input || []).forEach(fn => fn({ target: searchInput }));
const topicFilterBtn = findByPredicate(drawerRoot, n => n.textContent === 'Topic Part III')[0];
topicFilterBtn.click();
const topicItems = findByPredicate(drawerRoot, n => hasClass(n, 'qnav-item'));
assert.strictEqual(topicItems.length, 9, 'Topic Part III filter should list 9 topics (Ticket 1 + Units 1-4)');

console.log(
  `Verified quickNavDrawer: ${jumpedTargets.length} jump targets mapped 1:1 to ${renderedIds.size} studyView anchors.`
);
