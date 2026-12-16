import { Link } from "react-router-dom";
import { PageHeader } from "../components/layout/Layout";
import { useTitle } from "../hooks/useTitle";

export default function NotFound() {
  useTitle("Page not found");
  return (
    <PageHeader title="This door does not open." intro="The page you are looking for does not exist or has moved.">
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/" className="btn btn-primary">Go to the home page</Link>
        <Link to="/products" className="btn btn-ghost">Browse products</Link>
      </div>
    </PageHeader>
  );
}
