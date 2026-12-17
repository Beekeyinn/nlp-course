// TeX to symbol keys (D81). Pure. Key = letter or Greek name, accent prefix, "_" + subscript letters.
// Dropped: other commands, digits, operators, \mathrm words, bold and vec wrappers, superscripts.
const GREEK = new Set(
  ("alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi varpi rho varrho sigma varsigma " +
    "tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega ell").split(" "),
);
const WORD = new Set(["mathrm", "operatorname", "text", "textrm", "textbf", "mbox", "mathsf", "mathtt"]); // name, not symbol
const ACCENT = { hat: "hat", widehat: "hat", bar: "bar", overline: "bar", tilde: "tilde", widetilde: "tilde", dot: "dot", ddot: "ddot", mathcal: "cal", mathbb: "bb" };

/** Index after the {..} or [..] group opening at s[i]. */
function groupEnd(s, i) {
  const close = s[i] === "{" ? "}" : "]";
  let d = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === "\\") j++;
    else if (s[j] === s[i]) d++;
    else if (s[j] === close && --d === 0) return j + 1;
  }
  return s.length;
}

/** Subscript TeX to letters and Greek names: {\mathrm{model}} gives "model", {t-1} gives "t", {12} gives "". */
function subKey(raw) {
  return raw
    .replace(/\\([A-Za-z]+)/g, (_, c) => (GREEK.has(c) ? c.replace(/^var/, "") : ""))
    .replace(/[^A-Za-z]/g, "");
}

/** Script argument at s[i]: [raw, next index]. */
function arg(s, i) {
  while (s[i] === " ") i++;
  if (s[i] === "{") return [s.slice(i + 1, groupEnd(s, i) - 1), groupEnd(s, i)];
  const m = /^\\[A-Za-z]+/.exec(s.slice(i));
  return m ? [m[0], i + m[0].length] : [s[i] ?? "", i + 1];
}

/** Set of symbol keys in a TeX string. {{placeholders}} and dollar signs are ignored. */
export function texSymbols(src) {
  const s = String(src).replace(/\{\{[^}]*\}\}/g, " ").replace(/\$/g, " ");
  const out = new Set();
  let i = 0;
  let accent = "";
  const take = (key) => { const k = accent ? `${accent}:${key}` : key; accent = ""; return k; };
  // One atom; returns its key or null.
  const atom = () => {
    const c = s[i];
    if (c === "\\") {
      const m = /^\\([A-Za-z]+)/.exec(s.slice(i));
      i += m ? m[0].length : 2;
      if (!m) return null;
      const name = m[1];
      if (GREEK.has(name)) return take(name.replace(/^var/, ""));
      if (WORD.has(name)) {
        while (s[i] === " ") i++;
        if (s[i] === "{") i = groupEnd(s, i);
      } else if (ACCENT[name]) accent = ACCENT[name];
      return null; // \frac \sum \q ...: name dropped, arguments read as atoms
    }
    if (c === "{") {
      const e = groupEnd(s, i);
      const inner = texSymbols(s.slice(i + 1, e - 1));
      i = e;
      if (inner.size === 1) return take([...inner][0]); // {x}_i and \vec{x}_i keep their subscript
      accent = "";
      inner.forEach((k) => out.add(k));
      return null;
    }
    i++;
    return /[A-Za-z]/.test(c) ? take(c) : null;
  };
  while (i < s.length) {
    const base = atom();
    let sub = "";
    while (s[i] === "_" || s[i] === "^") {
      const mark = s[i];
      const [raw, next] = arg(s, i + 1);
      i = next;
      if (mark === "_" && base !== null) sub += subKey(raw);
      else texSymbols(raw).forEach((k) => out.add(k)); // exponent, or script of \sum
    }
    if (base !== null) out.add(sub ? `${base}_${sub}` : base);
  }
  return out;
}
