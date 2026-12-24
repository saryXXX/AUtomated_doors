import { useEffect } from "react";
import { company } from "../data/company";

export function useTitle(title?: string) {
  useEffect(() => {
    // Matches the titles written into each page for search engines (src/data/seo.ts).
    document.title = title ? `${title} | ${company.fullName}` : `${company.fullName} | ${company.tagline}`;
  }, [title]);
}
