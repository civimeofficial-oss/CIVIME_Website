import { apiFetch } from "../config/api";

export const categories = ["Residential", "Commercial", "Interior", "Renovation", "Infrastructure"];
export const specialties = [
  "Civil Engineer",
  "Structural Engineer",
  "Architect",
  "Interior Designer",
  "Site Supervisor",
  "Surveyor",
];
export const budgets = [
  "Under ₹25 lakh",
  "₹25–75 lakh",
  "₹75 lakh–₹2 crore",
  "Over ₹2 crore",
  "Not specified",
];

export type Project = {
  id: string;
  title: string;
  image: string;
  category: string;
  location: string;
  type: string;
  meta: string;
  detail: string;
  requirements: string[];
  budget: number;
  order: number;
  gallery: string;
};

// Marketplace records are populated from the live API only.
export const projects: Project[] = [];

export type Engineer = {
  id: string;
  name: string;
  image?: string;
  role: string;
  location: string;
  detail: string;
  skills: string[];
  portfolio?: string;
  verified?: boolean;
};

export const engineers: Engineer[] = [];

export type CatalogResponse = {
  categories: string[];
  specialties: string[];
  budgets: string[];
  projects: Project[];
  engineers: Engineer[];
};

export function applyCatalogData(data: CatalogResponse) {
  if (Array.isArray(data.categories)) {
    categories.splice(0, categories.length, ...data.categories);
  }
  if (Array.isArray(data.specialties)) {
    specialties.splice(0, specialties.length, ...data.specialties);
  }
  if (Array.isArray(data.budgets)) {
    budgets.splice(0, budgets.length, ...data.budgets);
  }
  if (Array.isArray(data.projects)) {
    projects.splice(0, projects.length, ...data.projects);
  }
  if (Array.isArray(data.engineers)) {
    engineers.splice(0, engineers.length, ...data.engineers);
  }
}

export async function fetchCatalog(): Promise<CatalogResponse> {
  const res = await apiFetch("/api/catalog");
  if (!res.ok) {
    throw new Error("Failed to fetch catalog");
  }
  const data: CatalogResponse = await res.json();
  applyCatalogData(data);
  return data;
}
