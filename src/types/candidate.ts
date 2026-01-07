export interface Candidate {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  phone_number?: string;
  status: string;
  source: string;
  source_id: string;
  address?: string;
  university?: string;
  experience?: string;
  education?: string;
  cv_url?: string;
  cv_file_name?: string;
  cv_parsed_data?: any;
  cv_candidate_jobs?: any;
  mandatory_requirements_met?: boolean;
  mandatory_requirements_notes?: string;
  cv_sources?: {
    id: string;
    code: string;
    channel: string;
  } | null;
  cv_jobs: {
    title: string;
    level: string;
  } | null;
  cv_candidate_skills?: {
    cv_skills: {
      id: string;
      name: string;
      category?: string;
    }
  }[];
}