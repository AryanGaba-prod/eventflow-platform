import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import DashboardLayout from '../components/DashboardLayout';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowLeft,
  Users,
  Ticket,
  Download,
  Search,
  Eye,
  X,
  Palette,
  ExternalLink,
  Globe,
  Lock,
  Ban,
  Trash2,
  Save,
  Plus,
  Loader2,
  FileText,
  BarChart3,
  Settings,
} from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_BADGES = {
  draft: 'bg-amber-50 text-amber-700 border-amber-200',
  published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  taken_down: 'bg-red-100 text-red-800 border-red-300',
};

const toDateInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

const toDateTimeLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
};

export default function EventManagePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [stats, setStats] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  const [activeTab, setActiveTab] = useState('participants'); // 'participants' | 'settings'
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [ticketCategoryId, setTicketCategoryId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Edit Form State
  const [editForm, setEditForm] = useState(null);
  const [editTickets, setEditTickets] = useState([]);
  const [savingSettings, setSavingSettings] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  const syncEditState = (ev) => {
    setEditForm({
      title: ev.title || '',
      description: ev.description || '',
      category: ev.category || 'Conference',
      date: toDateInput(ev.date),
      startTime: ev.startTime || '',
      endTime: ev.endTime || '',
      mode: ev.mode || 'offline',
      venue: ev.venue || '',
      meetingLink: ev.meetingLink || '',
      organizerName: ev.organizerName || '',
      contactEmail: ev.contactEmail || '',
      contactPhone: ev.contactPhone || '',
      promoVideoUrl: ev.promoVideoUrl || '',
      registrationStart: toDateTimeLocalInput(ev.registrationStart),
      registrationEnd: toDateTimeLocalInput(ev.registrationEnd),
    });
    setEditTickets(
      (ev.ticketCategories || []).map((c) => ({
        _id: c._id,
        name: c.name,
        description: c.description || '',
        quantity: c.quantity,
        registeredCount: c.registeredCount || 0,
      }))
    );
  };

  const fetchEventAndParticipants = useCallback(
    async (filters = {}) => {
      try {
        const [evRes, partRes] = await Promise.all([
          api.get(`/events/${id}`),
          api.get(`/events/${id}/participants`, { params: filters }),
        ]);
        setEvent(evRes.data.event);
        syncEditState(evRes.data.event);
        setStats(partRes.data.stats);
        setTimeline(partRes.data.timeline || []);
        setParticipants(partRes.data.participants || []);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load event management data');
      } finally {
        setLoading(false);
        setLoadingParticipants(false);
      }
    },
    [id]
  );

  useEffect(() => {
    fetchEventAndParticipants();
  }, [fetchEventAndParticipants]);

  const applyParticipantFilters = async (nextFilters) => {
    setLoadingParticipants(true);
    try {
      const { data } = await api.get(`/events/${id}/participants`, { params: nextFilters });
      setStats(data.stats);
      setTimeline(data.timeline || []);
      setParticipants(data.participants || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Filter request failed');
    } finally {
      setLoadingParticipants(false);
    }
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    applyParticipantFilters({
      search: search.trim() || undefined,
      ticketCategoryId: ticketCategoryId || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    });
  };

  const handleResetFilters = () => {
    setSearch('');
    setTicketCategoryId('');
    setDateFrom('');
    setDateTo('');
    applyParticipantFilters({});
  };

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      const response = await api.get(`/events/${id}/participants/export`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${event.slug}-participants.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV exported!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to export CSV');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (
      newStatus === 'cancelled' &&
      !window.confirm('Cancel this event? Public registrations will be halted immediately.')
    ) {
      return;
    }

    try {
      const { data } = await api.patch(`/events/${id}/status`, { status: newStatus });
      setEvent(data.event);
      toast.success(`Event status updated to ${newStatus.replace('_', ' ')}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleDeleteEvent = async () => {
    if (
      !window.confirm(
        `Permanently delete "${event.title}" and all ${stats?.totalRegistrations || 0} registrations? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/events/${id}`);
      toast.success('Event deleted.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete event');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const validTickets = editTickets.filter((t) => t.name.trim() && Number(t.quantity) > 0);
    if (validTickets.length === 0) {
      toast.error('At least one valid ticket category is required.');
      return;
    }

    const totalCap = validTickets.reduce(
      (sum, t) => sum + Math.max(Number(t.quantity), t.registeredCount || 0),
      0
    );

    setSavingSettings(true);
    try {
      const { data } = await api.put(`/events/${id}`, {
        ...editForm,
        registrationStart: editForm.registrationStart || null,
        registrationEnd: editForm.registrationEnd || null,
        maxCapacity: totalCap,
        ticketCategories: validTickets,
      });
      setEvent(data.event);
      syncEditState(data.event);
      await applyParticipantFilters({
        search: search.trim() || undefined,
        ticketCategoryId: ticketCategoryId || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      toast.success('Event details & tickets updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update event');
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      </DashboardLayout>
    );
  }

  if (!event) return null;

  const formFieldsMap = new Map(
    (event.registrationForm?.fields || []).map((f) => [f.name, f.label])
  );

  return (
    <DashboardLayout>
      {/* Top Header & Lifecycle Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex items-start gap-3 min-w-0">
          <Link
            to="/dashboard"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shrink-0 mt-0.5"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900 truncate">{event.title}</h1>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border capitalize ${
                  STATUS_BADGES[event.status] || STATUS_BADGES.draft
                }`}
              >
                {event.status.replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Public slug: <code className="font-mono text-slate-700">/event/{event.slug}</code>
            </p>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          {event.status !== 'draft' && event.status !== 'taken_down' && (
            <a
              href={`/event/${event.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Public Page
            </a>
          )}

          <Link
            to={`/dashboard/events/${event._id}/builder`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Palette className="w-3.5 h-3.5" /> Edit Page &amp; Form
          </Link>

          {event.status !== 'taken_down' && (
            <>
              {event.status !== 'published' ? (
                <button
                  type="button"
                  onClick={() => handleStatusChange('published')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white"
                >
                  <Globe className="w-3.5 h-3.5" /> Publish
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleStatusChange('draft')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  Unpublish
                </button>
              )}

              {event.status === 'published' && (
                <button
                  type="button"
                  onClick={() => handleStatusChange('closed')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-800"
                >
                  <Lock className="w-3.5 h-3.5" /> Close Registrations
                </button>
              )}

              {event.status !== 'cancelled' && (
                <button
                  type="button"
                  onClick={() => handleStatusChange('cancelled')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700"
                >
                  <Ban className="w-3.5 h-3.5" /> Cancel Event
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={handleDeleteEvent}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 mb-6">
        <button
          type="button"
          onClick={() => setActiveTab('participants')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition ${
            activeTab === 'participants'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" /> Analytics &amp; Participants
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition ${
            activeTab === 'settings'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Settings className="w-4 h-4" /> Edit Event &amp; Tickets
        </button>
      </div>

      {/* TAB 1: ANALYTICS & PARTICIPANTS */}
      {activeTab === 'participants' && (
        <div className="space-y-6">
          {/* Top Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Total Registrations</p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1">
                  {stats?.totalRegistrations ?? 0}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Seats Remaining</p>
                <p className="text-3xl font-extrabold text-emerald-600 mt-1">
                  {stats?.seatsRemaining ?? 0}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Ticket className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Total Capacity</p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1">
                  {stats?.maxCapacity ?? 0}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                {stats?.maxCapacity
                  ? `${Math.round(((stats?.totalRegistrations || 0) / stats.maxCapacity) * 100)}%`
                  : '0%'}
              </div>
            </div>
          </div>

          {/* Ticket Tier Breakdown + Registrations Over Time Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Ticket Categories Breakdown */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">Registrations by Ticket Category</h2>
              <div className="space-y-4">
                {(stats?.byCategory || []).map((cat) => {
                  const pct =
                    cat.quantity > 0 ? Math.min(100, Math.round((cat.registeredCount / cat.quantity) * 100)) : 0;
                  return (
                    <div key={cat._id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{cat.name}</span>
                        <span className="text-slate-500">
                          {cat.registeredCount} / {cat.quantity} ({cat.remaining} left)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Registrations Over Time Chart (Bonus) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="text-sm font-bold text-slate-900 mb-4">Registrations Over Time</h2>
              {timeline.length === 0 ? (
                <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                  Registration trend chart will appear once attendees sign up.
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timeline} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="regFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="count"
                        name="Registrations"
                        stroke="#4f46e5"
                        strokeWidth={2}
                        fill="url(#regFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Search, Filter & Export Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">
                Registered Participants ({participants.length})
              </h2>
              <button
                type="button"
                disabled={exportingCsv || participants.length === 0}
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-xs font-semibold text-white"
              >
                {exportingCsv ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                Export CSV
              </button>
            </div>

            <form
              onSubmit={handleFilterSubmit}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-2 border-t border-slate-100"
            >
              <div className="lg:col-span-4 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, phone, or ID..."
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs"
                />
              </div>

              <div className="lg:col-span-3">
                <select
                  value={ticketCategoryId}
                  onChange={(e) => setTicketCategoryId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  <option value="">All Ticket Categories</option>
                  {(event.ticketCategories || []).map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  title="Registered from date"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
              </div>

              <div className="lg:col-span-2">
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  title="Registered to date"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
              </div>

              <div className="lg:col-span-1 flex gap-1.5">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold py-2 px-2.5"
                >
                  Filter
                </button>
                {(search || ticketCategoryId || dateFrom || dateTo) && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-2 py-2 rounded-lg border border-slate-300 text-xs text-slate-600 hover:bg-slate-50"
                    title="Reset filters"
                  >
                    ×
                  </button>
                )}
              </div>
            </form>

            {/* Participants Table */}
            {loadingParticipants ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
              </div>
            ) : participants.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                No participants match your current filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                      <th className="py-3 px-3">Reg ID</th>
                      <th className="py-3 px-3">Participant</th>
                      <th className="py-3 px-3">Ticket Tier</th>
                      <th className="py-3 px-3">Registered On</th>
                      <th className="py-3 px-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {participants.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-3 font-mono text-xs font-semibold text-indigo-700">
                          {p.registrationId}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-900">{p.participantName}</p>
                          <p className="text-xs text-slate-500">
                            {p.participantEmail}
                            {p.participantPhone ? ` • ${p.participantPhone}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                            {p.ticketCategoryName}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-500">
                          {new Date(p.createdAt).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedParticipant(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EDIT EVENT DETAILS & TICKET CATEGORIES */}
      {activeTab === 'settings' && editForm && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-3xl bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6"
        >
          <h2 className="text-lg font-bold text-slate-900">Edit Event Details &amp; Tickets</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Event Title *</label>
              <input
                type="text"
                required
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Description *</label>
              <textarea
                rows={4}
                required
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={editForm.date}
                  onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Start Time *</label>
                <input
                  type="time"
                  required
                  value={editForm.startTime}
                  onChange={(e) => setEditForm({ ...editForm, startTime: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">End Time *</label>
                <input
                  type="time"
                  required
                  value={editForm.endTime}
                  onChange={(e) => setEditForm({ ...editForm, endTime: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Mode</label>
                <select
                  value={editForm.mode}
                  onChange={(e) => setEditForm({ ...editForm, mode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="offline">Offline</option>
                  <option value="online">Online</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Venue / Location
                </label>
                <input
                  type="text"
                  value={editForm.venue}
                  onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Registration Opens
                </label>
                <input
                  type="datetime-local"
                  value={editForm.registrationStart}
                  onChange={(e) => setEditForm({ ...editForm, registrationStart: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Registration Closes
                </label>
                <input
                  type="datetime-local"
                  value={editForm.registrationEnd}
                  onChange={(e) => setEditForm({ ...editForm, registrationEnd: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Ticket Categories Editor */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Ticket Categories</h3>
              <button
                type="button"
                onClick={() =>
                  setEditTickets((prev) => [
                    ...prev,
                    { name: '', description: '', quantity: 50, registeredCount: 0 },
                  ])
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
              >
                <Plus className="w-3.5 h-3.5" /> Add Tier
              </button>
            </div>

            {editTickets.map((cat, idx) => (
              <div
                key={cat._id || idx}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={cat.name}
                    onChange={(e) =>
                      setEditTickets((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, name: e.target.value } : c))
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={cat.description}
                    onChange={(e) =>
                      setEditTickets((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, description: e.target.value } : c))
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Seats (min {cat.registeredCount || 1})
                  </label>
                  <input
                    type="number"
                    min={Math.max(1, cat.registeredCount || 1)}
                    required
                    value={cat.quantity}
                    onChange={(e) =>
                      setEditTickets((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, quantity: e.target.value } : c))
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    disabled={editTickets.length === 1 || (cat.registeredCount || 0) > 0}
                    onClick={() => setEditTickets((prev) => prev.filter((_, i) => i !== idx))}
                    title={
                      cat.registeredCount > 0
                        ? 'Cannot delete tier with existing registrations'
                        : 'Remove tier'
                    }
                    className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {savingSettings ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Changes
            </button>
          </div>
        </form>
      )}

      {/* Participant Full Details Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white">
              <div>
                <h3 className="font-bold text-slate-900">{selectedParticipant.participantName}</h3>
                <p className="text-xs font-mono text-indigo-600">
                  {selectedParticipant.registrationId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50">
                  <p className="text-slate-400 font-semibold">Ticket Category</p>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {selectedParticipant.ticketCategoryName}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50">
                  <p className="text-slate-400 font-semibold">Registered At</p>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {new Date(selectedParticipant.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Submitted Form Responses */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Submitted Form Fields
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {Object.entries(selectedParticipant.responses || {}).map(([key, value]) => {
                    const label = formFieldsMap.get(key) || key;
                    const displayVal = Array.isArray(value) ? value.join(', ') : String(value ?? '');
                    const isFileUrl = /^https?:\/\//i.test(displayVal);

                    return (
                      <div key={key} className="p-3 text-sm">
                        <p className="text-xs font-medium text-slate-500">{label}</p>
                        {isFileUrl ? (
                          <a
                            href={displayVal}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 mt-1 text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            <FileText className="w-3.5 h-3.5" /> View Uploaded Attachment
                          </a>
                        ) : (
                          <p className="font-semibold text-slate-900 mt-0.5 break-words">
                            {displayVal || '—'}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {selectedParticipant.qrCodeDataUrl && (
                <div className="flex flex-col items-center pt-2">
                  <img
                    src={selectedParticipant.qrCodeDataUrl}
                    alt="QR Pass"
                    className="w-36 h-36 border rounded-xl p-1.5"
                  />
                  <span className="text-[11px] text-slate-400 mt-1">Attendee Check-In QR</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}