"use client"
import { useState, useEffect } from "react"
import { Search, Plus, Eye, Edit, Trash2, Users, UserCheck, TrendingUp, Filter, Download, FileText, Brain, X, AlertTriangle, CheckCircle2, Info, MoreHorizontal, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { saveCandidateSkills, getCandidateSkills, type Skill } from "@/utils/skillsHelper"
import { SkillsInput } from "@/components/ui/skills-input"
import { Input } from "@/components/ui/input"

import { ActivityLogger } from '@/lib/activityLogger';

const Checkbox = ({ id, checked, onCheckedChange, className }: {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
}) => (
  <input
    type="checkbox"
    id={id}
    checked={checked}
    onChange={(e) => onCheckedChange(e.target.checked)}
    className={`h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 ${className || ''}`}
  />
);

import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
  SelectItem
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Textarea } from "@/components/ui/textarea"
import { supabase } from "@/lib/supabaseClient"
import { parseCV, validateCVFile, type ParsedCV } from "@/utils/cvParser"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useAuth } from "@/contexts/AuthContext"
import { Navigate } from "react-router-dom"
import { create } from "domain"
import CandidateDetail from "@/components/candidates/CandidateDetail"
import { useSearchParams } from "react-router-dom";
import { sendInterviewInviteMail } from "@/services/email.service"
import { JobApplyCard } from "@/components/candidates/JobApplyCard"
import type { Job } from "@/types/job"
import { JobDetailDialog } from "@/components/candidates/JobDetailDialog"
import { deepSanitize } from "@/utils/deepSanitize"

const CATEGORY_INTERVIEW_ID = "d5cb1d28-e314-4393-b8b8-05905a1a88a1";

interface Candidate {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  phone_number?: string;
  status: string;
  source: string;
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
  source_id?: string;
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

export function MyCVPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState<'basic' | 'cv' | 'requirements'>('basic');
  const [isSaving, setIsSaving] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedCV | null>(null);

  const [editCandidate, setEditCandidate] = useState<Candidate | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Candidate | null>(null);
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [mandatoryRequirementsMet, setMandatoryRequirementsMet] = useState(false);
  const [mandatoryRequirementsNotes, setMandatoryRequirementsNotes] = useState('');
  const [showRequirementsWarning, setShowRequirementsWarning] = useState(false);
  const { user, loading: authLoading } = useAuth()
  const [searchParams] = useSearchParams();
  const [sources, setSources] = useState<{ id: string; code: string; channel: string }[]>([]);
  const [jobDialogOpen, setJobDialogOpen] = useState(false);

