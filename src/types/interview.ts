export type Interview = {
  id: string;
  created_at: string;
  interview_date?: string | null;
  interviewer?: string | null;
  status?: string | null;
  round?: string | null;
  duration?: number | null;
  location?: string | null;
  format?: string | null;
  notes?: string | null;

  job?: {
    id: string;
    title: string;
    level?: string | null;
    department?: string | null;
  } | null;

  candidate?: {
    id: string;
    full_name?: string | null;
    email?: string | null;
  } | null;
};
