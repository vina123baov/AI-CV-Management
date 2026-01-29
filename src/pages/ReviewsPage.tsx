// src/pages/ReviewsPage.tsx
"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
// ✅ ADDED: AlertTriangle
import { RefreshCw, FileText, Star, TrendingUp, MoreHorizontal, X, AlertTriangle, Eye, RotateCcw, CheckCircle } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import Pagination from "@/components/ui/pagination"
import { sendInterviewInviteMail } from "@/services/email.service"
import { get } from "http"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"

const CATEGORY_ONBOARD_ID = "d5cb1d28-e314-4393-b8b8-05905a1a88a1";

// Helper Component để hiển thị sao
function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[...Array(5)].map((_, i) => (
        <Star key={i} className={`h-4 w-4 ${i < Math.round(rating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`} />
      ))}
    </div>
  )
}

// --- Interfaces (Merged) ---

interface Review {
  id: string;
  rating: number;
  outcome: string;
  notes: string;
  created_at: string;
  updated_at?: string; // Lấy từ V2 để theo dõi chỉnh sửa
  cv_interviews: {
    id: string;
    interviewer: string;
    interview_date: string;
    duration: string;
    location: string;
    format: string;
    cv_candidates: {
      id: string;
      full_name: string;
      cv_candidate_jobs?: {
        cv_jobs?: {
          title?: string;
          level?: string;
          id?: string;
        } | null;
      }[] | null;
    } | null;
  } | null;
}

interface PendingInterview {
  id: string;
  interview_date: string;
  interviewer: string;
  duration: string;
  location: string;
  format: string;
  cv_candidates: {
    full_name: string;
    cv_candidate_jobs?: {
      cv_jobs?: {
        title?: string;
        level?: string;
        id?: string;
      } | null;
    }[] | null;
  } | null;
}

