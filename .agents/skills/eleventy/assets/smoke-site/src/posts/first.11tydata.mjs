export default {
  section: "Template defaults",
  eleventyComputed: {
    summaryLine(data) {
      return `${data.title} / ${data.section}`;
    },
  },
};
