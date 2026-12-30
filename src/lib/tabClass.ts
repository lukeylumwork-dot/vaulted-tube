/** A page link in the header's second row, underlined when it is the current one. */
export const tabClass = (isActive: boolean) =>
  `h-11 shrink-0 whitespace-nowrap border-b-2 font-medium transition-colors focus-visible:-outline-offset-2 ${
    isActive ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
  }`;
