export type EngineerProject = {
  id: string;
  title: string;
  client: string;
  location: string;
  discipline: string;
  image: string;
  progress: number;
  due: string;
  source?: "booking" | "customer_project";
  status?: "progress" | "complete";
};

export type ProjectRequest = {
  id: string;
  title: string;
  client: string;
  location: string;
  discipline: string;
  budget: string;
  received: string;
  image: string;
  source?: "booking" | "customer_project";
};
