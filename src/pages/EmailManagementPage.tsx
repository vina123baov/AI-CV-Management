// src/pages/EmailManagementPage.tsx
"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Mail, Send, TrendingUp, Clock, FileText, Eye, Filter, Sparkles, Users, CheckCircle, AlertCircle, RefreshCw, PenBoxIcon, Star, Copy } from 'lucide-react'
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
  SelectItem
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { supabase } from "@/lib/supabaseClient"
import { LockedTemplateEditor } from "@/components/email-manage/LockedTemplateEditor"

interface EmailCategory {
  id: string
  name: string
  description?: string
}

interface EmailTemplate {
  id: string
  name: string
  subject: string
  body: string
  category_id: string
  variables?: string[]
  is_default?: boolean
  usage_count?: number
  created_at?: string
  email_categories: EmailCategory | null
  action?: string
  is_active?: boolean
}

const getCategoryBadge = (category: string) => {
  const colors: Record<string, string> = {
    'Interview': 'bg-purple-50 text-purple-700 border-purple-200',
    'Offer': 'bg-orange-50 text-orange-700 border-orange-200',
    'Rejection': 'bg-red-50 text-red-700 border-red-200',
    'General': 'bg-blue-50 text-blue-700 border-blue-200',
    'Reminder': 'bg-yellow-50 text-yellow-700 border-yellow-200',
    'Follow-up': 'bg-green-50 text-green-700 border-green-200',
    'Other': 'bg-gray-50 text-gray-700 border-gray-200'
  }
  return (
    <Badge variant="outline" className={colors[category] || 'bg-gray-50 text-gray-700'}>
      {category}
    </Badge>
  )
}

const getActionBadge = (action: string) => {
  const colors: Record<string, string> = {
    'create': 'bg-purple-50 text-purple-700 border-purple-200',
    'edit': 'bg-orange-50 text-orange-700 border-orange-200',
    'cancel': 'bg-red-50 text-red-700 border-red-200',
    'confirm': 'bg-blue-50 text-blue-700 border-blue-200',
    'reminder': 'bg-yellow-50 text-yellow-700 border-yellow-200',
    'reschedule': 'bg-green-50 text-green-700 border-green-200',
    'complete': 'bg-blue-50 text-blue-700 border-blue-200',
    'other': 'bg-gray-50 text-gray-700 border-gray-200'
  }
  return (
    <Badge variant="outline" className={colors[action] || 'bg-gray-50 text-gray-700'}>
      {action}
    </Badge>
  )
}

