import { company } from "../data/company";
import { lang, LOCALES } from "./lang";

const money = new Intl.NumberFormat(LOCALES[lang], { style: "currency", currency: company.currency });

export const formatPrice = (minor: number) => money.format(minor / 100);
