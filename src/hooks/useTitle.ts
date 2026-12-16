import { useEffect } from "react";
import { company } from "../data/company";

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${company.name}` : company.name;
  }, [title]);
}
