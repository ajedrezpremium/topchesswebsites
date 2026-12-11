import type { ToolDefinition } from "./router";

export const AGENT_TOOLS: ToolDefinition[] = [
  {
    name: "search_websites",
    description: "Search approved real chess websites in the TopChessWebsites directory. Returns verified database records only.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Free text query, website name, domain, goal, section or category." },
        category: { type: "string", description: "Category slug, e.g. aprender, jugar, entrenar, comprar, competir, organizar, analizar-ia, ninos, informacion." },
        section: { type: "string", description: "Section slug, e.g. aperturas, ranking, torneos, partidas-en-vivo, noticias." },
        language: { type: "string", description: "Language code, e.g. es, en, gl, fr." },
        country: { type: "string", description: "ISO 3166-1 alpha-2 country code." },
        limit: { type: "integer", minimum: 1, maximum: 20 },
      },
    },
  },
  {
    name: "filter_websites",
    description: "Build an internal ranking filter link. Returns an action; no external promotion.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string" },
        category: { type: "string" },
        section: { type: "string" },
        language: { type: "string" },
        country: { type: "string" },
        novedades: { type: "boolean" },
        weekly: { type: "boolean" },
        sort: { type: "string", enum: ["position", "likes", "likes_week", "traffic", "created_at", "name", "change", "category"] },
      },
    },
  },
  {
    name: "open_ficha",
    description: "Open a real website profile inside TopChessWebsites by id, name, domain or URL.",
    parameters: {
      type: "object",
      properties: { website: { type: "string", description: "Website id, name, domain, URL, or unambiguous fragment." } },
      required: ["website"],
    },
  },
  {
    name: "submit_website",
    description: "Start adding a website. The app sends the owner to the real form; no website is created without owner input.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        url: { type: "string" },
        category: { type: "string" },
        description: { type: "string" },
      },
    },
  },
  {
    name: "like_website",
    description: "Prepare adding a like for a real website. Requires explicit user confirmation; does not mutate by itself.",
    parameters: {
      type: "object",
      properties: { website: { type: "string", description: "Website id, name, domain or URL." } },
      required: ["website"],
    },
  },
  {
    name: "unlike_website",
    description: "Prepare removing a like for a real website. Requires explicit user confirmation; does not mutate by itself.",
    parameters: {
      type: "object",
      properties: { website: { type: "string", description: "Website id, name, domain or URL." } },
      required: ["website"],
    },
  },
  {
    name: "explain_ranking",
    description: "Explain exactly how TopChessWebsites ranking works with real formula and limits.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "compare_websites",
    description: "Compare two or more real websites already in the directory.",
    parameters: {
      type: "object",
      properties: { websites: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 4 } },
      required: ["websites"],
    },
  },
];

export type AgentToolName = (typeof AGENT_TOOLS)[number]["name"];
