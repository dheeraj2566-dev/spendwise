import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Pencil, Plus, Search, ShieldCheck, Trash2, Bookmark, X } from "lucide-react";
import { getErrorMessage, schemesApi } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { EmptyState, ErrorState, LoadingState, PageHeading, PrimaryButton, SecondaryButton } from "../components/UI.jsx";

const categories = [
  "Student Scholarships",
  "Education Schemes",
  "Business & Startup Schemes",
  "Farmer Schemes",
  "Women Welfare Schemes",
  "Financial Assistance Schemes",
];
const emptyForm = {
  name: "",
  description: "",
  category: categories[0],
  benefits: "",
  eligibility: "",
  requiredDocuments: "",
  applicationUrl: "",
  sourceUrl: "",
};

function listText(values = []) {
  return values.join("\n");
}

function SchemeForm({ initial, onClose, onSave, saving }) {
  const [values, setValues] = useState(initial);
  const update = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = (event) => {
    event.preventDefault();
    const asList = (value) => value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
    onSave({
      name: values.name,
      description: values.description,
      category: values.category,
      benefits: asList(values.benefits),
      eligibility: asList(values.eligibility),
      requiredDocuments: asList(values.requiredDocuments),
      applicationUrl: values.applicationUrl,
      sourceUrl: values.sourceUrl,
    });
  };
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/40 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="scheme-form-title" className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7">
        <div className="mb-5 flex items-start justify-between"><div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-leaf">Scheme administration</p><h2 id="scheme-form-title" className="mt-1 text-xl font-bold text-ink">{initial._id ? "Edit scheme" : "Add a scheme"}</h2></div><button type="button" aria-label="Close form" onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-canvas"><X size={18} /></button></div>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="scheme-name">Scheme name</label><input id="scheme-name" name="name" className="field" maxLength="160" value={values.name} onChange={update} required /></div>
            <div><label className="label" htmlFor="scheme-category">Category</label><select id="scheme-category" name="category" className="field" value={values.category} onChange={update}>{categories.map((category) => <option key={category}>{category}</option>)}</select></div>
            <div><label className="label" htmlFor="scheme-application">Official application URL</label><input id="scheme-application" name="applicationUrl" type="url" className="field" placeholder="https://" value={values.applicationUrl} onChange={update} required /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="scheme-description">Description</label><textarea id="scheme-description" name="description" rows="3" maxLength="2000" className="field resize-y" value={values.description} onChange={update} required /></div>
            <div><label className="label" htmlFor="scheme-benefits">Benefits (one per line)</label><textarea id="scheme-benefits" name="benefits" rows="4" className="field resize-y" value={values.benefits} onChange={update} required /></div>
            <div><label className="label" htmlFor="scheme-eligibility">Eligibility (one per line)</label><textarea id="scheme-eligibility" name="eligibility" rows="4" className="field resize-y" value={values.eligibility} onChange={update} required /></div>
            <div><label className="label" htmlFor="scheme-documents">Required documents or official checklist note (one per line)</label><textarea id="scheme-documents" name="requiredDocuments" rows="3" className="field resize-y" value={values.requiredDocuments} onChange={update} required /></div>
            <div><label className="label" htmlFor="scheme-source">Official source URL</label><input id="scheme-source" name="sourceUrl" type="url" className="field" placeholder="https://" value={values.sourceUrl} onChange={update} required /></div>
          </div>
          <div className="flex justify-end gap-2 border-t border-[#edf1ed] pt-4"><SecondaryButton type="button" onClick={onClose}>Cancel</SecondaryButton><PrimaryButton disabled={saving}>{saving ? "Saving..." : initial._id ? "Save changes" : "Add scheme"}</PrimaryButton></div>
        </form>
      </section>
    </div>
  );
}