export function ReviewsPage() {
  // --- States ---
  const [reviews, setReviews] = useState<Review[]>([]);
  const [pendingInterviews, setPendingInterviews] = useState<PendingInterview[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalReviews: 0, averageRating: 0, recommendationRate: 0 });

  // Dialog States
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isReratingDialogOpen, setIsReratingDialogOpen] = useState(false);
  const [isNewReviewDialogOpen, setIsNewReviewDialogOpen] = useState(false);

  // Data Selection States
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [selectedPendingInterview, setSelectedPendingInterview] = useState<PendingInterview | null>(null);

  // Form States
  const [newRating, setNewRating] = useState(0);
  const [newNote, setNewNote] = useState('');
  const [reviewOutcome, setReviewOutcome] = useState('pass');
  const [submitting, setSubmitting] = useState(false);

  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [jobs, setJobs] = useState<any[]>([]);

  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  const [approveOpen, setApproveOpen] = useState(false);
  const [onboardDate, setOnboardDate] = useState("");
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    setCurrentPage(1);
  }, [reviews]);

  useEffect(() => {
    async function loadJobs() {

      const { data: jobsData } = await supabase
        .from("cv_jobs")
        .select("id, title, level")
        .eq('status', 'published')
        .order("title", { ascending: true });

      if (jobsData) setJobs(jobsData);
    }

    loadJobs();
  }, []);

  useEffect(() => {
    getReviews();
  }, []);

  useEffect(() => {
    if (!selectedReview) return;

    const currentJobId =
      selectedReview.cv_interviews?.cv_candidates?.cv_candidate_jobs?.[0]?.cv_jobs?.id;

    if (currentJobId) {
      setSelectedJobId(currentJobId);
    }
  }, [selectedReview]);

  // --- Data Fetching (Merged Logic) ---
  async function getReviews() {
    setLoading(true);

    const { data: reviewData, error: reviewError } = await supabase
      .from('cv_interview_reviews')
      .select(`
        *,
        cv_interviews (
          *,
          cv_candidates (
            id,
            full_name,
            cv_candidate_jobs (
              cv_jobs ( id, title, level )
            )
          )
        )
      `)
      .order('updated_at', { ascending: false });

    const { data: pendingData, error: pendingError } = await supabase
      .from('cv_interviews')
      .select(`
        id,
        interview_date,
        interviewer,
        duration,
        location,
        format,
        cv_candidates (
          id,
          full_name,
          cv_candidate_jobs (
            cv_jobs ( id, title, level )
          )
        )
      `)
      .in('status', ['pending_review', 'reviewing'])
      .order('interview_date', { ascending: false });

    if (reviewData) {
      const uniqueReviews = (reviewData as Review[]).reduce((acc: Review[], review: Review) => {
        const existingIndex = acc.findIndex((r: Review) => r.cv_interviews?.id === review.cv_interviews?.id);

        if (existingIndex === -1) {
          acc.push(review);
        } else {
          const existingDate = new Date(acc[existingIndex].created_at);
          const currentDate = new Date(review.created_at);
          if (currentDate > existingDate) {
            acc[existingIndex] = review;
          }
        }
        return acc;
      }, [] as Review[]);

      setReviews(uniqueReviews);

      // Calculate Stats
      const total = uniqueReviews.length;
      const sumOfRatings = uniqueReviews.reduce((sum, review) => sum + review.rating, 0);
      const recommendedCount = uniqueReviews.filter(review => review.outcome === 'pass').length;

      setStats({
        totalReviews: total,
        averageRating: total > 0 ? sumOfRatings / total : 0,
        recommendationRate: total > 0 ? (recommendedCount / total) * 100 : 0,
      });
    }

    if (pendingData) {
      setPendingInterviews(pendingData as unknown as PendingInterview[]);
    }

    if (reviewError) console.error('Error fetching reviews:', reviewError);
    if (pendingError) console.error('Error fetching pending interviews:', pendingError);
    setLoading(false);
  }


  // --- Handlers ---

  // Hiển thị chi tiết
  const handleViewDetail = (review: Review) => {
    setSelectedReview(review);
    setIsDetailDialogOpen(true);
  };

  // Mở form đánh giá cho interview đang chờ
  const handleCreateReview = (interview: PendingInterview) => {
    setSelectedPendingInterview(interview);
    setIsNewReviewDialogOpen(true);
    setNewRating(0);
    setNewNote('');
    setReviewOutcome('pass');
  };

  // ✅ MERGED LOGIC: Nộp đánh giá mới + Update Candidate Status
  const handleSubmitNewReview = async () => {
    if (!selectedPendingInterview || newRating === 0) {
      alert('Vui lòng chọn số sao đánh giá!');
      return;
    }

    setSubmitting(true);
    try {
      // 1. Tạo review mới
      const { error: reviewError } = await supabase
        .from('cv_interview_reviews')
        .insert([{
          interview_id: selectedPendingInterview.id,
          rating: newRating,
          notes: newNote,
          outcome: reviewOutcome
        }]);

      if (reviewError) throw reviewError;

      // 2. Cập nhật trạng thái interview thành "Hoàn thành"
      const { error: updateError } = await supabase
        .from('cv_interviews')
        .update({ status: 'Hoàn thành' })
        .eq('id', selectedPendingInterview.id);

      if (updateError) throw updateError;

      // ✅ 3. LOGIC TỪ VERSION 1: CẬP NHẬT TRẠNG THÁI ỨNG VIÊN
      if (reviewOutcome === 'pass' || reviewOutcome === 'fail') {
        const { data: interviewData } = await supabase
          .from('cv_interviews')
          .select('candidate_id')
          .eq('id', selectedPendingInterview.id)
          .single();

        if (interviewData?.candidate_id) {
          const newCandidateStatus = reviewOutcome === 'pass' ? 'Chấp nhận' : 'Từ chối';

          const { error: candidateUpdateError } = await supabase
            .from('cv_candidates')
            .update({ status: newCandidateStatus })
            .eq('id', interviewData.candidate_id);

          if (candidateUpdateError) {
            console.error('Error updating candidate status:', candidateUpdateError);
          }
        }
      }

      // 4. Refresh dữ liệu
      await getReviews();

      // 5. Đóng dialog và reset form
      setIsNewReviewDialogOpen(false);
      setSelectedPendingInterview(null);
      setNewRating(0);
      setNewNote('');
      setReviewOutcome('pass');

      alert('Đánh giá đã được lưu thành công!');
    } catch (error) {
      console.error('Error submitting review:', error);
      alert('Có lỗi xảy ra khi lưu đánh giá!');
    } finally {
      setSubmitting(false);
    }
  };

  // Mở Dialog Đánh giá lại
  const handleRerating = (review: Review) => {
    setSelectedReview(review);
    setNewRating(review.rating);
    setNewNote(review.notes || '');
    setReviewOutcome(review.outcome); // Set outcome hiện tại
    setIsReratingDialogOpen(true);
  };

  const getOutcomeBadge = (status: string) => {
    if (status === "pass") return <Badge variant="outline" className="text-green-600 border-green-600 bg-green-50">Đạt</Badge>
    if (status === "fail") return <Badge variant="outline" className="text-red-600 border-red-600 bg-red-50">Không đạt</Badge>
    if (status === "reinterview") return <Badge variant="outline" className="text-yellow-600 border-yellow-600 bg-yellow-50">Phỏng vấn lại</Badge>
    if (status === "onboard") return <Badge variant="outline" className="text-purple-600 border-purple-600 bg-purple-50">Đã được duyệt</Badge>
    return <Badge variant="secondary">{status}</Badge>
  }

  const handleSubmitRerating = async () => {
    if (!selectedReview || newRating === 0) {
      alert('Vui lòng chọn số sao đánh giá!');
      return;
    }

    if (reviewOutcome === 'pass' && !selectedJobId) {
      alert('Vui lòng chọn vị trí cho ứng viên!');
      return;
    }

    setSubmitting(true);

    try {
      // 1️⃣ Update review
      const { error: reviewError } = await supabase
        .from('cv_interview_reviews')
        .update({
          rating: newRating,
          notes: newNote,
          outcome: reviewOutcome,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedReview.id);

      if (reviewError) throw reviewError;

      // 2️⃣ Nếu có kết quả -> xử lý ứng viên
      if (reviewOutcome === 'pass' || reviewOutcome === 'fail') {
        const candidateId =
          selectedReview.cv_interviews?.cv_candidates?.id;

        if (!candidateId) throw new Error('Không tìm thấy ứng viên');

        // 2.1 Update status candidate
        const newStatus =
          reviewOutcome === 'pass' ? 'accepted' : 'rejected';

        await supabase
          .from('cv_candidates')
          .update({ status: newStatus })
          .eq('id', candidateId);

        // 2.2 Nếu ĐẠT → đổi job
        if (reviewOutcome === 'pass') {
          // ❌ Xóa job cũ
          await supabase
            .from('cv_candidate_jobs')
            .delete()
            .eq('candidate_id', candidateId);

          // ✅ Thêm job mới
          await supabase
            .from('cv_candidate_jobs')
            .insert({
              candidate_id: candidateId,
              job_id: selectedJobId,
            });
        }
      }

      await getReviews();

      setIsReratingDialogOpen(false);
      setSelectedReview(null);
      setNewRating(0);
      setNewNote('');
      setSelectedJobId('');

      alert('✓ Cập nhật đánh giá thành công!');
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Có lỗi xảy ra');
    } finally {
      setSubmitting(false);
    }
  };

  const paginatedReviews = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    const end = start + PAGE_SIZE;
    return reviews.slice(start, end);
  }, [reviews, currentPage]);

  const handleApproveClick = (review: any) => {
    setSelectedReview(review);
    setApproveOpen(true);
  };

  const handleApproveSubmit = async () => {
    if (!selectedReview) {
      alert("Chưa chọn review");
      return;
    }

    if (!onboardDate) {
      alert("Vui lòng chọn ngày onboard");
      return;
    }

    setApproving(true);

    try {
      const interview = selectedReview.cv_interviews;
      if (!interview) {
        throw new Error("Không tìm thấy thông tin interview");
      }

      const candidate = interview.cv_candidates;
      if (!candidate || !candidate.id) {
        throw new Error("Không tìm thấy thông tin ứng viên");
      }

      const candidateId = candidate.id;
      const jobId =
        candidate.cv_candidate_jobs?.[0]?.cv_jobs?.id ?? null;

      const onboardAt = new Date(onboardDate);
      if (isNaN(onboardAt.getTime())) {
        throw new Error("Ngày onboard không hợp lệ");
      }

      if (onboardAt <= new Date()) {
        throw new Error("Ngày onboard phải sau thời điểm hiện tại");
      }

      const onboardISO = onboardAt.toISOString();

      const { error: candidateUpdateError } = await supabase
        .from("cv_candidates")
        .update({
          status: "approved",
          onboard_at: onboardISO,
        })
        .eq("id", candidateId);

      if (candidateUpdateError) {
        throw candidateUpdateError;
      }

      // const { error: interviewUpdateError } = await supabase
      //   .from("cv_interviews")
      //   .update({ status: "approved" })
      //   .eq("id", interview.id);

      // if (interviewUpdateError) {
      //   throw interviewUpdateError;
      // }

      const { error: reviewUpdateError } = await supabase
        .from("cv_interview_reviews")
        .upsert(
          {
            interview_id: interview.id,
            outcome: "onboard",
          },
          { onConflict: "interview_id" }
        );

      if (reviewUpdateError) {
        throw reviewUpdateError;
      }

      const {
        data: candidateInfo,
        error: candidateFetchError,
      } = await supabase
        .from("cv_candidates")
        .select("email, full_name")
        .eq("id", candidateId)
        .single();

      if (candidateFetchError || !candidateInfo?.email) {
        throw new Error("Không tìm thấy email ứng viên");
      }

      const {
        data: templates,
        error: templateError,
      } = await supabase
        .from("cv_email_templates")
        .select("*")
        .eq("category_id", CATEGORY_ONBOARD_ID)
        .eq("action", "confirm")
        .eq("is_default", true)
        .eq("is_active", true)
        .limit(1);

      if (templateError || !templates || templates.length === 0) {
        throw new Error("Không tìm thấy template onboard mặc định");
      }

      const template = templates[0];

      const {
        data: emailRecord,
        error: emailInsertError,
      } = await supabase
        .from("cv_emails")
        .insert([
          {
            template_id: template.id,
            candidate_id: candidateId,
            job_id: jobId,
            sender_email: "hr@yourcompany.com",
            recipient_email: candidateInfo.email,
            recipient_name: candidateInfo.full_name,
            subject: "Thư mời nhận việc",
            is_template_based: true,
            composition_type: "template",
            status: "pending",
            scheduled_at: onboardISO,
            template_variables: {
              fullName: candidateInfo.full_name,
              onboardDate: onboardAt.toLocaleString("vi-VN", {
                dateStyle: "long",
                timeStyle: "short",
              }),
              year: new Date().getFullYear(),
            },
            body: JSON.stringify({
              to: candidateInfo.email,
              categoryId: CATEGORY_ONBOARD_ID,
              action: "confirm",
              data: {
                fullName: candidateInfo.full_name,
                onboardDate: onboardAt.toLocaleString("vi-VN", {
                  dateStyle: "long",
                  timeStyle: "short",
                }),
                year: new Date().getFullYear(),
              },
            }),
          },
        ])
        .select()
        .single();

      if (emailInsertError || !emailRecord) {
        throw new Error("Không tạo được bản ghi email: " + emailInsertError?.message);
      }

      try {
        await sendInterviewInviteMail({
          to: candidateInfo.email,
          categoryId: CATEGORY_ONBOARD_ID,
          action: "confirm",
          data: {
            fullName: candidateInfo.full_name,
            onboardDate: onboardAt.toLocaleString("vi-VN", {
              dateStyle: "long",
              timeStyle: "short",
            }),
            year: new Date().getFullYear(),
          },
        });

        await supabase
          .from("cv_emails")
          .update({
            status: "sent",
            sent_at: new Date().toISOString(),
          })
          .eq("id", emailRecord.id);

      } catch (mailError: any) {
        await supabase
          .from("cv_emails")
          .update({
            status: "failed",
            error_message: mailError?.message ?? "Unknown error",
          })
          .eq("id", emailRecord.id);

        throw mailError;
      }

      setApproveOpen(false);
      setOnboardDate("");
      getReviews();
      alert("✅ Ứng viên đã được duyệt và email onboard đã được gửi!");

    } catch (err: any) {
      console.error("Approve error:", err);
      alert(err.message || "Có lỗi khi duyệt ứng viên");
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Đánh giá phỏng vấn</h1>
          <p className="text-sm text-muted-foreground">Quản lý và theo dõi đánh giá phỏng vấn</p>
        </div>
        <Button variant="outline" onClick={getReviews}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Làm mới
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tổng số đánh giá</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalReviews}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Đánh giá trung bình</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center gap-2">
              {stats.averageRating.toFixed(1)}
              <StarRating rating={stats.averageRating} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tỷ lệ khuyên nghị</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.recommendationRate.toFixed(0)}%</div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Reviews Section */}
      {pendingInterviews.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-orange-500" />
              Chờ đánh giá ({pendingInterviews.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ứng viên</TableHead>
                  <TableHead>Vị trí</TableHead>
                  <TableHead>Người PV</TableHead>
                  <TableHead>Ngày PV</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingInterviews.map((interview) => (
                  <TableRow key={interview.id}>
                    <TableCell className="font-medium">{interview.cv_candidates?.full_name || 'N/A'}</TableCell>
                    <TableCell>
                      {interview.cv_candidates?.cv_candidate_jobs?.[0]?.cv_jobs
                        ? `${interview.cv_candidates.cv_candidate_jobs[0].cv_jobs.title} - ${interview.cv_candidates.cv_candidate_jobs[0].cv_jobs.level}`
                        : 'N/A'}
                    </TableCell>
                    <TableCell>{interview.interviewer}</TableCell>
                    <TableCell>
                      {new Date(interview.interview_date).toLocaleString('vi-VN', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        onClick={() => handleCreateReview(interview)}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Đánh giá
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Reviews List Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách đánh giá</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ứng viên</TableHead>
                <TableHead>Vị trí</TableHead>
                <TableHead>Người PV</TableHead>
                <TableHead>Ngày PV</TableHead>
                <TableHead>Kết quả</TableHead>
                <TableHead>Đánh giá</TableHead>
                <TableHead>Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-24">Đang tải dữ liệu...</TableCell>
                </TableRow>
              ) : paginatedReviews.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-24">Chưa có đánh giá nào</TableCell>
                </TableRow>
              ) : (
                paginatedReviews.map((review) => (
                  <TableRow key={review.id}>
                    <TableCell className="font-medium">{review.cv_interviews?.cv_candidates?.full_name || 'N/A'}</TableCell>
                    <TableCell>
                      <TableCell>
                        {review.cv_interviews?.cv_candidates?.cv_candidate_jobs?.[0]?.cv_jobs
                          ? `${review.cv_interviews.cv_candidates.cv_candidate_jobs[0].cv_jobs.title} - ${review.cv_interviews.cv_candidates.cv_candidate_jobs[0].cv_jobs.level}`
                          : 'N/A'}
                      </TableCell>
                    </TableCell>
                    <TableCell>{review.cv_interviews?.interviewer || 'N/A'}</TableCell>
                    <TableCell>
                      {review.cv_interviews ? new Date(review.cv_interviews.interview_date).toLocaleDateString('vi-VN') : 'N/A'}
                    </TableCell>
                    <TableCell>
                      {getOutcomeBadge(review.outcome)}
                    </TableCell>
                    <TableCell><StarRating rating={review.rating} /></TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent
                          align="end"
                          className="bg-white min-w-[160px]"
                          style={{ zIndex: 50 }}
                        >
                          <DropdownMenuItem
                            onClick={() => handleViewDetail(review)}
                            className="flex items-center gap-2"
                          >
                            <Eye className="h-4 w-4 text-gray-500" />
                            <span>Hiển thị</span>
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => handleRerating(review)}
                            className="flex items-center gap-2"
                          >
                            <RotateCcw className="h-4 w-4 text-gray-500" />
                            <span>Đánh giá lại</span>
                          </DropdownMenuItem>

                          {review.outcome === 'pass' && (
                            <DropdownMenuItem
                              className="flex items-center gap-2 text-green-700 focus:text-green-700"
                              onClick={() => handleApproveClick(review)}
                            >
                              <CheckCircle className="h-4 w-4 text-green-600" />
                              <span>Duyệt ứng viên</span>
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>

                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pagination
            totalItems={reviews.length}
            pageSize={PAGE_SIZE}
            currentPage={currentPage}
            onChange={setCurrentPage}
            item="đánh giá"
          />
        </CardContent>
      </Card>

      {/* Dialog Hiển thị Chi tiết */}
      {isDetailDialogOpen && selectedReview && (
        <>
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            style={{ zIndex: 999999 }}
            onClick={() => setIsDetailDialogOpen(false)}
          />

          <div className="fixed inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 1000000 }}>
            <div className="relative bg-white rounded-lg shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto m-4 pointer-events-auto">
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-500" />
                  Chi tiết đánh giá phỏng vấn
                </h2>
                <button
                  onClick={() => setIsDetailDialogOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Thông tin ứng viên */}
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
                  <h3 className="font-semibold text-blue-900 mb-2">Thông tin ứng viên</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-sm text-blue-700">Họ tên</p>
                      <p className="font-semibold text-blue-900">{selectedReview.cv_interviews?.cv_candidates?.full_name || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-blue-700">Vị trí ứng tuyển</p>
                      <p className="font-semibold text-blue-900">
                        {selectedReview.cv_interviews?.cv_candidates?.cv_candidate_jobs?.[0]?.cv_jobs
                          ? `${selectedReview.cv_interviews.cv_candidates.cv_candidate_jobs[0].cv_jobs.title} - ${selectedReview.cv_interviews.cv_candidates.cv_candidate_jobs[0].cv_jobs.level}`
                          : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Thông tin buổi phỏng vấn */}
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <h3 className="font-semibold text-gray-900 mb-3">Thông tin buổi phỏng vấn</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Người phỏng vấn</p>
                      <p className="font-medium text-gray-900">{selectedReview.cv_interviews?.interviewer || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Ngày phỏng vấn</p>
                      <p className="font-medium text-gray-900">
                        {selectedReview.cv_interviews ? new Date(selectedReview.cv_interviews.interview_date).toLocaleString('vi-VN', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Thời lượng</p>
                      <p className="font-medium text-gray-900">{selectedReview.cv_interviews?.duration || 'N/A'} phút</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Hình thức</p>
                      <p className="font-medium text-gray-900">{selectedReview.cv_interviews?.format || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Địa điểm</p>
                      <p className="font-medium text-gray-900">{selectedReview.cv_interviews?.location || 'Chưa có thông tin'}</p>
                    </div>
                  </div>
                </div>

                {/* Đánh giá */}
                <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
                  <h3 className="font-semibold text-yellow-900 mb-3">Đánh giá</h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-yellow-700 mb-1">Rating</p>
                      <div className="flex items-center gap-2">
                        <StarRating rating={selectedReview.rating} />
                        <span className="font-bold text-yellow-900 text-lg">{selectedReview.rating}/5</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-yellow-700 mb-1">Kết quả</p>
                      <Badge className={
                        selectedReview.outcome === 'pass' ? 'bg-green-100 text-green-700' :
                          'bg-red-100 text-red-700'
                      }>
                        {selectedReview.outcome}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm text-yellow-700 mb-1">Thời gian đánh giá</p>
                      <p className="font-medium text-yellow-900">
                        {new Date(selectedReview.created_at).toLocaleString('vi-VN', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                    {selectedReview.notes && (
                      <div>
                        <p className="text-sm text-yellow-700 mb-1">Ghi chú</p>
                        <p className="text-yellow-900 bg-white rounded p-3 border border-yellow-200">{selectedReview.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t px-6 py-4 flex justify-end">
                <Button variant="outline" onClick={() => setIsDetailDialogOpen(false)}>
                  Đóng
                </Button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Dialog Đánh giá lại (Rerating) */}
      {isReratingDialogOpen && selectedReview && (
        <>
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            style={{ zIndex: 999999 }}
            onClick={() => {
              setIsReratingDialogOpen(false);
              setNewRating(0);
              setNewNote('');
            }}
          />

          <div className="fixed inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 1000000 }}>
            <div className="relative bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4 pointer-events-auto">
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-500" />
                  Đánh giá lại buổi phỏng vấn
                </h2>
                <button
                  onClick={() => {
                    setIsReratingDialogOpen(false);
                    setNewRating(0);
                    setNewNote('');
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Thông tin ứng viên */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600">Ứng viên</p>
                  <p className="font-semibold text-lg">{selectedReview.cv_interviews?.cv_candidates?.full_name}</p>
                  <p className="text-sm text-gray-600 mt-1">{selectedReview.cv_interviews?.cv_candidates?.cv_candidate_jobs?.[0]?.cv_jobs
                    ? `${selectedReview.cv_interviews.cv_candidates.cv_candidate_jobs[0].cv_jobs.title} - ${selectedReview.cv_interviews.cv_candidates.cv_candidate_jobs[0].cv_jobs.level}`
                    : 'N/A'}
                  </p>
                </div>

                {/* Đánh giá hiện tại */}
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <p className="text-sm text-blue-700 mb-2">Đánh giá hiện tại</p>
                  <div className="flex items-center gap-2 mb-3">
                    <StarRating rating={selectedReview.rating} />
                    <span className="font-bold text-blue-900">{selectedReview.rating}/5</span>
                  </div>
                  {selectedReview.notes && (
                    <div>
                      <p className="text-sm text-blue-700 mb-1">Ghi chú cũ</p>
                      <p className="text-sm text-blue-900 bg-white rounded p-2 border border-blue-200">{selectedReview.notes}</p>
                    </div>
                  )}
                </div>

                {/* Rating mới */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">
                    Đánh giá mới <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewRating(star)}
                        className="transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-10 h-10 ${star <= newRating
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-gray-300'
                            }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-lg font-semibold text-gray-700">
                      {newRating > 0 ? `${newRating}/5` : 'Chưa chọn'}
                    </span>
                  </div>
                </div>

                {/* Kết quả mới (Updated UI from V1) */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">
                    Kết quả <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={reviewOutcome}
                    onValueChange={(value) => setReviewOutcome(value)}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white" style={{ zIndex: 1000001 }}>
                      <SelectItem value="pass">
                        <div className="flex items-center gap-2">
                          <span className="text-green-600">✓</span>
                          <span>Đạt</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="fail">
                        <div className="flex items-center gap-2">
                          <span className="text-red-600">✕</span>
                          <span>Không đạt</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Thông báo cảnh báo (Feature V1) */}
                  {(reviewOutcome === 'pass' || reviewOutcome === 'fail') && (
                    <div className={`p-3 rounded-lg border-2 flex items-start gap-2 ${reviewOutcome === 'pass'
                      ? 'bg-green-50 border-green-300'
                      : 'bg-red-50 border-red-300'
                      }`}>
                      <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${reviewOutcome === 'pass' ? 'text-green-600' : 'text-red-600'
                        }`} />
                      <div className={`text-sm ${reviewOutcome === 'pass' ? 'text-green-900' : 'text-red-900'
                        }`}>
                        <p className="font-semibold mb-1">
                          {reviewOutcome === 'pass'
                            ? '✓ Trạng thái ứng viên sẽ chuyển sang "Chấp nhận"'
                            : '⚠️ Trạng thái ứng viên sẽ chuyển sang "Từ chối"'
                          }
                        </p>
                        <p className="text-xs opacity-90">
                          Hệ thống sẽ tự động cập nhật trạng thái ứng viên khi bạn lưu đánh giá.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {reviewOutcome === 'pass' && (
                  <div className="space-y-3">
                    <label className="text-sm font-medium">
                      Vị trí ứng viên (Có thể lựa chọn vị trị khác) <span className="text-red-500">*</span>
                    </label>

                    <Select
                      value={selectedJobId}
                      onValueChange={setSelectedJobId}
                    >
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="Chọn vị trí cho ứng viên" />
                      </SelectTrigger>

                      <SelectContent className="bg-white" style={{ zIndex: 1000001 }}>
                        {jobs.map(job => (
                          <SelectItem key={job.id} value={job.id}>
                            {job.title} ({job.level})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <p className="text-xs text-gray-500">
                      ⚠️ Vị trí này sẽ thay thế vị trí đã chọn trước đó
                    </p>
                  </div>
                )}

                {/* Ghi chú mới */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">
                    Ghi chú đánh giá
                  </label>
                  <Textarea
                    placeholder="Nhập ghi chú về đánh giá của bạn..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    rows={5}
                    className="resize-none"
                  />
                  <p className="text-xs text-gray-500">
                    {newNote.length}/500 ký tự
                  </p>
                </div>
              </div>

              <div className="border-t px-6 py-4 flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsReratingDialogOpen(false);
                    setNewRating(0);
                    setNewNote('');
                  }}
                  disabled={submitting}
                >
                  Hủy
                </Button>
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={handleSubmitRerating}
                  disabled={submitting || newRating === 0}
                >
                  <Star className="w-4 h-4 mr-2" />
                  {submitting ? 'Đang lưu...' : 'Cập nhật đánh giá'}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ✅ New Review Dialog (Feature V1) */}
      {isNewReviewDialogOpen && selectedPendingInterview && (
        <>
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            style={{ zIndex: 999999 }}
            onClick={() => {
              setIsNewReviewDialogOpen(false);
              setSelectedPendingInterview(null);
              setNewRating(0);
              setNewNote('');
              setReviewOutcome('pass');
            }}
          />

          <div className="fixed inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 1000000 }}>
            <div className="relative bg-white rounded-lg shadow-2xl w-full max-w-lg m-4 pointer-events-auto">
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-500" />
                  Đánh giá buổi phỏng vấn
                </h2>
                <button
                  onClick={() => {
                    setIsNewReviewDialogOpen(false);
                    setSelectedPendingInterview(null);
                    setNewRating(0);
                    setNewNote('');
                    setReviewOutcome('pass');
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Thông tin ứng viên */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600">Ứng viên</p>
                  <p className="font-semibold text-lg">{selectedPendingInterview.cv_candidates?.full_name}</p>
                  <p className="text-sm text-gray-600 mt-1">{selectedPendingInterview.cv_candidates?.cv_candidate_jobs?.[0]?.cv_jobs
                    ? `${selectedPendingInterview.cv_candidates.cv_candidate_jobs[0].cv_jobs.title} - ${selectedPendingInterview.cv_candidates.cv_candidate_jobs[0].cv_jobs.level}`
                    : 'N/A'}
                  </p>
                </div>

                {/* Rating */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">
                    Đánh giá <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewRating(star)}
                        className="transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-10 h-10 ${star <= newRating
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-gray-300'
                            }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-lg font-semibold text-gray-700">
                      {newRating > 0 ? `${newRating}/5` : 'Chưa chọn'}
                    </span>
                  </div>
                </div>

                {/* Outcome (Updated UI from V1 with Warning) */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">
                    Kết quả <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={reviewOutcome}
                    onValueChange={(value) => setReviewOutcome(value)}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white" style={{ zIndex: 1000001 }}>
                      <SelectItem value="pass">
                        <div className="flex items-center gap-2">
                          <span className="text-green-600">✓</span>
                          <span>pass</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="fail">
                        <div className="flex items-center gap-2">
                          <span className="text-red-600">✕</span>
                          <span>fail</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Thông báo cảnh báo (Feature V1) */}
                  {(reviewOutcome === 'pass' || reviewOutcome === 'fail') && (
                    <div className={`p-3 rounded-lg border-2 flex items-start gap-2 ${reviewOutcome === 'pass'
                      ? 'bg-green-50 border-green-300'
                      : 'bg-red-50 border-red-300'
                      }`}>
                      <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${reviewOutcome === 'pass' ? 'text-green-600' : 'text-red-600'
                        }`} />
                      <div className={`text-sm ${reviewOutcome === 'pass' ? 'text-green-900' : 'text-red-900'
                        }`}>
                        <p className="font-semibold mb-1">
                          {reviewOutcome === 'pass'
                            ? '✓ Trạng thái ứng viên sẽ chuyển sang "Chấp nhận"'
                            : '⚠️ Trạng thái ứng viên sẽ chuyển sang "Từ chối"'
                          }
                        </p>
                        <p className="text-xs opacity-90">
                          Khi bạn lưu đánh giá này, hệ thống sẽ tự động cập nhật trạng thái ứng viên.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Ghi chú đánh giá</label>
                  <Textarea
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Nhập ghi chú về buổi phỏng vấn..."
                    rows={4}
                    className="bg-white"
                  />
                </div>
              </div>

              <div className="border-t px-6 py-4 flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsNewReviewDialogOpen(false);
                    setSelectedPendingInterview(null);
                    setNewRating(0);
                    setNewNote('');
                    setReviewOutcome('pass');
                  }}
                  disabled={submitting}
                >
                  Hủy
                </Button>
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={handleSubmitNewReview}
                  disabled={submitting || newRating === 0}
                >
                  <Star className="w-4 h-4 mr-2" />
                  {submitting ? 'Đang lưu...' : 'Lưu đánh giá'}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}

      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Duyệt ứng viên</DialogTitle>
            <DialogDescription>
              Chọn ngày onboard cho ứng viên
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label>Ngày onboard</label>
              <Input
                type="datetime-local"
                value={onboardDate}
                min={new Date().toISOString().slice(0, 16)} // chặn chọn quá khứ
                onChange={(e) => setOnboardDate(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setApproveOpen(false)}
            >
              Hủy
            </Button>
            <Button
              onClick={handleApproveSubmit}
              disabled={!onboardDate || approving}
            >
              {approving ? "Đang duyệt..." : "Xác nhận duyệt"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  )
}