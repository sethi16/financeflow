const KNOWN = ["food", "rent", "transport", "shopping", "health", "education", "entertainment", "salary"];

export default function CategoryIcon({ name, color = "#14313B", size = 32 }) {
  const key = KNOWN.includes((name || "").toLowerCase()) ? name.toLowerCase() : "other";
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full"
          style={{ width: size, height: size, backgroundColor: `${color}22` }}>
      <img src={`/assets/categories/${key}.svg`} alt="" style={{ width: size * 0.62, height: size * 0.62 }} />
    </span>
  );
}
