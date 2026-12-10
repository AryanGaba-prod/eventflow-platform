import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import DashboardLayout from '../components/DashboardLayout';
import {
  Calendar,
  CheckCircle2,
  Users,
  Plus,
  ExternalLink,
  Settings,
  Palette,
  Loader2,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_BADGES = {
  draft: 'bg-amber-50 text-amber-700 border-amber-200',
  published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  taken_down: 'bg-red-100 text-red-800 border-red-300',
};

export default function OrgDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/events/dashboard');
        setData(res.data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      </DashboardLayout>
    );
  }

  const { stats, upcomingEvents = [], pastEvents = [], recentRegistrations = [] } = data || {};

  const statCards = [
    { label: 'Total Events Created', value: stats?.totalEvents ?? 0, icon: Calendar, color: 'indigo' },
    { label: 'Active (Published) Events', value: stats?.activeEvents ?? 0, icon: CheckCircle2, color: 'emerald' },
    { label: 'Total Registrations', value: stats?.totalRegistrations ?? 0, icon: Users, color: 'sky' },
  ];

  const renderEventRow = (ev) => (
    <div
      key={ev._id}
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-white hover:border-indigo-200 transition"
    >
      <div className="flex items-center gap-4 min-w-0">
        {ev.bannerUrl ? (
          <img
            src={ev.bannerUrl}
            alt={ev.title}
            className="w-16 h-16 rounded-lg object-cover shrink-0 border border-slate-200"
          />
        ) : (
          <div className="w-16 h-16 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-slate-900 truncate">{ev.title}</h3>
            <span
              className={`text-xs font-medium px-2.5 py-0.5 rounded-full border capitalize ${
                STATUS_BADGES[ev.status] || STATUS_BADGES.draft
              }`}
            >
              {ev.status.replace('_', ' ')}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-3 flex-wrap">
            <span>
              {new Date(ev.date).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}{' '}
              • {ev.startTime}
            </span>
            <span>
              {ev.totalRegistered} / {ev.maxCapacity} registered
            </span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        {ev.status !== 'draft' && ev.status !== 'taken_down' && (
          <a
            href={`/event/${ev.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Public Page
          </a>
        )}
        <Link
          to={`/dashboard/events/${ev._id}/builder`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
        >
          <Palette className="w-3.5 h-3.5" />
          Page &amp; Form Builder
        </Link>
        <Link
          to={`/dashboard/events/${ev._id}/manage`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800"
        >
          <Settings className="w-3.5 h-3.5" />
          Manage
        </Link>
      </div>
    </div>
  );

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Organization Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor your events, customize landing pages, and track participant registrations.
          </p>
        </div>

        <Link
          to="/dashboard/events/new"
          className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Create New Event
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1">{card.value}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Events Lists (2/3 width) */}
        <div className="lg:col-span-2 space-y-8">
          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-3">
              Upcoming Events ({upcomingEvents.length})
            </h2>
            {upcomingEvents.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center">
                <p className="text-sm text-slate-600">No upcoming events scheduled yet.</p>
                <Link
                  to="/dashboard/events/new"
                  className="inline-flex items-center gap-1.5 mt-3 text-sm font-semibold text-indigo-600 hover:underline"
                >
                  <Plus className="w-4 h-4" /> Create your first event
                </Link>
              </div>
            ) : (
              <div className="space-y-3">{upcomingEvents.map(renderEventRow)}</div>
            )}
          </section>

          {pastEvents.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-3">
                Past &amp; Cancelled Events ({pastEvents.length})
              </h2>
              <div className="space-y-3">{pastEvents.map(renderEventRow)}</div>
            </section>
          )}
        </div>

        {/* Recent Registrations (1/3 width) */}
        <aside>
          <h2 className="text-lg font-bold text-slate-900 mb-3">Recent Registrations</h2>
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {recentRegistrations.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                No participant registrations yet. Publish an event to start collecting sign-ups.
              </div>
            ) : (
              recentRegistrations.map((reg) => (
                <div key={reg._id} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {reg.participantName}
                    </p>
                    <span className="text-xs font-medium px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 shrink-0">
                      {reg.ticketCategoryName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{reg.participantEmail}</p>
                  <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400">
                    <span className="truncate">{reg.eventId?.title}</span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {new Date(reg.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </DashboardLayout>
  );
}