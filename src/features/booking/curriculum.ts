export const CURRICULUM_PROGRAMS = [
  {
    id: "raz",
    name: "Raz",
    description: "通过分级绘本提升阅读流利度。",
    icon: "book",
    tint: "#fbe3a7",
    tone: "#855315",
  },
  {
    id: "power-up",
    name: "Power Up (Cambridge)",
    description: "全面发展听说读写能力。",
    icon: "bolt",
    tint: "#d3e8dc",
    tone: "#255e4c",
  },
  {
    id: "oxford-phonics",
    name: "Oxford Phonics World",
    description: "建立字母与发音的联系，练习拼读单词。",
    icon: "phonics",
    tint: "#f9d9c9",
    tone: "#92452d",
  },
  {
    id: "reading-explore",
    name: "Reading Explore",
    description: "探索真实世界的话题，练习阅读理解。",
    icon: "globe",
    tint: "#dbe5fa",
    tone: "#34557c",
  },
] as const;

export type CurriculumProgram = (typeof CURRICULUM_PROGRAMS)[number];
export type CurriculumId = CurriculumProgram["id"];
