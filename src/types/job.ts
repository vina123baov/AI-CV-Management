// export type Job = {
//   id: string;
//   title: string;
//   level: string;
//   department: string;
//   description: string;
//   requirements: string;
//   benefits: string;
//   mandatory_requirements?: string;
//   job_type: string;
//   work_location: string;
//   location: string;
//   status: string;
// }

export type LookupItem = {
  id: string;
  name: string;
};

export type Job = {
  id: string;
  title: string;
  description?: string | null;
  requirements?: string | null;
  benefits?: string | null;
  mandatory_requirements?: string | null;
  status: "draft" | "published" | "closed";
  position?: LookupItem | null;
  department?: LookupItem | null;
  level?: LookupItem | null;
  job_type?: LookupItem | null;
  work_location?: LookupItem | null;
};

