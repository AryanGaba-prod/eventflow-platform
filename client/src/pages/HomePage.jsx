import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import {
  Calendar,
  LayoutTemplate,
  FileSpreadsheet,
  Ticket,
  QrCode,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

export default function HomePage() {
  const { org } = useAuthStore();

  const features = [
    {
      icon: LayoutTemplate,
      title: 'No-Code Landing Page Builder',
      desc: 'Choose templates, customize colors and fonts, and reorder sections with drag-and-drop.',
    },
    {
      icon: FileSpreadsheet,
      title: 'Dynamic Registration Forms',
      desc: 'Add custom text, dropdown, checkbox, date, and file-upload fields with validation rules.',
    },
    {
      icon: Ticket,
      title: 'Ticket Tiers & Live Capacity',
      desc: 'Configure General, Student, or VIP passes with automatic cutoff when seats fill up.',
    },
    {
      icon: QrCode,
      title: 'Instant QR Passes & Emails',
      desc: 'Participants receive automated confirmation emails and downloadable QR tickets.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Top Navbar */}
      <header className="border-b border-slate-200/80 sticky top-0 bg-white/90 backdrop-blur z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-xl text-slate-900">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            EventFlow
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/admin/login"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 px-3 py-2"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin
            </Link>

            {org ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-700 hover:text-indigo-600 px-3 py-2"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
                >
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 sm:py-28 bg-gradient-to-b from-indigo-50/70 via-white to-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 mb-6">
            Free Event Hosting & Registration Platform
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Launch stunning event pages &amp; manage registrations in minutes.
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto">
            Design custom landing pages without code, build tailored registration forms, manage
            ticket capacity, and export attendee data from one clean dashboard.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={org ? '/dashboard/events/new' : '/register'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-7 py-3.5 rounded-xl shadow-sm transition"
            >
              {org ? 'Create Your Next Event' : 'Create Organization Account'}
              <ArrowRight className="w-4 h-4" />
            </Link>
            {!org && (
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center bg-white hover:bg-slate-50 text-slate-800 font-semibold px-7 py-3.5 rounded-xl border border-slate-300 transition"
              >
                Sign In to Dashboard
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-6 rounded-2xl border border-slate-200 bg-white hover:shadow-md transition"
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}