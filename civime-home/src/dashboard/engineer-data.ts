export type EngineerProject = {
  id: string;
  title: string;
  client: string;
  location: string;
  discipline: string;
  image: string;
  progress: number;
  due: string;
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
};
