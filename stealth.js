(function () {
  'use strict';

  try {
    Object.defineProperty(Document.prototype, 'hidden', {
      get: () => false,
      configurable: true
    });
    Object.defineProperty(Document.prototype, 'visibilityState', {
      get: () => 'visible',
      configurable: true
    });
    Object.defineProperty(Document.prototype, 'webkitHidden', {
      get: () => false,
      configurable: true
    });
    Object.defineProperty(Document.prototype, 'webkitVisibilityState', {
      get: () => 'visible',
      configurable: true
    });
    Document.prototype.hasFocus = function () {
      return true;
    };
  } catch (_) {}

  const BLOCKED_EVENTS = new Set([
    'visibilitychange',
    'webkitvisibilitychange',
    'mozvisibilitychange',
    'msvisibilitychange',
    'blur',
    'focusout',
    'pagehide',
    'mouseleave',
    'fullscreenchange',
    'webkitfullscreenchange'
  ]);

  const origDocAddEvent = Document.prototype.addEventListener;
  Document.prototype.addEventListener = function (type, listener, options) {
    if (typeof type === 'string' && BLOCKED_EVENTS.has(type.toLowerCase())) {
      return;
    }
    return origDocAddEvent.call(this, type, listener, options);
  };

  const origWinAddEvent = Window.prototype.addEventListener;
  Window.prototype.addEventListener = function (type, listener, options) {
    if (typeof type === 'string' && BLOCKED_EVENTS.has(type.toLowerCase())) {
      return;
    }
    return origWinAddEvent.call(this, type, listener, options);
  };

  try {
    ['onblur', 'onfocusout', 'onvisibilitychange', 'onpagehide'].forEach(prop => {
      Object.defineProperty(window, prop, {
        get: () => null,
        set: () => {},
        configurable: true
      });
      Object.defineProperty(Document.prototype, prop, {
        get: () => null,
        set: () => {},
        configurable: true
      });
    });
  } catch (_) {}

  const ALLOW_EVENTS = ['contextmenu', 'copy', 'cut', 'selectstart', 'dragstart'];
  ALLOW_EVENTS.forEach(ev => {
    window.addEventListener(ev, (e) => e.stopImmediatePropagation(), true);
  });
})();
