
import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <section className="page-section">
      <h1>404 — Page not found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link to="/" className="primary-button">
        Return home
      </Link>
    </section>
  );
}

export default NotFoundPage;
