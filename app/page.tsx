'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import {
  ROLES, TASK_TYPES, AI_MODELS, SYSTEM_PROMPTS,
  getTasksForRole, getRoleColor,
  type RoleId, type Role, type TaskType,
} from '@/lib/data'

// ─── TYPES ────────────────────────────────────────────────────────────────────
interface AttachedDoc {
  id: string
  name: string
  content: string
  size: number
  type: string
}

interface SearchResult {
  content: string
  citations: string[]
  query: string
  noKey?: boolean
  searchUrl?: string
  error?: string
}

interface HubSpotLog {
  contactEmail?: string
  contactName?: string
  company?: string
  summary?: string
}

// ─── EXTENDED TYPES ──────────────────────────────────────────────────────────
interface VoiceState {
  supported: boolean
  listening: boolean
  transcript: string
}

interface ZapierConfig {
  webhookUrl: string
  enabled: boolean
}

interface SessionSummary {
  text: string
  generatedAt: Date
  pushedToHubspot: boolean
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  taskType?: string
}

interface Session {
  id: string
  role: RoleId
  taskType: string
  label: string
  messages: Message[]
  createdAt: Date
  updatedAt?: Date
  attachedDocs?: AttachedDoc[]
  summary?: SessionSummary
  zapierFired?: boolean
}

// ─── ICONS (inline SVG) ───────────────────────────────────────────────────────
const Icons = {
  Send: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  Plus: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  Copy: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
    </svg>
  ),
  Trash: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
    </svg>
  ),
  Bolt: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  ChevronRight: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  X: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  Settings: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
    </svg>
  ),
  Download: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  Upload: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  Search: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
  Globe: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
    </svg>
  ),
  Link: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
    </svg>
  ),
  Check: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  Mic: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
    </svg>
  ),
  MicOff: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 005.12 2.12M15 9.34V4a3 3 0 00-5.94-.6"/><path d="M17 16.95A7 7 0 015 12v-2m14 0v2a7 7 0 01-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
    </svg>
  ),
  Zap: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  FileText: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  ),
  Save: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
    </svg>
  ),
  Hub: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/>
      <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
    </svg>
  ),
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function genId() { return Math.random().toString(36).slice(2, 9) }

