import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

export type JobFilterOption = {
  title: string;
  levels: string[];
};

export const useJobsForFilter = () => {
  const [jobs, setJobs] = useState<JobFilterOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('cv_jobs')
          .select('title, level')
          .eq('status', 'active');

        if (error) throw error;

        // gom theo title → nhiều level
        const map = new Map<string, Set<string>>();

        data?.forEach(job => {
          if (!map.has(job.title)) {
            map.set(job.title, new Set());
          }
          if (job.level) {
            map.get(job.title)!.add(job.level);
          }
        });

        const result: JobFilterOption[] = Array.from(map.entries()).map(
          ([title, levels]) => ({
            title,
            levels: Array.from(levels),
          })
        );

        setJobs(result);
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, []);

  return { jobs, loading };
};
