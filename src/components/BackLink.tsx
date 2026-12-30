import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

/** Goes back to wherever the owner came from, or to `to` when this was the first page they opened. */
export default function BackLink({ to, label = "Back" }: { to: string; label?: string }) {
  const { key } = useLocation();
  const navigate = useNavigate();
  return (
    <Link
      to={to}
      onClick={(e) => {
        // The first page of a visit has nothing behind it.
        if (key === "default" || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        navigate(-1);
      }}
      className="mb-2 inline-flex h-11 items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" /> {label}
    </Link>
  );
}
