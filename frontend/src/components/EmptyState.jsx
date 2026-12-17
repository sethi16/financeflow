export default function EmptyState({ image, title, text }) {
  return (
    <div className="panel py-8 text-center">
      <img src={`/assets/empty/${image}.svg`} alt="" className="mx-auto h-32" />
      <h2 className="mt-3 font-semibold">{title}</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm">{text}</p>
    </div>
  );
}
