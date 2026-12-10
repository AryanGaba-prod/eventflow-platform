import { ArrowUp, ArrowDown, Trash2, Plus } from 'lucide-react';

const FIELD_TYPES = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text (Paragraph)' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone Number' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown Select' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes (Multi-select)' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File Upload (Resume / ID)' },
];

const QUICK_PRESETS = [
  { label: 'College / University', name: 'college', type: 'short_text', placeholder: 'Enter your college name' },
  { label: 'Course / Branch', name: 'courseBranch', type: 'short_text', placeholder: 'e.g., B.Tech CSE' },
  {
    label: 'Year of Study',
    name: 'yearOfStudy',
    type: 'dropdown',
    options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'],
  },
  { label: 'Company / Organization', name: 'company', type: 'short_text', placeholder: 'Company name' },
  { label: 'Designation / Role', name: 'designation', type: 'short_text', placeholder: 'e.g., Software Engineer' },
  { label: 'Age', name: 'age', type: 'number', validation: { min: 14, max: 99 } },
  { label: 'Gender', name: 'gender', type: 'radio', options: ['Male', 'Female', 'Non-binary', 'Prefer not to say'] },
  { label: 'Address', name: 'address', type: 'long_text', placeholder: 'City, State' },
  { label: 'Resume / ID Proof', name: 'documentUpload', type: 'file' },
];

