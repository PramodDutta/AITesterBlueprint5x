import { useEffect, useMemo, useRef, useState } from 'react'
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor,
  useDraggable, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core'
import { getJobs, saveJob, deleteJob, replaceAll } from './db'

const COLUMNS = [
  { id: 'wishlist', label: 'Wishlist', color: '#94a3b8', dot: 'bg-slate-400' },
  { id: 'applied', label: 'Applied', color: '#3b82f6', dot: 'bg-blue-500' },
  { id: 'followup', label: 'Follow-up', color: '#f59e0b', dot: 'bg-amber-500' },
  { id: 'interview', label: 'Interview', color: '#8b5cf6', dot: 'bg-violet-500' },
  { id: 'offer', label: 'Offer', color: '#10b981', dot: 'bg-emerald-500' },
  { id: 'rejected', label: 'Rejected', color: '#f43f5e', dot: 'bg-rose-500' },
]
const DEFAULT_RESUMES = ['SDE_Resume_v3', 'QA_Lead_Resume']
const today = () => new Date().toISOString().slice(0, 10)
const daysSince = (d) => Math.max(0, Math.floor((Date.now() - new Date(d)) / 86400000))
const emptyJob = (status = 'applied') => ({
  company: '', role: '', url: '', resume: '', dateApplied: today(), salary: '', notes: '', status,
})

const input =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800'
const btn = 'rounded-md px-3 py-1.5 text-sm font-medium transition'
const btnGhost = `${btn} border border-slate-300 hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800`

