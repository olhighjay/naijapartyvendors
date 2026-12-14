export function RegisterProgress({ step }: { step: 1 | 2 }) {
  return (
    <div className="mt-8">
      <p className="text-sm text-muted">Step {step} of 2</p>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: step === 1 ? "50%" : "100%" }}
        />
      </div>
    </div>
  );
}
