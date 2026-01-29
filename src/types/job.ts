export type Job = {
  id: string;
  title: string;
  level: string;
  department: string;
  description: string;
  requirements: string;
  benefits: string;
  mandatory_requirements?: string;
  job_type: string;
  work_location: string;
  location: string;
}