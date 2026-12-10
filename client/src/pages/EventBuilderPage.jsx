import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import LandingPageEditor from '../components/LandingPageEditor';
import FormBuilderEditor from '../components/FormBuilderEditor';
import EventLandingRenderer from '../components/EventLandingRenderer';
import {
  ArrowLeft,
  Palette,
  FileText,
  Eye,
  Save,
  Globe,
  Loader2,
  Monitor,
  Smartphone,
  Copy,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function EventBuilderPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [activeTab, setActiveTab] = useState('landing'); // 'landing' | 'form' | 'preview'
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' | 'mobile'
  const [previewCategoryId, setPreviewCategoryId] = useState('');

  useEffect(() => {
    const loadEvent = async () => {
      try {
        const { data } = await api.get(`/events/${id}`);
        setEvent(data.event);
        if (data.event.ticketCategories?.[0]?._id) {
          setPreviewCategoryId(data.event.ticketCategories[0]._id);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load event');
      } finally {
        setLoading(false);
      }
    };
    loadEvent();
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put(`/events/${id}`, {
        bannerUrl: event.bannerUrl,
        landingPage: event.landingPage,
        registrationForm: event.registrationForm,
      });
      setEvent(data.event);
      toast.success('Changes saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async () => {
    const nextStatus = event.status === 'published' ? 'draft' : 'published';
    setPublishing(true);
    try {
      // Save latest builder edits before publishing
      await api.put(`/events/${id}`, {
        bannerUrl: event.bannerUrl,
        landingPage: event.landingPage,
        registrationForm: event.registrationForm,
      });
      const { data } = await api.patch(`/events/${id}/status`, { status: nextStatus });
      setEvent(data.event);
      toast.success(nextStatus === 'published' ? 'Event is now live!' : 'Event moved back to draft.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!event) return null;

  const publicUrl = `${window.location.origin}/event/${event.slug}`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Top Builder Toolbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/dashboard"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-bold text-slate-900 text-sm sm:text-base truncate">{event.title}</h1>
              <span className="text-xs text-slate-500 capitalize">Status: {event.status}</span>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="hidden md:flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('landing')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'landing' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Palette className="w-3.5 h-3.5" /> Landing Page
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('form')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'form' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Registration Form
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'preview' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
          </div>

          {/* Save & Publish Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save
            </button>

            <button
              type="button"
              onClick={handleTogglePublish}
              disabled={publishing}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white transition ${
                event.status === 'published'
                  ? 'bg-slate-800 hover:bg-slate-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {publishing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Globe className="w-3.5 h-3.5" />
              )}
              {event.status === 'published' ? 'Unpublish' : 'Publish Event'}
            </button>
          </div>
        </div>

        {/* Mobile Tabs Bar */}
        <div className="md:hidden grid grid-cols-3 border-t border-slate-100 bg-slate-50">
          {[
            { id: 'landing', label: 'Landing Page', icon: Palette },
            { id: 'form', label: 'Form Builder', icon: FileText },
            { id: 'preview', label: 'Preview', icon: Eye },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold ${
                  activeTab === tab.id ? 'text-indigo-600 bg-white' : 'text-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Published Share Bar */}
      {event.status === 'published' && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-emerald-900">
              Live Public Link: <code className="font-mono underline">{publicUrl}</code>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(publicUrl);
                  toast.success('Public link copied!');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-emerald-300 text-emerald-800 font-semibold hover:bg-emerald-100"
              >
                <Copy className="w-3 h-3" /> Copy Link
              </button>
              <a
                href={`/event/${event.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
              >
                <ExternalLink className="w-3 h-3" /> Open Page
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Workspace Body */}
      <main className="flex-1">
        {activeTab === 'landing' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <LandingPageEditor event={event} onChange={setEvent} />
          </div>
        )}

        {activeTab === 'form' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <FormBuilderEditor event={event} onChange={setEvent} />
          </div>
        )}

        {activeTab === 'preview' && (
          <div className="py-6 px-4">
            <div className="max-w-6xl mx-auto mb-4 flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-slate-200">
              <span className="text-xs font-semibold text-slate-600">
                Preview Mode — Form submission is disabled until published
              </span>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded ${
                    previewDevice === 'desktop' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500'
                  }`}
                  title="Desktop preview"
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded ${
                    previewDevice === 'mobile' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500'
                  }`}
                  title="Mobile preview"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className={`mx-auto rounded-2xl overflow-hidden shadow-xl border border-slate-300 transition-all ${
                previewDevice === 'mobile' ? 'max-w-sm' : 'max-w-6xl'
              }`}
            >
              <EventLandingRenderer
                event={event}
                previewMode
                selectedCategoryId={previewCategoryId}
                onSelectCategory={setPreviewCategoryId}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}