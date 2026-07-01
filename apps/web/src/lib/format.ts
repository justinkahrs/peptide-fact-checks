export const titleCase = (value: string | null | undefined) =>
  String(value ?? "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export const formatDate = (value: string | Date | null | undefined) => {
  if (!value) return "Not reviewed";
  const date =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00`)
      : typeof value === "string"
        ? new Date(value)
        : value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

export const gradeTone = (grade: string | null | undefined) => {
  switch (grade) {
    case "A":
      return "border-emerald-800 bg-emerald-950 text-white";
    case "B":
      return "border-emerald-700 bg-emerald-100 text-emerald-950";
    case "C":
      return "border-amber-700 bg-amber-100 text-amber-950";
    case "D":
      return "border-zinc-500 bg-zinc-100 text-zinc-900";
    case "F":
    case "R":
      return "border-red-800 bg-red-100 text-red-950";
    default:
      return "border-zinc-300 bg-white text-zinc-700";
  }
};
