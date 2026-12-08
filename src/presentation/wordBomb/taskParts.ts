/** The words a task begins with, in both card languages; the longer ones come first. */
const leads = [
  "Kategorie:",
  "Category:",
  "Beginnt mit",
  "Starts with",
  "Endet mit",
  "Ends with",
  "Enthält den Doppelbuchstaben",
  "Contains the double letter",
  "Enthält",
  "Contains",
  "Reimt sich auf",
  "Rhymes with",
  "Gegenteil von",
  "Opposite of",
] as const;

/** Dots show where the letters stand in the word, when that is fixed: "BE…", "…EN". "Contains" has none. */
function placed(lead: string, value: string): string {
  if (lead === "Beginnt mit" || lead === "Starts with") {
    // Two possible beginnings ("A oder M") each get their own dots.
    return value
      .split(/( oder | or )/)
      .map((part, index) => (index % 2 === 0 ? `${part}…` : part))
      .join("");
  }
  if (lead === "Endet mit" || lead === "Ends with") return `…${value}`;
  return value;
}

/**
 * Splits the text of a task into the kind of the task ("Starts with") and what it asks for ("BE"), so the card can show
 * the second one large. A text without such a beginning (something in common) has no lead.
 */
export function taskParts(text: string): { readonly lead: string | null; readonly value: string } {
  const lead = leads.find((candidate) => text.startsWith(`${candidate} `));
  if (!lead) return { lead: null, value: text };
  const value = text.slice(lead.length + 1).replace(/^[„“"](.+)[“”"]$/, "$1");
  const name = lead.replace(/:$/, "");
  return {
    lead: name,
    value: name === "Kategorie" || name === "Category" ? value : placed(name, value),
  };
}
