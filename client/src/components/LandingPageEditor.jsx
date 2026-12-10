import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import api from '../api/axios';
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  ChevronDown,
  ChevronUp,
  Upload,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';

const SECTION_CATALOG = [
  { type: 'about', label: 'About the Event' },
  { type: 'schedule', label: 'Event Schedule' },
  { type: 'speakers', label: 'Speakers / Guests' },
  { type: 'sponsors', label: 'Sponsors' },
  { type: 'venue', label: 'Venue Details' },
  { type: 'faqs', label: 'FAQs' },
  { type: 'contact', label: 'Contact Information' },
];

const TEMPLATES = [
  { id: 'modern', name: 'Modern Gradient', desc: 'Vibrant split hero with banner card' },
  { id: 'minimal', name: 'Clean Minimal', desc: 'Editorial typography & wide banner' },
  { id: 'bold', name: 'Bold Dark Stage', desc: 'High-contrast dark header spotlight' },
];

const FONTS = ['Inter', 'Poppins', 'Playfair Display', 'Space Grotesk'];

function SortableSectionCard({
  section,
  index,
  total,
  isExpanded,
  onToggleExpand,
  onMoveUp,
  onMoveDown,
  onToggleEnabled,
  onRemove,
  onUpdateSection,
  onUploadAsset,
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : 'auto',
  };

  const d = section.data || {};
  const setData = (patch) => onUpdateSection(section.id, { data: { ...d, ...patch } });

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border bg-white transition ${
        isDragging ? 'border-indigo-500 shadow-lg' : 'border-slate-200'
      }`}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 p-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing"
            title="Drag to reorder"
          >
            <GripVertical className="w-4 h-4" />
          </button>

          <input
            type="checkbox"
            checked={section.enabled !== false}
            onChange={(e) => onToggleEnabled(section.id, e.target.checked)}
            title="Show or hide section"
            className="rounded border-slate-300 text-indigo-600"
          />

          <span className="font-semibold text-sm text-slate-900 truncate">{section.title}</span>
          <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-medium">
            {section.type}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMoveUp(index)}
            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-30"
            title="Move up"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMoveDown(index)}
            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-30"
            title="Move down"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onToggleExpand(section.id)}
            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded"
            title="Edit section content"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onRemove(section.id)}
            className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
            title="Remove section"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expandable Section Content Editor */}
      {isExpanded && (
        <div className="p-4 border-t border-slate-100 bg-slate-50/60 space-y-4 rounded-b-xl">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Section Heading</label>
            <input
              type="text"
              value={section.title}
              onChange={(e) => onUpdateSection(section.id, { title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          {section.type === 'about' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  About Description
                </label>
                <textarea
                  rows={4}
                  value={d.content || ''}
                  onChange={(e) => setData({ content: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">Key Highlights</label>
                  <button
                    type="button"
                    onClick={() => setData({ highlights: [...(d.highlights || []), ''] })}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    + Add Highlight
                  </button>
                </div>
                {(d.highlights || []).map((hl, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      type="text"
                      value={hl}
                      onChange={(e) => {
                        const next = [...(d.highlights || [])];
                        next[i] = e.target.value;
                        setData({ highlights: next });
                      }}
                      placeholder="e.g., Hands-on workshops with industry mentors"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setData({ highlights: (d.highlights || []).filter((_, idx) => idx !== i) })
                      }
                      className="text-rose-500 px-2 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {section.type === 'schedule' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Agenda Items</label>
                <button
                  type="button"
                  onClick={() =>
                    setData({
                      items: [...(d.items || []), { time: '11:00', title: '', description: '' }],
                    })
                  }
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  + Add Slot
                </button>
              </div>
              {(d.items || []).map((item, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 bg-white space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={item.time}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[i] = { ...item, time: e.target.value };
                        setData({ items: next });
                      }}
                      placeholder="10:00 AM"
                      className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[i] = { ...item, title: e.target.value };
                        setData({ items: next });
                      }}
                      placeholder="Session title"
                      className="col-span-2 rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[i] = { ...item, description: e.target.value };
                        setData({ items: next });
                      }}
                      placeholder="Short session description"
                      className="flex-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setData({ items: d.items.filter((_, idx) => idx !== i) })}
                      className="text-rose-500 text-xs px-2"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section.type === 'speakers' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Speakers &amp; Guests</label>
                <button
                  type="button"
                  onClick={() =>
                    setData({
                      items: [...(d.items || []), { name: '', role: '', bio: '', avatarUrl: '' }],
                    })
                  }
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  + Add Speaker
                </button>
              </div>
              {(d.items || []).map((sp, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 bg-white space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={sp.name}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[i] = { ...sp, name: e.target.value };
                        setData({ items: next });
                      }}
                      placeholder="Speaker name"
                      className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={sp.role}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[i] = { ...sp, role: e.target.value };
                        setData({ items: next });
                      }}
                      placeholder="Role / Company"
                      className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={sp.bio}
                    onChange={(e) => {
                      const next = [...d.items];
                      next[i] = { ...sp, bio: e.target.value };
                      setData({ items: next });
                    }}
                    placeholder="Short bio"
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {sp.avatarUrl ? 'Change Photo' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await onUploadAsset(file, 'speakers');
                          if (url) {
                            const next = [...d.items];
                            next[i] = { ...sp, avatarUrl: url };
                            setData({ items: next });
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setData({ items: d.items.filter((_, idx) => idx !== i) })}
                      className="text-rose-500 text-xs"
                    >
                      Delete Speaker
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section.type === 'sponsors' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Sponsors</label>
                <button
                  type="button"
                  onClick={() =>
                    setData({
                      items: [...(d.items || []), { name: '', tier: 'Gold Sponsor', logoUrl: '' }],
                    })
                  }
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  + Add Sponsor
                </button>
              </div>
              {(d.items || []).map((sp, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 bg-white space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={sp.name}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[i] = { ...sp, name: e.target.value };
                        setData({ items: next });
                      }}
                      placeholder="Sponsor name"
                      className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={sp.tier}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[i] = { ...sp, tier: e.target.value };
                        setData({ items: next });
                      }}
                      placeholder="Tier (e.g. Title Sponsor)"
                      className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {sp.logoUrl ? 'Change Logo' : 'Upload Logo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await onUploadAsset(file, 'sponsors');
                          if (url) {
                            const next = [...d.items];
                            next[i] = { ...sp, logoUrl: url };
                            setData({ items: next });
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setData({ items: d.items.filter((_, idx) => idx !== i) })}
                      className="text-rose-500 text-xs"
                    >
                      Delete Sponsor
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section.type === 'venue' && (
            <div className="space-y-2">
              <input
                type="text"
                value={d.venueName || ''}
                onChange={(e) => setData({ venueName: e.target.value })}
                placeholder="Venue name (e.g., Main Auditorium)"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={d.address || ''}
                onChange={(e) => setData({ address: e.target.value })}
                placeholder="Full address"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={d.directions || ''}
                onChange={(e) => setData({ directions: e.target.value })}
                placeholder="Landmarks / parking / entry instructions"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>
          )}

          {section.type === 'faqs' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Questions &amp; Answers</label>
                <button
                  type="button"
                  onClick={() =>
                    setData({ items: [...(d.items || []), { question: '', answer: '' }] })
                  }
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  + Add FAQ
                </button>
              </div>
              {(d.items || []).map((faq, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 bg-white space-y-2">
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...d.items];
                      next[i] = { ...faq, question: e.target.value };
                      setData({ items: next });
                    }}
                    placeholder="Question"
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...d.items];
                        next[i] = { ...faq, answer: e.target.value };
                        setData({ items: next });
                      }}
                      placeholder="Answer"
                      className="flex-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setData({ items: d.items.filter((_, idx) => idx !== i) })}
                      className="text-rose-500 text-xs px-2"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section.type === 'contact' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={d.organizerName || ''}
                onChange={(e) => setData({ organizerName: e.target.value })}
                placeholder="Organizer Name"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <input
                type="email"
                value={d.email || ''}
                onChange={(e) => setData({ email: e.target.value })}
                placeholder="Contact Email"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <input
                type="tel"
                value={d.phone || ''}
                onChange={(e) => setData({ phone: e.target.value })}
                placeholder="Contact Phone"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function LandingPageEditor({ event, onChange }) {
  const [expandedId, setExpandedId] = useState(null);
  const [newSectionType, setNewSectionType] = useState('about');
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const lp = event.landingPage || {};
  const theme = lp.theme || {
    primaryColor: '#4f46e5',
    accentColor: '#0ea5e9',
    backgroundColor: '#ffffff',
    fontFamily: 'Inter',
  };
  const sections = lp.sections || [];

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const updateLandingPage = (patch) => {
    onChange({
      ...event,
      landingPage: { ...lp, ...patch },
    });
  };

  const updateTheme = (patch) => {
    updateLandingPage({ theme: { ...theme, ...patch } });
  };

  const reindexSections = (list) =>
    list.map((sec, idx) => ({ ...sec, order: idx }));

  const handleDragEnd = (e) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = sections.findIndex((s) => s.id === active.id);
    const newIndex = sections.findIndex((s) => s.id === over.id);
    updateLandingPage({ sections: reindexSections(arrayMove(sections, oldIndex, newIndex)) });
  };

  const moveSection = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    updateLandingPage({ sections: reindexSections(arrayMove(sections, index, target)) });
  };

  const addSection = () => {
    const meta = SECTION_CATALOG.find((s) => s.type === newSectionType);
    const id = `sec_${newSectionType}_${Date.now()}`;
    const newSec = {
      id,
      type: newSectionType,
      title: meta?.label || 'New Section',
      enabled: true,
      order: sections.length,
      data: {},
    };
    updateLandingPage({ sections: [...sections, newSec] });
    setExpandedId(id);
  };

  const updateSection = (id, patch) => {
    updateLandingPage({
      sections: sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const removeSection = (id) => {
    updateLandingPage({
      sections: reindexSections(sections.filter((s) => s.id !== id)),
    });
  };

  const uploadAsset = async (file, folder) => {
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', folder);
      const { data } = await api.post('/events/upload-media', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Image uploaded');
      return data.url;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
      return null;
    }
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    const url = await uploadAsset(file, 'event-banners');
    setUploadingBanner(false);
    if (url) onChange({ ...event, bannerUrl: url });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left Column: Template, Colors, Fonts, Hero */}
      <div className="lg:col-span-5 space-y-6">
        {/* Template Selector */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">1. Choose Layout Template</h2>
          <div className="space-y-2">
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => updateLandingPage({ template: tpl.id })}
                className={`w-full text-left p-3.5 rounded-xl border transition ${
                  (lp.template || 'modern') === tpl.id
                    ? 'border-indigo-600 bg-indigo-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="font-semibold text-sm text-slate-900">{tpl.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">{tpl.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Colors & Typography */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">2. Colors &amp; Typography</h2>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Primary</label>
              <input
                type="color"
                value={theme.primaryColor}
                onChange={(e) => updateTheme({ primaryColor: e.target.value })}
                className="w-full h-10 rounded cursor-pointer border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Accent</label>
              <input
                type="color"
                value={theme.accentColor}
                onChange={(e) => updateTheme({ accentColor: e.target.value })}
                className="w-full h-10 rounded cursor-pointer border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Background</label>
              <input
                type="color"
                value={theme.backgroundColor}
                onChange={(e) => updateTheme({ backgroundColor: e.target.value })}
                className="w-full h-10 rounded cursor-pointer border border-slate-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Font Family</label>
            <select
              value={theme.fontFamily}
              onChange={(e) => updateTheme({ fontFamily: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {FONTS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Hero Heading & Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">3. Hero Heading &amp; Banner</h2>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Hero Heading</label>
            <input
              type="text"
              value={lp.heroHeading ?? event.title}
              onChange={(e) => updateLandingPage({ heroHeading: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Hero Subheading</label>
            <textarea
              rows={2}
              value={lp.heroSubheading ?? ''}
              onChange={(e) => updateLandingPage({ heroSubheading: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Custom Banner</label>
            {event.bannerUrl && (
              <img
                src={event.bannerUrl}
                alt="Banner"
                className="w-full h-32 object-cover rounded-lg mb-2 border"
              />
            )}
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-medium cursor-pointer hover:bg-slate-50">
              {uploadingBanner ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              {event.bannerUrl ? 'Replace Banner Image' : 'Upload Banner Image'}
              <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
            </label>
          </div>
        </div>
      </div>

      {/* Right Column: Page Sections (Drag & Drop + Up/Down + Content) */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">4. Page Sections</h2>
              <p className="text-xs text-slate-500">
                Drag handles or use arrows to reorder. Click the chevron to edit content.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={newSectionType}
                onChange={(e) => setNewSectionType(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
              >
                {SECTION_CATALOG.map((s) => (
                  <option key={s.type} value={s.type}>
                    {s.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addSection}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext
              items={sections.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2.5">
                {sections.map((section, idx) => (
                  <SortableSectionCard
                    key={section.id}
                    section={section}
                    index={idx}
                    total={sections.length}
                    isExpanded={expandedId === section.id}
                    onToggleExpand={(id) => setExpandedId(expandedId === id ? null : id)}
                    onMoveUp={(i) => moveSection(i, -1)}
                    onMoveDown={(i) => moveSection(i, 1)}
                    onToggleEnabled={(id, enabled) => updateSection(id, { enabled })}
                    onRemove={removeSection}
                    onUpdateSection={updateSection}
                    onUploadAsset={uploadAsset}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      </div>
    </div>
  );
}