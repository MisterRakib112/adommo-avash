"use client";
import { useState } from "react";
import { Badge, Button, Input, Modal, Select, Table, useToast } from "@/components/ui";
import LoadState from "@/components/shared/LoadState";
import { api, fieldErrors } from "@/lib/api";
import { useApi } from "@/lib/useApi";

// One reusable "table + add/edit form + delete" block, driven by a config.
// Used for students, teachers, batches, subjects and rooms.
//
// Props
//   title, singular       "Students", "student"
//   path                  API list address, e.g. "/students/"
//   columns               Table columns (an Actions column is added automatically)
//   fields                form fields: [{ name, label, type, options, optional, createOnly, hint, placeholder }]
//                         type: "text" | "tel" | "password" | "number" | "select" | "checkbox" | "multi"
//   emptyItem             starting values for "Add"
//   searchText(item)      text that the search box looks in; searchPlaceholder says what that is
//   filters               extra dropdown filters: [{ name, label, options, test(item, value) }]
//   softDelete            true: "Deactivate"/"Activate" instead of delete (people keep their history)
export default function CrudSection({ title, singular, path, columns, fields, emptyItem, searchText, searchPlaceholder = "Name or phone", filters = [], softDelete = false }) {
  const toast = useToast();
  const { data, loading, error, reload } = useApi(path);
  const [search, setSearch] = useState("");
  const [filterValues, setFilterValues] = useState({});
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState(null); // null (closed) or the item (with or without id)
  const [toDelete, setToDelete] = useState(null);

  const rows = (data ?? []).filter((item) =>
    (!softDelete || showInactive || item.isActive) &&
    (!search || searchText?.(item).toLowerCase().includes(search.toLowerCase())) &&
    filters.every((f) => !filterValues[f.name] || f.test(item, filterValues[f.name]))
  );

  async function setActive(item, active) {
    try {
      if (active) await api.patch(`${path}${item.id}/`, { isActive: true });
      else await api.del(`${path}${item.id}/`);
      toast(active ? `${item.name} activated` : `${item.name} deactivated`, "info");
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function handleDelete() {
    try {
      await api.del(`${path}${toDelete.id}/`);
      toast(`${toDelete.name} deleted`, "info");
      reload();
    } catch (err) {
      toast(err.message, "error"); // e.g. "still used by students"
    }
    setToDelete(null);
  }

  const allColumns = [
    ...columns,
    ...(softDelete ? [{ key: "isActive", header: "Status", render: (r) => <Badge color={r.isActive ? "green" : "gray"}>{r.isActive ? "Active" : "Inactive"}</Badge> }] : []),
    {
      key: "actions",
      header: "",
      render: (r) => (
        <div className="flex justify-end gap-3 whitespace-nowrap">
          <button className="text-sm font-medium text-accent hover:underline" onClick={() => setEditing(r)}>Edit</button>
          {softDelete ? (
            <button className={`text-sm font-medium hover:underline ${r.isActive ? "text-danger" : "text-success"}`}
              onClick={() => setActive(r, !r.isActive)}>
              {r.isActive ? "Deactivate" : "Activate"}
            </button>
          ) : (
            <button className="text-sm font-medium text-danger hover:underline" onClick={() => setToDelete(r)}>Delete</button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        {searchText && (
          <div className="w-full sm:w-64">
            <Input label="Search" name={`search-${singular}`} placeholder={searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        )}
        {filters.map((f) => (
          <div key={f.name} className="w-full sm:w-56">
            <Select label={f.label} name={`filter-${f.name}`} value={filterValues[f.name] ?? ""} placeholder="All"
              options={f.options} onChange={(e) => setFilterValues((v) => ({ ...v, [f.name]: e.target.value }))} />
          </div>
        ))}
        {softDelete && (
          <label className="flex items-center gap-2 pb-2 text-sm text-muted">
            <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> Show inactive
          </label>
        )}
        <div className="ml-auto flex items-center gap-3 pb-1">
          <span className="text-sm text-muted">{rows.length} {rows.length === 1 ? singular : title.toLowerCase()}</span>
          <Button onClick={() => setEditing({ ...emptyItem })}>+ Add {singular}</Button>
        </div>
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        <Table columns={allColumns} rows={rows} emptyText={`No ${title.toLowerCase()} found`} />
      </LoadState>

      {editing && (
        <ItemForm item={editing} fields={fields} singular={singular} path={path}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            toast(editing.id ? `${saved.name} updated` : `${saved.name} added`, "success");
            setEditing(null);
            reload();
          }} />
      )}

      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title={`Delete ${toDelete?.name}?`}
        footer={<>
          <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete}>Delete</Button>
        </>}>
        <p className="text-sm text-muted">This cannot be undone. If anything still uses it, the server will refuse and tell you why.</p>
      </Modal>
    </div>
  );
}

function ItemForm({ item, fields, singular, path, onClose, onSaved }) {
  const isEdit = Boolean(item.id);
  const [values, setValues] = useState(item);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const visible = fields.filter((f) => !(isEdit && f.createOnly));

  const set = (name, value) => setValues((v) => ({ ...v, [name]: value }));

  // Simple checks in the browser; the server checks everything again
  function validate() {
    const e = {};
    for (const f of visible) {
      const v = values[f.name];
      const empty = v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
      const optional = f.optional || (f.type === "password" && isEdit);
      if (empty && !optional && f.type !== "checkbox") e[f.name] = `${f.label} is required`;
      else if (!empty && f.type === "tel" && !/^01[3-9]\d{8}$/.test(v)) e[f.name] = "Enter a valid 11-digit number (01XXXXXXXXX)";
      else if (!empty && f.type === "password" && v.length < 6) e[f.name] = "At least 6 characters";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;
    const body = {};
    for (const f of visible) {
      let v = values[f.name];
      if (f.type === "password" && !v) continue; // blank password on edit = keep the old one
      if (f.type === "number") v = v === "" || v === undefined ? null : Number(v);
      if (f.type === "select" && f.numeric) v = v === "" ? null : Number(v);
      body[f.name] = v;
    }
    setSaving(true);
    setFormError("");
    try {
      const saved = isEdit ? await api.patch(`${path}${item.id}/`, body) : await api.post(path, body);
      onSaved(saved);
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors(fe);
      if (Object.keys(fe).length === 0) setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={isEdit ? `Edit ${singular}` : `Add ${singular}`}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} loading={saving}>{isEdit ? "Save changes" : `Add ${singular}`}</Button>
      </>}>
      <div className="space-y-3">
        {visible.map((f) => <Field key={f.name} field={f} value={values[f.name]} error={errors[f.name]} isEdit={isEdit} onChange={(v) => set(f.name, v)} />)}
        {formError && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{formError}</p>}
      </div>
    </Modal>
  );
}

function Field({ field: f, value, error, isEdit, onChange }) {
  if (f.type === "select") {
    return (
      <Select label={f.label} name={f.name} value={value === null || value === undefined ? "" : String(value)} error={error}
        placeholder={f.placeholder ?? `Select ${f.label.toLowerCase()}`} options={f.options} onChange={(e) => onChange(e.target.value)} />
    );
  }
  if (f.type === "checkbox") {
    return (
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" name={f.name} checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} /> {f.label}
      </label>
    );
  }
  if (f.type === "multi") {
    // A list of checkboxes; the value is an array of ids
    const chosen = value ?? [];
    return (
      <fieldset className="space-y-1">
        <legend className="text-sm font-medium text-ink">{f.label}</legend>
        <div className="flex flex-wrap gap-2">
          {f.options.map((o) => {
            const on = chosen.includes(o.value);
            return (
              <button key={o.value} type="button" aria-pressed={on}
                onClick={() => onChange(on ? chosen.filter((x) => x !== o.value) : [...chosen, o.value])}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${on ? "bg-purple text-white" : "bg-surface text-muted ring-1 ring-line-strong hover:bg-surface-2"}`}>
                {o.label}
              </button>
            );
          })}
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
      </fieldset>
    );
  }
  const hint = f.type === "password" && isEdit ? "Leave blank to keep the current password" : f.hint;
  return (
    <Input label={f.label} name={f.name} type={f.type === "tel" ? "tel" : f.type} value={value ?? ""} error={error}
      placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} autoComplete={f.type === "password" ? "new-password" : undefined}
      {...(hint ? { hint } : {})} />
  );
}
