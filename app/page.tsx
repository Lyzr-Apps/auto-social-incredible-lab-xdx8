'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  HiOutlineHome,
  HiOutlinePencilSquare,
  HiOutlineCalendarDays,
  HiOutlineChartBar,
  HiOutlineDocumentText,
  HiOutlineBars3,
  HiOutlineXMark,
  HiOutlineClock,
  HiOutlineArrowTrendingUp,
  HiOutlineSparkles,
  HiOutlineArrowDownTray,
  HiOutlineEye,
  HiOutlinePlusCircle,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineFunnel,
  HiOutlineLightBulb,
  HiOutlineCheckCircle,
  HiOutlineExclamationTriangle,
  HiOutlineRocketLaunch,
  HiOutlineSignal
} from 'react-icons/hi2'
import { FaInstagram, FaTiktok } from 'react-icons/fa'
import { BiLoaderAlt } from 'react-icons/bi'
import { FiSend, FiActivity, FiTrendingUp, FiUsers, FiTarget } from 'react-icons/fi'

// ─── Agent IDs ───
const CONTENT_AGENT_ID = '6997aac88e218610bb1f139e'
const ENGAGEMENT_AGENT_ID = '6997aac9849501fb4267fa4b'
const REPORT_AGENT_ID = '6997aac9c00585daae144d05'

// ─── TypeScript Interfaces ───
interface InstagramPost {
  caption: string
  hashtags: string[]
  visual_suggestion: string
  best_posting_time: string
  content_type: string
}

interface TikTokPost {
  caption: string
  hook: string
  hashtags: string[]
  video_concept: string
  best_posting_time: string
  content_type: string
}

interface GeneralRecommendations {
  content_themes: string[]
  posting_frequency: string
  audience_notes: string
}

interface ContentDraftResponse {
  instagram_posts: InstagramPost[]
  tiktok_posts: TikTokPost[]
  general_recommendations: GeneralRecommendations
}

interface PlatformTimes {
  best_days: string[]
  best_times: string[]
  reasoning: string
}

interface PlatformMetrics {
  impressions: string
  engagement_rate: string
  follower_growth: string
}

interface EngagementResponse {
  trend_analysis: {
    summary: string
    key_trends: string[]
    engagement_insights: string
  }
  optimal_posting_times: {
    instagram: PlatformTimes
    tiktok: PlatformTimes
  }
  benchmarks: {
    industry_avg_engagement_rate: string
    top_performing_content_types: string[]
    recommendations: string[]
  }
  platform_metrics: {
    instagram: PlatformMetrics
    tiktok: PlatformMetrics
  }
}

interface PlatformBreakdown {
  posts: string
  reach: string
  engagement_rate: string
  top_content: string
  growth: string
}

interface ReportResponse {
  report_title: string
  date_range: string
  executive_summary: string
  overall_metrics: {
    total_posts: string
    total_reach: string
    avg_engagement_rate: string
    follower_growth: string
    top_platform: string
  }
  platform_breakdown: {
    instagram: PlatformBreakdown
    tiktok: PlatformBreakdown
  }
  key_insights: string[]
  recommendations: string[]
  next_steps: string[]
}

interface CalendarPost {
  id: string
  platform: 'instagram' | 'tiktok'
  caption: string
  date: string
  status: 'draft' | 'scheduled' | 'published'
  content_type: string
}

type Screen = 'dashboard' | 'content' | 'calendar' | 'engagement' | 'reports'

// ─── Agents Info ───
const AGENTS = [
  { id: CONTENT_AGENT_ID, name: 'Content Drafting Agent', purpose: 'Drafts platform-optimized social media posts' },
  { id: ENGAGEMENT_AGENT_ID, name: 'Engagement Analyst Agent', purpose: 'Analyzes engagement trends and benchmarks' },
  { id: REPORT_AGENT_ID, name: 'Report Generator Agent', purpose: 'Compiles performance reports with insights' },
]

// ─── Safe JSON Parsing ───
function parseAgentResponse<T>(result: any): T | null {
  if (!result?.success) return null
  let data = result?.response?.result
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      return null
    }
  }
  return data as T
}

// ─── Markdown Renderer ───
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-gray-100">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-gray-100">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-white">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-gray-300">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-gray-300">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-gray-300">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-gray-100">{part}</strong> : part
  )
}

