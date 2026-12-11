import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container" style={{ textAlign: "center", marginTop: "80px" }}>
      <div className="card" style={{ maxWidth: "480px", margin: "0 auto", padding: "32px" }}>
        <div style={{ fontSize: "40px", marginBottom: "10px" }}>404</div>
        <h1 style={{ fontSize: "22px", fontWeight: 700, marginBottom: "8px" }}>Page not found</h1>
        <p className="text-secondary" style={{ fontSize: "15px", marginBottom: "18px" }}>
          The page you are looking for does not exist.
        </p>
        <Link href="/" className="btn btn-primary">Go home</Link>
      </div>
    </main>
  );
}