const createCryptoId = (length = 8) => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, length);
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(Math.ceil(length / 2));
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, length);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`.slice(0, length);
};

const slugFieldKey = (label) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || `field_${createCryptoId(6)}`;

export default function FormBuilderEditor({ event, onChange }) {
  const fields = event.registrationForm?.fields || [];

  const updateFields = (nextFields) => {
    const ordered = nextFields.map((f, idx) => ({ ...f, order: idx }));
    onChange({
      ...event,
      registrationForm: {
        ...event.registrationForm,
        fields: ordered,
      },
    });
  };

  const addField = (preset = null) => {
    const usedIds = new Set(fields.map((f) => f.id));
    const usedNames = new Set(fields.map((f) => f.name));
    const label = preset?.label || 'New Custom Field';

    let id;
    do {
      id = `fld_${createCryptoId(8)}`;
    } while (usedIds.has(id));

    let name;
    if (preset?.name && !usedNames.has(preset.name)) {
      name = preset.name;
    } else {
      const prefix = preset?.name || slugFieldKey(label);
      do {
        name = `${prefix}_${createCryptoId(8)}`;
      } while (usedNames.has(name));
    }

    const newField = {
      id,
      label,
      name,
      type: preset?.type || 'short_text',
      placeholder: preset?.placeholder || '',
      required: false,
      options: preset?.options ? [...preset.options] : ['Option 1', 'Option 2'],
      validation: preset?.validation ? { ...preset.validation } : {},
      order: fields.length,
    };

    updateFields([...fields, newField]);
  };

  const updateField = (id, patch) => {
    updateFields(fields.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const removeField = (id) => {
    updateFields(fields.filter((f) => f.id !== id));
  };

  const moveField = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    updateFields(copy);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Quick Presets Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Dynamic Registration Form Builder</h2>
            <p className="text-xs text-slate-500">
              Click a quick preset or add a custom field. Every field appears automatically on your event page.
            </p>
          </div>
          <button
            type="button"
            onClick={() => addField()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shrink-0"
          >
            <Plus className="w-4 h-4" /> Add Custom Field
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => addField(preset)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 text-xs font-medium text-slate-700 transition"
            >
              <Plus className="w-3 h-3" /> {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Field Cards */}
      <div className="space-y-4">
        {fields.map((field, idx) => {
          const hasOptions = ['dropdown', 'radio', 'checkbox'].includes(field.type);
          const hasTextRules = ['short_text', 'long_text'].includes(field.type);
          const hasNumberRules = field.type === 'number';

          return (
            <div
              key={field.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-sm text-slate-900">{field.label}</span>
                  {field.required && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-600">
                      Required
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveField(idx, -1)}
                    className="p-1.5 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-30"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === fields.length - 1}
                    onClick={() => moveField(idx, 1)}
                    className="p-1.5 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-30"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(field.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Field Label *</label>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateField(field.id, { label: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Field Type</label>
                  <select
                    value={field.type}
                    onChange={(e) => updateField(field.id, { type: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {FIELD_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Placeholder</label>
                  <input
                    type="text"
                    disabled={['dropdown', 'radio', 'checkbox', 'date', 'file'].includes(field.type)}
                    value={field.placeholder || ''}
                    onChange={(e) => updateField(field.id, { placeholder: e.target.value })}
                    placeholder="Hint text..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center h-10">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(field.required)}
                      onChange={(e) => updateField(field.id, { required: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    Mandatory
                  </label>
                </div>
              </div>

              {/* Options Editor for Dropdown / Radio / Checkbox */}
              {hasOptions && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">Options</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(field.id, {
                          options: [...(field.options || []), `Option ${(field.options?.length || 0) + 1}`],
                        })
                      }
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      + Add Option
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(field.options || []).map((opt, optIdx) => (
                      <div key={optIdx} className="flex gap-1.5">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const next = [...(field.options || [])];
                            next[optIdx] = e.target.value;
                            updateField(field.id, { options: next });
                          }}
                          className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={(field.options?.length || 0) <= 1}
                          onClick={() =>
                            updateField(field.id, {
                              options: field.options.filter((_, idx2) => idx2 !== optIdx),
                            })
                          }
                          className="text-rose-500 px-2 text-xs disabled:opacity-30"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bonus Custom Validation Rules */}
              {(hasTextRules || hasNumberRules) && (
                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 text-xs">
                  <span className="font-semibold text-slate-500">Validation Rules (Optional):</span>
                  {hasTextRules && (
                    <>
                      <label className="flex items-center gap-1.5 text-slate-600">
                        Min Length
                        <input
                          type="number"
                          min={0}
                          value={field.validation?.minLength ?? ''}
                          onChange={(e) =>
                            updateField(field.id, {
                              validation: {
                                ...field.validation,
                                minLength: e.target.value === '' ? undefined : Number(e.target.value),
                              },
                            })
                          }
                          className="w-20 rounded border border-slate-300 px-2 py-1"
                        />
                      </label>
                      <label className="flex items-center gap-1.5 text-slate-600">
                        Max Length
                        <input
                          type="number"
                          min={1}
                          value={field.validation?.maxLength ?? ''}
                          onChange={(e) =>
                            updateField(field.id, {
                              validation: {
                                ...field.validation,
                                maxLength: e.target.value === '' ? undefined : Number(e.target.value),
                              },
                            })
                          }
                          className="w-20 rounded border border-slate-300 px-2 py-1"
                        />
                      </label>
                    </>
                  )}
                  {hasNumberRules && (
                    <>
                      <label className="flex items-center gap-1.5 text-slate-600">
                        Min Value
                        <input
                          type="number"
                          value={field.validation?.min ?? ''}
                          onChange={(e) =>
                            updateField(field.id, {
                              validation: {
                                ...field.validation,
                                min: e.target.value === '' ? undefined : Number(e.target.value),
                              },
                            })
                          }
                          className="w-24 rounded border border-slate-300 px-2 py-1"
                        />
                      </label>
                      <label className="flex items-center gap-1.5 text-slate-600">
                        Max Value
                        <input
                          type="number"
                          value={field.validation?.max ?? ''}
                          onChange={(e) =>
                            updateField(field.id, {
                              validation: {
                                ...field.validation,
                                max: e.target.value === '' ? undefined : Number(e.target.value),
                              },
                            })
                          }
                          className="w-24 rounded border border-slate-300 px-2 py-1"
                        />
                      </label>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}