  const [selectedJobs, setSelectedJobs] = useState<Job[]>([]);

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    job_ids: [] as string[],
    address: '',
    experience: '',
    education: '',
    university: '',
    status: 'Mới',
    source: '',
    source_id: '',
    skills: [] as string[]
  });

  useEffect(() => {
    async function fetchSources() {
      const { data } = await supabase
        .from('cv_sources')
        .select('id, code, channel')
        .eq('is_active', true)
        .order('channel')

      if (data) setSources(data)
    }

    fetchSources()
  }, [])

  useEffect(() => {
    let sourceCode = searchParams.get("source")

    if (!sourceCode) {
      sourceCode = sessionStorage.getItem("source") || null
    } else {
      sessionStorage.setItem("source", sourceCode)
      window.history.replaceState({}, "", window.location.pathname)
    }

    if (!sourceCode || sources.length === 0) return

    const found = sources.find(s => s.code === sourceCode)
    if (found) {
      handleInputChange("source", found.id)
    }
  }, [searchParams, sources])

  useEffect(() => {
    fetchCandidates();
  }, []);

  useEffect(() => {
    async function getJobs() {
      const { data, error } = await supabase
        .from("cv_jobs")
        .select(`
          id,
          title,
          description,
          requirements,
          benefits,
          mandatory_requirements,
          status,

          department:department_item_id (
            id,
            name
          ),
          level:level_item_id (
            id,
            name
          ),
          job_type:job_type_item_id (
            id,
            name
          ),
          work_location:work_location_item_id (
            id,
            name
          )
        `)
          .eq("status", "published")
          .order("title");
      if (error) {
        console.error("Error fetching jobs:", error);
        return;
      }

      setJobs(
        (data ?? []).map((job: any) => ({
          ...job,
          department: Array.isArray(job.department) ? job.department[0] : job.department,
          level: Array.isArray(job.level) ? job.level[0] : job.level,
          job_type: Array.isArray(job.job_type) ? job.job_type[0] : job.job_type,
          work_location: Array.isArray(job.work_location) ? job.work_location[0] : job.work_location,
        }))
      );
    }

    getJobs();
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Đang xác thực...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  useEffect(() => {
    if (formData.job_ids.length > 0) {
      const firstJobId = formData.job_ids[0];
      const job = jobs.find(j => j.id === firstJobId);

      setSelectedJob(job || null);
    } else {
      setSelectedJob(null);
      setMandatoryRequirementsMet(false);
      setMandatoryRequirementsNotes('');
    }
  }, [formData.job_ids, jobs]);

  const fetchCandidates = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from('cv_candidates')
      .select(`
      *,
      cv_jobs ( id, title, level ),
      cv_candidate_jobs (
        job_id,
        cv_jobs ( 
          id, 
          title, 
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
      cv_interviews ( id, interview_date, status )
    `)
      .eq('created_by', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching candidates:', error);
    }

    if (data) {
      setCandidates(data as Candidate[]);
    }

    setLoading(false);
  };

  const handleInputChange = (field: string, value: string | string[]) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const resetForm = () => {
    setFormData({
      full_name: '',
      email: '',
      phone_number: '',
      job_ids: [],
      address: '',
      experience: '',
      education: '',
      university: '',
      status: 'Mới',
      source: '',
      source_id: '',
      skills: []
    });
    setCurrentTab('basic');
    setSelectedFile(null);
    setParsedData(null);
    setSelectedJob(null);
    setMandatoryRequirementsMet(false);
    setMandatoryRequirementsNotes('');
    setShowRequirementsWarning(false);
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateCVFile(file);
    if (!validation.valid) {
      alert(validation.error);
      event.target.value = '';
      return;
    }

    setSelectedFile(file);

    try {
      setIsUploading(true);
      const parsed = await parseCV(file);
      setParsedData(parsed);

      let filledCount = 0;
      const foundInfo = [];

      if (parsed.fullName) {
        handleInputChange('full_name', parsed.fullName);
        foundInfo.push(`👤 Họ tên: ${parsed.fullName}`);
        filledCount++;
      } else {
        console.error('❌ Không tìm thấy Họ tên');
      }

      if (parsed.email) {
        handleInputChange('email', parsed.email);
        foundInfo.push(`📧 Email: ${parsed.email}`);
        filledCount++;
      } else {
      }

      if (parsed.phone) {
        handleInputChange('phone_number', parsed.phone);
        foundInfo.push(`📱 SĐT: ${parsed.phone}`);
        filledCount++;
      } else {
        console.error('Không tìm thấy SĐT');
      }

      if (parsed.address) {
        handleInputChange('address', parsed.address);
        foundInfo.push(`📍 Địa chỉ: ${parsed.address}`);
        filledCount++;
      } else {
        console.error('Không tìm thấy Địa chỉ');
      }

      if (parsed.university) {
        handleInputChange('university', parsed.university);
        foundInfo.push(`🎓 Trường: ${parsed.university}`);
        filledCount++;
      } else {
        console.error('Không tìm thấy Trường học');
      }

      if (parsed.education) {
        handleInputChange('education', parsed.education);
        foundInfo.push(`📚 Học vấn: ${parsed.education}`);
        filledCount++;
      } else {
        console.error('Không tìm thấy Học vấn');
      }

      if (parsed.experience) {
        handleInputChange('experience', parsed.experience);
        const expPreview = parsed.experience.length > 50
          ? parsed.experience.substring(0, 50) + '...'
          : parsed.experience;
        foundInfo.push(`💼 Kinh nghiệm: ${expPreview}`);
        filledCount++;
      } else {
        console.error('Không tìm thấy Kinh nghiệm');
      }

      if (parsed.skills && parsed.skills.length > 0) {
        handleInputChange('skills', parsed.skills);
        foundInfo.push(`🔧 Kỹ năng: ${parsed.skills.length} kỹ năng (${parsed.skills.slice(0, 5).join(', ')}${parsed.skills.length > 5 ? '...' : ''})`);
        filledCount++;
      } else {
        console.error('Không tìm thấy Skills');
      }

      const message = filledCount > 0
        ? `✅ Đã phân tích CV thành công!\n\n` +
        `Tự động điền ${filledCount}/8 trường:\n${foundInfo.join('\n')}\n\n` +
        `${filledCount < 8 ? '⚠️ Vui lòng bổ sung các trường còn thiếu.' : '✓ Tất cả thông tin đã được điền!'}`
        : `⚠️ Không thể trích xuất thông tin từ CV.\n\n` +
        `Vui lòng nhập thủ công hoặc thử file CV khác.`;

      alert(message);

      if (filledCount > 0) {
        setTimeout(() => {
          setCurrentTab('basic');
        }, 300);
      }

    } catch (error: any) {
      console.error('Lỗi parse CV:', error);
      alert('⚠️ Không thể phân tích CV:\n' + (error.message || 'Lỗi không xác định'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setParsedData(null);
  };

  const handleSubmit = async () => {
    if (!formData.full_name || !formData.email || formData.job_ids.length === 0) {
      alert('Vui lòng điền đầy đủ thông tin bắt buộc (Họ tên, Email, Vị trí ứng tuyển)');
      return;
    }

    if (selectedJob?.mandatory_requirements && !mandatoryRequirementsMet) {
      setShowRequirementsWarning(true);
      setCurrentTab('requirements');
      return;
    }

    setIsSaving(true);

    try {
      let cvUrl: string | null = null;
      let cvFileName: string | null = null;
      let parsedCV: any = null;

      if (selectedFile) {
        const fileName = `${Date.now()}_${selectedFile.name}`;

        const { error: uploadError } = await supabase.storage
          .from('cv-files')
          .upload(fileName, selectedFile);

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase
          .storage
          .from('cv-files')
          .getPublicUrl(fileName);

        cvUrl = publicUrlData.publicUrl;
        cvFileName = selectedFile.name;
        parsedCV = parsedData ? deepSanitize(parsedData) : null;
      }

      const { data: candidate, error: candidateError } = await supabase
        .from('cv_candidates')
        .insert({
          full_name: formData.full_name,
          email: formData.email,
          phone_number: formData.phone_number || null,
          address: formData.address || null,
          experience: formData.experience || null,
          education: formData.education || null,
          university: formData.university || null,
          job_id: null,
          status: 'new',
          cv_url: cvUrl,
          cv_file_name: cvFileName,
          cv_parsed_data: parsedCV,
          mandatory_requirements_met: mandatoryRequirementsMet,
          mandatory_requirements_notes: mandatoryRequirementsNotes || null,
          source_id: formData.source || null,
          created_by: user?.id
        })
        .select()
        .single();

      if (candidateError) throw candidateError;

      const candidateJobs = formData.job_ids.map(jobId => ({
        candidate_id: candidate.id,
        job_id: jobId,
      }));

      const { error: candidateJobError } = await supabase
        .from('cv_candidate_jobs')
        .insert(candidateJobs);

      if (candidateJobError) throw candidateJobError;

      await saveCandidateSkills(candidate.id, formData.skills);

      try {
        const jobTitles = jobs
          .filter(j => formData.job_ids.includes(j.id))
          .map(j => j.title)
          .join(', ');

        await ActivityLogger.logCVSubmitted(
          formData.full_name,
          candidate.id,
          jobTitles
        );
      } catch (logError) {
        console.error('Failed to log activity:', logError);
      }

      const { data: fullData } = await supabase
        .from('cv_candidates')
        .select(`
        *,
        cv_candidate_jobs (
          cv_jobs ( 
            id, 
            title, 
            level:level_item_id (
              id,
              name
            )
          )
        ),
        cv_candidate_skills (
          cv_skills ( id, name, category )
        ),
        cv_sources ( id, code, channel )
      `)
        .eq('id', candidate.id)
        .single();

      if (fullData) {
        setCandidates(prev => [fullData as Candidate, ...prev]);
        setIsDialogOpen(false);
        resetForm();

        try {
          const jobTitles = jobs
            .filter(j => formData.job_ids.includes(j.id))
            .map(j => j.title)
            .join(', ');

          const jobLevels = jobs
            .filter(j => formData.job_ids.includes(j.id))
            .map(j => j.level?.name || '')
            .join(', ');

          const selectedJobs = jobs.filter(job =>
            formData.job_ids.includes(job.id)
          );

          const jobDisplayTitles = selectedJobs.map(job =>
            job.level?.name
              ? `${job.title} (${job.level.name})`
              : job.title
          );
          await sendInterviewInviteMail({
            to: formData.email,
            categoryId: CATEGORY_INTERVIEW_ID,
            action: "thank",
            data: {
              full_name: formData.full_name,
              email: formData.email,
              job_positions: jobDisplayTitles.join(", "),
              submitted_at: new Date().toLocaleString("vi-VN"),
              year: new Date().getFullYear()
            }
          });
        } catch (mailError) {
          console.error("Send thank-you email failed:", mailError);
        }

        alert('Thêm ứng viên thành công!');
      }

    } catch (err: any) {
      console.error('Error creating candidate:', err);
      alert('Lỗi: ' + (err.message || 'Không thể thêm ứng viên'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateCandidate = async () => {
    if (!editCandidate) return;
    setIsSaving(true);

    try {
      // Cập nhật thông tin cơ bản
      const { error: updateError } = await supabase
        .from('cv_candidates')
        .update({
          full_name: formData.full_name,
          email: formData.email,
          phone_number: formData.phone_number || null,
          address: formData.address || null,
          experience: formData.experience || null,
          education: formData.education || null,
          university: formData.university || null,
          source: formData.source || null,
          source_id: formData.source_id || null,
          updated_at: new Date().toISOString(),
          updated_by: user?.id
        })
        .eq('id', editCandidate.id);

      if (updateError) throw updateError;

      // Chỉ cập nhật skills, bỏ hoàn toàn phần job
      await saveCandidateSkills(editCandidate.id, formData.skills);

      // Lấy dữ liệu đầy đủ của candidate
      const { data: completeData, error: fetchError } = await supabase
        .from('cv_candidates')
        .select(`
        *,
        cv_candidate_jobs (
          job_id,
          cv_jobs ( 
            id, 
            title, 
            level:level_item_id (
              id,
              name
            )
          )
        ),
        cv_candidate_skills (
          cv_skills ( id, name, category )
        ),
        cv_sources ( id, code, channel )
      `)
        .eq('id', editCandidate.id)
        .single();

      if (fetchError) throw fetchError;

      // Cập nhật state
      setCandidates(prev =>
        prev.map(c =>
          c.id === editCandidate.id ? (completeData as Candidate) : c
        )
      );

      setEditCandidate(null);
      resetForm();
      alert('✓ Cập nhật thông tin thành công!');
    } catch (err: any) {
      console.error('Error updating candidate:', err);
      alert('Lỗi: ' + (err.message || 'Không thể cập nhật'));
    } finally {
      setIsSaving(false);
    }
  };

  console.log("Editing candidate:", candidates);

  const handleEditCandidate = (candidate: Candidate) => {
    const skills =
      candidate.cv_candidate_skills?.map(item => item.cv_skills.name) || [];

    const jobIds =
      candidate.cv_candidate_jobs?.map((j: { job_id: any }) => j.job_id) || [];

    setFormData({
      full_name: candidate.full_name || '',
      email: candidate.email || '',
      phone_number: candidate.phone_number || '',
      job_ids: jobIds,
      address: candidate.address || '',
      experience: candidate.experience || '',
      education: candidate.education || '',
      university: candidate.university || '',
      status: candidate.status || 'Mới',
      source: candidate.source || '',
      source_id: candidate.source_id || '',
      skills,
    });

    setEditCandidate(candidate);
  };

  const handleDeleteCandidate = (candidate: Candidate) => {
    setDeleteCandidate(candidate);
  };

  const confirmDelete = async () => {
    if (!deleteCandidate) return;

    const candidateName = deleteCandidate.full_name;

    try {
      if (deleteCandidate.cv_url) {
        const fileName = deleteCandidate.cv_url.split('/').pop();
        if (fileName) {
          await supabase.storage.from('cv-files').remove([fileName]);
        }
      }

      const { error } = await supabase
        .from('cv_candidates')
        .delete()
        .eq('id', deleteCandidate.id);

      if (error) throw error;

      try {
        await ActivityLogger.logCVDeleted(candidateName);
      } catch (logError) {
        console.error('Failed to log activity:', logError);
      }

      setCandidates(prev => prev.filter(c => c.id !== deleteCandidate.id));
      setDeleteCandidate(null);
      alert('✓ Đã xóa ứng viên thành công!');
    } catch (err: any) {
      console.error('Error deleting candidate:', err);
      alert('Lỗi khi xóa: ' + (err.message || 'Không xác định'));
    }
  };

  console.log("formData:", formData);

  const handleApplyNow = (job: Job) => {
    handleInputChange("job_ids", [job.id]);

    setCurrentTab("basic");
    setMandatoryRequirementsMet(false);
    setShowRequirementsWarning(false);

    setIsDialogOpen(true);
  };

  const handleToggleSelect = (job: Job) => {
    setSelectedJobs(prev =>
      prev.some(j => j.id === job.id)
        ? prev.filter(j => j.id !== job.id)
        : [...prev, job]
    );
  };

  return (
    <div className="min-h-screen bg-gray-50/50 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Quản lý CV của tôi</h1>
          <p className="text-sm text-muted-foreground">Quản lý và theo dõi CV của tôi</p>
        </div>
      </div>

      {candidates.length > 0 ? (
        <CandidateDetail
          candidate={candidates}
          onDeleteCV={() => handleDeleteCandidate(candidates[0])}
          onEditCandidate={() => handleEditCandidate(candidates[0])}
        />
      ) : (
        <div className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-gray-900">
              Bạn chưa ứng tuyển vị trí nào
            </h2>
            <p className="text-gray-500">
              Hãy chọn một vị trí bên dưới để ứng tuyển
            </p>
          </div>

          {selectedJobs.length > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
              <div
                className="
        flex items-center gap-4
        bg-white border border-blue-200
        shadow-xl rounded-2xl
        px-6 py-4
        backdrop-blur
      "
              >
                {/* Text */}
                <div className="text-sm">
                  <p className="font-semibold text-gray-900">
                    Đã chọn {selectedJobs.length} vị trí
                  </p>
                  <p className="text-gray-500 text-xs">
                    Ứng tuyển cùng lúc chỉ với 1 lần
                  </p>
                </div>

                {/* Button */}
                <Button
                  size="lg"
                  className="
                    !bg-gradient-to-r from-blue-600 to-indigo-600
                    hover:from-blue-700 hover:to-indigo-700
                    !text-white !border-0
                    shadow-md hover:shadow-lg
                    transition
                  "
                  onClick={() => {
                    setFormData(prev => ({
                      ...prev,
                      job_ids: selectedJobs.map(j => j.id),
                    }));
                    setIsDialogOpen(true);
                  }}
                >
                  Ứng tuyển ngay
                </Button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {jobs
              .filter(job => job.status === "published")
              .map(job => (
                <JobApplyCard
                  key={job.id}
                  job={job}
                  onViewDetail={(job) => {
                    setSelectedJob(job);
                    setJobDialogOpen(true);
                  }}
                  onApply={(job) => {
                    handleApplyNow(job);
                  }}
                  selected={selectedJobs.some(j => j.id === job.id)}
                  onToggleSelect={(job) => {
                    handleToggleSelect(job);
                  }}
                />
              ))}
          </div>
        </div>
      )}

      {/* Thêm CV mới Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-xl font-bold">Thêm CV mới của tôi</DialogTitle>
                <p className="text-sm text-gray-500 mt-1">
                  Nhập thông tin cá nhân của bạn và tải lên CV nếu có. Các trường có dấu (*) là bắt buộc.
                </p>
              </div>
            </div>
          </DialogHeader>

          {/* Tabs */}
          <div className="flex gap-2 mt-4">
            <button
              className={`flex-1 px-4 py-2 text-sm font-medium transition-colors rounded-lg ${currentTab === 'basic'
                ? 'bg-blue-50 text-blue-600 border-2 border-blue-200'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              onClick={() => setCurrentTab('basic')}
            >
              Thông tin cơ bản
            </button>
            <button
              className={`flex-1 px-4 py-2 text-sm font-medium transition-colors rounded-lg ${currentTab === 'cv'
                ? 'bg-blue-50 text-blue-600 border-2 border-blue-200'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              onClick={() => setCurrentTab('cv')}
            >
              CV & Tài liệu
            </button>

            {/* Tính toán các job có yêu cầu bắt buộc */}
            {jobs.some(job => formData.job_ids.includes(job.id) && job.mandatory_requirements) && (
              <button
                className={`flex-1 px-4 py-2 text-sm font-medium transition-colors rounded-lg relative ${currentTab === 'requirements'
                  ? 'bg-amber-50 text-amber-700 border-2 border-amber-300'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                onClick={() => setCurrentTab('requirements')}
              >
                Yêu cầu bắt buộc
                {!mandatoryRequirementsMet && (
                  <AlertTriangle className="w-4 h-4 absolute -top-1 -right-1 text-red-500" />
                )}
              </button>
            )}
          </div>

          <div className="mt-6 space-y-4">
            {currentTab === 'basic' && (
              <>
                {/* Thông tin cơ bản */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Họ và tên <span className="text-red-500">*</span>
                    </label>
                    <Input
                      placeholder="Nhập họ tên đầy đủ"
                      value={formData.full_name}
                      onChange={(e) => handleInputChange('full_name', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="email"
                      placeholder="example@email.com"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Số điện thoại</label>
                    <Input
                      placeholder="0123456789"
                      value={formData.phone_number}
                      onChange={(e) => handleInputChange('phone_number', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Vị trí ứng tuyển <span className="text-red-500">*</span>
                    </label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start">
                          {formData.job_ids.length > 0
                            ? `${formData.job_ids.length} vị trí đã chọn`
                            : 'Chọn vị trí ứng tuyển'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[350px] max-h-[300px] overflow-y-auto">
                        {jobs.map(job => {
                          const checked = formData.job_ids.includes(job.id);
                          return (
                            <div key={job.id} className="flex items-center gap-2 py-1">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(v) => {
                                  const next = v
                                    ? [...formData.job_ids, job.id]
                                    : formData.job_ids.filter(id => id !== job.id);
                                  handleInputChange('job_ids', next);
                                }}
                              />
                              <span className="text-sm">
                                {job.title} - {job.level?.name || 'Không xác định'}
                              </span>
                            </div>
                          );
                        })}
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                {/* Thông báo yêu cầu bắt buộc */}
                {jobs.some(job => formData.job_ids.includes(job.id) && job.mandatory_requirements) && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <Info className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm">
                        <p className="font-medium text-amber-900">Một hoặc nhiều vị trí có yêu cầu bắt buộc</p>
                        <p className="text-amber-700 text-xs mt-1">
                          Vui lòng kiểm tra tab "Yêu cầu bắt buộc" để xác nhận ứng viên đáp ứng đủ điều kiện
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Địa chỉ</label>
                  <Input
                    placeholder="Nhập địa chỉ"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Trường học</label>
                  <Input
                    placeholder="VD: Đại học Bách Khoa TP.HCM"
                    value={formData.university}
                    onChange={(e) => handleInputChange('university', e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Kinh nghiệm</label>
                    <Textarea
                      placeholder="VD: 3 năm làm Frontend Developer tại ABC Company"
                      className="min-h-[80px] resize-none"
                      value={formData.experience}
                      onChange={(e) => handleInputChange('experience', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Học vấn</label>
                    <Textarea
                      placeholder="VD: Cử nhân CNTT, GPA 3.5/4.0"
                      className="min-h-[80px] resize-none"
                      value={formData.education}
                      onChange={(e) => handleInputChange('education', e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Nguồn ứng tuyển</label>
                  <Select
                    value={formData.source}
                    onValueChange={(value) => handleInputChange('source', value)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Chọn nguồn" />
                    </SelectTrigger>

                    <SelectContent className="bg-white z-50 shadow-lg border">
                      {sources.map(src => (
                        <SelectItem key={src.id} value={src.id}>
                          {src.channel}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Kỹ năng</label>
                  <SkillsInput
                    value={formData.skills}
                    onChange={(skills) => handleInputChange('skills', skills)}
                    placeholder="Nhập kỹ năng và nhấn Enter (VD: JavaScript, React...)"
                  />
                </div>
              </>
            )}

            {currentTab === 'cv' && (
              <div className="space-y-4">
                <div className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${selectedFile ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-blue-400'
                  }`}>
                  <input
                    type="file"
                    id="cv-upload"
                    className="hidden"
                    accept=".pdf,.docx,.txt"
                    onChange={handleFileSelect}
                    disabled={isUploading}
                  />

                  {isUploading ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-center">
                        <div className="relative">
                          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
                          <FileText className="h-6 w-6 text-blue-600 absolute top-3 left-3" />
                        </div>
                      </div>
                      <div className="text-center space-y-2">
                        <p className="text-sm font-medium text-blue-700">
                          Đang phân tích CV...
                        </p>
                        <p className="text-xs text-gray-500">
                          AI đang trích xuất thông tin từ CV của bạn
                        </p>
                        <div className="flex items-center justify-center space-x-1">
                          <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                          <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                          <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                        </div>
                      </div>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-xs text-blue-700 text-center">
                          ⏱️ Quá trình này mất khoảng 10-30 giây
                        </p>
                      </div>
                    </div>
                  ) : selectedFile ? (
                    <div className="space-y-3">
                      <FileText className="h-12 w-12 mx-auto text-green-600" />
                      <div>
                        <p className="text-sm font-medium text-green-700">
                          ✓ {selectedFile.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {(selectedFile.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                      <div className="flex gap-2 justify-center">
                        <label htmlFor="cv-upload">
                          <Button variant="outline" size="sm" type="button" asChild>
                            <span>Chọn file khác</span>
                          </Button>
                        </label>
                        <Button
                          variant="outline"
                          size="sm"
                          type="button"
                          onClick={handleRemoveFile}
                          className="text-red-600 hover:text-red-700"
                        >
                          Xóa file
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <label htmlFor="cv-upload" className="cursor-pointer block">
                      <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                      <p className="text-sm text-gray-600 mb-2">
                        Kéo thả file CV vào đây hoặc click để chọn
                      </p>
                      <Button variant="outline" size="sm" type="button" asChild>
                        <span>Tải lên CV của bạn</span>
                      </Button>
                      <p className="text-xs text-gray-500 mt-2">
                        Hỗ trợ: PDF, DOCX, TXT (tối đa 5MB)
                      </p>
                    </label>
                  )}
                </div>

                {parsedData && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm font-medium text-blue-900 mb-2">
                      ✓ Đã phân tích CV thành công
                    </p>
                    <div className="text-xs text-blue-700 space-y-1">
                      {parsedData.email && <p>• Email: {parsedData.email}</p>}
                      {parsedData.phone && <p>• SĐT: {parsedData.phone}</p>}
                      {parsedData.university && <p>• Trường: {parsedData.university}</p>}
                      {parsedData.skills && parsedData.skills.length > 0 && (
                        <p>• Skills: {parsedData.skills.join(', ')}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {currentTab === 'requirements' && (
              <>
                {/* Hiển thị tất cả các job bắt buộc */}
                {jobs
                  .filter(job => formData.job_ids.includes(job.id) && job.mandatory_requirements)
                  .map(job => (
                    <div key={job.id} className="space-y-4">
                      <div className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-lg">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-6 h-6 text-amber-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <h4 className="font-semibold text-amber-900 mb-1">
                              Yêu cầu bắt buộc cho vị trí: {job.title}
                            </h4>
                            <div className="bg-white rounded-lg p-3 text-sm text-gray-700 whitespace-pre-wrap border border-amber-200">
                              {job.mandatory_requirements}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                <div className="p-4 bg-white border-2 border-gray-200 rounded-lg">
                  <div className="flex items-start gap-3 mb-4">
                    <Checkbox
                      id="requirements-met"
                      checked={mandatoryRequirementsMet}
                      onCheckedChange={(checked: boolean) => {
                        setMandatoryRequirementsMet(checked);
                        setShowRequirementsWarning(false);
                      }}
                      className="mt-1"
                    />
                    <label htmlFor="requirements-met" className="text-sm cursor-pointer flex-1">
                      <span className="font-medium text-gray-900">
                        Xác nhận ứng viên đáp ứng đầy đủ các yêu cầu bắt buộc trên
                      </span>
                      <p className="text-xs text-gray-500 mt-1">
                        Vui lòng đọc kỹ và xác nhận rằng ứng viên có đủ điều kiện theo yêu cầu bắt buộc
                      </p>
                    </label>
                  </div>

                  {showRequirementsWarning && !mandatoryRequirementsMet && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg mb-4">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-sm text-red-700">
                          <strong>Không thể thêm ứng viên!</strong> Vui lòng xác nhận rằng ứng viên đáp ứng đầy đủ các yêu cầu bắt buộc.
                        </p>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Ghi chú về yêu cầu bắt buộc (tùy chọn)
                    </label>
                    <Textarea
                      placeholder="VD: Ứng viên có bằng Cử nhân CNTT từ ĐH Bách Khoa, TOEIC 850 điểm, 3 năm kinh nghiệm React..."
                      className="min-h-[100px] resize-none"
                      value={mandatoryRequirementsNotes}
                      onChange={(e) => setMandatoryRequirementsNotes(e.target.value)}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      💡 Ghi chú chi tiết về cách ứng viên đáp ứng các yêu cầu bắt buộc
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer buttons */}
          <div className="flex gap-3 mt-6 pt-4 border-t">
            <Button variant="outline" className="px-6" onClick={resetForm}>
              <X className="w-4 h-4 mr-2" />
              Reset
            </Button>
            <Button
              variant="outline"
              className="px-6"
              onClick={() => {
                setIsDialogOpen(false);
                resetForm();
              }}
              disabled={isSaving}
            >
              Hủy
            </Button>
            <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleSubmit} disabled={isSaving}>
              {isSaving ? (
                <>Đang lưu...</>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Thêm ứng viên
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Chỉnh sửa ứng viên */}
      <Dialog open={!!editCandidate || isLoadingEdit} onOpenChange={() => { setEditCandidate(null); resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa thông tin cá nhân và CV của tôi</DialogTitle>
          </DialogHeader>
          {isLoadingEdit ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-500 mt-4">Đang tải thông tin...</p>
            </div>
          ) : (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Họ và tên *</label><Input value={formData.full_name} onChange={(e) => handleInputChange('full_name', e.target.value)} /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Email *</label><Input type="email" value={formData.email} onChange={(e) => handleInputChange('email', e.target.value)} /></div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Số điện thoại</label><Input value={formData.phone_number} onChange={(e) => handleInputChange('phone_number', e.target.value)} /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Địa chỉ</label><Input value={formData.address} onChange={(e) => handleInputChange('address', e.target.value)} /></div>
              </div>

              <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Trường học</label><Input value={formData.university} onChange={(e) => handleInputChange('university', e.target.value)} /></div>

              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Kinh nghiệm</label><Textarea className="min-h-[80px] resize-none" value={formData.experience} onChange={(e) => handleInputChange('experience', e.target.value)} /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Học vấn</label><Textarea className="min-h-[80px] resize-none" value={formData.education} onChange={(e) => handleInputChange('education', e.target.value)} /></div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5"> </label>
                  <Select
                    value={formData.source_id}
                    onValueChange={(value) => handleInputChange('source_id', value)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Chọn nguồn" />
                    </SelectTrigger>
                    <SelectContent className="bg-white z-50 shadow-lg border">
                      {sources.map(src => (
                        <SelectItem key={src.id} value={src.id}>
                          {src.channel}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Kỹ năng</label>
                <SkillsInput
                  value={formData.skills}
                  onChange={(skills) => handleInputChange('skills', skills)}
                  placeholder="Nhập kỹ năng và nhấn Enter"
                />
              </div>

              <div className="flex gap-3 mt-6 pt-4 border-t">
                <Button variant="outline" onClick={() => { setEditCandidate(null); resetForm(); }}>Hủy</Button>
                <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleUpdateCandidate} disabled={isSaving}>
                  {isSaving ? 'Đang lưu...' : 'Cập nhật'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Alert Dialog Xóa */}
      <AlertDialog open={!!deleteCandidate} onOpenChange={() => setDeleteCandidate(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa ứng viên</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn chắc chắn muốn xóa ứng viên "{deleteCandidate?.full_name}"? Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <JobDetailDialog
        job={selectedJob}
        open={jobDialogOpen}
        onClose={() => setJobDialogOpen(false)}
        onApply={(job) => {
          setJobDialogOpen(false);
          handleApplyNow(job);
        }}
      />
    </div>
  );
}

export default MyCVPage;