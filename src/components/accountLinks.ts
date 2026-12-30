import { Clock, Heart, History, LibraryBig, User } from "lucide-react";

/** The owner's own pages, in the profile menu and the phone Menu. */
export const ACCOUNT_LINKS = [
  { to: "/profile", icon: User, label: "My profile" },
  { to: "/dashboard", icon: LibraryBig, label: "Library" },
  { to: "/watch-later", icon: Clock, label: "Watch later" },
  { to: "/favourites", icon: Heart, label: "Favourite videos" },
  { to: "/history", icon: History, label: "History" },
];
