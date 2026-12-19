export function Panel({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-line bg-surface px-8 py-6">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-display text-[28px] font-medium">{title}</h2>
        {intro && (
          <p className="text-[15px] leading-normal text-muted">{intro}</p>
        )}
      </div>
      {children}
    </section>
  );
}
