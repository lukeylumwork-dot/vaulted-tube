import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const NotFound = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center text-center">
    <h1 className="font-display text-8xl leading-none text-primary mb-4">404</h1>
    <p className="text-lg text-foreground mb-6">Page not found</p>
    <Link to="/" className="text-link underline underline-offset-2 hover:no-underline flex items-center gap-1">
      <ArrowLeft className="h-4 w-4" /> Back to Home
    </Link>
  </div>
);

export default NotFound;
