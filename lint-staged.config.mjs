const generatedPlayer = "public/projects/zomies/";

function sourceFiles(filenames) {
  return filenames.filter((file) => !file.replaceAll("\\", "/").includes(generatedPlayer));
}

export default {
  "*.{js,jsx,ts,tsx,css,md,json}": (filenames) => {
    const files = sourceFiles(filenames).map((file) => `"${file}"`);
    if (files.length === 0) return [];
    const list = files.join(" ");
    return [`prettier --write ${list}`, `eslint --fix ${list}`];
  },
};
