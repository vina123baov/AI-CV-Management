import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import type { Interview } from "@/types/interview";
import { useAuth } from "@/contexts/AuthContext";

export const useMyInterviews = () => {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const fetchMyInterviews = async () => {
    if (!user) return;

    setLoading(true);
    try {
      /**
       * 1. Lấy candidate của user hiện tại
       */
      const { data: candidate, error: candidateError } = await supabase
        .from("cv_candidates")
        .select("id, full_name, email")
        .eq("created_by", user.id)
        .single();

      if (candidateError || !candidate) {
        console.error("Cannot find candidate:", candidateError);
        return;
      }

      /**
       * 2. Lấy danh sách interview + job + candidate
       */
      const { data, error } = await supabase
        .from("cv_interviews")
        .select(`
          id,
          created_at,
          interview_date,
          interviewer,
          status,
          round,
          duration,
          location,
          format,
          notes,
          cv_jobs (
            id,
            title,
            level,
            department
          ),
          cv_candidates (
            id,
            full_name,
            email
          )
        `)
        .eq("candidate_id", candidate.id)
        .order("interview_date", { ascending: true });

      if (error) throw error;

      /**
       * 3. Map dữ liệu về đúng shape Interview
       */
      const mapped: Interview[] =
        data?.map((i: any) => ({
          id: i.id,
          created_at: i.created_at,
          interview_date: i.interview_date,
          interviewer: i.interviewer,
          status: i.status,
          round: i.round,
          duration: i.duration,
          location: i.location,
          format: i.format,
          notes: i.notes,
          job: i.cv_jobs,
          candidate: i.cv_candidates,
        })) ?? [];

      setInterviews(mapped);
    } catch (err) {
      console.error("Fetch my interviews failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyInterviews();
  }, [user?.id]);

  return { interviews, loading };
};