function SchemeDetails({ scheme, saved, onToggleSave, onClose, isAdmin, onEdit, onDelete }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="scheme-detail-title" className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7">
        <div className="flex items-start justify-between gap-4"><div><span className="rounded-full bg-mint px-3 py-1 text-[11px] font-semibold text-forest">{scheme.category}</span><h2 id="scheme-detail-title" className="mt-3 text-xl font-bold text-ink sm:text-2xl">{scheme.name}</h2></div><button type="button" aria-label="Close details" onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-canvas"><X size={18} /></button></div>
        <p className="mt-4 text-sm leading-6 text-[#5e6d64]">{scheme.description}</p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {[["Benefits", scheme.benefits], ["Eligibility", scheme.eligibility], ["Required documents", scheme.requiredDocuments]].map(([heading, items]) => <section key={heading} className="rounded-xl bg-[#f8faf8] p-4 sm:col-span-1"><h3 className="text-xs font-bold uppercase tracking-wide text-ink">{heading}</h3><ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm leading-5 text-[#5e6d64]">{items.map((item, index) => <li key={`${heading}-${index}`}>{item}</li>)}</ul></section>)}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#edf1ed] pt-4">
          <a href={scheme.applicationUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#205b47]">Apply on official portal <ExternalLink size={15} /></a>
          <SecondaryButton onClick={() => onToggleSave(scheme)}><Bookmark size={15} fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Save scheme"}</SecondaryButton>
          <a href={scheme.sourceUrl} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-leaf hover:text-forest">Official source <ExternalLink size={13} /></a>
          {isAdmin && <><SecondaryButton onClick={() => onEdit(scheme)}><Pencil size={14} /> Edit</SecondaryButton><SecondaryButton className="text-red-600 hover:bg-red-50" onClick={() => onDelete(scheme)}><Trash2 size={14} /> Delete</SecondaryButton></>}
        </div>
        <p className="mt-3 text-[11px] text-muted">Scheme details and application requirements may change. Always confirm the latest information on the official source.</p>
      </section>
    </div>
  );
}

export default function Schemes() {
  const { user } = useAuth();
  const notify = useToast();
  const [schemes, setSchemes] = useState([]);
  const [savedIds, setSavedIds] = useState(() => new Set());
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [savedOnly, setSavedOnly] = useState(false);
  const [selected, setSelected] = useState(null);
  const [formInitial, setFormInitial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = user?.role === "admin";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [schemeResponse, savedResponse] = await Promise.all([schemesApi.list({ q: query, category }), schemesApi.saved()]);
      setSchemes(schemeResponse.data.data);
      setSavedIds(new Set(savedResponse.data.data.map((item) => item._id)));
      setError("");
    } catch (e) {
      setError(getErrorMessage(e));
      notify(getErrorMessage(e), "error");
    } finally { setLoading(false); }
  }, [query, category, notify]);
  useEffect(() => { load(); }, [load]);

  const visibleSchemes = useMemo(
    () => schemes.filter((scheme) => !savedOnly || savedIds.has(scheme._id)),
    [schemes, savedIds, savedOnly],
  );

  const toggleSave = async (scheme) => {
    const wasSaved = savedIds.has(scheme._id);
    try {
      if (wasSaved) await schemesApi.unsave(scheme._id);
      else await schemesApi.save(scheme._id);
      setSavedIds((current) => {
        const next = new Set(current);
        if (wasSaved) next.delete(scheme._id);
        else next.add(scheme._id);
        return next;
      });
      notify(wasSaved ? "Scheme removed from saved items." : "Scheme saved to your list.");
    } catch (e) { notify(getErrorMessage(e), "error"); }
  };

  const editScheme = (scheme) => {
    setSelected(null);
    setFormInitial({
      ...scheme,
      benefits: listText(scheme.benefits),
      eligibility: listText(scheme.eligibility),
      requiredDocuments: listText(scheme.requiredDocuments),
    });
  };

  const saveScheme = async (values) => {
    setSaving(true);
    try {
      if (formInitial._id) await schemesApi.update(formInitial._id, values);
      else await schemesApi.create(values);
      notify(formInitial._id ? "Scheme updated." : "Scheme added.");
      setFormInitial(null);
      await load();
    } catch (e) { notify(getErrorMessage(e), "error"); }
    finally { setSaving(false); }
  };

  const deleteScheme = async (scheme) => {
    if (!window.confirm(`Delete “${scheme.name}”? This will remove it from every user's saved schemes.`)) return;
    try {
      await schemesApi.remove(scheme._id);
      setSelected(null);
      notify("Scheme deleted.");
      await load();
    } catch (e) { notify(getErrorMessage(e), "error"); }
  };

  return (
    <div className="animate-rise-in">
      <PageHeading eyebrow="Official support and opportunities" title="Government schemes" description="Explore verified scheme information and follow official links to apply." action={isAdmin && <PrimaryButton onClick={() => setFormInitial({ ...emptyForm })}><Plus size={16} /> Add scheme</PrimaryButton>} />
      <section className="card mb-5 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_260px_auto]">
          <div className="relative"><Search size={16} className="absolute left-3 top-3 text-[#9aa69e]" /><input aria-label="Search government schemes" className="field pl-9" placeholder="Search schemes..." value={query} onChange={(event) => setQuery(event.target.value)} /></div>
          <select aria-label="Filter schemes by category" className="field" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
          <label className="flex items-center gap-2 rounded-xl border border-[#dfe7e1] px-3.5 text-sm text-[#526158]"><input type="checkbox" checked={savedOnly} onChange={(event) => setSavedOnly(event.target.checked)} className="accent-[#2d8a64]" />Saved only</label>
        </div>
      </section>
      {loading ? <section className="card"><LoadingState label="Loading verified schemes..." /></section> : error ? <ErrorState message={error} onRetry={load} /> : visibleSchemes.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleSchemes.map((scheme) => <article key={scheme._id} className="card flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-mint px-2.5 py-1 text-[10px] font-semibold text-forest">{scheme.category}</span><button type="button" aria-label={`${savedIds.has(scheme._id) ? "Unsave" : "Save"} ${scheme.name}`} onClick={() => toggleSave(scheme)} className="rounded-lg p-2 text-leaf hover:bg-mint"><Bookmark size={17} fill={savedIds.has(scheme._id) ? "currentColor" : "none"} /></button></div>
          <h2 className="mt-4 text-base font-bold leading-6 text-ink">{scheme.name}</h2>
          <p className="mt-2 line-clamp-3 text-sm leading-5 text-[#647269]">{scheme.description}</p>
          <div className="mt-4"><p className="text-[10px] font-bold uppercase tracking-wide text-[#88958d]">Key benefit</p><p className="mt-1 line-clamp-2 text-xs leading-5 text-[#53635a]">{scheme.benefits[0]}</p></div>
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#edf1ed] pt-4 mt-5"><button type="button" onClick={() => setSelected(scheme)} className="text-xs font-semibold text-leaf hover:text-forest">View eligibility & details</button><a href={scheme.applicationUrl} target="_blank" rel="noopener noreferrer" aria-label={`Apply for ${scheme.name} on the official portal`} className="inline-flex items-center gap-1 text-xs font-semibold text-forest">Apply now <ExternalLink size={13} /></a></div>
        </article>)}
      </div> : <section className="card"><EmptyState title={savedOnly ? "No saved schemes" : query || category !== "all" ? "No matching schemes" : "No schemes available yet"} description={savedOnly ? "Bookmark a scheme to keep it in your saved list." : "Try another search or category. Scheme entries are verified and managed by an administrator."} action={isAdmin && !savedOnly ? <button className="inline-flex items-center gap-2 text-sm font-semibold text-leaf" onClick={() => setFormInitial({ ...emptyForm })}><Plus size={15} />Add a scheme</button> : undefined} /></section>}
      <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#e6ede7] bg-[#eff6f0] px-4 py-3 text-xs leading-5 text-[#567060]"><ShieldCheck size={16} className="mt-0.5 flex-none" /><span>Scheme summaries link to official government portals. Verify current eligibility, deadlines, and document requirements with the source before applying.</span></div>
      {selected && <SchemeDetails scheme={selected} saved={savedIds.has(selected._id)} onToggleSave={toggleSave} onClose={() => setSelected(null)} isAdmin={isAdmin} onEdit={editScheme} onDelete={deleteScheme} />}
      {formInitial && <SchemeForm initial={formInitial} onClose={() => setFormInitial(null)} onSave={saveScheme} saving={saving} />}
    </div>
  );
}
