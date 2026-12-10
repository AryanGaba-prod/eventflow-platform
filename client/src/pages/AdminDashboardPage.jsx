import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuthStore } from '../store/useAuthStore';
import {
  ShieldCheck,
  Building2,
  Calendar,
  Users,
  LogOut,
  Search,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { admin, logoutAdmin } = useAuthStore();

  const [stats, setStats] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('organizations'); // 'organizations' | 'events'
  const [searchTerm, setSearchTerm] = useState('');

  const loadPlatformData = async () => {
    try {
      const [statsRes, orgsRes, eventsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/organizations'),
        api.get('/admin/events'),
      ]);
      setStats(statsRes.data.stats);
      setOrganizations(orgsRes.data.organizations || []);
      setEvents(eventsRes.data.events || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load platform data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlatformData();
  }, []);

  const handleToggleOrg = async (org) => {
    const action = org.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} "${org.name}"?`)) return;

    try {
      const { data } = await api.patch(`/admin/organizations/${org._id}/toggle`);
      toast.success(data.message);
      await loadPlatformData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleToggleEventTakedown = async (ev) => {
    const isTakenDown = ev.status === 'taken_down';
    let reason = '';

    if (!isTakenDown) {
      reason = window.prompt(
        `Enter reason for taking down "${ev.title}":`,
        'Policy violation / Inappropriate content'
      );
      if (reason === null) return;
    }

    try {
      const { data } = await api.patch(`/admin/events/${ev._id}/takedown`, { reason });
      toast.success(data.message);
      await loadPlatformData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    toast.success('Admin logged out');
    navigate('/admin/login');
  };

  const query = searchTerm.trim().toLowerCase();
  const filteredOrgs = organizations.filter(
    (o) =>
      !query ||
      o.name.toLowerCase().includes(query) ||
      o.email.toLowerCase().includes(query) ||
      o.phone?.toLowerCase().includes(query)
  );

  const filteredEvents = events.filter(
    (e) =>
      !query ||
      e.title.toLowerCase().includes(query) ||
      e.organizationId?.name?.toLowerCase().includes(query) ||
      e.category?.toLowerCase().includes(query)
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Admin Navbar */}
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="font-bold text-base sm:text-lg">EventFlow Admin Panel</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-slate-400">{admin?.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-rose-400"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          </div>
        ) : (
          <>
            {/* Platform Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Organizations</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">
                    {stats?.totalOrgs ?? 0}
                  </p>
                  <p className="text-xs text-emerald-600 mt-1">
                    {stats?.activeOrgs ?? 0} active accounts
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Building2 className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Total Events</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">
                    {stats?.totalEvents ?? 0}
                  </p>
                  <p className="text-xs text-indigo-600 mt-1">
                    {stats?.publishedEvents ?? 0} live published
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <Calendar className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Platform Registrations
                  </p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">
                    {stats?.totalRegistrations ?? 0}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Across all organizations</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Users className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Directory Tabs & Search */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('organizations')}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                      activeTab === 'organizations'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Organizations ({organizations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('events')}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                      activeTab === 'events'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All Events ({events.length})
                  </button>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={`Search ${activeTab}...`}
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* ORGANIZATIONS TABLE */}
              {activeTab === 'organizations' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50/70">
                        <th className="py-3 px-4">Organization</th>
                        <th className="py-3 px-4">Contact</th>
                        <th className="py-3 px-4">Events</th>
                        <th className="py-3 px-4">Registrations</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredOrgs.map((org) => (
                        <tr key={org._id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              {org.logoUrl ? (
                                <img
                                  src={org.logoUrl}
                                  alt={org.name}
                                  className="w-9 h-9 rounded-lg object-cover border"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
                                  {org.name.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <p className="font-semibold text-slate-900">{org.name}</p>
                                <p className="text-xs text-slate-400">
                                  Joined {new Date(org.createdAt).toLocaleDateString('en-IN')}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600">
                            <p>{org.email}</p>
                            <p className="text-slate-400">{org.phone}</p>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-slate-800">
                            {org.eventCount}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-slate-800">
                            {org.totalRegistrations}
                          </td>
                          <td className="py-3.5 px-4">
                            {org.isActive ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                                <CheckCircle2 className="w-3 h-3" /> Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700">
                                Deactivated
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleOrg(org)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                org.isActive
                                  ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
                              }`}
                            >
                              {org.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* EVENTS TABLE */}
              {activeTab === 'events' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50/70">
                        <th className="py-3 px-4">Event</th>
                        <th className="py-3 px-4">Organization</th>
                        <th className="py-3 px-4">Registrations</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Moderation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredEvents.map((ev) => (
                        <tr key={ev._id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-slate-900">{ev.title}</p>
                            <p className="text-xs text-slate-500">
                              {ev.category} • {new Date(ev.date).toLocaleDateString('en-IN')}
                            </p>
                            {ev.status === 'taken_down' && ev.takenDownReason && (
                              <p className="text-xs text-rose-600 mt-0.5">
                                Reason: {ev.takenDownReason}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            <p className="font-medium text-slate-800">
                              {ev.organizationId?.name || 'Unknown'}
                            </p>
                            <p className="text-slate-400">{ev.organizationId?.email}</p>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-slate-800">
                            {ev.totalRegistered} / {ev.maxCapacity}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 capitalize">
                              {ev.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              {ev.status === 'published' && (
                                <a
                                  href={`/event/${ev.slug}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                                  title="Inspect public page"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => handleToggleEventTakedown(ev)}
                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                  ev.status === 'taken_down'
                                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                    : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                }`}
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                {ev.status === 'taken_down' ? 'Restore' : 'Take Down'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}