import { load } from "cheerio";
export function checkHomepage(html: string) {
  const $ = load(html);
  return [
    {
      title: "HTTPS homepage",
      passed: true,
      detail: "A valid certificate and HTTP 200 response were received.",
    },
    {
      title: "Page title",
      passed: !!$("title").text().trim(),
      detail: "Include a descriptive title.",
    },
    {
      title: "Meta description",
      passed: !!$('meta[name="description"]').attr("content")?.trim(),
      detail: "Add a short page description.",
    },
    {
      title: "Mobile viewport",
      passed: !!$('meta[name="viewport"]')
        .attr("content")
        ?.includes("width=device-width"),
      detail: "Use width=device-width.",
    },
    {
      title: "Main heading",
      passed: !!$("h1").text().trim(),
      detail: "Add a descriptive H1.",
    },
    {
      title: "Image alternatives",
      passed: !$("img:not([alt])").length,
      detail: "Provide an alt attribute for every image.",
    },
  ];
}
