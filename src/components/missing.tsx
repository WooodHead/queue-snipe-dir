import { Link } from "@tanstack/react-router";

export function Missing() {
  return (
    <main className="qs-wrap" style={{ paddingTop: 72, paddingBottom: 96 }}>
      <h1 style={{ fontSize: 38, margin: "0 0 12px" }}>Page not found</h1>
      <p className="qs-lead">That route does not exist in QueueSnipe.</p>
      <div className="qs-mt">
        <Link to="/" className="qs-btn-primary">Return to directory</Link>
      </div>
    </main>
  );
}
