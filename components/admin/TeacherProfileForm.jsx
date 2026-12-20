"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Badge, Button, Input, Modal, Textarea } from "@/components/ui";
import TeacherCard, { TeacherPhoto } from "@/components/landing/TeacherCard";
import { api, fieldErrors } from "@/lib/api";
import { squarePhoto } from "@/lib/photo";
import { useApi } from "@/lib/useApi";

const BIO_MAX = 220;

// The photo as the admin sees it. Hidden teachers have no public photo address, so it comes
// through the admin API. photoVersion is in the address to load a new photo after a change.
export function useTeacherPhoto(teacher) {
  const { data } = useApi(teacher.photoVersion ? `/teachers/${teacher.id}/photo/?v=${teacher.photoVersion}` : null);
  return teacher.photoVersion ? data?.image : null;
}

// "Edit profile" on /admin/website, with a live preview of the website card
export default function TeacherProfileForm({ teacher, onClose, onSaved }) {
  const [values, setValues] = useState({
    designation: teacher.designation ?? "",
    education: teacher.education ?? "",
    experienceYears: teacher.experienceYears ?? "",
    bio: teacher.bio ?? "",
  });
  const savedPhoto = useTeacherPhoto(teacher);
  const [newPhoto, setNewPhoto] = useState(undefined); // undefined = not changed, null = remove it
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showDetails, setShowDetails] = useState(false); // the preview shows the part being edited
  const fileInput = useRef(null);

  const photo = newPhoto === undefined ? savedPhoto : newPhoto;
  const field = (name) => ({
    value: values[name],
    error: errors[name],
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }));
      setShowDetails(name !== "designation");
    },
  });

  async function pickPhoto(e) {
    const file = e.target.files[0];
    e.target.value = ""; // so choosing the same file again still counts as a change
    if (!file) return;
    try {
      setNewPhoto(await squarePhoto(file));
      setErrors((x) => ({ ...x, image: undefined }));
    } catch (err) {
      setErrors((x) => ({ ...x, image: err.message }));
    }
  }

  async function save() {
    setSaving(true);
    setErrors({});
    setFormError("");
    try {
      const years = values.experienceYears;
      let saved = await api.patch(`/teachers/${teacher.id}/`, { ...values, experienceYears: years === "" ? null : Number(years) });
      if (newPhoto) saved = await api.put(`/teachers/${teacher.id}/photo/`, { image: newPhoto.split(",")[1] });
      else if (newPhoto === null && teacher.photoVersion) saved = await api.del(`/teachers/${teacher.id}/photo/`);
      onSaved(saved);
    } catch (err) {
      const fields = fieldErrors(err);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Website profile: ${teacher.name}`} size="xl"
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={save} loading={saving}>Save profile</Button>
      </>}>
      <div className="grid gap-6 md:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <TeacherPhoto name={teacher.name} src={photo} className="size-20 text-2xl" />
            <div className="min-w-0 flex-1 basis-48 space-y-2">
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => fileInput.current.click()}>{photo ? "Change photo" : "Choose photo"}</Button>
                {photo && <Button variant="ghost" className="text-danger!" onClick={() => setNewPhoto(null)}>Remove photo</Button>}
              </div>
              <input ref={fileInput} type="file" accept="image/*" hidden onChange={pickPhoto} aria-label="Photo" />
              {errors.image
                ? <p role="alert" className="text-xs font-medium text-danger">{errors.image}</p>
                : <p className="text-xs text-muted">Example: a clear photo of the face, looking at the camera. We cut it to a square for you.</p>}
            </div>
          </div>

          <Input label="Designation" maxLength={80} hint="Example: Senior Physics Teacher" {...field("designation")} />
          <Input label="Education" maxLength={120} hint="Example: BSc in Physics, University of Dhaka" {...field("education")} />
          <Input label="Years of experience" type="number" inputMode="numeric" min={1} max={60} hint="Example: 8. Leave it empty to hide it." {...field("experienceYears")} />
          <div>
            <Textarea label="Short bio" rows={4} maxLength={BIO_MAX} hint="Example: Makes hard topics simple with real-life examples. Loves helping students who are afraid of math." {...field("bio")} />
            <p className="mt-1 text-right text-xs tabular-nums text-muted">{values.bio.length} / {BIO_MAX}</p>
          </div>

          <div>
            <p className="text-sm font-medium">Subjects</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {teacher.subjectNames.length ? teacher.subjectNames.map((s) => <Badge key={s} color="blue">{s}</Badge>) : <span className="text-sm text-muted">None</span>}
            </div>
            <Link href="/admin/teachers" className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
              Change subjects on the Teachers page
            </Link>
          </div>
          {formError && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{formError}</p>}
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">How it looks on the website</p>
          <div data-theme="dark" className="rounded-3xl bg-canvas p-4">
            <TeacherCard {...values} name={teacher.name} subjects={teacher.subjectNames} experienceYears={Number(values.experienceYears)} photo={photo} open={showDetails} onOpen={setShowDetails} />
          </div>
        </div>
      </div>
    </Modal>
  );
}
