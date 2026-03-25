export const ProfileCardSkeleton = () => {
  return (
    <div className="shell-card animate-pulse p-6">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 rounded-2xl bg-brand-highlight" />
        <div className="flex-1 space-y-3">
          <div className="h-5 w-1/2 rounded-full bg-brand-highlight" />
          <div className="h-4 w-2/3 rounded-full bg-brand-highlight" />
        </div>
      </div>
      <div className="mt-6 space-y-3">
        <div className="h-4 rounded-full bg-brand-highlight" />
        <div className="h-4 rounded-full bg-brand-highlight" />
        <div className="h-4 w-5/6 rounded-full bg-brand-highlight" />
      </div>
      <div className="mt-6 flex gap-2">
        <div className="h-8 w-20 rounded-full bg-brand-highlight" />
        <div className="h-8 w-24 rounded-full bg-brand-highlight" />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="h-12 rounded-2xl bg-brand-highlight" />
        <div className="h-12 rounded-2xl bg-brand-highlight" />
      </div>
    </div>
  );
};
