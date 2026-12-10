import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Lock,
  X,
} from 'lucide-react';

const CORE_FIELD_NAMES = new Set(['full_name', 'email', 'phone']);
const OPTION_TYPES = new Set(['dropdown', 'radio', 'checkbox']);

const FIELD_TYPES = [
  { value: 'text', label: 'Short Text' },
  { value: 'textarea', label: 'Long Text (Textarea)' },
  { value: 'email', label: 'Email Address' },
  { value: 'phone', label: 'Phone Number' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown Select' },
  { value: 'radio', label: 'Single Choice (Radio)' },
  { value: 'checkbox', label: 'Multiple Choice (Checkbox)' },
  { value: 'file', label: 'File Upload (PDF / Image)' },
];

const createShortId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 10);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
};

const generateUniqueFieldKey = (existingFields) => {
  const usedNames = new Set(existingFields.map((f) => f.name));
  let candidate;
  do {
    candidate = `field_${createShortId()}`;
  } while (usedNames.has(candidate));
  return candidate;
};

const generateUniqueFieldId = (existingFields) => {
  const usedIds = new Set(existingFields.map((f) => f.id));
  let candidate;
  do {
    candidate = `fld_${createShortId()}`;
  } while (usedIds.has(candidate));
  return candidate;
};

const normalizeOrder = (list) =>
  list.map((field, index) => ({
    ...field,
    order: index,
  }));

export default function FormBuilderEditor({ fields = [], onChange }) {
  const sortedFields = [...fields].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const addField = () => {
    const newField = {
      id: generateUniqueFieldId(sortedFields),
      name: generateUniqueFieldKey(sortedFields),
      label: 'New Custom Field',
      type: 'text',
      placeholder: '',
      required: false,
      options: [],
      order: sortedFields.length,
    };
    onChange(normalizeOrder([...sortedFields, newField]));
  };

  const updateField = (index, updates) => {
    const next = sortedFields.map((field, i) => {
      if (i !== index) return field;

      const updated = { ...field, ...updates };

      if (updates.type) {
        if (OPTION_TYPES.has(updates.type)) {
          updated.options =
            Array.isArray(field.options) && field.options.length > 0
              ? field.options
              : ['Option 1', 'Option 2'];
        } else {
          updated.options = [];
        }
      }

      return updated;
    });

    onChange(next);
  };

  const removeField = (index) => {
    const target = sortedFields[index];
    if (!target || CORE_FIELD_NAMES.has(target.name)) return;

    const next = sortedFields.filter((_, i) => i !== index);
    onChange(normalizeOrder(next));
  };

  const moveField = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sortedFields.length) return;

    const next = [...sortedFields];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onChange(normalizeOrder(next));
  };

  const addOption = (fieldIndex) => {
    const currentOptions = sortedFields[fieldIndex]?.options || [];
    updateField(fieldIndex, {
      options: [...currentOptions, `Option ${currentOptions.length + 1}`],
    });
  };

  const updateOption = (fieldIndex, optionIndex, value) => {
    const currentOptions = [...(sortedFields[fieldIndex]?.options || [])];
    currentOptions[optionIndex] = value;
    updateField(fieldIndex, { options: currentOptions });
  };

  const removeOption = (fieldIndex, optionIndex) => {
    const currentOptions = sortedFields[fieldIndex]?.options || [];
    if (currentOptions.length <= 1) return;
    updateField(fieldIndex, {
      options: currentOptions.filter((_, idx) => idx !== optionIndex),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Registration Form Fields
          </h3>
          <p className="text-xs text-slate-500">
            Core participant fields are locked. Add custom questions, dropdowns, or file uploads below.
          </p>
        </div>

        <button
          type="button"
          onClick={addField}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Custom Field
        </button>
      </div>

      <div className="space-y-4">
        {sortedFields.map((field, idx) => {
          const isCore = CORE_FIELD_NAMES.has(field.name);
          const hasOptions = OPTION_TYPES.has(field.type);

          return (
            <div
              key={field.id || field.name}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4"
            >
              {/* Top Row: Key Badge, Reorder & Delete Controls */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-slate-400">
                    #{idx + 1}
                  </span>
                  <code className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {field.name}
                  </code>
                  {isCore && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      <Lock className="w-3 h-3" />
                      Core Field
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveField(idx, -1)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedFields.length - 1}
                    onClick={() => moveField(idx, 1)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  {!isCore && (
                    <button
                      type="button"
                      onClick={() => removeField(idx)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer ml-1"
                      title="Delete field"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Main Inputs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Field Label
                  </label>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateField(idx, { label: e.target.value })}
                    placeholder="e.g., College / Organization"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Field Type
                  </label>
                  <select
                    value={field.type}
                    disabled={isCore}
                    onChange={(e) => updateField(idx, { type: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:border-indigo-500 disabled:bg-slate-50 disabled:text-slate-500"
                  >
                    {FIELD_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3 flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(field.required)}
                      disabled={field.name === 'full_name' || field.name === 'email'}
                      onChange={(e) => updateField(idx, { required: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Required
                  </label>
                </div>
              </div>

              {/* Placeholder Input (Hidden for Choice & File Types) */}
              {!hasOptions && field.type !== 'file' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Placeholder Text
                  </label>
                  <input
                    type="text"
                    value={field.placeholder || ''}
                    onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                    placeholder="Optional hint shown inside the input..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {/* Options Editor for Dropdown / Radio / Checkbox */}
              {hasOptions && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Choices / Options
                    </span>
                    <button
                      type="button"
                      onClick={() => addOption(idx)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Option
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(field.options || []).map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => updateOption(idx, optIdx, e.target.value)}
                          placeholder={`Option ${optIdx + 1}`}
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                        {(field.options || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeOption(idx, optIdx)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remove option"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}