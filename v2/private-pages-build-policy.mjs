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

const robotsAttributeValueRead = (tag, attributeName) => {
  const attributes =
    /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  for (const match of tag.matchAll(attributes)) {
    if (match[1].toLowerCase() === attributeName) {
      return match[2] ?? match[3] ?? match[4] ?? "";
    }
  }
  return null;
};

const robotsMetaRemove = (html) => {
  const tokens =
    /<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>|<style\b[\s\S]*?<\/style\s*>|<meta\b[^>]*>/gi;
  const withoutRobotsMeta = html.replace(tokens, (token) => {
    if (token.startsWith("<!--") || /^<(?:script|style)\b/i.test(token)) {
      return token;
    }
    if (robotsAttributeValueRead(token, "name")?.toLowerCase() !== "robots") {
      return token;
    }
    return "";
  });
  const robotsMeta = '<meta name="robots" content="noindex">';
  const withRobotsMeta = withoutRobotsMeta.replace(
    /<\/head\s*>/i,
    `${robotsMeta}</head>`,
  );
  return withRobotsMeta === withoutRobotsMeta
    ? `${robotsMeta}${withoutRobotsMeta}`
    : withRobotsMeta;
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