export default function App() {
  const [jobs, setJobs] = useState([])
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  const [editing, setEditing] = useState(null) // job object (new or existing)
  const [confirmDel, setConfirmDel] = useState(null)
  const [activeId, setActiveId] = useState(null)
  const fileRef = useRef()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  )

  useEffect(() => { getJobs().then(setJobs) }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  const resumes = useMemo(
    () => [...new Set([...DEFAULT_RESUMES, ...jobs.map((j) => j.resume).filter(Boolean)])],
    [jobs],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return jobs
      .filter((j) => !q || j.company.toLowerCase().includes(q) || j.role.toLowerCase().includes(q))
      .sort((a, b) => (sort === 'newest' ? -1 : 1) * a.dateApplied.localeCompare(b.dateApplied))
  }, [jobs, query, sort])

  async function upsert(job) {
    const record = { ...job, id: job.id ?? crypto.randomUUID() }
    await saveJob(record)
    setJobs((prev) => [...prev.filter((j) => j.id !== record.id), record])
  }

  async function remove(id) {
    await deleteJob(id)
    setJobs((prev) => prev.filter((j) => j.id !== id))
    setConfirmDel(null)
  }

  function onDragEnd({ active, over }) {
    setActiveId(null)
    const job = jobs.find((j) => j.id === active.id)
    if (job && over && over.id !== job.status) upsert({ ...job, status: over.id })
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(jobs, null, 2)], { type: 'application/json' })
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob),
      download: `job-tracker-${today()}.json`,
    })
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function importJson(e) {
    const file = e.target.files[0]
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (!Array.isArray(data)) throw new Error('Expected an array of jobs')
      const clean = data
        .filter((j) => j.company && j.role)
        .map((j) => ({ ...emptyJob(), ...j, id: j.id ?? crypto.randomUUID() }))
      await replaceAll(clean)
      setJobs(clean)
    } catch (err) {
      alert(`Import failed: ${err.message}`)
    }
    e.target.value = ''
  }

  const activeJob = jobs.find((j) => j.id === activeId)

  return (
    <div className="flex h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="mr-2 text-lg font-semibold">Job Tracker</h1>
        <span className="text-sm text-slate-500">{jobs.length} jobs</span>
        <input
          className={`${input} max-w-xs flex-1`}
          placeholder="Search company or role…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select className={input.replace('w-full', 'w-auto')} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
        <div className="ml-auto flex items-center gap-2">
          <button className={btnGhost} onClick={exportJson}>Export</button>
          <button className={btnGhost} onClick={() => fileRef.current.click()}>Import</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={importJson} />
          <button className={btnGhost} onClick={() => setDark(!dark)} aria-label="Toggle theme">
            {dark ? '☀️' : '🌙'}
          </button>
          <button
            className={`${btn} bg-blue-600 text-white hover:bg-blue-700`}
            onClick={() => setEditing(emptyJob())}
          >
            + Add job
          </button>
        </div>
      </header>

      <DndContext
        sensors={sensors}
        onDragStart={({ active }) => setActiveId(active.id)}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <main className="flex flex-1 gap-4 overflow-x-auto p-5">
          {COLUMNS.map((col) => (
            <Column
              key={col.id}
              col={col}
              jobs={visible.filter((j) => j.status === col.id)}
              onAdd={() => setEditing(emptyJob(col.id))}
              onEdit={setEditing}
              onDelete={setConfirmDel}
            />
          ))}
        </main>
        <DragOverlay>{activeJob && <CardBody job={activeJob} overlay />}</DragOverlay>
      </DndContext>

      {editing && (
        <JobForm
          job={editing}
          resumes={resumes}
          onClose={() => setEditing(null)}
          onSave={async (j) => { await upsert(j); setEditing(null) }}
        />
      )}

      {confirmDel && (
        <Modal onClose={() => setConfirmDel(null)} title="Delete job?">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Delete <b>{confirmDel.role}</b> at <b>{confirmDel.company}</b>? This cannot be undone.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button className={btnGhost} onClick={() => setConfirmDel(null)}>Cancel</button>
            <button
              className={`${btn} bg-rose-600 text-white hover:bg-rose-700`}
              onClick={() => remove(confirmDel.id)}
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Column({ col, jobs, onAdd, onEdit, onDelete }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id })
  return (
    <section
      ref={setNodeRef}
      className={`flex w-72 shrink-0 flex-col rounded-lg border bg-slate-100/70 dark:bg-slate-900/60 ${
        isOver ? 'border-blue-400 ring-2 ring-blue-400/30' : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex items-center gap-2 px-3 py-2.5">
        <span className={`h-2 w-2 rounded-full ${col.dot}`} />
        <h2 className="text-sm font-semibold">{col.label}</h2>
        <span className="rounded-full bg-slate-200 px-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
          {jobs.length}
        </span>
        <button
          className="ml-auto text-lg leading-none text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          onClick={onAdd}
          aria-label={`Add job to ${col.label}`}
        >
          +
        </button>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto px-2 pb-2">
        {jobs.map((j) => (
          <Card key={j.id} job={j} onEdit={onEdit} onDelete={onDelete} />
        ))}
        {jobs.length === 0 && (
          <p className="py-6 text-center text-xs text-slate-400">Drop jobs here</p>
        )}
      </div>
    </section>
  )
}

function Card({ job, onEdit, onDelete }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: job.id })
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} className={isDragging ? 'opacity-30' : ''}>
      <CardBody job={job} onEdit={onEdit} onDelete={onDelete} />
    </div>
  )
}

function CardBody({ job, onEdit, onDelete, overlay }) {
  const col = COLUMNS.find((c) => c.id === job.status)
  const days = daysSince(job.dateApplied)
  const stop = (fn) => (e) => { e.stopPropagation(); fn() }
  return (
    <div
      className={`group cursor-grab rounded-md border border-l-4 border-slate-200 bg-white p-3 shadow-sm active:cursor-grabbing dark:border-slate-700 dark:bg-slate-800 ${
        overlay ? 'rotate-2 shadow-lg' : ''
      }`}
      style={{ borderLeftColor: col.color }}
      onDoubleClick={onEdit ? () => onEdit(job) : undefined}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{job.company}</p>
          <p className="truncate text-sm text-slate-600 dark:text-slate-300">{job.role}</p>
        </div>
        {job.url && (
          <a
            href={job.url}
            target="_blank"
            rel="noreferrer"
            onPointerDown={(e) => e.stopPropagation()}
            className="shrink-0 rounded bg-[#0a66c2] px-1.5 text-xs font-bold text-white"
            title="Open LinkedIn job"
          >
            in
          </a>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        {job.resume && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
            📄 {job.resume}
          </span>
        )}
        {job.salary && <span className="text-slate-500">{job.salary}</span>}
        <span className="ml-auto text-slate-400">{days === 0 ? 'today' : `${days}d ago`}</span>
      </div>
      {onEdit && (
        <div className="mt-2 hidden gap-3 text-xs group-hover:flex">
          <button onPointerDown={(e) => e.stopPropagation()} onClick={stop(() => onEdit(job))} className="text-blue-600 hover:underline">
            Edit
          </button>
          <button onPointerDown={(e) => e.stopPropagation()} onClick={stop(() => onDelete(job))} className="text-rose-600 hover:underline">
            Delete
          </button>
        </div>
      )}
    </div>
  )
}

function JobForm({ job, resumes, onClose, onSave }) {
  const [form, setForm] = useState(job)
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  function submit(e) {
    e.preventDefault()
    const errs = {}
    if (!form.company.trim()) errs.company = 'Company is required'
    if (!form.role.trim()) errs.role = 'Role is required'
    if (form.url && !/^https?:\/\/\S+$/i.test(form.url)) errs.url = 'Enter a valid URL (https://…)'
    setErrors(errs)
    if (Object.keys(errs).length === 0) onSave({ ...form, company: form.company.trim(), role: form.role.trim() })
  }

  return (
    <Modal onClose={onClose} title={job.id ? 'Edit job' : 'Add job'}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Company *" error={errors.company}>
            <input className={input} value={form.company} onChange={set('company')} autoFocus />
          </Field>
          <Field label="Role *" error={errors.role}>
            <input className={input} value={form.role} onChange={set('role')} />
          </Field>
        </div>
        <Field label="LinkedIn job URL" error={errors.url}>
          <input className={input} type="url" value={form.url} onChange={set('url')} placeholder="https://www.linkedin.com/jobs/view/…" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Resume used" error={errors.resume}>
            <input className={input} list="resumes" value={form.resume} onChange={set('resume')} placeholder="SDE_Resume_v3" />
            <datalist id="resumes">{resumes.map((r) => <option key={r} value={r} />)}</datalist>
          </Field>
          <Field label="Salary range" error={errors.salary}>
            <input className={input} value={form.salary} onChange={set('salary')} placeholder="₹25-30 LPA" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date applied" error={errors.dateApplied}>
            <input className={input} type="date" value={form.dateApplied} onChange={set('dateApplied')} />
          </Field>
          <Field label="Status" error={errors.status}>
            <select className={input} value={form.status} onChange={set('status')}>
              {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Notes" error={errors.notes}>
          <textarea className={`${input} h-20 resize-y`} value={form.notes} onChange={set('notes')} placeholder="Recruiter name, referral, next steps…" />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
          <button type="submit" className={`${btn} bg-blue-600 text-white hover:bg-blue-700`}>Save</button>
        </div>
      </form>
    </Modal>
  )
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
    </label>
  )
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={onClose}>
      <div
        className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl dark:bg-slate-900"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h3 className="mb-4 text-base font-semibold">{title}</h3>
        {children}
      </div>
    </div>
  )
}
