// Tournament timelines (PDF) offered on a game's Tournaments page, by game slug.
// The files are in public/files/. To update one, replace the file under the same name.
const TIMELINES = {
  bgmi: [
    {
      title: "BGMI tournaments in India",
      text: "2026 season, what comes next and winners since 2021",
      file: "/files/bgmi-india-tournaments-timeline.pdf",
    },
    {
      title: "PUBG Mobile international",
      text: "2027 calendar and major winners since 2019",
      file: "/files/pubg-mobile-international-tournaments-timeline.pdf",
    },
  ],
};

export const timelinesOf = (slug) => TIMELINES[slug] ?? [];
