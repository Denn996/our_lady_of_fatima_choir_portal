export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="choir-card py-14 px-6 text-center">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-[#f3efe6] text-[#c89b3c] flex items-center justify-center mx-auto mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="font-display text-2xl font-bold text-[#0f2544] mb-1.5">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-[#1e242b]/65 max-w-md mx-auto mb-5">
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