// ─── ErrorBoundary ───
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-950 text-gray-100">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-gray-400 mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md text-sm hover:bg-indigo-700 transition-colors">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Sidebar Navigation ───
function Sidebar({ activeScreen, onNavigate, collapsed, onToggle }: {
  activeScreen: Screen
  onNavigate: (s: Screen) => void
  collapsed: boolean
  onToggle: () => void
}) {
  const items: { screen: Screen; label: string; icon: React.ReactNode }[] = [
    { screen: 'dashboard', label: 'Dashboard', icon: <HiOutlineHome className="w-5 h-5" /> },
    { screen: 'content', label: 'Content Studio', icon: <HiOutlinePencilSquare className="w-5 h-5" /> },
    { screen: 'calendar', label: 'Content Calendar', icon: <HiOutlineCalendarDays className="w-5 h-5" /> },
    { screen: 'engagement', label: 'Engagement', icon: <HiOutlineChartBar className="w-5 h-5" /> },
    { screen: 'reports', label: 'Reports', icon: <HiOutlineDocumentText className="w-5 h-5" /> },
  ]

  return (
    <div className={`fixed left-0 top-0 h-full bg-gray-900/95 backdrop-blur-xl border-r border-gray-800 z-40 flex flex-col transition-all duration-300 ${collapsed ? 'w-16' : 'w-60'}`}>
      <div className="flex items-center justify-between px-4 py-4 border-b border-gray-800">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-lg flex items-center justify-center">
              <HiOutlineSignal className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-bold text-white tracking-tight">SocialPulse AI</span>
          </div>
        )}
        <button onClick={onToggle} className="text-gray-400 hover:text-white transition-colors p-1">
          {collapsed ? <HiOutlineBars3 className="w-5 h-5" /> : <HiOutlineXMark className="w-5 h-5" />}
        </button>
      </div>
      <nav className="flex-1 py-4 px-2 space-y-1">
        {items.map((item) => (
          <button
            key={item.screen}
            onClick={() => onNavigate(item.screen)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${activeScreen === item.screen ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30' : 'text-gray-400 hover:text-white hover:bg-gray-800/60'}`}
          >
            {item.icon}
            {!collapsed && <span>{item.label}</span>}
          </button>
        ))}
      </nav>
      {!collapsed && (
        <div className="px-3 py-4 border-t border-gray-800">
          <div className="text-xs text-gray-500 mb-2 font-medium uppercase tracking-wider">Agents</div>
          <div className="space-y-2">
            {AGENTS.map((agent) => (
              <div key={agent.id} className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full mt-1.5 flex-shrink-0" />
                <div>
                  <div className="text-xs font-medium text-gray-300 leading-tight">{agent.name}</div>
                  <div className="text-xs text-gray-500 leading-tight">{agent.purpose}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Dashboard Screen ───
function DashboardScreen({ onNavigate, calendarPosts, sampleOn }: {
  onNavigate: (s: Screen) => void
  calendarPosts: CalendarPost[]
  sampleOn: boolean
}) {
  const mockMetrics = sampleOn ? [
    { label: 'Total Posts', value: '48', change: '+12%', positive: true, icon: <HiOutlinePencilSquare className="w-5 h-5" /> },
    { label: 'Avg Engagement', value: '4.7%', change: '+0.8%', positive: true, icon: <FiTrendingUp className="w-5 h-5" /> },
    { label: 'Best Platform', value: 'TikTok', change: '6.2% ER', positive: true, icon: <FaTiktok className="w-5 h-5" /> },
    { label: 'Upcoming Posts', value: String(calendarPosts.length || 5), change: 'This week', positive: true, icon: <HiOutlineCalendarDays className="w-5 h-5" /> },
  ] : [
    { label: 'Total Posts', value: '--', change: 'No data yet', positive: true, icon: <HiOutlinePencilSquare className="w-5 h-5" /> },
    { label: 'Avg Engagement', value: '--', change: 'No data yet', positive: true, icon: <FiTrendingUp className="w-5 h-5" /> },
    { label: 'Best Platform', value: '--', change: 'No data yet', positive: true, icon: <FaTiktok className="w-5 h-5" /> },
    { label: 'Upcoming Posts', value: String(calendarPosts.length), change: 'Scheduled', positive: true, icon: <HiOutlineCalendarDays className="w-5 h-5" /> },
  ]

  const sampleRecentPosts = [
    { title: 'Summer Collection Launch', platform: 'instagram' as const, engagement: '5.2%', date: '2 hours ago' },
    { title: 'Behind the Scenes Tutorial', platform: 'tiktok' as const, engagement: '7.8%', date: '5 hours ago' },
    { title: 'Product Feature Highlight', platform: 'instagram' as const, engagement: '3.9%', date: '1 day ago' },
    { title: 'Customer Story Series', platform: 'tiktok' as const, engagement: '6.1%', date: '1 day ago' },
    { title: 'Weekly Tips and Tricks', platform: 'instagram' as const, engagement: '4.4%', date: '2 days ago' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-gray-400 text-sm mt-1">Overview of your social media performance</p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {mockMetrics.map((m, i) => (
          <Card key={i} className="bg-gray-900/70 border-gray-800 hover:border-gray-700 transition-colors">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-gray-400 text-sm">{m.label}</span>
                <span className="text-indigo-400">{m.icon}</span>
              </div>
              <div className="text-2xl font-bold text-white">{m.value}</div>
              <div className={`text-xs mt-1 ${m.positive ? 'text-emerald-400' : 'text-rose-400'}`}>{m.change}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Two Column */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Posts */}
        <Card className="lg:col-span-2 bg-gray-900/70 border-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-base">Recent Posts</CardTitle>
          </CardHeader>
          <CardContent>
            {sampleOn ? (
              <div className="space-y-3">
                {sampleRecentPosts.map((post, i) => (
                  <div key={i} className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-gray-800/50 hover:bg-gray-800 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${post.platform === 'instagram' ? 'bg-pink-500/20 text-pink-400' : 'bg-cyan-500/20 text-cyan-400'}`}>
                        {post.platform === 'instagram' ? <FaInstagram className="w-4 h-4" /> : <FaTiktok className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-200">{post.title}</div>
                        <div className="text-xs text-gray-500">{post.date}</div>
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">{post.engagement}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <HiOutlinePencilSquare className="w-10 h-10 mx-auto mb-3 text-gray-600" />
                <p className="text-sm">No recent posts yet. Head to Content Studio to draft your first posts.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="bg-gray-900/70 border-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button onClick={() => onNavigate('content')} className="w-full justify-start gap-2 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-600/30">
              <HiOutlinePencilSquare className="w-4 h-4" />
              Draft New Posts
            </Button>
            <Button onClick={() => onNavigate('engagement')} className="w-full justify-start gap-2 bg-violet-600/20 text-violet-400 border border-violet-500/30 hover:bg-violet-600/30">
              <HiOutlineChartBar className="w-4 h-4" />
              Analyze Engagement
            </Button>
            <Button onClick={() => onNavigate('reports')} className="w-full justify-start gap-2 bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30">
              <HiOutlineDocumentText className="w-4 h-4" />
              Generate Report
            </Button>
            <Button onClick={() => onNavigate('calendar')} className="w-full justify-start gap-2 bg-amber-600/20 text-amber-400 border border-amber-500/30 hover:bg-amber-600/30">
              <HiOutlineCalendarDays className="w-4 h-4" />
              View Calendar
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Mini Calendar Preview */}
      <Card className="bg-gray-900/70 border-gray-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-base flex items-center gap-2">
            <HiOutlineCalendarDays className="w-5 h-5 text-indigo-400" />
            7-Day Content Preview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <MiniWeekCalendar calendarPosts={calendarPosts} sampleOn={sampleOn} />
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Mini Week Calendar ───
function MiniWeekCalendar({ calendarPosts, sampleOn }: { calendarPosts: CalendarPost[]; sampleOn: boolean }) {
  const [today, setToday] = useState('')

  useEffect(() => {
    setToday(new Date().toISOString().split('T')[0])
  }, [])

  const getDayLabel = (offset: number) => {
    if (!today) return { label: '', dateStr: '' }
    const d = new Date(today)
    d.setDate(d.getDate() + offset)
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return { label: dayNames[d.getDay()], dateStr: d.toISOString().split('T')[0], dayNum: d.getDate() }
  }

  const sampleDayPosts = (offset: number) => {
    if (sampleOn && offset >= 0 && offset <= 3) {
      const platforms: ('instagram' | 'tiktok')[] = offset % 2 === 0 ? ['instagram'] : ['tiktok']
      if (offset === 1) return ['instagram' as const, 'tiktok' as const]
      return platforms
    }
    return []
  }

  return (
    <div className="grid grid-cols-7 gap-2">
      {Array.from({ length: 7 }, (_, i) => {
        const day = getDayLabel(i)
        const postsOnDay = calendarPosts.filter((p) => p.date === day.dateStr)
        const samplePlatforms = sampleDayPosts(i)
        const combinedPlatforms = postsOnDay.length > 0
          ? postsOnDay.map((p) => p.platform)
          : samplePlatforms

        return (
          <div key={i} className={`text-center py-3 px-2 rounded-lg border ${i === 0 ? 'border-indigo-500/40 bg-indigo-500/10' : 'border-gray-800 bg-gray-800/30'}`}>
            <div className="text-xs text-gray-500 mb-1">{day.label}</div>
            <div className="text-sm font-semibold text-gray-200 mb-2">{day.dayNum}</div>
            <div className="flex justify-center gap-1 min-h-[12px]">
              {combinedPlatforms.includes('instagram') && <div className="w-2 h-2 bg-pink-400 rounded-full" />}
              {combinedPlatforms.includes('tiktok') && <div className="w-2 h-2 bg-cyan-400 rounded-full" />}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Content Studio Screen ───
function ContentStudioScreen({ onAddToCalendar, activeAgentId, setActiveAgentId }: {
  onAddToCalendar: (post: CalendarPost) => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [formData, setFormData] = useState({
    topic: '',
    platform: 'both',
    tone: 'professional',
    audience: '',
    keyMessages: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [contentResult, setContentResult] = useState<ContentDraftResponse | null>(null)

  const handleDraftPosts = async () => {
    if (!formData.topic.trim()) {
      setError('Please enter a topic for your posts.')
      return
    }
    setLoading(true)
    setError(null)
    setActiveAgentId(CONTENT_AGENT_ID)

    const message = `Create social media posts for: Topic: ${formData.topic}, Platform: ${formData.platform}, Tone: ${formData.tone}, Target Audience: ${formData.audience || 'general audience'}, Key Messages: ${formData.keyMessages || 'none specified'}`

    try {
      const result = await callAIAgent(message, CONTENT_AGENT_ID)
      const data = parseAgentResponse<ContentDraftResponse>(result)
      if (data) {
        setContentResult(data)
      } else {
        setError('Failed to parse agent response. Please try again.')
      }
    } catch (err) {
      setError('An error occurred while generating content. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const addPostToCalendar = (platform: 'instagram' | 'tiktok', caption: string, contentType: string) => {
    const todayDate = new Date()
    todayDate.setDate(todayDate.getDate() + Math.floor(Math.random() * 7) + 1)
    const post: CalendarPost = {
      id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      platform,
      caption: caption.slice(0, 100),
      date: todayDate.toISOString().split('T')[0],
      status: 'draft',
      content_type: contentType,
    }
    onAddToCalendar(post)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Content Studio</h1>
        <p className="text-gray-400 text-sm mt-1">Draft platform-optimized social media posts with AI</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Input Form */}
        <Card className="lg:col-span-2 bg-gray-900/70 border-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-base flex items-center gap-2">
              <HiOutlineSparkles className="w-5 h-5 text-indigo-400" />
              Campaign Brief
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Topic / Campaign</Label>
              <Textarea
                placeholder="e.g., Summer fitness collection launch..."
                value={formData.topic}
                onChange={(e) => setFormData((prev) => ({ ...prev, topic: e.target.value }))}
                className="bg-gray-800/60 border-gray-700 text-gray-200 placeholder:text-gray-500 min-h-[80px] focus:border-indigo-500/50"
              />
            </div>

            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Platform</Label>
              <div className="flex gap-2">
                {(['instagram', 'tiktok', 'both'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setFormData((prev) => ({ ...prev, platform: p }))}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all border ${formData.platform === p ? 'bg-indigo-600/20 text-indigo-400 border-indigo-500/40' : 'bg-gray-800/50 text-gray-400 border-gray-700 hover:border-gray-600'}`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      {p === 'instagram' && <FaInstagram className="w-3.5 h-3.5" />}
                      {p === 'tiktok' && <FaTiktok className="w-3.5 h-3.5" />}
                      {p === 'both' && (
                        <>
                          <FaInstagram className="w-3 h-3" />
                          <FaTiktok className="w-3 h-3" />
                        </>
                      )}
                      <span className="capitalize">{p}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Tone</Label>
              <Select value={formData.tone} onValueChange={(v) => setFormData((prev) => ({ ...prev, tone: v }))}>
                <SelectTrigger className="bg-gray-800/60 border-gray-700 text-gray-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="casual">Casual</SelectItem>
                  <SelectItem value="playful">Playful</SelectItem>
                  <SelectItem value="bold">Bold</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Target Audience</Label>
              <Input
                placeholder="e.g., Gen Z fitness enthusiasts, 18-25"
                value={formData.audience}
                onChange={(e) => setFormData((prev) => ({ ...prev, audience: e.target.value }))}
                className="bg-gray-800/60 border-gray-700 text-gray-200 placeholder:text-gray-500 focus:border-indigo-500/50"
              />
            </div>

            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Key Messages</Label>
              <Textarea
                placeholder="e.g., Quality materials, affordable pricing, limited edition..."
                value={formData.keyMessages}
                onChange={(e) => setFormData((prev) => ({ ...prev, keyMessages: e.target.value }))}
                className="bg-gray-800/60 border-gray-700 text-gray-200 placeholder:text-gray-500 min-h-[60px] focus:border-indigo-500/50"
              />
            </div>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg">
                <p className="text-xs text-rose-400 flex items-center gap-1.5">
                  <HiOutlineExclamationTriangle className="w-4 h-4" />
                  {error}
                </p>
              </div>
            )}

            <Button
              onClick={handleDraftPosts}
              disabled={loading || !formData.topic.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
            >
              {loading ? (
                <>
                  <BiLoaderAlt className="w-4 h-4 mr-2 animate-spin" />
                  Drafting Posts...
                </>
              ) : (
                <>
                  <HiOutlineSparkles className="w-4 h-4 mr-2" />
                  Draft Posts
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Preview / Results */}
        <div className="lg:col-span-3 space-y-4">
          {loading && (
            <Card className="bg-gray-900/70 border-gray-800">
              <CardContent className="py-16 flex flex-col items-center gap-3">
                <BiLoaderAlt className="w-8 h-8 text-indigo-400 animate-spin" />
                <p className="text-gray-400 text-sm">AI is crafting your social media content...</p>
              </CardContent>
            </Card>
          )}

          {!loading && !contentResult && (
            <Card className="bg-gray-900/70 border-gray-800">
              <CardContent className="py-16 flex flex-col items-center gap-3">
                <HiOutlineEye className="w-10 h-10 text-gray-600" />
                <p className="text-gray-500 text-sm">Live post preview will appear here</p>
                <p className="text-gray-600 text-xs">Fill in the brief and click Draft Posts to generate content</p>
              </CardContent>
            </Card>
          )}

          {!loading && contentResult && (
            <Tabs defaultValue="instagram" className="space-y-4">
              <TabsList className="bg-gray-800/60 border border-gray-700">
                <TabsTrigger value="instagram" className="data-[state=active]:bg-pink-500/20 data-[state=active]:text-pink-400 gap-1.5">
                  <FaInstagram className="w-3.5 h-3.5" />
                  Instagram ({Array.isArray(contentResult?.instagram_posts) ? contentResult.instagram_posts.length : 0})
                </TabsTrigger>
                <TabsTrigger value="tiktok" className="data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400 gap-1.5">
                  <FaTiktok className="w-3.5 h-3.5" />
                  TikTok ({Array.isArray(contentResult?.tiktok_posts) ? contentResult.tiktok_posts.length : 0})
                </TabsTrigger>
                <TabsTrigger value="recommendations" className="data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-400 gap-1.5">
                  <HiOutlineLightBulb className="w-3.5 h-3.5" />
                  Insights
                </TabsTrigger>
              </TabsList>

              <TabsContent value="instagram" className="space-y-4">
                <ScrollArea className="max-h-[600px]">
                  <div className="space-y-4 pr-3">
                    {Array.isArray(contentResult?.instagram_posts) && contentResult.instagram_posts.map((post, idx) => (
                      <Card key={idx} className="bg-gray-900/70 border-gray-800 hover:border-pink-500/30 transition-colors">
                        <CardContent className="p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 bg-pink-500/20 rounded-full flex items-center justify-center">
                                <FaInstagram className="w-3.5 h-3.5 text-pink-400" />
                              </div>
                              <span className="text-xs font-medium text-gray-400">Post {idx + 1}</span>
                            </div>
                            <Badge variant="outline" className="text-xs border-gray-700 text-gray-400">{post?.content_type ?? 'Post'}</Badge>
                          </div>
                          <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">{post?.caption ?? ''}</p>
                          {Array.isArray(post?.hashtags) && post.hashtags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {post.hashtags.map((tag, ti) => (
                                <Badge key={ti} variant="secondary" className="bg-pink-500/10 text-pink-400 border-pink-500/20 text-xs">{tag?.startsWith('#') ? tag : `#${tag}`}</Badge>
                              ))}
                            </div>
                          )}
                          {post?.visual_suggestion && (
                            <div className="p-3 rounded-lg bg-gray-800/50 border border-gray-700/50">
                              <div className="text-xs text-gray-500 mb-1 font-medium">Visual Suggestion</div>
                              <p className="text-xs text-gray-300">{post.visual_suggestion}</p>
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-1.5 text-xs text-gray-500">
                              <HiOutlineClock className="w-3.5 h-3.5" />
                              {post?.best_posting_time ?? 'N/A'}
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => addPostToCalendar('instagram', post?.caption ?? '', post?.content_type ?? 'post')}
                              className="text-xs text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 gap-1"
                            >
                              <HiOutlinePlusCircle className="w-3.5 h-3.5" />
                              Add to Calendar
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {(!Array.isArray(contentResult?.instagram_posts) || contentResult.instagram_posts.length === 0) && (
                      <div className="text-center py-10 text-gray-500 text-sm">No Instagram posts generated</div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="tiktok" className="space-y-4">
                <ScrollArea className="max-h-[600px]">
                  <div className="space-y-4 pr-3">
                    {Array.isArray(contentResult?.tiktok_posts) && contentResult.tiktok_posts.map((post, idx) => (
                      <Card key={idx} className="bg-gray-900/70 border-gray-800 hover:border-cyan-500/30 transition-colors">
                        <CardContent className="p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 bg-cyan-500/20 rounded-full flex items-center justify-center">
                                <FaTiktok className="w-3.5 h-3.5 text-cyan-400" />
                              </div>
                              <span className="text-xs font-medium text-gray-400">Video {idx + 1}</span>
                            </div>
                            <Badge variant="outline" className="text-xs border-gray-700 text-gray-400">{post?.content_type ?? 'Video'}</Badge>
                          </div>
                          {post?.hook && (
                            <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-lg">
                              <div className="text-xs text-cyan-500 font-medium mb-0.5">Hook</div>
                              <p className="text-sm text-cyan-300">{post.hook}</p>
                            </div>
                          )}
                          <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">{post?.caption ?? ''}</p>
                          {post?.video_concept && (
                            <div className="p-3 rounded-lg bg-gray-800/50 border border-gray-700/50">
                              <div className="text-xs text-gray-500 mb-1 font-medium">Video Concept</div>
                              <p className="text-xs text-gray-300">{post.video_concept}</p>
                            </div>
                          )}
                          {Array.isArray(post?.hashtags) && post.hashtags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {post.hashtags.map((tag, ti) => (
                                <Badge key={ti} variant="secondary" className="bg-cyan-500/10 text-cyan-400 border-cyan-500/20 text-xs">{tag?.startsWith('#') ? tag : `#${tag}`}</Badge>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-1.5 text-xs text-gray-500">
                              <HiOutlineClock className="w-3.5 h-3.5" />
                              {post?.best_posting_time ?? 'N/A'}
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => addPostToCalendar('tiktok', post?.caption ?? '', post?.content_type ?? 'video')}
                              className="text-xs text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 gap-1"
                            >
                              <HiOutlinePlusCircle className="w-3.5 h-3.5" />
                              Add to Calendar
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {(!Array.isArray(contentResult?.tiktok_posts) || contentResult.tiktok_posts.length === 0) && (
                      <div className="text-center py-10 text-gray-500 text-sm">No TikTok posts generated</div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="recommendations">
                <Card className="bg-gray-900/70 border-gray-800">
                  <CardContent className="p-5 space-y-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                        <FiTarget className="w-4 h-4 text-indigo-400" />
                        Content Themes
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {Array.isArray(contentResult?.general_recommendations?.content_themes) && contentResult.general_recommendations.content_themes.map((theme, i) => (
                          <Badge key={i} variant="secondary" className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20">{theme}</Badge>
                        ))}
                        {(!Array.isArray(contentResult?.general_recommendations?.content_themes) || contentResult.general_recommendations.content_themes.length === 0) && (
                          <span className="text-sm text-gray-500">No themes available</span>
                        )}
                      </div>
                    </div>
                    <Separator className="bg-gray-800" />
                    <div>
                      <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                        <HiOutlineClock className="w-4 h-4 text-indigo-400" />
                        Posting Frequency
                      </h3>
                      <p className="text-sm text-gray-300">{contentResult?.general_recommendations?.posting_frequency ?? 'No recommendation available'}</p>
                    </div>
                    <Separator className="bg-gray-800" />
                    <div>
                      <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                        <FiUsers className="w-4 h-4 text-indigo-400" />
                        Audience Notes
                      </h3>
                      <div className="text-sm text-gray-300">
                        {renderMarkdown(contentResult?.general_recommendations?.audience_notes ?? 'No audience notes available')}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Content Calendar Screen ───
function ContentCalendarScreen({ calendarPosts }: { calendarPosts: CalendarPost[] }) {
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month')
  const [currentDate, setCurrentDate] = useState<Date | null>(null)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [platformFilter, setPlatformFilter] = useState<'all' | 'instagram' | 'tiktok'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'scheduled' | 'published'>('all')

  useEffect(() => {
    setCurrentDate(new Date())
  }, [])

  if (!currentDate) {
    return (
      <div className="flex items-center justify-center py-20">
        <BiLoaderAlt className="w-6 h-6 text-indigo-400 animate-spin" />
      </div>
    )
  }

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const filteredPosts = calendarPosts.filter((p) => {
    if (platformFilter !== 'all' && p.platform !== platformFilter) return false
    if (statusFilter !== 'all' && p.status !== statusFilter) return false
    return true
  })

  const postsOnDay = (dateStr: string) => filteredPosts.filter((p) => p.date === dateStr)

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const selectedDayPosts = selectedDay ? postsOnDay(selectedDay) : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Content Calendar</h1>
          <p className="text-gray-400 text-sm mt-1">Plan and manage your content schedule</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setViewMode('month')} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${viewMode === 'month' ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/40' : 'text-gray-400 border border-gray-700 hover:text-white'}`}>Month</button>
          <button onClick={() => setViewMode('week')} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${viewMode === 'week' ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/40' : 'text-gray-400 border border-gray-700 hover:text-white'}`}>Week</button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <HiOutlineFunnel className="w-4 h-4 text-gray-500" />
        <div className="flex gap-2">
          {(['all', 'instagram', 'tiktok'] as const).map((p) => (
            <button key={p} onClick={() => setPlatformFilter(p)} className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${platformFilter === p ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/40' : 'text-gray-400 border border-gray-700 hover:text-white'}`}>
              {p === 'all' ? 'All Platforms' : p === 'instagram' ? 'Instagram' : 'TikTok'}
            </button>
          ))}
        </div>
        <Separator orientation="vertical" className="h-5 bg-gray-700" />
        <div className="flex gap-2">
          {(['all', 'draft', 'scheduled', 'published'] as const).map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors ${statusFilter === s ? 'bg-violet-600/20 text-violet-400 border border-violet-500/40' : 'text-gray-400 border border-gray-700 hover:text-white'}`}>
              {s === 'all' ? 'All Status' : s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar */}
        <Card className="lg:col-span-3 bg-gray-900/70 border-gray-800">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <button onClick={prevMonth} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
                <HiOutlineChevronLeft className="w-5 h-5" />
              </button>
              <CardTitle className="text-white text-base">{monthNames[month]} {year}</CardTitle>
              <button onClick={nextMonth} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
                <HiOutlineChevronRight className="w-5 h-5" />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-px">
              {dayNames.map((d) => (
                <div key={d} className="text-center text-xs font-medium text-gray-500 py-2">{d}</div>
              ))}
              {Array.from({ length: firstDay }, (_, i) => (
                <div key={`empty-${i}`} className="min-h-[80px] bg-gray-900/30 rounded-lg" />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const dayNum = i + 1
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
                const dayPosts = postsOnDay(dateStr)
                const isSelected = selectedDay === dateStr
                const todayStr = new Date().toISOString().split('T')[0]
                const isToday = dateStr === todayStr

                return (
                  <button
                    key={dayNum}
                    onClick={() => setSelectedDay(dateStr)}
                    className={`min-h-[80px] p-2 rounded-lg text-left transition-all border ${isSelected ? 'border-indigo-500/50 bg-indigo-500/10' : isToday ? 'border-indigo-500/30 bg-gray-800/40' : 'border-transparent bg-gray-800/20 hover:bg-gray-800/40'}`}
                  >
                    <div className={`text-xs font-medium mb-1 ${isToday ? 'text-indigo-400' : 'text-gray-400'}`}>{dayNum}</div>
                    <div className="space-y-1">
                      {dayPosts.slice(0, 3).map((post, pi) => (
                        <div key={pi} className={`w-full h-1.5 rounded-full ${post.platform === 'instagram' ? 'bg-pink-400' : 'bg-cyan-400'}`} />
                      ))}
                      {dayPosts.length > 3 && (
                        <div className="text-xs text-gray-500">+{dayPosts.length - 3} more</div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Selected Day Details */}
        <Card className="bg-gray-900/70 border-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-sm">
              {selectedDay ? new Date(selectedDay + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : 'Select a day'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedDay && selectedDayPosts.length > 0 ? (
              <ScrollArea className="max-h-[400px]">
                <div className="space-y-3 pr-2">
                  {selectedDayPosts.map((post) => (
                    <div key={post.id} className="p-3 rounded-lg bg-gray-800/50 border border-gray-700/50 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-5 h-5 rounded flex items-center justify-center ${post.platform === 'instagram' ? 'bg-pink-500/20 text-pink-400' : 'bg-cyan-500/20 text-cyan-400'}`}>
                          {post.platform === 'instagram' ? <FaInstagram className="w-3 h-3" /> : <FaTiktok className="w-3 h-3" />}
                        </div>
                        <Badge variant="outline" className={`text-xs capitalize ${post.status === 'draft' ? 'text-amber-400 border-amber-500/30' : post.status === 'scheduled' ? 'text-indigo-400 border-indigo-500/30' : 'text-emerald-400 border-emerald-500/30'}`}>
                          {post.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-300 line-clamp-3">{post.caption}</p>
                      <div className="text-xs text-gray-500">{post.content_type}</div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <HiOutlineCalendarDays className="w-8 h-8 mx-auto mb-2 text-gray-600" />
                <p className="text-xs">{selectedDay ? 'No posts on this day' : 'Click a day to see its posts'}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-4 text-xs text-gray-500">
        <div className="flex items-center gap-1.5"><div className="w-3 h-1.5 bg-pink-400 rounded-full" /> Instagram</div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-1.5 bg-cyan-400 rounded-full" /> TikTok</div>
      </div>
    </div>
  )
}

// ─── Engagement Dashboard Screen ───
function EngagementScreen({ activeAgentId, setActiveAgentId }: {
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [formData, setFormData] = useState({
    platform: 'both',
    dateRangeStart: '',
    dateRangeEnd: '',
    campaign: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [engagementResult, setEngagementResult] = useState<EngagementResponse | null>(null)

  const handleAnalyze = async () => {
    setLoading(true)
    setError(null)
    setActiveAgentId(ENGAGEMENT_AGENT_ID)

    const dateRange = formData.dateRangeStart && formData.dateRangeEnd
      ? `${formData.dateRangeStart} to ${formData.dateRangeEnd}`
      : 'last 30 days'

    const message = `Analyze engagement for: Platform: ${formData.platform}, Date Range: ${dateRange}, Campaign: ${formData.campaign || 'general'}`

    try {
      const result = await callAIAgent(message, ENGAGEMENT_AGENT_ID)
      const data = parseAgentResponse<EngagementResponse>(result)
      if (data) {
        setEngagementResult(data)
      } else {
        setError('Failed to parse engagement analysis. Please try again.')
      }
    } catch (err) {
      setError('An error occurred during analysis. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Engagement Analytics</h1>
        <p className="text-gray-400 text-sm mt-1">Analyze trends, benchmarks, and optimal posting times</p>
      </div>

      {/* Filter Bar */}
      <Card className="bg-gray-900/70 border-gray-800">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <Label className="text-xs text-gray-400 mb-1.5 block">Platform</Label>
              <div className="flex gap-2">
                {(['instagram', 'tiktok', 'both'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setFormData((prev) => ({ ...prev, platform: p }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${formData.platform === p ? 'bg-indigo-600/20 text-indigo-400 border-indigo-500/40' : 'text-gray-400 border-gray-700 hover:text-white'}`}
                  >
                    {p === 'both' ? 'Both' : p === 'instagram' ? 'Instagram' : 'TikTok'}
                  </button>
                ))}
              </div>
            </div>
            <div className="min-w-[150px]">
              <Label className="text-xs text-gray-400 mb-1.5 block">Start Date</Label>
              <Input
                type="date"
                value={formData.dateRangeStart}
                onChange={(e) => setFormData((prev) => ({ ...prev, dateRangeStart: e.target.value }))}
                className="bg-gray-800/60 border-gray-700 text-gray-200 text-xs h-9"
              />
            </div>
            <div className="min-w-[150px]">
              <Label className="text-xs text-gray-400 mb-1.5 block">End Date</Label>
              <Input
                type="date"
                value={formData.dateRangeEnd}
                onChange={(e) => setFormData((prev) => ({ ...prev, dateRangeEnd: e.target.value }))}
                className="bg-gray-800/60 border-gray-700 text-gray-200 text-xs h-9"
              />
            </div>
            <div className="min-w-[200px]">
              <Label className="text-xs text-gray-400 mb-1.5 block">Campaign</Label>
              <Input
                placeholder="e.g., Summer Launch"
                value={formData.campaign}
                onChange={(e) => setFormData((prev) => ({ ...prev, campaign: e.target.value }))}
                className="bg-gray-800/60 border-gray-700 text-gray-200 placeholder:text-gray-500 text-xs h-9"
              />
            </div>
            <Button
              onClick={handleAnalyze}
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white h-9"
            >
              {loading ? <BiLoaderAlt className="w-4 h-4 mr-2 animate-spin" /> : <FiActivity className="w-4 h-4 mr-2" />}
              Analyze
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg">
          <p className="text-xs text-rose-400 flex items-center gap-1.5">
            <HiOutlineExclamationTriangle className="w-4 h-4" />
            {error}
          </p>
        </div>
      )}

      {loading && (
        <Card className="bg-gray-900/70 border-gray-800">
          <CardContent className="py-16 flex flex-col items-center gap-3">
            <BiLoaderAlt className="w-8 h-8 text-indigo-400 animate-spin" />
            <p className="text-gray-400 text-sm">Analyzing engagement data across platforms...</p>
          </CardContent>
        </Card>
      )}

      {!loading && !engagementResult && !error && (
        <Card className="bg-gray-900/70 border-gray-800">
          <CardContent className="py-16 flex flex-col items-center gap-3">
            <HiOutlineChartBar className="w-10 h-10 text-gray-600" />
            <p className="text-gray-500 text-sm">Set your filters and click Analyze to see engagement insights</p>
          </CardContent>
        </Card>
      )}

      {!loading && engagementResult && (
        <div className="space-y-6">
          {/* Platform Metrics */}
          <div>
            <h2 className="text-sm font-semibold text-gray-300 mb-3 flex items-center gap-2">
              <FiActivity className="w-4 h-4 text-indigo-400" />
              Platform Metrics
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {/* Instagram Metrics */}
              <Card className="bg-gray-900/70 border-gray-800">
                <CardContent className="p-4 text-center">
                  <FaInstagram className="w-4 h-4 text-pink-400 mx-auto mb-1" />
                  <div className="text-xs text-gray-500 mb-1">Impressions</div>
                  <div className="text-lg font-bold text-white">{engagementResult?.platform_metrics?.instagram?.impressions ?? '--'}</div>
                </CardContent>
              </Card>
              <Card className="bg-gray-900/70 border-gray-800">
                <CardContent className="p-4 text-center">
                  <FaInstagram className="w-4 h-4 text-pink-400 mx-auto mb-1" />
                  <div className="text-xs text-gray-500 mb-1">Engagement Rate</div>
                  <div className="text-lg font-bold text-emerald-400">{engagementResult?.platform_metrics?.instagram?.engagement_rate ?? '--'}</div>
                </CardContent>
              </Card>
              <Card className="bg-gray-900/70 border-gray-800">
                <CardContent className="p-4 text-center">
                  <FaInstagram className="w-4 h-4 text-pink-400 mx-auto mb-1" />
                  <div className="text-xs text-gray-500 mb-1">Follower Growth</div>
                  <div className="text-lg font-bold text-indigo-400">{engagementResult?.platform_metrics?.instagram?.follower_growth ?? '--'}</div>
                </CardContent>
              </Card>
              {/* TikTok Metrics */}
              <Card className="bg-gray-900/70 border-gray-800">
                <CardContent className="p-4 text-center">
                  <FaTiktok className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                  <div className="text-xs text-gray-500 mb-1">Impressions</div>
                  <div className="text-lg font-bold text-white">{engagementResult?.platform_metrics?.tiktok?.impressions ?? '--'}</div>
                </CardContent>
              </Card>
              <Card className="bg-gray-900/70 border-gray-800">
                <CardContent className="p-4 text-center">
                  <FaTiktok className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                  <div className="text-xs text-gray-500 mb-1">Engagement Rate</div>
                  <div className="text-lg font-bold text-emerald-400">{engagementResult?.platform_metrics?.tiktok?.engagement_rate ?? '--'}</div>
                </CardContent>
              </Card>
              <Card className="bg-gray-900/70 border-gray-800">
                <CardContent className="p-4 text-center">
                  <FaTiktok className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                  <div className="text-xs text-gray-500 mb-1">Follower Growth</div>
                  <div className="text-lg font-bold text-indigo-400">{engagementResult?.platform_metrics?.tiktok?.follower_growth ?? '--'}</div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Trend Analysis */}
          <Card className="bg-gray-900/70 border-gray-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-base flex items-center gap-2">
                <HiOutlineArrowTrendingUp className="w-5 h-5 text-indigo-400" />
                Trend Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-300 mb-1">Summary</h3>
                <div className="text-sm text-gray-400">{renderMarkdown(engagementResult?.trend_analysis?.summary ?? 'No summary available')}</div>
              </div>
              <Separator className="bg-gray-800" />
              <div>
                <h3 className="text-sm font-medium text-gray-300 mb-2">Key Trends</h3>
                <div className="space-y-2">
                  {Array.isArray(engagementResult?.trend_analysis?.key_trends) && engagementResult.trend_analysis.key_trends.map((trend, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-gray-300">
                      <HiOutlineArrowTrendingUp className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                      <span>{trend}</span>
                    </div>
                  ))}
                  {(!Array.isArray(engagementResult?.trend_analysis?.key_trends) || engagementResult.trend_analysis.key_trends.length === 0) && (
                    <p className="text-sm text-gray-500">No key trends available</p>
                  )}
                </div>
              </div>
              <Separator className="bg-gray-800" />
              <div>
                <h3 className="text-sm font-medium text-gray-300 mb-1">Engagement Insights</h3>
                <div className="text-sm text-gray-400">{renderMarkdown(engagementResult?.trend_analysis?.engagement_insights ?? 'No insights available')}</div>
              </div>
            </CardContent>
          </Card>

          {/* Optimal Posting Times */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-gray-900/70 border-gray-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-white flex items-center gap-2">
                  <FaInstagram className="w-4 h-4 text-pink-400" />
                  Instagram - Best Posting Times
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="text-xs text-gray-500 mb-1">Best Days</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(engagementResult?.optimal_posting_times?.instagram?.best_days) && engagementResult.optimal_posting_times.instagram.best_days.map((day, i) => (
                      <Badge key={i} variant="secondary" className="bg-pink-500/10 text-pink-400 border-pink-500/20 text-xs">{day}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">Best Times</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(engagementResult?.optimal_posting_times?.instagram?.best_times) && engagementResult.optimal_posting_times.instagram.best_times.map((time, i) => (
                      <Badge key={i} variant="outline" className="text-gray-300 border-gray-600 text-xs">{time}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">Reasoning</div>
                  <p className="text-xs text-gray-400">{engagementResult?.optimal_posting_times?.instagram?.reasoning ?? 'N/A'}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gray-900/70 border-gray-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-white flex items-center gap-2">
                  <FaTiktok className="w-4 h-4 text-cyan-400" />
                  TikTok - Best Posting Times
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="text-xs text-gray-500 mb-1">Best Days</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(engagementResult?.optimal_posting_times?.tiktok?.best_days) && engagementResult.optimal_posting_times.tiktok.best_days.map((day, i) => (
                      <Badge key={i} variant="secondary" className="bg-cyan-500/10 text-cyan-400 border-cyan-500/20 text-xs">{day}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">Best Times</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(engagementResult?.optimal_posting_times?.tiktok?.best_times) && engagementResult.optimal_posting_times.tiktok.best_times.map((time, i) => (
                      <Badge key={i} variant="outline" className="text-gray-300 border-gray-600 text-xs">{time}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">Reasoning</div>
                  <p className="text-xs text-gray-400">{engagementResult?.optimal_posting_times?.tiktok?.reasoning ?? 'N/A'}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Benchmarks */}
          <Card className="bg-gray-900/70 border-gray-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-base flex items-center gap-2">
                <FiTarget className="w-5 h-5 text-violet-400" />
                Industry Benchmarks
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-400">Industry Avg Engagement Rate:</span>
                <Badge variant="secondary" className="bg-violet-500/10 text-violet-400 border-violet-500/20">{engagementResult?.benchmarks?.industry_avg_engagement_rate ?? '--'}</Badge>
              </div>
              <Separator className="bg-gray-800" />
              <div>
                <h3 className="text-sm font-medium text-gray-300 mb-2">Top Performing Content Types</h3>
                <div className="flex flex-wrap gap-2">
                  {Array.isArray(engagementResult?.benchmarks?.top_performing_content_types) && engagementResult.benchmarks.top_performing_content_types.map((ct, i) => (
                    <Badge key={i} variant="secondary" className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20">{ct}</Badge>
                  ))}
                  {(!Array.isArray(engagementResult?.benchmarks?.top_performing_content_types) || engagementResult.benchmarks.top_performing_content_types.length === 0) && (
                    <span className="text-sm text-gray-500">No data</span>
                  )}
                </div>
              </div>
              <Separator className="bg-gray-800" />
              <div>
                <h3 className="text-sm font-medium text-gray-300 mb-2">Recommendations</h3>
                <div className="space-y-2">
                  {Array.isArray(engagementResult?.benchmarks?.recommendations) && engagementResult.benchmarks.recommendations.map((rec, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-gray-300">
                      <HiOutlineCheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                      <span>{rec}</span>
                    </div>
                  ))}
                  {(!Array.isArray(engagementResult?.benchmarks?.recommendations) || engagementResult.benchmarks.recommendations.length === 0) && (
                    <p className="text-sm text-gray-500">No recommendations available</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

// ─── Reports Screen ───
function ReportsScreen({ activeAgentId, setActiveAgentId }: {
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [formData, setFormData] = useState({
    dateRangeStart: '',
    dateRangeEnd: '',
    includeInstagram: true,
    includeTiktok: true,
    campaign: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reportResult, setReportResult] = useState<ReportResponse | null>(null)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)

  const handleGenerateReport = async () => {
    setLoading(true)
    setError(null)
    setActiveAgentId(REPORT_AGENT_ID)

    const dateRange = formData.dateRangeStart && formData.dateRangeEnd
      ? `${formData.dateRangeStart} to ${formData.dateRangeEnd}`
      : 'last 30 days'

    const platforms = [
      formData.includeInstagram ? 'Instagram' : '',
      formData.includeTiktok ? 'TikTok' : '',
    ].filter(Boolean).join(', ') || 'Instagram, TikTok'

    const message = `Generate performance report for: Date Range: ${dateRange}, Platforms: ${platforms}, Campaign: ${formData.campaign || 'all campaigns'}`

    try {
      const result = await callAIAgent(message, REPORT_AGENT_ID)
      const data = parseAgentResponse<ReportResponse>(result)
      if (data) {
        setReportResult(data)
      } else {
        setError('Failed to parse report data. Please try again.')
      }
      // Check for downloadable file
      const files = result?.module_outputs?.artifact_files
      if (Array.isArray(files) && files.length > 0 && files[0]?.file_url) {
        setDownloadUrl(files[0].file_url)
      } else {
        setDownloadUrl(null)
      }
    } catch (err) {
      setError('An error occurred generating the report. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Performance Reports</h1>
        <p className="text-gray-400 text-sm mt-1">Generate comprehensive performance reports with insights</p>
      </div>

      {/* Report Form */}
      <Card className="bg-gray-900/70 border-gray-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-base flex items-center gap-2">
            <HiOutlineDocumentText className="w-5 h-5 text-indigo-400" />
            Report Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <Label className="text-xs text-gray-400 mb-1.5 block">Start Date</Label>
              <Input
                type="date"
                value={formData.dateRangeStart}
                onChange={(e) => setFormData((prev) => ({ ...prev, dateRangeStart: e.target.value }))}
                className="bg-gray-800/60 border-gray-700 text-gray-200 text-sm"
              />
            </div>
            <div>
              <Label className="text-xs text-gray-400 mb-1.5 block">End Date</Label>
              <Input
                type="date"
                value={formData.dateRangeEnd}
                onChange={(e) => setFormData((prev) => ({ ...prev, dateRangeEnd: e.target.value }))}
                className="bg-gray-800/60 border-gray-700 text-gray-200 text-sm"
              />
            </div>
            <div>
              <Label className="text-xs text-gray-400 mb-1.5 block">Platforms</Label>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.includeInstagram}
                    onChange={(e) => setFormData((prev) => ({ ...prev, includeInstagram: e.target.checked }))}
                    className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-indigo-500 focus:ring-indigo-500"
                  />
                  <span className="text-xs text-gray-300 flex items-center gap-1"><FaInstagram className="w-3 h-3 text-pink-400" /> Instagram</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.includeTiktok}
                    onChange={(e) => setFormData((prev) => ({ ...prev, includeTiktok: e.target.checked }))}
                    className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-indigo-500 focus:ring-indigo-500"
                  />
                  <span className="text-xs text-gray-300 flex items-center gap-1"><FaTiktok className="w-3 h-3 text-cyan-400" /> TikTok</span>
                </label>
              </div>
            </div>
            <div>
              <Label className="text-xs text-gray-400 mb-1.5 block">Campaign</Label>
              <Input
                placeholder="e.g., Q1 Campaign"
                value={formData.campaign}
                onChange={(e) => setFormData((prev) => ({ ...prev, campaign: e.target.value }))}
                className="bg-gray-800/60 border-gray-700 text-gray-200 placeholder:text-gray-500 text-sm"
              />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Button
              onClick={handleGenerateReport}
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {loading ? (
                <>
                  <BiLoaderAlt className="w-4 h-4 mr-2 animate-spin" />
                  Generating Report...
                </>
              ) : (
                <>
                  <HiOutlineRocketLaunch className="w-4 h-4 mr-2" />
                  Generate Report
                </>
              )}
            </Button>
            {downloadUrl && (
              <a href={downloadUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 gap-2">
                  <HiOutlineArrowDownTray className="w-4 h-4" />
                  Download PDF
                </Button>
              </a>
            )}
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg">
          <p className="text-xs text-rose-400 flex items-center gap-1.5">
            <HiOutlineExclamationTriangle className="w-4 h-4" />
            {error}
          </p>
        </div>
      )}

      {loading && (
        <Card className="bg-gray-900/70 border-gray-800">
          <CardContent className="py-16 flex flex-col items-center gap-3">
            <BiLoaderAlt className="w-8 h-8 text-indigo-400 animate-spin" />
            <p className="text-gray-400 text-sm">Compiling your performance report...</p>
          </CardContent>
        </Card>
      )}

      {!loading && !reportResult && !error && (
        <Card className="bg-gray-900/70 border-gray-800">
          <CardContent className="py-16 flex flex-col items-center gap-3">
            <HiOutlineDocumentText className="w-10 h-10 text-gray-600" />
            <p className="text-gray-500 text-sm">Configure your report settings and click Generate</p>
          </CardContent>
        </Card>
      )}

      {!loading && reportResult && (
        <div className="space-y-6">
          {/* Report Header */}
          <Card className="bg-gray-900/70 border-gray-800">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-white">{reportResult?.report_title ?? 'Performance Report'}</h2>
                  <p className="text-sm text-gray-400 mt-1">{reportResult?.date_range ?? 'Date range not specified'}</p>
                </div>
                {downloadUrl && (
                  <a href={downloadUrl} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" className="border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 gap-1.5">
                      <HiOutlineArrowDownTray className="w-4 h-4" />
                      PDF
                    </Button>
                  </a>
                )}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-300 mb-2">Executive Summary</h3>
                <div className="text-sm text-gray-400">{renderMarkdown(reportResult?.executive_summary ?? 'No executive summary available')}</div>
              </div>
            </CardContent>
          </Card>

          {/* Overall Metrics */}
          <div>
            <h2 className="text-sm font-semibold text-gray-300 mb-3">Overall Metrics</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                { label: 'Total Posts', value: reportResult?.overall_metrics?.total_posts, icon: <HiOutlinePencilSquare className="w-4 h-4" /> },
                { label: 'Total Reach', value: reportResult?.overall_metrics?.total_reach, icon: <FiUsers className="w-4 h-4" /> },
                { label: 'Avg Engagement Rate', value: reportResult?.overall_metrics?.avg_engagement_rate, icon: <FiTrendingUp className="w-4 h-4" /> },
                { label: 'Follower Growth', value: reportResult?.overall_metrics?.follower_growth, icon: <HiOutlineArrowTrendingUp className="w-4 h-4" /> },
                { label: 'Top Platform', value: reportResult?.overall_metrics?.top_platform, icon: <HiOutlineSignal className="w-4 h-4" /> },
              ].map((metric, i) => (
                <Card key={i} className="bg-gray-900/70 border-gray-800">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-1.5 text-indigo-400 mb-2">{metric.icon}<span className="text-xs text-gray-500">{metric.label}</span></div>
                    <div className="text-lg font-bold text-white">{metric.value ?? '--'}</div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Platform Breakdown */}
          <Card className="bg-gray-900/70 border-gray-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-base">Platform Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-800">
                      <th className="text-left py-3 px-4 text-gray-400 font-medium text-xs">Metric</th>
                      <th className="text-center py-3 px-4 text-pink-400 font-medium text-xs">
                        <div className="flex items-center justify-center gap-1"><FaInstagram className="w-3 h-3" /> Instagram</div>
                      </th>
                      <th className="text-center py-3 px-4 text-cyan-400 font-medium text-xs">
                        <div className="flex items-center justify-center gap-1"><FaTiktok className="w-3 h-3" /> TikTok</div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'Posts', igKey: 'posts' as const, ttKey: 'posts' as const },
                      { label: 'Reach', igKey: 'reach' as const, ttKey: 'reach' as const },
                      { label: 'Engagement Rate', igKey: 'engagement_rate' as const, ttKey: 'engagement_rate' as const },
                      { label: 'Top Content', igKey: 'top_content' as const, ttKey: 'top_content' as const },
                      { label: 'Growth', igKey: 'growth' as const, ttKey: 'growth' as const },
                    ].map((row, i) => (
                      <tr key={i} className="border-b border-gray-800/50">
                        <td className="py-3 px-4 text-gray-300 text-xs font-medium">{row.label}</td>
                        <td className="py-3 px-4 text-center text-gray-200 text-xs">{reportResult?.platform_breakdown?.instagram?.[row.igKey] ?? '--'}</td>
                        <td className="py-3 px-4 text-center text-gray-200 text-xs">{reportResult?.platform_breakdown?.tiktok?.[row.ttKey] ?? '--'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Key Insights, Recommendations, Next Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gray-900/70 border-gray-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-white flex items-center gap-2">
                  <HiOutlineLightBulb className="w-4 h-4 text-amber-400" />
                  Key Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {Array.isArray(reportResult?.key_insights) && reportResult.key_insights.map((insight, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-gray-300">
                      <div className="w-1.5 h-1.5 bg-amber-400 rounded-full mt-1.5 flex-shrink-0" />
                      <span>{insight}</span>
                    </div>
                  ))}
                  {(!Array.isArray(reportResult?.key_insights) || reportResult.key_insights.length === 0) && (
                    <p className="text-xs text-gray-500">No insights available</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gray-900/70 border-gray-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-white flex items-center gap-2">
                  <HiOutlineCheckCircle className="w-4 h-4 text-emerald-400" />
                  Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {Array.isArray(reportResult?.recommendations) && reportResult.recommendations.map((rec, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-gray-300">
                      <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full mt-1.5 flex-shrink-0" />
                      <span>{rec}</span>
                    </div>
                  ))}
                  {(!Array.isArray(reportResult?.recommendations) || reportResult.recommendations.length === 0) && (
                    <p className="text-xs text-gray-500">No recommendations available</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gray-900/70 border-gray-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-white flex items-center gap-2">
                  <HiOutlineRocketLaunch className="w-4 h-4 text-indigo-400" />
                  Next Steps
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {Array.isArray(reportResult?.next_steps) && reportResult.next_steps.map((step, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-gray-300">
                      <span className="text-indigo-400 font-bold text-xs">{i + 1}.</span>
                      <span>{step}</span>
                    </div>
                  ))}
                  {(!Array.isArray(reportResult?.next_steps) || reportResult.next_steps.length === 0) && (
                    <p className="text-xs text-gray-500">No next steps available</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Main Page Component ───
export default function Page() {
  const [activeScreen, setActiveScreen] = useState<Screen>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sampleDataOn, setSampleDataOn] = useState(false)
  const [calendarPosts, setCalendarPosts] = useState<CalendarPost[]>([])
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const handleAddToCalendar = useCallback((post: CalendarPost) => {
    setCalendarPosts((prev) => [...prev, post])
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-gray-100">
        {/* Sidebar */}
        <Sidebar
          activeScreen={activeScreen}
          onNavigate={setActiveScreen}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        {/* Main Content */}
        <div className={`transition-all duration-300 ${sidebarCollapsed ? 'ml-16' : 'ml-60'}`}>
          {/* Top Header */}
          <header className="sticky top-0 z-30 bg-gray-950/80 backdrop-blur-xl border-b border-gray-800 px-6 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="lg:hidden">
                  <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="text-gray-400 hover:text-white">
                    <HiOutlineBars3 className="w-5 h-5" />
                  </button>
                </div>
                <h2 className="text-lg font-bold text-white tracking-tight">SocialPulse AI</h2>
                <div className="hidden md:flex items-center gap-2 ml-4">
                  <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-pink-500/10 border border-pink-500/20">
                    <FaInstagram className="w-3 h-3 text-pink-400" />
                    <span className="text-xs text-pink-400">Connected</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20">
                    <FaTiktok className="w-3 h-3 text-cyan-400" />
                    <span className="text-xs text-cyan-400">Connected</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {activeAgentId && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full">
                    <BiLoaderAlt className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                    <span className="text-xs text-indigo-400">
                      {AGENTS.find((a) => a.id === activeAgentId)?.name ?? 'Agent'} working...
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Label htmlFor="sample-toggle" className="text-xs text-gray-400 cursor-pointer">Sample Data</Label>
                  <Switch
                    id="sample-toggle"
                    checked={sampleDataOn}
                    onCheckedChange={setSampleDataOn}
                  />
                </div>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="p-6 max-w-[1400px]">
            {activeScreen === 'dashboard' && (
              <DashboardScreen onNavigate={setActiveScreen} calendarPosts={calendarPosts} sampleOn={sampleDataOn} />
            )}
            {activeScreen === 'content' && (
              <ContentStudioScreen
                onAddToCalendar={handleAddToCalendar}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            )}
            {activeScreen === 'calendar' && (
              <ContentCalendarScreen calendarPosts={calendarPosts} />
            )}
            {activeScreen === 'engagement' && (
              <EngagementScreen
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            )}
            {activeScreen === 'reports' && (
              <ReportsScreen
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            )}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
