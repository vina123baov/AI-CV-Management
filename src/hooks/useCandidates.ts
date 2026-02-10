import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import type { Candidate } from '@/types/candidate';

export const useCandidates = (pageSize = 10) => {
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);

    const fetchCandidates = async (
        page: number,
        search?: string,
        filters?: {
            status?: string;
            position?: string;
            level?: string;
            source?: string;
        }
    ) => {
        setLoading(true);

        try {
            const from = (page - 1) * pageSize;
            const to = page * pageSize - 1;

            console.log("Fetching candidates with params:", { page, search, filters });

            let candidateIdsByJob: string[] | null = null;

            const hasJobFilter =
                (filters?.position && filters.position !== "all") ||
                (filters?.level && filters.level !== "all");

            if (hasJobFilter) {
                let jobQuery = supabase
                    .from("cv_candidate_jobs")
                    .select(
                        `
                        candidate_id,
                        cv_jobs!inner (
                        title,
                        level
                        )
                    `
                    );

                if (filters?.position && filters.position !== "all") {
                    jobQuery = jobQuery.eq("cv_jobs.title", filters.position);
                }

                if (filters?.level && filters.level !== "all") {
                    jobQuery = jobQuery.eq("cv_jobs.level", filters.level);
                }

                const { data: jobMatches, error } = await jobQuery;
                if (error) throw error;

                candidateIdsByJob = jobMatches?.map(j => j.candidate_id) ?? [];

                if (candidateIdsByJob.length === 0) {
                    setCandidates([]);
                    setTotal(0);
                    return;
                }
            }

            let query = supabase
                .from("cv_candidates")
                .select(
                    `
                    *,
                    cv_candidate_jobs (
                        cv_jobs ( 
                            id, 
                            title, 
                            position:position_item_id (
                                id,
                                name
                            ),
                            level:level_item_id (
                                id,
                                name
                            )
                        )
                    ),
                    cv_candidate_skills (
                        cv_skills ( id, name, category )
                    ),
                    cv_sources ( id, code, channel ),
                    created_by_profile:cv_profiles!cv_candidates_created_by_fkey (
                        id,
                        full_name,
                        email,
                        role
                    ),
                    updated_by_profile:cv_profiles!cv_candidates_updated_by_fkey (
                        id,
                        full_name,
                        email,
                        role
                    )
                    `,
                    { count: "exact" }
                )
                .order("created_at", { ascending: false });

            if (search?.trim()) {
                query = query.or(
                    `full_name.ilike.%${search}%,email.ilike.%${search}%`
                );
            }

            if (filters?.status && filters.status !== "all") {
                query = query.eq("status", filters.status);
            }

            if (filters?.source && filters.source !== "all") {
                query = query.eq("source_id", filters.source);
            }

            if (candidateIdsByJob) {
                query = query.in("id", candidateIdsByJob);
            }

            query = query.range(from, to);

            const { data, error, count } = await query;
            if (error) throw error;

            setCandidates(data ?? []);
            setTotal(count ?? 0);
        } catch (err) {
            console.error("fetchCandidates error:", err);
        } finally {
            setLoading(false);
        }
    };

    return { candidates, setCandidates, loading, page, setPage, total, pageSize, fetchCandidates };
};

