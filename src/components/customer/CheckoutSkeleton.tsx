export function CheckoutSkeleton() {
  return (
    <div className="wrap page" role="status" aria-label="Memuat formulir">
      <div className="sk h-9 w-3/4" />
      <div className="form">
        {[60, 52, 128, 52, 52].map((height, index) => (
          <div key={index}>
            <div className="sk mb-2 h-5 w-24" />
            <div className="sk" style={{ height }} />
          </div>
        ))}
      </div>
    </div>
  );
}
