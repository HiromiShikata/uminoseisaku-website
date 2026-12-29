import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const forbiddenPrivateFileExtensions = new Set([
  "pdf",
  "doc",
  "docx",
  "docm",
  "dot",
  "dotx",
  "xls",
  "xlsx",
  "xlsm",
  "xlsb",
  "ppt",
  "pptx",
  "pptm",
  "pps",
  "ppsx",
  "zip",
]);

const protectedElementNames = new Set([
  "comment",
  "script",
  "style",
  "textarea",
  "title",
  "template",
  "noscript",
]);

const tagEndRead = (html, start) => {
  let quote = null;
  for (let index = start + 1; index < html.length; index += 1) {
    const character = html[index];
    if (quote !== null) {
      if (character === quote) quote = null;
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === ">") {
      return index + 1;
    }
  }
  return html.length;
};

const tagRead = (html, start) => {
  const end = tagEndRead(html, start);
  const text = html.slice(start, end);
  const match = text.match(/^<\s*(\/?)\s*([A-Za-z][\w:-]*)/);
  return {
    end,
    text,
    closing: match?.[1] === "/",
    name: match?.[2]?.toLowerCase() ?? null,
  };
};

const closingTagRead = (html, start, name) => {
  let index = start;
  while (index < html.length) {
    const nextStart = html.indexOf("<", index);
    if (nextStart < 0) return html.length;
    if (html.startsWith("<!--", nextStart)) {
      const commentEnd = html.indexOf("-->", nextStart + 4);
      index = commentEnd < 0 ? html.length : commentEnd + 3;
      continue;
    }
    const tag = tagRead(html, nextStart);
    if (tag.closing && tag.name === name) return tag.end;
    index = tag.end;
  }
  return html.length;
};

const attributeValueRead = (tag, attributeName) => {
  let index = tag.match(/^<\s*[^\s/>]+/)?.[0].length ?? 1;
  while (index < tag.length) {
    while (/\s/.test(tag[index] ?? "")) index += 1;
    if (tag[index] === ">" || tag[index] === "/") break;
    const nameStart = index;
    while (index < tag.length && !/[\s=/>]/.test(tag[index])) index += 1;
    const name = tag.slice(nameStart, index).toLowerCase();
    while (/\s/.test(tag[index] ?? "")) index += 1;
    let value = "";
    if (tag[index] === "=") {
      index += 1;
      while (/\s/.test(tag[index] ?? "")) index += 1;
      const quote =
        tag[index] === '"' || tag[index] === "'" ? tag[index] : null;
      if (quote !== null) {
        index += 1;
        const valueStart = index;
        while (index < tag.length && tag[index] !== quote) index += 1;
        value = tag.slice(valueStart, index);
        index += 1;
      } else {
        const valueStart = index;
        while (index < tag.length && !/[\s>]/.test(tag[index])) index += 1;
        value = tag.slice(valueStart, index);
      }
    }
    if (name === attributeName) return value;
  }
  return null;
};

const privateRobotsMetaInsertPointRead = (html) => {
  let fallback = null;
  let index = 0;
  while (index < html.length) {
    const nextStart = html.indexOf("<", index);
    if (nextStart < 0) break;
    if (html.startsWith("<!--", nextStart)) {
      const commentEnd = html.indexOf("-->", nextStart + 4);
      index = commentEnd < 0 ? html.length : commentEnd + 3;
      continue;
    }
    const tag = tagRead(html, nextStart);
    if (!tag.closing && tag.name !== null) {
      if (tag.name === "head") return tag.end;
      if (fallback === null && tag.name === "html") fallback = tag.end;
      if (protectedElementNames.has(tag.name)) {
        index = closingTagRead(html, tag.end, tag.name);
        continue;
      }
    } else if (fallback === null && /^<!doctype\b/i.test(tag.text)) {
      fallback = tag.end;
    }
    index = tag.end;
  }
  return fallback ?? 0;
};

const robotsMetaRemove = (html) => {
  const robotsMeta = '<meta name="robots" content="noindex">';
  const insertionPoint = privateRobotsMetaInsertPointRead(html);
  let output = "";
  let index = 0;
  while (index < html.length) {
    if (index === insertionPoint) output += robotsMeta;
    const nextStart = html.indexOf("<", index);
    if (nextStart < 0) {
      output += html.slice(index);
      index = html.length;
      break;
    }
    output += html.slice(index, nextStart);
    if (html.startsWith("<!--", nextStart)) {
      const commentEnd = html.indexOf("-->", nextStart + 4);
      const end = commentEnd < 0 ? html.length : commentEnd + 3;
      output += html.slice(nextStart, end);
      index = end;
      continue;
    }
    const tag = tagRead(html, nextStart);
    if (
      !tag.closing &&
      tag.name !== null &&
      protectedElementNames.has(tag.name)
    ) {
      const end = closingTagRead(html, tag.end, tag.name);
      output += html.slice(nextStart, end);
      index = end;
      continue;
    }
    if (
      !tag.closing &&
      tag.name === "meta" &&
      attributeValueRead(tag.text, "name")?.toLowerCase() === "robots"
    ) {
      index = tag.end;
      continue;
    }
    output += tag.text;
    index = tag.end;
  }
  return insertionPoint === html.length ? output + robotsMeta : output;
};

const privateFilesRead = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await privateFilesRead(path)));
    } else {
      files.push(path);
    }
  }
  return files;
};

export const enforcePrivatePageBuildPolicy = async (outputDirectoryUrl) => {
  const privateDirectory = join(fileURLToPath(outputDirectoryUrl), "private");
  const files = await privateFilesRead(privateDirectory).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const forbiddenFiles = files.filter((path) => {
    const extension = path.split(".").pop()?.toLowerCase();
    return (
      extension !== undefined && forbiddenPrivateFileExtensions.has(extension)
    );
  });
  if (forbiddenFiles.length > 0) {
    throw new Error(
      `Private output contains forbidden document files: ${forbiddenFiles.join(", ")}`,
    );
  }
  for (const path of files) {
    if (!/\.html?$/i.test(path)) continue;
    const html = await readFile(path, "utf8");
    await writeFile(path, robotsMetaRemove(html));
  }
};
