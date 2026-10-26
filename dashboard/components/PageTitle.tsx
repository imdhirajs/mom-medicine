export function PageTitle({
  title,
  children,
  sample,
}: {
  title: string;
  children?: React.ReactNode;
  sample?: boolean;
}) {
  return (
    <div className="mt-8 sm:mt-10 mb-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-title text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.02] pb-1">{title}</h1>
        {sample && <span className="bg-warn rounded-full px-3 py-1 text-xs font-semibold">Sample data</span>}
      </div>
      {children && <div className="mt-3 max-w-2xl text-fg/65 leading-relaxed">{children}</div>}
    </div>
  );
}
