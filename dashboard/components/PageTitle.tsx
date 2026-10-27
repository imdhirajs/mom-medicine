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
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">{title}</h1>
        {sample && (
          <span className="bg-amber-400/20 text-amber-500 border border-amber-500/30 rounded-full px-2.5 py-0.5 text-xs font-bold">
            Sample data
          </span>
        )}
      </div>
      {children && (
        <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-fg/55 font-medium leading-relaxed">
          {children}
        </p>
      )}
    </div>
  );
}