export function EmailManagementPage() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [categories, setCategories] = useState<EmailCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [currentTab, setCurrentTab] = useState<'templates' | 'history' | 'statistical'>('templates')
  const [stats, setStats] = useState({
    totalSent: 0,
    openRate: '0.0',
    waitingToSend: 0,
    totalTemplates: 0
  })
  const [isApiKeyConfigured, setIsApiKeyConfigured] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [senderName, setSenderName] = useState('Recruit AI')
  const [isRefreshingApiKey, setIsRefreshingApiKey] = useState(false)
  const [defaultFrom, setDefaultFrom] = useState('onboarding@resend.dev')

  const [isComposeOpen, setIsComposeOpen] = useState(false)
  const [isTemplateOpen, setIsTemplateOpen] = useState(false)
  const [isTestEmailOpen, setIsTestEmailOpen] = useState(false)
  const [viewTemplate, setViewTemplate] = useState<EmailTemplate | null>(null)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [emailSendingStatus, setEmailSendingStatus] = useState<{ [key: string]: 'idle' | 'sending' | 'success' | 'error' }>({})

  const [isLoading, setIsLoading] = useState(false);

  const [composeForm, setComposeForm] = useState({
    candidate_id: '',
    template_id: '',
    subject: '',
    body: '',
    scheduled_at: '',
    cc: '',
    priority: 'normal'
  })

  const [templateForm, setTemplateForm] = useState({
    name: '',
    subject: '',
    body: '',
    category_id: '',
    is_default: false
  })

  const [testEmailForm, setTestEmailForm] = useState({
    test_email: '',
    template_id: ''
  })

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null)

  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [templateName, setTemplateName] = useState("")

  const [confirmDefault, setConfirmDefault] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);

  useEffect(() => {
    fetchData()
    checkApiKeyStatus()
  }, [])

  useEffect(() => {
    if (editingTemplate) {
      setTemplateName(editingTemplate.name)
      setSubject(editingTemplate.subject)
      setBody(editingTemplate.body)
    }
  }, [editingTemplate])

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'email_settings_updated') {
        checkApiKeyStatus()
      }
    }
    window.addEventListener('storage', handleStorageChange)
    const intervalId = setInterval(() => checkApiKeyStatus(), 30000)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      clearInterval(intervalId)
    }
  }, [])

  const checkApiKeyStatus = async () => {
    try {
      setIsRefreshingApiKey(true)
      // check localStorage first
      const localApiKey = localStorage.getItem('resend_api_key')
      if (localApiKey && localApiKey !== 'EMPTY') {
        setIsApiKeyConfigured(true)
        setApiKey(localApiKey)
        // also try to fetch from-email if saved
        const localFrom = localStorage.getItem('resend_from_email')
        if (localFrom) setDefaultFrom(localFrom)
        const localSenderName = localStorage.getItem('resend_sender_name')
        if (localSenderName) setSenderName(localSenderName)
        setIsRefreshingApiKey(false)
        return
      }

      // fetch settings from DB
      try {
        const { data, error } = await supabase
          .from('cv_email_settings')
          .select('resend_api_key, sending_email, sender_name')
          .order('updated_at', { ascending: false })
          .limit(1)
          .single()

        if (error) {
          console.error('Lỗi khi đọc email settings:', error)
        } else if (data) {
          if (data.resend_api_key && data.resend_api_key !== 'EMPTY') {
            setIsApiKeyConfigured(true)
            setApiKey(data.resend_api_key)
            localStorage.setItem('resend_api_key', data.resend_api_key)
          } else {
            setIsApiKeyConfigured(false)
          }
          if (data.sending_email) {
            setDefaultFrom(data.sending_email)
            localStorage.setItem('resend_from_email', data.sending_email)
          }
          if (data.sender_name) {
            setSenderName(data.sender_name)
            localStorage.setItem('resend_sender_name', data.sender_name)
          }
        } else {
          setIsApiKeyConfigured(false)
        }
      } catch (err) {
        console.error('Error reading settings table', err)
        setIsApiKeyConfigured(false)
      }
    } catch (err) {
      console.error(err)
      setIsApiKeyConfigured(false)
    } finally {
      setIsRefreshingApiKey(false)
    }
  }

  // function htmlToEditableText(html: string) {
  //   return html
  //     .replace(/<br\s*\/?>/gi, "\n")
  //     .replace(/<\/p>/gi, "\n\n")
  //     .replace(/<[^>]+>/g, "")
  //     .trim()
  // }

  const handleEditTemplate = (template: EmailTemplate) => {
    setEditingTemplate(template)
    setSubject(template.subject)
    setBody(template.body)
    // setBody(htmlToEditableText(template.body))
    setIsEditDialogOpen(true)
  }

  const extractVariablesFromBody = (content: string): string[] => {
    const regex = /{{\s*([\w]+)\s*}}/g
    const vars: string[] = []
    let match
    while ((match = regex.exec(content)) !== null) {
      vars.push(match[1])
    }
    return vars
  }

  const handleSaveTemplate = async () => {
    if (!editingTemplate) return

    const requiredVars = Object.keys(editingTemplate.variables || {})
    const usedVars = extractVariablesFromBody(body)

    const missingVars = requiredVars.filter(v => !usedVars.includes(v))

    if (missingVars.length > 0) {
      alert(`Thiếu biến bắt buộc: ${missingVars.map(v => `{{${v}}}`).join(", ")}`)
      return
    }

    if (!templateName.trim()) {
      alert("Tên template không được để trống")
      return
    }

    if (templateName.length > 255) {
      alert("Tên template chỉ 255 kí tự")
      return
    }

    if (!subject.trim()) {
      alert("Tiêu đề không được để trống")
      return
    }

    if (subject.length > 255) {
      alert("Tiêu đề chỉ 255 kí tự")
      return
    }

    const { error } = await supabase
      .from("cv_email_templates")
      .update({
        name: templateName,
        subject,
        body,
        updated_at: new Date().toISOString()
      })
      .eq("id", editingTemplate.id)

    if (error) {
      alert("Lỗi khi lưu template")
      return
    }

    setIsEditDialogOpen(false)
    setEditingTemplate(null)
    fetchTemplates()
  }

  const forceRefreshApiKey = async () => {
    localStorage.removeItem('resend_api_key')
    localStorage.removeItem('resend_from_email')
    localStorage.removeItem('resend_sender_name')
    await checkApiKeyStatus()
  }

  const fetchData = async () => {
    setLoading(true)
    await Promise.all([fetchTemplates(), fetchCategories(), fetchStats()])
    setLoading(false)
  }

  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from('cv_email_templates')
        .select(`
          *,
          cv_email_categories (
            id,
            name,
            description
          )
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (data) {
        const transformedData = data.map((item: any) => ({
          ...item,
          email_categories: item.cv_email_categories || null
        }))
        setTemplates(transformedData as EmailTemplate[])
      }
      if (error) console.error('Lỗi khi tải templates:', error)
    } catch (error) {
      console.error('Lỗi:', error)
    }
  }

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('cv_email_categories')
        .select('*')
        .order('name')

      if (data) setCategories(data as EmailCategory[])
      if (error) console.error('Lỗi khi tải categories:', error)
    } catch (error) {
      console.error('Lỗi:', error)
    }
  }

  const fetchStats = async () => {
    try {
      const { count: sentCount } = await supabase
        .from('cv_emails')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'sent')

      const { data: eventsData } = await supabase
        .from('cv_email_events')
        .select('event_type, email_id')

      const { count: queueCount } = await supabase
        .from('cv_email_queue')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending')

      const { count: templatesCount } = await supabase
        .from('cv_email_templates')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)

      const totalSent = sentCount || 0
      const uniqueOpens = new Set(eventsData?.filter((e: any) => e.event_type === 'opened').map((e: any) => e.email_id)).size
      const openRate = totalSent > 0 ? (uniqueOpens / totalSent) * 100 : 0

      setStats({
        totalSent,
        openRate: openRate.toFixed(1),
        waitingToSend: queueCount || 0,
        totalTemplates: templatesCount || 0
      })
    } catch (error) {
      console.error('Lỗi khi tải thống kê:', error)
    }
  }

  const formatEmailContent = (content: string, subject?: string) => {
    // Improved formatting for better readability: cleaner layout, better typography, responsive design
    const safeContent = content
      .replace(/\n/g, '<br/>')
      .replace(/\{\{([^}]+)\}\}/g, '<span style="color: #3b82f6; font-weight: 500;">{{$1}}</span>'); // Highlight variables for preview

    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${subject ?? 'Recruit AI'}</title>
  <style>
    body { margin: 0; padding: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f4f7fa; color: #1f2937; line-height: 1.6; font-size: 16px; }
    .wrap { width: 100%; max-width: 640px; margin: 40px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05); }
    .header { padding: 32px 40px; border-bottom: 1px solid #e5e7eb; display: flex; align-items: center; gap: 16px; background: #f9fafb; }
    .logo { width: 48px; height: 48px; border-radius: 10px; background: linear-gradient(135deg, #3b82f6, #2563eb); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 20px; font-weight: 700; }
    .title { font-size: 20px; font-weight: 600; color: #111827; }
    .subtitle { font-size: 13px; color: #6b7280; margin-top: 2px; }
    .content { padding: 40px; color: #374151; }
    .content p { margin: 0 0 16px; }
    .content strong { font-weight: 600; color: #1f2937; }
    .button { display: inline-block; margin: 24px 0; padding: 12px 24px; border-radius: 8px; background: linear-gradient(135deg, #3b82f6, #2563eb); color: #fff; text-decoration: none; font-weight: 500; font-size: 15px; box-shadow: 0 2px 8px rgba(59, 130, 246, 0.15); transition: transform 0.2s; }
    .button:hover { transform: translateY(-1px); }
    .footer { padding: 24px 40px; font-size: 13px; color: #6b7280; border-top: 1px solid #e5e7eb; text-align: center; background: #f9fafb; }
    .footer a { color: #3b82f6; text-decoration: none; }
    @media (max-width: 640px) {
      .wrap { margin: 20px 16px; border-radius: 8px; }
      .header { padding: 24px 32px; }
      .content { padding: 32px; font-size: 15px; }
      .footer { padding: 20px 32px; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <div class="logo">RA</div>
      <div>
        <div class="title">Recruit AI</div>
        <div class="subtitle">Hệ thống gửi email tuyển dụng chuyên nghiệp</div>
      </div>
    </div>
    <div class="content">
      ${safeContent}
    </div>
    <div class="footer">
      Đây là email tự động từ Recruit AI. Vui lòng không trả lời email này.<br/>
      <a href="https://recruit-ai.com">Truy cập trang web</a> | <a href="https://recruit-ai.com/unsubscribe">Hủy đăng ký</a>
    </div>
  </div>
</body>
</html>`
  }

  interface ResendEmailPayload {
    from: string;
    to: string[];
    subject: string;
    html: string;
    text?: string;
    cc?: string[];
  }

  // helper: resolve recipient(s) - input could be emails list or candidate id(s)
  const resolveRecipients = async (candidateField: string): Promise<string[] | null> => {
    if (!candidateField) return null
    const parts = candidateField.split(',').map(p => p.trim()).filter(Boolean)
    // if looks like email (contains @) treat as emails
    if (parts.every(p => p.includes('@'))) return parts
    // otherwise try to lookup by id(s) in cv_candidates table
    try {
      const { data, error } = await supabase
        .from('cv_candidates')
        .select('email')
        .in('id', parts)
      if (error) {
        console.warn('Không thể tìm candidate email:', error)
        return null
      }
      if (data && data.length > 0) {
        const emails = data.map((r: any) => r.email).filter(Boolean)
        return emails.length ? emails : null
      }
      return null
    } catch (e) {
      console.error(e)
      return null
    }
  }

  const sendEmail = async (toField: string, subject: string, body: string, cc?: string) => {
    // ensure API key
    if (!isApiKeyConfigured || !apiKey) {
      await forceRefreshApiKey()
      if (!isApiKeyConfigured || !apiKey) {
        alert('Vui lòng cấu hình Resend API key trước khi gửi email.')
        return { success: false, error: 'API key not configured' }
      }
    }

    setIsSaving(true)
    try {
      const recipients = await resolveRecipients(toField)
      if (!recipients || recipients.length === 0) {
        return { success: false, error: 'Không có email hợp lệ để gửi' }
      }

      const formattedHtml = formatEmailContent(body, subject)
      const textFallback = body.replace(/\{\{|\}\}/g, '') // simple plaintext fallback

      const payload: ResendEmailPayload = {
        from: `${senderName} <${defaultFrom}>`,
        to: recipients,
        subject,
        html: formattedHtml,
        text: textFallback
      }
      if (cc && cc.trim()) {
        const ccList = cc.split(',').map(s => s.trim()).filter(Boolean)
        if (ccList.length) payload.cc = ccList
      }

      const response = await fetch('/proxy/resend/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error((err as any).message || 'Failed to send')
      }
      const data = await response.json().catch(() => ({}))

      // record to DB
      await supabase.from('cv_emails').insert([{
        candidate_id: toField,
        template_id: composeForm.template_id || null,
        subject,
        body,
        composition_type: 'manual',
        status: 'sent',
        sent_at: new Date().toISOString(),
        external_id: (data as any).id || null
      }])

      return { success: true, data }
    } catch (error: any) {
      console.error('Lỗi khi gửi email:', error)
      return { success: false, error: error?.message || String(error) }
    } finally {
      setIsSaving(false)
    }
  }

  const handleComposeSubmit = async () => {
    if (!composeForm.candidate_id || !composeForm.subject || !composeForm.body) {
      alert('Vui lòng điền đầy đủ thông tin')
      return
    }
    setEmailSendingStatus({ ...emailSendingStatus, compose: 'sending' })
    try {
      const result = await sendEmail(composeForm.candidate_id, composeForm.subject, composeForm.body, composeForm.cc)
      if (result.success) {
        setEmailSendingStatus({ ...emailSendingStatus, compose: 'success' })
        alert('✓ Email đã được gửi thành công!')
        setIsComposeOpen(false)
        resetComposeForm()
        fetchStats()
      } else {
        setEmailSendingStatus({ ...emailSendingStatus, compose: 'error' })
        alert('Có lỗi khi gửi email: ' + result.error)
      }
    } catch (err: any) {
      setEmailSendingStatus({ ...emailSendingStatus, compose: 'error' })
      alert('Có lỗi khi gửi email: ' + err.message)
    } finally {
      setTimeout(() => setEmailSendingStatus(prev => ({ ...prev, compose: 'idle' })), 3000)
    }
  }

  const handleTestEmail = async () => {
    if (!testEmailForm.test_email) {
      alert('Vui lòng nhập email nhận thử nghiệm')
      return
    }
    const template = templates.find(t => t.id === testEmailForm.template_id)
    if (!template) {
      alert('Vui lòng chọn một template')
      return
    }
    setEmailSendingStatus({ ...emailSendingStatus, test: 'sending' })
    try {
      const result = await sendEmail(testEmailForm.test_email, `[TEST] ${template.subject}`, template.body)
      if (result.success) {
        setEmailSendingStatus({ ...emailSendingStatus, test: 'success' })
        alert('✓ Email thử nghiệm đã được gửi thành công!')
        setIsTestEmailOpen(false)
        resetTestEmailForm()
      } else {
        setEmailSendingStatus({ ...emailSendingStatus, test: 'error' })
        alert('Có lỗi khi gửi email thử nghiệm: ' + result.error)
      }
    } catch (err: any) {
      setEmailSendingStatus({ ...emailSendingStatus, test: 'error' })
      alert('Có lỗi khi gửi email thử nghiệm: ' + err.message)
    } finally {
      setTimeout(() => setEmailSendingStatus(prev => ({ ...prev, test: 'idle' })), 3000)
    }
  }

  const handleCreateTemplate = async () => {
    if (!templateForm.name || !templateForm.subject || !templateForm.body || !templateForm.category_id) {
      alert('Vui lòng điền đầy đủ thông tin template')
      return
    }
    setIsSaving(true)
    try {
      const variableMatches = templateForm.body.match(/\{\{(\w+)\}\}/g)
      const variables = variableMatches ? variableMatches.map(v => v.replace(/[{}]/g, '')) : []
      const { data, error } = await supabase
        .from('cv_email_templates')
        .insert([{
          name: templateForm.name,
          subject: templateForm.subject,
          body: templateForm.body,
          category_id: templateForm.category_id,
          variables,
          is_default: templateForm.is_default,
          is_active: true,
          usage_count: 0
        }])
        .select(`
          *,
          cv_email_categories (
            id,
            name
          )
        `)
      if (error) throw error
      if (data && data[0]) {
        const transformed = { ...data[0], email_categories: data[0].cv_email_categories || null }
        setTemplates(prev => [transformed as EmailTemplate, ...prev])
        alert('✓ Tạo template thành công!')
        setIsTemplateOpen(false)
        resetTemplateForm()
        fetchStats()
      }
    } catch (err: any) {
      alert('Có lỗi khi tạo template: ' + err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleUseTemplate = (template: EmailTemplate) => {
    setComposeForm(prev => ({
      ...prev,
      template_id: template.id,
      subject: template.subject,
      body: template.body
    }))
    setIsComposeOpen(true)
  }

  const resetComposeForm = () => {
    setComposeForm({
      candidate_id: '',
      template_id: '',
      subject: '',
      body: '',
      scheduled_at: '',
      cc: '',
      priority: 'normal'
    })
  }

  const resetTemplateForm = () => {
    setTemplateForm({
      name: '',
      subject: '',
      body: '',
      category_id: '',
      is_default: false
    })
  }

  const resetTestEmailForm = () => {
    setTestEmailForm({
      test_email: '',
      template_id: ''
    })
  }

  const filteredTemplates = templates.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === 'all' || t.category_id === selectedCategory
    return matchesSearch && matchesCategory
  })

  const getCategoryCounts = () => {
    const counts: Record<string, number> = {}
    categories.forEach(cat => {
      counts[cat.name] = templates.filter(t => t.category_id === cat.id).length
    })
    return counts
  }

  const handleSetDefault = (t: any) => {
    setSelectedTemplate(t);
    setConfirmDefault(true); // mở dialog confirm
  };

  const confirmSetDefault = async () => {
    if (!selectedTemplate) return;

    try {
      await supabase
        .from("cv_email_templates")
        .update({ is_default: false })
        .eq("category_id", selectedTemplate.category_id)
        .eq("action", selectedTemplate.action);

      await supabase
        .from("cv_email_templates")
        .update({ is_default: true })
        .eq("id", selectedTemplate.id);

      setTemplates((prev) =>
        prev.map((temp) => {
          if (
            temp.category_id === selectedTemplate.category_id &&
            temp.action === selectedTemplate.action
          ) {
            return {
              ...temp,
              is_default: temp.id === selectedTemplate.id,
            };
          }
          return temp;
        })
      );

      setConfirmDefault(false);
      setSelectedTemplate(null);
    } catch (error) {
      console.error("Lỗi khi đặt template mặc định:", error);
    }
  };

  const handleCopyTemplate = async (template: EmailTemplate) => {
    try {
      setIsLoading(true);

      const { data, error } = await supabase
        .from("cv_email_templates")
        .insert([
          {
            category_id: template.category_id,
            name: `(Copy) ${template.name}`,
            subject: template.subject,
            body: template.body,
            variables: template.variables,
            is_default: false,
            is_active: template.is_active,
            usage_count: 0,
            action: template.action,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      setTemplates((prev) => [...prev, data]);
      fetchTemplates();

    } catch (err) {
      console.error("Lỗi khi nhân bản template:", err);
    } finally {
      setIsLoading(false);
    }
  };

  {
    isLoading && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
        <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  const categoryCounts = getCategoryCounts()

  return (
    <div className="min-h-screen bg-gray-50/50 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 p-3 rounded-lg">
            <Mail className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Quản lý Email</h1>
            <p className="text-sm text-muted-foreground">
              Quản lý {stats.totalTemplates} mẫu email chuyên nghiệp trong {categories.length} danh mục
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setIsTestEmailOpen(true)}>
            <Sparkles className="mr-2 h-4 w-4" />
            Test Email
          </Button>
          <Button variant="outline" onClick={() => setIsTemplateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Tạo Template
          </Button>
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
            onClick={() => setIsComposeOpen(true)}
          >
            <Send className="mr-2 h-4 w-4" />
            Soạn Email
          </Button>
        </div>
      </div>

      {/* Success / Warning Message */}
      {isApiKeyConfigured ? (
        <div className="bg-green-50 border-green-200 border rounded-lg p-4 flex items-start gap-3">
          <div className="text-green-600 mt-0.5">✓</div>
          <div className="flex-1">
            <p className="text-sm text-gray-700">
              Đã tải thành công {stats.totalTemplates} mẫu email chuyên nghiệp với {categories.length} danh mục:
              {Object.entries(categoryCounts).map(([name, count], idx) => (
                <span key={name}> {name} ({count}){idx < Object.keys(categoryCounts).length - 1 ? ',' : '.'}</span>
              ))}
            </p>
            <p className="text-sm text-green-600 mt-1">
              <strong>API key đã được cấu hình.</strong> Bạn có thể gửi email ngay bây giờ.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-orange-50 border-orange-200 border rounded-lg p-4 flex items-start gap-3">
          <div className="text-orange-600 mt-0.5">!</div>
          <div className="flex-1 flex items-center justify-between">
            <p className="text-sm text-orange-600 mt-1">
              <strong>Lưu ý:</strong> Để gửi email thực, vui lòng cấu hình Resend API key trong Cài đặt và kiểm tra cấu hình email.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={forceRefreshApiKey}
              disabled={isRefreshingApiKey}
              className="ml-4"
            >
              {isRefreshingApiKey ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                  Đang kiểm tra...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Kiểm tra lại
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Email đã gửi</p>
                <div className="text-3xl font-bold">{stats.totalSent}</div>
              </div>
              <div className="bg-blue-600 p-3 rounded-xl">
                <Send className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Tỷ lệ mở email</p>
                <div className="text-3xl font-bold">{stats.openRate} %</div>
              </div>
              <div className="bg-green-600 p-3 rounded-xl">
                <Mail className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Đang chờ gửi</p>
                <div className="text-3xl font-bold">{stats.waitingToSend}</div>
              </div>
              <div className="bg-orange-600 p-3 rounded-xl">
                <Clock className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Mẫu Email</p>
                <div className="text-3xl font-bold">{stats.totalTemplates}</div>
              </div>
              <div className="bg-purple-600 p-3 rounded-xl">
                <FileText className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b">
        <button
          className={`pb-3 px-1 text-sm font-medium transition-colors relative ${currentTab === 'templates'
            ? 'text-blue-600'
            : 'text-gray-600 hover:text-gray-900'
            }`}
          onClick={() => setCurrentTab('templates')}
        >
          Templates ( {filteredTemplates.length} )
          {currentTab === 'templates' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
          )}
        </button>
        <button
          className={`pb-3 px-1 text-sm font-medium transition-colors relative ${currentTab === 'history'
            ? 'text-blue-600'
            : 'text-gray-600 hover:text-gray-900'
            }`}
          onClick={() => setCurrentTab('history')}
        >
          History
          {currentTab === 'history' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
          )}
        </button>
        <button
          className={`pb-3 px-1 text-sm font-medium transition-colors relative ${currentTab === 'statistical'
            ? 'text-blue-600'
            : 'text-gray-600 hover:text-gray-900'
            }`}
          onClick={() => setCurrentTab('statistical')}
        >
          Statistical
          {currentTab === 'statistical' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
          )}
        </button>
      </div>

      {/* Templates Section */}
      {currentTab === 'templates' && (
        <div className="space-y-6">
          {/* Search and Filter */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Email Templates</h3>
            <div className="flex items-center gap-3">
              <div className="relative w-80">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Tìm kiếm templates..."
                  className="pl-10 bg-gray-100 border-0"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button variant="ghost" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[180px] bg-white">
                  <SelectValue placeholder="Tất cả danh mục" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="all">Tất cả danh mục</SelectItem>
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Templates Grid */}
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-500 mt-4">Đang tải dữ liệu...</p>
            </div>
          ) : filteredTemplates.length === 0 ? (
            <Card>
              <CardContent className="pt-12 pb-12 text-center">
                <FileText className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                <p className="font-medium">Không tìm thấy template</p>
                <p className="text-sm text-muted-foreground mb-4">Tạo template đầu tiên của bạn!</p>
                <Button onClick={() => setIsTemplateOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Tạo Template
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map((template) => (
                <Card
                  key={template.id}
                  className="group relative rounded-2xl border bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
                >
                  <CardContent className="p-5 flex flex-col h-full">
                    <div className="flex items-center justify-between mb-4 min-h-[48px]">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 truncate min-w-0">
                          <h4
                            className="font-semibold text-base text-gray-900 truncate min-w-0"
                            title={template.name}
                          >
                            {template.name}
                          </h4>

                          {template.is_default && (
                            <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded-full bg-yellow-50 px-2 py-0.5 text-xs font-medium text-yellow-700 border border-yellow-200">
                              ⭐ Mặc định
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 mt-1">
                          {getCategoryBadge(template.email_categories?.name || "General")}
                          {getActionBadge(template?.action || "other")}
                        </div>
                      </div>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-100"
                        onClick={() => setViewTemplate(template)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>

                    <p className="text-sm text-gray-600 mb-4 line-clamp-2 min-h-[3rem]">
                      {template.subject}
                    </p>

                    <div className="flex items-center justify-between text-xs text-gray-500 mb-5 min-h-[20px]">
                      <span className="flex items-center gap-1">
                        🧩 {Object.keys(template.variables || {}).length} biến
                      </span>
                      <span className="flex items-center gap-1">
                        📤 {template.usage_count || 0} lần sử dụng
                      </span>
                    </div>

                    <div className="flex flex-col gap-2 mt-auto w-full">
                      <div className="flex gap-3 w-full">
                        <Button
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                          onClick={() => handleUseTemplate(template)}
                        >
                          <Send className="mr-2 h-4 w-4" />
                          Sử dụng
                        </Button>

                        <Button
                          variant="outline"
                          className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                          onClick={() => handleEditTemplate(template)}
                        >
                          <PenBoxIcon className="mr-2 h-4 w-4" />
                          Chỉnh sửa
                        </Button>
                      </div>

                      <div className="flex gap-3 w-full">
                        {!template.is_default && (
                          <Button
                            variant="outline"
                            className="flex-1 !border-yellow-400 !text-yellow-700 hover:!bg-yellow-50"
                            onClick={() => handleSetDefault(template)}
                          >
                            <Star className="mr-2 h-4 w-4" />
                            Đặt mặc định
                          </Button>
                        )}

                        <Button
                          variant="outline"
                          className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                          onClick={() => handleCopyTemplate(template)}
                          disabled={isLoading}
                        >
                          <Copy className="mr-2 h-4 w-4" />
                          Nhân bản
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {currentTab === 'history' && (
        <div className="text-center py-12">
          <p className="text-gray-500">Lịch sử Email - Đang phát triển</p>
        </div>
      )}

      {currentTab === 'statistical' && (
        <div className="text-center py-12">
          <p className="text-gray-500">Thống kê - Đang phát triển</p>
        </div>
      )}

      {confirmDefault && (
        <Dialog open={confirmDefault} onOpenChange={setConfirmDefault}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Xác nhận đặt mặc định</DialogTitle>
            </DialogHeader>
            <p className="mt-2 text-sm text-gray-600">
              Bạn có chắc muốn đặt template này làm mặc định cho cùng category & action? Template mặc định cũ sẽ bị bỏ mặc định.
            </p>
            <DialogFooter className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmDefault(false)}>
                Hủy
              </Button>
              <Button className="!bg-yellow-600 hover:!bg-yellow-700 !text-white" onClick={confirmSetDefault}>
                Xác nhận
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Compose Email Dialog */}
      <Dialog open={isComposeOpen} onOpenChange={(open) => { if (!open) setIsComposeOpen(false); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-blue-600" />
              <DialogTitle className="text-xl">Soạn Email</DialogTitle>
            </div>
            <p className="text-sm text-gray-500 mt-2">
              Soạn và gửi email tuyển dụng với template hoặc nội dung tự tạo.
            </p>
          </DialogHeader>

          <div className="space-y-6 mt-6">
            {/* Basic info */}
            <div>
              <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                <Users className="h-4 w-4" />
                Thông tin cơ bản
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Người nhận *</label>
                  <Input
                    placeholder="email1@example.com, email2@example.com  OR candidateId1,candidateId2"
                    className="bg-gray-50"
                    value={composeForm.candidate_id}
                    onChange={(e) => setComposeForm(prev => ({ ...prev, candidate_id: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Tiêu đề *</label>
                  <Input
                    placeholder="Tiêu đề email"
                    className="bg-gray-50"
                    value={composeForm.subject}
                    onChange={(e) => setComposeForm(prev => ({ ...prev, subject: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-sm font-medium mb-2">CC (Tùy chọn)</label>
                  <Input
                    placeholder="cc1@example.com, cc2@example.com"
                    className="bg-gray-50"
                    value={composeForm.cc}
                    onChange={(e) => setComposeForm(prev => ({ ...prev, cc: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Độ ưu tiên</label>
                  <Select value={composeForm.priority} onValueChange={(val) => setComposeForm(prev => ({ ...prev, priority: val }))}>
                    <SelectTrigger className="bg-gray-50">
                      <SelectValue placeholder="Bình thường" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="high">Cao</SelectItem>
                      <SelectItem value="normal">Bình thường</SelectItem>
                      <SelectItem value="low">Thấp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Choose Template */}
            <div className="border-t pt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-600" />
                  Chọn Template (Tùy chọn)
                </h3>
                <Button variant="outline" size="sm" onClick={() => setIsTemplateOpen(true)}>
                  Tự tạo
                </Button>
              </div>

              {composeForm.template_id ? (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-blue-900">Template đã chọn</p>
                      <p className="text-sm text-blue-700 mt-1">{templates.find(t => t.id === composeForm.template_id)?.name}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setComposeForm(prev => ({ ...prev, template_id: '', subject: '', body: '' }))}>
                      Xóa
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex gap-2 mb-3">
                    <Input
                      placeholder="Tìm template..."
                      className="flex-1 bg-gray-50"
                    />
                    <Select defaultValue="all">
                      <SelectTrigger className="w-48 bg-gray-50">
                        <SelectValue placeholder="Tất cả danh mục" />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="all">Tất cả danh mục</SelectItem>
                        {categories.map(cat => (
                          <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto">
                    {templates.slice(0, 4).map((template) => (
                      <button
                        key={template.id}
                        onClick={() => handleUseTemplate(template)}
                        className="text-left border rounded-lg p-3 hover:border-blue-500 hover:bg-blue-50 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-medium text-sm">{template.name}</h4>
                          {template.is_default && <span className="text-yellow-500">⭐</span>}
                        </div>
                        {getCategoryBadge(template.email_categories?.name || 'General')}
                        <p className="text-xs text-gray-600 mt-2 line-clamp-2">{template.subject}</p>
                        <p className="text-xs text-gray-500 mt-2">Sử dụng: {template.usage_count || 0} lần</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Body */}
            <div className="border-t pt-6">
              <label className="block text-sm font-medium mb-2">Nội dung email</label>
              <Textarea
                placeholder="Nội dung email sẽ được điền tự động từ template..."
                className="min-h-[200px] bg-gray-50"
                value={composeForm.body}
                onChange={(e) => setComposeForm(prev => ({ ...prev, body: e.target.value }))}
              />
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Users className="h-4 w-4" />
                <span>{composeForm.candidate_id ? composeForm.candidate_id.split(',').length : 0} người nhận</span>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => { setIsComposeOpen(false); resetComposeForm(); }} disabled={isSaving}>
                  Hủy
                </Button>
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={handleComposeSubmit}
                  disabled={isSaving || emailSendingStatus.compose === 'sending'}
                >
                  {emailSendingStatus.compose === 'sending' ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Đang gửi...
                    </>
                  ) : emailSendingStatus.compose === 'success' ? (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Đã gửi
                    </>
                  ) : emailSendingStatus.compose === 'error' ? (
                    <>
                      <AlertCircle className="mr-2 h-4 w-4" />
                      Gửi thất bại
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Gửi Email
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Template Dialog */}
      <Dialog open={isTemplateOpen} onOpenChange={(open) => { if (!open) setIsTemplateOpen(false); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl">Tạo Email Template mới</DialogTitle>
            <p className="text-sm text-gray-500 mt-2">
              Tạo template email tùy chỉnh cho quy trình tuyển dụng
            </p>
          </DialogHeader>

          <div className="space-y-5 mt-6">
            <div>
              <label className="block text-sm font-semibold mb-2">Tên template</label>
              <Input
                placeholder="VD: Mời phỏng vấn vòng 3"
                className="bg-gray-50"
                value={templateForm.name}
                onChange={(e) => setTemplateForm(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Danh mục</label>
              <Select value={templateForm.category_id} onValueChange={(val) => setTemplateForm(prev => ({ ...prev, category_id: val }))}>
                <SelectTrigger className="bg-gray-50">
                  <SelectValue placeholder="🎉 Khác" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name === 'Interview' && '🎤 '}
                      {cat.name === 'Offer' && '🎉 '}
                      {cat.name === 'Rejection' && '❌ '}
                      {cat.name === 'Other' && '📋 '}
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Tiêu đề email</label>
              <Input
                placeholder="VD: [{{companyName}}] Mời phỏng vấn - {{position}}"
                className="bg-gray-50"
                value={templateForm.subject}
                onChange={(e) => setTemplateForm(prev => ({ ...prev, subject: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Nội dung email</label>
              <Textarea
                placeholder="Nhập nội dung email... Sử dụng {{variableName}} để tạo biến động"
                className="min-h-[250px] bg-gray-50 font-mono text-sm"
                value={templateForm.body}
                onChange={(e) => setTemplateForm(prev => ({ ...prev, body: e.target.value }))}
              />
              <p className="text-xs text-gray-500 mt-2">
                Sử dụng dấu ngoặc nhọn đôi để tạo biến: {`{{candidateName}}, {{position}}`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_default"
                checked={templateForm.is_default}
                onChange={(e) => setTemplateForm(prev => ({ ...prev, is_default: e.target.checked }))}
                className="rounded w-4 h-4"
              />
              <label htmlFor="is_default" className="text-sm">Đặt làm template mặc định</label>
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => { setIsTemplateOpen(false); resetTemplateForm(); }} disabled={isSaving}>
                Hủy
              </Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleCreateTemplate} disabled={isSaving}>
                <Plus className="mr-2 h-4 w-4" />
                {isSaving ? 'Đang tạo...' : 'Tạo Template'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Template Dialog */}
      <Dialog open={!!viewTemplate} onOpenChange={(open) => { if (!open) setViewTemplate(null); }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewTemplate?.name}</DialogTitle>
          </DialogHeader>
          {viewTemplate && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {getCategoryBadge(viewTemplate.email_categories?.name || 'General')}
                {viewTemplate.is_default && (
                  <Badge variant="outline" className="bg-yellow-50 text-yellow-700">Mặc định</Badge>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Tiêu đề</label>
                <p className="text-gray-900 mt-1">{viewTemplate.subject}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Nội dung</label>
                <div
                  className="mt-3 p-6 bg-white border rounded-xl shadow-sm text-sm"
                  dangerouslySetInnerHTML={{ __html: viewTemplate.body }}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Biến sử dụng</label>

                <div className="flex flex-wrap gap-2 mt-2">
                  {viewTemplate.variables &&
                    Object.keys(viewTemplate.variables).length > 0 ? (
                    Object.keys(viewTemplate.variables).map((v) => (
                      <Badge
                        key={v}
                        variant="outline"
                        className="font-mono"
                      >
                        {`{{${v}}}`}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">Không có biến</p>
                  )}
                </div>
              </div>


              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <label className="text-sm font-medium text-gray-500">Số lần sử dụng</label>
                  <p className="text-2xl font-bold">{viewTemplate.usage_count || 0}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Ngày tạo</label>
                  <p className="text-sm">{viewTemplate.created_at ? new Date(viewTemplate.created_at).toLocaleDateString('vi-VN') : ''}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Test Email Dialog */}
      <Dialog open={isTestEmailOpen} onOpenChange={(open) => { if (!open) setIsTestEmailOpen(false); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Kiểm tra cấu hình Email</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Email nhận thử nghiệm *</label>
              <Input
                type="email"
                placeholder="your-email@example.com"
                value={testEmailForm.test_email}
                onChange={(e) => setTestEmailForm(prev => ({ ...prev, test_email: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Chọn Template</label>
              <Select value={testEmailForm.template_id} onValueChange={(val) => setTestEmailForm(prev => ({ ...prev, template_id: val }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn một template" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {templates.map(template => (
                    <SelectItem key={template.id} value={template.id}>{template.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-xs text-yellow-800">
                Email thử nghiệm sẽ được gửi với dữ liệu mẫu từ template đã chọn.
              </p>
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => setIsTestEmailOpen(false)}>
                Hủy
              </Button>
              <Button
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                onClick={handleTestEmail}
                disabled={isSaving || emailSendingStatus.test === 'sending'}
              >
                {emailSendingStatus.test === 'sending' ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Đang gửi...
                  </>
                ) : emailSendingStatus.test === 'success' ? (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Đã gửi
                  </>
                ) : emailSendingStatus.test === 'error' ? (
                  <>
                    <AlertCircle className="mr-2 h-4 w-4" />
                    Gửi thất bại
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Gửi Email Thử
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Template Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>✏️ Chỉnh sửa Email Template</DialogTitle>
          </DialogHeader>

          {editingTemplate && (
            <div className="space-y-4">

              <div>
                <label className="text-sm font-medium">Tên template</label>
                <Input
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="Nhập tên template"
                />
              </div>

              <div>
                <label className="text-sm font-medium">Tiêu đề email</label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Nhập tiêu đề email"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">
                  Biến sử dụng trong template (không thể chỉnh sửa)
                </label>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(editingTemplate.variables || {}).map((key) => (
                    <span
                      key={key}
                      className="px-2 py-1 text-xs rounded bg-gray-100 border text-gray-700"
                    >
                      {'{{' + key + '}}'}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Nội dung email</label>

                <LockedTemplateEditor
                  value={body}
                  onChange={setBody}
                />

                <p className="text-xs text-gray-500 mt-2">
                  ⚠️ Không xóa hoặc đổi tên các biến <code>{'{{'}<span>variable</span>{'}}'}</code>
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSaveTemplate}>
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default EmailManagementPage