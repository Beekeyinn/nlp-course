// Unit -> family colour token, and file name -> file-type kind. Pure data, no DOM, no colour values.
export const FAMILIES = Object.freeze({
  u1: "--fam-classical",
  u2: "--fam-classical",
  u3: "--fam-neural",
  u4: "--fam-neural",
  u5: "--fam-llm",
  u6: "--fam-llm",
  u7: "--fam-apps",
  u8: "--fam-apps",
  u9: "--fam-responsible",
});

// Accepts "u4" or any id that starts with a unit ("u4-2-3"). Unknown input gives null.
export function unitFamily(id) {
  const m = typeof id === "string" ? /^(u[1-9])(?![0-9])/.exec(id) : null;
  return m ? FAMILIES[m[1]] : null;
}

// Inline style that sets --fam for a subtree; undefined when the id has no family. Shape use only (dot, rule).
export function familyStyle(id) {
  const t = unitFamily(id);
  return t ? { "--fam": `var(${t})` } : undefined;
}

const KIND_BY_EXT = Object.freeze({
  pdf: "pdf",
  ppt: "slides",
  pptx: "slides",
  key: "slides",
  doc: "doc",
  docx: "doc",
  jpg: "image",
  jpeg: "image",
  png: "image",
  gif: "image",
  webp: "image",
});

export const FILE_TYPE_TOKEN = Object.freeze({
  pdf: "--ft-pdf",
  slides: "--ft-slides",
  doc: "--ft-doc",
  image: "--ft-image",
});

// "pdf" | "slides" | "doc" | "image", or null for a name with no known extension.
export function fileType(fileName) {
  const m = typeof fileName === "string" ? /\.([A-Za-z0-9]+)\s*$/.exec(fileName) : null;
  return m ? KIND_BY_EXT[m[1].toLowerCase()] ?? null : null;
}
