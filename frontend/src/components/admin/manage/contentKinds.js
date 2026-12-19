// The two kinds of content the admin manages. Keys match the API paths (/news, /videos).
export const CONTENT_KINDS = {
  news: { title: "News", noun: "story" },
  videos: { title: "Videos", noun: "video" },
};

// Same values as the backend's VIDEO_CATEGORIES.
export const VIDEO_CATEGORIES = [
  { value: "highlights", label: "Highlights" },
  { value: "full-match", label: "Full match" },
  { value: "interview", label: "Interview" },
];
