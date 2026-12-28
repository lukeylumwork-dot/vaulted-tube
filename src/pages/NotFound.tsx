import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { StateMessage } from "@/components/CatalogStates";
import { Button } from "@/components/ui/button";

const NotFound = () => (
  <StateMessage icon={Compass} title="Page not found" text="The address may be wrong or the page has moved.">
    <Button asChild variant="outline"><Link to="/">Back to Home</Link></Button>
  </StateMessage>
);

export default NotFound;
