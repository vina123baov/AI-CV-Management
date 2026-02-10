"use client"
import { useState, useEffect, useMemo } from "react"
import { Search, Plus, Eye, Edit, Trash2, Users, UserCheck, TrendingUp, Filter, Download, FileText, Brain, X, AlertTriangle, CheckCircle2, Info, MoreHorizontal, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { saveCandidateSkills, getCandidateSkills, type Skill } from "@/utils/skillsHelper"
import { SkillsInput } from "@/components/ui/skills-input"
import { Input } from "@/components/ui/input"

// ✅ THÊM IMPORT MỚI - Activity Logger
import { ActivityLogger } from '@/lib/activityLogger';

// Checkbox component inline definition (nếu chưa có trong project)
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
import { Navigate, useSearchParams } from "react-router-dom"
import { useCandidates } from "@/hooks/useCandidates"
import Pagination from "@/components/ui/pagination"
import { formatDateTimeVN } from "@/utils/date"
import { getRoleInfo } from "@/utils/role"
import { deepSanitize } from "@/utils/deepSanitize"
import type { Job } from "@/types/job"

const getStatusBadge = (status: string) => {
  if (status === "new") return <Badge variant="outline" className="text-blue-600 border-blue-600 bg-blue-50">Mới</Badge>
  if (status === "screening") return <Badge variant="outline" className="text-yellow-600 border-yellow-600 bg-yellow-50">Sàng lọc</Badge>
  if (status === "interview") return <Badge variant="outline" className="text-purple-600 border-purple-600 bg-purple-50">Phỏng vấn</Badge>
  if (status === "accepted") return <Badge variant="outline" className="text-green-600 border-green-600 bg-green-50">Chấp nhận</Badge>
  if (status === "rejected") return <Badge variant="outline" className="text-red-600 border-red-600 bg-red-50">Từ chối</Badge>
  if (status === "approved") return <Badge variant="outline" className="text-teal-600 border-teal-600 bg-teal-50">Được duyệt</Badge>
  return <Badge variant="secondary">{status}</Badge>
}

interface Candidate {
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
  updated_by_profile?: {
    id: string;
    full_name: string;
    email: string;
    role: string;
  } | null;
  created_by_profile?: {
    id: string;
    full_name: string;
    email: string;
    role: string;
  } | null;
  updated_at?: string;
  cv_candidate_skills?: {
    cv_skills: {
      id: string;
      name: string;
      category?: string;
    }
  }[];
}

// interface Job {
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
// }

export function CandidatesPage() {
  const { candidates, setCandidates, loading, page, setPage, total, pageSize, fetchCandidates } = useCandidates(10);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState<'basic' | 'cv' | 'requirements'>('basic');
  const [isSaving, setIsSaving] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedCV | null>(null);

  const [viewCandidate, setViewCandidate] = useState<Candidate | null>(null);
  const [editCandidate, setEditCandidate] = useState<Candidate | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Candidate | null>(null);
  const [viewCVCandidate, setViewCVCandidate] = useState<Candidate | null>(null);
  const [analyzeCVCandidate, setAnalyzeCVCandidate] = useState<Candidate | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPosition, setFilterPosition] = useState<string>('all');
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<string>('all');

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [tempFilterStatus, setTempFilterStatus] = useState<string>('all');
  const [tempFilterPosition, setTempFilterPosition] = useState<string>('all');
  const [tempFilterLevel, setTempFilterLevel] = useState<string>('all');
  const [tempFilterSource, setTempFilterSource] = useState<string>('all');

  const [isLoadingView, setIsLoadingView] = useState(false);
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [isLoadingCV, setIsLoadingCV] = useState(false);
  const [isLoadingAnalyze, setIsLoadingAnalyze] = useState(false);

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [mandatoryRequirementsMet, setMandatoryRequirementsMet] = useState(false);
  const [mandatoryRequirementsNotes, setMandatoryRequirementsNotes] = useState('');
  const [showRequirementsWarning, setShowRequirementsWarning] = useState(false);

  const { user, profile, loading: authLoading } = useAuth()
  const [searchParams] = useSearchParams();
  const [sources, setSources] = useState<{ id: string; code: string; channel: string }[]>([]);

  const [appliedFilters, setAppliedFilters] = useState({
    status: 'all',
    position: 'all',
    level: 'all',
    source: 'all',
  });

  const [activeFilterCount, setActiveFilterCount] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);

  const [stats, setStats] = useState({
    total: 0,
    newCandidates: 0,
    qualified: 0,
  });

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    job_ids: [] as string[],
    address: '',
    experience: '',
    education: '',
    university: '',
    status: 'new',
    source: '',
    source_id: '',
    skills: [] as string[]
  });

  const fetchCandidateStats = async () => {
    const { data, error } = await supabase
      .from('cv_candidates')
      .select('id, status, mandatory_requirements_met');

    if (error) return;

    setStats({
      total: data.length,
      newCandidates: data.filter(c => c.status === 'new').length,
      qualified: data.filter(c => c.mandatory_requirements_met).length,
    });
  };

  useEffect(() => {
    fetchCandidateStats();
  }, []);

  useEffect(() => {
    let count = 0;

    if (tempFilterStatus !== 'all') count++;
    if (tempFilterPosition !== 'all') count++;
    if (tempFilterLevel !== 'all') count++;
    if (tempFilterSource !== 'all') count++;

    setActiveFilterCount(count);
  }, [
    tempFilterStatus,
    tempFilterPosition,
    tempFilterLevel,
    tempFilterSource,
  ]);

  useEffect(() => {
    fetchCandidates(page, searchQuery, {
      status: filterStatus,
      position: filterPosition,
      level: filterLevel,
      source: filterSource,
    });
  }, [page, searchQuery, filterStatus, filterPosition, filterLevel, filterSource]);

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
      sourceCode = localStorage.getItem("source") || null
    } else {
      localStorage.setItem("source", sourceCode)
      window.history.replaceState({}, "", window.location.pathname)
    }

    if (!sourceCode || sources.length === 0) return

    const found = sources.find(s => s.code === sourceCode)
    if (found) {
      handleInputChange("source", found.id)
    }
  }, [searchParams, sources])

  useEffect(() => {
    async function getJobs() {
      const { data, error } = await supabase
        .from('cv_jobs')
        // .select('id, title, level, department, description, requirements, benefits, mandatory_requirements, job_type, work_location, location')
        .select(`
          *,
          position:position_item_id (
            id,
            name
          ),
          department:department_item_id (
            id,
            name
          ),
          job_type:job_type_item_id (
            id,
            name
          ),
          level:level_item_id (
            id,
            name
          ),
          work_location:work_location_item_id (
            id,
            name
          )
        `)
        .order('title')
        .eq('status', 'published');

      if (data) {
        setJobs(data);
      }
      if (error) {
        console.error('Error fetching jobs:', error);
      }
    }
    getJobs();
  }, []);

  const jobTitles = useMemo(() => {
    return Array.from(
      new Set(jobs.map(j => j.position ? j.position.name : j.title))
    );
  }, [jobs]);

  const levelsByPosition = useMemo(() => {
    if (tempFilterPosition === 'all') return [];

    return Array.from(
      new Set(
        jobs
          .filter(j => j.position?.name === tempFilterPosition)
          .map(j => j.level?.name)
          .filter(Boolean)
      )
    );
  }, [jobs, tempFilterPosition]);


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
      status: 'new',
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
    setFormData({
      full_name: '',
      email: '',
      phone_number: '',
      job_ids: [],
      address: '',
      experience: '',
      education: '',
      university: '',
      status: 'new',
      source: '',
      source_id: '',
      skills: []
    });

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

      console.log('=== BẮT ĐẦU PARSE CV ===');
      const parsed = await parseCV(file);

      console.log('=== KẾT QUẢ PARSE ===', parsed);

      setParsedData(parsed);

      let filledCount = 0;
      const foundInfo = [];

      if (parsed.fullName) {
        console.log('✅ Điền Họ và tên:', parsed.fullName);
        handleInputChange('full_name', parsed.fullName);
        foundInfo.push(`👤 Họ tên: ${parsed.fullName}`);
        filledCount++;
      } else {
        console.log('❌ Không tìm thấy Họ và tên');
      }

      if (parsed.email) {
        console.log('✅ Điền Email:', parsed.email);
        handleInputChange('email', parsed.email);
        foundInfo.push(`📧 Email: ${parsed.email}`);
        filledCount++;
      } else {
        console.log(' Không tìm thấy Email');
      }

      if (parsed.phone) {
        console.log('✅ Điền SĐT:', parsed.phone);
        handleInputChange('phone_number', parsed.phone);
        foundInfo.push(`📱 SĐT: ${parsed.phone}`);
        filledCount++;
      } else {
        console.log('❌ Không tìm thấy SĐT');
      }

      if (parsed.address) {
        console.log('✅ Điền Địa chỉ:', parsed.address);
        handleInputChange('address', parsed.address);
        foundInfo.push(`📍 Địa chỉ: ${parsed.address}`);
        filledCount++;
      } else {
        console.log('❌ Không tìm thấy Địa chỉ');
      }

      if (parsed.university) {
        console.log('✅ Điền Trường học:', parsed.university);
        handleInputChange('university', parsed.university);
        foundInfo.push(`🎓 Trường: ${parsed.university}`);
        filledCount++;
      } else {
        console.log('❌ Không tìm thấy Trường học');
      }

      if (parsed.education) {
        console.log('✅ Điền Học vấn:', parsed.education);
        handleInputChange('education', parsed.education);
        foundInfo.push(`📚 Học vấn: ${parsed.education}`);
        filledCount++;
      } else {
        console.log('❌ Không tìm thấy Học vấn');
      }

      if (parsed.experience) {
        console.log('✅ Điền Kinh nghiệm:', parsed.experience.substring(0, 100));
        handleInputChange('experience', parsed.experience);
        const expPreview = parsed.experience.length > 50
          ? parsed.experience.substring(0, 50) + '...'
          : parsed.experience;
        foundInfo.push(`💼 Kinh nghiệm: ${expPreview}`);
        filledCount++;
      } else {
        console.log('❌ Không tìm thấy Kinh nghiệm');
      }

      if (parsed.skills && parsed.skills.length > 0) {
        console.log('✅ Điền Skills:', parsed.skills);
        handleInputChange('skills', parsed.skills);
        foundInfo.push(`🔧 Kỹ năng: ${parsed.skills.length} kỹ năng (${parsed.skills.slice(0, 5).join(', ')}${parsed.skills.length > 5 ? '...' : ''})`);
        filledCount++;
      } else {
        console.log('❌ Không tìm thấy Skills');
      }

      if (parsed.positions && parsed.positions.length > 0) {
        const matchedJobs = jobs.filter(job => {
          const titleMatch = parsed.positions && parsed.positions.some(pos =>
            job.title.toLowerCase().includes(pos.toLowerCase())
          );

          // 🔒 FIX LEVEL
          if (parsed.level) {
            const jobLevel = job?.level?.name.toLowerCase() || job?.position?.name.toLowerCase();

            return (
              titleMatch &&
              jobLevel?.includes(parsed.level.toLowerCase())
            );
          }

          return titleMatch;
        });

        if (matchedJobs.length > 0) {
          const jobIds = matchedJobs.map(j => j.id);
          handleInputChange('job_ids', jobIds);

          foundInfo.push(
            `📌 Vị trí: ${matchedJobs.map(j => j.title).join(', ')}`
          );
          filledCount++;
        }
      }

      console.log('=== TỔNG KẾT ===');
      console.log(`Đã điền: ${filledCount}/8 trường`);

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
      console.error('❌ Lỗi parse CV:', error);
      alert('⚠️ Không thể phân tích CV:\n' + (error.message || 'Lỗi không xác định'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setParsedData(null);
  };

  // const handleSubmit = async () => {
  //   if (!formData.full_name || !formData.email || formData.job_ids.length === 0) {
  //     alert('Vui lòng điền đầy đủ thông tin bắt buộc (Họ tên, Email, Vị trí ứng tuyển)');
  //     return;
  //   }

  //   if (selectedJob?.mandatory_requirements && !mandatoryRequirementsMet) {
  //     setShowRequirementsWarning(true);
  //     setCurrentTab('requirements');
  //     return;
  //   }

  //   setIsSaving(true);

  //   try {
  //     let cvUrl: string | null = null;
  //     let cvFileName: string | null = null;
  //     let parsedCV: any = null;

  //     if (selectedFile) {
  //       const fileName = `${Date.now()}_${selectedFile.name}`;

  //       const { error: uploadError } = await supabase.storage
  //         .from('cv-files')
  //         .upload(fileName, selectedFile);

  //       if (uploadError) throw uploadError;

  //       const { data: publicUrlData } = supabase
  //         .storage
  //         .from('cv-files')
  //         .getPublicUrl(fileName);

  //       cvUrl = publicUrlData.publicUrl;
  //       cvFileName = selectedFile.name;
  //       // parsedCV = parsedData;
  //       parsedCV = parsedData ? deepSanitize(parsedData) : null;
  //     }

  //     const { data: profile, error: profileError } = await supabase
  //       .from('cv_profiles')
  //       .select('id')
  //       .eq('auth_user_id', user?.id)
  //       .single();

  //     if (profileError || !profile) {
  //       throw new Error('Không tìm thấy hồ sơ người dùng');
  //     }

  //     const profileId = profile.id;

  //     const { data: candidate, error: candidateError } = await supabase
  //       .from('cv_candidates')
  //       .insert({
  //         full_name: formData.full_name,
  //         email: formData.email,
  //         phone_number: formData.phone_number || null,
  //         address: formData.address || null,
  //         experience: formData.experience || null,
  //         education: formData.education || null,
  //         university: formData.university || null,
  //         job_id: null,
  //         status: 'new',
  //         source_id: formData.source || null,
  //         cv_url: cvUrl,
  //         cv_file_name: cvFileName,
  //         cv_parsed_data: parsedCV,
  //         mandatory_requirements_met: mandatoryRequirementsMet,
  //         mandatory_requirements_notes: mandatoryRequirementsNotes || null,
  //         created_by: profileId
  //       })
  //       .select()
  //       .single();

  //     if (candidateError) throw candidateError;

  //     const candidateJobs = formData.job_ids.map(jobId => ({
  //       candidate_id: candidate.id,
  //       job_id: jobId,
  //     }));

  //     const { error: candidateJobError } = await supabase
  //       .from('cv_candidate_jobs')
  //       .insert(candidateJobs);

  //     if (candidateJobError) throw candidateJobError;

  //     await saveCandidateSkills(candidate.id, formData.skills);

  //     try {
  //       const jobTitles = jobs
  //         .filter(j => formData.job_ids.includes(j.id))
  //         .map(j => j.title)
  //         .join(', ');

  //       await ActivityLogger.logCVSubmitted(
  //         formData.full_name,
  //         candidate.id,
  //         jobTitles
  //       );
  //     } catch (logError) {
  //       console.error('Failed to log activity:', logError);
  //     }

  //     const { data: fullData } = await supabase
  //       .from('cv_candidates')
  //       .select(`
  //       *,
  //       cv_candidate_jobs (
  //         cv_jobs ( 
  //           id, 
  //           title, 
  //           position:position_item_id (
  //             id,
  //             name
  //           ),
  //           level:level_item_id (
  //             id,
  //             name
  //           )
  //         )
  //       ),
  //       cv_candidate_skills (
  //         cv_skills ( id, name, category )
  //       ),
  //       cv_sources ( id, code, channel ),
  //       created_by_profile:cv_profiles!cv_candidates_created_by_fkey (
  //         id,
  //         full_name,
  //         email,
  //         role
  //       ),
  //       updated_by_profile:cv_profiles!cv_candidates_updated_by_fkey (
  //         id,
  //         full_name,
  //         email,
  //         role
  //       )
  //     `)
  //       .eq('id', candidate.id)
  //       .single();

  //     if (fullData) {
  //       setCandidates(prev => [fullData as Candidate, ...prev]);
  //       setIsDialogOpen(false);
  //       resetForm();
  //       alert('✅ Thêm ứng viên thành công!');
  //     }

  //   } catch (err: any) {
  //     console.error('Error creating candidate:', err);
  //     alert('Lỗi: ' + (err.message || 'Không thể thêm ứng viên'));
  //   } finally {
  //     setIsSaving(false);
  //   }
  // };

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
      // =====================================================
      // 0. CHECK DUPLICATE CANDIDATE + DUPLICATE JOB
      // =====================================================
      const { data: existingCandidates, error: checkError } = await supabase
        .from('cv_candidates')
        .select(`
        id,
        cv_candidate_jobs (
          job_id,
          cv_jobs ( 
            id, 
            title, 
            position:position_item_id ( id, name ),
            level:level_item_id ( id, name )
          )
        )
      `)
        .or(
          `email.eq.${formData.email},and(full_name.eq.${formData.full_name},phone_number.eq.${formData.phone_number})`
        );

      if (checkError) throw checkError;

      if (existingCandidates && existingCandidates.length > 0) {
        const appliedJobs = existingCandidates.flatMap(
          c => c.cv_candidate_jobs || []
        );

        const duplicatedJobs = appliedJobs.filter(cj =>
          formData.job_ids.includes(cj.job_id)
        );

        if (duplicatedJobs.length > 0) {
          const duplicatedTitles = duplicatedJobs
            .map((j: any) => j.cv_jobs?.position?.name || 'N/A')
            .filter(Boolean)
            .join(', ');

          alert(`❌ Ứng viên này đã ứng tuyển vào vị trí: ${duplicatedTitles}`);
          return;
        }
      }

      let cvUrl: string | null = null;
      let cvFileName: string | null = null;
      let parsedCV: any = null;

      if (selectedFile) {
        const fileName = `${Date.now()}_${selectedFile.name}`;

        const { error: uploadError } = await supabase.storage
          .from('cv-files')
          .upload(fileName, selectedFile);

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('cv-files')
          .getPublicUrl(fileName);

        cvUrl = publicUrlData.publicUrl;
        cvFileName = selectedFile.name;
        parsedCV = parsedData ? deepSanitize(parsedData) : null;
      }

      const { data: profile, error: profileError } = await supabase
        .from('cv_profiles')
        .select('id')
        .eq('auth_user_id', user?.id)
        .single();

      if (profileError || !profile) {
        throw new Error('Không tìm thấy hồ sơ người dùng');
      }

      const profileId = profile.id;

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
          source_id: formData.source || null,
          cv_url: cvUrl,
          cv_file_name: cvFileName,
          cv_parsed_data: parsedCV,
          mandatory_requirements_met: mandatoryRequirementsMet,
          mandatory_requirements_notes: mandatoryRequirementsNotes || null,
          created_by: profileId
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
            position:position_item_id ( id, name ),
            level:level_item_id ( id, name )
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
      `)
        .eq('id', candidate.id)
        .single();

      if (fullData) {
        setCandidates(prev => [fullData as Candidate, ...prev]);
        setIsDialogOpen(false);
        resetForm();
        alert('✅ Thêm ứng viên thành công!');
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
      const { data: profile, error: profileError } = await supabase
        .from('cv_profiles')
        .select('id')
        .eq('auth_user_id', user?.id)
        .single();

      if (profileError || !profile) {
        throw new Error('Không tìm thấy hồ sơ người dùng');
      }

      const profileId = profile.id;

      console.log('Cập nhật ứng viên ID:', editCandidate.id);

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
          updated_by: profileId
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

  const handleViewCandidate = (candidate: Candidate) => {
    setViewCandidate(candidate);
  };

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
      status: candidate.status || 'new',
      source: candidate.source || '',
      source_id: candidate.source_id || '',
      skills,
    });

    setEditCandidate(candidate);
  };

  const handleViewCV = async (candidate: Candidate) => {
    setIsLoadingCV(true);
    try {
      const { data, error } = await supabase
        .from('cv_candidates')
        // .select('id, full_name, cv_url, cv_file_name, created_at')
        .select(`
          *,
          cv_candidate_jobs (
            job_id,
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
        `)
        .eq('id', candidate.id)
        .single();

      if (error) {
        console.error('Error fetching CV info:', error);
        alert('Không thể tải thông tin CV');
        return;
      }

      if (data) {
        if (!data.cv_url) {
          alert('Ứng viên chưa có CV');
          return;
        }
        setViewCVCandidate(data as Candidate);

        try {
          await ActivityLogger.logCVViewed(candidate.full_name, candidate.id);
        } catch (logError) {
          console.error('Failed to log activity:', logError);
        }
      }
    } catch (err) {
      console.error('Error:', err);
      alert('Có lỗi xảy ra');
    } finally {
      setIsLoadingCV(false);
    }
  };

  const handleAnalyzeCV = async (candidate: Candidate) => {
    setIsLoadingAnalyze(true);
    try {
      const { data, error } = await supabase
        .from('cv_candidates')
        .select('id, full_name, cv_url, cv_parsed_data, status, mandatory_requirements_met, mandatory_requirements_notes, cv_candidate_skills ( cv_skills ( id, name, category ) )')
        .eq('id', candidate.id)
        .single();

      if (error) {
        console.error('Error fetching CV analysis:', error);
        alert('Không thể tải dữ liệu phân tích CV');
        return;
      }

      if (data) {
        if (!data.cv_parsed_data && !data.cv_url) {
          alert('Ứng viên chưa có CV để phân tích');
          return;
        }
        setAnalyzeCVCandidate(data as unknown as Candidate);
      }
    } catch (err) {
      console.error('Error:', err);
      alert('Có lỗi xảy ra');
    } finally {
      setIsLoadingAnalyze(false);
    }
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

  const applyFilters = () => {
    setAppliedFilters({
      status: tempFilterStatus,
      position: tempFilterPosition,
      level: tempFilterLevel,
      source: tempFilterSource,
    });

    setIsFilterOpen(false);
  };

  const resetFilters = () => {
    setTempFilterStatus('all');
    setTempFilterPosition('all');
    setTempFilterLevel('all');
    setTempFilterSource('all');
  };

  const handleResetSearch = () => {
    setSearchInput('');
    setSearchQuery('');

    setTempFilterStatus('all');
    setTempFilterPosition('all');
    setTempFilterLevel('all');
    setTempFilterSource('all');

    setAppliedFilters({
      status: 'all',
      position: 'all',
      level: 'all',
      source: 'all',
    });

    setPage(1);
    setHasSearched(false);

    fetchCandidates(1);
  };


  const exportCSV = () => {
    const headers = ['ID', 'Full Name', 'Email', 'Phone', 'Status', 'Source', 'Position', 'Level', 'Requirements Met'];
    const csvContent = [
      headers.join(','),
      ...filteredCandidates.map(c => {
        return [
          c.id,
          `"${c.full_name.replace(/"/g, '""')}"`,
          c.email,
          c.phone_number || '',
          c.status,
          c.source,
          c.cv_jobs?.title || '',
          c.cv_jobs?.level || '',
          c.mandatory_requirements_met ? 'Yes' : 'No'
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'candidates.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const uniqueStatuses = ['new', 'screening', 'interview', 'accepted', 'rejected', 'approved'];
  const filteredCandidates = candidates;

  const handleRefresh = () => {
    setPage(1);
    fetchCandidates(1);
  };

  const canSearch = useMemo(() => {
    if (hasSearched) return true;

    const hasSearchText = searchInput.trim().length > 0;

    const hasFilter =
      appliedFilters.status !== 'all' ||
      appliedFilters.position !== 'all' ||
      appliedFilters.level !== 'all' ||
      appliedFilters.source !== 'all';

    return hasSearchText || hasFilter;
  }, [searchInput, appliedFilters, hasSearched]);

  console.log("searchQuery:", searchQuery);

  return (
    <div className="min-h-screen bg-gray-50/50 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Quản lý ứng viên</h1>
          <p className="text-sm text-muted-foreground">Quản lý và theo dõi tất cả ứng viên</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => handleRefresh()}>Làm mới</Button>
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
            onClick={() => setIsDialogOpen(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Thêm ứng viên
          </Button>
        </div>
      </div>

      {/* Dialog Thêm ứng viên */}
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
                                {job?.position?.name} - {job?.level?.name}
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
                        <span>Chọn file</span>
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
            <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleSubmit} disabled={isSaving || formData.job_ids.length === 0 || (jobs.some(job => formData.job_ids.includes(job.id) && job.mandatory_requirements) && !mandatoryRequirementsMet)}>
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

      {/* Dialog Xem thông tin ứng viên */}
      <Dialog open={!!viewCandidate || isLoadingView} onOpenChange={() => setViewCandidate(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Thông tin ứng viên</DialogTitle>
          </DialogHeader>
          {isLoadingView ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-500 mt-4">Đang tải thông tin...</p>
            </div>
          ) : viewCandidate ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4 pb-4 border-b">
                <Avatar className="h-16 w-16 border-2 border-blue-200">
                  <AvatarFallback className="text-2xl bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                    {viewCandidate.full_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h3 className="text-xl font-bold">{viewCandidate.full_name}</h3>
                  <p className="text-sm text-gray-500">{viewCandidate.cv_jobs?.title || 'N/A'}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {getStatusBadge(viewCandidate.status)}
                    {viewCandidate.mandatory_requirements_met && (
                      <Badge className="bg-green-100 text-green-700 border-green-300">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Đáp ứng yêu cầu
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm font-medium text-gray-500">Email</label><p className="text-gray-900">{viewCandidate.email}</p></div>
                <div><label className="text-sm font-medium text-gray-500">Số điện thoại</label><p className="text-gray-900">{viewCandidate.phone_number || 'N/A'}</p></div>
                <div><label className="text-sm font-medium text-gray-500">Địa chỉ</label><p className="text-gray-900">{viewCandidate.address || 'N/A'}</p></div>
                <div><label className="text-sm font-medium text-gray-500">Trường học</label><p className="text-gray-900">{viewCandidate.university || 'N/A'}</p></div>
                <div><label className="text-sm font-medium text-gray-500">Cấp độ</label><p className="text-gray-900">{viewCandidate.cv_jobs?.level || 'N/A'}</p></div>
                <div><label className="text-sm font-medium text-gray-500">Nguồn</label><p className="text-gray-900">{viewCandidate.cv_sources?.channel || 'N/A'}</p></div>
              </div>

              <div><label className="text-sm font-medium text-gray-500">Kinh nghiệm</label><p className="text-gray-900 mt-1">{viewCandidate.experience || 'Chưa có thông tin'}</p></div>
              <div><label className="text-sm font-medium text-gray-500">Học vấn</label><p className="text-gray-900 mt-1">{viewCandidate.education || 'Chưa có thông tin'}</p></div>

              {viewCandidate.mandatory_requirements_notes && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <label className="text-sm font-medium text-amber-900 block mb-1">
                    Ghi chú yêu cầu bắt buộc
                  </label>
                  <p className="text-sm text-amber-800">{viewCandidate.mandatory_requirements_notes}</p>
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-gray-500">Kỹ năng</label>
                <div className="mt-1">
                  {viewCandidate?.cv_candidate_skills && viewCandidate.cv_candidate_skills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {viewCandidate.cv_candidate_skills.map((item, idx) => (
                        <Badge key={idx} variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          {item.cv_skills.name}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-900">Chưa có thông tin</p>
                  )}
                </div>
              </div>

              <div><label className="text-sm font-medium text-gray-500">Ngày ứng tuyển</label><p className="text-gray-900">{new Date(viewCandidate.created_at).toLocaleDateString('vi-VN')}</p></div>

              <div className="space-y-2 border-t py-2">
                <div className="text-sm text-gray-600 flex items-center justify-between">
                  <div>
                    <span className="font-medium">Người thêm CV:</span>{" "}
                    {viewCandidate.created_by_profile
                      ? `${viewCandidate.created_by_profile.full_name} (${viewCandidate.created_by_profile.email})`
                      : "N/A"}
                    {" - "}
                    {formatDateTimeVN(viewCandidate.created_at)}
                  </div>
                  {viewCandidate.created_by_profile?.role && (
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${getRoleInfo(viewCandidate.created_by_profile.role).color}`}>
                      {getRoleInfo(viewCandidate.created_by_profile.role).name}
                    </span>
                  )}
                </div>

                <div className="text-sm text-gray-600 flex items-center justify-between">
                  <div>
                    <span className="font-medium">Người chỉnh sửa CV gần nhất:</span>{" "}
                    {viewCandidate.updated_by_profile
                      ? `${viewCandidate.updated_by_profile.full_name} (${viewCandidate.updated_by_profile.email})`
                      : "N/A"}
                    {" - "}
                    {viewCandidate.updated_at ? formatDateTimeVN(viewCandidate.updated_at) : "Chưa cập nhật"}
                  </div>
                  {viewCandidate.updated_by_profile?.role && (
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${getRoleInfo(viewCandidate.updated_by_profile.role).color}`}>
                      {getRoleInfo(viewCandidate.updated_by_profile.role).name}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Dialog Chỉnh sửa ứng viên */}
      <Dialog open={!!editCandidate || isLoadingEdit} onOpenChange={() => { setEditCandidate(null); resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa thông tin cá nhân và CV</DialogTitle>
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

      {/* Dialog Xem CV */}
      <Dialog
        open={!!viewCVCandidate || isLoadingCV}
        onOpenChange={() => setViewCVCandidate(null)}
      >
        <DialogContent
          className="
            max-w-[95vw]
            w-full
            h-[90vh]
            overflow-hidden
            p-0
          "
        >
          <div className="flex flex-col h-full">
            <DialogHeader className="px-6 py-4 border-b">
              <DialogTitle>
                CV - {viewCVCandidate?.full_name}
              </DialogTitle>
            </DialogHeader>

            {isLoadingCV ? (
              <div className="flex-1 flex flex-col items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
                <p className="text-gray-500 mt-4">Đang tải CV...</p>
              </div>
            ) : viewCVCandidate?.cv_url ? (
              <div className="flex-1 overflow-hidden flex flex-col gap-4 px-6 py-4">
                {/* Header file */}
                <div className="flex items-center justify-between bg-gray-50 p-4 rounded-lg">
                  <div>
                    <p className="font-medium">
                      {viewCVCandidate.cv_file_name}
                    </p>
                    <p className="text-sm text-gray-500">
                      Ngày upload:{' '}
                      {new Date(viewCVCandidate.created_at).toLocaleDateString('vi-VN')}
                    </p>
                  </div>

                  <a
                    href={viewCVCandidate.cv_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Download className="w-4 h-4" />
                    Tải xuống
                  </a>
                </div>

                {/* PDF viewer */}
                <div className="flex-1 overflow-hidden rounded-lg border">
                  <iframe
                    src={`${viewCVCandidate.cv_url}#toolbar=0&navpanes=0`}
                    className="w-full h-full"
                    title="CV Preview"
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center">
                <FileText className="w-16 h-16 text-gray-400 mb-4" />
                <p className="text-gray-500">
                  Ứng viên chưa upload CV
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Phân tích CV */}
      <Dialog open={!!analyzeCVCandidate || isLoadingAnalyze} onOpenChange={() => setAnalyzeCVCandidate(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Phân tích CV - {analyzeCVCandidate?.full_name}</DialogTitle>
          </DialogHeader>
          {isLoadingAnalyze ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-500 mt-4">Đang tải dữ liệu phân tích...</p>
            </div>
          ) : analyzeCVCandidate?.cv_parsed_data ? (
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-semibold text-blue-900 mb-2">Thông tin trích xuất từ CV</h4>
                <div className="space-y-2 text-sm">
                  {analyzeCVCandidate.cv_parsed_data.email && <div><span className="font-medium">Email:</span> {analyzeCVCandidate.cv_parsed_data.email}</div>}
                  {analyzeCVCandidate.cv_parsed_data.phone && <div><span className="font-medium">Số điện thoại:</span> {analyzeCVCandidate.cv_parsed_data.phone}</div>}
                  {analyzeCVCandidate.cv_parsed_data.university && <div><span className="font-medium">Trường học:</span> {analyzeCVCandidate.cv_parsed_data.university}</div>}

                  {analyzeCVCandidate.cv_parsed_data.skills && analyzeCVCandidate.cv_parsed_data.skills.length > 0 && (
                    <div>
                      <span className="font-medium">Kỹ năng phát hiện từ CV:</span>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {analyzeCVCandidate.cv_parsed_data.skills.map((skill: string, idx: number) => (
                          <Badge key={idx} variant="outline" className="bg-white">{skill}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {analyzeCVCandidate.mandatory_requirements_met !== undefined && (
                <div className={`p-4 border-2 rounded-lg ${analyzeCVCandidate.mandatory_requirements_met
                  ? 'bg-green-50 border-green-200'
                  : 'bg-amber-50 border-amber-200'
                  }`}>
                  <div className="flex items-start gap-2">
                    {analyzeCVCandidate.mandatory_requirements_met ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                    )}
                    <div>
                      <h4 className={`font-semibold mb-1 ${analyzeCVCandidate.mandatory_requirements_met
                        ? 'text-green-900'
                        : 'text-amber-900'
                        }`}>
                        {analyzeCVCandidate.mandatory_requirements_met
                          ? 'Ứng viên đáp ứng yêu cầu bắt buộc'
                          : 'Chưa xác nhận yêu cầu bắt buộc'}
                      </h4>
                      {analyzeCVCandidate.mandatory_requirements_notes && (
                        <p className="text-sm text-gray-700 mt-1">
                          {analyzeCVCandidate.mandatory_requirements_notes}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {analyzeCVCandidate.cv_candidate_skills && analyzeCVCandidate.cv_candidate_skills.length > 0 && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="font-semibold text-green-900 mb-2">Kỹ năng đã lưu trong hệ thống</h4>
                  <div className="flex flex-wrap gap-2">
                    {analyzeCVCandidate.cv_candidate_skills.map((item: any, idx: number) => (
                      <Badge key={idx} variant="outline" className="bg-white text-green-700 border-green-200">
                        {item.cv_skills.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-semibold mb-2">Đánh giá tổng quan</h4>
                <div className="space-y-2 text-sm text-gray-700">
                  <p>• Độ hoàn thiện thông tin: {analyzeCVCandidate.cv_parsed_data.email && analyzeCVCandidate.cv_parsed_data.phone ? 'Tốt' : 'Cần bổ sung'}</p>
                  <p>• Số kỹ năng phát hiện: {analyzeCVCandidate.cv_parsed_data.skills?.length || 0}</p>
                  <p>• Số kỹ năng đã lưu: {analyzeCVCandidate.cv_candidate_skills?.length || 0}</p>
                  <p>• Yêu cầu bắt buộc: {analyzeCVCandidate.mandatory_requirements_met ? '✓ Đã đáp ứng' : '⚠️ Chưa xác nhận'}</p>
                  <p>• Trạng thái hiện tại: {analyzeCVCandidate.status}</p>
                </div>
              </div>

              {analyzeCVCandidate.cv_parsed_data.fullText && (
                <div className="p-4 bg-gray-50 rounded-lg max-h-60 overflow-y-auto">
                  <h4 className="font-semibold mb-2">Nội dung CV (preview)</h4>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">{analyzeCVCandidate.cv_parsed_data.fullText.substring(0, 500)}...</p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <Brain className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">Chưa có dữ liệu phân tích CV</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Bộ lọc và nút chức năng */}
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <div className="flex flex-wrap gap-4 items-center flex-1">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              className="pl-9"
              placeholder="Tìm theo tên, email, vị trí..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button variant="outline" onClick={() => setIsFilterOpen(true)}>
            <Filter className="mr-2 h-4 w-4" />
            Bộ lọc nâng cao
            {activeFilterCount > 0 && (
              <span className="ml-2 rounded-full bg-blue-600 text-white text-xs px-2 py-0.5">
                {activeFilterCount}
              </span>
            )}
          </Button>
          <Button
            disabled={!canSearch}
            onClick={() => {
              setPage(1);
              setSearchQuery(searchInput);
              setHasSearched(true);
              fetchCandidates(1, searchInput, appliedFilters);
            }}
            className={!canSearch ? 'cursor-not-allowed opacity-60' : ''}
          >
            Tìm
          </Button>
          {hasSearched && (
            <Button
              onClick={handleResetSearch}
              className="!bg-red-600 !text-white !hover:bg-red-700 !active:bg-red-800 !border !border-red-600 !shadow-sm !transition-colors"
            >
              Reset
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCSV}>
            <Download className="mr-2 h-4 w-4" />
            Xuất CSV
          </Button>
        </div>
      </div>

      {/* Dialog Bộ lọc */}
      <Dialog open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Bộ lọc nâng cao</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Trạng thái</label>
              <Select value={tempFilterStatus} onValueChange={setTempFilterStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả trạng thái" />
                </SelectTrigger>
                <SelectContent className="z-[60] bg-white shadow-lg border border-gray-200">
                  <SelectItem value="all">Tất cả trạng thái</SelectItem>
                  {uniqueStatuses.map(status => (
                    <SelectItem key={status} value={status}>{status}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Vị trí</label>
              <Select value={tempFilterPosition} onValueChange={setTempFilterPosition}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả vị trí" />
                </SelectTrigger>
                <SelectContent className="z-60 bg-white shadow-lg border border-gray-200">
                  <SelectItem value="all">Tất cả vị trí</SelectItem>
                  {jobTitles.map(title => (
                    <SelectItem key={title} value={title}>
                      {title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Cấp độ</label>
              <Select
                value={tempFilterLevel}
                onValueChange={setTempFilterLevel}
                disabled={tempFilterPosition === 'all'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả cấp độ" />
                </SelectTrigger>
                <SelectContent className="z-60 bg-white shadow-lg border border-gray-200">
                  <SelectItem value="all">Tất cả cấp độ</SelectItem>
                  {levelsByPosition
                    .filter((level): level is string => typeof level === 'string' && level !== undefined)
                    .map(level => (
                      <SelectItem key={level} value={level}>
                        {level}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>

            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Nguồn</label>
              <Select value={tempFilterSource} onValueChange={setTempFilterSource}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả nguồn" />
                </SelectTrigger>
                <SelectContent className="z-60 bg-white shadow-lg border border-gray-200">
                  <SelectItem value="all">Tất cả nguồn</SelectItem>
                  {sources.map(src => (
                    <SelectItem key={src.id} value={src.id}>
                      {src.channel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetFilters}>Reset</Button>
            <Button onClick={applyFilters}>Áp dụng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cards thống kê */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="shadow-sm border-2 border-gray-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Tổng ứng viên</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline h-4 w-4 mr-1 text-green-500" />
              +20.1% so với tháng trước
            </p>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-2 border-gray-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Ứng viên mới</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.newCandidates}</div>
            <p className="text-xs text-muted-foreground">
              <Users className="inline h-4 w-4 mr-1 text-blue-500" />
              Trong tuần này
            </p>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-2 border-gray-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Đáp ứng yêu cầu</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.qualified}
            </div>
            <p className="text-xs text-muted-foreground">
              <UserCheck className="inline h-4 w-4 mr-1 text-green-500" />
              Ứng viên phù hợp
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bảng ứng viên */}
      {loading ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-500 mt-4">Đang tải dữ liệu ứng viên...</p>
        </div>
      ) : filteredCandidates.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm">
          <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Không tìm thấy ứng viên</h3>
          <p className="text-sm text-gray-500 mt-1">Thử thay đổi bộ lọc hoặc thêm ứng viên mới</p>
        </div>
      ) : (
        <Card className="shadow-sm border-2 border-gray-100 overflow-hidden px-3 py-1">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="w-[250px]">Ứng viên</TableHead>
                <TableHead>Vị trí</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Kỹ năng</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCandidates.map((candidate) => (
                <TableRow key={candidate.id} className="hover:bg-gray-50 transition-colors">
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 border-2 border-blue-200">
                        <AvatarFallback className="text-sm bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                          {candidate.full_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium text-gray-900 flex items-center gap-2">
                          {candidate.full_name}
                          {candidate.mandatory_requirements_met && (
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                          )}
                        </div>
                        <div className="text-sm text-gray-500">{candidate.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {candidate.cv_candidate_jobs?.length ? (
                      <div className="text-sm leading-relaxed whitespace-normal">
                        {candidate.cv_candidate_jobs.reduce(
                          (rows: any[], cj: any, index: number) => {
                            if (index % 2 === 0) rows.push([]);
                            rows[rows.length - 1].push(cj);
                            return rows;
                          },
                          []
                        ).map((row: any[], rowIndex: number) => (
                          <div key={rowIndex}>
                            {row.map((cj: any, i: number) => (
                              <span key={cj.id}>
                                <span className="font-medium">{cj.cv_jobs?.position?.name}</span>
                                {cj.cv_jobs?.level?.name && (
                                  <span className="text-gray-500">
                                    {" "}({cj.cv_jobs?.level?.name})
                                  </span>
                                )}
                                {i < row.length - 1 && ", "}
                              </span>
                            ))}
                            {rowIndex <
                              Math.ceil(candidate.cv_candidate_jobs.length / 2) - 1 && ","}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-gray-400">N/A</span>
                    )}
                  </TableCell>
                  <TableCell>{getStatusBadge(candidate.status)}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-[300px]">
                      {candidate.cv_candidate_skills?.slice(0, 4).map((item, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {item.cv_skills.name}
                        </Badge>
                      ))}
                      {candidate.cv_candidate_skills && candidate.cv_candidate_skills.length > 4 && (
                        <Badge variant="secondary" className="text-xs">+{candidate.cv_candidate_skills.length - 4}</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="z-[60] bg-white shadow-lg border border-gray-200">
                        <DropdownMenuItem onClick={() => handleViewCandidate(candidate)} className="flex items-center gap-2">
                          <Eye className="h-4 w-4 text-blue-600" />
                          <span>Xem thông tin</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEditCandidate(candidate)} className="flex items-center gap-2">
                          <Edit className="h-4 w-4 text-green-600" />
                          <span>Chỉnh sửa</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleViewCV(candidate)} className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-purple-600" />
                          <span>Xem CV</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAnalyzeCV(candidate)} className="flex items-center gap-2">
                          <Brain className="h-4 w-4 text-orange-600" />
                          <span>Phân tích CV</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDeleteCandidate(candidate)} className="flex items-center gap-2 text-red-600">
                          <Trash2 className="h-4 w-4" />
                          <span>Xóa ứng viên</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="pb-4">
            <Pagination
              totalItems={total}
              pageSize={pageSize}
              currentPage={page}
              onChange={setPage}
              item="ứng viên"
            />
          </div>
        </Card>
      )}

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
    </div>
  );
}

export default CandidatesPage;