function formatTime(d: Date) {
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

function roleVar(roleId: RoleId | null) {
  if (!roleId) return 'var(--neutral)'
  const map: Record<RoleId, string> = { es: 'var(--es)', taika: 'var(--taika)', apex: 'var(--apex)' }
  return map[roleId]
}

// ─── MARKDOWN RENDERER (lightweight) ─────────────────────────────────────────
function renderMarkdown(text: string): string {
  return text
    .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre style="background:#0A0C12;border:1px solid #1C2030;padding:14px;border-radius:4px;overflow-x:auto;margin:10px 0;font-size:12px;font-family:\'JetBrains Mono\',monospace;line-height:1.6"><code>$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code style="background:#0A0C12;padding:2px 6px;border-radius:3px;font-size:12px;font-family:\'JetBrains Mono\',monospace;border:1px solid #1C2030">$1</code>')
    .replace(/^### (.+)$/gm, '<h3 style="font-size:14px;font-weight:700;margin:16px 0 6px;letter-spacing:.5px;color:#E4E8F0">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 style="font-size:16px;font-weight:700;margin:20px 0 8px;letter-spacing:.5px;color:#E4E8F0">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 style="font-size:20px;font-weight:700;margin:20px 0 10px;letter-spacing:.5px;color:#E4E8F0">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#E4E8F0;font-weight:600">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^[-*] (.+)$/gm, '<li style="margin:4px 0;padding-left:4px">$1</li>')
    .replace(/(<li.*<\/li>\n?)+/g, '<ul style="margin:8px 0;padding-left:18px;list-style:none">$&</ul>')
    .replace(/<li/g, '<li style="list-style:none;position:relative;padding-left:16px" data-bullet="›"')
    .replace(/^(\d+)\. (.+)$/gm, '<li style="margin:4px 0">$2</li>')
    .replace(/\n\n/g, '</p><p style="margin:8px 0">')
    .replace(/^(?!<[h|u|p|l|c|p])/gm, '')
}

// ─── COMPONENTS ───────────────────────────────────────────────────────────────

// Role Selector Modal
function RoleSelectorModal({
  onSelect,
}: {
  onSelect: (role: Role, task: TaskType) => void
}) {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)
  const [selectedTask, setSelectedTask] = useState<TaskType | null>(null)

  const tasks = selectedRole ? getTasksForRole(selectedRole.id) : []

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(5,5,8,0.95)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 100, backdropFilter: 'blur(8px)',
    }}>
      <div className="grid-bg" style={{
        background: 'var(--surface)',
        border: '1px solid var(--border-bright)',
        width: '100%', maxWidth: 780,
        margin: '20px',
        maxHeight: '90vh',
        overflow: 'auto',
        animation: 'fadeIn 0.3s ease',
      }}>
        {/* Header */}
        <div style={{ padding: '32px 36px 24px', borderBottom: '1px solid var(--border)' }}>
          <div className="font-mono" style={{ fontSize: 10, letterSpacing: 3, color: 'var(--muted)', marginBottom: 8 }}>
            // NEW SESSION
          </div>
          <div className="font-display" style={{ fontSize: 36, letterSpacing: 1 }}>
            SELECT YOUR ROLE
          </div>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 6 }}>
            Define which hat you&apos;re wearing. This locks the AI routing, system prompts, and context for your entire session.
          </p>
        </div>

        <div style={{ padding: '28px 36px', display: 'grid', gap: 24 }}>
          {/* Role selection */}
          <div>
            <div className="font-mono" style={{ fontSize: 9, letterSpacing: 3, color: 'var(--muted)', marginBottom: 12, textTransform: 'uppercase' }}>
              01 — Choose Your Role
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {ROLES.map(role => (
                <button
                  key={role.id}
                  onClick={() => { setSelectedRole(role); setSelectedTask(null) }}
                  style={{
                    background: selectedRole?.id === role.id ? `rgba(${role.color === '#00BFFF' ? '0,191,255' : role.color === '#39D353' ? '57,211,83' : '255,107,53'}, 0.1)` : 'var(--card)',
                    border: `1px solid ${selectedRole?.id === role.id ? role.color : 'var(--border)'}`,
                    color: selectedRole?.id === role.id ? role.color : 'var(--text)',
                    padding: '16px 18px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s',
                  }}
                >
                  <div style={{ fontSize: 22, marginBottom: 6 }}>{role.icon}</div>
                  <div className="font-display" style={{ fontSize: 18, letterSpacing: 1, marginBottom: 4 }}>
                    {role.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.4 }}>{role.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Task selection */}
          {selectedRole && (
            <div className="animate-fade-in">
              <div className="font-mono" style={{ fontSize: 9, letterSpacing: 3, color: 'var(--muted)', marginBottom: 12, textTransform: 'uppercase' }}>
                02 — Select Task Type
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                {tasks.map(task => (
                  <button
                    key={task.id}
                    onClick={() => setSelectedTask(task)}
                    style={{
                      background: selectedTask?.id === task.id ? `rgba(${selectedRole.color === '#00BFFF' ? '0,191,255' : selectedRole.color === '#39D353' ? '57,211,83' : '255,107,53'}, 0.08)` : 'var(--bg)',
                      border: `1px solid ${selectedTask?.id === task.id ? selectedRole.color : 'var(--border)'}`,
                      color: 'var(--text)',
                      padding: '12px 14px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{task.label}</span>
                      <span className="font-mono" style={{
                        fontSize: 9, padding: '2px 6px',
                        background: task.complexity === 'deep' ? 'rgba(255,107,53,0.1)' : task.complexity === 'standard' ? 'rgba(0,191,255,0.1)' : 'rgba(57,211,83,0.1)',
                        color: task.complexity === 'deep' ? '#FF6B35' : task.complexity === 'standard' ? '#00BFFF' : '#39D353',
                        border: `1px solid ${task.complexity === 'deep' ? 'rgba(255,107,53,0.3)' : task.complexity === 'standard' ? 'rgba(0,191,255,0.3)' : 'rgba(57,211,83,0.3)'}`,
                      }}>
                        {task.complexity}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.4 }}>{task.description}</div>
                    <div style={{ marginTop: 8, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {[task.primaryAI, ...task.supportAIs.slice(0, 2)].map(ai => (
                        <span key={ai} className="font-mono" style={{
                          fontSize: 9, padding: '1px 6px',
                          background: 'var(--dim)', color: 'var(--muted)',
                          border: '1px solid var(--border)',
                        }}>{ai}</span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Launch */}
          {selectedRole && selectedTask && (
            <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
              <button
                onClick={() => onSelect(selectedRole, selectedTask)}
                style={{
                  background: selectedRole.color,
                  color: '#000',
                  border: 'none',
                  padding: '14px 32px',
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontSize: 18,
                  letterSpacing: 2,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  transition: 'opacity 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
              >
                LAUNCH SESSION <Icons.Bolt />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// AI Stack Panel
function AIStackPanel({ taskType }: { taskType: TaskType }) {
  const primary = AI_MODELS.find(m => m.id === taskType.primaryAI)
  const supports = AI_MODELS.filter(m => taskType.supportAIs.includes(m.id))

  return (
    <div style={{
      borderBottom: '1px solid var(--border)',
      padding: '12px 16px',
      background: 'var(--surface)',
    }}>
      <div className="font-mono" style={{ fontSize: 9, letterSpacing: 3, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase' }}>
        Active AI Stack
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        {primary && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: `${primary.color}15`,
            border: `1px solid ${primary.color}40`,
            padding: '4px 10px',
          }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: primary.color }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: primary.color }}>{primary.name}</span>
            <span className="font-mono" style={{ fontSize: 9, color: primary.color, opacity: 0.7 }}>PRIMARY</span>
          </div>
        )}
        {supports.length > 0 && (
          <>
            <span style={{ color: 'var(--dim)', fontSize: 12 }}>+</span>
            {supports.map(ai => (
              <div key={ai.id} style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: 'var(--card)',
                border: '1px solid var(--border)',
                padding: '4px 10px',
              }}>
                <div style={{ width: 5, height: 5, borderRadius: '50%', background: ai.color }} />
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>{ai.name}</span>
              </div>
            ))}
          </>
        )}
        {supports.filter(s => !s.runnable).length > 0 && (
          <span style={{ fontSize: 10, color: 'var(--dim)', marginLeft: 4 }}>
            ↑ external AIs — use in parallel
          </span>
        )}
      </div>
    </div>
  )
}

// Message Bubble
function MessageBubble({ msg, roleColor, onCopy }: { msg: Message; roleColor: string; onCopy: (text: string) => void }) {
  const isUser = msg.role === 'user'
  return (
    <div style={{
      display: 'flex',
      flexDirection: isUser ? 'row-reverse' : 'row',
      gap: 10,
      marginBottom: 20,
      animation: 'fadeIn 0.2s ease',
    }}>
      <div style={{
        width: 28, height: 28, flexShrink: 0,
        background: isUser ? roleColor : '#1C2030',
        border: `1px solid ${isUser ? roleColor : 'var(--border)'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: isUser ? 10 : 12,
        fontFamily: "'JetBrains Mono', monospace",
        color: isUser ? '#000' : 'var(--muted)',
        borderRadius: 2,
        fontWeight: 700,
        flexDirection: 'column',
      }}>
        {isUser ? 'JG' : 'AI'}
      </div>
      <div style={{ flex: 1, maxWidth: '85%' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5,
          justifyContent: isUser ? 'flex-end' : 'flex-start',
        }}>
          <span className="font-mono" style={{ fontSize: 9, color: 'var(--dim)' }}>
            {formatTime(msg.timestamp)}
          </span>
          {!isUser && (
            <button
              onClick={() => onCopy(msg.content)}
              style={{ background: 'none', border: 'none', color: 'var(--dim)', cursor: 'pointer', padding: 2, display: 'flex' }}
              title="Copy"
            >
              <Icons.Copy />
            </button>
          )}
        </div>
        <div style={{
          background: isUser ? `${roleColor}15` : 'var(--card)',
          border: `1px solid ${isUser ? `${roleColor}30` : 'var(--border)'}`,
          padding: '14px 18px',
          fontSize: 13,
          lineHeight: 1.7,
          color: 'var(--text)',
          borderRadius: '0 4px 4px 4px',
        }}>
          {isUser
            ? <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
            : <div dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }} />
          }
        </div>
      </div>
    </div>
  )
}

// Settings Drawer
function SettingsDrawer({
  apiKey, perplexityKey, hubspotKey, zapierUrl,
  onSave, onSavePerplexity, onSaveHubspot, onSaveZapier,
  onClose,
}: {
  apiKey: string
  perplexityKey: string
  hubspotKey: string
  zapierUrl: string
  onSave: (key: string) => void
  onSavePerplexity: (key: string) => void
  onSaveHubspot: (key: string) => void
  onSaveZapier: (url: string) => void
  onClose: () => void
}) {
  const [val, setVal] = useState(apiKey)
  const [localPerp, setLocalPerp] = useState(perplexityKey)
  const [localHub, setLocalHub] = useState(hubspotKey)
  const [localZap, setLocalZap] = useState(zapierUrl)
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(5,5,8,0.8)',
      display: 'flex', justifyContent: 'flex-end',
      zIndex: 50, backdropFilter: 'blur(4px)',
    }} onClick={onClose}>
      <div
        style={{
          background: 'var(--surface)',
          borderLeft: '1px solid var(--border-bright)',
          width: 360, padding: 28,
          animation: 'slide-in 0.2s ease',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div className="font-display" style={{ fontSize: 24, letterSpacing: 1 }}>SETTINGS</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
            <Icons.X />
          </button>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label className="font-mono" style={{ fontSize: 9, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>
            Anthropic API Key
          </label>
          <input
            type="password"
            value={val}
            onChange={e => setVal(e.target.value)}
            placeholder="sk-ant-..."
            style={{
              width: '100%', background: 'var(--card)',
              border: '1px solid var(--border-bright)',
              color: 'var(--text)', padding: '10px 12px',
              fontFamily: "'JetBrains Mono', monospace", fontSize: 12,
              outline: 'none',
            }}
          />
          <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6, lineHeight: 1.5 }}>
            Stored in browser localStorage only. Never sent to any server except Anthropic directly.
          </p>
        </div>

        <button
          onClick={() => { onSave(val); onSavePerplexity(localPerp); onSaveHubspot(localHub); onSaveZapier(localZap); onClose() }}
          style={{
            background: 'var(--active)', color: '#000',
            border: 'none', padding: '10px 24px',
            fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, letterSpacing: 2,
            cursor: 'pointer', width: '100%',
          }}
        >
          SAVE ALL KEYS
        </button>

        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
          <label className="font-mono" style={{ fontSize: 9, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>
            Perplexity API Key
          </label>
          <input
            type="password"
            value={localPerp}
            onChange={e => setLocalPerp(e.target.value)}
            placeholder="pplx-..."
            style={{
              width: '100%', background: 'var(--card)',
              border: '1px solid var(--border-bright)',
              color: 'var(--text)', padding: '10px 12px',
              fontFamily: "'JetBrains Mono', monospace", fontSize: 12, outline: 'none',
            }}
          />
          <p style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>
            Powers live web search. Get key at perplexity.ai/settings/api
          </p>
        </div>

        <div style={{ marginTop: 16 }}>
          <label className="font-mono" style={{ fontSize: 9, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>
            HubSpot Private App Token
          </label>
          <input
            type="password"
            value={localHub}
            onChange={e => setLocalHub(e.target.value)}
            placeholder="pat-na1-..."
            style={{
              width: '100%', background: 'var(--card)',
              border: '1px solid var(--border-bright)',
              color: 'var(--text)', padding: '10px 12px',
              fontFamily: "'JetBrains Mono', monospace", fontSize: 12, outline: 'none',
            }}
          />
          <p style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>
            Logs BD sessions to CRM. Create Private App in HubSpot Settings → Integrations.
          </p>
        </div>

        <div style={{ marginTop: 16 }}>
          <label className="font-mono" style={{ fontSize: 9, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>
            Zapier Webhook URL
          </label>
          <input
            type="text"
            value={localZap}
            onChange={e => setLocalZap(e.target.value)}
            placeholder="https://hooks.zapier.com/hooks/catch/..."
            style={{
              width: '100%', background: 'var(--card)',
              border: '1px solid var(--border-bright)',
              color: 'var(--text)', padding: '10px 12px',
              fontFamily: "'JetBrains Mono', monospace", fontSize: 11, outline: 'none',
            }}
          />
          <p style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4, lineHeight: 1.5 }}>
            Fires on session close with full payload. Create a Webhooks Zap at zapier.com.
            Connect to: HubSpot Deal, Slack, Notion, Google Sheets, or any app.
          </p>
        </div>

        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
          <div className="font-mono" style={{ fontSize: 9, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 8 }}>
            Vercel Env Vars
          </div>
          <p style={{ fontSize: 10, color: 'var(--muted)', lineHeight: 2 }}>
            <code style={{ background: 'var(--card)', padding: '1px 4px', fontSize: 10 }}>ANTHROPIC_API_KEY</code><br/>
            <code style={{ background: 'var(--card)', padding: '1px 4px', fontSize: 10 }}>PERPLEXITY_API_KEY</code><br/>
            <code style={{ background: 'var(--card)', padding: '1px 4px', fontSize: 10 }}>HUBSPOT_API_KEY</code><br/>
            <code style={{ background: 'var(--card)', padding: '1px 4px', fontSize: 10 }}>ZAPIER_WEBHOOK_URL</code>
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── DOCUMENT UPLOAD PANEL ───────────────────────────────────────────────────
function DocUploadPanel({
  docs,
  onAdd,
  onRemove,
  roleColor,
}: {
  docs: AttachedDoc[]
  onAdd: (doc: AttachedDoc) => void
  onRemove: (id: string) => void
  roleColor: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const processFile = async (file: File) => {
    setLoading(true)
    try {
      let text = ''
      if (file.type === 'text/plain' || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
        text = await file.text()
      } else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        // PDF: basic text extraction via ArrayBuffer
        text = await new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onload = () => {
            const bytes = new Uint8Array(reader.result as ArrayBuffer)
            // Extract ASCII printable text runs from PDF binary
            let extracted = ''
            let run = ''
            for (let i = 0; i < bytes.length; i++) {
              const c = bytes[i]
              if (c >= 32 && c <= 126) {
                run += String.fromCharCode(c)
              } else {
                if (run.length > 3) extracted += run + ' '
                run = ''
              }
            }
            resolve('[PDF: ' + file.name + ']\n' + extracted.slice(0, 40000))
          }
          reader.readAsArrayBuffer(file)
        })
      } else {
        // Try reading as text for any other format
        text = await file.text().catch(() => `[Binary file: ${file.name} — paste content manually]`)
      }
      
      onAdd({
        id: genId(),
        name: file.name,
        content: text.slice(0, 50000), // cap at 50k chars
        size: file.size,
        type: file.type || 'text/plain',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  return (
    <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div className="font-mono" style={{ fontSize: 9, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase' }}>
          Context Documents ({docs.length})
        </div>
        <button
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          style={{
            background: 'var(--card)', border: `1px solid ${roleColor}40`,
            color: roleColor, padding: '4px 10px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 5, fontSize: 11,
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          {loading ? '...' : <><Icons.Upload />&nbsp;Attach</>}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.md,.pdf,.csv,.json,.doc,.docx"
          style={{ display: 'none' }}
          onChange={e => e.target.files?.[0] && processFile(e.target.files[0])}
        />
      </div>

      {docs.length === 0 ? (
        <div
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          style={{
            border: `1px dashed ${dragOver ? roleColor : 'var(--border)'}`,
            padding: '10px', textAlign: 'center', fontSize: 11, color: 'var(--dim)',
            transition: 'border-color 0.2s', cursor: 'pointer',
          }}
          onClick={() => inputRef.current?.click()}
        >
          Drop RFP, contract, or any document — injected as context
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {docs.map(doc => (
            <div key={doc.id} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'var(--card)', border: '1px solid var(--border)',
              padding: '4px 8px 4px 10px', fontSize: 11,
            }}>
              <span style={{ color: roleColor, fontSize: 10 }}>●</span>
              <span style={{ color: 'var(--text)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {doc.name}
              </span>
              <span style={{ color: 'var(--dim)', fontSize: 9, fontFamily: "JetBrains Mono,monospace" }}>
                {(doc.size / 1024).toFixed(0)}k
              </span>
              <button
                onClick={() => onRemove(doc.id)}
                style={{ background: 'none', border: 'none', color: 'var(--dim)', cursor: 'pointer', padding: 1, display: 'flex', lineHeight: 1 }}
              >
                <Icons.X />
              </button>
            </div>
          ))}
          <div
            onDrop={handleDrop}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            style={{
              padding: '4px 10px', border: `1px dashed ${dragOver ? roleColor : 'var(--border)'}`,
              fontSize: 11, color: 'var(--dim)', cursor: 'pointer',
            }}
            onClick={() => inputRef.current?.click()}
          >
            + Add
          </div>
        </div>
      )}
    </div>
  )
}

// ─── SEARCH PANEL ─────────────────────────────────────────────────────────────
function SearchPanel({
  roleColor,
  perplexityKey,
  onInjectResult,
  onClose,
}: {
  roleColor: string
  perplexityKey: string
  onInjectResult: (text: string) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<SearchResult | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSearch = async () => {
    if (!query.trim()) return
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(perplexityKey ? { 'x-perplexity-key': perplexityKey } : {}),
        },
        body: JSON.stringify({ query: query.trim() }),
      })
      const data = await res.json()
      setResult(data)
    } catch (e) {
      setResult({ content: 'Search failed. Check your Perplexity API key in Settings.', citations: [], query })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(5,5,8,0.85)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 60, backdropFilter: 'blur(6px)',
    }} onClick={onClose}>
      <div
        style={{
          background: 'var(--surface)', border: '1px solid var(--border-bright)',
          width: '100%', maxWidth: 680, margin: 20,
          maxHeight: '85vh', display: 'flex', flexDirection: 'column',
          animation: 'fadeIn 0.25s ease',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <Icons.Globe />
          <div className="font-display" style={{ fontSize: 20, letterSpacing: 1, flex: 1 }}>INTEL SEARCH</div>
          <span className="font-mono" style={{ fontSize: 9, color: 'var(--muted)', marginRight: 8 }}>
            {perplexityKey ? 'PERPLEXITY LIVE' : 'NO KEY — LINK MODE'}
          </span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
            <Icons.X />
          </button>
        </div>

        {/* Search input */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 8 }}>
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Search: SOSi contract awards 2025, Nevada LEP population data, CFR 268 treatment standards..."
            style={{
              flex: 1, background: 'var(--card)', border: '1px solid var(--border-bright)',
              color: 'var(--text)', padding: '10px 14px', fontSize: 13,
              fontFamily: "'DM Sans', sans-serif", outline: 'none',
            }}
          />
          <button
            onClick={handleSearch}
            disabled={loading || !query.trim()}
            style={{
              background: loading || !query.trim() ? 'var(--dim)' : roleColor,
              color: '#000', border: 'none', padding: '0 20px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6, fontSize: 12,
              fontFamily: "'Bebas Neue', sans-serif", letterSpacing: 1.5,
            }}
          >
            {loading
              ? <div style={{ width: 14, height: 14, border: '2px solid #666', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" />
              : <><Icons.Search />&nbsp;SEARCH</>
            }
          </button>
        </div>

        {/* Results */}
        <div className="scroll-y" style={{ flex: 1, padding: '16px 20px' }}>
          {!result && !loading && (
            <div style={{ color: 'var(--dim)', fontSize: 12, lineHeight: 1.7, fontFamily: "JetBrains Mono,monospace" }}>
              <p>Search examples:</p>
              <p style={{ marginTop: 6, color: 'var(--muted)' }}>· SOSi federal language services contracts 2025</p>
              <p style={{ color: 'var(--muted)' }}>· Nevada Clark County LEP population census data</p>
              <p style={{ color: 'var(--muted)' }}>· EPA RCRA mixed waste treatment standards update</p>
              <p style={{ color: 'var(--muted)' }}>· SAM.gov translation interpretation RFPs open</p>
            </div>
          )}
          {result && result.noKey && (
            <div>
              <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>
                No Perplexity key — search in browser or add key in Settings for live AI results.
              </p>
              <a
                href={result.searchUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  background: '#7C3AED', color: '#fff', padding: '10px 18px',
                  textDecoration: 'none', fontSize: 13, fontFamily: "'Bebas Neue', sans-serif",
                  letterSpacing: 1.5,
                }}
              >
                <Icons.Globe /> OPEN IN PERPLEXITY
              </a>
            </div>
          )}
          {result && !result.noKey && result.content && (
            <div>
              <div style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text)', whiteSpace: 'pre-wrap', marginBottom: 16 }}>
                {result.content}
              </div>
              {result.citations?.length > 0 && (
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginBottom: 12 }}>
                  <div className="font-mono" style={{ fontSize: 9, color: 'var(--muted)', letterSpacing: 2, marginBottom: 8 }}>SOURCES</div>
                  {result.citations.map((c, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <Icons.Link />
                      <a href={c} target="_blank" rel="noopener noreferrer"
                        style={{ fontSize: 11, color: roleColor, textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c}
                      </a>
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={() => {
                  const injectText = `## Web Research Results\n**Query:** ${result.query}\n\n${result.content}${result.citations?.length > 0 ? '\n\n**Sources:**\n' + result.citations.map((c, i) => `${i + 1}. ${c}`).join('\n') : ''}`
                  onInjectResult(injectText)
                  onClose()
                }}
                style={{
                  background: roleColor, color: '#000', border: 'none',
                  padding: '10px 20px', cursor: 'pointer',
                  fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, letterSpacing: 1.5,
                  display: 'flex', alignItems: 'center', gap: 8,
                }}
              >
                <Icons.Check /> INJECT INTO CHAT
              </button>
            </div>
          )}
          {result && result.error && (
            <p style={{ color: '#f87171', fontSize: 13 }}>Error: {(result as {error?: string}).error}</p>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── HUBSPOT LOG MODAL ────────────────────────────────────────────────────────
function HubSpotModal({
  session,
  hubspotKey,
  onClose,
}: {
  session: Session
  hubspotKey: string
  onClose: () => void
}) {
  const [form, setForm] = useState<HubSpotLog>({})
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async () => {
    setLoading(true)
    setResult(null)
    setError(null)
    try {
      // Auto-generate summary from last few messages
      const recentMsgs = session.messages.slice(-6)
      const autoSummary = form.summary || recentMsgs
        .map(m => `${m.role === 'user' ? 'Jake' : 'AI'}: ${m.content.slice(0, 200)}`)
        .join('\n')

      const res = await fetch('/api/hubspot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(hubspotKey ? { 'x-hubspot-key': hubspotKey } : {}),
        },
        body: JSON.stringify({
          ...form,
          summary: autoSummary,
          sessionLabel: session.label,
          roleId: session.role,
          taskType: session.taskType,
          messages: session.messages.slice(-8).map(m => ({ role: m.role, content: m.content })),
        }),
      })
      const data = await res.json()
      if (data.success) {
        setResult(data.message)
      } else if (data.noKey) {
        setError('No HubSpot API key configured. Add it in Settings.')
      } else {
        setError(data.error || 'Log failed')
      }
    } catch (e) {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(5,5,8,0.85)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 60, backdropFilter: 'blur(6px)',
    }} onClick={onClose}>
      <div
        style={{
          background: 'var(--surface)', border: '1px solid var(--border-bright)',
          width: '100%', maxWidth: 500, margin: 20,
          animation: 'fadeIn 0.25s ease',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <Icons.Hub />
          <div className="font-display" style={{ fontSize: 20, letterSpacing: 1, flex: 1 }}>LOG TO HUBSPOT</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
            <Icons.X />
          </button>
        </div>

        <div style={{ padding: '20px' }}>
          {result ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#39D353', marginBottom: 12 }}>
                <Icons.Check /> <span style={{ fontWeight: 600 }}>Logged Successfully</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>{result}</p>
              <button onClick={onClose} style={{ marginTop: 16, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)', padding: '8px 20px', cursor: 'pointer', fontSize: 12 }}>
                Close
              </button>
            </div>
          ) : (
            <>
              <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 16, lineHeight: 1.5 }}>
                Log this session as a HubSpot note. Optionally link to a contact.
              </p>
              
              {[
                { label: 'Contact Email (optional)', key: 'contactEmail', placeholder: 'jane.doe@agency.gov' },
                { label: 'Contact Name (optional)', key: 'contactName', placeholder: 'Jane Doe' },
                { label: 'Company / Agency (optional)', key: 'company', placeholder: 'Nevada DETR' },
              ].map(({ label, key, placeholder }) => (
                <div key={key} style={{ marginBottom: 12 }}>
                  <label className="font-mono" style={{ fontSize: 9, letterSpacing: 2, color: 'var(--muted)', display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>
                    {label}
                  </label>
                  <input
                    value={(form as Record<string, string>)[key] || ''}
                    onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))}
                    placeholder={placeholder}
                    style={{
                      width: '100%', background: 'var(--card)', border: '1px solid var(--border-bright)',
                      color: 'var(--text)', padding: '8px 12px', fontSize: 12,
                      fontFamily: "'DM Sans', sans-serif", outline: 'none',
                    }}
                  />
                </div>
              ))}

              <div style={{ marginBottom: 16 }}>
                <label className="font-mono" style={{ fontSize: 9, letterSpacing: 2, color: 'var(--muted)', display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>
                  Session Summary (optional — auto-generated if blank)
                </label>
                <textarea
                  value={form.summary || ''}
                  onChange={e => setForm(prev => ({ ...prev, summary: e.target.value }))}
                  placeholder="Key outcomes, next steps, decisions made..."
                  rows={3}
                  style={{
                    width: '100%', background: 'var(--card)', border: '1px solid var(--border-bright)',
                    color: 'var(--text)', padding: '8px 12px', fontSize: 12, resize: 'vertical',
                    fontFamily: "'DM Sans', sans-serif", outline: 'none',
                  }}
                />
              </div>

              {error && <p style={{ color: '#f87171', fontSize: 12, marginBottom: 12 }}>{error}</p>}

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  style={{
                    background: loading ? 'var(--dim)' : '#FF7A59',
                    color: '#000', border: 'none', padding: '10px 24px', cursor: loading ? 'not-allowed' : 'pointer',
                    fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, letterSpacing: 1.5,
                    display: 'flex', alignItems: 'center', gap: 8,
                  }}
                >
                  {loading
                    ? <div style={{ width: 14, height: 14, border: '2px solid #666', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" />
                    : <><Icons.Hub /> LOG SESSION</>
                  }
                </button>
                <button onClick={onClose} style={{ background: 'none', border: '1px solid var(--border)', color: 'var(--muted)', padding: '10px 20px', cursor: 'pointer', fontSize: 12 }}>
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function Home() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [showRoleModal, setShowRoleModal] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [showHubSpot, setShowHubSpot] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [perplexityKey, setPerplexityKey] = useState('')
  const [hubspotKey, setHubspotKey] = useState('')
  const [zapierUrl, setZapierUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [persistStatus, setPersistStatus] = useState<'saved' | 'saving' | null>(null)
  // Voice input state
  const [voice, setVoice] = useState<VoiceState>({ supported: false, listening: false, transcript: '' })
  const recognitionRef = useRef<{ start: () => void; stop: () => void; abort: () => void } | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const streamingRef = useRef(false)

  const activeSession = sessions.find(s => s.id === activeSessionId) ?? null
  const activeRole = activeSession ? ROLES.find(r => r.id === activeSession.role) : null
  const activeTask = activeSession ? TASK_TYPES.find(t => t.id === activeSession.taskType) : null

  // ─── INIT: Load keys + restore persisted sessions ─────────────────────────
  useEffect(() => {
    // API keys
    setApiKey(localStorage.getItem('maximus-api-key') || '')
    setPerplexityKey(localStorage.getItem('maximus-perplexity-key') || '')
    setHubspotKey(localStorage.getItem('maximus-hubspot-key') || '')
    setZapierUrl(localStorage.getItem('maximus-zapier-url') || '')

    // Restore sessions from localStorage
    try {
      const raw = localStorage.getItem('maximus-sessions')
      if (raw) {
        const parsed = JSON.parse(raw) as Session[]
        // Rehydrate Date objects
        const hydrated = parsed.map(s => ({
          ...s,
          createdAt: new Date(s.createdAt),
          updatedAt: s.updatedAt ? new Date(s.updatedAt) : undefined,
          messages: s.messages.map(m => ({ ...m, timestamp: new Date(m.timestamp) })),
          summary: s.summary ? { ...s.summary, generatedAt: new Date(s.summary.generatedAt) } : undefined,
        }))
        setSessions(hydrated)
        setShowRoleModal(hydrated.length === 0)
        if (hydrated.length > 0) setActiveSessionId(hydrated[0].id)
      }
    } catch (_) {
      // corrupt storage — start fresh
      localStorage.removeItem('maximus-sessions')
    }

    // Voice support detection
    const SR = (window as typeof window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition
      || (window as typeof window & { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    if (SR) {
      setVoice(v => ({ ...v, supported: true }))
      const recognition = new (SR as new () => {
        continuous: boolean; interimResults: boolean; lang: string
        onresult: ((e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void) | null
        onend: (() => void) | null
        onerror: (() => void) | null
        start: () => void; stop: () => void; abort: () => void
      })()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'en-US'
      recognition.onresult = (e) => {
        let final = ''
        let interim = ''
        for (let i = 0; i < Object.keys(e.results).length; i++) {
          const r = e.results[i]
          if (r[0]) {
            const t = r[0].transcript
            // Check if final (result is final when it has isFinal property)
            const isFinal = (r as unknown as { isFinal?: boolean }).isFinal
            if (isFinal) final += t
            else interim += t
          }
        }
        const text = final || interim
        setVoice(v => ({ ...v, transcript: text }))
        if (final) setInput(prev => prev + (prev ? ' ' : '') + final.trim())
      }
      recognition.onend = () => setVoice(v => ({ ...v, listening: false }))
      recognition.onerror = () => setVoice(v => ({ ...v, listening: false }))
      recognitionRef.current = recognition
    }
  }, [])

  // ─── AUTO-PERSIST sessions on every change ────────────────────────────────
  useEffect(() => {
    if (sessions.length === 0) return
    setPersistStatus('saving')
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('maximus-sessions', JSON.stringify(sessions))
        setPersistStatus('saved')
        setTimeout(() => setPersistStatus(null), 1200)
      } catch (_) {
        setPersistStatus(null)
      }
    }, 600)
    return () => clearTimeout(timer)
  }, [sessions])

  const saveApiKey = (key: string) => {
    setApiKey(key)
    localStorage.setItem('maximus-api-key', key)
  }
  const savePerplexityKey = (key: string) => {
    setPerplexityKey(key)
    localStorage.setItem('maximus-perplexity-key', key)
  }
  const saveHubspotKey = (key: string) => {
    setHubspotKey(key)
    localStorage.setItem('maximus-hubspot-key', key)
  }
  const saveZapierUrl = (url: string) => {
    setZapierUrl(url)
    localStorage.setItem('maximus-zapier-url', url)
  }

  // ─── VOICE TOGGLE ────────────────────────────────────────────────────────
  const toggleVoice = useCallback(() => {
    if (!recognitionRef.current) return
    if (voice.listening) {
      recognitionRef.current.stop()
      setVoice(v => ({ ...v, listening: false, transcript: '' }))
    } else {
      setVoice(v => ({ ...v, listening: true, transcript: '' }))
      recognitionRef.current.start()
    }
  }, [voice.listening])

  // ─── AUTO-SUMMARIZE SESSION ──────────────────────────────────────────────
  const handleSummarize = useCallback(async (sessionToSummarize?: Session) => {
    const target = sessionToSummarize ?? activeSession
    if (!target || target.messages.length < 2) return
    setIsSummarizing(true)
    try {
      const transcript = target.messages
        .map(m => `${m.role === 'user' ? 'Jake' : 'AI'}: ${m.content.slice(0, 600)}`)
        .join('\n')
      const summaryPrompt = `You are a concise executive summarizer. Given this conversation transcript from MAXIMUS (role: ${target.role}, task: ${target.taskType}), produce a structured summary with: 1) Key Decisions Made, 2) Action Items (owner + deadline if mentioned), 3) Next Steps, 4) Critical Information. Keep it under 300 words. Be direct and specific.`
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { 'x-api-key': apiKey } : {}),
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Summarize this session:\n\n' + transcript }],
          systemPrompt: summaryPrompt,
        }),
      })
      if (!res.ok) throw new Error('Summary generation failed')
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let summaryText = ''
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        summaryText += decoder.decode(value, { stream: true })
      }
      const summary: SessionSummary = {
        text: summaryText,
        generatedAt: new Date(),
        pushedToHubspot: false,
      }
      setSessions((prev: Session[]) => prev.map((s: Session) =>
        s.id === target.id ? { ...s, summary } : s
      ))
      return summaryText
    } finally {
      setIsSummarizing(false)
    }
  }, [activeSession, apiKey])

  // ─── ZAPIER WEBHOOK FIRE ─────────────────────────────────────────────────
  const fireZapier = useCallback(async (session: Session, summaryText?: string) => {
    if (!zapierUrl || session.zapierFired) return
    try {
      const role = ROLES.find(r => r.id === session.role)
      const task = TASK_TYPES.find(t => t.id === session.taskType)
      const payload = {
        event: 'apex_session_ended',
        timestamp: new Date().toISOString(),
        session: {
          id: session.id,
          label: session.label,
          role: role?.full ?? session.role,
          taskType: task?.label ?? session.taskType,
          messageCount: session.messages.length,
          createdAt: session.createdAt,
          durationMinutes: session.updatedAt
            ? Math.round((new Date(session.updatedAt).getTime() - new Date(session.createdAt).getTime()) / 60000)
            : null,
        },
        summary: summaryText ?? session.summary?.text ?? '',
        lastMessages: session.messages.slice(-4).map(m => ({
          role: m.role,
          preview: m.content.slice(0, 300),
        })),
        meta: {
          source: 'MAXIMUS',
          version: 'v3',
        },
      }
      await fetch(zapierUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        mode: 'no-cors', // Zapier webhooks are CORS-restricted
      })
      setSessions((prev: Session[]) => prev.map((s: Session) =>
        s.id === session.id ? { ...s, zapierFired: true } : s
      ))
    } catch (_) { /* silent fail — webhook is best-effort */ }
  }, [zapierUrl])

  // ─── SESSION CLOSE HANDLER (summarize + zapier) ───────────────────────────
  const handleCloseSession = useCallback(async (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId)
    if (!session || session.messages.length < 2) {
      setSessions(prev => prev.filter(s => s.id !== sessionId))
      setActiveSessionId(sessions.filter(s => s.id !== sessionId)[0]?.id ?? null)
      return
    }
    // Auto-summarize then fire zapier
    let summaryText: string | undefined
    try {
      summaryText = await handleSummarize(session)
    } catch (_) {}
    if (zapierUrl) await fireZapier(session, summaryText)
    setSessions(prev => prev.filter(s => s.id !== sessionId))
    const remaining = sessions.filter(s => s.id !== sessionId)
    setActiveSessionId(remaining[0]?.id ?? null)
    if (remaining.length === 0) setShowRoleModal(true)
  }, [sessions, handleSummarize, fireZapier, zapierUrl])

  // Doc management
  const handleAddDoc = (doc: AttachedDoc) => {
    if (!activeSession) return
    setSessions((prev: Session[]) => prev.map((s: Session) =>
      s.id === activeSession.id
        ? { ...s, attachedDocs: [...(s.attachedDocs ?? []), doc] }
        : s
    ))
  }

  const handleRemoveDoc = (docId: string) => {
    if (!activeSession) return
    setSessions((prev: Session[]) => prev.map((s: Session) =>
      s.id === activeSession.id
        ? { ...s, attachedDocs: (s.attachedDocs ?? []).filter((d: AttachedDoc) => d.id !== docId) }
        : s
    ))
  }

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeSession?.messages])

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px'
  }, [input])

  const handleNewSession = useCallback((role: Role, task: TaskType) => {
    const session: Session = {
      id: genId(),
      role: role.id,
      taskType: task.id,
      label: `${role.name} · ${task.label}`,
      messages: [],
      createdAt: new Date(),
    }
    setSessions(prev => [session, ...prev])
    setActiveSessionId(session.id)
    setShowRoleModal(false)
  }, [])

  const handleSend = useCallback(async () => {
    if (!input.trim() || isStreaming || !activeSession) return

    const userMsg: Message = {
      id: genId(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    }

    const assistantMsgId = genId()
    const assistantMsg: Message = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      taskType: activeSession.taskType,
    }

    setSessions(prev => prev.map(s =>
      s.id === activeSession.id
        ? { ...s, messages: [...s.messages, userMsg, assistantMsg], updatedAt: new Date() }
        : s
    ))
    setInput('')
    setIsStreaming(true)
    streamingRef.current = true

    try {
      const basePrompt = SYSTEM_PROMPTS[activeTask?.systemPromptKey ?? 'general'] ?? SYSTEM_PROMPTS.general
      const docs = activeSession.attachedDocs ?? []
      const docContext = docs.length > 0
        ? '\n\n---\nATTACHED DOCUMENTS:\n' + docs.map(d =>
            `[Document: ${d.name}]\n${d.content.slice(0, 15000)}`
          ).join('\n\n---\n')
        : ''
      const systemPrompt = basePrompt + docContext
      const history = activeSession.messages.map(m => ({ role: m.role, content: m.content }))
      const messages = [...history, { role: 'user' as const, content: userMsg.content }]

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { 'x-api-key': apiKey } : {}),
        },
        body: JSON.stringify({ messages, systemPrompt }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'API error')
      }

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''

      while (streamingRef.current) {
        const { value, done } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        accumulated += chunk

        setSessions(prev => prev.map(s =>
          s.id === activeSession.id
            ? {
                ...s,
                messages: s.messages.map(m =>
                  m.id === assistantMsgId ? { ...m, content: accumulated } : m
                ),
              }
            : s
        ))
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      setSessions(prev => prev.map(s =>
        s.id === activeSession.id
          ? {
              ...s,
              messages: s.messages.map(m =>
                m.id === assistantMsgId
                  ? { ...m, content: `**Error:** ${msg}\n\nCheck your API key in Settings or ensure ANTHROPIC_API_KEY is set in Vercel environment variables.` }
                  : m
              ),
            }
          : s
      ))
    } finally {
      setIsStreaming(false)
      streamingRef.current = false
    }
  }, [input, isStreaming, activeSession, activeTask, apiKey])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleExport = () => {
    if (!activeSession) return
    const txt = activeSession.messages
      .map(m => `[${m.role.toUpperCase()} — ${formatTime(m.timestamp)}]\n${m.content}`)
      .join('\n\n---\n\n')
    const blob = new Blob([txt], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `apex-${activeSession.label.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-${Date.now()}.txt`
    a.click()
  }

  const roleColor = activeRole ? roleVar(activeRole.id) : 'var(--neutral)'

  return (
    <main data-role={activeRole?.id ?? ''} style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>

      {/* ── SIDEBAR ── */}
      <aside style={{
        width: 240, flexShrink: 0,
        background: 'var(--surface)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Logo */}
        <div style={{
          padding: '20px 16px 16px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <div className="font-display" style={{
              fontSize: 22, letterSpacing: 2,
              color: roleColor,
              transition: 'color 0.3s',
            }}>MAXIMUS</div>
            <div className="font-mono" style={{ fontSize: 9, color: 'var(--dim)', letterSpacing: 2 }}>
              SUPERHUMAN STACK
            </div>
          </div>
          <button
            onClick={() => setShowSettings(true)}
            style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: 4 }}
          >
            <Icons.Settings />
          </button>
        </div>

        {/* New session button */}
        <div style={{ padding: '12px 12px 8px' }}>
          <button
            onClick={() => setShowRoleModal(true)}
            style={{
              width: '100%',
              background: 'var(--card)',
              border: `1px solid var(--border-bright)`,
              color: 'var(--text)',
              padding: '10px 14px',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 8,
              fontSize: 13, fontWeight: 500,
              transition: 'border-color 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--active)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-bright)'}
          >
            <Icons.Plus />
            New Session
          </button>
        </div>

        {/* Session list */}
        <div className="scroll-y" style={{ flex: 1, padding: '0 8px 12px' }}>
          {sessions.length === 0 && (
            <div style={{ padding: '20px 8px', fontSize: 11, color: 'var(--dim)', textAlign: 'center', lineHeight: 1.6 }}>
              No sessions yet.<br />Start by selecting a role.
            </div>
          )}
          {sessions.map(session => {
            const role = ROLES.find(r => r.id === session.role)
            const isActive = session.id === activeSessionId
            return (
              <button
                key={session.id}
                onClick={() => setActiveSessionId(session.id)}
                style={{
                  width: '100%',
                  background: isActive ? 'var(--card)' : 'transparent',
                  border: `1px solid ${isActive ? ((role?.color ?? '#888') + '40') : 'transparent'}`,
                  color: 'var(--text)',
                  padding: '10px 12px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  marginBottom: 2,
                  borderRadius: 2,
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--card)' }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                  <div style={{
                    width: 5, height: 5, borderRadius: '50%',
                    background: role?.color ?? 'var(--muted)',
                    flexShrink: 0,
                  }} />
                  <span className="font-mono" style={{ fontSize: 9, color: role?.color ?? 'var(--muted)', letterSpacing: 1 }}>
                    {role?.name}
                  </span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: isActive ? 'var(--text)' : 'var(--muted)' }}>
                  {TASK_TYPES.find(t => t.id === session.taskType)?.label ?? session.label}
                </div>
                <div className="font-mono" style={{ fontSize: 9, color: 'var(--dim)', marginTop: 2 }}>
                  {session.messages.length} msg · {session.createdAt.toLocaleDateString()}
                </div>
              </button>
            )
          })}
        </div>

        {/* Role legend */}
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 5 }}>
          {ROLES.map(r => (
            <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: r.color }} />
              <span style={{ fontSize: 11, color: 'var(--muted)' }}>{r.name}</span>
            </div>
          ))}
        </div>
      </aside>

      {/* ── MAIN AREA ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

        {/* Top bar */}
        <div style={{
          height: 52,
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 20px',
          background: 'var(--surface)',
          flexShrink: 0,
        }}>
          {activeSession && activeRole ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: activeRole.color,
                boxShadow: `0 0 8px ${activeRole.color}`,
              }} />
              <span className="font-display" style={{ fontSize: 18, letterSpacing: 1, color: activeRole.color }}>
                Conquer Your Work
              </span>
              <span style={{ color: 'var(--dim)', fontSize: 14 }}>·</span>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                {activeTask?.label}
              </span>
              <span className="font-mono" style={{
                fontSize: 9, padding: '2px 7px',
                background: 'var(--dim)', color: 'var(--muted)', border: '1px solid var(--border)',
              }}>
                {activeTask?.complexity}
              </span>
            </div>
          ) : (
            <div className="font-display" style={{ fontSize: 18, letterSpacing: 1, color: 'var(--dim)' }}>
              NO ACTIVE SESSION
            </div>
          )}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {copied && (
              <span className="font-mono" style={{ fontSize: 10, color: 'var(--taika)', animation: 'fadeIn 0.2s' }}>
                Copied!
              </span>
            )}
            {activeSession && (
              <button
                onClick={() => setShowSearch(true)}
                title="Web Intelligence Search"
                style={{
                  background: 'var(--card)', border: '1px solid var(--border)',
                  color: perplexityKey ? '#A78BFA' : 'var(--muted)',
                  padding: '6px 10px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 5, fontSize: 11,
                  borderColor: perplexityKey ? 'rgba(167,139,250,0.3)' : 'var(--border)',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#A78BFA'; e.currentTarget.style.color = '#A78BFA' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = perplexityKey ? 'rgba(167,139,250,0.3)' : 'var(--border)'; e.currentTarget.style.color = perplexityKey ? '#A78BFA' : 'var(--muted)' }}
              >
                <Icons.Globe /> Intel
              </button>
            )}
            {activeSession && activeSession.role === 'taika' && (
              <button
                onClick={() => setShowHubSpot(true)}
                title="Log to HubSpot CRM"
                style={{
                  background: 'var(--card)', border: '1px solid var(--border)',
                  color: hubspotKey ? '#FF7A59' : 'var(--muted)',
                  padding: '6px 10px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 5, fontSize: 11,
                  borderColor: hubspotKey ? 'rgba(255,122,89,0.3)' : 'var(--border)',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#FF7A59'; e.currentTarget.style.color = '#FF7A59' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = hubspotKey ? 'rgba(255,122,89,0.3)' : 'var(--border)'; e.currentTarget.style.color = hubspotKey ? '#FF7A59' : 'var(--muted)' }}
              >
                <Icons.Hub /> HubSpot
              </button>
            )}
            {activeSession && activeSession.messages.length >= 2 && (
              <button
                onClick={() => { handleSummarize(); setShowSummary(true) }}
                disabled={isSummarizing}
                title="Auto-summarize session"
                style={{
                  background: 'var(--card)', border: '1px solid var(--border)',
                  color: isSummarizing ? 'var(--muted)' : '#FBBC04',
                  padding: '6px 10px', cursor: isSummarizing ? 'wait' : 'pointer',
                  display: 'flex', alignItems: 'center', gap: 5, fontSize: 11,
                  borderColor: isSummarizing ? 'var(--border)' : 'rgba(251,188,4,0.3)',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => { if (!isSummarizing) { e.currentTarget.style.borderColor = '#FBBC04'; e.currentTarget.style.color = '#FBBC04' }}}
                onMouseLeave={e => { if (!isSummarizing) { e.currentTarget.style.borderColor = 'rgba(251,188,4,0.3)'; e.currentTarget.style.color = '#FBBC04' }}}
              >
                {isSummarizing
                  ? <><div style={{ width: 10, height: 10, border: '2px solid #FBBC04', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" /> Summarizing</>
                  : <><Icons.FileText /> Summary</>
                }
              </button>
            )}
            {activeSession && (
              <button
                onClick={handleExport}
                title="Export conversation"
                style={{
                  background: 'var(--card)', border: '1px solid var(--border)',
                  color: 'var(--muted)', padding: '6px 10px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 5, fontSize: 11,
                }}
              >
                <Icons.Download /> Export
              </button>
            )}
            {persistStatus && (
              <span className="font-mono" style={{ fontSize: 9, color: persistStatus === 'saved' ? 'var(--taika)' : 'var(--dim)', animation: 'fadeIn 0.2s' }}>
                {persistStatus === 'saving' ? '●' : '✓'} {persistStatus}
              </span>
            )}
            {activeSession && (
              <button
                onClick={() => {
                  if (!confirm('Close session? It will be auto-summarized and logged.')) return
                  handleCloseSession(activeSession.id)
                }}
                title="Delete session"
                style={{
                  background: 'var(--card)', border: '1px solid var(--border)',
                  color: 'var(--muted)', padding: '6px 10px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center',
                }}
              >
                <Icons.Trash />
              </button>
            )}
          </div>
        </div>

        {/* AI Stack bar */}
        {activeTask && <AIStackPanel taskType={activeTask} />}

        {/* Document upload panel */}
        {activeSession && (
          <DocUploadPanel
            docs={activeSession.attachedDocs ?? []}
            onAdd={handleAddDoc}
            onRemove={handleRemoveDoc}
            roleColor={activeRole?.color ?? 'var(--neutral)'}
          />
        )}

        {/* Messages */}
        <div className="scroll-y" style={{ flex: 1, padding: '24px 28px', background: 'var(--bg)' }}>
          {!activeSession ? (
            <div style={{
              height: '100%', display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 16,
            }}>
              <div className="font-display" style={{ fontSize: 48, letterSpacing: 2, color: 'var(--dim)', textAlign: 'center' }}>
                READY TO CONQUER
              </div>
              <p style={{ fontSize: 14, color: 'var(--muted)', textAlign: 'center', maxWidth: 340 }}>
                Start a new session to define your role and let the AI stack route automatically to the best tools for your task.
              </p>
              <button
                onClick={() => setShowRoleModal(true)}
                style={{
                  background: 'var(--neutral)', color: '#000',
                  border: 'none', padding: '12px 28px',
                  fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, letterSpacing: 2,
                  cursor: 'pointer', marginTop: 8,
                }}
              >
                NEW SESSION
              </button>
            </div>
          ) : activeSession.messages.length === 0 ? (
            <div style={{ maxWidth: 600 }}>
              <div className="font-mono" style={{ fontSize: 9, color: 'var(--muted)', letterSpacing: 3, marginBottom: 16, textTransform: 'uppercase' }}>
                Session Ready · {activeRole?.full}
              </div>
              <div className="font-display" style={{ fontSize: 32, letterSpacing: 1, color: activeRole?.color, marginBottom: 12 }}>
                {activeTask?.label}
              </div>
              <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7, marginBottom: 24 }}>
                {activeTask?.description}. Your AI stack is configured and ready. Type your task, paste your document, or describe what you need.
              </p>
              {/* Quick start prompts */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="font-mono" style={{ fontSize: 9, color: 'var(--dim)', letterSpacing: 2, marginBottom: 4, textTransform: 'uppercase' }}>
                  Quick starts
                </div>
                {getQuickStarts(activeTask?.systemPromptKey ?? '').map((qs, i) => (
                  <button
                    key={i}
                    onClick={() => setInput(qs)}
                    style={{
                      background: 'var(--card)', border: '1px solid var(--border)',
                      color: 'var(--muted)', padding: '10px 14px',
                      textAlign: 'left', cursor: 'pointer', fontSize: 12, lineHeight: 1.5,
                      display: 'flex', alignItems: 'center', gap: 10,
                      transition: 'border-color 0.15s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = activeRole?.color ?? 'var(--border-bright)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    <Icons.ChevronRight />
                    {qs}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeSession.messages.map(msg => (
                <MessageBubble
                  key={msg.id}
                  msg={msg}
                  roleColor={activeRole?.color ?? '#A78BFA'}
                  onCopy={handleCopy}
                />
              ))}
              {isStreaming && activeSession.messages[activeSession.messages.length - 1]?.content === '' && (
                <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[0, 1, 2].map(i => (
                      <div key={i} style={{
                        width: 6, height: 6, borderRadius: '50%',
                        background: activeRole?.color ?? 'var(--neutral)',
                        animation: `pulse-ring 1.2s ease ${i * 0.2}s infinite`,
                      }} />
                    ))}
                  </div>
                  <span className="font-mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                    Claude is thinking...
                  </span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input */}
        {activeSession && (
          <div style={{
            borderTop: '1px solid var(--border)',
            padding: '14px 20px',
            background: 'var(--surface)',
            flexShrink: 0,
          }}>
            <div style={{
              display: 'flex', gap: 10, alignItems: 'flex-end',
              background: 'var(--card)',
              border: `1px solid var(--border-bright)`,
              padding: '10px 14px',
              transition: 'border-color 0.2s',
            }}
              onFocusCapture={e => (e.currentTarget.style.borderColor = activeRole?.color ?? 'var(--border-bright)')}
              onBlurCapture={e => (e.currentTarget.style.borderColor = 'var(--border-bright)')}
            >
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Message ${activeRole?.name ?? 'AI'}... (Shift+Enter for new line)`}
                rows={1}
                style={{
                  flex: 1, background: 'transparent', border: 'none',
                  color: 'var(--text)', resize: 'none', outline: 'none',
                  fontSize: 13, lineHeight: 1.6,
                  fontFamily: "'DM Sans', sans-serif",
                  minHeight: 24, maxHeight: 160,
                }}
              />
              {voice.supported && (
                <button
                  onClick={toggleVoice}
                  title={voice.listening ? 'Stop listening' : 'Start voice input'}
                  style={{
                    background: voice.listening ? 'rgba(239,68,68,0.1)' : 'transparent',
                    border: 'none',
                    color: voice.listening ? '#EF4444' : 'var(--dim)',
                    width: 32, height: 32, flexShrink: 0,
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    borderRadius: 2,
                    transition: 'all 0.2s',
                    position: 'relative',
                  }}
                >
                  {voice.listening
                    ? <><Icons.MicOff /><div style={{ position: 'absolute', inset: 0, borderRadius: 2, border: '1px solid #EF4444', animation: 'pulse-ring 1s ease infinite', opacity: 0.5 }} /></>
                    : <Icons.Mic />
                  }
                </button>
              )}
              <button
                onClick={() => setShowSearch(true)}
                title="Intel Search"
                style={{
                  background: 'transparent', border: 'none',
                  color: 'var(--dim)', width: 30, height: 30, flexShrink: 0,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
                onMouseEnter={e => e.currentTarget.style.color = '#A78BFA'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--dim)'}
              >
                <Icons.Globe />
              </button>
              <button
                onClick={handleSend}
                disabled={isStreaming || !input.trim()}
                style={{
                  background: isStreaming || !input.trim() ? 'var(--dim)' : (activeRole?.color ?? 'var(--neutral)'),
                  border: 'none',
                  color: isStreaming || !input.trim() ? 'var(--muted)' : '#000',
                  width: 36, height: 36, flexShrink: 0,
                  cursor: isStreaming || !input.trim() ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'background 0.2s',
                }}
              >
                {isStreaming
                  ? <div style={{ width: 14, height: 14, border: '2px solid var(--muted)', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" />
                  : <Icons.Send />
                }
              </button>
            </div>
            {voice.listening && voice.transcript && (
              <div style={{
                marginTop: 6, padding: '6px 12px',
                background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)',
                fontSize: 12, color: '#EF4444', fontStyle: 'italic',
                animation: 'fadeIn 0.2s',
              }}>
                <span className="font-mono" style={{ fontSize: 9, marginRight: 8, color: 'rgba(239,68,68,0.6)' }}>● LIVE</span>
                {voice.transcript}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, padding: '0 2px' }}>
              <span className="font-mono" style={{ fontSize: 9, color: 'var(--dim)' }}>
                {voice.listening ? '🎙 Listening — speak now' : 'Enter to send · Shift+Enter for newline'}
              </span>
              <span className="font-mono" style={{ fontSize: 9, color: 'var(--dim)' }}>
                {input.length > 0 ? `${input.length} chars` : ''}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showRoleModal && <RoleSelectorModal onSelect={handleNewSession} />}
      {/* Summary Modal */}
      {showSummary && activeSession && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(5,5,8,0.88)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 70, backdropFilter: 'blur(6px)',
        }} onClick={() => setShowSummary(false)}>
          <div
            style={{
              background: 'var(--surface)', border: '1px solid var(--border-bright)',
              width: '100%', maxWidth: 620, margin: 20,
              maxHeight: '85vh', display: 'flex', flexDirection: 'column',
              animation: 'fadeIn 0.25s ease',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Icons.FileText />
              <div className="font-display" style={{ fontSize: 20, letterSpacing: 1, flex: 1 }}>SESSION SUMMARY</div>
              {activeSession.summary?.pushedToHubspot && (
                <span className="font-mono" style={{ fontSize: 9, color: '#FF7A59', border: '1px solid rgba(255,122,89,0.3)', padding: '2px 8px' }}>
                  HS LOGGED
                </span>
              )}
              {zapierUrl && activeSession.zapierFired && (
                <span className="font-mono" style={{ fontSize: 9, color: '#A78BFA', border: '1px solid rgba(167,139,250,0.3)', padding: '2px 8px' }}>
                  ZAPIER ✓
                </span>
              )}
              <button onClick={() => setShowSummary(false)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
                <Icons.X />
              </button>
            </div>
            <div className="scroll-y" style={{ flex: 1, padding: '20px' }}>
              {isSummarizing && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#FBBC04', marginBottom: 16 }}>
                  <div style={{ width: 14, height: 14, border: '2px solid #FBBC04', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" />
                  <span style={{ fontSize: 13 }}>Generating summary...</span>
                </div>
              )}
              {activeSession.summary ? (
                <>
                  <div style={{
                    fontSize: 13, lineHeight: 1.8, color: 'var(--text)',
                    whiteSpace: 'pre-wrap', marginBottom: 20,
                  }}>
                    {activeSession.summary.text}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                    <button
                      onClick={() => handleCopy(activeSession.summary!.text)}
                      style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--muted)', padding: '8px 14px', cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', gap: 5 }}
                    >
                      <Icons.Copy /> Copy
                    </button>
                    {hubspotKey && !activeSession.summary.pushedToHubspot && (
                      <button
                        onClick={async () => {
                          try {
                            await fetch('/api/hubspot', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json', 'x-hubspot-key': hubspotKey },
                              body: JSON.stringify({
                                sessionLabel: activeSession.label,
                                roleId: activeSession.role,
                                taskType: activeSession.taskType,
                                summary: activeSession.summary!.text,
                                messages: [],
                              }),
                            })
                            setSessions((prev: Session[]) => prev.map((s: Session) =>
                              s.id === activeSession.id && s.summary
                                ? { ...s, summary: { ...s.summary, pushedToHubspot: true } }
                                : s
                            ))
                          } catch (_) {}
                        }}
                        style={{ background: 'rgba(255,122,89,0.1)', border: '1px solid rgba(255,122,89,0.3)', color: '#FF7A59', padding: '8px 14px', cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', gap: 5 }}
                      >
                        <Icons.Hub /> Push to HubSpot
                      </button>
                    )}
                    {zapierUrl && !activeSession.zapierFired && (
                      <button
                        onClick={() => fireZapier(activeSession, activeSession.summary?.text)}
                        style={{ background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.3)', color: '#A78BFA', padding: '8px 14px', cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', gap: 5 }}
                      >
                        <Icons.Zap /> Fire Zapier
                      </button>
                    )}
                    <button
                      onClick={() => { handleSummarize() }}
                      disabled={isSummarizing}
                      style={{ background: 'rgba(251,188,4,0.08)', border: '1px solid rgba(251,188,4,0.25)', color: '#FBBC04', padding: '8px 14px', cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', gap: 5 }}
                    >
                      ↺ Regenerate
                    </button>
                  </div>
                </>
              ) : !isSummarizing ? (
                <div>
                  <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>
                    No summary yet. Generate one now.
                  </p>
                  <button
                    onClick={() => handleSummarize()}
                    style={{ background: '#FBBC04', color: '#000', border: 'none', padding: '10px 24px', cursor: 'pointer', fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, letterSpacing: 1.5 }}
                  >
                    GENERATE SUMMARY
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <SettingsDrawer
          apiKey={apiKey}
          perplexityKey={perplexityKey}
          hubspotKey={hubspotKey}
          zapierUrl={zapierUrl}
          onSave={saveApiKey}
          onSavePerplexity={savePerplexityKey}
          onSaveHubspot={saveHubspotKey}
          onSaveZapier={saveZapierUrl}
          onClose={() => setShowSettings(false)}
        />
      )}
      {showSearch && activeSession && (
        <SearchPanel
          roleColor={activeRole?.color ?? 'var(--neutral)'}
          perplexityKey={perplexityKey}
          onInjectResult={(text) => setInput(prev => prev ? prev + '\n\n' + text : text)}
          onClose={() => setShowSearch(false)}
        />
      )}
      {showHubSpot && activeSession && (
        <HubSpotModal
          session={activeSession}
          hubspotKey={hubspotKey}
          onClose={() => setShowHubSpot(false)}
        />
      )}
    </main>
  )
}

// Quick start prompts by task type
function getQuickStarts(key: string): string[] {
  const map: Record<string, string[]> = {
    rcra: [
      'I have a waste stream with codes D001, D018, and F039. Is it LDR compliant for land disposal?',
      'Draft an LDR notification for a mixed waste shipment with TCE and benzene.',
      'What are the UHC requirements for a listed waste with TCLP results above limits?',
    ],
    rwpr: [
      'Help me build a new RWPR profile for a mixed low-level radioactive waste stream from a decommissioning project.',
      'My profile was kicked back — help me identify what\'s missing and fix it.',
      'Should I submit a SWSA or a profile revision for a changed physical form?',
    ],
    dot: [
      'Classify a shipment of contaminated soil with Cs-137 at 15 pCi/g and Co-60 at 8 pCi/g.',
      'Calculate the Transport Index for a drum with dose rate of 2.5 mSv/hr at 1 meter.',
      'What proper shipping name and UN number applies to LSA-II material in an industrial package?',
    ],
    rfp: [
      'Evaluate this RFP for bid/no-bid — [paste solicitation text or key details]',
      'The solicitation requires 171 languages and a QAP. What are our win themes?',
      'Score this opportunity against our vehicle coverage and past performance.',
    ],
    proposal: [
      'Write a Technical Approach for OPI and VRI services for a state health department.',
      'Draft a Past Performance write-up for our work on [contract name].',
      'Write a Management Plan section covering our quality control process.',
    ],
    pipeline: [
      'Build a BD pipeline for agencies in Clark County, Nevada with high LEP populations.',
      'What are the top 10 school districts in New Mexico I should target for language services?',
      'Run the full outreach pipeline for the New Mexico Department of Health.',
    ],
    lep: [
      'Generate an LEP Awareness Report for the Nevada Department of Employment, Training and Rehabilitation.',
      'Build an ADA/508 capability statement for Austin ISD.',
      'Create a report for Arkansas state procurement showing our NASPO ValuePoint coverage.',
    ],
    bot: [
      'Design a client intake bot for a small law firm that qualifies leads and schedules consultations.',
      'Architect a proposal FAQ bot for TaikaTranslations that answers common government contracting questions.',
      'Build the system prompt for an AI assistant for a government agency help desk.',
    ],
    sow: [
      'Write a SOW for deploying a custom ChatGPT for a 50-person SMB client.',
      'Create a tiered pricing package for APEX AI\'s AI strategy consulting service.',
      'Draft a client proposal for a 90-day AI transformation engagement.',
    ],
    content: [
      'Write 5 LinkedIn posts positioning TaikaTranslations as the go-to language services vendor for government.',
      'Write a cold email sequence (3 emails) for APEX AI targeting SMB owners.',
      'Create a TikTok/Reels script for Shana\'s Beneve LUXE Liquid Collagen launch.',
    ],
    strategy: [
      'Help me prioritize my 3 businesses this quarter using the 80/20 rule.',
      'Build a 90-day BD sprint plan for TaikaTranslations to hit $500K in new pipeline.',
      'I need a decision framework for whether to pursue a new federal contract opportunity.',
    ],
    general: [
      'What should I focus on today across my three business roles?',
      'Help me write a follow-up email after a government agency BD meeting.',
      'Build me a quick reference checklist for [topic].',
    ],
    competitive: [
      'Research SOSi\'s recent federal language services contract awards.',
      'What contracts has Lionbridge Government Services won in the last 12 months?',
      'Find teaming partners for a large DOD language services IDIQ.',
    ],
    regulatory: [
      'Analyze the impact of the new EPA mixed waste rule on our Clive disposal operations.',
      'How does the recent NRC guidance change our waste classification procedures?',
      'What\'s the operational impact of the updated 40 CFR 268 treatment standards?',
    ],
  }
  return map[key] ?? map.general
}
