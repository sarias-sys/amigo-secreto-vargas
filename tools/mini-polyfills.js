// Complementos pequeños para navegadores viejos (ES5)
(function () {
  var AP = Array.prototype, SP = String.prototype, EP = window.Element && Element.prototype;
  if (!Object.assign) Object.assign = function (t) { for (var i = 1; i < arguments.length; i++) { var s = arguments[i]; if (s) for (var k in s) if (Object.prototype.hasOwnProperty.call(s, k)) t[k] = s[k]; } return t; };
  if (!AP.find) AP.find = function (f, c) { for (var i = 0; i < this.length; i++) if (f.call(c, this[i], i, this)) return this[i]; };
  if (!AP.findIndex) AP.findIndex = function (f, c) { for (var i = 0; i < this.length; i++) if (f.call(c, this[i], i, this)) return i; return -1; };
  if (!AP.includes) AP.includes = function (v) { for (var i = 0; i < this.length; i++) if (this[i] === v || (v !== v && this[i] !== this[i])) return true; return false; };
  if (!AP.fill) AP.fill = function (v) { for (var i = 0; i < this.length; i++) this[i] = v; return this; };
  if (!Array.from) Array.from = function (a, f) { var r = []; for (var i = 0; i < a.length; i++) r.push(f ? f(a[i], i) : a[i]); return r; };
  if (!SP.includes) SP.includes = function (s, p) { return this.indexOf(s, p || 0) !== -1; };
  if (!SP.startsWith) SP.startsWith = function (s, p) { p = p || 0; return this.substr(p, s.length) === s; };
  if (!SP.trim) SP.trim = function () { return this.replace(/^\s+|\s+$/g, ''); };
  if (!SP.padStart) SP.padStart = function (n, c) { var s = String(this); c = c || ' '; while (s.length < n) s = c + s; return s; };
  if (window.NodeList && !NodeList.prototype.forEach) NodeList.prototype.forEach = AP.forEach;
  if (EP && !EP.matches) EP.matches = EP.msMatchesSelector || EP.webkitMatchesSelector;
  if (EP && !EP.closest) EP.closest = function (s) { var el = this; while (el && el.nodeType === 1) { if (el.matches(s)) return el; el = el.parentElement || el.parentNode; } return null; };
  if (!Number.isNaN) Number.isNaN = function (v) { return v !== v; };
  if (!Math.sign) Math.sign = function (x) { return x > 0 ? 1 : x < 0 ? -1 : +x; };
  if (!window.requestAnimationFrame) window.requestAnimationFrame = function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  if (!window.matchMedia) window.matchMedia = function () { return { matches: false, addListener: function () {} }; };
  if (typeof window.Symbol === 'undefined') { window.Symbol = function (d) { return '@@' + d + Math.random(); }; window.Symbol.iterator = '@@iterator'; window.Symbol.asyncIterator = '@@asyncIterator'; window.Symbol.toStringTag = '@@toStringTag'; }
})();
