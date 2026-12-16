import { company } from "../data/company";

const money = new Intl.NumberFormat(company.locale, { style: "currency", currency: company.currency });

export const formatPrice = (minor: number) => money.format(minor / 100);
